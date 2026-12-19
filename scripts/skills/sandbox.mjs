// Build a single split module graph. The workbench exports the transitive
// JS dependencies of just the selected entry points. Textures stay outside
// this archive because they already exist in the offline viewer.
import { readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { zipSync } from 'fflate';

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = 'src/components/sandbox/three/';
const scenes = {
  'smart-city': { module: 'city', factory: 'buildCity', layers: [0, 1, 2, 3, 4, 5, 8], leaves: true },
  'smart-energy': { module: 'energy', factory: 'buildEnergy', layers: [0, 1, 2, 3, 5, 8] },
  'smart-park': { module: 'park', factory: 'buildPark', layers: [0, 1, 2, 3, 4, 5, 8], leaves: true },
  'aerospace-ops': { module: 'space', factory: 'buildSpace', layers: [6, 8], terrain: true },
  'ai-compute': { module: 'compute', factory: 'buildCompute', layers: [7, 8, 5] },
  'cyber-sec': { module: 'network', factory: 'buildNetwork', layers: [], terrain: true },
};

export async function buildSandboxTemplates() {
  const entryPoints = { index: 'scripts/skills/sandbox/component.jsx' };
  for (const [id, info] of Object.entries(scenes)) entryPoints[id] = src + info.module + '.ts';
  const { outputFiles, metafile } = await build({
    absWorkingDir: root,
    entryPoints,
    outdir: 'portable',
    write: false,
    metafile: true,
    platform: 'browser',
    format: 'esm',
    jsx: 'automatic',
    target: 'es2022',
    charset: 'utf8',
    minify: true,
    legalComments: 'none',
    bundle: true,
    splitting: true,
    chunkNames: 'part-[hash]',
    external: ['react', 'react/jsx-runtime'],
    plugins: [
      {
        name: 'portable-sandbox',
        setup(builder) {
          // mountModel reads this shared registry. Populate it only once a
          // selected model has loaded instead of importing every scene.
          builder.onLoad({ filter: /[\\/]three[\\/]models\.ts$/ }, () => ({
            contents: 'export const factories = Object.create(null);',
          }));
          builder.onResolve({ filter: /^\.\.\/index\.js$|^\.\/(textures|selection)\.js$/ }, ({ path }) => ({
            path,
            external: true,
          }));
          builder.onResolve({ filter: /^\.\/closeUps$/ }, () => ({ path: './selection.js', external: true }));
          builder.onResolve({ filter: /assets\/pbr\/maps$/ }, () => ({
            path: './textures.js',
            external: true,
          }));
          builder.onResolve({ filter: /\.jpg$/ }, ({ path }) => ({
            path: basename(path),
            namespace: 'texture',
          }));
          builder.onLoad({ filter: /.*/, namespace: 'texture' }, ({ path }) => ({
            contents:
              'import {assets} from "./textures.js";export default assets[' + JSON.stringify(path) + '];',
          }));
        },
      },
    ],
  });
  const contents = {};
  const dependencies = {};
  for (const [path, output] of Object.entries(metafile.outputs)) {
    dependencies[basename(path)] = output.imports.filter((i) => !i.external).map((i) => basename(i.path));
  }
  for (const f of outputFiles) contents[basename(f.path)] = f.contents;
  for (const [id, info] of Object.entries(scenes)) {
    if (!metafile.outputs['portable/' + id + '.js'].exports.includes(info.factory)) {
      throw new Error('Missing model factory ' + info.factory);
    }
  }
  contents['THREE-LICENSE.txt'] = await readFile(join(root, 'node_modules/three/LICENSE'));
  contents['pbr-credits.md'] = await readFile(join(root, 'src/assets/pbr/CREDITS.md'));
  contents['terrain-credits.md'] = await readFile(join(root, 'src/assets/terrain/CREDITS.md'));
  contents['index.d.ts'] = await readFile(join(root, 'scripts/skills/sandbox/index.d.ts'));
  const archive = zipSync(contents, { level: 8, mtime: new Date(2020, 0, 1) });
  const templates = JSON.stringify({
    scenes,
    dependencies,
    archive: Buffer.from(archive).toString('base64'),
  });
  const dest = new URL('./sandbox/templates.json', import.meta.url);
  if (templates !== (await readFile(dest, 'utf8').catch(() => ''))) await writeFile(dest, templates);
}
