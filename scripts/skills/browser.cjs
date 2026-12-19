// Usage: node scripts/skills/browser.cjs [dist/index.html | local Vite URL] [download directory]
const { playwright } = require('../psd/audit_svg_zoom.cjs');
const { unzipSync } = require('fflate');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const source = process.argv[2] || 'dist/index.html';
const base = source.startsWith('http') ? source : pathToFileURL(source).href;
const output = process.argv[3];
if (output) fs.mkdirSync(output, { recursive: true });
const kit = path.resolve(__dirname, '../../skills/aether-dv-ui');

async function run() {
  const browser = await playwright().chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 990 },
      offline: base.startsWith('file:'),
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(18000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    await page.goto(base + '#skills', { waitUntil: 'domcontentloaded', timeout: 90000 });
    const root = page.locator('.sk-studio');
    const button = (name) => root.getByRole('button', { name, exact: true });
    const capture = async (name) => {
      if (!output) return;
      await page.waitForTimeout(240);
      await page.screenshot({ path: path.join(output, name + '.png'), animations: 'disabled' });
    };
    const get = async (name, file) => {
      const download = page.waitForEvent('download');
      await button(name).click();
      const item = await download;
      if (output) await item.saveAs(path.join(output, file || item.suggestedFilename()));
      return fs.readFileSync(await item.path());
    };
    const fits = async () => {
      const clip = await page.locator('.app-content').evaluate((n) => n.scrollWidth - n.clientWidth);
      assert(clip <= 1, 'Overflow ' + clip);
    };
    await root.locator('.sk-screen').waitFor();
    await capture('studio');
    const bundle = await get('下载 Skill 包');
    assert(bundle.equals(fs.readFileSync(kit + '.zip')), 'Download is stale');
    const starter = unzipSync(await get('下载 React 工程'));
    const read = (name) => Buffer.from(starter['aether-example/' + name]).toString();
    assert.equal(read('vendor/ui/index.js'), fs.readFileSync(kit + '/assets/ui/index.js', 'utf8'));
    const recipe = JSON.parse(read('recipe.json'));
    assert.deepEqual(JSON.parse(read('result.json')).scenario.modules.length, 6);
    const replay = execFileSync(process.execPath, [kit + '/scripts/run.mjs', '--input', '-'], {
      input: read('recipe.json'),
      encoding: 'utf8',
    });
    assert.equal(replay.trimEnd(), read('src/Generated.tsx').trimEnd());
    await button('保存配方').click();
    await page.getByLabel('配方名称').fill('整屏回放');
    await button('保存').click();
    await button('选组件').click();
    await page.getByLabel('搜索包内组件').first().fill('chart-gauge');
    await button('试用').first().click();
    await button('输出 JSON').click();
    const resolved = async () => JSON.parse(await root.locator('.sk-result .sk-text').innerText());
    assert.equal((await resolved()).targetComponentId, 'chart-gauge');
    await page.getByLabel('需求文本').fill('/dv-chart gauge 83.5%');
    await button('运行 Skill').click();
    await page.getByLabel('生成主题').selectOption('amber-ops');
    await button('输出 JSON').click();
    assert.equal((await resolved()).resolvedTheme.id, 'amber-ops');
    assert.equal((await resolved()).configPatch.metricValue, '83.5');
    await button('效果预览').click();
    await capture('gauge');
    const single = unzipSync(await get('下载 React 工程', 'gauge.zip'));
    assert(Buffer.from(single['aether-example/src/Generated.tsx']).toString().includes('83.5'));
    await button('配方').click();
    const input = await get('下载', 'gauge.recipe.json');
    await button('导入配方').click();
    await page.getByLabel('配方 JSON').fill(JSON.stringify({ ...recipe, code: '<script>' }));
    await button('导入并运行').click();
    await page.getByRole('alert').waitFor();
    await page
      .locator('input[type=file]')
      .last()
      .setInputFiles({
        name: 'recipe.json',
        mimeType: 'application/json',
        buffer: Buffer.from(read('recipe.json')),
      });
    await page.waitForFunction(() => document.querySelector('dialog textarea')?.value.includes('skyline'));
    await button('导入并运行').click();
    await root.locator('.sk-screen').waitFor();
    await button('整屏回放').click();
    await button('删除配方 整屏回放').click();
    await button('删除').click();
    await button('导入配方').click();
    await page.getByLabel('配方 JSON').fill(input.toString());
    await button('导入并运行').click();
    await button('输出 JSON').click();
    assert.equal((await resolved()).configPatch.metricValue, '83.5');
    for (let i = 0; i < 7; i++) {
      await root.locator('.sk-side nav button').nth(i).click();
      await button('配方').click();
      assert.equal(JSON.parse(await root.locator('.sk-result .sk-text').innerText()).schemaVersion, '1.0');
    }
    await button('外部接入').click();
    await capture('connect');
    for (let i = 0; i < 3; i++) {
      await root.locator('.sk-manual header button').nth(i).click();
      assert((await root.locator('.sk-snippet').first().innerText()).includes('mkdir -p'));
    }
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 800 ? 844 : 920 });
      for (let i = 0; i < 4; i++) {
        await root.locator('.sk-side nav button').nth(i).click();
        await fits();
      }
      if (width === 390) await capture('connect-mobile');
    }
    await root.locator('.sk-filepanel summary').click();
    await button('组件清单').click();
    await fits();
    await page.getByLabel('搜索包内组件').fill('mecha-hive');
    await button('试用').first().click();
    await root.locator('.sk-single').waitFor();
    await fits();
    await root.locator('.sk-side nav button').first().click();
    await page.setViewportSize({ width: 390, height: 844 });
    await fits();
    await capture('mobile');
    await button('放大预览').click();
    await capture('mobile-preview');
    await page.keyboard.press('Escape');
    await root.locator('dialog').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    console.log(
      'Verified exact ZIP, React apps, CLI equivalence, 7 skills, saved/imported recipes, malformed input, four integrations and 5 widths.',
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
