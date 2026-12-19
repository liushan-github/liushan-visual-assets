// node scripts/export-ornaments.mjs [output-directory]
// With no directory, validate the whole collection without writing assets.
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const output = process.argv[2];
const server = await createServer({
  configFile: false, root: fileURLToPath(new URL('../', import.meta.url)),
  appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null }, esbuild: { jsx: 'automatic' },
});

try {
  const { DvDecoration } = await server.ssrLoadModule('/src/lib/components/Decorations.tsx');
  const { ORNAMENTS } = await server.ssrLoadModule('/src/lib/components/ornaments/catalog.ts');
  const variants = new Set(ORNAMENTS.map(item => item.variant));
  assert.equal(variants.size, ORNAMENTS.length, 'Duplicate ornament variant');
  for (const [folder, showText] of [['default', true], ['text-free', false]]) {
    if (output) await mkdir(path.join(output, folder), { recursive: true });
    for (const variant of variants) {
      const markup = renderToStaticMarkup(createElement(DvDecoration, { variant, config: { showText } }),
        { identifierPrefix: folder + '-' + variant });
      const svg = markup.match(/<svg\b[^>]*>[\s\S]*<\/svg>/)?.[0].replace(/^(<svg\b[^>]*?) style="[^"]*"/, '$1');
      assert(svg?.includes('viewBox="0 0 '), variant);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|<(?:script|image|foreignObject)\b|base64,/, variant);
      if (!showText) assert.doesNotMatch(svg, /<text\b/, variant);
      const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
      const uniqueIds = new Set(ids);
      assert.equal(ids.length, uniqueIds.size, variant);
      for (const [, target] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
        assert(uniqueIds.has(target), variant + ' missing ' + target);
      }
      if (output) await writeFile(path.join(output, folder, variant + '.svg'), svg + '\n');
    }
    console.log(folder, variants.size, 'SVGs validated');
  }
} finally {
  await server.close();
}
