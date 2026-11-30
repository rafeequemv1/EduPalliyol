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
