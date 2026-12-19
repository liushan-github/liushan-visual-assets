// Exercise the public React API from a freshly exported full Skill ZIP.
const { playwright } = require('../psd/audit_svg_zoom.cjs');
const { unzipSync } = require('fflate');
const { build } = require('esbuild');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const os = require('node:os');

const kit = process.argv[2] || 'skills/exports/full/aether-dv-ui.zip';
const output = process.argv[3];
const points = {
  'smart-city': [0.51, 0.51],
  'smart-energy': [0.515, 0.595],
  'ai-compute': [0.27, 0.66],
  'smart-park': [0.33, 0.48],
};
async function app(dir) {
  const prefix = 'aether-dv-ui/assets/ui/';
  const files = unzipSync(fs.readFileSync(kit), {
    filter: ({ name }) => name.startsWith(prefix) && !name.includes('/titles/'),
  });
  for (const [key, data] of Object.entries(files)) {
    const filename = path.resolve(dir, key.slice(prefix.length));
    assert(filename.startsWith(dir + path.sep));
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, data);
  }
  const res = await build({
    stdin: {
      contents: `
    import {createRoot} from 'react-dom/client';
    import {createElement} from 'react';
    import {DvSandbox} from './sandbox/index.js';
    const root=createRoot(document.getElementById('root'));
    window.hits=[];
    window.load=(scene,theme=null,mode='hologram')=>root.render(
      createElement(DvSandbox,{scene,theme,mode,controls:false,style:{height:'100vh'},onInspect:hit=>hits.push(hit)})
    );
  `,
      loader: 'js',
      resolveDir: dir,
    },
    nodePaths: [path.resolve('node_modules')],
    loader: { '.jpg': 'dataurl' },
    bundle: true,
    write: false,
    format: 'iife',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  return res.outputFiles[0].text;
}

async function main() {
  if (output) fs.mkdirSync(output, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-inspection-'));
  let browser;
  try {
    const code = await app(dir);
    browser = await playwright().chromium.launch({
      channel: 'chrome',
      args: ['--enable-unsafe-swiftshader'],
    });
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
      hasTouch: true,
      offline: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message.slice(0, 240)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 320));
    });
    await page.setContent('<style>body{margin:0}</style><div id="root"></div>');
    await page.addScriptTag({ content: code });
    const settle = () =>
      page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    const count = () => page.evaluate(() => hits.length);
    for (const [name, [u, v]] of Object.entries(points)) {
      const x = Math.round(960 * u),
        y = Math.round(540 * v);
      const load = async (theme = null, mode = 'hologram') => {
        await page.evaluate((args) => load(...args), [name, theme, mode]);
        await page.waitForSelector(
          '[data-scene="' + name + '"][data-mode="' + mode + '"][data-state=ready] canvas',
        );
        await settle();
      };
      await load();
      const n = await count();
      const before = await page.screenshot();
      await page.mouse.click(x, y);
      await settle();
      assert.equal(await count(), n + 1, name + ' tap');
      const hit = await page.evaluate(() => hits[hits.length - 1]);
      assert.equal(hit.scene, name);
      assert(hit.point.every(Number.isFinite));
      const after = await page.screenshot();
      assert(!before.equals(after), name + ' response missing');
      if (output) fs.writeFileSync(path.join(output, name + '.png'), after);
      await page.waitForTimeout(1100);
      await settle();
      assert(before.equals(await page.screenshot()), name + ' response leaked after timeout');
      await load('amber-ops');
      const amber = await page.screenshot();
      assert(!before.equals(amber), name + ' theme');
      await page.touchscreen.tap(x, y);
      await settle();
      assert.equal(await count(), n + 2, name + ' touch');
      assert(!amber.equals(await page.screenshot()), name + ' touch response');
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y + 3, { steps: 4 });
      await page.mouse.move(x, y, { steps: 4 });
      await page.mouse.up();
      assert.equal(await count(), n + 2, name + ' drag mistaken for tap');
      await page.mouse.wheel(0, -90);
      await settle();
      await page.mouse.click(x, y);
      assert.equal(await count(), n + 3, name + ' zoom');
      await load(null, 'physical');
      await page.mouse.click(x, y);
      assert.equal(await count(), n + 3, name + ' physical mode');
      await load();
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await settle();
      const frame = await page.screenshot();
      await page.waitForTimeout(280);
      await settle();
      assert(!frame.equals(await page.screenshot()), name + ' motion');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.deepEqual(errors, []);
      console.log(name, 'tap, timeout, touch, drag, zoom, theme, physical isolation, motion OK');
    }
  } finally {
    if (browser) await browser.close();
    fs.rmSync(dir, { recursive: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
