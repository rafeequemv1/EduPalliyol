// "Never lose your work":
//  - drafts: whatever you type in the message box is saved as you type, so a
//    refresh, crash or network error never loses a long prompt;
//  - sent prompts: the last messages you sent, to resend after a failed answer;
//  - captures: a local copy of every chat you open, saved while answers stream,
//    so a "network error", a vanished message or an outage doesn't lose them.
// Everything stays in this browser.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { dom, store } = EPG;
  const DAY = 24 * 3600 * 1000;
  const MAX_SENT = 50;
  const MAX_DRAFTS = 40;
  const MAX_CHATS = 200;
  const MAX_MSGS = 500;
  const capKey = (id) => `cap:${id}`;

  // ---------- drafts ----------
  const draftKey = () => dom.chatId() || 'new';
  let pending = null;
  let timer = null;

  function onInput() {
    if (EPG.injecting) return;
    // Capture the key now: the address changes to /c/<id> right after a first send.
    pending = { key: draftKey(), text: dom.composerText(), title: dom.chatId() ? dom.chatTitle() : 'New chat' };
    clearTimeout(timer);
    timer = setTimeout(flush, 700);
  }

  async function flush() {
    const p = pending;
    pending = null;
    if (!p) return;
    await store.update('drafts', (d) => {
      if (p.text.trim()) d[p.key] = { text: p.text, t: Date.now(), title: p.title };
      else delete d[p.key];
      const now = Date.now();
      const keys = Object.keys(d).filter((k) => now - d[k].t < 14 * DAY).sort((a, b) => d[b].t - d[a].t).slice(0, MAX_DRAFTS);
      return Object.fromEntries(keys.map((k) => [k, d[k]]));
    });
  }

  async function markSent(text) {
    clearTimeout(timer);
    pending = null;
    const key = draftKey();
    const cid = dom.chatId();
    await store.update('drafts', (d) => { delete d[key]; return d; });
    await store.update('sentPrompts', (s) =>
      [{ text, t: Date.now(), chatId: cid, title: cid ? dom.chatTitle() : 'New chat' },
        ...(Array.isArray(s) ? s : []).filter((x) => x.text !== text)].slice(0, MAX_SENT));
  }

  // Offer to restore an unsent draft when you come back to a chat.
  async function offerDraft() {
    const key = draftKey();
    const d = (await store.get('drafts'))[key];
    if (!d || Date.now() - d.t > 14 * DAY) return;
    const c = await EPG.waitFor(() => dom.composer(), 8000);
    if (!c || dom.composerText().trim() || draftKey() !== key) return;
    EPG.toast('You have an unsent message here.', '', {
      label: 'Restore',
      fn: () => dom.setComposer(d.text)
    });
  }

  // ---------- captures ----------
  const known = new Map(); // chatId -> Map(msgId -> text length saved)
  let lastStreamSave = 0;
  let busy = false;

  async function loadCapture(id) {
    return (await store.get(capKey(id))) || null;
  }

  async function captureTick() {
    if (busy || document.hidden || !EPG.settings.captureOn || !EPG.alive()) return;
    const cid = dom.chatId();
    if (!cid) return;
    const msgs = dom.messages();
    if (!msgs.length) return;
    busy = true;
    try {
      let seen = known.get(cid);
      if (!seen) {
        seen = new Map();
        const saved = await loadCapture(cid);
        if (saved) for (const it of saved.items) seen.set(it.id, it.len);
        known.set(cid, seen);
      }
      const generating = dom.isGenerating();
      const lastAnswer = [...msgs].reverse().find((m) => m.role === 'assistant');
      const changed = msgs.filter((m) => {
        const len = dom.messageText(m).length;
        return len > 0 && seen.get(m.id) !== len;
      });
      if (!changed.length) return;
      // While an answer streams, save at most every 4 seconds.
      if (generating && changed.every((m) => m === lastAnswer) && Date.now() - lastStreamSave < 4000) return;
      lastStreamSave = Date.now();

      const now = Date.now();
      const updates = changed.map((m) => ({
        id: m.id,
        role: m.role,
        md: EPG.md.messageMarkdown(m),
        len: dom.messageText(m).length,
        t: now,
        partial: generating && m === lastAnswer
      }));
      const title = dom.chatTitle();
      const cap = (await loadCapture(cid)) || { title, items: [] };
      cap.title = title;
      const byId = new Map(cap.items.map((x) => [x.id, x]));
      for (const u of updates) {
        if (byId.has(u.id)) Object.assign(byId.get(u.id), u);
        else { u.t0 = now; cap.items.push(u); byId.set(u.id, u); } // t0: when first seen
      }
      cap.items = cap.items.slice(-MAX_MSGS);
      await store.set(capKey(cid), cap);
      updates.forEach((u) => seen.set(u.id, u.len));

      const index = await store.update('capIndex', (ix) => {
        ix[cid] = { title, t: now, n: cap.items.length };
        return ix;
      });
      const ids = Object.keys(index);
      if (ids.length > MAX_CHATS) {
        const drop = ids.sort((a, b) => index[a].t - index[b].t).slice(0, ids.length - MAX_CHATS);
        await store.update('capIndex', (ix) => { drop.forEach((k) => delete ix[k]); return ix; });
        if (EPG.alive()) await chrome.storage.local.remove(drop.map(capKey));
      }
    } catch (e) {
      console.error('[EPG] capture', e);
    } finally {
      busy = false;
    }
  }

  function captureToMarkdown(id, cap) {
    return EPG.md.chatToMarkdown({
      title: `${cap.title} (saved copy)`,
      url: `${location.origin}/c/${id}`,
      msgs: cap.items.map((x) => ({ role: x.role, md: x.md + (x.partial ? '\n\n*(answer was still being written when saved)*' : '') }))
    });
  }

  // Saved messages for the open chat that aren't on the page now.
  async function missingHere() {
    const cid = dom.chatId();
    if (!cid) return { cap: null, missing: [] };
    const cap = await loadCapture(cid);
    const onPage = new Set(dom.messages().map((m) => m.id));
    if (!cap || !onPage.size) return { cap, missing: [] };
    return { cap, missing: cap.items.filter((x) => !onPage.has(x.id)) };
  }

  async function deleteCapture(id) {
    await store.update('capIndex', (ix) => { delete ix[id]; return ix; });
    known.delete(id);
    if (EPG.alive()) await chrome.storage.local.remove(capKey(id));
  }

  async function clearCaptures() {
    const ix = await store.get('capIndex');
    if (EPG.alive()) await chrome.storage.local.remove(Object.keys(ix).map(capKey));
    await store.set('capIndex', {});
    known.clear();
  }

  // Full-text search across the saved copies, newest chats first.
  async function search(query, limit) {
    const q = query.toLowerCase();
    const ix = await store.get('capIndex');
    const hits = [];
    for (const id of Object.keys(ix).sort((a, b) => ix[b].t - ix[a].t)) {
      const cap = await loadCapture(id);
      if (!cap) continue;
      for (const it of cap.items) {
        // Plain text for matching and snippets: drop Markdown symbols.
        const md = (it.md || '').replace(/\$\$?|[*_`#>|]+|\[([^\]]*)\]\([^)]*\)/g, (m, link) => link || ' ').replace(/\s+/g, ' ');
        const i = md.toLowerCase().indexOf(q);
        if (i < 0) continue;
        const a = Math.max(0, i - 60);
        hits.push({
          chatId: id, title: cap.title, msgId: it.id, role: it.role,
          before: (a > 0 ? '…' : '') + md.slice(a, i), match: md.slice(i, i + q.length), after: md.slice(i + q.length, i + q.length + 90) + '…'
        });
        if (hits.length >= (limit || 50)) return hits;
      }
    }
    return hits;
  }

  function start() {
    setInterval(captureTick, 2500);
  }

  EPG.safety = {
    onInput, markSent, offerDraft, flush,
    captureTick, loadCapture, search, captureToMarkdown, missingHere, deleteCapture, clearCaptures, start
  };
})();
