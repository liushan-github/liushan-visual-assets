// Compile the same SVG renderer as the viewer. The workbench supplies a
// selection-specific catalog at export time, and the host UI owns the theme.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export async function buildTitleTemplates() {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('./titles/entry.jsx', import.meta.url))],
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    target: 'es2020',
    charset: 'utf8',
    external: ['react', 'react/jsx-runtime', './catalog.js'],
    define: { 'import.meta.env.VITE_LOCAL_CUTOUTS': '"false"' },
    minify: true,
    legalComments: 'none',
    write: false,
    plugins: [
      {
        name: 'portable-title-dependencies',
        setup(builder) {
          builder.onResolve({ filter: /\/DvThemeProvider$/ }, () => ({
            path: '../index.js',
            external: true,
          }));
          builder.onResolve({ filter: /\/psdTitles$/ }, () => ({ path: './catalog.js', external: true }));
        },
      },
    ],
  });
  const dest = new URL('./titles/runtime.txt', import.meta.url);
  const runtime = outputFiles[0].text;
  if (runtime !== (await readFile(dest, 'utf8').catch(() => ''))) await writeFile(dest, runtime);
}
