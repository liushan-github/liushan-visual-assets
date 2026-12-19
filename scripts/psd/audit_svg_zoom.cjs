/** Audit the browser's actual title downloads against the Photoshop cutouts.
 *
 * npm run build
 * node scripts/psd/audit_svg_zoom.cjs --authored --out /tmp/title-zoom-baseline
 * node scripts/psd/audit_svg_zoom.cjs --out /tmp/title-zoom-final --save-svg
 * node scripts/psd/audit_svg_zoom.cjs --app http://127.0.0.1:5173 main-scene-002
 *
 * Requires Playwright and Chrome. Set PLAYWRIGHT_MODULE for a nonlocal install,
 * or BROWSER_CHANNEL=chromium for Playwright's bundled Chromium.
 */
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { parseArgs } = require('node:util');
const { homedir, tmpdir } = require('node:os');

const root = path.resolve(__dirname, '..', '..');
const { values: options, positionals: ids } = parseArgs({
  args: require.main === module ? process.argv.slice(2) : [],
  allowPositionals: true,
  options: {
    app: { type: 'string', default: path.join(root, 'dist/index.html') },
    out: { type: 'string', default: path.join(tmpdir(), 'aether-title-zoom') },
    authored: { type: 'boolean' },
    exact: { type: 'boolean' },
    category: { type: 'string' },
    focus: { type: 'string' },
    baseline: { type: 'string' },
    reviewed: { type: 'string' },
    'save-svg': { type: 'boolean' },
    resume: { type: 'boolean' },
    'retry-failed': { type: 'boolean' },
    'skip-images': { type: 'boolean' },
    workers: { type: 'string', default: '1' },
  },
});
const output = path.resolve(options.out);
const photoshop = path.join(root, 'Photoshop无字切图');
const assets = path.join(root, 'src/assets');

function appSource(input) {
  if (!/^https?:\/\//.test(input)) {
    const file = path.resolve(input);
    return { name: file, url: pathToFileURL(file).href, offline: true };
  }
  const url = new URL(input);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password) {
    throw Error('A development app URL must use a loopback address');
  }
  url.hash = '';
  return { name: url.href, url: url.href, offline: false };
}

function playwright() {
  const bundled = path.join(
    homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
  );
  return require(process.env.PLAYWRIGHT_MODULE || (
    fs.existsSync(bundled) ? bundled : 'playwright'
  ));
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readCatalog() {
  const folder = path.join(assets, 'psd-titles');
  const cutouts = new Map();
  for (const file of fs.readdirSync(photoshop, { recursive: true })) {
    const id = /__([^/]+)\.png$/.exec(file)?.[1];
    if (!id) continue;
    if (cutouts.has(id)) throw Error('Duplicate Photoshop cutout: ' + id);
    cutouts.set(id, file);
  }
  return fs.readdirSync(folder).flatMap(category => {
    const directory = path.join(folder, category);
    return fs.readdirSync(directory).filter(file => file.endsWith('catalog.json')).flatMap(file =>
      readJson(path.join(directory, file)).map(entry => ({
        ...entry,
        category,
        cutout: cutouts.get(entry.id),
        authored: fs.existsSync(path.join(assets, 'psd-authored', entry.id + '.json')),
        details: fs.existsSync(path.join(assets, 'psd-details', entry.id + '.json')),
      })),
    );
  });
}

async function renderComparison(input) {
  const { rawSvg, png, width, height, focus, saveImages } = input;
  const doc = new DOMParser().parseFromString(rawSvg, 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.localName !== 'svg' || doc.querySelector('parsererror')) throw Error('Invalid SVG XML');
  if (Number(svg.getAttribute('width')) !== width || Number(svg.getAttribute('height')) !== height ||
      svg.getAttribute('viewBox') !== `0 0 ${width} ${height}`) {
    throw Error('Export has different intrinsic coordinates than the catalog');
  }
  if (svg.querySelector('image, feImage, foreignObject, text')) throw Error('Export contains raster or text');
  if ([...svg.querySelectorAll('[href], [xlink\\:href]')].some(el =>
    (el.getAttribute('href') ?? el.getAttribute('xlink:href'))?.startsWith('#') === false,
  )) throw Error('Export refers to an external resource');

  // Keep the exact original definitions for every crop. Only the root
  // viewport changes. Reuse the immutable SVG body instead of serializing
  // every stop and mask once for each adjacent tile.
  const bodyBlob = new Blob([rawSvg.slice(rawSvg.indexOf('>')+1)]);
  function viewportBlob() {
    const start = new XMLSerializer().serializeToString(svg.cloneNode(false)).replace(/(?:\/>|><\/svg>)$/, '>');
    return new Blob([start,bodyBlob],{ type:'image/svg+xml' });
  }
  const dark = [8, 15, 25];
  const light = [228, 230, 236];
  const features = {
    authored: svg.hasAttribute('data-title-native'),
    precisionPatch: Boolean(svg.querySelector('[data-title-precision]')),
    smoothLight: svg.hasAttribute('data-title-contour-fit'),
    diagonalTrims: svg.querySelectorAll('clipPath[id$="-diagonals"]').length > 0,
    paths: svg.querySelectorAll('path').length,
    gradients: svg.querySelectorAll('linearGradient, radialGradient').length,
  };

  async function load(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  }

  function canvas(w, h) {
    const element = document.createElement('canvas');
    element.width = w;
    element.height = h;
    return element;
  }

  async function draw(reference, [x, y, w, h], scale) {
    const W = w * scale;
    const H = h * scale;
    const surface = canvas(W, H);
    const cx = surface.getContext('2d', { willReadFrequently: true });
    if (reference) {
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(reference, x, y, w, h, 0, 0, W, H);
    } else {
      // Rendering this resized document rasterizes its paths at 800%.
      // A thumbnail or an enlarged screenshot would not test the exported vector.
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
      const url = URL.createObjectURL(viewportBlob());
      try {
        cx.drawImage(await load(url), 0, 0);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return { surface, pixels: cx.getImageData(0, 0, W, H).data };
  }

  function compare(reference, vector, localMaps = false) {
    const total = reference.length / 4;
    const field = localMaps ? new Float32Array(total) : null;
    const value = localMaps ? new Float32Array(total) : null;
    const bins = new Uint32Array(256);
    let darkSum = 0;
    let lightSum = 0;
    let alphaSum = 0;
    let inkSum = 0;
    for (let p = 0, i = 0; p < total; p++, i += 4) {
      const wa = reference[i + 3] / 255;
      const wb = vector[i + 3] / 255;
      const deltaAlpha = wa - wb;
      let darkError = 0;
      let lightError = 0;
      let ink = 0;
      for (let c = 0; c < 3; c++) {
        const deltaInk = wa * reference[i + c] - wb * vector[i + c];
        darkError += Math.abs(deltaInk - deltaAlpha * dark[c]);
        lightError += Math.abs(deltaInk - deltaAlpha * light[c]);
        ink += wa * Math.abs(reference[i + c] - dark[c]);
      }
      alphaSum += Math.abs(deltaAlpha) * 255;
      darkSum += darkError;
      lightSum += lightError;
      inkSum += ink;
      bins[Math.round(darkError / 3)]++;
      if (localMaps) {
        field[p] = (darkError + lightError) / 6;
        value[p] = Math.max(ink / 3, reference[i + 3] * .42);
      }
    }
    let cutoff = 0;
    for (let seen = bins[0]; seen / total < .95; seen += bins[++cutoff]) {}
    const rounded = n => Number(n.toFixed(3));
    return {
      metrics: {
        darkMae: rounded(darkSum / (3 * total)),
        lightMae: rounded(lightSum / (3 * total)),
        alphaMae: rounded(alphaSum / total),
        darkP95: cutoff,
        darkRelative: inkSum > 0 ? rounded(100 * darkSum / inkSum) : null,
      },
      field,
      value,
    };
  }

  function positions(bound, window) {
    const step = Math.max(1, Math.floor(window / 2));
    const stops = [];
    for (let p = 0; p < bound - window; p += step) stops.push(p);
    return [...stops, bound - window];
  }

  function pickRegions(field, signal) {
    const w = Math.min(94, width);
    const h = Math.min(72, height);
    const candidates = [];
    for (const y of positions(height, h)) {
      for (const x of positions(width, w)) {
        let difference = 0;
        let edge = 0;
        let fine = 0;
        let glow = 0;
        for (let row = Math.max(1, y); row < Math.min(y + h, height - 1); row++) {
          for (let col = Math.max(1, x); col < Math.min(x + w, width - 1); col++) {
            const p = row * width + col;
            const v = signal[p];
            const horizontal = Math.abs(signal[p - 1] - signal[p + 1]);
            const vertical = Math.abs(signal[p - width] - signal[p + width]);
            const gradient = Math.max(horizontal, vertical);
            const curvature = Math.abs(4 * v - signal[p - 1] - signal[p + 1]
              - signal[p - width] - signal[p + width]);
            difference += field[p];
            edge += gradient;
            fine += Math.max(0, curvature - 18);
            if (gradient < 18 && curvature < 12) glow += gradient * (12 - curvature);
          }
        }
        candidates.push({ x, y, difference, edge, fine, glow });
      }
    }
    const manual = focus.map(([label, x, y, rw, rh]) => {
      if (x < 0 || y < 0 || rw < 1 || rh < 1 || x + rw > width || y + rh > height
          || rw > 160 || rh > 130 || ![x, y, rw, rh].every(Number.isInteger)) {
        throw Error('Invalid manual region: ' + label);
      }
      return { kind: label, viewBox: [x, y, rw, rh], source: 'selected' };
    });
    if (input.exact) return manual;
    const result = [...manual];
    const choices = [
      ['最大差异', 'difference'], ['细节', 'fine'], ['折角及边缘', 'edge'], ['缓变光效', 'glow'],
    ];
    // With a baseline, retain the matched windows and add one new outlier.
    // Avoid comparing the previous worst region to an unrelated new region.
    for (const [kind, metric] of input.matched ? choices.slice(0, 1) : choices) {
      const ranking = [...candidates].sort((a, b) => b[metric] - a[metric]);
      const candidate = ranking.find(({ x, y }) => result.every(({ viewBox: [lx, ly, lw, lh] }) => {
        const overlap = Math.max(0, Math.min(x + w, lx + lw) - Math.max(x, lx))
          * Math.max(0, Math.min(y + h, ly + lh) - Math.max(y, ly));
        return overlap / Math.min(w * h, lw * lh) < .6;
      }));
      if (candidate && (!input.matched || candidate === ranking[0])) result.push({ kind, viewBox: [candidate.x, candidate.y, w, h], source: 'automatic' });
    }
    return result;
  }

  function visual(surface) {
    const snapshot = canvas(surface.width, surface.height);
    const context = snapshot.getContext('2d');
    context.fillStyle = '#080f19';
    context.fillRect(0, 0, snapshot.width, snapshot.height);
    context.drawImage(surface, 0, 0);
    const encoded = input.lossless ? snapshot.toDataURL('image/png') : snapshot.toDataURL('image/webp', .89);
    return encoded.split(',')[1];
  }

  const pngImage = await load('data:image/png;base64,' + png);
  if (pngImage.naturalWidth !== width || pngImage.naturalHeight !== height) {
    throw Error('Photoshop cutout size differs from downloaded SVG');
  }
  const fullBox = [0, 0, width, height];
  const old = await draw(pngImage, fullBox, 1);
  const newVector = await draw(null, fullBox, 1);
  const full = compare(old.pixels, newVector.pixels, true);
  const regions = [];
  for (const region of pickRegions(full.field, full.value)) {
    const source = await draw(pngImage, region.viewBox, 8);
    const code = await draw(null, region.viewBox, 8);
    regions.push({
      ...region,
      metrics: compare(source.pixels, code.pixels).metrics,
      images: saveImages ? [visual(source.surface), visual(code.surface)] : [],
    });
  }
  if (!regions.length) throw Error('No 800% region was rendered');
  return { features, nativeSize: full.metrics, zoom: regions };
}

const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

function report(results, digest, reviewed, app) {
  const sorted = results.filter(row => !row.error).sort((a, b) => b.priority - a.priority);
  const failed = results.filter(row => row.error);
  const links = sorted.map(entry =>
    `<li data-category="${entry.category}"><a href="./${entry.id}/index.html">${escapeHtml(entry.name)}</a>
      <small>${entry.id} · ${entry.renderer.authored ? '精细重绘' : entry.renderer.precisionPatch ? '局部重绘' : entry.renderer.smoothLight ? '渐变重建' : '代码版'}${entry.renderer.diagonalTrims ? ' · 斜线拟合' : ''} · 暗底误差 ${entry.nativeSize.darkMae} · 800% 最大局部误差 ${entry.priority} · ${entry.zoom.length} 个局部 · ${reviewed[entry.id] ? '重点复核' : '自动检查'}</small></li>`,
  ).join('');
  const failures = failed.map(entry => `<li>${entry.id} <code>${escapeHtml(entry.error)}</code></li>`).join('');
  fs.writeFileSync(path.join(output, 'index.html'), `<!doctype html><meta charset="utf-8">
<title>PSD 标题 SVG 800% 检查</title><style>${reportStyle}</style>
<h1>PSD 标题 SVG 800% 检查</h1>
<p>${sorted.length} 款完成 · ${failed.length} 款失败 · ${app.offline ? '离线包' : '开发入口 HTML'} SHA-256 <code>${digest}</code></p>
<p>局部按与 Photoshop PNG 的暗底平均色差排列。自动指标用于确定复核顺序。</p>
<ol>${links}</ol>${failures ? `<h2>失败记录</h2><ul>${failures}</ul>` : ''}`);
}

const reportStyle = `html{color:#e4f0f9;background:#0d1725;font:15px system-ui}body{padding:24px;max-width:1300px;margin:auto}
a{color:#7deaff}small{display:block;color:#acc6db}li{margin-bottom:12px}code{font-family:ui-monospace,monospace}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:38px}
figure{margin:0}figcaption{margin-bottom:8px}img{display:block;width:auto;max-width:100%;height:auto}
section{border-top:1px solid #29405a}p{color:#bbcfde}`;

async function writeAsset(entry, results, rawSvg, reviewed) {
  const folder = path.join(output, entry.id);
  await fsp.mkdir(folder, { recursive: true });
  if (options['save-svg']) await fsp.writeFile(path.join(folder, entry.id + '.svg'), rawSvg);
  const sections = [];
  for (const [index, region] of results.zoom.entries()) {
    const filenames = [`${index}-ps.webp`, `${index}-svg.webp`];
    if (region.images.length) {
      await Promise.all(region.images.map((content, col) =>
        fsp.writeFile(path.join(folder, filenames[col]), Buffer.from(content, 'base64')),
      ));
    }
    const review = reviewed?.regions?.[region.kind];
    sections.push(`<section><h2>${escapeHtml(region.kind)}</h2>
    <p>原坐标 ${region.viewBox.join(', ')} · 暗底误差 ${region.metrics.darkMae} · 浅底误差 ${region.metrics.lightMae} · Alpha 误差 ${region.metrics.alphaMae}${review ? ' · ' + escapeHtml(review) : ''}</p>
    ${region.images.length ? `<div class="pair">${filenames.map((file, i) =>
      `<figure><figcaption>${i ? '下载 SVG 800%' : 'Photoshop PNG 800%'}</figcaption><a href="${file}"><img loading="lazy" src="${file}"></a></figure>`,
    ).join('')}</div>` : ''}</section>`);
    delete region.images;
  }
  await fsp.writeFile(path.join(folder, 'index.html'), `<!doctype html><meta charset="utf-8">
<title>${escapeHtml(entry.name)} 800% 对照</title><style>${reportStyle}</style>
<p><a href="../index.html">全部标题</a>${options['save-svg'] ? ` · <a href="./${entry.id}.svg">查看原尺寸实际下载 SVG</a>` : ''}</p>
<h1>${escapeHtml(entry.name)} <small>${entry.id} · ${entry.width} × ${entry.height}</small></h1>
<p>原尺寸色差 · 暗底 ${results.nativeSize.darkMae} · 浅底 ${results.nativeSize.lightMae} · Alpha ${results.nativeSize.alphaMae}</p>
${reviewed?.note ? `<p>${escapeHtml(reviewed.note)}</p>` : ''}${sections.join('')}`);
}

async function run() {
  // Re-download from the current app even when reusing matched windows.
  // Only reuse complete reports in the same folder with unchanged artwork.
  const previousFile = path.join(output, 'report.json');
  const previous = new Map((options.resume && options['save-svg'] && fs.existsSync(previousFile)
    ? readJson(previousFile).results : []).filter(v => !v.error).map(v => [v.id, v]));
  const focus = options.focus ? readJson(options.focus) : {};
  const baseline = new Map((options.baseline ? readJson(options.baseline).results : [])
    .filter(entry => !entry.error).map(entry => [entry.id, entry.zoom
      .map(z => [z.source === 'automatic' ? '上版' + z.kind + '位置' : z.kind, ...z.viewBox])]));
  const reviewed = options.reviewed ? readJson(options.reviewed) : {};
  const workerCount = Number(options.workers);
  if (!Number.isInteger(workerCount) || workerCount < 1 || workerCount > 4) {
    throw Error('Use between 1 and 4 workers');
  }
  const entries = readCatalog().filter(entry =>
    (!options.authored || entry.authored) && (!options.category || entry.category === options.category)
    && (!ids.length || ids.includes(entry.id)),
  );
  if (!entries.length || ids.some(id => !entries.some(entry => id === entry.id))) {
    throw Error('No matching title or an unknown title ID');
  }
  await fsp.mkdir(output, { recursive: true });
  const app = appSource(options.app);
  async function loadEntry() {
    if (app.offline) return fsp.readFile(app.name);
    const response = await fetch(app.url);
    if (!response.ok) throw Error('Could not load development app: ' + response.status);
    return Buffer.from(await response.arrayBuffer());
  }
  const html = await loadEntry();
  const digest = createHash('sha256').update(html).digest('hex');
  const results = [];
  if (options['retry-failed']) {
    const prior = readJson(previousFile);
    const catalog = new Map(entries.map(e => [e.id, e]));
    if (!app.offline || !prior.offline || prior.sha256 !== digest || !options['save-svg']
        || options['skip-images'] || prior.results.length !== catalog.size) {
      throw Error('Retry requires the same complete offline catalog and unchanged app.');
    }
    for (const record of prior.results) {
      if (!catalog.delete(record.id)) throw Error('Changed catalog');
      if (record.error) continue;
      const folder = path.join(output, record.id);
      if (fs.statSync(path.join(folder,record.id+'.svg')).size !== record.bytes
          || !record.zoom.every((z,j)=>['ps','svg'].every(t=>fs.existsSync(path.join(folder,j+'-'+t+'.webp'))))) {
        throw Error('Incomplete previous export '+record.id);
      }
      results.push(record);
    }
  }
  const complete = new Set(results.map(r=>r.id));
  const browser = await playwright().chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  try {
    await Promise.all(Array.from({ length: Math.min(workerCount, entries.length) }, async (_, worker) => {
      const env = await browser.newContext({
        acceptDownloads: true, offline: app.offline, viewport: { width: 1180, height: 810 },
      });
      const page = await env.newPage();
      const canvas = await env.newPage();
      try {
        for (let i = worker; i < entries.length; i += workerCount) {
          const entry = entries[i];
          if (complete.has(entry.id)) continue;
          try {
            if (!entry.cutout) throw Error('No corresponding Photoshop PNG in the source folder');
            await page.goto(app.url + `#titles/${entry.category}/${entry.id}`, {
              waitUntil: 'domcontentloaded', timeout: 90000,
            });
            const dialog = page.getByRole('dialog');
            await dialog.locator(`svg[data-title-vector="${entry.id}"]`).waitFor({ timeout: 15000 });
            await dialog.getByRole('combobox', { name: '代码版配色' }).selectOption('source');
            const pending = page.waitForEvent('download', { timeout: 15000 });
            await dialog.getByRole('button', { name: '下载 SVG', exact: true }).click();
            const download = await pending;
            const filename = await download.path();
            const rawSvg = await fsp.readFile(filename, 'utf8');
            if (download.suggestedFilename() !== entry.id + '.svg') {
              throw Error('Downloaded a different title: ' + download.suggestedFilename());
            }
            await download.delete();
            const png = (await fsp.readFile(path.join(photoshop, entry.cutout))).toString('base64');
            const saved = baseline.get(entry.id) ?? [];
            const extra = (focus[entry.id] || []).filter(z =>
              !saved.some(old => old.slice(1).every((v, j) => v === z[j + 1])));
            const prior = previous.get(entry.id);
            const folder = path.join(output, entry.id);
            const exportPath = path.join(folder, entry.id + '.svg');
            if (prior && !options['skip-images'] && entry.cutout === prior.reference
                && prior.name === entry.name && Boolean(reviewed[entry.id]) === prior.reviewed
                && prior.renderer.authored === entry.authored && prior.renderer.precisionPatch === entry.details
                && prior.size[0] === entry.width && prior.size[1] === entry.height
                && saved.length > 0 && [...saved, ...extra].every((s, j) => s.slice(1).every((v,k) => prior.zoom[j]?.viewBox[k] === v))
                && fs.existsSync(exportPath) && fs.existsSync(path.join(folder,'index.html'))
                && fs.statSync(path.join(photoshop,entry.cutout)).mtimeMs < fs.statSync(exportPath).mtimeMs
                && (!options.reviewed || fs.statSync(options.reviewed).mtimeMs < fs.statSync(exportPath).mtimeMs
                   || !prior.reviewed)
                && prior.zoom.every((z,j) => ['svg','ps'].every(t => fs.existsSync(path.join(folder,j+'-'+t+'.webp'))))
                && rawSvg === await fsp.readFile(exportPath,'utf8')) {
              results.push(prior);
              console.log(`[${results.length}/${entries.length}] ${entry.id} · identical download`);
              continue;
            }
            const comparison = await canvas.evaluate(renderComparison, {
              rawSvg, png, width: entry.width, height: entry.height,
              focus: [...saved, ...extra], exact: options.exact, matched: saved.length >= 4, saveImages: !options['skip-images'],
            });
            if (comparison.features.authored !== entry.authored || comparison.features.precisionPatch !== entry.details) {
              throw Error('Download does not match the current authored asset catalog. Rebuild the offline file.');
            }
            await writeAsset(entry, comparison, rawSvg, reviewed[entry.id]);
            results.push({
              id: entry.id, name: entry.name, category: entry.category,
              size: [entry.width, entry.height], reference: entry.cutout, bytes: Buffer.byteLength(rawSvg),
              renderer: comparison.features, nativeSize: comparison.nativeSize, zoom: comparison.zoom,
              priority: Math.max(...comparison.zoom.map(r => r.metrics.darkMae)),
              reviewed: Boolean(reviewed[entry.id]),
            });
            console.log(`[${results.length}/${entries.length}] ${entry.id} · ${comparison.zoom.length} windows`);
          } catch (error) {
            results.push({ id: entry.id, category: entry.category, error: error.message });
            console.error(`[${results.length}/${entries.length}] ${entry.id} · ${error.message}`);
          }
        }
      } finally {
        await env.close();
      }
    }));
  } finally {
    await browser.close();
  }
  results.sort((a, b) => a.id.localeCompare(b.id));
  if (app.offline && !html.equals(await loadEntry())) throw Error('The offline app changed during the audit. Run it again.');
  await fsp.writeFile(path.join(output, 'report.json'), JSON.stringify({
    version: 1, app: app.name, offline: app.offline, sha256: digest, zoomScale: 8, total: entries.length, results,
  }, null, 2) + '\n');
  report(results, digest, reviewed, app);
  console.log(path.join(output, 'index.html'));
  if (results.some(row => row.error)) process.exitCode = 1;
}

module.exports = { renderComparison, playwright, photoshop };
if (require.main === module) run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
