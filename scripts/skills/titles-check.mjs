// node scripts/skills/titles-check.mjs <workbench Skill or React ZIP>
// Verify the exact selected assets against local sources without evaluating
// JavaScript from the archive or starting a browser.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strFromU8, unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../../', import.meta.url));
const local = (...path) => join(root, ...path);
const archive = process.argv[2];
if (!archive) throw Error('请指定工作台导出的 Skill 或 React ZIP 路径');
const files = unzipSync(readFileSync(archive), {
  filter: ({ name }) => name.endsWith('/resources.json') || name.includes('/ui/titles/'),
});
const kit = 'aether-dv-ui/references/resources.json';
const project = 'aether-example/resources.json';
const { titles, titleFormat } = JSON.parse(strFromU8(files[kit] || files[project]));
assert(titles.length && titleFormat === 'code', '资源包应仅包含 SVG 代码版标题');
const dir = files[kit] ? 'aether-dv-ui/assets/ui/titles/' : 'aether-example/vendor/ui/titles/';
const catalog = strFromU8(files[dir + 'catalog.js']);
const styles = JSON.parse(catalog.match(/^export const PSD_TITLE_STYLES = (.*);$/m)[1]);
assert.deepEqual(styles.map(style => style.id), titles.map(title => title.id));
assert.equal(new Set(styles.map(style => style.id)).size, styles.length);
assert(catalog.includes(`export const titleFormat = "${titleFormat}";`));

function vectorPart(folder, id) {
  const path = local('src/assets/psd-' + folder, id + '.json');
  if (existsSync(path)) return JSON.parse(readFileSync(path, 'utf8'));
}

function originalVector(id) {
  const authored = vectorPart('authored', id);
  const art = authored ?? vectorPart('vectors', id);
  return {
    ...art,
    details: authored ? undefined : vectorPart('details', id),
    hairlines: art.authoredGeometry ? art.hairlines : vectorPart('hairlines', id),
  };
}

const expected = ['index.js', 'index.d.ts', 'catalog.js'];
for (const [name, bytes] of Object.entries(files)) {
  if (!name.startsWith(dir)) continue;
  assert(!/data:image\/|<image\b|\.(?:png|webp|jpe?g|psd)\b|Photoshop|\/cutouts\//i.test(strFromU8(bytes)), name);
}

for (const [index, style] of styles.entries()) {
  const { id } = style;
  assert(/^[a-z0-9-]+$/.test(id));
  for (const key of ['name', 'category', 'width', 'height']) {
    assert.equal(style[key], titles[index][key], id + ' / ' + key);
  }
  assert(!style.source && !style.image && !style.artwork && !style.cutout && !style.cutoutSource && !style.textBox?.text, id);
  const file = 'vectors/' + id + '.js';
  expected.push(file);
  const match = /^export default JSON\.parse\((.*)\);\s*$/.exec(strFromU8(files[dir + file]));
  assert(match, file);
  assert.deepEqual(JSON.parse(JSON.parse(match[1])), JSON.parse(JSON.stringify(originalVector(id))), file);
}

const actual = Object.keys(files).filter(name => name.startsWith(dir));
assert.deepEqual(actual.sort(), expected.map(name => dir + name).sort());
console.log(`OK · ${styles.length} titles · ${titleFormat} · ${actual.length} files`);
