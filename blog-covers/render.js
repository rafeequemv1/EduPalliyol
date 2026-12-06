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
  <circle cx="800" cy="575" r="300" fill="#ffffff" opacity="0.75"/>
  <circle cx="1390" cy="140" r="190" fill="#dbe9fb"/>
  <circle cx="190" cy="780" r="220" fill="#dbe9fb"/>
  <circle cx="1460" cy="760" r="60" fill="#ffd699" opacity="0.7"/>
  <circle cx="110" cy="470" r="34" fill="#ffd699" opacity="0.7"/>
  <rect x="0" y="884" width="1600" height="16" fill="#0b2c4b"/>
  <rect x="0" y="876" width="1600" height="8" fill="#ff9d01"/>`;

const headlines = JSON.parse(fs.readFileSync(path.join(dir, 'headlines.json'), 'utf8'));
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// The illustration is drawn on the full 1600x900 canvas; it is scaled to 0.72 and moved down
// so the headline sits above it.
function wrap(fragment, slug) {
  const [kicker, title] = headlines[slug] || ['', ''];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" style="position:absolute;inset:0">${background}<g transform="translate(800 572) scale(0.72) translate(-800 -450)">${fragment}</g></svg>`;
  const head = title ? `<div style="position:absolute;left:0;right:0;top:46px;text-align:center;font-family:'Inter Display','Inter',sans-serif">
      <div style="display:inline-block;background:#ff9d01;color:#1f1300;font-weight:700;font-size:24px;letter-spacing:3px;text-transform:uppercase;padding:9px 22px;border-radius:999px">${esc(kicker)}</div>
      <div id="t" style="margin:18px auto 0;color:#0b2c4b;font-weight:800;font-size:80px;line-height:1.05;letter-spacing:-1.5px;white-space:nowrap;width:max-content">${esc(title)}</div>
    </div>` : '';
  return `<div style="position:relative;width:1600px;height:900px;overflow:hidden">${svg}${head}</div>`;
}

(async () => {
  const want = process.argv.slice(2);
  const files = fs.readdirSync(path.join(dir, 'svg')).filter((f) => f.endsWith('.svg'))
    .filter((f) => !want.length || want.includes(f.replace(/\.svg$/, '')));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  for (const f of files) {
    const html = wrap(fs.readFileSync(path.join(dir, 'svg', f), 'utf8'), f.replace(/\.svg$/, ''));
    await page.setContent(`<html><body style="margin:0">${html}</body></html>`);
    await page.evaluate(async () => { await document.fonts.ready; const t = document.getElementById('t'); if (t) { let s = 80; while (t.offsetWidth > 1380 && s > 50) { s -= 2; t.style.fontSize = s + 'px'; } } });
    const out = path.join(dir, 'png', f.replace(/\.svg$/, '.png'));
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1600, height: 900 } });
    console.log('ok', out);
  }
  await browser.close();
})();
