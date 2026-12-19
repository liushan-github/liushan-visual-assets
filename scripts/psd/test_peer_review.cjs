/** Verify the packaged 800% evidence, offline and at native image size. */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { playwright } = require('./audit_svg_zoom.cjs');

async function check() {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '../../SVG放大核验'));
  const records = JSON.parse(readFileSync(path.join(root, 'checks.json')));
  const titles = records.filter(row => row.trials);
  const summary = JSON.parse(readFileSync(path.join(root, 'full/metrics96.json')));
  assert.equal(titles.length, 96);
  assert.equal(titles.length, new Set(titles.map(row => row.id)).size);
  assert.equal(summary.current.styles, titles.length);
  assert.equal(summary.sha256, JSON.parse(readFileSync(path.join(root, 'report.json'))).sha256);
  const browser = await playwright().chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 880 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', req => errors.push(req.url()));
    const ready = () => page.locator('#images img').evaluateAll(async images => {
      if (images.length !== 3) throw Error('Incomplete comparison');
      for (const img of images) {
        await img.decode();
        if (img.width !== img.naturalWidth || img.height !== img.naturalHeight) throw Error(img.src);
      }
    });
    const select = page.locator('#design');
    await page.goto(pathToFileURL(path.join(root, 'review96.html')).href);
    assert.equal(await select.locator('option').count(), titles.length);
    // Traverse the actual menus. A hash or stale image must not switch the
    // tested style after the user has already moved on to the next one.
    for (const row of titles) {
      await select.selectOption(row.id);
      await ready();
      assert.equal(await page.locator('#export').getAttribute('href'), row.id + '/' + row.id + '.svg');
      assert.equal(await page.locator('#phase option').count(), row.trials.length + 1);
      for (const trial of row.trials) {
        await page.selectOption('#phase', trial.image);
        await ready();
        assert.equal(await page.locator('figure:nth-child(2) img').getAttribute('src'), row.id + '/' + trial.image);
      }
      assert((await page.locator('#notes').innerText()).includes(row.latest.note));
    }
    await page.locator('#flip').focus();
    await page.keyboard.down('Space');
    await ready();
    const last = page.locator('figure:last-child img');
    assert.match(await last.getAttribute('src'), /peer-ps\.png$/);
    await page.keyboard.up('Space');
    await ready();
    assert.match(await last.getAttribute('src'), /peer\.png$/);
    await page.setViewportSize({ width: 365, height: 720 });
    await page.click('#wide');
    await ready();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log('Verified all', titles.length, 'title comparisons and every saved trial.');
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
