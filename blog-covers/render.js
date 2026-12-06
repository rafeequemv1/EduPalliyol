// Wrap each svg/<slug>.svg illustration fragment in the shared background and export PNGs.
// Usage: node render.js [slug ...]   (no args = all)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const dir = __dirname;
const background = `
  <rect width="1600" height="900" fill="#eef4fc"/>
  <defs>
    <pattern id="bgdots" width="32" height="32" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="2" fill="#0b2c4b" opacity="0.07"/>
    </pattern>
  </defs>
  <rect width="1600" height="900" fill="url(#bgdots)"/>
  <circle cx="800" cy="450" r="360" fill="#ffffff" opacity="0.75"/>
  <circle cx="1390" cy="140" r="190" fill="#dbe9fb"/>
  <circle cx="190" cy="780" r="220" fill="#dbe9fb"/>
  <circle cx="1460" cy="760" r="60" fill="#ffd699" opacity="0.7"/>
  <circle cx="150" cy="150" r="34" fill="#ffd699" opacity="0.7"/>
  <rect x="0" y="884" width="1600" height="16" fill="#0b2c4b"/>
  <rect x="0" y="876" width="1600" height="8" fill="#ff9d01"/>`;

function wrap(fragment) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">${background}${fragment}</svg>`;
}

(async () => {
  const want = process.argv.slice(2);
  const files = fs.readdirSync(path.join(dir, 'svg')).filter((f) => f.endsWith('.svg'))
    .filter((f) => !want.length || want.includes(f.replace(/\.svg$/, '')));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  for (const f of files) {
    const svg = wrap(fs.readFileSync(path.join(dir, 'svg', f), 'utf8'));
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    const out = path.join(dir, 'png', f.replace(/\.svg$/, '.png'));
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1600, height: 900 } });
    console.log('ok', out);
  }
  await browser.close();
})();
