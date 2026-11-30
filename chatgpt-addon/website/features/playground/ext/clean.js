// Automatic clean-up: archive (or delete) chats older than N days, at most once
// a day. Chats that are in a folder, tagged or bookmarked are never touched.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { store } = EPG;
  const DAY = 24 * 3600 * 1000;

  const toMs = (v) => (v == null ? null : typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : (Date.parse(v) || null));

  async function candidates(days) {
    const [all, meta, folders, bookmarks] = await Promise.all([
      EPG.api.listAll(5000), store.get('chatMeta'), store.get('folders'), store.get('bookmarks')
    ]);
    const folderIds = new Set(folders.map((f) => f.id));
    const cutoff = Date.now() - days * DAY;
    return all.filter((c) => {
      const t = toMs(c.updated);
      if (!t || t > cutoff) return false;
      const m = meta[c.id];
      if (m && (folderIds.has(m.folderId) || (m.tags && m.tags.length))) return false;
      if (bookmarks[c.id]) return false;
      return true;
    });
  }

  async function run(action, days) {
    const list = await candidates(days);
    let ok = 0;
    for (const c of list) {
      try { await EPG.api[action === 'delete' ? 'remove' : 'archive'](c.id); ok++; } catch (e) { /* keep going */ }
      await EPG.sleep(250);
    }
    if (ok) EPG.toast(`${action === 'delete' ? 'Deleted' : 'Archived'} ${ok} chat${ok === 1 ? '' : 's'} older than ${days} days. Reload to refresh the sidebar.`, 'good');
    return ok;
  }

  async function maybeRun() {
    const s = EPG.settings.autoClean || {};
    if (!s.action || s.action === 'off') return;
    const last = (await store.get('autoCleanLast')) || 0;
    if (Date.now() - last < DAY) return;
    await store.set('autoCleanLast', Date.now());
    setTimeout(() => run(s.action, s.days || 90).catch(() => {}), 8000);
  }

  EPG.clean = { candidates, run, maybeRun };
})();
