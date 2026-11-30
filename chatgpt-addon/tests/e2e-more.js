// End-to-end tests for: prompt queue, chains, ↑/↓ history, search inside
// messages, highlights, timestamps, folder colours/pins/drag-and-drop, chat
// width, automatic clean-up and right-click prompts.
// Run: node chatgpt-addon/tests/e2e-more.js
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');

const EXT = path.resolve(__dirname, '..');
const MOCK = fs.readFileSync(path.join(__dirname, 'mock-chatgpt.html'), 'utf8');
let failures = 0;
const ok = (cond, name, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
  if (!cond) failures++;
};
const DAY = 86400;
const now = () => Date.now() / 1000;
const API_CHATS = [
  { id: 'aaa-111', title: 'Photosynthesis basics', update_time: now() - 600 },
  { id: 'bbb-222', title: "Physics: Newton's laws", update_time: now() - 200 * DAY },
  { id: 'ccc-333', title: 'Malayalam essay help', update_time: now() - 300 * DAY },
  { id: 'ddd-444', title: 'Chemistry revision', update_time: now() - 400 * DAY }
];

(async () => {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'epg2-'));
  const ctx = await chromium.launchPersistentContext(userDir, {
    headless: true, channel: 'chromium', viewport: { width: 1400, height: 900 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`]
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://chatgpt.com' });
  const patches = [];
  await ctx.route('https://chatgpt.com/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/api/auth/session') return route.fulfill({ json: { accessToken: 't' } });
    if (url.pathname === '/backend-api/conversations') return route.fulfill({ json: { items: API_CHATS, total: API_CHATS.length } });
    const m = url.pathname.match(/^\/backend-api\/conversation\/([\w-]+)$/);
    if (m) {
      if (req.method() === 'PATCH') { patches.push({ id: m[1], body: JSON.parse(req.postData() || '{}') }); return route.fulfill({ json: { success: true } }); }
      return route.fulfill({ json: { title: 'x', current_node: 'n2', mapping: {
        n1: { parent: null, message: { id: 'u1', create_time: now() - 3 * DAY, author: { role: 'user' }, content: { content_type: 'text', parts: ['Explain photosynthesis'] } } },
        n2: { parent: 'n1', message: { id: 'a1', create_time: now() - 3 * DAY + 20, author: { role: 'assistant' }, content: { content_type: 'text', parts: ['…'] } } } } } });
    }
    if (req.resourceType() === 'document') return route.fulfill({ contentType: 'text/html', body: MOCK });
    return route.fulfill({ status: 404, body: '' });
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const answers = [];
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? answers.shift() || '' : undefined));
  await page.goto('https://chatgpt.com/c/aaa-111');
  await page.waitForSelector('#epg-host', { state: 'attached' });
  const S = (sel) => page.locator(`#epg-host >> ${sel}`);
  // Opens a panel tab and unfolds every section in it. Old tab names map to where their content lives now.
  const LEG = { export: 'chat', study: 'chat', rules: 'prompts', tools: 'chat' };
  const tab = async (name) => {
    await S(`.tabs button[data-tab="${LEG[name] || name}"]`).click();
    await page.waitForTimeout(300);
    await S('details.fold:not([open]) > summary').evaluateAll((els) => els.forEach((e) => e.click()));
    await page.waitForTimeout(250);
  };
  const sent = () => page.evaluate(() => window.sent.slice());
  const composer = () => page.locator('#prompt-textarea').innerText();
  await S('.launcher').click();
  await page.waitForTimeout(400);

  // ---- 1. prompt queue
  await tab('prompts');
  await S('.sec:has(h3:has-text("Prompt queue")) textarea').fill('First question\nSecond question\nThird question');
  await S('button:text-is("Add to queue")').click();
  await page.waitForTimeout(300);
  ok((await S('.qlist li').count()) === 3, 'queue: three prompts added');
  await S('button:has-text("Start (3)")').click();
  await page.waitForFunction(() => window.sent.length >= 3, null, { timeout: 20000 }).catch(() => {});
  const s1 = await sent();
  ok(s1.join('|') === 'First question|Second question|Third question', 'queue: sent in order, one after another', JSON.stringify(s1));
  await page.waitForTimeout(1500);
  ok(/Done/.test(await S('.qstatus').innerText().catch(() => '')), 'queue: reports done');

  // ---- 2. prompt chain (starter "Essay builder")
  await S('.pcard:has-text("Essay builder") button:text-is("Run chain")').click();
  await page.waitForTimeout(300);
  await S('.mbox input').nth(0).fill('monsoon');
  await S('.mbox input').nth(1).fill('8');
  await S('.mbox button:text-is("Run chain")').click();
  await page.waitForFunction(() => window.sent.length >= 7, null, { timeout: 30000 }).catch(() => {});
  const s2 = (await sent()).slice(3);
  ok(s2.length === 4 && s2[0].includes('essay on monsoon for Class 8') && s2[3].startsWith('Write a short conclusion'), 'chain: four steps sent with blanks filled', `${s2.length} steps`);

  // ---- 3. ↑/↓ prompt history
  await page.waitForTimeout(1500);
  await page.locator('#prompt-textarea').click();
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(250);
  const up1 = await composer();
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(250);
  const up2 = await composer();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  const down1 = await composer();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  const down2 = await composer();
  ok(up1.startsWith('Write a short conclusion') && up2.startsWith('Write the three main') && down1 === up1 && !down2.trim(), '↑/↓ cycles through past prompts', JSON.stringify([up1.slice(0, 20), up2.slice(0, 20), down2]));

  // ---- 4. timestamps
  await page.waitForTimeout(500);
  const stamp = await page.locator('[data-message-id="u1"]').getAttribute('data-epg-time');
  const htmlCls = await page.evaluate(() => document.documentElement.className);
  ok(!!stamp && /epg-times/.test(htmlCls), 'timestamps on messages (from ChatGPT\'s own data)', stamp);

  // ---- 5. highlights
  await page.evaluate(() => {
    const p = document.querySelector('[data-message-id="a1"] .markdown p');
    const t = p.firstChild; // "Plants make "
    const r = document.createRange();
    r.setStart(t, 0);
    r.setEnd(p.querySelector('strong').firstChild, 7); // through "glucose"
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });
  await page.waitForTimeout(300);
  ok(await S('.selbar:not(.hidden)').count() === 1, 'highlights: colour bar appears on selection');
  await S('.selbar .sw').first().click();
  await page.waitForTimeout(500);
  const hl = await page.evaluate(() => (CSS.highlights.get('epg-yellow') || { size: 0 }).size);
  ok(hl === 1, 'highlights: drawn with the CSS Highlight API (no page changes)', `${hl} range`);
  await tab('tools');
  const hlText = await S('.hl-t').first().innerText().catch(() => '');
  ok(hlText.startsWith('Plants make glucose'), 'highlights: listed in Tools', hlText.slice(0, 40));
  // note
  await page.evaluate(() => {
    const p = document.querySelector('[data-message-id="a1"] .markdown li');
    const r = document.createRange();
    r.selectNodeContents(p);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });
  await page.waitForTimeout(300);
  answers.push('exam point');
  await S('.selbar button:has-text("Note")').click();
  await page.waitForTimeout(600);
  ok(await S('.hl small:has-text("exam point")').count() === 1, 'highlights: note saved');
  await S('.hl button[title="Remove highlight"]').first().click();
  await page.waitForTimeout(500);
  ok(await S('.hl').count() === 1, 'highlights: remove');

  // ---- 6. chat width
  await tab('settings');
  await S('select[aria-label="Chat width"]').selectOption('wide');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.documentElement.classList.contains('epg-w-wide')), 'chat width: wide applied');
  await S('select[aria-label="Chat width"]').selectOption('default');

  // ---- 7. search inside messages (saved copies)
  await tab('chats');
  await S('.check:has-text("Search inside messages") input').check();
  await page.waitForTimeout(300);
  await S('input[type="search"]').fill('chlorophyll');
  await page.waitForTimeout(800);
  const hits = await S('.hit').count();
  ok(hits >= 1, 'search inside messages finds text in answers', `${hits} hits`);
  await S('.hit').first().click();
  await page.waitForTimeout(600);
  ok(await page.locator('.epg-flash').count() === 1, 'search result jumps to the message');
  await S('.check:has-text("Search inside messages") input').uncheck();
  await S('input[type="search"]').fill('');

  // ---- 8. folders: colour, pin, drag and drop
  answers.push('Revision', 'Science');
  await S('button:text-is("New folder")').click();
  await page.waitForTimeout(400);
  await S('button:text-is("New folder")').click();
  await page.waitForTimeout(400);
  const dot = await S('.frow:has-text("Science") .fdot').evaluate((e) => getComputedStyle(e).backgroundColor);
  await S('.frow:has-text("Science")').hover();
  await S('.frow:has-text("Science") button[title="Change colour"]').click();
  await page.waitForTimeout(400);
  const dot2 = await S('.frow:has-text("Science") .fdot').evaluate((e) => getComputedStyle(e).backgroundColor);
  ok(dot !== dot2, 'folders: colour changes', `${dot} → ${dot2}`);
  const order1 = await S('.frow[data-folder] .fname').allInnerTexts();
  await S('.frow:has-text("Science")').hover();
  await S('.frow:has-text("Science") button[title="Pin to top"]').click();
  await page.waitForTimeout(400);
  const names = (await S('.frow[data-folder] .fname').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
  ok(names[2].startsWith('Science') && order1.join().indexOf('Revision') < order1.join().indexOf('Science'), 'folders: pinned folder moves to the top', JSON.stringify(names.slice(2)));
  await S('.citem:has-text("Malayalam essay") .ctitle').dragTo(S('.frow:has-text("Revision")'));
  await page.waitForTimeout(600);
  ok(await S('.frow:has-text("Revision") .count').innerText() === '1', 'folders: drag a chat onto a folder');

  // ---- 9. automatic clean-up (Science folder chat is protected)
  await S('.citem:has-text("Newton") .ctitle').dragTo(S('.frow:has-text("Science")'));
  await page.waitForTimeout(500);
  await tab('settings');
  await S('select[aria-label="Automatic clean-up action"]').selectOption('archive');
  await page.waitForTimeout(400);
  await S('select[aria-label="Clean-up age"]').selectOption('180');
  await page.waitForTimeout(400);
  await S('button:text-is("Preview")').click();
  await page.waitForTimeout(800);
  const prev = await S('.toast').last().innerText();
  ok(/^1 chat older than 180 days would be archived/.test(prev), 'clean-up: preview skips chats in folders', prev);
  await S('button:text-is("Run now")').click();
  await page.waitForTimeout(1500);
  ok(patches.length === 1 && patches[0].id === 'ddd-444' && patches[0].body.is_archived, 'clean-up: archives only unprotected old chats', JSON.stringify(patches));

  // ---- 10. right-click prompts (calls the real menu handler in the service worker)
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const newPage = ctx.waitForEvent('page');
  await sw.evaluate(() => onMenuClick({ menuItemId: 'b:explain', selectionText: 'Osmosis is the movement of water across a membrane.' }, { url: 'https://example.com/biology', title: 'Biology notes', index: 0 }));
  const p2 = await newPage;
  ok(p2.url().startsWith('https://chatgpt.com/'), 'right-click prompt opens a new ChatGPT tab', p2.url().slice(0, 30));
  // Tabs the extension opens can't be routed to the mock page, so open the mock ourselves:
  // the saved prompt fills in the same way.
  await p2.close();
  const p3 = await ctx.newPage();
  await p3.goto('https://chatgpt.com/');
  await p3.waitForSelector('#epg-host', { state: 'attached' });
  await p3.waitForTimeout(2000);
  const filled = await p3.locator('#prompt-textarea').innerText();
  ok(filled.startsWith('Explain this simply') && filled.includes('Osmosis is the movement') && filled.includes('https://example.com/biology'), 'right-click prompt + selection land in the message box', filled.slice(0, 70));
  const menuCount = await sw.evaluate(() => new Promise((r) => chrome.contextMenus.removeAll(() => r(typeof BUILTIN !== 'undefined' ? BUILTIN.length : 0))));
  ok(menuCount === 5, 'right-click menu has built-in prompts', `${menuCount}`);

  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  await ctx.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
