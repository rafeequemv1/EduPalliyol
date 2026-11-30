// Generates the website's product screenshots from the real extension running
// on a mock chat page. Run: node chatgpt-addon/tests/make-screenshots.js
// Writes PNGs to website/assets/raw/, then converts them to WebP with Python/Pillow.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const EXT = path.resolve(__dirname, '..');
const OUT = path.join(EXT, 'website', 'assets');
const RAW = path.join(OUT, 'raw');
const MOCK = fs.readFileSync(path.join(__dirname, 'marketing-mock.html'), 'utf8');
fs.mkdirSync(RAW, { recursive: true });

const day = 86400;
const now = Date.now() / 1000;
const CHATS = [
  ['aaa-111', 'Photosynthesis for Class 9', 0.1], ['bbb-222', "Newton's laws practice questions", 0.3],
  ['ccc-333', 'Malayalam essay: Onam', 0.5], ['ddd-444', 'Chemistry revision plan', 3], ['eee-555', 'History notes: Mughal empire', 4],
  ['fff-666', 'Physics: light and refraction', 5], ['ggg-777', 'Lesson plan: fractions', 6], ['hhh-888', 'Biology diagrams list', 6],
  ['iii-999', 'Maths: quadratic equations', 20], ['jjj-000', 'English grammar quiz', 25], ['kkk-111', 'Geography: monsoon', 28],
  ['lll-222', 'Old project ideas', 210], ['mmm-333', 'Trip planning 2025', 260], ['nnn-444', 'Random questions', 300]
].map(([id, title, d]) => ({ id, title, update_time: now - d * day }));

(async () => {
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'epg-shot-')), {
    headless: true, channel: 'chromium', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`]
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://chatgpt.com' });
  await ctx.route('https://chatgpt.com/**', (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/api/auth/session') return route.fulfill({ json: { accessToken: 't' } });
    if (u.pathname === '/backend-api/conversations') return route.fulfill({ json: { items: CHATS, total: CHATS.length } });
    if (route.request().resourceType() === 'document') return route.fulfill({ contentType: 'text/html', body: MOCK });
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await ctx.newPage();
  const answers = [];
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? answers.shift() || '' : undefined));
  await page.goto('https://chatgpt.com/c/aaa-111');
  await page.waitForSelector('#epg-host', { state: 'attached' });
  const S = (sel) => page.locator(`#epg-host >> ${sel}`);
  const tab = async (t) => { await S(`.tabs button[data-tab="${t}"]`).click(); await page.waitForTimeout(350); };
  // Open one tab with just one of its sections unfolded, scrolled into view.
  const fold = async (t, id) => {
    await tab(t);
    await S('details.fold').evaluateAll((els, want) => els.forEach((d) => { d.open = d.dataset.fold === want; }), id);
    await page.waitForTimeout(250);
    await S(`details[data-fold="${id}"]`).evaluate((d) => d.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(200);
  };
  const shot = async (name, clip) => { await page.screenshot({ path: path.join(RAW, `${name}.png`), clip }); console.log('saved', name); };
  const RIGHT = { x: 760, y: 0, width: 680, height: 720 }; // the panel plus a little of the chat

  // Seed: folders, tags, rules, a sent prompt and a draft.
  await page.evaluate(() => {});
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  await sw.evaluate(() => chrome.storage.local.set({
    folders: [
      { id: 'f1', name: 'Science', parentId: null, keywords: ['physics', 'chemistry', 'biology', 'photosynthesis'] },
      { id: 'f2', name: 'Physics', parentId: 'f1', keywords: [] },
      { id: 'f3', name: 'Languages', parentId: null, keywords: ['malayalam', 'english'] },
      { id: 'f4', name: 'Teaching', parentId: null, keywords: ['lesson'] }
    ],
    chatMeta: {
      'aaa-111': { title: 'Photosynthesis for Class 9', folderId: 'f1', tags: ['biology', 'exam'] },
      'bbb-222': { title: "Newton's laws practice questions", folderId: 'f2', tags: ['exam'] },
      'ccc-333': { title: 'Malayalam essay: Onam', folderId: 'f3' },
      'ggg-777': { title: 'Lesson plan: fractions', folderId: 'f4', tags: ['class-6'] },
      'fff-666': { title: 'Physics: light and refraction', folderId: 'f2' }
    },
    rules: { global: { text: 'Use British English\nNo emojis\nExplain like I am in Class 9\nCite sources with DOIs where possible', on: true }, folders: {}, chats: {} },
    sentPrompts: [{ text: 'Make 5 flashcards for revision', t: Date.now() - 120000, chatId: 'aaa-111', title: 'Photosynthesis for Class 9' },
      { text: 'Give me 3 sources I can cite', t: Date.now() - 600000, chatId: 'aaa-111', title: 'Photosynthesis for Class 9' }],
    drafts: { 'bbb-222': { text: 'Can you give me 10 numerical problems on Newton\'s second law, with answers at the end?', t: Date.now() - 3600000, title: "Newton's laws practice questions" } },
    usage: Array.from({ length: 34 }, (_, i) => ({ t: Date.now() - i * 3.5 * 3600000, m: i % 3 ? 'ChatGPT 5' : 'ChatGPT 5 Thinking' }))
  }));
  await page.reload();
  await page.waitForSelector('#epg-host', { state: 'attached' });
  await page.waitForTimeout(3200); // let the local copy save

  // HERO: Chats tab with folders, tags and all chats loaded
  await S('.launcher').click();
  await page.waitForTimeout(500);
  await shot('hero'); // opens on "This chat": quick actions first

  await tab('chats');
  await S('button:has-text("Load all chats")').click();
  await page.waitForTimeout(700);

  // CHATS: bulk select old chats with the date filter
  await S('select[aria-label="Filter by date"]').selectOption('old180');
  await page.waitForTimeout(400);
  await S('.chead button:has-text("Select all")').click();
  await page.waitForTimeout(300);
  await S('.body').evaluate((b) => { b.scrollTop = b.scrollHeight; });
  await page.waitForTimeout(200);
  await shot('show-chats', RIGHT);
  await S('.bulk-n button:has-text("clear")').click();
  await S('select[aria-label="Filter by date"]').selectOption('');

  // RULES
  await fold('prompts', 'rules');
  await shot('show-rules', RIGHT);

  // RECOVER: hide a message so the "not on the page" warning shows
  await page.evaluate(() => document.querySelector('[data-message-id="u3"]').closest('article').setAttribute('data-gone', '1'));
  await page.evaluate(() => document.querySelectorAll('[data-gone]').forEach((a) => a.remove()));
  await fold('settings', 'recover');
  await shot('show-recover', RIGHT);

  // STUDY: source check + flashcards
  await fold('chat', 'study');
  await S('.sec:has(h3:has-text("Work with")) select').selectOption({ index: 2 });
  await page.waitForTimeout(300);
  await S('button:has-text("Check sources in answer")').click();
  await page.waitForFunction(() => {
    const r = document.getElementById('epg-host').shadowRoot;
    return r.querySelectorAll('.ref').length >= 3 && !r.querySelector('.badge.pending');
  }, null, { timeout: 45000 }).catch(() => console.log('  (source check did not finish — Crossref unreachable?)'));
  await S('.sec:has(h3:has-text("Check sources"))').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(300);
  await shot('show-study', RIGHT);

  // EXPORT
  await fold('chat', 'export');
  await shot('show-export', RIGHT);

  // COPY FOR WORD / DOCS: close the panel and hover an answer
  await S('button[aria-label="Close"]').click();
  await page.waitForTimeout(400);
  await page.locator('#thread').evaluate((t) => { t.scrollTop = 0; });
  await page.locator('[data-message-id="a1"] h3').hover();
  await page.waitForTimeout(400);
  await shot('show-copy', { x: 280, y: 40, width: 940, height: 640 });

  // EQUATION copy bar
  await page.locator('[data-message-id="a1"] .katex-html').first().hover({ force: true });
  await page.waitForTimeout(400);
  await shot('show-math', { x: 280, y: 40, width: 940, height: 640 });

  // PROMPTS: the // palette
  await page.mouse.move(10, 10);
  await page.locator('#prompt-textarea').click();
  await page.keyboard.type('//');
  await page.waitForTimeout(400);
  await page.keyboard.type('ex');
  await page.waitForTimeout(300);
  await shot('show-prompts', { x: 260, y: 0, width: 1180, height: 900 });
  await page.keyboard.press('Escape');

  await ctx.close();

  // Convert to WebP (full size, 2x) with Pillow.
  execFileSync('python3', ['-I', '-c', `
import sys, os
from PIL import Image
raw, out = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(raw)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(raw, f)).convert('RGB')
    name = f[:-4]
    im.save(os.path.join(out, name + '.webp'), 'WEBP', quality=86, method=6)
    if name == 'hero':
        im.resize((1440, 900), Image.LANCZOS).save(os.path.join(out, 'hero-1440.webp'), 'WEBP', quality=86, method=6)
        og = im.resize((1440, 900), Image.LANCZOS).crop((240, 0, 1440, 630)).resize((1200, 630))
        og.save(os.path.join(out, 'og-image.png'))
    print(name, im.size)
`, RAW, OUT], { stdio: 'inherit' });
  fs.rmSync(RAW, { recursive: true, force: true }); // only the WebP files are published
})().catch((e) => { console.error(e); process.exit(1); });
