import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));

// Do not traverse the browser-only glob imports or recursively include the
// generated skill in its own engine. The portable catalog lists code assets.
const portableResources = {
  name: 'aether-portable-resources',
  setup(builder) {
    builder.onResolve({ filter: /\/psdTitles$/ }, () => ({ path: 'titles', namespace: 'portable' }));
    builder.onResolve({ filter: /\/SKILL\.md\?raw$/ }, () => ({
      path: 'instructions',
      namespace: 'portable',
    }));
    builder.onLoad({ filter: /.*/, namespace: 'portable' }, ({ path }) => ({
      contents:
        path === 'titles'
          ? 'export const PSD_TITLE_CATEGORIES = {}, PSD_TITLE_STYLES = [];'
          : 'export default "";',
    }));
  },
};

async function thirdPartyNotice(inputs) {
  const packages = new Set();
  for (const [file, info] of Object.entries(inputs)) {
    const dir = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
    if (dir && info.bytesInOutput > 0) packages.add(dir);
  }
  const notices = [];
  for (const dir of [...packages].sort()) {
    const { name, version } = JSON.parse(await readFile(join(root, dir, 'package.json'), 'utf8'));
    const license = await readFile(join(root, dir, 'LICENSE'), 'utf8');
    notices.push(`/*! ${name} ${version}\n${license.trim().replaceAll('*/', '* /')}\n*/\n`);
  }
  return notices.join('');
}

/** Build on the host only. Neither exported ESM file needs node_modules. */
export async function buildCliPackage() {
  const { outputFiles, metafile } = await build({
    absWorkingDir: root,
    stdin: {
      resolveDir: root,
      contents: `
        export { AGENT_SKILLS, DASHBOARD_SCENARIOS, executeAgentSkill, generateAgentManifestJson } from './src/lib/skills/skillsEngine';
        export { validatePrompt, recipeLimit, recipeSchema, parseRecipe, createRecipe, executeRecipe } from './src/lib/skills/recipe';
        export { THEME_PRESETS } from './src/lib/types';
      `,
    },
    target: 'node18',
    platform: 'node',
    format: 'esm',
    charset: 'utf8',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.css': 'empty' },
    plugins: [portableResources],
    bundle: true,
    minify: true,
    write: false,
    metafile: true,
  });
  const [entry] = Object.values(metafile.outputs);
  if (outputFiles.length !== 1 || entry.imports.length) {
    throw new Error('Skill 引擎不能依赖独立的外部模块或资源。');
  }
  return {
    'scripts/engine.mjs': (await thirdPartyNotice(entry.inputs)) + outputFiles[0].text,
    'scripts/run.mjs': await readFile(new URL('./templates/run.mjs', import.meta.url), 'utf8'),
  };
}
