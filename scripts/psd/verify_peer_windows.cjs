/** Regenerate the exact review crops even when the highest error moved. */
const {renderComparison, playwright, photoshop} = require('./audit_svg_zoom.cjs');
const {readFileSync, writeFileSync} = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

async function run() {
  const [folder, records, ...ids] = process.argv.slice(2);
  const forcePng = ids[0] === '--png';
  if (forcePng) ids.shift();
  const rows = JSON.parse(readFileSync(records, 'utf8'));
  const meta = new Map(JSON.parse(readFileSync(path.join(folder,'report.json'))).results.map(x => [x.id,x]));
  const selected = rows.filter(r => !ids.length || ids.includes(r.id));
  if (ids.some(id => !selected.some(row => row.id===id))) throw Error('Unknown review item');
  const browser = await playwright().chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({offline:true});
    for (const {id, box, lossless: savedPng} of selected) {
      const lossless = forcePng || Boolean(savedPng);
      const ext = lossless ? '.png' : '.webp';
      const {size:[width,height],reference} = meta.get(id);
      const dest = path.join(folder,id);
      const rawSvg = readFileSync(path.join(dest,id+'.svg'),'utf8');
      const png = readFileSync(path.join(photoshop,reference)).toString('base64');
      const {zoom:[region]} = await page.evaluate(renderComparison, {
        width, height, png, rawSvg, focus:[['复检',...box]], matched:true, saveImages:true, exact:true, lossless,
      });
      if (region.viewBox.some((v,i)=>box[i]!==v)) throw Error('Invalid crop '+id);
      writeFileSync(path.join(dest,'peer-ps'+ext),Buffer.from(region.images[0],'base64'));
      writeFileSync(path.join(dest,'peer'+ext),Buffer.from(region.images[1],'base64'));
      console.log(id,createHash('sha256').update(rawSvg+png).digest('hex'),region.metrics.darkMae);
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode=1; });
