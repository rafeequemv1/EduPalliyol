// End-to-end test: loads the real extension into Chromium and serves a mock
// ChatGPT page at https://chatgpt.com, with mocked ChatGPT API endpoints.
// Run: node chatgpt-addon/tests/e2e.js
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

const API_CHATS = [
  { id: 'aaa-111', title: 'Photosynthesis basics', update_time: 5 },
  { id: 'bbb-222', title: "Physics: Newton's laws", update_time: 4 },
  { id: 'ccc-333', title: 'Malayalam essay help', update_time: 3 },
  { id: 'ddd-444', title: 'Chemistry revision', update_time: 2 },
  { id: 'eee-555', title: 'History notes', update_time: 1 }
];

(async () => {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'epg-'));
  const ctx = await chromium.launchPersistentContext(userDir, {
    headless: true,
    channel: 'chromium',
    acceptDownloads: true,
    viewport: { width: 1400, height: 900 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`]
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://chatgpt.com' });

  const patches = [];
  await ctx.route('https://chatgpt.com/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/api/auth/session') return route.fulfill({ json: { accessToken: 'test-token' } });
    if (url.pathname === '/backend-api/conversations') return route.fulfill({ json: { items: API_CHATS, total: API_CHATS.length } });
    const m = url.pathname.match(/^\/backend-api\/conversation\/([\w-]+)$/);
    if (m) {
      if (req.method() === 'PATCH') {
        patches.push({ id: m[1], body: JSON.parse(req.postData() || '{}'), auth: req.headers().authorization });
        return route.fulfill({ json: { success: true } });
      }
      return route.fulfill({
        json: {
          title: API_CHATS.find((c) => c.id === m[1]).title,
          current_node: 'n3',
          mapping: {
            n0: { parent: null, message: null },
            n1: { parent: 'n0', message: { author: { role: 'user' }, content: { content_type: 'text', parts: ['What is inertia?'] } } },
            n2: { parent: 'n1', message: { author: { role: 'assistant' }, content: { content_type: 'text', parts: ['Inertia is **resistance** to change in motion.'] } } },
            n3: { parent: 'n2', message: { author: { role: 'system' }, content: { content_type: 'text', parts: ['hidden'] } } }
          }
        }
      });
    }
    if (req.resourceType() === 'document') return route.fulfill({ contentType: 'text/html', body: MOCK });
    return route.fulfill({ status: 404, body: '' });
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && m.text().includes('[EPG]')) errors.push(m.text()); });
  const dialogAnswers = [];
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? dialogAnswers.shift() || '' : undefined));

  await page.goto('https://chatgpt.com/c/aaa-111');
  await page.waitForSelector('#epg-host', { state: 'attached', timeout: 10000 });
  ok(true, 'content script mounted');

  const S = (sel) => page.locator(`#epg-host >> ${sel}`);
  const tab = async (name) => { await S(`.tabs button[data-tab="${name}"]`).click(); await page.waitForTimeout(250); };

  // ---- open panel
  await S('.launcher').click();
  await page.waitForTimeout(400);
  ok(await S('.panel.open').count() === 1, 'panel opens from launcher');

  // ---- chats: sidebar list
  ok(await S('.citem').count() === 3, 'chats tab lists sidebar chats', `${await S('.citem').count()}`);

  // ---- folders
  dialogAnswers.push('Science');
  await S('button:has-text("New folder")').click();
  await page.waitForTimeout(400);
  ok(await S('.frow:has-text("Science")').count() === 1, 'create folder');
  await S('.sec:has(h3:has-text("This chat")) select').selectOption({ label: 'Science' });
  await page.waitForTimeout(400);
  ok(await S('.frow:has-text("Science") .count').innerText() === '1', 'assign current chat to folder');
  await S('.sec:has(h3:has-text("This chat")) input').fill('biology, exam');
  await S('.sec:has(h3:has-text("This chat")) input').press('Tab');
  await page.waitForTimeout(400);
  ok(await S('.citem.cur .chip:has-text("#biology")').count() === 1, 'tags saved and shown');

  // subfolder + keyword autosort
  dialogAnswers.push('Physics');
  await S('.frow:has-text("Science")').hover();
  await S('.frow:has-text("Science") button[title="New subfolder"]').click();
  await page.waitForTimeout(400);
  dialogAnswers.push('physics, newton');
  await S('.frow:has-text("Physics")').hover();
  await S('.frow:has-text("Physics") button[title="Auto-sort keywords"]').click();
  await page.waitForTimeout(300);
  await S('button:has-text("Auto-sort")').click();
  await page.waitForTimeout(400);
  ok(await S('.frow:has-text("Physics") .count').innerText() === '1', 'auto-sort by keyword into subfolder');
  await S('.frow:has-text("Science") .fname').click();
  await page.waitForTimeout(300);
  ok(await S('.citem').count() === 2, 'folder filter includes subfolders');
  await S('.frow:has-text("All chats") .fname').click();
  await page.waitForTimeout(300);

  // ---- load all chats via API
  await S('button:has-text("Load all chats")').click();
  await page.waitForTimeout(800);
  ok(await S('.citem').count() === 5, 'load all chats from API', `${await S('.citem').count()}`);

  // search
  await S('input[type="search"]').fill('history');
  await page.waitForTimeout(200);
  ok(await S('.citem').count() === 1, 'search filters chats');
  await S('input[type="search"]').fill('');
  await page.waitForTimeout(200);

  // ---- bulk export
  await S('.citem:has-text("Chemistry") input').check();
  await S('.citem:has-text("History") input').check();
  ok((await S('.bulk-n').innerText()).startsWith('2 selected'), 'bulk bar shows selection');
  const [dl] = await Promise.all([page.waitForEvent('download'), S('.bulk button:has-text("Export")').click()]);
  const bulkMd = fs.readFileSync(await dl.path(), 'utf8');
  ok(bulkMd.includes('# Chemistry revision') && bulkMd.includes('Inertia is **resistance**') && !bulkMd.includes('hidden'), 'bulk export to Markdown');

  // ---- bulk archive
  await S('.bulk button:has-text("Archive")').click();
  await page.waitForTimeout(1200);
  ok(patches.length === 2 && patches.every((p) => p.body.is_archived === true && p.auth === 'Bearer test-token'), 'bulk archive calls ChatGPT API', JSON.stringify(patches));
  ok(await S('.citem').count() === 3, 'archived chats removed from list');

  // ---- export current chat
  await tab('export');
  ok(await S('.mitem').count() === 4, 'export lists messages');
  const [mdDl] = await Promise.all([page.waitForEvent('download'), S("button.btn:text-is(\"Markdown\")").click()]);
  const md = fs.readFileSync(await mdDl.path(), 'utf8');
  ok(md.includes('$6CO_2$'), 'inline equation → $LaTeX$');
  ok(md.includes('$$\nE = h\\nu\n$$'), 'display equation → $$LaTeX$$');
  ok(md.includes('```python\nprint("hi")\nx = 1\n```') && !md.includes('Copy code'), 'code block with language, no button text');
  ok(md.includes('| Term | Meaning |') && md.includes('| Chlorophyll | Green pigment |'), 'table → Markdown table');
  ok(md.includes('- Needs sunlight\n  - and chlorophyll'), 'nested list');
  ok(md.includes('## You\n\nExplain photosynthesis'), 'role headings');
  if (process.env.SHOW) console.log(md);

  // only answers
  await S("button:text-is(\"Answers\")").click();
  const [mdDl2] = await Promise.all([page.waitForEvent('download'), S("button.btn:text-is(\"Markdown\")").click()]);
  const md2 = fs.readFileSync(await mdDl2.path(), 'utf8');
  ok(!md2.includes('Explain photosynthesis') && md2.includes('Photosynthesis'), 'selective export (answers only)');
  await S("button:text-is(\"All\")").click();

  const [docDl] = await Promise.all([page.waitForEvent('download'), S("button:text-is(\"Word\")").click()]);
  const doc = fs.readFileSync(await docDl.path(), 'utf8');
  ok(docDl.suggestedFilename().endsWith('.doc') && doc.includes('urn:schemas-microsoft-com:office:word') && doc.includes('<table>'), 'Word export');

  // ---- prompts
  await tab('prompts');
  ok(await S('.pcard').count() >= 10, 'starter prompts seeded');
  await S('.pcard:has-text("Explain simply") button:has-text("Use")').first().click();
  await page.waitForTimeout(200);
  await S('.mbox input').nth(0).fill('osmosis');
  await S('.mbox input').nth(1).fill('8');
  await S('.mbox button:has-text("Insert")').first().click();
  await page.waitForTimeout(300);
  const comp1 = await page.locator('#prompt-textarea').innerText();
  ok(comp1.includes('Explain osmosis to a Class 8 student'), 'prompt with variables inserted', comp1.slice(0, 60));
  await page.evaluate(() => (document.getElementById('prompt-textarea').innerHTML = ''));

  // // trigger
  await page.locator('#prompt-textarea').click();
  await page.keyboard.type('//');
  await page.waitForTimeout(300);
  ok(await S('.modal:not(.hidden) .pal').count() === 1, '// opens prompt palette');
  await page.keyboard.type('socratic');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  ok(await S('.modal:not(.hidden) .mbox h3:has-text("Socratic")').count() === 1, 'palette search + Enter picks prompt');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (document.getElementById('prompt-textarea').innerHTML = ''));

  // ---- Enter for newline
  await tab('tools');
  await S('.tog:has-text("Enter adds a new line")').click();
  await page.waitForTimeout(200);
  await page.locator('#prompt-textarea').click();
  await page.keyboard.type('line one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('line two');
  await page.waitForTimeout(100);
  const sentBefore = await page.evaluate(() => window.sent.length);
  ok(sentBefore === 0 && (await page.locator('#prompt-textarea').innerText()).includes('line two'), 'Enter adds a line instead of sending');
  await page.keyboard.press('Control+Enter');
  await page.waitForTimeout(400);
  const sent1 = await page.evaluate(() => window.sent);
  ok(sent1.length === 1 && /line one\s*\n\s*line two/.test(sent1[0]), 'Ctrl+Enter sends', JSON.stringify(sent1));
  await S('.tog:has-text("Enter adds a new line")').click();

  // ---- notes-only mode
  await tab('study');
  await S('.tog:has-text("Notes-only mode")').click();
  await page.waitForTimeout(200);
  await page.locator('#prompt-textarea').click();
  await page.keyboard.type('What is ATP?');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  const sent2 = await page.evaluate(() => window.sent);
  ok(sent2.length === 2 && sent2[1].startsWith('[Use only my notes]') && sent2[1].includes('What is ATP?'), 'notes-only prefix added on send', sent2[1] && sent2[1].slice(0, 50));
  await S('.tog:has-text("Notes-only mode")').click();

  // ---- flashcards from latest answer
  await tab('study');
  await S('button:has-text("Get cards from answer")').click();
  await page.waitForTimeout(200);
  ok((await S('.okline').innerText()).startsWith('3 cards'), 'flashcards parsed from answer');
  const [ankiDl] = await Promise.all([page.waitForEvent('download'), S("button:text-is(\"Anki\")").click()]);
  const anki = fs.readFileSync(await ankiDl.path(), 'utf8');
  ok(anki.startsWith('#separator:tab') && anki.includes('What do plants make?\tGlucose'), 'Anki export');

  // ---- source check on answer #2
  await S('.sec:has(h3:has-text("Work with")) select').selectOption({ index: 2 });
  await page.waitForTimeout(300);
  await S('button:has-text("Check sources in answer")').click();
  await page.waitForFunction(() => {
    const host = document.getElementById('epg-host');
    return host && host.shadowRoot.querySelectorAll('.ref').length === 3 && !host.shadowRoot.querySelector('.badge.pending');
  }, null, { timeout: 45000 }).catch(() => {});
  const badges = await S('.ref .badge').allInnerTexts();
  console.log('      source check results:', JSON.stringify(badges));
  ok(badges.length === 3, 'found 3 references in answer');
  if (!badges.includes('Error')) {
    ok(badges[0] === 'Found', 'real paper (DOI) verified');
    ok(badges[1] !== 'Found', 'made-up paper not verified');
    ok(badges[2] === 'Not found', 'fake DOI flagged');
  } else {
    console.log('      (Crossref unreachable from this sandbox — lookup results not asserted)');
  }

  // ---- equation copy bar
  await page.locator('.katex').first().hover();
  await page.waitForTimeout(200);
  ok(await S('.mathbar:not(.hidden)').count() === 1, 'equation copy bar on hover');
  await S('.mathbar button:has-text("Copy LaTeX")').click();
  ok(await page.evaluate(() => navigator.clipboard.readText()) === '6CO_2', 'copy LaTeX');
  await page.locator('.katex').first().hover();
  await page.waitForTimeout(200);
  if (process.env.DBG) console.log('      mathbar visible before Word click:', await S('.mathbar:not(.hidden)').count());
  await S('.mathbar button:has-text("Copy for Word")').click();
  await page.waitForTimeout(300);
  if (process.env.DBG) console.log('      toasts:', await S('.toast').allInnerTexts());
  const mml = await page.evaluate(() => navigator.clipboard.readText());
  ok(mml.startsWith('<math') && mml.includes('<msub>') && !mml.includes('annotation'), 'copy MathML for Word', mml.slice(0, 70));

  // ---- tools: navigator, collapse, usage
  await tab('tools');
  ok(await S('.nav li').count() === 4, 'navigator lists questions', `${await S('.nav li').count()}`);
  await S('.nav li .star').first().click();
  await page.waitForTimeout(300);
  ok(await S('.bm-item').count() === 1, 'bookmark a question');
  await S('.sec:has(h3:has-text("Long chats")) input.num').fill('2');
  await S('button:has-text("Hide older")').click();
  await page.waitForTimeout(200);
  ok(await page.locator('[data-epg-hidden="1"]').count() === 6, 'hide older messages', `${await page.locator('[data-epg-hidden="1"]').count()}`);
  await S('button:has-text("Show all")').click();
  await page.waitForTimeout(200);
  ok(await page.locator('[data-epg-hidden="1"]').count() === 0, 'show all messages');
  const statText = await S('.stats').innerText();
  ok(/2\s*today/.test(statText), 'usage counter counts sends', statText.replace(/\s+/g, ' '));

  // ---- continue in a new chat
  await S('button:has-text("Quick carry-over")').click();
  await page.waitForTimeout(2000);
  const carried = await page.locator('#prompt-textarea').innerText();
  ok(page.url().endsWith('/') && carried.includes('continuing a previous chat') && carried.includes('Explain photosynthesis'), 'carry-over opens new chat with context', page.url());

  // ---- keyboard: panel toggle via palette event check done; close panel
  await S('button[aria-label="Close"]').click();
  await page.waitForTimeout(300);
  ok(await S('.panel.open').count() === 0, 'panel closes');

  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  if (process.env.SHOT) {
    await page.goto('https://chatgpt.com/c/aaa-111');
    await page.waitForSelector('#epg-host', { state: 'attached' });
    await page.locator('#epg-host >> .launcher').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: process.env.SHOT });
  }
  await ctx.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
