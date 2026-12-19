// Export the same paths and default palette used in the gallery. Each file
// also works as a standalone SVG without JavaScript, fonts or raster assets.
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = new URL('../src/assets/empty-states/', import.meta.url);
const server = await createServer({
  configFile: false, root, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  esbuild: { jsx: 'automatic' }, optimizeDeps: { noDiscovery: true },
});
try {
  const { DvEmptyIcon, EMPTY_STATE_PALETTES } = await server.ssrLoadModule('/src/lib/components/EmptyIcons.tsx');
  await mkdir(out, { recursive: true });
  for (const variant of Object.keys(EMPTY_STATE_PALETTES)) {
    const file = renderToStaticMarkup(createElement(DvEmptyIcon, { variant }), { identifierPrefix: variant });
    await writeFile(new URL(variant+'.svg', out), file+'\n');
    console.log(variant, file.length);
  }
} finally {
  await server.close();
}
