// Run after npm run build. Offline smoke tests use the same local Chrome installation as the PSD tests.
const { playwright } = require('../psd/audit_svg_zoom.cjs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

async function run() {
  const dir = process.argv[3];
  if (dir) fs.mkdirSync(dir, { recursive: true });
  const url = pathToFileURL(process.argv[2] || path.resolve(__dirname, '../../dist/index.html')).href + '#sandbox';
  const browser = await playwright().chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      offline: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 360));
    });
    page.setDefaultTimeout(12000);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const view = page.locator('.cockpit-model');
    const camera = page.locator('.cockpit-viewer');
    const menu = page.locator('.sandbox-scenario');
    const button = (name) => view.getByRole('button', { name, exact: true });
    const ready = async () => {
      await page.locator('.cockpit-model[data-renderer="webgl"] canvas').waitFor();
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      );
      assert.equal(await page.locator('.cockpit-viewer canvas').count(), 1);
    };
    const shot = async (name, element = page) => {
      if (dir) await element.screenshot({ path: path.join(dir, name + '.png'), animations: 'disabled' });
    };
    const pin = () =>
      view
        .locator('.cockpit-map-point')
        .first()
        .evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)]);
    await ready();
    await shot('dashboard');
    assert.equal(await button('实景').getAttribute('aria-pressed'), 'true');
    assert.equal(await menu.count(), 6);
    for (let i = 0; i < 6; i++) {
      await menu.nth(i).click();
      await ready();
      await button('全息').click();
      await ready();
      const id = await view.getAttribute('data-scene');
      assert.equal(await view.locator('.cockpit-map-point:visible').count(), 3);
      assert.equal(await view.locator('img,svg.cockpit-vector').count(), 0);
      await shot(id + '-panel', view);
      await button('展开 3D').click();
      await ready();
      assert.equal((await view.boundingBox()).width, 1440);
      const home = await pin();
      await shot(id + '-default');
      await page.mouse.move(345, 628);
      await page.mouse.down();
      await page.mouse.move(521, 593, { steps: 4 });
      await page.mouse.up();
      await ready();
      assert.notDeepEqual(await pin(), home);
      await button('隐藏标记').click();
      await button('放大').click();
      await ready();
      await shot(id + '-orbit');
      await button('俯视').click();
      await ready();
      await shot(id + '-plan');
      await button('复位视角').click();
      await button('显示标记').click();
      await ready();
      assert((await pin()).every((v, i) => Math.abs(home[i] - v) < 1));
      await view.locator('.cockpit-map-point').first().click();
      const detail = view.locator('.cockpit-detail');
      await detail.waitFor();
      const selected = await detail.innerText();
      const before = await pin();
      const originalCanvas = await camera.locator('canvas').elementHandle();
      await button('实景').click();
      // The globe uses terrain and night-light imagery. All other physical
      // scenes must finish decoding their offline PBR arrays before capture.
      if (id !== 'cyber-sec') await camera.locator('canvas[data-pbr="ready"]').waitFor();
      await ready();
      const physicalPin = await pin();
      await shot(id + '-physical');
      assert.equal(await view.locator('.cockpit-map-point:visible').count(), 3);
      await button('星舰琥珀').click();
      await ready();
      assert.equal(await view.getAttribute('data-palette'), 'amber-ops');
      assert.equal(await page.locator('select[aria-label="切换主题"]').inputValue(), 'amber-ops');
      assert.equal(await button('实景').getAttribute('aria-pressed'), 'true');
      assert.equal(await detail.innerText(), selected);
      assert.deepEqual(await pin(), physicalPin);
      assert(await originalCanvas.evaluate((node) => node.isConnected));
      await button('组件原色').click();
      await button('全息').click();
      await ready();
      assert.equal(await view.getAttribute('data-palette'), 'original');
      assert.deepEqual(await pin(), before);
      await originalCanvas.dispose();
      await page.keyboard.press('Escape');
      await view.locator('.cockpit-detail').waitFor({ state: 'detached' });
      assert.equal(await button('切换近景').count(), 0);
      await button('复位视角').click();
      await button('实景').click();
      await ready();
      const initial = await pin();
      const shots = [];
      for (let j = 1; j <= 3; j++) {
        await button('切换近景').click();
        await ready();
        const pixels = await camera.locator('canvas').screenshot({ type: 'jpeg', quality: 78 });
        assert(!shots.some((previous) => previous.equals(pixels)), id + ' repeated close-up ' + j);
        shots.push(pixels);
        await shot(id + '-close-' + j, view);
      }
      await button('复位视角').click();
      await ready();
      assert((await pin()).every((v, i) => Math.abs(initial[i] - v) < 1));
      await button('全息').click();
      await ready();
      await page.keyboard.press('Escape');
      await page.locator('.cockpit-model:modal').waitFor({ state: 'hidden' });
      console.log(id, 'passed');
    }
    for (let i = 0; i < 13; i++) {
      await menu.nth(i % 6).click();
      await ready();
    }
    await button('自动巡览').click();
    const ref = await pin();
    await page.waitForFunction(
      (x) => Math.abs(parseFloat(document.querySelector('.cockpit-map-point').style.left) - x) > 0.5,
      ref[0],
    );
    await button('暂停巡览').click();
    await button('复位视角').click();
    await page.locator('.sandbox-present').click();
    await button('展开 3D').click();
    await camera.focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await view.getAttribute('data-scene'), 'smart-city');
    await page.keyboard.press('Escape');
    await page.locator('.sandbox-exit').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await ready();
    await shot('narrow');
    await button('展开 3D').click();
    await ready();
    await shot('narrow-modal');
    await button('收起场景').click();
    await menu.nth(2).click();
    await ready();
    await shot('narrow-globe', view);
    await page.setViewportSize({ width: 320, height: 740 });
    for (let i = 0; i < 6; i++) {
      await menu.nth(i).click();
      await ready();
      const pins = view.locator('.cockpit-map-point');
      for (let j = 0; j < 3; j++) {
        await pins.nth(j).click();
        await view.locator('.cockpit-detail').waitFor();
        await button('关闭节点详情').click();
      }
    }
    await camera
      .locator('canvas')
      .evaluate((canvas) => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await view.locator('.cockpit-fallback').waitFor();
    await button('重试').click();
    await ready();
    await page.evaluate(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args);
      };
    });
    await menu.nth(0).click();
    await view.locator('.cockpit-fallback').waitFor();
    await shot('fallback', view);
    assert.equal(await view.locator('canvas').count(), 0);
    assert.deepEqual(errors, []);
    console.log('Switching, tour, keyboard, presentation, narrow viewport, context recovery and fallback passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exit(1);
});
