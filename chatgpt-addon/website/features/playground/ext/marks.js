// Highlights and timestamps. Both are drawn without adding anything to
// ChatGPT's page: highlights use the browser's CSS Custom Highlight API, and
// timestamps are a data attribute shown by CSS.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { dom, store } = EPG;

  // ---------------------------------------------------------------- highlights
  const COLORS = ['yellow', 'green', 'blue', 'pink'];
  const supported = !!(window.CSS && CSS.highlights && window.Highlight);

  // All text of a message as one string, plus where each text node starts.
  function textIndex(root) {
    const nodes = [];
    let text = '';
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (n.parentElement && n.parentElement.closest('.katex-mathml')) continue;
      nodes.push({ n, start: text.length });
      text += n.nodeValue;
    }
    return { nodes, text };
  }

  // Position of a range boundary (node + offset) in the message's text.
  function offsetOf(index, node, offset) {
    if (node.nodeType === 3) {
      const x = index.nodes.find((y) => y.n === node);
      return x ? x.start + offset : 0;
    }
    const child = node.childNodes[offset];
    if (child) {
      // Boundary just before `child`: the first text at or after it.
      for (const x of index.nodes) {
        if (child === x.n || child.contains(x.n) || (child.compareDocumentPosition(x.n) & Node.DOCUMENT_POSITION_FOLLOWING)) return x.start;
      }
      return index.text.length;
    }
    // Boundary after the last child of `node`: the end of its last text.
    let end = null;
    for (const x of index.nodes) {
      if (node.contains(x.n)) end = x.start + x.n.nodeValue.length;
      else if (end !== null) break;
    }
    if (end !== null) return end;
    for (const x of index.nodes) if (node.compareDocumentPosition(x.n) & Node.DOCUMENT_POSITION_FOLLOWING) return x.start;
    return index.text.length;
  }

  function rangeFor(root, needle) {
    const index = textIndex(root);
    const i = index.text.indexOf(needle);
    if (i < 0 || !needle) return null;
    const end = i + needle.length;
    const r = document.createRange();
    let started = false;
    for (const { n, start } of index.nodes) {
      const len = n.nodeValue.length;
      if (!started && i >= start && i <= start + len) { r.setStart(n, i - start); started = true; }
      if (started && end >= start && end <= start + len) { r.setEnd(n, end - start); return r; }
    }
    return null;
  }

  // What the current selection would highlight, or null.
  function selectionInfo() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    const msgEl = (range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement)
      .closest('[data-message-author-role]');
    if (!msgEl) return null;
    const root = dom.contentEl(msgEl);
    const index = textIndex(root);
    const a = offsetOf(index, range.startContainer, range.startOffset);
    const b = offsetOf(index, range.endContainer, range.endOffset);
    const text = index.text.slice(Math.min(a, b), Math.max(a, b));
    if (!text.trim()) return null;
    return { msgEl, text: text.slice(0, 1000), rect: range.getBoundingClientRect() };
  }

  async function add(color, note, given) {
    const info = given || selectionInfo();
    const cid = dom.chatId();
    if (!info || !cid) return false;
    const msgId = info.msgEl.getAttribute('data-message-id') || '';
    await store.update('highlights', (all) => {
      (all[cid] = all[cid] || []).push({
        id: EPG.uid(), msgId, role: info.msgEl.getAttribute('data-message-author-role'),
        text: info.text, color, note: note || '', t: Date.now(), title: dom.chatTitle()
      });
      return all;
    });
    const sel = window.getSelection();
    if (sel) sel.removeAllRanges();
    await apply();
    return true;
  }

  async function remove(cid, id) {
    await store.update('highlights', (all) => {
      all[cid] = (all[cid] || []).filter((x) => x.id !== id);
      if (!all[cid].length) delete all[cid];
      return all;
    });
    await apply();
  }

  async function apply() {
    if (!supported) return;
    const cid = dom.chatId();
    const list = (cid && (await store.get('highlights'))[cid]) || [];
    const groups = {};
    COLORS.forEach((c) => { groups[c] = new Highlight(); });
    const msgs = dom.messages();
    for (const x of list) {
      const m = msgs.find((y) => y.id === x.msgId);
      if (!m) continue;
      const r = rangeFor(dom.contentEl(m.el), x.text);
      if (r && groups[x.color]) groups[x.color].add(r);
    }
    COLORS.forEach((c) => CSS.highlights.set('epg-' + c, groups[c]));
  }

  // ---------------------------------------------------------------- timestamps
  const times = {}; // chatId -> {messageId: ms}

  async function loadTimes(cid) {
    if (times[cid]) return times[cid];
    const map = {};
    try {
      const conv = await EPG.api.get(cid);
      for (const k of Object.keys(conv.mapping || {})) {
        const m = conv.mapping[k].message;
        if (m && m.id && m.create_time) map[m.id] = m.create_time * 1000;
      }
    } catch (e) { /* not signed in or API changed: fall back below */ }
    try {
      const cap = await EPG.safety.loadCapture(cid);
      if (cap) cap.items.forEach((it) => { if (!map[it.id] && (it.t0 || it.t)) map[it.id] = it.t0 || it.t; });
    } catch (e) { /* ignore */ }
    times[cid] = map;
    return map;
  }

  function fmt(ms) {
    const d = new Date(ms);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (d.toDateString() === new Date().toDateString()) return time;
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' }) + ', ' + time;
  }

  let stamping = false;
  async function stamp() {
    document.documentElement.classList.toggle('epg-times', !!EPG.settings.timestamps);
    if (!EPG.settings.timestamps || stamping) return;
    const cid = dom.chatId();
    if (!cid) return;
    stamping = true;
    try {
      const map = await loadTimes(cid);
      for (const m of dom.messages()) {
        if (!map[m.id]) map[m.id] = Date.now(); // a message that just arrived
        const label = fmt(map[m.id]);
        if (m.el.getAttribute('data-epg-time') !== label) m.el.setAttribute('data-epg-time', label);
      }
    } finally {
      stamping = false;
    }
  }

  EPG.marks = { COLORS, supported, add, remove, apply, selectionInfo, rangeFor, stamp, fmt };
})();
