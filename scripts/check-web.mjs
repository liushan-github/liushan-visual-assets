// The deployed title library is SVG-only, even on the designer's computer.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, lstatSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const hash = data => createHash('sha256').update(data).digest('hex');
const allowed = new Set();
for (const folder of ['pbr', 'terrain', 'resource-previews']) {
  const dir = 'src/assets/' + folder;
  for (const name of readdirSync(dir)) {
    if (name.endsWith('.jpg')) allowed.add(hash(readFileSync(dir + '/' + name)));
  }
}

if (process.argv.includes('--index')) {
  const staged = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const file of staged) {
    if (/^(?:Photoshop[^/]*\/|PSD图层预览\/|src\/assets\/(?:psd-title-hierarchy\.json|psd-precision\/|scenes\/))|(?:\.private\.ts|\.ps[db]|\.webp|\.png|\.tiff?|\.gif|\.jpe?g)$/i.test(file)
      && !/^src\/assets\/(?:pbr|terrain|resource-previews)\/[^/]+\.jpg$/.test(file)) {
      throw Error('Remove private artwork from the Git index: ' + file);
    }
  }
  console.log('Git index checked:', staged.length, 'files');
}

if (!existsSync('dist-web/index.html')) throw Error('Missing web build');
let files = 0;
for (const name of readdirSync('dist-web',{recursive:true})) {
  const file = 'dist-web/' + name;
  const stat = lstatSync(file);
  if (stat.isDirectory()) continue;
  if (!stat.isFile()) throw Error('Unexpected link in web output: ' + name);
  const data = readFileSync(file);
  files++;
  if (name.endsWith('.jpg') && allowed.has(hash(data))) continue;
  if (!/\.(?:js|css|html)$/.test(name)) throw Error('Unexpected web asset: ' + name);
  const text = data.toString();
  for (const marker of ['Photoshop无字切图', 'Photoshop按层级切图', 'PSD图层预览', '下载无字 PNG', 'psd-title-hierarchy', '-art.webp']) {
    if (text.includes(marker)) throw Error('Private asset marker in ' + name + ': ' + marker);
  }
  for (const [,encoded] of text.matchAll(/data:image\/(?:png|webp|jpe?g|gif);base64,([A-Za-z0-9+/=]+)/gi)) {
    if (!allowed.has(hash(Buffer.from(encoded,'base64')))) throw Error('Unapproved inline bitmap in ' + name);
  }
}
console.log('SVG-only titles checked:', files, 'web files. Only 3D textures and scene previews may use bitmaps.');
