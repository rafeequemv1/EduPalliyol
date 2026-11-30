// Shared namespace, storage and small helpers. Loaded first.
(() => {
  'use strict';
  const EPG = (window.EPG = window.EPG || {});

  const DEFAULTS = {
    folders: [],        // [{id, name, parentId, keywords: []}]
    chatMeta: {},       // {chatId: {title, folderId, tags: []}}
    prompts: null,      // null until first run, then the user's library
    settings: {
      enterNewline: false,   // Enter adds a line, Ctrl/Cmd+Enter sends
      slashPrompts: true,    // typing // in the message box opens the prompt library
      notesOnly: false,      // prepend "answer only from my notes" to each message
      speedMode: false,      // let the browser skip drawing off-screen messages
      collapseKeep: 0,       // show only the last N messages (0 = show all)
      weeklyCap: 0,          // warn when weekly messages reach this number (0 = off)
      mathToolbar: true,     // copy buttons when hovering an equation
      msgBar: true,          // "Copy for Word / Docs" when hovering an answer
      captureOn: true,       // keep a local copy of chats as you read them
      rulesEvery: 1,         // add pinned rules to every Nth message (0 = first message only)
      arrowHistory: true,    // ↑/↓ in an empty message box cycles through past prompts
      timestamps: true,      // show when each message was sent
      highlightBar: true,    // colour bar when selecting text in a message
      chatWidth: 'default',  // 'default' | 'wide' | 'full'
      autoClean: { action: 'off', days: 90 }, // archive/delete old chats automatically
      ctxSendNow: false,     // right-click prompts send straight away
      showLauncher: true
    },
    rules: { global: { text: '', on: true }, folders: {}, chats: {} },
    drafts: {},         // {chatId|'new': {text, t, title}} unsent text in the message box
    sentPrompts: [],    // [{text, t, chatId, title}] last messages you sent
    capIndex: {},       // {chatId: {title, t, n}} index of saved chat copies (each in key "cap:<id>")
    usage: [],          // [{t, m}] one entry per message sent
    bookmarks: {},      // {chatId: {title, items: [{id, text}]}}
    notes: {},          // {chatId: text}
    pendingCompose: null, // {text, t, send} text to put in the next new chat
    highlights: {},     // {chatId: [{id, msgId, text, color, note, t, title}]}
    autoCleanLast: 0
  };
  EPG.DEFAULTS = DEFAULTS;

  const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

  function alive() {
    try { return !!chrome.runtime?.id; } catch { return false; }
  }
  EPG.alive = alive;

  EPG.store = {
    async get(key) {
      if (!alive()) return clone(DEFAULTS[key]);
      const r = await chrome.storage.local.get(key);
      const v = r[key];
      if (key === 'rules') return { ...clone(DEFAULTS.rules), ...(v || {}) };
      if (key === 'settings') return { ...DEFAULTS.settings, ...(v || {}) };
      return v === undefined ? clone(DEFAULTS[key]) : v;
    },
    async set(key, val) {
      if (!alive()) return;
      await chrome.storage.local.set({ [key]: val });
    },
    async update(key, fn) {
      const cur = await this.get(key);
      const next = await fn(cur);
      const val = next === undefined ? cur : next;
      await this.set(key, val);
      return val;
    },
    async getAll() {
      if (!alive()) return {};
      return chrome.storage.local.get(null);
    },
    onChange(cb) {
      if (!alive()) return;
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local') cb(changes);
      });
    }
  };

  // Settings are read often, so keep a live copy.
  EPG.settings = { ...DEFAULTS.settings };
  EPG.loadSettings = async () => {
    EPG.settings = await EPG.store.get('settings');
    return EPG.settings;
  };
  EPG.saveSetting = async (k, v) => {
    EPG.settings[k] = v;
    await EPG.store.update('settings', (s) => ({ ...s, [k]: v }));
  };

  EPG.uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
  EPG.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  EPG.debounce = (fn, ms) => {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };
  EPG.waitFor = async (fn, timeout = 8000, every = 150) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const v = fn();
      if (v) return v;
      await EPG.sleep(every);
    }
    return null;
  };

  EPG.slug = (s) =>
    (s || 'chat').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'chat';

  EPG.download = (filename, content, mime = 'text/plain;charset=utf-8') => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.documentElement.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  EPG.copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.documentElement.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  };

  EPG.copyRich = async ({ text, html }) => {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' })
        })
      ]);
      return true;
    } catch {
      return EPG.copyText(text);
    }
  };

  // Tiny element builder: h('div', {class: 'x', onclick: fn}, 'text', child)
  EPG.h = function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (['value', 'checked', 'selected', 'disabled', 'indeterminate'].includes(k)) el[k] = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };

  EPG.escapeHTML = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Simple event bus between modules.
  const listeners = {};
  EPG.on = (ev, fn) => ((listeners[ev] = listeners[ev] || []).push(fn));
  EPG.emit = (ev, data) => (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error('[EPG]', e); } });

  // action: optional {label, fn} shown as a button in the toast
  EPG.toast = (msg, kind, action) => EPG.emit('toast', { msg, kind, action });
})();
