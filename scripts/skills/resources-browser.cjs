// node scripts/skills/resources-browser.cjs [dist/index.html or Vite URL] [destination]
const { playwright } = require('../psd/audit_svg_zoom.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');
const { unzipSync, strFromU8 } = require('fflate');
const from = process.argv[2] || 'dist/index.html',
  output = process.argv[3] || fs.mkdtempSync(path.join(tmpdir(), 'aether-ui-'));
const url = from.startsWith('http') ? from : pathToFileURL(from).href;
fs.mkdirSync(output, { recursive: true });
async function main() {
  const b = await playwright().chromium.launch({ channel: 'chrome' });
  try {
    const p = await b.newPage({
      viewport: { width: 1440, height: 990 },
      offline: url.startsWith('file:'),
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(23000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 240)));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 220));
    });
    await p.goto(url + '#skills/resources', { waitUntil: 'domcontentloaded', timeout: 90000 });
    const root = p.locator('.sk-studio'),
      pick = p.locator('.rp-browse');
    const button = (name) => root.getByRole('button', { name, exact: typeof name === 'string' });
    const tile = (id) => root.locator('[data-id="' + id + '"]');
    const tab = (kind) =>
      root.locator('.rp-tabs').getByRole('button', { name: new RegExp('^' + kind + '\\s') });
    const input = root.getByLabel('导入资源清单');
    const shot = async (name) => {
      await p.waitForTimeout(160);
      await p.screenshot({ path: path.join(output, name + '.png') });
    };
    async function save(button, name) {
      const [download] = await Promise.all([p.waitForEvent('download', { timeout: 70000 }), button.click()]);
      await download.saveAs(path.join(output, name));
      await root.locator('.rp-progress').waitFor({ state: 'hidden' });
      console.log(name, fs.statSync(path.join(output, name)).size);
    }
    await tile('main-design-001').waitFor();
    await p.waitForFunction(() =>
      [...document.querySelectorAll('.rp-tile')].every((tile) =>
        tile.querySelector('svg[data-title-vector]')?.dataset.titleVector === tile.dataset.id,
      ),
    );
    assert.equal(await pick.locator('.rp-picture img, .rp-picture image').count(), 0);
    assert.equal(await root.getByRole('button', { name: /PNG|切图/ }).count(), 0);
    await shot('vectors');
    await button('下一页').click();
    assert.equal(await root.getByLabel('跳转页码').inputValue(), '1');
    await button('上一页').click();
    const search = root.getByRole('searchbox');
    await search.fill('main-design-001');
    assert.equal(await pick.locator('.rp-tile').count(), 1);
    await button('全选搜索结果').click();
    await search.clear();
    await tab('小标题').click();
    await tile('section-001').click();
    await tab('小标题加框').click();
    await tile('framed-001').click();
    await tab('3D 沙盘').click();
    assert.equal(await pick.locator('.rp-tile').count(), 6);
    await tile('smart-park').click();
    await button('下载清单').waitFor();
    await shot('scenes');
    await save(button('下载清单'), 'resources.json');
    const manifest = JSON.parse(fs.readFileSync(path.join(output, 'resources.json'), 'utf8'));
    assert.deepEqual(
      manifest.titles.map((i) => i.id),
      ['main-design-001', 'section-001', 'framed-001'],
    );
    assert.deepEqual(
      manifest.scenes.map((i) => i.id),
      ['smart-park'],
    );
    assert.equal(manifest.titleFormat, 'code');
    await button('清空已选').click();
    await input.setInputFiles(path.join(output, 'resources.json'));
    await button(/导出 Skill 包 · 4 项/).waitFor();
    await input.setInputFiles({
      name: 'legacy.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...manifest, titleFormat: 'both' })),
    });
    await root.getByText(/标题已切换为 SVG 代码版/).waitFor();
    await input.setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...manifest, scenes: [{ id: '../bad' }] })),
    });
    await root.getByText(/未收录或重复/).waitFor();
    await button('关闭提示').click();
    await root.getByLabel('仅看已选').uncheck();
    await shot('titles');
    await button('外部接入').click();
    await root
      .getByText(/main-design-001.*smart-park/)
      .first()
      .waitFor();
    await button(/^按需打包/).click();
    await save(button(/导出 Skill 包 · 4 项/), 'sample.zip');
    await save(button('导出 React 工程'), 'aether-example.zip');
    const skill = unzipSync(fs.readFileSync(path.join(output, 'sample.zip')));
    const project = unzipSync(fs.readFileSync(path.join(output, 'aether-example.zip')));
    for (const archive of [skill, project]) {
      assert(!Object.keys(archive).some((name) => /\/cutouts\/|\.(psd|png|webp)$/i.test(name)));
    }
    const lib = 'aether-dv-ui/assets/ui/';
    assert.deepEqual(JSON.parse(strFromU8(skill['aether-dv-ui/references/resources.json'])), manifest);
    assert.deepEqual(JSON.parse(strFromU8(project['aether-example/resources.json'])), manifest);
    for (const entry of Object.keys(skill).filter((x) => x.startsWith(lib))) {
      assert.deepEqual(skill[entry], project['aether-example/vendor/ui/' + entry.slice(lib.length)], entry);
    }
    for (const name of [
      'titles/vectors/main-design-001.js',
      'titles/vectors/section-001.js',
      'titles/vectors/framed-001.js',
      'sandbox/smart-park.js',
      'sandbox/pbr-credits.md',
    ])
      assert(skill[lib + name], name);
    for (const name of [
      'titles/vectors/main-design-002.js',
      'titles/vectors/section-002.js',
      'sandbox/smart-city.js',
      'sandbox/terrain-credits.md',
    ])
      assert(!skill[lib + name], name);
    for (const width of [1024, 768, 390, 320, 1440]) {
      await p.setViewportSize({ width, height: width < 1000 ? 844 : 990 });
      await p.waitForTimeout(200);
      if (width === 390) await shot('mobile');
      const overflow = await root.evaluate((n) =>
        [n, ...n.querySelectorAll('.rp-layout,.rp-package,.rp-tabs,.sk-top,.rp-formats,.rp-browse')]
          .filter((x) => x.scrollWidth > x.clientWidth + 2)
          .map((x) => [x.className, x.clientWidth, x.scrollWidth]),
      );
      assert.deepEqual(overflow, [], width + 'px ' + JSON.stringify(overflow));
    }
    await button('全部加入').click();
    await button(/导出 Skill 包 · 296 项/).click();
    await button('取消打包').click();
    await root.getByText('已取消打包').waitFor();
    await save(button(/导出 Skill 包 · 296 项/), 'aether-dv-ui.zip');
    await button('清空已选').click();
    await save(button('导出基础 Skill 包'), 'base.zip');
    assert(
      fs
        .readFileSync(path.join(output, 'base.zip'))
        .equals(fs.readFileSync(path.resolve(__dirname, '../../skills/aether-dv-ui.zip'))),
    );
    assert.deepEqual(errors, []);
    console.log(
      'Resources OK: selection, search, pagination, manifest round trip, invalid IDs, client instructions, 5 widths, cancel, subset, full and base downloads.',
      output,
    );
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
