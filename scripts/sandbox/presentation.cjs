// Run with an offline HTML build, or pass an existing local Vite URL.
// node scripts/sandbox/presentation.cjs [dist/index.html] [optional-screenshot-directory]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('../psd/audit_svg_zoom.cjs');

const source = process.argv[2] || path.resolve(__dirname, '../../dist/index.html');
const base = /^https?:/.test(source) ? source : pathToFileURL(source).href;
const images = process.argv[3];

async function check() {
  if (images) fs.mkdirSync(images, { recursive: true });
  const browser = await playwright().chromium.launch({channel: 'chrome', args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', offline: base.startsWith('file:'),
    });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(30000);
    await page.goto(base+'#sandbox', {waitUntil:'domcontentloaded', timeout:90000});
    const stage = page.locator('.sandbox-stage');
    const present = page.locator('.sandbox-present');
    const exit = page.locator('.sandbox-exit');
    const model = page.locator('.cockpit-model');
    const button = name => page.getByRole('button', {name, exact:true});
    const ready = () => page.locator('.cockpit-model[data-renderer="webgl"] canvas').waitFor();
    const snapshot = async name => {
      if (!images) return;
      if (name.startsWith('full-')) {
        const scene = await model.getAttribute('data-scene');
        if (scene !== 'cyber-sec') await model.locator('canvas[data-pbr="ready"]').waitFor();
        // Include the planet's night lights, cloud cover and terrain after their texture upload.
        if (scene === 'cyber-sec' || scene === 'aerospace-ops') await page.waitForTimeout(1000);
      }
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await page.screenshot({ path: path.join(images, name+'.png'), animations: 'disabled' });
    };
    const fits = async selector => {
      await page.waitForFunction(selector => {
        const box = document.querySelector(selector);
        if (!box) return false;
        const r = box.getBoundingClientRect();
        return Math.abs(r.x)<1 && Math.abs(r.y)<1 && Math.abs(r.width-innerWidth)<1 &&
          Math.abs(r.height-innerHeight)<1 && box.scrollWidth<=box.clientWidth+1 &&
          box.scrollHeight<=box.clientHeight+1;
      },selector);
    };
    const native = selector => page.waitForFunction(selector =>
      selector ? document.fullscreenElement?.matches(selector) : !document.fullscreenElement, selector);
    const closed = async () => {
      await native(null);
      await exit.waitFor({ state:'hidden' });
      await page.waitForFunction(() => document.activeElement?.matches('.sandbox-present'));
    };
    const verifyFrames = async () => {
      const data = await stage.locator('.cockpit-module').evaluateAll(list => list.map(item => {
        const title=item.querySelector('[data-frame-heading]');
        return [item.dataset.frameVariant, title?.dataset.frameHeading,
          title?.clientHeight, title?.parentElement.style.padding, item.querySelector('[data-frame-art]')?.dataset.frameArt];
      }));
      assert.equal(data.length,6);
      const [name, heading, height, , art]=data[0];
      assert.equal(name,heading);
      assert.equal(name,art);
      assert.ok(height>0);
      for (const module of data) assert.deepEqual(module,data[0]);
      return name;
    };

    await ready();
    const original = await verifyFrames();
    await present.click();
    await native('.sandbox-stage');
    await fits('.sandbox-stage');
    await fits('.cockpit-screen');
    await model.locator('.cockpit-expand').click();
    await fits('.cockpit-model:modal');
    await page.keyboard.press('Escape');
    await page.locator('.cockpit-model:modal').waitFor({state:'hidden'});
    await native('.sandbox-stage');
    const variants=new Set();
    for (let i=0;i<6;i++) {
      const variant = await verifyFrames();
      variants.add(variant);
      await snapshot('full-'+variant);
      const current=await model.getAttribute('data-scene');
      await button('下一场景').click();
      await page.waitForFunction(name => document.querySelector('.cockpit-model')?.dataset.scene !== name,current);
      await ready();
      await native('.sandbox-stage');
    }
    assert.equal(variants.size,6);
    assert.equal(await verifyFrames(),original);
    await page.keyboard.press('Escape');
    await closed();

    await button('演示设置').click();
    const frames = page.getByLabel('模块边框');
    await frames.selectOption('mecha-alert');
    assert.equal(await verifyFrames(),'mecha-alert');
    await present.click();
    await native('.sandbox-stage');
    assert.equal(await verifyFrames(),'mecha-alert');
    await page.evaluate(() => document.exitFullscreen());
    await closed();
    await button('恢复默认').click();
    assert.equal(await verifyFrames(),original);

    await stage.locator('.cockpit-area .cockpit-inspect').last().click();
    await button('全屏预览').click();
    await native('.editor-preview');
    await fits('.editor-preview:fullscreen');
    await snapshot('editor-full');
    await button('退出全屏').click();
    await native(null);
    await page.locator('dialog.editor-fullscreen').waitFor({state:'hidden'});
    await page.evaluate(() => {
      document.location.hash='sandbox';
      HTMLElement.prototype.requestFullscreen = undefined;
      HTMLElement.prototype.webkitRequestFullscreen = undefined;
    });
    await ready();
    await present.click();
    await fits('.sandbox-stage');
    assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false);
    for(const [width,height] of [[390,844],[844,390],[768,1024],[667,375],[320,667]]) {
      await page.setViewportSize({width,height});
      await fits('.sandbox-stage');
      await fits('.cockpit-screen');
      await verifyFrames();
      await snapshot('fallback-'+width);
    }
    await model.locator('.cockpit-expand').click();
    await fits('.cockpit-model:modal');
    await model.locator('.cockpit-expand').click();
    await exit.click();
    await closed();
    await page.evaluate(() => {
      HTMLElement.prototype.requestFullscreen=()=>Promise.reject(new DOMException('Test denial','NotAllowedError'));
    });
    await present.click();
    await fits('.sandbox-stage');
    await button('上一场景').click();
    await ready();
    await page.keyboard.press('Escape');
    await closed();
    assert.deepEqual(errors,[]);
    console.log('Verified six dashboard presets, frame overrides, native fullscreen, viewport fallback, nested 3D, editor, Escape and focus restoration.');
  } finally {
    await browser.close();
  }
}
check().catch(err=>{console.error(err);process.exitCode=1;});
