const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const { jobs, output } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    for (const job of jobs) {
      const buffer = await page.evaluate(({svg, width, height}) => new Promise((resolve, reject) => {
        const source = new Image();
        source.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(source, 0, 0, width, height);
          resolve(canvas.toDataURL('image/png').split(',')[1]);
        };
        source.onerror = () => reject(new Error('Failed to decode native shape SVG'));
        source.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      }), job);
      fs.writeFileSync(output + '/' + job.filename, Buffer.from(buffer, 'base64'));
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
