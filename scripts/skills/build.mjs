// Rebuild both the directory an agent can use directly and the identical
// offline download. Only explicitly selected, portable files may enter it.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync, strToU8 } from 'fflate';
import { buildUiPackage } from './ui-package.mjs';
import { buildCliPackage } from './cli-package.mjs';

import { buildTitleTemplates } from './titles.mjs';
import { buildSandboxTemplates } from './sandbox.mjs';

await Promise.all([buildTitleTemplates(), buildSandboxTemplates()]);
const parent = fileURLToPath(new URL('../../skills/', import.meta.url));
const name = 'aether-dv-ui',
  dir = join(parent, name);
const read = (key) => readFile(join(dir, key), 'utf8');
const files = await buildCliPackage();
const engine = await import(
  'data:text/javascript;base64,' + Buffer.from(files['scripts/engine.mjs']).toString('base64')
);
const manifest = JSON.parse(engine.generateAgentManifestJson());
delete manifest.psdTitles;
delete manifest.psdTitleMode;
manifest.portable = {
  componentPackage: 'assets/ui',
  cli: 'scripts/run.mjs',
  mcp: 'scripts/mcp.mjs',
  recipeSchema: 'references/recipe.schema.json',
};
files['references/manifest.json'] = JSON.stringify(manifest, null, 2) + '\n';
files['references/recipe.schema.json'] = JSON.stringify(engine.recipeSchema, null, 2) + '\n';
files['references/example.recipe.json'] =
  JSON.stringify(
    engine.createRecipe(engine.executeAgentSkill('/dv-chart 使用 gauge，读数 83.5%，主色 #62E9EA')),
    null,
    2,
  ) + '\n';
for (const [key, text] of Object.entries(await buildUiPackage())) files['assets/ui/' + key] = text;
for (const key of [
  'SKILL.md',
  'agents/openai.yaml',
  'references/integration.md',
  'references/components.md',
  'scripts/mcp.mjs',
  'scripts/resources.mjs',
])
  files[key] = await read(key);
const packed = {};
for (const key of Object.keys(files).sort()) {
  if (key.includes('..') || key.startsWith('/') || key.includes('\\'))
    throw Error('Invalid package key ' + key);
  const text = files[key];
  if (typeof text !== 'string' || text.includes('/Users/') || text.includes('data:image/jpeg;base64,'))
    throw Error('Non-portable content in ' + key);
  if ((await read(key).catch(() => null)) !== text) {
    await mkdir(dirname(join(dir, key)), { recursive: true });
    await writeFile(join(dir, key), text);
  }
  packed[name + '/' + key] = strToU8(text);
}
const archive = zipSync(packed, { level: 7, mtime: new Date(2020, 0, 1) });
await writeFile(join(parent, name + '.zip'), archive);
console.log(
  'Skill package',
  Object.keys(files).length,
  'files,',
  manifest.skills.length,
  'skills,',
  manifest.components.length,
  'components,',
  archive.length,
  'bytes',
);
