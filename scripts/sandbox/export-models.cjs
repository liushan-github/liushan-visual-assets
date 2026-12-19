// node scripts/sandbox/export-models.cjs OUTPUT_DIRECTORY
// Uses the same Playwright and Chrome setup as the existing offline artwork audits.
const fs = require('node:fs');
const path = require('node:path');
const { playwright } = require('../psd/audit_svg_zoom.cjs');
const esbuild = require('esbuild');

async function exportModels() {
  if (!process.argv[2]) throw Error('Specify the output directory for the six GLB files.');
  const dir = path.resolve(process.argv[2]);
  fs.mkdirSync(dir, { recursive: true });
  const code = await esbuild.build({
    entryPoints: [path.join(__dirname, 'bake.mjs')],
    loader: { '.jpg': 'dataurl' },
    write: false,
    bundle: true,
    format: 'iife',
  });
  const browser = await playwright().chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true });
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text());
    });
    await page.addScriptTag({ content: code.outputFiles[0].text });
    for (const id of await page.evaluate(() => window.modelIds)) {
      const pending = page.waitForEvent('download');
      const result = await page.evaluate((id) => window.bake(id), id);
      const file = await pending;
      const destination = path.join(dir, id + '.glb');
      await file.saveAs(destination);
      if (fs.statSync(destination).size !== result.bytes) throw Error('Incomplete file ' + id);
      console.log(result);
    }
  } finally {
    await browser.close();
  }
}
exportModels().catch((error) => {
  console.error(error);
  process.exit(1);
});
