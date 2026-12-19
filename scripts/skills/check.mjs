// Exercise the actual download from an unrelated directory, without project
// aliases, installed React dependencies or a server running in the background.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { unzipSync, zipSync } from 'fflate';

const archive = readFileSync(new URL('../../skills/aether-dv-ui.zip', import.meta.url));
const files = unzipSync(archive);
// fflate does not check CRCs during extraction. The build fixes timestamps,
// so repacking also detects damaged headers, duplicate keys and extra bytes.
assert(archive.equals(zipSync(files, { level: 7, mtime: new Date(2020, 0, 1) })), 'ZIP integrity mismatch');
const cwd = mkdtempSync(join(tmpdir(), 'aether skill '));
const dir = join(cwd, 'aether-dv-ui');
const read = (path) => readFileSync(join(dir, path), 'utf8');
const json = (path) => JSON.parse(read(path));

function run(script, args, input = '', fail = false) {
  const cmd = [join(dir, 'scripts', script), ...args];
  const result = spawnSync(process.execPath, cmd, { cwd, input, encoding: 'utf8', timeout: 15000 });
  if (result.error) throw result.error;
  assert.equal(result.status, fail ? 1 : 0, result.stderr || args.join(' ').slice(0, 140));
  if (fail) assert(result.stderr.trim() && !result.stdout, 'Expected error only on stderr');
  else assert.equal(result.stderr, '');
  return result.stdout.trimEnd();
}
const cli = (...args) => run('run.mjs', args);

function checkCli(manifest) {
  assert(cli('--help').includes('--prompt'));
  const skills = JSON.parse(cli('--list'));
  assert.deepEqual(
    skills.map((s) => s.id),
    manifest.skills.map((s) => s.id),
  );
  assert.deepEqual(
    skills.map((s) => s.id),
    json(manifest.portable.recipeSchema).properties.skillId.enum,
  );
  const commands = ['screen', 'chart', 'header', 'frame', 'theme', 'loading', 'empty'];
  for (const id of commands)
    assert(
      skills.some((s) => s.command === '/dv-' + id),
      id,
    );
  const examples = [];
  for (const skill of skills) {
    assert(skill.samplePrompts.length > 0);
    assert.equal(JSON.parse(cli('--prompt', skill.command, '--format', 'recipe')).skillId, skill.id);
    for (const prompt of skill.samplePrompts) {
      const args = ['--prompt', prompt, '--skill', skill.id];
      const recipe = JSON.parse(cli(...args, '--format', 'recipe'));
      assert.deepEqual(recipe, { schemaVersion: '1.0', skillId: skill.id, prompt });
      const result = JSON.parse(run('run.mjs', ['--input', '-', '--format', 'json'], JSON.stringify(recipe)));
      assert.equal(result.skill, skill.id);
      assert(
        manifest.components.some((c) => c.id === result.targetComponentId),
        prompt,
      );
      const tsx = cli(...args);
      assert(tsx.includes('@aether-dv/ui') && tsx.includes('export function ' + result.exportName), prompt);
      examples.push({ recipe, tsx });
    }
  }
  const out = '组件 测试.tsx';
  const fromFile = cli('--input', join(dir, 'references/example.recipe.json'));
  assert.equal(cli('--prompt', '/dv-empty 使用 no-data', '--out', out), '');
  const original = readFileSync(join(cwd, out), 'utf8');
  run('run.mjs', ['--list', '--out', out], '', true);
  assert.equal(readFileSync(join(cwd, out), 'utf8'), original);
  cli('--prompt', json('references/example.recipe.json').prompt, '--out', out, '--force');
  assert.equal(readFileSync(join(cwd, out), 'utf8').trimEnd(), fromFile);
  for (const args of [
    ['--prompt', '/dv-unknown'],
    ['--prompt', ' '],
    ['--prompt', 'x'.repeat(4001)],
    ['--prompt', '/dv-header', '--skill', 'aether-data-chart'],
    ['--list', '--format', 'tsx'],
  ]) {
    run('run.mjs', args, '', true);
  }
  for (const text of ['{bad', ' '.repeat(65537), JSON.stringify({ ...examples[0].recipe, tsx: original })]) {
    run('run.mjs', ['--input', '-'], text, true);
  }
  return examples;
}

function checkMcp(manifest, examples) {
  const lines = [];
  const request = (id, method, params) => lines.push(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
  const call = (id, name, args) => request(id, 'tools/call', { name, arguments: args });
  request(0, 'tools/list');
  request(1, 'initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'test', version: '1' },
  });
  request(undefined, 'notifications/initialized');
  request(2, 'tools/list');
  call(3, 'aether_catalog', {});
  call(4, 'aether_catalog', { query: '仪表盘' });
  call(5, 'aether_generate', { prompt: '/dv-chart 使用 gauge 83.5%', format: 'json' });
  call(6, 'aether_generate', { recipe: examples[0].recipe, prompt: 'conflict' });
  call(7, 'unknown', {});
  request(8, 'unknown');
  lines.push('{bad');
  const sample = json('references/example.recipe.json');
  call(9, 'aether_generate', { prompt: sample.prompt, format: 'recipe' });
  examples.forEach(({ recipe }, i) => call('example-' + i, 'aether_generate', { recipe }));
  const replies = run('mcp.mjs', [], lines.join('\n') + '\n')
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.equal(replies.length, lines.length - 1); // No reply to notifications.
  const messages = new Map(replies.map((r) => [r.id, r]));
  assert(replies.every((r) => r.jsonrpc === '2.0') && messages.size === replies.length);
  const result = (id) => messages.get(id).result;
  const text = (id) => {
    assert.equal(result(id).isError, false, String(id));
    assert.equal(result(id).content[0].type, 'text');
    return result(id).content[0].text;
  };
  assert.equal(result(1).protocolVersion, '2025-06-18');
  assert.deepEqual(
    result(2)
      .tools.map((t) => t.name)
      .sort(),
    ['aether_catalog', 'aether_generate'],
  );
  assert.equal(JSON.parse(text(3)).componentCount, manifest.components.length);
  assert(JSON.parse(text(4)).items.some((c) => c.id === 'chart-gauge'));
  assert.equal(JSON.parse(text(5)).configPatch.metricValue, '83.5');
  assert.equal(result(6).isError, true);
  assert.deepEqual(JSON.parse(text(9)), sample);
  for (const [id, code] of [
    [0, -32002],
    [7, -32602],
    [8, -32601],
    [null, -32700],
  ]) {
    assert.equal(messages.get(id).error.code, code);
  }
  examples.forEach(({ recipe, tsx }, i) => assert.equal(text('example-' + i).trimEnd(), tsx, recipe.prompt));
}

try {
  for (const [name, data] of Object.entries(files)) {
    assert(/^aether-dv-ui\/[\w./-]+$/.test(name) && !name.split('/').includes('..'), name);
    assert(data.length && !/\.(psd|png|webp|jpe?g)$/i.test(name), name);
    mkdirSync(dirname(join(cwd, name)), { recursive: true });
    writeFileSync(join(cwd, name), data, { flag: 'wx' });
  }
  for (const file of [
    'SKILL.md',
    'agents/openai.yaml',
    'references/integration.md',
    'references/components.md',
    'assets/ui/index.js',
    'assets/ui/style.css',
    'assets/ui/index.d.ts',
    'assets/ui/THIRD-PARTY-NOTICES.txt',
  ]) {
    assert(read(file).trim(), file);
  }
  const manifest = json('references/manifest.json');
  assert.equal(json('assets/ui/package.json').name, manifest.package);
  const examples = checkCli(manifest);
  checkMcp(manifest, examples);
  console.log(
    `ZIP verified: ${Object.keys(files).length} files, ${manifest.skills.length} skills, ${examples.length} CLI / MCP examples and error paths passed.`,
  );
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
