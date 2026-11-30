// Service worker: toolbar button, keyboard shortcuts and source lookups
// (Crossref and doi.org), which the ChatGPT page itself is not allowed to fetch.
'use strict';

const CHAT_URL = /^https:\/\/(chatgpt\.com|chat\.openai\.com)\//;

async function sendToTab(tab, type) {
  if (!tab || !tab.id) return;
  if (!CHAT_URL.test(tab.url || '')) {
    await chrome.tabs.create({ url: 'https://chatgpt.com/' });
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type });
  } catch {
    // Page was open before the extension was installed or updated.
    await chrome.tabs.reload(tab.id);
  }
}

chrome.action.onClicked.addListener((tab) => sendToTab(tab, 'toggle-panel'));

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  sendToTab(tab, command);
});

async function getJSON(url, timeout = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    return { status: r.status, data: r.ok ? await r.json() : null };
  } finally {
    clearTimeout(t);
  }
}

const yearOf = (it) => {
  const d = it.issued || it['published-print'] || it['published-online'] || it.created;
  return d && d['date-parts'] && d['date-parts'][0] && d['date-parts'][0][0];
};

async function crossrefDoi(doi) {
  const r = await getJSON(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  if (r.status === 200 && r.data && r.data.message) {
    const m = r.data.message;
    return { ok: true, data: { title: (m.title && m.title[0]) || '', year: yearOf(m) } };
  }
  if (r.status === 404) {
    // Not every DOI is registered with Crossref (e.g. DataCite). Ask doi.org.
    const h = await getJSON(`https://doi.org/api/handles/${encodeURIComponent(doi)}`);
    return { ok: true, data: null, registered: !!(h.data && h.data.responseCode === 1) };
  }
  return { ok: false, error: `Crossref is not responding (${r.status}). Try again later.` };
}

async function crossrefSearch(query) {
  const q = encodeURIComponent(query);
  const r = await getJSON(`https://api.crossref.org/works?query.bibliographic=${q}&rows=3&select=DOI,title,issued,created`);
  if (r.status !== 200 || !r.data) return { ok: false, error: `Crossref is not responding (${r.status}).` };
  const items = (r.data.message.items || []).map((it) => ({ doi: it.DOI, title: (it.title && it.title[0]) || '', year: yearOf(it) }));
  return { ok: true, items };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !sender.tab) return false;
  let job = null;
  if (msg.type === 'crossref-doi' && typeof msg.doi === 'string') job = crossrefDoi(msg.doi.slice(0, 300));
  if (msg.type === 'crossref-search' && typeof msg.query === 'string') job = crossrefSearch(msg.query.slice(0, 300));
  if (!job) return false;
  job.then(sendResponse, (e) => sendResponse({ ok: false, error: e.name === 'AbortError' ? 'The lookup timed out.' : String(e.message || e) }));
  return true;
});

// ---------- Right-click prompts ----------
// Select text on any website → right-click → 100xChatGPT → a built-in or saved
// prompt. A new ChatGPT tab opens with the prompt and selection in the message box.
const BUILTIN = [
  ['ask', 'Ask ChatGPT about this', '{{text}}'],
  ['explain', 'Explain this simply', 'Explain this simply, as if to a Class 9 student:\n\n{{text}}'],
  ['summary', 'Summarise this', 'Summarise this in 5 short bullet points:\n\n{{text}}'],
  ['check', 'Fact-check this', 'Fact-check this. List each claim, say whether it is accurate, and what I should verify:\n\n{{text}}'],
  ['malayalam', 'Explain in Malayalam', 'Explain this in simple Malayalam (മലയാളം). Keep technical words in English in brackets:\n\n{{text}}']
];

let building = Promise.resolve();
function buildMenus() {
  building = building.then(async () => {
    await chrome.contextMenus.removeAll();
    chrome.contextMenus.create({ id: 'epg', title: '100xChatGPT', contexts: ['selection'] });
    for (const [id, title] of BUILTIN) chrome.contextMenus.create({ id: 'b:' + id, parentId: 'epg', title, contexts: ['selection'] });
    const { prompts } = await chrome.storage.local.get('prompts');
    if (Array.isArray(prompts) && prompts.length) {
      chrome.contextMenus.create({ id: 'sep', parentId: 'epg', type: 'separator', contexts: ['selection'] });
      for (const p of prompts.filter((x) => !x.chain).slice(0, 25)) {
        chrome.contextMenus.create({ id: 'p:' + p.id, parentId: 'epg', title: String(p.title).slice(0, 60), contexts: ['selection'] });
      }
    }
  }).catch((e) => console.warn('[100xChatGPT] menus', e));
  return building;
}

// The selection fills {{text}} (or the first blank); other blanks use their defaults.
function fillWithSelection(body, sel, tab) {
  const re = /\{\{\s*([^}:]+?)\s*(?::\s*([^}]*))?\}\}/g;
  const names = [...body.matchAll(re)].map((m) => m[1].trim());
  const target = names.find((n) => /^(text|selection|passage)$/i.test(n)) || names[0];
  let out = body.replace(re, (m, name, def) => (name.trim() === target ? sel : (def || '').trim()));
  if (!target) out = out.trim() + '\n\n' + sel;
  const from = tab && /^https?:/.test(tab.url || '') ? `\n\n(From: ${tab.title || tab.url} — ${tab.url})` : '';
  return out + from;
}

chrome.runtime.onInstalled.addListener(buildMenus);
chrome.runtime.onStartup.addListener(buildMenus);
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.prompts) buildMenus(); });

async function onMenuClick(info, tab) {
  const sel = (info.selectionText || '').trim();
  if (!sel || typeof info.menuItemId !== 'string') return;
  let body = null;
  if (info.menuItemId.startsWith('b:')) {
    const b = BUILTIN.find((x) => 'b:' + x[0] === info.menuItemId);
    body = b && b[2];
  } else if (info.menuItemId.startsWith('p:')) {
    const { prompts } = await chrome.storage.local.get('prompts');
    const p = (prompts || []).find((x) => 'p:' + x.id === info.menuItemId);
    body = p && p.body;
  }
  if (!body) return;
  const { settings } = await chrome.storage.local.get('settings');
  await chrome.storage.local.set({
    pendingCompose: { text: fillWithSelection(body, sel, tab), t: Date.now(), send: !!(settings && settings.ctxSendNow), from: 'menu' }
  });
  await chrome.tabs.create({ url: 'https://chatgpt.com/', index: tab ? tab.index + 1 : undefined });
}
chrome.contextMenus.onClicked.addListener(onMenuClick);
