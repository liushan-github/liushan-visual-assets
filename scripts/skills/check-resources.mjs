// Run against a trusted workbench export. No install or network needed.
// node scripts/skills/check-resources.mjs [path/to/aether-dv-ui.zip]
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { unzipSync } from 'fflate';
import ts from 'typescript';

const archive = process.argv[2] ?? new URL('../../skills/aether-dv-ui.zip', import.meta.url);
const files = unzipSync(readFileSync(archive));
const cwd = mkdtempSync(join(tmpdir(), 'aether resources '));
const root = join(cwd, 'aether-dv-ui');
const sample = '区域 "A" </script> {x} & \n</div><Fake/>';
function run(script, args, input = '', fail = false) {
  const p = spawnSync(process.execPath, [join(root, 'scripts', script), ...args], {
    cwd,
    encoding: 'utf8',
    input,
    timeout: 20000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (p.error) throw p.error;
  assert.equal(p.status, fail ? 1 : 0, p.stderr || args.join(' '));
  if (fail) assert(p.stderr && !p.stdout);
  else assert.equal(p.stderr, '');
  return p.stdout.trimEnd();
}

const cli = (...args) => run('run.mjs', args);
const rejects = (...args) => run('run.mjs', args, '', true);
const calls = [];
const catalog = (args, check) => calls.push(['aether_catalog', args, (s) => check(JSON.parse(s))]);
const generate = (args, check) => calls.push(['aether_generate', args, check]);
const source = [];
function checkPackage({ titles, scenes, titleFormat }) {
  const ui = join(root, 'assets/ui');
  const { exports } = JSON.parse(readFileSync(join(ui, 'package.json'), 'utf8'));
  assert.equal(Boolean(exports['./sandbox']), !!scenes.length);
  assert.equal(Boolean(exports['./titles']), !!titles.length);
  const filesAt = (dir) => {
    const prefix = 'aether-dv-ui/assets/ui/' + dir + '/';
    return Object.keys(files)
      .filter((name) => name.startsWith(prefix))
      .map((name) => name.slice(prefix.length))
      .sort();
  };
  const titleFiles = (ext) => titles.map(({ id }) => id + ext).sort();
  assert.equal(titleFormat ?? null, titles.length ? 'code' : null);
  assert.deepEqual(filesAt('titles/vectors'), titleFiles('.js'));
  assert.deepEqual(filesAt('titles/cutouts'), []);
  assert(!filesAt('titles').some((file) => /\.(psd|png|webp|jpe?g)$/i.test(file)));
  if (!titles.length) assert.deepEqual(filesAt('titles'), []);
  const sandbox = filesAt('sandbox');
  if (!scenes.length) assert.deepEqual(sandbox, []);
  for (const { id } of scenes) assert(sandbox.includes(id + '.js'), 'Missing scene ' + id);
}

function checkCli() {
  const { titles, scenes, titleFormat, examples } = JSON.parse(cli('--resources'));
  const manifest = files['aether-dv-ui/references/resources.json'];
  const selected = manifest ? JSON.parse(Buffer.from(manifest)) : { titles: [], scenes: [] };
  assert.deepEqual(titles, selected.titles);
  assert.deepEqual(scenes, selected.scenes);
  checkPackage(selected);
  assert.equal(examples.length, Number(!!titles.length) + Number(!!scenes.length));
  for (const [key, entries] of [
    ['title', titles],
    ['scene', scenes],
  ]) {
    rejects('--' + key, 'not-an-exported-id');
    generate({ [key]: 'not-an-exported-id' });
    const { id } = entries[0] ?? {};
    catalog({ kind: key }, (result) => {
      assert.equal(result.total, entries.length);
      assert.equal(result.items.length, Math.min(20, entries.length));
    });
    if (!id) continue;
    catalog({ query: id }, (result) =>
      assert(result.items.some((item) => item.kind === key && item.id === id)),
    );
    const args = key === 'title' ? { title: id, text: sample } : { scene: id, mode: 'hologram' };
    const flags = Object.entries(args).flatMap(([flag, value]) => ['--' + flag, value]);
    const file = key + ' 组件.tsx';
    assert.equal(cli(...flags, '--out', file), '');
    rejects(...flags, '--out', file);
    const code = readFileSync(join(cwd, file), 'utf8').trimEnd();
    assert(!code.includes('</script>'));
    generate(args, (result) => assert.equal(result, code));
    const prompt = key === 'title' ? '/dv-title ' + id + ' 「' + sample + '」' : '/dv-scene ' + id + ' 全息';
    assert.equal(cli('--prompt', prompt), code);
    const json = JSON.parse(cli(...flags, '--format', 'json'));
    assert.equal(json.id, id);
    if (key === 'title') assert.equal(json.props.title, sample);
    else assert.equal(json.props.mode, 'hologram');
    generate({ prompt, format: 'json' }, (result) => assert.deepEqual(JSON.parse(result), json));
    rejects(...flags, '--format', 'recipe');
    rejects(...flags, key === 'title' ? '--mode' : '--text', 'physical');
    generate({ ...args, prompt: 'conflict' });
    generate({ ...args, recipe: {} });
    generate({ ...args, [key]: null });
  }
  if (titles.length) {
    rejects('--title', titles[0].id, '--render', 'cutout');
    rejects('--prompt', '/dv-title ' + titles[0].id + ' 切图');
    generate({ title: titles[0].id, render: 'cutout' });
  }
  for (const { id, component } of titles) {
    generate({ title: id, text: sample, render: 'code' }, (code) => {
      assert(code.includes(component) && code.includes(id) && code.includes('renderMode={"code"}'));
      source.push(code);
    });
  }
  for (const { id } of scenes) {
    for (const mode of ['physical', 'hologram'])
      generate({ scene: id, mode }, (code) => {
        assert(code.includes('DvSandbox') && code.includes(id) && code.includes(mode));
        source.push(code);
      });
  }
  catalog({}, (info) => {
    assert.equal(info.titleCount, titles.length);
    assert.equal(info.sceneCount, scenes.length);
  });
  generate({ title: 'one', scene: 'two' });
  generate({ prompt: '/dv-scene' });
  generate({ prompt: '/dv-title' });
  return { titleCount: titles.length, sceneCount: scenes.length, titleFormat };
}

function checkMcp() {
  const request = (id, method, params) => JSON.stringify({ jsonrpc: '2.0', id, method, params });
  const input = [
    request(-2, 'initialize', { protocolVersion: '2025-06-18' }),
    request(undefined, 'notifications/initialized'),
    request(-1, 'tools/list'),
    ...calls.map(([name, args], i) => request(i, 'tools/call', { name, arguments: args })),
  ];
  const [init, list, ...results] = run('mcp.mjs', [], input.join('\n') + '\n')
    .split('\n')
    .map((s) => JSON.parse(s));
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.equal(list.result.tools.length, 2);
  assert.equal(results.length, calls.length);
  for (const { id, result } of results) {
    const [, args, check] = calls[id];
    const text = result.content[0].text;
    assert.equal(result.isError, !check, JSON.stringify(args) + ' ' + text.slice(0, 90));
    check?.(text);
  }
}

async function compile() {
  if (!source.length) return;
  // Resolve the archive's real exports from a separate consuming project.
  const modules = join(cwd, 'node_modules');
  mkdirSync(join(modules, '@aether-dv'), { recursive: true });
  symlinkSync(join(root, 'assets/ui'), join(modules, '@aether-dv/ui'), 'junction');
  symlinkSync(
    fileURLToPath(new URL('../../node_modules/@types', import.meta.url)),
    join(modules, '@types'),
    'junction',
  );
  const paths = source.map((code, i) => {
    const path = join(cwd, i + '.tsx');
    writeFileSync(path, code);
    return path;
  });
  const program = ts.createProgram(paths, {
    strict: true,
    noEmit: true,
    types: [],
    jsx: ts.JsxEmit.ReactJSX,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  });
  const issues = ts.getPreEmitDiagnostics(program);
  if (issues.length) assert.fail(ts.formatDiagnostics(issues.slice(0, 5), ts.createCompilerHost({})));
  // A declaration alone cannot guarantee a runnable import. Resolve every
  // entry point plus its scene chunks, title vectors and texture imports.
  await build({
    absWorkingDir: cwd,
    entryPoints: paths,
    outdir: 'build',
    format: 'esm',
    splitting: true,
    bundle: true,
    jsx: 'automatic',
    external: ['react', 'react-dom'],
    loader: { '.jpg': 'file', '.png': 'file' },
    write: false,
  });
}

try {
  for (const [name, bytes] of Object.entries(files)) {
    assert(name.startsWith('aether-dv-ui/') && !name.includes('\\') && !name.split('/').includes('..'), name);
    if (name.endsWith('/')) continue;
    const path = join(cwd, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
  }
  const summary = checkCli();
  checkMcp();
  await compile();
  console.log('Resource ZIP passed', { ...summary, mcpCalls: calls.length, strictTsx: source.length });
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
