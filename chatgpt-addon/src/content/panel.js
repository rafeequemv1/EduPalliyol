// The side panel, prompt palette, equation copy bar and toasts. All of it lives
// in a shadow root so ChatGPT's styles and ours never mix.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { h, dom, store } = EPG;

  const state = {
    open: false,
    tab: 'chat',
    folds: {},
    folder: 'all',
    q: '',
    tag: '',
    selected: new Set(),
    apiChats: null,
    apiStatus: '',
    exportChat: undefined,
    exportSel: null,
    headings: true,
    studyMsg: 'last',
    cards: null,
    refs: null,
    promptQ: '',
    promptCat: '',
    editing: null
  };
  EPG.panelState = state;

  let host, root, panel, body, subtitle, tabsEl, toastsEl, modal, mathbar, msgbar, launcher, rulesPill;

  // Four tabs, named for what you're looking at.
  const TABS = [
    ['chat', 'This chat', '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>'],
    ['chats', 'All chats', '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
    ['prompts', 'Prompts', '<path d="M4 6h16M4 12h10M4 18h7"/><path d="M17 15l4 3-4 3z"/>'],
    ['settings', 'Settings', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>']
  ];
  // Old tab names (and the sections they now live in), for links and older code.
  const LEGACY = { rules: ['prompts', 'rules'], study: ['chat', 'study'], export: ['chat', 'export'], tools: ['chat', null] };

  const LOGO = `<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><rect width="32" height="32" rx="7.5" fill="#10a37f"/><text x="16" y="20.6" text-anchor="middle" font-family="Inter, system-ui, -apple-system, Segoe UI, Arial, sans-serif" font-weight="900" font-size="11.5" letter-spacing="-0.6" fill="#fff">100x</text></svg>`;
  const svg = (s) => { const span = h('span', { class: 'ico' }); span.innerHTML = s; return span; };

  // ---------- small UI helpers ----------
  const section = (title, ...kids) => h('section', { class: 'sec' }, title ? h('h3', null, title) : null, ...kids);
  const btn = (label, onclick, cls = '') => h('button', { class: `btn ${cls}`, type: 'button', onclick }, label);
  const hint = (text) => h('p', { class: 'hint' }, text);
  const row = (...kids) => h('div', { class: 'row' }, ...kids);
  function toggle(label, key, help, after) {
    return h('label', { class: 'tog' },
      h('input', {
        type: 'checkbox',
        checked: !!EPG.settings[key],
        // Read the value before awaiting: inside a shadow root, e.target is cleared once the event ends.
        onchange: async (e) => { const on = e.target.checked; await EPG.saveSetting(key, on); after && after(on); }
      }),
      h('span', { class: 'tog-ui' }),
      h('span', { class: 'tog-txt' }, h('b', null, label), help ? h('small', null, help) : null)
    );
  }
  // Like replaceChildren, but skips null/false (native replaceChildren prints "null").
  const put = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
  const snippet = (s, n = 90) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const run = (fn) => async (...a) => { try { await fn(...a); } catch (e) { console.error('[EPG]', e); EPG.toast(e.message || String(e), 'bad'); } };

  // ---------- mount ----------
  function mount() {
    if (document.getElementById('epg-host')) return;
    host = h('div', { id: 'epg-host' });
    root = host.attachShadow({ mode: 'open' });
    root.appendChild(h('style', null, CSS));

    // Keep ChatGPT's global keyboard shortcuts from grabbing our typing.
    for (const ev of ['keydown', 'keyup', 'keypress', 'input', 'paste', 'copy', 'cut']) {
      root.addEventListener(ev, (e) => e.stopPropagation());
    }

    launcher = h('button', { class: 'launcher', type: 'button', title: '100xChatGPT (Alt+Shift+G)', 'aria-label': 'Open 100xChatGPT', onclick: () => toggleOpen() }, svg(LOGO));
    subtitle = h('div', { class: 'sub' });
    tabsEl = h('nav', { class: 'tabs', role: 'tablist' });
    body = h('div', { class: 'body' });
    panel = h('aside', { class: 'panel', 'aria-label': '100xChatGPT' },
      h('header', { class: 'top' },
        svg(LOGO),
        h('div', { class: 'brand' }, h('div', { class: 'name' }, '100xChatGPT'), subtitle),
        rulesPill = h('button', { class: 'pill hidden', type: 'button', title: 'Pinned rules are added to your messages', onclick: () => goTo('prompts', 'rules') }, 'Rules on'),
        h('button', { class: 'icon-btn', type: 'button', title: 'Refresh', 'aria-label': 'Refresh', onclick: () => render() }, '↻'),
        h('button', { class: 'icon-btn', type: 'button', title: 'Close (Alt+Shift+G)', 'aria-label': 'Close', onclick: () => toggleOpen(false) }, '✕')
      ),
      tabsEl,
      body
    );
    toastsEl = h('div', { class: 'toasts', 'aria-live': 'polite' });
    modal = h('div', { class: 'modal hidden', onclick: (e) => { if (e.target === modal) closeModal(); } });
    root.append(launcher, panel, toastsEl, modal);
    document.documentElement.appendChild(host);

    for (const [id, label] of TABS) {
      tabsEl.appendChild(h('button', { type: 'button', role: 'tab', 'data-tab': TABS.find((t) => t[0] === id)[0], onclick: () => { state.tab = id; render(); } },
        svg(`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TABS.find((t) => t[0] === id)[2]}</svg>`), h('span', null, label)));
    }
    syncTheme();
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    applyLauncher();
    setupHoverBars();
    EPG.on('toast', showToast);
    EPG.on('palette', () => openPalette());
    EPG.on('rules-changed', showRulesState);
    EPG.on('queue', () => { if (state.open && state.tab === 'prompts' && !typing()) render(); });
  }

  // A dot on the launcher and a pill in the header while pinned rules are active.
  function showRulesState() {
    const on = !!EPG.rules.currentText;
    launcher.classList.toggle('has-rules', on);
    launcher.title = on ? '100xChatGPT — pinned rules are on (Alt+Shift+G)' : '100xChatGPT (Alt+Shift+G)';
    rulesPill.classList.toggle('hidden', !on);
  }

  function syncTheme() {
    const de = document.documentElement;
    const dark = de.classList.contains('dark') || de.dataset.theme === 'dark' || de.style.colorScheme === 'dark';
    host.classList.toggle('dark', dark);
  }

  function applyLauncher() {
    launcher.classList.toggle('hidden', !EPG.settings.showLauncher || state.open);
  }

  function toggleOpen(force) {
    state.open = force === undefined ? !state.open : force;
    panel.classList.toggle('open', state.open);
    applyLauncher();
    if (state.open) render();
  }

  // ---------- render ----------
  let rendering = false;
  let lastTab = null;
  async function render() {
    if (!state.open || rendering) return;
    rendering = true;
    try {
      subtitle.textContent = dom.chatId() ? snippet(dom.chatTitle(), 42) : 'New chat';
      for (const b of tabsEl.children) b.setAttribute('aria-selected', String(b.dataset.tab === state.tab));
      if (LEGACY[state.tab]) { const [t, f] = LEGACY[state.tab]; state.tab = t; if (f) state.folds[f] = true; }
      const fn = { chat: renderChatTab, chats: renderChatsTab, prompts: renderPromptsTab, settings: renderSettingsTab }[state.tab] || renderChatTab;
      const content = await fn();
      // Keep the scroll position when refreshing a tab, start at the top on a new tab.
      const scroll = lastTab === state.tab ? body.scrollTop : 0;
      lastTab = state.tab;
      put(body, content);
      body.scrollTop = scroll;
    } catch (e) {
      console.error('[EPG]', e);
      put(body, section('Something went wrong', hint(e.message || String(e))));
    } finally {
      rendering = false;
    }
  }
  const typing = () => {
    const a = root && root.activeElement;
    return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT');
  };
  EPG.panel = {
    mount, render, toggleOpen, openPalette,
    get isOpen() { return state.open; },
    refreshIfIdle(tabs) { if (state.open && (!tabs || tabs.includes(state.tab)) && !typing()) render(); },
    applyLauncher
  };


  // =====================================================================
  // THE FOUR TABS: built from the sections below, grouped into folds that
  // stay closed until you need them.
  // =====================================================================
  // A collapsible group. Remembers open/closed while the page is open.
  function fold(id, title, status, nodes, openByDefault) {
    const open = id in state.folds ? state.folds[id] : !!openByDefault;
    const d = h('details', { class: 'fold', 'data-fold': id, open },
      h('summary', null, h('span', { class: 'fold-t' }, title), status ? h('span', { class: 'fold-s' }, status) : null, h('span', { class: 'fold-c', 'aria-hidden': 'true' })),
      h('div', { class: 'fold-b' }, nodes));
    d.addEventListener('toggle', () => { state.folds[id] = d.open; });
    // A section inside a fold doesn't need to repeat the fold's title.
    d.querySelectorAll('.fold-b > .sec > h3').forEach((h3) => { if (h3.textContent.trim() === title) h3.classList.add('dup'); });
    return d;
  }
  // The sections of an older tab, by their heading.
  async function sectionsOf(fn) {
    const wrap = await fn();
    const out = {};
    for (const el of [...wrap.children]) {
      const h3 = el.querySelector(':scope > h3');
      out[h3 ? h3.textContent.trim() : el.className] = el;
    }
    return { wrap, get: (name) => out[name] || null, all: () => [...wrap.children] };
  }
  const startsWith = (secs, prefix) => secs.all().find((el) => { const h3 = el.querySelector(':scope > h3'); return h3 && h3.textContent.startsWith(prefix); }) || null;

  function openFold(id) { state.folds[id] = true; }
  async function goTo(tab, foldId) { state.tab = tab; if (foldId) openFold(foldId); await render(); const f = foldId && body.querySelector(`[data-fold="${foldId}"]`); if (f) f.scrollIntoView({ block: 'start' }); }

  // ----- This chat -----
  async function renderChatTab() {
    const cid = dom.chatId();
    const msgs = dom.messages();
    const answers = msgs.filter((m) => m.role === 'assistant');
    const wrap = h('div');

    if (!msgs.length) {
      wrap.appendChild(h('div', { class: 'empty' },
        h('b', null, cid ? 'This chat is still loading.' : 'Start a chat to see its tools here.'),
        h('span', null, 'Meanwhile: pick a saved prompt, or organise your chats.'),
        row(btn('Prompts', () => goTo('prompts'), 'sm'), btn('All chats', () => goTo('chats'), 'ghost sm'))));
      return wrap;
    }

    // Lost messages come first: that's the one thing you'd want to know.
    const here = await EPG.safety.missingHere();
    if (here.missing.length) {
      wrap.appendChild(h('div', { class: 'alert top-alert' },
        h('b', null, `${here.missing.length} saved message${here.missing.length > 1 ? 's are' : ' is'} missing from this page`),
        h('div', { class: 'small' }, 'Your saved copy still has them.'),
        row(btn('Download saved copy', run(() => downloadCapture(cid)), 'sm'), btn('Open Recover', () => goTo('settings', 'recover'), 'ghost sm'))));
    }

    // One-click actions for the things people do most.
    const last = answers[answers.length - 1];
    const action = (icon, label, fn, disabled) => h('button', { type: 'button', class: 'qa', disabled: !!disabled, onclick: run(fn) },
      svg(`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`), h('span', null, label));
    wrap.appendChild(h('div', { class: 'qa-grid', role: 'group', 'aria-label': 'Quick actions' },
      action('<path d="M6 3h8l4 4v14H6z"/><path d="M9 12l1.5 5 1.5-4 1.5 4L15 12"/>', 'Copy answer for Word', async () => {
        if (!last) throw new Error('There is no answer yet.');
        await EPG.copyRich({ text: EPG.md.richText([last]), html: EPG.md.richHTML([last], 'word') });
        EPG.toast('Copied with formatting. Paste into Word.', 'good');
      }, !last),
      action('<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v3h16v-3"/>', 'Export chat', () => goTo('chat', 'export')),
      action('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', 'Check sources', async () => {
        if (!last) throw new Error('There is no answer yet.');
        await goTo('chat', 'study');
        const b = [...body.querySelectorAll('button')].find((x) => x.textContent === 'Check sources in answer');
        if (b) b.click();
      }, !last),
      action('<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v11"/>', 'Make flashcards', async () => {
        openFold('study');
        await askChatGPT(EPG.study.TEXT.flashcards(10, ''));
      }),
      action('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14M12 17h.01"/>', 'Quiz me', () => askChatGPT(EPG.study.TEXT.quiz(5))),
      action('<path d="M4 12h12M12 6l6 6-6 6"/><path d="M20 4v16"/>', 'New chat with context', async () => { await startNewChatWith(carryOverText()); })
    ));

    // Folder and tags for this chat, in one line.
    const chats = await sectionsOf(renderChats);
    const mine = chats.get('This chat');
    if (mine) {
      mine.querySelector('.cur-title') && mine.querySelector('.cur-title').remove();
      mine.querySelector(':scope > h3').classList.add('dup');
      mine.classList.add('compact');
      wrap.appendChild(mine);
    }

    const study = await sectionsOf(renderStudy);
    const exp = await sectionsOf(renderExport);
    const tools = await sectionsOf(renderTools);
    const qCount = msgs.filter((m) => m.role === 'user').length;
    const words = msgs.reduce((n, m) => n + (dom.messageText(m).match(/\S+/g) || []).length, 0);
    const highlights = cid ? ((await store.get('highlights'))[cid] || []) : [];
    const notes = cid ? ((await store.get('notes'))[cid] || '') : '';

    wrap.appendChild(fold('export', 'Export', 'Markdown, PDF, Word', [exp.get('Export this chat'), exp.get('Messages to include')]));
    wrap.appendChild(fold('study', 'Study tools', state.refs ? 'Sources checked' : state.cards ? `${state.cards.length} cards` : 'Sources, flashcards, quiz',
      [study.get('Work with'), study.get('Check sources'), study.get('Flashcards'), study.get('Practise and check'), study.get('Answer only from my notes'), study.get('Equations')]));
    wrap.appendChild(fold('questions', 'Questions in this chat', `${qCount}`, [startsWith(tools, 'Jump to a question')], qCount > 3));
    wrap.appendChild(fold('highlights', 'Highlights', highlights.length ? `${highlights.length}` : 'None yet', [startsWith(tools, 'Highlights')]));
    if (cid) wrap.appendChild(fold('notes', 'My notes', notes.trim() ? 'Saved' : 'Empty', [tools.get('Notes')]));
    wrap.appendChild(fold('long', 'Long chat', `${words.toLocaleString()} words${EPG.settings.speedMode ? ' · speed mode' : ''}`, [tools.get('Long chats'), tools.get('Continue in a new chat')], words > 20000));
    return wrap;
  }

  // ----- All chats -----
  async function renderChatsTab() {
    const chats = await sectionsOf(renderChats);
    const mine = chats.get('This chat');
    if (mine) mine.remove();
    const folders = chats.get('Folders');
    const count = (await store.get('folders')).length;
    const wrap = h('div');
    wrap.appendChild(fold('folders', 'Folders', count ? `${count}` : 'None yet', [folders], true));
    for (const el of chats.all()) if (el !== folders && el !== mine) wrap.appendChild(el);
    return wrap;
  }

  // ----- Prompts -----
  async function renderPromptsTab() {
    if (state.editing) return renderPrompts();
    const prompts = await sectionsOf(renderPrompts);
    const rules = await sectionsOf(renderRules);
    const ruleText = EPG.rules.currentText;
    const nRules = ruleText ? ruleText.split('\n').filter((l) => l.trim()).length : 0;
    const qx = EPG.queue;
    const wrap = h('div');
    wrap.appendChild(prompts.get('Saved prompts'));
    wrap.appendChild(fold('rules', 'Rules ChatGPT always follows', nRules ? `On · ${nRules} rule${nRules > 1 ? 's' : ''}` : 'Off',
      rules.all().filter((el) => { const t = el.querySelector(':scope > h3'); return !(t && t.textContent === 'Why'); })));
    wrap.appendChild(fold('queue', 'Prompt queue', qx.running ? 'Running…' : qx.items.length ? `${qx.items.length} waiting` : 'Empty', [startsWith(prompts, 'Prompt queue')], qx.running || qx.items.length > 0));
    wrap.appendChild(fold('library', 'Import, export & starter prompts', '', [prompts.get('Library')]));
    return wrap;
  }

  // ----- Settings -----
  async function renderSettingsTab() {
    const tools = await sectionsOf(renderTools);
    const usage = await EPG.usage.stats();
    const ac = EPG.settings.autoClean || {};
    const wrap = h('div');
    const opts = tools.get('Settings');
    if (opts) opts.querySelector(':scope > h3').classList.add('dup');
    wrap.appendChild(fold('options', 'Options', '', [opts], true));
    wrap.appendChild(fold('recover', 'Recover lost work', 'Drafts, sent prompts, saved chats', [tools.get('Recover')]));
    wrap.appendChild(fold('usage', 'Usage', `${usage.today} today · ${usage.week} this week`, [tools.get('Usage')]));
    wrap.appendChild(fold('cleanup', 'Automatic clean-up', ac.action && ac.action !== 'off' ? `${ac.action === 'delete' ? 'Deleting' : 'Archiving'} after ${ac.days || 90} days` : 'Off', [tools.get('Automatic clean-up')]));
    wrap.appendChild(fold('bookmarks', 'Bookmarks in all chats', '', [tools.get('Bookmarks')]));
    return wrap;
  }

  // =====================================================================
  // CHATS TAB
  // =====================================================================
  function mergeChats(meta) {
    const map = new Map();
    for (const [id, m] of Object.entries(meta)) map.set(id, { id, title: m.title || 'Untitled chat', order: 3 });
    dom.sidebarChats().forEach((c, i) => map.set(c.id, { id: c.id, title: c.title, order: 2, i }));
    (state.apiChats || []).forEach((c, i) => map.set(c.id, { id: c.id, title: c.title, order: 1, i, updated: toMs(c.updated) }));
    return [...map.values()].sort((a, b) => a.order - b.order || (a.i ?? 0) - (b.i ?? 0));
  }

  // ChatGPT gives update times as epoch seconds or ISO strings.
  function toMs(v) {
    if (v == null) return null;
    if (typeof v === 'number') return v < 1e12 ? v * 1000 : v;
    const n = Date.parse(v);
    return Number.isNaN(n) ? null : n;
  }
  const DATE_FILTERS = [
    ['', 'Any time'],
    ['new7', 'Last 7 days'],
    ['new30', 'Last 30 days'],
    ['old30', 'Older than 1 month'],
    ['old90', 'Older than 3 months'],
    ['old180', 'Older than 6 months'],
    ['old365', 'Older than 1 year']
  ];
  function dateOk(updated, f) {
    if (!f) return true;
    if (!updated) return false;
    const days = (Date.now() - updated) / 86400000;
    const n = +f.slice(3);
    return f.startsWith('new') ? days <= n : days > n;
  }

  function folderTree(folders) {
    const out = [];
    const rec = (pid, depth, guard) => {
      const level = folders.filter((x) => (x.parentId || null) === pid);
      level.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)); // pinned folders first
      for (const f of level) {
        if (guard.has(f.id)) continue;
        out.push({ f, depth });
        rec(f.id, depth + 1, new Set([...guard, f.id]));
      }
    };
    rec(null, 0, new Set());
    return out;
  }

  function descendants(folders, id) {
    const set = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const f of folders) if (f.parentId && set.has(f.parentId) && !set.has(f.id)) { set.add(f.id); grew = true; }
    }
    return set;
  }

  const FOLDER_COLORS = ['#10a37f', '#2f6fde', '#8b5cf6', '#e0457b', '#e8833a', '#d4a514', '#0e9fb8', '#6b7280'];
  const folderColor = (f) => (f && f.color) || '#8f8f8f';

  const parseTags = (s) => [...new Set(s.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];

  async function assign(ids, patch, titles) {
    await store.update('chatMeta', (meta) => {
      for (const id of ids) {
        const cur = meta[id] || {};
        const next = { ...cur, title: (titles && titles.get(id)) || cur.title, ...(typeof patch === 'function' ? patch(cur) : patch) };
        if (!next.folderId) delete next.folderId;
        if (next.tags && !next.tags.length) delete next.tags;
        meta[id] = next;
      }
      return meta;
    });
  }

  function folderSelect(folders, value, onchange, { includeAll = false, placeholder } = {}) {
    const sel = h('select', { class: 'inp', onchange: (e) => onchange(e.target.value) },
      placeholder ? h('option', { value: '__', disabled: true, selected: value === '__' }, placeholder) : null,
      includeAll ? h('option', { value: 'all', selected: value === 'all' }, 'All chats') : null,
      h('option', { value: '', selected: value === '' }, includeAll ? 'Unfiled' : 'No folder'),
      folderTree(folders).map(({ f, depth }) => h('option', { value: f.id, selected: value === f.id }, `${'  '.repeat(depth)}${depth ? '└ ' : ''}${f.name}`))
    );
    return sel;
  }

  async function renderChats() {
    const [folders, meta] = await Promise.all([store.get('folders'), store.get('chatMeta')]);
    const chats = mergeChats(meta);
    const titles = new Map(chats.map((c) => [c.id, c.title]));
    const folderIds = new Set(folders.map((f) => f.id));
    const folderOf = (id) => (meta[id] && folderIds.has(meta[id].folderId) ? meta[id].folderId : null);
    const wrap = h('div');

    // This chat
    const cid = dom.chatId();
    if (cid) {
      const m = meta[cid] || {};
      titles.set(cid, dom.chatTitle());
      wrap.appendChild(section('This chat',
        h('div', { class: 'cur-title' }, dom.chatTitle()),
        row(h('span', { class: 'lbl' }, 'Folder'),
          folderSelect(folders, folderOf(cid) || '', run(async (v) => { await assign([cid], { folderId: v || null }, titles); EPG.toast('Saved.', 'good'); }))),
        row(h('span', { class: 'lbl' }, 'Tags'),
          h('input', {
            class: 'inp', placeholder: 'e.g. physics, exam', value: (m.tags || []).join(', '),
            onchange: run(async (e) => { await assign([cid], { tags: parseTags(e.target.value) }, titles); EPG.toast('Tags saved.', 'good'); })
          }))
      ));
    }

    // Folders
    const counts = {};
    let unfiled = 0;
    for (const c of chats) {
      const f = folderOf(c.id);
      if (f) counts[f] = (counts[f] || 0) + 1;
      else unfiled++;
    }
    // Drop chats onto a folder (or "Unfiled") to move them.
    const dropTarget = (el, id) => {
      if (id === 'all') return el;
      el.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/epg-chats')) { e.preventDefault(); el.classList.add('drop'); } });
      el.addEventListener('dragleave', () => el.classList.remove('drop'));
      el.addEventListener('drop', run(async (e) => {
        e.preventDefault();
        el.classList.remove('drop');
        const ids = JSON.parse(e.dataTransfer.getData('text/epg-chats') || '[]');
        if (!ids.length) return;
        await assign(ids, { folderId: id || null }, titles);
        EPG.toast(`Moved ${ids.length} chat${ids.length > 1 ? 's' : ''} to ${id ? (folders.find((f) => f.id === id) || {}).name : 'Unfiled'}.`, 'good');
      }));
      return el;
    };
    const fRow = (id, name, count, depth, actions, f) =>
      dropTarget(h('div', { class: `frow ${state.folder === id ? 'on' : ''}`, 'data-folder': id, style: { paddingLeft: `${8 + depth * 14}px` } },
        h('button', { type: 'button', class: 'fname', onclick: () => { state.folder = id; state.selected.clear(); render(); } },
          f ? h('span', { class: 'fdot', style: { background: folderColor(f) } }) : h('span', { class: 'fico' }, id === 'all' ? '◎' : '○'),
          name, f && f.pinned ? h('span', { class: 'fpin', title: 'Pinned' }, '📌') : null, h('span', { class: 'count' }, count)),
        actions || null
      ), id);
    const fl = h('div', { class: 'flist' },
      fRow('all', 'All chats', chats.length, 0),
      fRow('', 'Unfiled', unfiled, 0),
      folderTree(folders).map(({ f, depth }) =>
        fRow(f.id, f.name, counts[f.id] || 0, depth, h('span', { class: 'factions' },
          h('button', { type: 'button', title: f.pinned ? 'Unpin' : 'Pin to top', onclick: run(() => updateFolder(f.id, { pinned: !f.pinned })) }, f.pinned ? '⊘' : '📌'),
          h('button', { type: 'button', title: 'Change colour', onclick: run(() => updateFolder(f.id, { color: FOLDER_COLORS[(FOLDER_COLORS.indexOf(f.color) + 1) % FOLDER_COLORS.length] })) }, '●'),
          h('button', { type: 'button', title: 'New subfolder', onclick: run(() => newFolder(f.id)) }, '+'),
          h('button', { type: 'button', title: 'Rename', onclick: run(() => renameFolder(f)) }, '✎'),
          h('button', { type: 'button', title: 'Auto-sort keywords', onclick: run(() => editKeywords(f)) }, '⚑'),
          h('button', { type: 'button', title: 'Delete folder', onclick: run(() => deleteFolder(f)) }, '🗑')
        ), f)
      )
    );
    wrap.appendChild(section('Folders', fl,
      row(btn('New folder', run(() => newFolder(null))),
        btn('Auto-sort', run(() => autoSort(chats, folders, meta, titles)), 'ghost')),
      hint('Drag chats onto a folder to move them.')
    ));

    // Chat list
    const allTags = [...new Set(Object.values(meta).flatMap((m) => m.tags || []))].sort();
    const listEl = h('div', { class: 'clist' });
    const bulkEl = h('div', { class: 'bulk' });
    const visible = () => {
      const q = state.q.toLowerCase();
      const inF = state.folder === 'all' || state.folder === '' ? null : descendants(folders, state.folder);
      return chats.filter((c) => {
        const f = folderOf(c.id);
        if (state.folder === '' && f) return false;
        if (inF && !inF.has(f)) return false;
        const tags = (meta[c.id] && meta[c.id].tags) || [];
        if (state.tag && !tags.includes(state.tag)) return false;
        if (q && !c.title.toLowerCase().includes(q) && !tags.some((t) => t.includes(q))) return false;
        if (!dateOk(c.updated, state.date)) return false;
        return true;
      });
    };
    const fName = (id) => (folders.find((f) => f.id === id) || {}).name;

    const drawList = () => {
      const vis = visible();
      const shown = vis.slice(0, 300);
      const allOn = shown.length > 0 && shown.every((c) => state.selected.has(c.id));
      put(listEl, 
        h('div', { class: 'chead' },
          h('label', null, h('input', {
            type: 'checkbox', checked: allOn,
            onchange: (e) => { shown.forEach((c) => (e.target.checked ? state.selected.add(c.id) : state.selected.delete(c.id))); drawList(); }
          }), ` ${vis.length} chat${vis.length === 1 ? '' : 's'}`),
          vis.length > 300 ? h('span', { class: 'muted' }, 'showing first 300') : null,
          vis.length > 1 && !vis.every((c) => state.selected.has(c.id))
            ? h('button', { type: 'button', class: 'link', onclick: () => { vis.forEach((c) => state.selected.add(c.id)); drawList(); } }, `Select all ${vis.length}`)
            : null
        ),
        ...shown.map((c) => {
          const m = meta[c.id] || {};
          const f = folderOf(c.id);
          const item = h('div', {
            class: `citem ${c.id === cid ? 'cur' : ''}`, draggable: 'true',
            ondragstart: (e) => {
              const ids = state.selected.has(c.id) ? [...state.selected] : [c.id];
              e.dataTransfer.setData('text/epg-chats', JSON.stringify(ids));
              e.dataTransfer.effectAllowed = 'move';
            }
          },
            h('input', {
              type: 'checkbox', checked: state.selected.has(c.id), 'aria-label': `Select ${c.title}`,
              onchange: (e) => { e.target.checked ? state.selected.add(c.id) : state.selected.delete(c.id); drawBulk(); drawHeadOnly(); }
            }),
            h('div', { class: 'cmain' },
              h('button', { type: 'button', class: 'ctitle', title: c.title, onclick: () => dom.openChat(c.id) }, c.title),
              (f || (m.tags && m.tags.length)) ? h('div', { class: 'chips' },
                f ? h('span', { class: 'chip f', style: { color: folderColor(folders.find((x) => x.id === f)), background: folderColor(folders.find((x) => x.id === f)) + '1f' } }, fName(f)) : null,
                (m.tags || []).map((t) => h('span', { class: 'chip' }, '#' + t))) : null
            )
          );
          return item;
        }),
        !vis.length ? hint(chats.length ? 'No chats match.' : 'No chats yet. Click "Load all chats" to fetch your full history.') : null
      );
      drawBulk();
    };
    const drawHeadOnly = () => {
      const shown = visible().slice(0, 300);
      const cb = listEl.querySelector('.chead input');
      if (cb) cb.checked = shown.length > 0 && shown.every((c) => state.selected.has(c.id));
    };

    const drawBulk = () => {
      const ids = [...state.selected];
      if (!ids.length) { put(bulkEl); bulkEl.classList.remove('on'); return; }
      bulkEl.classList.add('on');
      put(bulkEl, 
        h('div', { class: 'bulk-n' }, `${ids.length} selected`, h('button', { type: 'button', class: 'link', onclick: () => { state.selected.clear(); drawList(); } }, 'clear')),
        h('div', { class: 'bulk-actions' },
          folderSelect(folders, '__', run(async (v) => {
            await assign(ids, { folderId: v || null }, titles);
            EPG.toast(`Moved ${ids.length} chat${ids.length > 1 ? 's' : ''}.`, 'good');
          }), { placeholder: 'Move to…' }),
          btn('Tag', run(async () => {
            const t = prompt('Add tag(s) to the selected chats (comma separated):');
            if (!t) return;
            const add = parseTags(t);
            await assign(ids, (cur) => ({ tags: [...new Set([...(cur.tags || []), ...add])] }), titles);
            EPG.toast('Tagged.', 'good');
          }), 'sm'),
          btn('Export', run(() => bulkExport(ids, titles)), 'sm'),
          btn('Archive', run(() => bulkApi(ids, 'archive', titles)), 'sm'),
          btn('Delete', run(() => bulkApi(ids, 'remove', titles)), 'sm danger')
        )
      );
    };

    // Search inside messages: uses the saved copies of chats kept in this browser.
    const runDeep = EPG.debounce(async () => {
      const q = state.q.trim();
      if (!state.deep) return;
      if (q.length < 2) { put(listEl, hint('Type at least 2 letters to search inside your saved chats.')); return; }
      const hits = await EPG.safety.search(q, 80);
      if (state.q.trim() !== q || !state.deep) return;
      put(listEl,
        h('div', { class: 'chead' }, h('span', null, `${hits.length}${hits.length === 80 ? '+' : ''} match${hits.length === 1 ? '' : 'es'} in your saved chats`)),
        hits.map((x) => h('button', {
          type: 'button', class: 'hit', onclick: () => {
            if (x.chatId === dom.chatId()) dom.scrollToMessage(x.msgId);
            else { sessionStorage.setItem('epg-scroll', JSON.stringify({ chatId: x.chatId, msgId: x.msgId })); dom.openChat(x.chatId); }
          }
        },
          h('span', { class: 'hit-t' }, h('span', { class: `role ${x.role}` }, x.role === 'user' ? 'You' : 'GPT'), ' ', x.title),
          h('span', { class: 'hit-s' }, x.before, h('mark', null, x.match), x.after))),
        !hits.length ? hint('No matches. Search covers chats you have opened in this browser since installing.') : null
      );
    }, 250);
    const search = h('input', {
      class: 'inp', type: 'search', placeholder: state.deep ? 'Search inside messages' : 'Search titles and tags', value: state.q,
      oninput: (e) => { state.q = e.target.value; state.deep ? runDeep() : drawList(); }
    });
    const deepToggle = h('label', { class: 'check' }, h('input', {
      type: 'checkbox', checked: !!state.deep,
      onchange: (e) => { state.deep = e.target.checked; render(); }
    }), ' Search inside messages');
    const tagSel = h('select', { class: 'inp', onchange: (e) => { state.tag = e.target.value; drawList(); } },
      h('option', { value: '' }, 'All tags'),
      allTags.map((t) => h('option', { value: t, selected: state.tag === t }, '#' + t)));
    const dateSel = h('select', { class: 'inp', 'aria-label': 'Filter by date', onchange: (e) => { state.date = e.target.value; drawList(); render(); } },
      DATE_FILTERS.map(([v, l]) => h('option', { value: v, selected: (state.date || '') === v }, l)));
    const loadBtn = btn(state.apiChats ? 'Reload chats' : 'Load all chats', run(async () => {
      loadBtn.disabled = true;
      state.apiStatus = 'Loading…';
      statusEl.textContent = state.apiStatus;
      try {
        state.apiChats = await EPG.api.listAll(5000, (n, t) => { statusEl.textContent = `Loaded ${n}${t ? ` of ${t}` : ''}…`; });
        state.apiStatus = `${state.apiChats.length} chats loaded from your account.`;
      } catch (e) {
        state.apiStatus = `Couldn't load your full history (${e.message}). Showing chats from the sidebar.`;
      }
      render();
    }), 'ghost sm');
    const statusEl = h('span', { class: 'muted small' }, state.apiStatus);

    wrap.appendChild(section('Chats',
      row(search),
      deepToggle,
      row(tagSel, dateSel),
      row(loadBtn, statusEl),
      state.date && !state.apiChats ? hint('Dates come from your ChatGPT account — click "Load all chats" to filter by date.') : null,
      listEl
    ));
    wrap.appendChild(bulkEl);
    if (state.deep) runDeep(); else drawList();
    return wrap;
  }

  async function updateFolder(id, patch) {
    await store.update('folders', (fs) => fs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    render();
  }

  async function newFolder(parentId) {
    const name = prompt(parentId ? 'Subfolder name:' : 'Folder name:');
    if (!name || !name.trim()) return;
    await store.update('folders', (fs) => [...fs, { id: EPG.uid(), name: name.trim().slice(0, 60), parentId: parentId || null, keywords: [], color: FOLDER_COLORS[fs.length % FOLDER_COLORS.length] }]);
    render();
  }
  async function renameFolder(f) {
    const name = prompt('Rename folder:', f.name);
    if (!name || !name.trim()) return;
    await store.update('folders', (fs) => fs.map((x) => (x.id === f.id ? { ...x, name: name.trim().slice(0, 60) } : x)));
    render();
  }
  async function editKeywords(f) {
    const k = prompt(`Keywords for "${f.name}" (comma separated). Unfiled chats whose title contains one of these go into this folder when you click Auto-sort:`, (f.keywords || []).join(', '));
    if (k === null) return;
    await store.update('folders', (fs) => fs.map((x) => (x.id === f.id ? { ...x, keywords: parseTags(k) } : x)));
    render();
  }
  async function deleteFolder(f) {
    if (!confirm(`Delete folder "${f.name}"? Its chats and subfolders move up one level. No chats are deleted.`)) return;
    await store.update('folders', (fs) => fs.filter((x) => x.id !== f.id).map((x) => (x.parentId === f.id ? { ...x, parentId: f.parentId || null } : x)));
    await store.update('chatMeta', (meta) => {
      for (const m of Object.values(meta)) if (m.folderId === f.id) m.folderId = f.parentId || undefined;
      return meta;
    });
    if (state.folder === f.id) state.folder = 'all';
    render();
  }
  async function autoSort(chats, folders, meta, titles) {
    const rules = folders.filter((f) => (f.keywords || []).length);
    if (!rules.length) return EPG.toast('Add keywords to a folder first (the ⚑ button).', 'warn');
    const ids = new Set(folders.map((f) => f.id));
    const moves = {};
    for (const c of chats) {
      if (meta[c.id] && ids.has(meta[c.id].folderId)) continue;
      const t = c.title.toLowerCase();
      const hit = rules.find((f) => f.keywords.some((k) => t.includes(k)));
      if (hit) (moves[hit.id] = moves[hit.id] || []).push(c.id);
    }
    let n = 0;
    for (const [fid, list] of Object.entries(moves)) { await assign(list, { folderId: fid }, titles); n += list.length; }
    EPG.toast(n ? `Filed ${n} chat${n > 1 ? 's' : ''}.` : 'No unfiled chats matched any keywords.', n ? 'good' : 'warn');
    render();
  }

  async function bulkExport(ids, titles) {
    EPG.toast(`Exporting ${ids.length} chat${ids.length > 1 ? 's' : ''}…`);
    const parts = [];
    let failed = 0;
    for (const id of ids) {
      try {
        const conv = await EPG.api.get(id);
        const title = conv.title || titles.get(id) || 'Untitled chat';
        parts.push(EPG.md.chatToMarkdown({ title, url: `${location.origin}/c/${id}`, msgs: EPG.api.toMessages(conv) }));
      } catch (e) {
        failed++;
      }
      await EPG.sleep(200);
    }
    if (!parts.length) throw new Error('Could not download those chats from ChatGPT.');
    EPG.download(`chatgpt-export-${new Date().toISOString().slice(0, 10)}.md`, parts.join('\n\n---\n\n'), 'text/markdown;charset=utf-8');
    EPG.toast(`Exported ${parts.length} chat${parts.length > 1 ? 's' : ''}${failed ? `, ${failed} failed` : ''}.`, failed ? 'warn' : 'good');
  }

  async function bulkApi(ids, action, titles) {
    const verb = action === 'archive' ? 'Archive' : 'Delete';
    const warn = action === 'remove' ? '\n\nDeleted chats cannot be recovered.' : '\n\nYou can find them later under Settings → Archived chats.';
    if (!confirm(`${verb} ${ids.length} chat${ids.length > 1 ? 's' : ''} in your ChatGPT account?${warn}`)) return;
    let ok = 0;
    let lastErr = '';
    const done = new Set();
    if (ids.length > 10) EPG.toast(`${verb === 'Archive' ? 'Archiving' : 'Deleting'} ${ids.length} chats… keep this tab open.`);
    for (const [i, id] of ids.entries()) {
      try { await EPG.api[action](id); ok++; done.add(id); } catch (e) { lastErr = e.message; }
      if (ids.length > 10 && (i + 1) % 25 === 0 && i + 1 < ids.length) EPG.toast(`${i + 1} of ${ids.length} done…`);
      await EPG.sleep(250);
    }
    if (state.apiChats) state.apiChats = state.apiChats.filter((c) => !done.has(c.id));
    if (action === 'remove') await store.update('chatMeta', (meta) => { done.forEach((id) => delete meta[id]); return meta; });
    state.selected.clear();
    EPG.toast(ok === ids.length
      ? `${verb}d ${ok} chat${ok > 1 ? 's' : ''}. Reload the page to refresh ChatGPT's sidebar.`
      : `${verb}d ${ok} of ${ids.length}. ${lastErr}`, ok === ids.length ? 'good' : 'warn');
    render();
  }

  // =====================================================================
  // PROMPTS TAB + PALETTE
  // =====================================================================
  async function renderPrompts() {
    const prompts = await EPG.prompts.list();
    const wrap = h('div');
    if (state.editing) return renderPromptEditor(state.editing);

    const cats = [...new Set(prompts.map((p) => p.category || 'Other'))].sort();
    const listEl = h('div', { class: 'plist' });
    const draw = () => {
      const q = state.promptQ.toLowerCase();
      const vis = prompts.filter((p) => (!state.promptCat || (p.category || 'Other') === state.promptCat) &&
        (!q || (p.title + ' ' + p.body + ' ' + (p.category || '')).toLowerCase().includes(q)));
      put(listEl, 
        ...vis.map((p) => h('div', { class: 'pcard' },
          h('div', { class: 'ptop' }, h('b', null, p.title),
            p.chain ? h('span', { class: 'chip f' }, `Chain · ${EPG.prompts.steps(p.body).length} steps`) : h('span', { class: 'chip' }, p.category || 'Other')),
          h('div', { class: 'pbody' }, snippet(p.body.replace(/^\s*---\s*$/gm, '→'), 150)),
          h('div', { class: 'pactions' },
            p.chain ? btn('Run chain', run(() => usePrompt(p, true)), 'sm') : btn('Use', run(() => usePrompt(p, false)), 'sm'),
            p.chain ? null : btn('Send', run(() => usePrompt(p, true)), 'sm ghost'),
            h('span', { class: 'spacer' }),
            p.chain ? null : h('button', { type: 'button', class: 'link muted-link', title: 'Add to the prompt queue', onclick: run(() => usePrompt(p, 'queue')) }, 'Queue'),
            h('button', { type: 'button', class: 'link', onclick: () => { state.editing = { ...p }; render(); } }, 'Edit'),
            h('button', {
              type: 'button', class: 'link danger', onclick: run(async () => {
                if (!confirm(`Delete "${p.title}"?`)) return;
                await store.update('prompts', (ps) => ps.filter((x) => x.id !== p.id));
                render();
              })
            }, 'Delete')
          )
        )),
        !vis.length ? hint('No prompts match.') : null
      );
    };
    const fileIn = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: run(importPrompts) });
    wrap.appendChild(renderQueue());
    wrap.appendChild(section('Saved prompts',
      row(h('input', { class: 'inp', type: 'search', placeholder: 'Search prompts', value: state.promptQ, oninput: (e) => { state.promptQ = e.target.value; draw(); } }),
        btn('+ New', () => { state.editing = { id: null, title: '', category: '', body: '' }; render(); })),
      h('div', { class: 'cats' },
        [['', 'All'], ...cats.map((c) => [c, c])].map(([v, l]) =>
          h('button', { type: 'button', class: `cat ${state.promptCat === v ? 'on' : ''}`, onclick: () => { state.promptCat = v; render(); } }, l))),
      hint('Tip: type // in ChatGPT to pick a prompt. {{topic}} in a prompt is a blank you fill in.'),
      listEl
    ));
    wrap.appendChild(section('Library',
      row(btn('Export', run(async () => EPG.download('chatgpt-prompts.json', JSON.stringify(await EPG.prompts.list(), null, 2), 'application/json')), 'ghost sm'),
        btn('Import', () => fileIn.click(), 'ghost sm'),
        btn('Add starter prompts', run(async () => {
          const have = new Set((await EPG.prompts.list()).map((p) => p.title));
          const add = EPG.prompts.seed().filter((p) => !have.has(p.title));
          await store.update('prompts', (ps) => [...ps, ...add]);
          EPG.toast(add.length ? `Added ${add.length} prompts.` : 'You already have all the starter prompts.', 'good');
          render();
        }), 'ghost sm')),
      fileIn
    ));
    draw();
    return wrap;
  }

  // Prompt queue: send prompts one after another, each when the last answer is done.
  function renderQueue() {
    const qx = EPG.queue;
    const qIn = h('textarea', { class: 'inp ta', rows: 3, placeholder: 'Prompts to send one after another — one per line, or separate longer ones with a blank line or ---' });
    return section(`Prompt queue${qx.items.length ? ` (${qx.items.length})` : ''}`,
      qIn,
      row(
        btn('Add to queue', run(() => {
          const items = qx.split(qIn.value);
          if (!items.length) throw new Error('Type at least one prompt.');
          qx.add(items);
          qIn.value = '';
        }), 'sm ghost'),
        qx.running ? btn('Pause', () => qx.pause(), 'sm')
          : btn(qx.items.length ? `Start (${qx.items.length})` : 'Start', run(() => { if (!qx.items.length) throw new Error('The queue is empty.'); return qx.start(); }), 'sm'),
        qx.items.length || qx.status ? btn('Clear', () => qx.clear(), 'ghost sm danger') : null
      ),
      qx.status ? h('div', { class: `qstatus ${qx.running ? 'on' : ''}` }, qx.status) : null,
      qx.items.length ? h('ol', { class: 'qlist' }, qx.items.map((it) => h('li', null,
        h('span', { class: 'qtext' }, snippet(it.text, 90)),
        qx.running && it === qx.items[0] ? null : h('button', { type: 'button', class: 'link danger', title: 'Remove', onclick: () => qx.remove(it.id) }, '✕')))) : null,
      hint('Each one sends when the previous answer is done.')
    );
  }

  async function importPrompts(e) {
    const f = e.target.files[0];
    if (!f) return;
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data)) throw new Error('That file is not a prompt list.');
    const clean = data.filter((p) => p && typeof p.body === 'string').map((p) => ({
      id: EPG.uid(), title: String(p.title || 'Untitled').slice(0, 80), category: String(p.category || 'Other').slice(0, 30), body: p.body
    }));
    await store.update('prompts', (ps) => [...ps, ...clean]);
    EPG.toast(`Imported ${clean.length} prompts.`, 'good');
    render();
  }

  function renderPromptEditor(p) {
    const title = h('input', { class: 'inp', placeholder: 'Title', value: p.title });
    const cat = h('input', { class: 'inp', placeholder: 'Category (e.g. Revise)', value: p.category });
    const bodyIn = h('textarea', { class: 'inp ta', rows: 10, placeholder: 'Write the prompt. Use {{topic}} for parts you fill in each time.' });
    bodyIn.value = p.body;
    const chainBox = h('input', { type: 'checkbox', checked: !!p.chain });
    return section(p.id ? 'Edit prompt' : 'New prompt',
      h('label', { class: 'lbl-block' }, 'Title', title),
      h('label', { class: 'lbl-block' }, 'Category', cat),
      h('label', { class: 'lbl-block' }, 'Prompt', bodyIn),
      hint('Variables: {{topic}} asks you for a topic when you use the prompt. {{class:9}} also gives a default value.'),
      h('label', { class: 'check' }, chainBox, ' Chain: send each part as its own message, one after another. Separate the parts with a line containing only ---'),
      row(
        btn('Save', run(async () => {
          if (!title.value.trim() || !bodyIn.value.trim()) throw new Error('Add a title and the prompt text.');
          const np = { id: p.id || EPG.uid(), title: title.value.trim().slice(0, 80), category: cat.value.trim().slice(0, 30) || 'Other', body: bodyIn.value };
          if (chainBox.checked) {
            if (EPG.prompts.steps(np.body).length < 2) throw new Error('A chain needs at least two parts separated by a line with only ---');
            np.chain = true;
          }
          await store.update('prompts', (ps) => (p.id ? ps.map((x) => (x.id === p.id ? np : x)) : [np, ...ps]));
          state.editing = null;
          render();
        })),
        btn('Cancel', () => { state.editing = null; render(); }, 'ghost')
      )
    );
  }

  // send: false (insert), true (insert and send) or 'queue'. Chains always run.
  async function usePrompt(p, send) {
    const done = async (text, doSend) => {
      if (p.chain) {
        const steps = EPG.prompts.steps(text);
        EPG.queue.add(steps);
        EPG.toast(`Running a ${steps.length}-step chain — each step sends when the last answer is done.`, 'good');
        return EPG.queue.start();
      }
      if (send === 'queue') {
        EPG.queue.add(text);
        EPG.toast('Added to the prompt queue.', 'good');
        return;
      }
      await insertText(text, doSend);
    };
    const vars = EPG.prompts.vars(p.body);
    if (vars.length) return openVarForm(p, vars, send, done);
    await done(p.body, send === true);
  }

  async function insertText(text, send) {
    const mode = dom.composerText().trim() ? 'append' : 'replace';
    dom.setComposer(text, { mode });
    if (send) { await EPG.sleep(120); await dom.send(); }
  }

  function closeModal() {
    modal.classList.add('hidden');
    put(modal);
  }

  function openVarForm(p, vars, send, onFill) {
    const long = /^(text|answer|question|notes|passage|code)$/i;
    const inputs = vars.map((v) => {
      const el = long.test(v.name) ? h('textarea', { class: 'inp ta', rows: 4 }) : h('input', { class: 'inp' });
      el.value = v.def;
      el.dataset.name = v.name;
      return h('label', { class: 'lbl-block' }, v.name.replace(/_/g, ' '), el);
    });
    const go = run(async (doSend) => {
      const values = {};
      for (const lab of inputs) { const el = lab.querySelector('[data-name]'); values[el.dataset.name] = el.value; }
      closeModal();
      await onFill(EPG.prompts.fill(p.body, values), doSend);
    });
    const mainLabel = p.chain ? 'Run chain' : send === 'queue' ? 'Add to queue' : null;
    const box = h('div', { class: 'mbox', role: 'dialog', 'aria-label': p.title },
      h('h3', null, p.title),
      ...inputs,
      mainLabel ? row(btn(mainLabel, () => go(true)), btn('Cancel', closeModal, 'ghost'))
        : row(btn('Insert', () => go(false)), btn('Insert & send', () => go(true), send ? '' : 'ghost'), btn('Cancel', closeModal, 'ghost'))
    );
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) go(true);
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); go(send); }
    });
    put(modal, box);
    modal.classList.remove('hidden');
    setTimeout(() => { const f = box.querySelector('input, textarea'); f && f.focus(); }, 30);
  }

  async function openPalette() {
    const prompts = await EPG.prompts.list();
    let idx = 0;
    let vis = prompts;
    const input = h('input', { class: 'inp big', placeholder: 'Search your prompts…', 'aria-label': 'Search prompts' });
    const list = h('div', { class: 'pal-list', role: 'listbox' });
    const draw = () => {
      const q = input.value.toLowerCase();
      vis = prompts.filter((p) => !q || (p.title + ' ' + p.category + ' ' + p.body).toLowerCase().includes(q));
      idx = Math.min(idx, Math.max(0, vis.length - 1));
      put(list, ...vis.map((p, i) => h('div', {
        class: `pal-item ${i === idx ? 'on' : ''}`, role: 'option', 'aria-selected': String(i === idx),
        onclick: () => pick(p)
      }, h('b', null, p.title), h('span', null, snippet(p.body, 80)))),
      !vis.length ? hint('No prompts match.') : null);
      const on = list.children[idx];
      on && on.scrollIntoView && on.scrollIntoView({ block: 'nearest' });
    };
    const pick = (p) => { closeModal(); usePrompt(p, false).catch((e) => EPG.toast(e.message, 'bad')); };
    input.addEventListener('input', () => { idx = 0; draw(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { idx = Math.min(vis.length - 1, idx + 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && vis[idx]) { e.preventDefault(); pick(vis[idx]); }
      else if (e.key === 'Escape') { closeModal(); dom.composer() && dom.composer().focus(); }
    });
    put(modal, h('div', { class: 'mbox pal', role: 'dialog', 'aria-label': 'Prompt library' }, input, list,
      h('div', { class: 'muted small' }, '↑ ↓ to move · Enter to use · Esc to close')));
    modal.classList.remove('hidden');
    draw();
    setTimeout(() => input.focus(), 30);
  }

  // =====================================================================
  // RULES TAB
  // =====================================================================
  async function renderRules() {
    const [r, meta, folders] = await Promise.all([store.get('rules'), store.get('chatMeta'), store.get('folders')]);
    const cid = dom.chatId();
    const fid = cid && meta[cid] && meta[cid].folderId;
    const folder = folders.find((f) => f.id === fid);
    const wrap = h('div');
    const saveRules = EPG.debounce(async (fn) => {
      await store.update('rules', (cur) => { fn(cur); return cur; });
      await EPG.rules.refresh();
      drawPreview();
    }, 400);
    const area = (value, placeholder, onSave) => {
      const ta = h('textarea', { class: 'inp ta', rows: 4, placeholder });
      ta.value = value || '';
      ta.addEventListener('input', () => saveRules((cur) => onSave(cur, ta.value)));
      return ta;
    };

    wrap.appendChild(section('Why',
      hint('ChatGPT drifts from your instructions in long chats. Rules you pin here are added to the end of your messages automatically, so they stay fresh. Write one rule per line.')
    ));

    wrap.appendChild(section('Everywhere',
      h('label', { class: 'check' }, h('input', {
        type: 'checkbox', checked: r.global.on !== false,
        onchange: (e) => saveRules((cur) => { cur.global = { ...cur.global, on: e.target.checked }; })
      }), ' Use these in every chat'),
      area(r.global.text, 'e.g.\nUse British English\nNo emojis\nKeep answers under 200 words unless I ask', (cur, v) => { cur.global = { ...cur.global, text: v }; })
    ));

    if (folder) {
      wrap.appendChild(section(`Folder: ${folder.name}`,
        area(r.folders[folder.id], 'Rules for every chat in this folder (and its subfolders)', (cur, v) => { cur.folders[folder.id] = v; if (!v.trim()) delete cur.folders[folder.id]; }),
        hint('Put chats in folders from the Chats tab to share rules between them.')
      ));
    }
    if (cid) {
      wrap.appendChild(section('This chat only',
        area(r.chats[cid], 'Rules just for this chat', (cur, v) => { cur.chats[cid] = v; if (!v.trim()) delete cur.chats[cid]; })
      ));
    } else {
      wrap.appendChild(section('This chat only', hint('Send a first message, then you can add rules for this chat.')));
    }

    const every = h('select', { class: 'inp', onchange: run(async (e) => { await EPG.saveSetting('rulesEvery', +e.target.value); drawPreview(); }) },
      [[1, 'Every message'], [2, 'Every 2nd message'], [3, 'Every 3rd message'], [5, 'Every 5th message'], [0, 'First message only']]
        .map(([v, l]) => h('option', { value: v, selected: EPG.settings.rulesEvery === v }, l)));
    const preview = h('pre', { class: 'preview' });
    const status = h('div', { class: 'muted small' });
    const drawPreview = () => {
      const t = EPG.rules.currentText;
      status.textContent = t
        ? (EPG.rules.shouldApply() ? 'Your next message will include these rules:' : 'Rules are on, but your next message skips them (see "Add rules to").')
        : 'No rules active for this chat.';
      preview.textContent = t ? EPG.rules.format(t).trim() : '';
      preview.classList.toggle('hidden', !t);
    };
    wrap.appendChild(section('How often',
      row(h('span', { class: 'lbl' }, 'Add rules to'), every),
      status, preview,
      row(btn('Check last answer against rules', run(async () => {
        if (!EPG.rules.currentText) throw new Error('Add some rules first.');
        if (!dom.messages().some((m) => m.role === 'assistant')) throw new Error('There is no answer to check yet.');
        await askChatGPT(EPG.rules.checkPrompt(EPG.rules.currentText));
      }), 'ghost'))
    ));
    drawPreview();
    return wrap;
  }

  // =====================================================================
  // STUDY TAB
  // =====================================================================
  function studyMessage() {
    const answers = dom.messages().filter((m) => m.role === 'assistant');
    if (!answers.length) return null;
    return (state.studyMsg !== 'last' && answers.find((m) => m.id === state.studyMsg)) || answers[answers.length - 1];
  }

  async function askChatGPT(text) {
    if (dom.isGenerating()) throw new Error('Wait for ChatGPT to finish its current answer.');
    dom.setComposer(text);
    await EPG.sleep(120);
    await dom.send();
  }

  async function renderStudy() {
    const wrap = h('div');
    const answers = dom.messages().filter((m) => m.role === 'assistant');

    wrap.appendChild(section('Answer only from my notes',
      toggle('Notes-only mode', 'notesOnly', 'ChatGPT answers only from files and notes you shared.'),
    ));

    const picker = answers.length
      ? h('select', { class: 'inp', onchange: (e) => { state.studyMsg = e.target.value; state.cards = null; state.refs = null; render(); } },
        h('option', { value: 'last', selected: state.studyMsg === 'last' }, 'Latest answer'),
        answers.map((m, i) => h('option', { value: m.id, selected: state.studyMsg === m.id }, `#${i + 1} ${snippet(dom.messageText(m), 50)}`)))
      : null;
    if (picker) wrap.appendChild(section('Work with', picker));

    // Flashcards
    const count = h('input', { class: 'inp num', type: 'number', min: 3, max: 100, value: 15, 'aria-label': 'Number of cards' });
    const topic = h('input', { class: 'inp', placeholder: 'Topic (optional — defaults to this chat)' });
    const cardsEl = h('div');
    const drawCards = () => {
      const c = state.cards;
      if (!c) return put(cardsEl);
      if (!c.length) return put(cardsEl, hint('No flashcards found in that answer. Ask ChatGPT for flashcards first, so they come in the Q:/A: format.'));
      put(cardsEl, 
        h('div', { class: 'okline' }, `${c.length} cards found`),
        h('table', { class: 'tbl' }, h('tbody', null, c.slice(0, 6).map((x) => h('tr', null, h('td', null, snippet(x.front, 60)), h('td', null, snippet(x.back, 60)))))),
        c.length > 6 ? h('div', { class: 'muted small' }, `…and ${c.length - 6} more`) : null,
        row(
          btn('Anki', () => EPG.download('flashcards-anki.txt', EPG.study.exportCards.anki(c)), 'sm'),
          btn('Quizlet', run(async () => { await EPG.copyText(EPG.study.exportCards.quizlet(c)); EPG.toast('Copied. In Quizlet choose Create → Import and paste.', 'good'); }), 'sm'),
          btn('CSV', () => EPG.download('flashcards.csv', EPG.study.exportCards.csv(c), 'text/csv;charset=utf-8'), 'sm')
        ),
        hint('Anki: File → Import, pick the .txt file. The columns are set automatically.')
      );
    };
    wrap.appendChild(section('Flashcards',
      row(h('span', { class: 'lbl' }, 'Cards'), count),
      row(topic),
      row(
        btn('Ask ChatGPT for cards', run(() => askChatGPT(EPG.study.TEXT.flashcards(Math.max(3, Math.min(100, +count.value || 15)), topic.value.trim())))),
        btn('Get cards from answer', run(() => {
          const m = studyMessage();
          if (!m) throw new Error('There is no answer in this chat yet.');
          state.cards = EPG.study.parseFlashcards(EPG.md.messageMarkdown(m));
          drawCards();
        }), 'ghost')
      ),
      cardsEl
    ));
    drawCards();

    // Quiz + verify
    const qn = h('input', { class: 'inp num', type: 'number', min: 3, max: 30, value: 5, 'aria-label': 'Number of questions' });
    wrap.appendChild(section('Practise and check',
      row(h('span', { class: 'lbl' }, 'Questions'), qn, btn('Quiz me', run(() => askChatGPT(EPG.study.TEXT.quiz(Math.max(3, Math.min(30, +qn.value || 5))))))),
      row(btn('Ask ChatGPT to double-check its answer', run(() => askChatGPT(EPG.study.TEXT.verify)), 'ghost')),
      null
    ));

    // Sources
    const refsEl = h('div');
    const drawRefs = () => {
      const r = state.refs;
      if (!r) return put(refsEl);
      if (!r.length) return put(refsEl, hint('No references or DOIs found in that answer.'));
      const label = { found: 'Found', mismatch: 'Wrong DOI', partial: 'Check', missing: 'Not found', error: 'Error', pending: 'Checking…' };
      put(refsEl, ...r.map((x) => h('div', { class: `ref ${x.status}` },
        h('span', { class: `badge ${x.status}` }, label[x.status] || x.status),
        h('div', { class: 'ref-main' },
          h('div', { class: 'ref-text' }, snippet(x.text || x.doi, 160)),
          x.title && x.status !== 'found' ? h('div', { class: 'muted small' }, `Closest: ${snippet(x.title, 110)}${x.year ? ` (${x.year})` : ''}`) : null,
          h('div', { class: 'muted small' }, x.note || '', x.link ? [' ', h('a', { href: x.link, target: '_blank', rel: 'noopener' }, 'Open')] : null)
        ))));
    };
    wrap.appendChild(section('Check sources',
      row(btn('Check sources in answer', run(async () => {
        const m = studyMessage();
        if (!m) throw new Error('There is no answer in this chat yet.');
        const refs = EPG.study.extractReferences(EPG.md.messageMarkdown(m));
        state.refs = refs.map((r) => ({ ...r, status: 'pending' }));
        drawRefs();
        await EPG.study.checkReferences(refs, (res, i) => { state.refs[i - 1] = res; drawRefs(); });
      }))),
      hint('Looks up each reference in Crossref, the register of academic papers. Books and websites may show as "Not found".'),
      refsEl
    ));
    drawRefs();

    // Equations
    wrap.appendChild(section('Equations',
      toggle('Equation copy buttons', 'mathToolbar', 'Hover an equation to copy it.'),
      row(btn('Copy all equations as LaTeX', run(async () => {
        const m = studyMessage();
        if (!m) throw new Error('There is no answer in this chat yet.');
        const eqs = [...dom.contentEl(m.el).querySelectorAll('.katex')].filter((k) => !k.parentElement.closest('.katex')).map((k) => EPG.md.texOf(k));
        if (!eqs.length) throw new Error('No equations in that answer.');
        await EPG.copyText(eqs.join('\n'));
        EPG.toast(`Copied ${eqs.length} equation${eqs.length > 1 ? 's' : ''}.`, 'good');
      }), 'ghost'))
    ));
    return wrap;
  }

  // =====================================================================
  // EXPORT TAB
  // =====================================================================
  async function renderExport() {
    const msgs = dom.messages();
    const cid = dom.chatId();
    if (!msgs.length) return section('Export this chat', hint('Open a chat to export it. To export many chats at once, select them in the Chats tab.'));
    if (state.exportChat !== cid || !state.exportSel) {
      state.exportChat = cid;
      state.exportSel = new Set(msgs.map((m) => m.id));
    }
    const sel = state.exportSel;
    for (const m of msgs) if (!state.knownMsgs || !state.knownMsgs.has(m.id)) sel.add(m.id); // new messages start selected
    state.knownMsgs = new Set(msgs.map((m) => m.id));

    const listEl = h('div', { class: 'mlist' });
    const countEl = h('span', { class: 'muted small' });
    const draw = () => {
      countEl.textContent = `${msgs.filter((m) => sel.has(m.id)).length} of ${msgs.length} messages selected`;
      put(listEl, ...msgs.map((m) => h('label', { class: 'mitem' },
        h('input', { type: 'checkbox', checked: sel.has(m.id), onchange: (e) => { e.target.checked ? sel.add(m.id) : sel.delete(m.id); countEl.textContent = `${msgs.filter((x) => sel.has(x.id)).length} of ${msgs.length} messages selected`; } }),
        h('span', { class: `role ${m.role}` }, m.role === 'user' ? 'You' : 'GPT'),
        h('span', { class: 'mtext' }, snippet(dom.messageText(m), 80) || '(image or file)')
      )));
    };
    const pickSet = (fn) => () => { sel.clear(); msgs.filter(fn).forEach((m) => sel.add(m.id)); draw(); };
    const chat = () => {
      const c = EPG.md.collect(new Set(sel));
      if (!c.msgs.length) throw new Error('Select at least one message.');
      return c;
    };
    const name = (ext) => `${EPG.slug(dom.chatTitle())}.${ext}`;

    const wrap = h('div');
    wrap.appendChild(section('Export this chat',
      row(
        btn('Markdown', run(() => EPG.download(name('md'), EPG.md.chatToMarkdown(chat(), { headings: state.headings }), 'text/markdown;charset=utf-8'))),
        btn('PDF', run(() => EPG.md.printHTML(EPG.md.chatToHTML(chat())))),
        btn('Word', run(() => EPG.download(name('doc'), '\ufeff' + EPG.md.chatToHTML(chat(), { math: 'tex', forWord: true }), 'application/msword')))
      ),
      row(
        btn('Text', run(() => EPG.download(name('txt'), EPG.md.chatToText(chat()))), 'ghost sm'),
        btn('JSON', run(() => EPG.download(name('json'), EPG.md.chatToJSON(chat()), 'application/json')), 'ghost sm'),
        btn('Copy as Markdown', run(async () => { await EPG.copyText(EPG.md.chatToMarkdown(chat(), { headings: state.headings })); EPG.toast('Copied.', 'good'); }), 'ghost sm')
      ),
      row(
        btn('Copy for Word', run(async () => { const c = chat(); await EPG.copyRich({ text: EPG.md.richText(c.msgs), html: EPG.md.richHTML(c.msgs, 'word') }); EPG.toast('Copied with formatting — paste into Word.', 'good'); }), 'ghost sm'),
        btn('Copy for Google Docs', run(async () => { const c = chat(); await EPG.copyRich({ text: EPG.md.richText(c.msgs), html: EPG.md.richHTML(c.msgs, 'docs') }); EPG.toast('Copied with formatting — paste into Google Docs.', 'good'); }), 'ghost sm')
      ),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.headings, onchange: (e) => { state.headings = e.target.checked; } }), ' Label each message "You" / "ChatGPT" in Markdown'),
      hint('PDF opens your browser\'s print window — choose "Save as PDF". Equations stay as real equations in PDF and as LaTeX ($…$) in Markdown and Word. To put one equation into Word properly, hover it and use "Copy for Word".')
    ));
    wrap.appendChild(section('Messages to include',
      row(btn('All', pickSet(() => true), 'ghost sm'), btn('Questions', pickSet((m) => m.role === 'user'), 'ghost sm'),
        btn('Answers', pickSet((m) => m.role === 'assistant'), 'ghost sm'), btn('None', pickSet(() => false), 'ghost sm')),
      countEl,
      listEl
    ));
    draw();
    return wrap;
  }

  // =====================================================================
  // TOOLS TAB
  // =====================================================================
  async function toggleBookmark(m, cid) {
    await store.update('bookmarks', (b) => {
      const entry = b[cid] || { title: dom.chatTitle(), items: [] };
      entry.title = dom.chatTitle();
      const i = entry.items.findIndex((x) => x.id === m.id);
      if (i >= 0) entry.items.splice(i, 1);
      else entry.items.push({ id: m.id, text: snippet(dom.messageText(m), 120) });
      if (entry.items.length) b[cid] = entry;
      else delete b[cid];
      return b;
    });
    render();
  }

  function carryOverText() {
    const msgs = dom.messages();
    const qs = msgs.filter((m) => m.role === 'user').map((m) => snippet(EPG.rules.clean(dom.messageText(m)), 400));
    const answers = msgs.filter((m) => m.role === 'assistant').slice(-2).map((m) => {
      const t = EPG.md.messageMarkdown(m);
      return t.length > 4000 ? t.slice(0, 4000) + '\n…(cut)' : t;
    });
    const recent = qs.slice(-25);
    return [
      `I'm continuing a previous chat titled "${dom.chatTitle()}". Here is the context.`,
      `## What I asked${qs.length > recent.length ? ` (last ${recent.length} of ${qs.length})` : ''}`,
      recent.map((q, i) => `${i + 1}. ${q}`).join('\n'),
      answers.length ? `## The latest answer${answers.length > 1 ? 's' : ''}\n\n${answers.join('\n\n---\n\n')}` : '',
      'Read this, confirm in two or three lines what we were working on, and wait for my next question.'
    ].filter(Boolean).join('\n\n');
  }

  async function startNewChatWith(text) {
    await store.set('pendingCompose', { text, t: Date.now() });
    dom.newChat();
    setTimeout(() => EPG.composer.fillPending(), 900);
  }

  async function renderTools() {
    const cid = dom.chatId();
    const msgs = dom.messages();
    const [bookmarks, notes, usage, highlights] = await Promise.all([store.get('bookmarks'), store.get('notes'), EPG.usage.stats(), store.get('highlights')]);
    const marked = new Set(((cid && bookmarks[cid]) || { items: [] }).items.map((x) => x.id));
    const wrap = h('div');

    wrap.appendChild(await renderRecover());

    // Navigator
    const qs = msgs.filter((m) => m.role === 'user');
    wrap.appendChild(section(`Jump to a question${qs.length ? ` (${qs.length})` : ''}`,
      qs.length
        ? h('ol', { class: 'nav' }, qs.map((m) => h('li', { class: marked.has(m.id) ? 'marked' : '' },
          h('button', { type: 'button', class: 'nav-q', onclick: () => dom.scrollToMessage(m.id) }, snippet(EPG.rules.clean(dom.messageText(m)), 90) || '(attachment)'),
          h('button', { type: 'button', class: 'star', title: marked.has(m.id) ? 'Remove bookmark' : 'Bookmark', 'aria-label': 'Bookmark', onclick: run(() => toggleBookmark(m, cid)) }, marked.has(m.id) ? '★' : '☆')
        )))
        : hint('Your questions in this chat will be listed here, so you can jump around long chats.')
    ));

    // Long chats
    const words = msgs.reduce((n, m) => n + (dom.messageText(m).match(/\S+/g) || []).length, 0);
    const keep = h('input', { class: 'inp num', type: 'number', min: 2, max: 500, value: EPG.settings.collapseKeep || 20, 'aria-label': 'Messages to keep visible' });
    wrap.appendChild(section('Long chats',
      h('div', { class: 'muted small' }, `${msgs.length} messages · about ${words.toLocaleString()} words${words > 20000 ? ' — this chat is long, answers may get worse. Consider continuing in a new chat.' : ''}`),
      toggle('Speed mode', 'speedMode', 'Makes long chats scroll and type faster.', (on) => document.documentElement.classList.toggle('epg-speed', on)),
      row(h('span', { class: 'lbl' }, 'Show last'), keep,
        btn('Hide older', run(async () => { await EPG.saveSetting('collapseKeep', Math.max(2, +keep.value || 20)); const r = EPG.applyCollapse(); EPG.toast(`${r.hidden} older messages hidden.`, 'good'); }), 'sm'),
        btn('Show all', run(async () => { await EPG.saveSetting('collapseKeep', 0); EPG.applyCollapse(); }), 'ghost sm')),
      EPG.settings.collapseKeep ? hint(`Only the last ${EPG.settings.collapseKeep} messages are shown. Jumping to a question shows it again.`) : null
    ));

    // Continue
    wrap.appendChild(section('Continue in a new chat',
      hint('Opens a new chat with this one\'s context in the message box. Nothing is sent until you press Enter.'),
      row(btn('Quick carry-over', run(async () => {
        if (!msgs.length) throw new Error('This chat is empty.');
        await startNewChatWith(carryOverText());
      }))),
      row(btn('1. Ask for a summary', run(() => askChatGPT(EPG.study.TEXT.summaryHandoff)), 'ghost sm'),
        btn('2. Carry summary over', run(async () => {
          const last = msgs.filter((m) => m.role === 'assistant').pop();
          if (!last) throw new Error('There is no answer to carry over yet.');
          await startNewChatWith(`Here is a handoff brief from a previous chat ("${dom.chatTitle()}"). Read it and wait for my next instruction.\n\n${EPG.md.messageMarkdown(last)}`);
        }), 'ghost sm')),
      null
    ));

    // Notes
    if (cid) {
      const ta = h('textarea', { class: 'inp ta', rows: 4, placeholder: 'Private notes for this chat (saved in your browser)' });
      ta.value = notes[cid] || '';
      const save = EPG.debounce(async () => store.update('notes', (n) => { if (ta.value.trim()) n[cid] = ta.value; else delete n[cid]; return n; }), 500);
      ta.addEventListener('input', save);
      wrap.appendChild(section('Notes', ta));
    }

    // Highlights
    const hl = (cid && highlights[cid]) || [];
    wrap.appendChild(section(`Highlights${hl.length ? ` (${hl.length})` : ''}`,
      !EPG.marks.supported ? hint('Your browser does not support highlights (needs Chrome or Edge 105+).')
        : hl.length ? h('div', { class: 'hl-list' }, hl.map((x) => h('div', { class: 'hl' },
          h('span', { class: 'hl-sw', style: { background: SWATCH[x.color] } }),
          h('button', { type: 'button', class: 'hl-t', title: 'Jump to it', onclick: () => dom.scrollToMessage(x.msgId) },
            snippet(x.text, 120), x.note ? h('small', null, '📝 ' + x.note) : null),
          h('button', { type: 'button', class: 'link danger', title: 'Remove highlight', onclick: run(() => EPG.marks.remove(cid, x.id)) }, '✕'))))
          : hint('Select any text in a message to highlight it in a colour, with an optional note.')
    ));

    // Bookmarks
    const bm = Object.entries(bookmarks);
    wrap.appendChild(section('Bookmarks',
      bm.length
        ? h('div', { class: 'bm' }, bm.map(([chatId, e]) => h('div', { class: 'bm-chat' },
          h('div', { class: 'bm-title' }, e.title),
          e.items.map((it) => h('button', {
            type: 'button', class: 'bm-item', onclick: () => {
              if (chatId === dom.chatId()) dom.scrollToMessage(it.id);
              else { sessionStorage.setItem('epg-scroll', JSON.stringify({ chatId, msgId: it.id })); dom.openChat(chatId); }
            }
          }, '★ ' + it.text))
        )))
        : hint('Star a question above to bookmark it. Bookmarks from all chats appear here.')
    ));

    // Usage
    const cap = h('input', { class: 'inp num', type: 'number', min: 0, value: EPG.settings.weeklyCap || '', placeholder: 'off', 'aria-label': 'Weekly message limit' });
    wrap.appendChild(section('Usage',
      h('div', { class: 'stats' },
        h('div', null, h('b', null, usage.h3), h('small', null, 'last 3 h')),
        h('div', null, h('b', null, usage.today), h('small', null, 'today')),
        h('div', null, h('b', null, usage.week), h('small', null, 'last 7 days'))),
      Object.keys(usage.byModel).length
        ? h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', null, 'Model'), h('th', null, '3 h'), h('th', null, '7 days'))),
          h('tbody', null, Object.entries(usage.byModel).sort((a, b) => b[1].week - a[1].week).map(([m, v]) => h('tr', null, h('td', null, m), h('td', null, v.h3), h('td', null, v.week)))))
        : null,
      row(h('span', { class: 'lbl' }, 'Warn at'), cap, h('span', { class: 'muted small' }, 'messages / week'),
        btn('Save', run(async () => { await EPG.saveSetting('weeklyCap', Math.max(0, parseInt(cap.value, 10) || 0)); EPG.toast('Saved.', 'good'); }), 'ghost sm')),
      hint('Counted in this browser only.')
    ));

    // Automatic clean-up
    const ac = { action: 'off', days: 90, ...(EPG.settings.autoClean || {}) };
    const saveAc = async (patch) => { await EPG.saveSetting('autoClean', { ...ac, ...patch }); render(); };
    const verbOf = (a) => (a === 'delete' ? 'deleted' : 'archived');
    wrap.appendChild(section('Automatic clean-up',
      row(h('span', { class: 'lbl' }, 'Old chats'),
        h('select', {
          class: 'inp', 'aria-label': 'Automatic clean-up action', onchange: run(async (e) => {
            const v = e.target.value;
            if (v === 'delete' && !confirm('Automatically DELETE old chats? Deleted chats cannot be recovered. (Archiving is safer.)')) { e.target.value = ac.action; return; }
            await saveAc({ action: v });
          })
        }, [['off', 'Leave them'], ['archive', 'Archive automatically'], ['delete', 'Delete automatically']].map(([v, l]) => h('option', { value: v, selected: ac.action === v }, l)))),
      row(h('span', { class: 'lbl' }, 'Older than'),
        h('select', { class: 'inp', 'aria-label': 'Clean-up age', onchange: run((e) => saveAc({ days: +e.target.value })) },
          [[30, '1 month'], [90, '3 months'], [180, '6 months'], [365, '1 year']].map(([v, l]) => h('option', { value: v, selected: ac.days === v }, l)))),
      row(
        btn('Preview', run(async () => {
          const n = (await EPG.clean.candidates(ac.days)).length;
          EPG.toast(`${n} chat${n === 1 ? '' : 's'} older than ${ac.days} days would be ${verbOf(ac.action === 'off' ? 'archive' : ac.action)}.`, 'good');
        }), 'ghost sm'),
        btn('Run now', run(async () => {
          const action = ac.action === 'off' ? 'archive' : ac.action;
          const n = (await EPG.clean.candidates(ac.days)).length;
          if (!n) return EPG.toast('Nothing to clean up.', 'good');
          if (!confirm(`${action === 'delete' ? 'Delete' : 'Archive'} ${n} chat${n === 1 ? '' : 's'} older than ${ac.days} days?`)) return;
          await EPG.clean.run(action, ac.days);
          render();
        }), 'ghost sm')),
      hint('Runs once a day. Chats in a folder, tagged or bookmarked are never touched.')
    ));

    // Settings
    const fileIn = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: run(restoreBackup) });
    wrap.appendChild(section('Settings',
      toggle('Enter adds a new line', 'enterNewline', 'Ctrl+Enter (⌘+Enter) sends.'),
      toggle('// opens prompts', 'slashPrompts', 'Type // in the message box.'),
      toggle('Copy bar on answers', 'msgBar', 'Hover an answer to copy it for Word or Docs.'),
      toggle('↑ brings back past prompts', 'arrowHistory', 'In an empty message box.'),
      toggle('Show timestamps', 'timestamps', null, () => EPG.marks.stamp()),
      toggle('Highlight bar', 'highlightBar', 'Select text to highlight it.'),
      toggle('Send right-click prompts straight away', 'ctxSendNow', 'Otherwise they wait in the message box.'),
      row(h('span', { class: 'lbl' }, 'Chat width'),
        h('select', { class: 'inp', 'aria-label': 'Chat width', onchange: run((e) => EPG.saveSetting('chatWidth', e.target.value)) },
          [['default', 'Default'], ['wide', 'Wide'], ['full', 'Full width']].map(([v, l]) => h('option', { value: v, selected: (EPG.settings.chatWidth || 'default') === v }, l)))),
      toggle('Show the side button', 'showLauncher', 'Alt+Shift+G always opens the panel.', () => applyLauncher()),
      row(btn('Back up my data', run(async () => {
        const all = await store.getAll();
        delete all.pendingCompose;
        delete all.capIndex;
        for (const k of Object.keys(all)) if (k.startsWith('cap:')) delete all[k]; // saved chat copies: download them under Recover
        EPG.download(`100xchatgpt-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(all, null, 2), 'application/json');
      }), 'ghost sm'), btn('Restore', () => fileIn.click(), 'ghost sm'),
      btn('Reset', run(async () => {
        if (!confirm('Delete all folders, tags, prompts, rules, notes, bookmarks, drafts, saved chat copies and settings kept by this extension? Your ChatGPT chats themselves are not touched.')) return;
        await chrome.storage.local.clear();
        await EPG.loadSettings();
        EPG.toast('Reset.', 'good');
        render();
      }), 'ghost sm danger')),
      fileIn,
      hint('Everything is stored in this browser only. Back up before switching computers.')
    ));
    return wrap;
  }

  // =====================================================================
  // RECOVER (never lose your work)
  // =====================================================================
  function ago(t) {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m} min ago`;
    const hr = Math.round(m / 60);
    if (hr < 24) return `${hr} h ago`;
    return new Date(t).toLocaleDateString();
  }

  async function downloadCapture(id) {
    const cap = await EPG.safety.loadCapture(id);
    if (!cap) throw new Error('No saved copy for that chat.');
    EPG.download(`${EPG.slug(cap.title)} (saved copy).md`, EPG.safety.captureToMarkdown(id, cap), 'text/markdown;charset=utf-8');
  }

  async function renderRecover() {
    const cid = dom.chatId();
    const [drafts, sent, index, here] = await Promise.all([
      store.get('drafts'), store.get('sentPrompts'), store.get('capIndex'), EPG.safety.missingHere()
    ]);
    const sec = section('Recover');
    const textItem = (text, meta, extra) => h('div', { class: 'rec' },
      h('div', { class: 'rec-text' }, snippet(text, 140)),
      h('div', { class: 'rec-meta' }, h('span', { class: 'muted small' }, meta), h('span', { class: 'spacer' }),
        h('button', { type: 'button', class: 'link', onclick: run(async () => { dom.setComposer(text, { mode: dom.composerText().trim() ? 'append' : 'replace' }); EPG.toast('Put back in the message box.', 'good'); }) }, 'Insert'),
        h('button', { type: 'button', class: 'link', onclick: run(async () => { await EPG.copyText(text); EPG.toast('Copied.', 'good'); }) }, 'Copy'),
        extra || null));

    // Messages that were saved but aren't on the page any more.
    if (here.missing.length) {
      sec.appendChild(h('div', { class: 'alert' },
        h('b', null, `${here.missing.length} saved message${here.missing.length > 1 ? 's are' : ' is'} not on the page now`),
        h('div', { class: 'small' }, 'They may have been edited, be still loading further up, or have been lost. Your saved copy has them.'),
        row(btn('Download saved copy', run(() => downloadCapture(cid)), 'sm'),
          btn('Copy missing messages', run(async () => {
            await EPG.copyText(here.missing.map((x) => `${EPG.md.roleName(x.role)}:\n${x.md}`).join('\n\n'));
            EPG.toast('Copied.', 'good');
          }), 'ghost sm'))));
    }

    // Unsent drafts
    // Skip the draft that is still sitting in the message box right now.
    const hereKey = dom.chatId() || 'new';
    const inBox = dom.composerText().trim();
    const dlist = Object.entries(drafts).filter(([k, d]) => !(k === hereKey && d.text.trim() === inBox)).sort((a, b) => b[1].t - a[1].t);
    if (dlist.length) {
      sec.appendChild(h('div', { class: 'sub-h' }, 'Unsent messages'));
      for (const [key, d] of dlist.slice(0, 5)) {
        sec.appendChild(textItem(d.text, `${d.title || 'Chat'} · ${ago(d.t)}`,
          h('button', { type: 'button', class: 'link danger', title: 'Discard', onclick: run(async () => { await store.update('drafts', (x) => { delete x[key]; return x; }); render(); }) }, '✕')));
      }
    }

    // Recently sent
    if (sent.length) {
      sec.appendChild(h('div', { class: 'sub-h' }, 'Recently sent — resend after an error'));
      const n = state.sentMore ? 20 : 3;
      for (const x of sent.slice(0, n)) sec.appendChild(textItem(x.text, `${x.title || 'Chat'} · ${ago(x.t)}`));
      if (sent.length > 3) sec.appendChild(h('button', { type: 'button', class: 'link', onclick: () => { state.sentMore = !state.sentMore; render(); } }, state.sentMore ? 'Show fewer' : `Show more (${Math.min(sent.length, 20)})`));
    }

    // Saved copies of chats
    const caps = Object.entries(index).sort((a, b) => b[1].t - a[1].t);
    sec.appendChild(h('div', { class: 'sub-h' }, 'Saved copies of your chats'));
    if (!EPG.settings.captureOn) sec.appendChild(hint('Saving is off.'));
    const mine = cid && index[cid];
    if (mine) {
      sec.appendChild(h('div', { class: 'rec' },
        h('div', { class: 'rec-meta' }, h('span', null, h('b', null, 'This chat: '), `${mine.n} messages saved · ${ago(mine.t)}`), h('span', { class: 'spacer' }),
          h('button', { type: 'button', class: 'link', onclick: run(() => downloadCapture(cid)) }, 'Download'))));
    }
    const others = caps.filter(([id]) => id !== cid);
    const shown = state.capsMore ? others.slice(0, 50) : others.slice(0, 4);
    for (const [id, c] of shown) {
      sec.appendChild(h('div', { class: 'rec' },
        h('div', { class: 'rec-meta' }, h('span', { class: 'rec-title', title: c.title }, c.title), h('span', { class: 'muted small' }, ` ${c.n} msgs · ${ago(c.t)}`), h('span', { class: 'spacer' }),
          h('button', { type: 'button', class: 'link', onclick: run(() => downloadCapture(id)) }, 'Download'),
          h('button', { type: 'button', class: 'link danger', title: 'Delete saved copy', onclick: run(async () => { await EPG.safety.deleteCapture(id); render(); }) }, '✕'))));
    }
    if (others.length > 4) sec.appendChild(h('button', { type: 'button', class: 'link', onclick: () => { state.capsMore = !state.capsMore; render(); } }, state.capsMore ? 'Show fewer' : `Show all (${others.length})`));
    if (!caps.length && EPG.settings.captureOn) sec.appendChild(hint('Chats you open are saved here automatically, including answers that fail halfway with a network error.'));
    if (caps.length) {
      sec.appendChild(row(
        btn(`Download all (${caps.length})`, run(async () => {
          const parts = [];
          for (const [id] of caps) { const cap = await EPG.safety.loadCapture(id); if (cap) parts.push(EPG.safety.captureToMarkdown(id, cap)); }
          EPG.download(`chatgpt-saved-copies-${new Date().toISOString().slice(0, 10)}.md`, parts.join('\n\n---\n\n'), 'text/markdown;charset=utf-8');
        }), 'ghost sm'),
        btn('Delete all copies', run(async () => {
          if (!confirm('Delete every saved chat copy kept by this extension? Your chats on ChatGPT are not affected.')) return;
          await EPG.safety.clearCaptures();
          render();
        }), 'ghost sm danger')));
    }
    sec.appendChild(toggle('Keep saved copies', 'captureOn', 'Saves each chat you open, in this browser only, as you read it.'));
    return sec;
  }

  async function restoreBackup(e) {
    const f = e.target.files[0];
    if (!f) return;
    const data = JSON.parse(await f.text());
    const allowed = Object.keys(EPG.DEFAULTS).filter((k) => k !== 'pendingCompose');
    const clean = {};
    for (const k of allowed) if (k in data) clean[k] = data[k];
    if (!Object.keys(clean).length) throw new Error('That is not a backup from this extension.');
    if (!confirm('Replace your current folders, prompts, notes and settings with this backup?')) return;
    await chrome.storage.local.set(clean);
    await EPG.loadSettings();
    EPG.toast('Backup restored.', 'good');
    render();
  }

  // =====================================================================
  // HOVER BARS: equation copy, and "Copy for Word / Docs" on every answer.
  // They float in our shadow root; nothing is added to ChatGPT's page.
  // =====================================================================
  function hoverBar({ cls, buttons, find, place, enabled }) {
    let target = null;
    let timer = null;
    let over = false;
    const bar = h('div', { class: `hbar ${cls} hidden` },
      buttons.map(([label, fn]) => h('button', {
        type: 'button',
        onclick: run(async () => { const t = target; if (!t) return; await fn(t); hide(); })
      }, label)));
    const show = (t) => {
      target = t;
      bar.classList.remove('hidden');
      const bw = bar.offsetWidth || 200;
      const { top, left } = place(t, bw);
      // Keep clear of the panel when it is open.
      const right = state.open ? panel.getBoundingClientRect().left : window.innerWidth;
      bar.style.top = `${Math.max(4, top)}px`;
      bar.style.left = `${Math.max(8, Math.min(right - bw - 8, left))}px`;
    };
    const hide = () => { target = null; bar.classList.add('hidden'); };
    const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (!over) hide(); }, 350); };
    bar.addEventListener('mouseenter', () => { over = true; clearTimeout(timer); });
    bar.addEventListener('mouseleave', () => { over = false; later(); });
    document.addEventListener('mouseover', (e) => {
      if (!enabled()) { if (target) hide(); return; }
      const t = e.target;
      if (!(t instanceof Element) || t === host) return;
      const found = find(t);
      if (found) {
        clearTimeout(timer);
        if (found !== target) show(found);
      } else if (target && !over) later();
    }, true);
    window.addEventListener('scroll', () => { if (target && !over) hide(); }, true);
    return bar;
  }

  function topKatex(t) {
    let k = t.closest('.katex');
    while (k && k.parentElement && k.parentElement.closest('.katex')) k = k.parentElement.closest('.katex');
    return k && k.closest('[data-message-author-role]') ? k : null;
  }

  function setupHoverBars() {
    mathbar = hoverBar({
      cls: 'mathbar',
      enabled: () => EPG.settings.mathToolbar,
      find: topKatex,
      place: (k) => {
        const r = k.getBoundingClientRect();
        return { top: r.top > 44 ? r.top - 36 : r.bottom + 6, left: r.left };
      },
      buttons: [
        ['Copy for Word', async (k) => {
          const mml = EPG.md.mathmlOf(k, !!k.closest('.katex-display'));
          if (!mml) throw new Error('Could not read that equation.');
          await EPG.copyRich({ text: mml, html: mml });
          EPG.toast('Copied. Paste into Word (Ctrl+V) — it becomes an editable equation.', 'good');
        }],
        ['Copy LaTeX', async (k) => { await EPG.copyText(EPG.md.texOf(k)); EPG.toast('LaTeX copied.', 'good'); }]
      ]
    });

    const asMsg = (el) => ({ el, role: 'assistant', id: el.getAttribute('data-message-id') || 'x' });
    const copyAnswer = (target) => async (el) => {
      const m = asMsg(el);
      await EPG.copyRich({ text: EPG.md.richText([m]), html: EPG.md.richHTML([m], target) });
      EPG.toast(target === 'word'
        ? 'Copied with formatting. Paste into Word — tables, headings and equations stay intact.'
        : 'Copied with formatting. Paste into Google Docs — equations come as LaTeX.', 'good');
    };
    msgbar = hoverBar({
      cls: 'msgbar',
      enabled: () => EPG.settings.msgBar,
      find: (t) => {
        if (topKatex(t)) return null; // equation bar wins over the answer bar
        const m = t.closest('[data-message-author-role="assistant"]');
        if (!m) return null;
        // Don't offer to copy an answer that is still being written.
        const last = [...document.querySelectorAll('[data-message-author-role="assistant"]')].pop();
        return dom.isGenerating() && m === last ? null : m;
      },
      place: (el, bw) => {
        const r = dom.contentEl(el).getBoundingClientRect();
        return { top: Math.min(Math.max(r.top + 2, 64), r.bottom - 30), left: r.right - bw };
      },
      buttons: [
        ['Copy for Word', copyAnswer('word')],
        ['Copy for Docs', copyAnswer('docs')],
        ['Markdown', async (el) => { await EPG.copyText(EPG.md.messageMarkdown(asMsg(el))); EPG.toast('Markdown copied.', 'good'); }]
      ]
    });
    root.append(mathbar, msgbar);
    setupSelectionBar();
  }

  // Select text in a message → a small bar with highlight colours and a note.
  const SWATCH = { yellow: '#facc15', green: '#10b981', blue: '#3b82f6', pink: '#ec4899' };
  function setupSelectionBar() {
    const bar = h('div', { class: 'hbar selbar hidden', role: 'toolbar', 'aria-label': 'Highlight' });
    let info = null;
    const hide = () => { bar.classList.add('hidden'); info = null; };
    const keep = (e) => e.preventDefault(); // don't lose the text selection
    for (const c of EPG.marks.COLORS) {
      bar.appendChild(h('button', {
        type: 'button', class: 'sw', title: `Highlight ${c}`, 'aria-label': `Highlight ${c}`, style: { background: SWATCH[c] }, onmousedown: keep,
        onclick: run(async () => { const i = info; hide(); if (await EPG.marks.add(c, '', i)) EPG.toast('Highlighted. Find it under This chat → Highlights.', 'good'); })
      }));
    }
    bar.appendChild(h('button', {
      type: 'button', onmousedown: keep, onclick: run(async () => {
        const i = info;
        hide();
        const note = prompt('Note for this highlight:');
        if (note === null) return;
        if (await EPG.marks.add('yellow', note, i)) EPG.toast('Highlight and note saved.', 'good');
      })
    }, '+ Note'));
    root.append(bar);
    document.addEventListener('mouseup', (e) => {
      if (e.target === host || !EPG.settings.highlightBar || !EPG.marks.supported) return;
      setTimeout(() => {
        info = EPG.marks.selectionInfo();
        if (!info || !dom.chatId()) return hide();
        bar.classList.remove('hidden');
        const r = info.rect;
        const right = state.open ? panel.getBoundingClientRect().left : window.innerWidth;
        bar.style.top = `${Math.max(4, r.top - 40)}px`;
        bar.style.left = `${Math.max(8, Math.min(right - bar.offsetWidth - 8, r.left + r.width / 2 - bar.offsetWidth / 2))}px`;
      }, 10);
    }, true);
    document.addEventListener('mousedown', (e) => { if (e.target !== host) hide(); }, true);
    window.addEventListener('scroll', hide, true);
  }

  // =====================================================================
  // TOASTS
  // =====================================================================
  function showToast({ msg, kind, action }) {
    if (!toastsEl) return;
    const t = h('div', { class: `toast ${kind || ''}`, role: 'status' }, h('span', null, msg),
      action ? h('button', {
        type: 'button', class: 'toast-act',
        onclick: run(async () => { t.remove(); await action.fn(); })
      }, action.label) : null);
    toastsEl.appendChild(t);
    const life = action ? 12000 : 4200;
    setTimeout(() => t.classList.add('out'), life);
    setTimeout(() => t.remove(), life + 400);
  }

  // =====================================================================
  // STYLES
  // =====================================================================
  const CSS = `
  :host{all:initial;--bg:#ffffff;--bg2:#f9f9f9;--text:#0d0d0d;--muted:#5d5d5d;--border:#e5e5e5;--primary:#0d0d0d;--primary-ink:#fff;--primary-soft:#f0f0f0;
    --accent:#10a37f;--accent-ink:#0e7c5e;--accent-soft:#e6f5ef;
    --good:#0e7c5e;--good-soft:#e6f5ef;--warn:#a96500;--warn-soft:#fdf3e1;--bad:#d03a2f;--bad-soft:#fdecea;--shadow:0 10px 40px rgba(0,0,0,.14);
    font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--text)}
  :host(.dark){--bg:#212121;--bg2:#2f2f2f;--text:#ececec;--muted:#b4b4b4;--border:#3a3a3a;--primary:#ececec;--primary-ink:#0d0d0d;--primary-soft:#383838;
    --accent:#10a37f;--accent-ink:#3fd3a0;--accent-soft:#1d3a31;
    --good:#3fd3a0;--good-soft:#1d3a31;--warn:#f0b452;--warn-soft:#3a2f1b;--bad:#ff8a7a;--bad-soft:#3d2320;--shadow:0 10px 40px rgba(0,0,0,.5)}
  *{box-sizing:border-box}
  .hidden{display:none!important}
  button{font:inherit;color:inherit;cursor:pointer}
  .ico{display:inline-flex}
  .launcher{position:fixed;right:0;top:42%;z-index:2147483000;border:1px solid var(--border);border-right:0;background:var(--bg);border-radius:10px 0 0 10px;
    padding:8px 7px 8px 9px;box-shadow:var(--shadow);display:flex;transition:padding .15s}
  .launcher:hover{padding-right:12px}
  .launcher.has-rules::after{content:"";position:absolute;top:5px;left:5px;width:8px;height:8px;border-radius:50%;background:var(--good);border:2px solid var(--bg)}
  .pill{border:1px solid transparent;background:var(--good-soft);color:var(--good);font-size:11px;font-weight:700;border-radius:20px;padding:3px 9px;white-space:nowrap}
  .preview{background:var(--bg2);border:1px solid var(--border);border-radius:8px;padding:8px;white-space:pre-wrap;font:12px/1.45 ui-monospace,Consolas,monospace;margin:6px 0}
  .panel{position:fixed;top:0;right:0;height:100vh;width:min(400px,100vw);z-index:2147483001;background:var(--bg);color:var(--text);border-left:1px solid var(--border);
    box-shadow:var(--shadow);display:flex;flex-direction:column;transform:translateX(105%);transition:transform .2s ease;visibility:hidden}
  .panel.open{transform:none;visibility:visible}
  .top{display:flex;align-items:center;gap:10px;padding:12px 12px 10px 16px;border-bottom:1px solid var(--border)}
  .brand{flex:1;min-width:0}.name{font-weight:700;font-size:14px}.sub{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .icon-btn{border:0;background:transparent;width:30px;height:30px;border-radius:8px;font-size:15px;color:var(--muted)}
  .icon-btn:hover{background:var(--bg2);color:var(--text)}
  .tabs{display:flex;gap:2px;padding:6px 10px 0;border-bottom:1px solid var(--border)}
  .tabs button{flex:1;border:0;background:none;padding:7px 2px 8px;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:3px;font-weight:600;color:var(--muted);border-bottom:2px solid transparent;margin-bottom:-1px}
  .tabs button[aria-selected="true"]{color:var(--text);border-bottom-color:var(--accent)}
  .tabs button:hover{color:var(--text)}
  .body{flex:1;overflow-y:auto;padding:4px 0 24px;overscroll-behavior:contain}
  .sec{padding:12px 16px;border-bottom:1px solid var(--border)}
  .sec h3.dup{display:none}
  .sec.compact{padding-top:4px;padding-bottom:8px}
  .fold{border-bottom:1px solid var(--border)}
  .fold>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:12px 16px;user-select:none}
  .fold>summary::-webkit-details-marker{display:none}
  .fold>summary:hover{background:var(--bg2)}
  .fold>summary:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
  .fold-t{font-weight:600;font-size:13px}
  .fold-s{margin-left:auto;color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%}
  .fold-c{width:8px;height:8px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .15s;flex:none;margin-left:4px}
  .fold-s+.fold-c{margin-left:4px}
  .fold-t+.fold-c{margin-left:auto}
  .fold[open]>summary .fold-c{transform:rotate(45deg)}
  .fold-b>.sec{border-bottom:0;padding-top:4px}
  .fold-b>.sec+.sec{border-top:1px dashed var(--border);padding-top:10px}
  .qa-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:14px 16px;border-bottom:1px solid var(--border)}
  .qa{display:flex;align-items:center;gap:8px;border:1px solid var(--border);background:var(--bg);border-radius:12px;padding:10px;text-align:left;font-weight:600;font-size:12.5px;line-height:1.25;color:var(--text);min-height:44px}
  .qa:hover{background:var(--bg2);border-color:var(--accent)}
  .qa:disabled{opacity:.45;cursor:default}
  .qa .ico{color:var(--accent-ink);flex:none}
  .empty{display:flex;flex-direction:column;gap:6px;padding:24px 16px;color:var(--muted)}
  .empty b{color:var(--text);font-size:14px}
  .top-alert{margin:12px 16px 0}
  .sec h3{margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700}
  .row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}
  .row > .inp{flex:1;min-width:0}
  .lbl{min-width:58px;color:var(--muted);font-size:12px}
  .lbl-block{display:block;margin:8px 0;font-size:12px;color:var(--muted);text-transform:capitalize}
  .lbl-block .inp{display:block;width:100%;margin-top:4px;text-transform:none}
  .inp{font:inherit;color:var(--text);background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:7px 9px;outline:none;min-height:32px}
  .inp:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(16,163,127,.18)}
  .inp.num{width:70px;flex:none}
  .inp.ta{width:100%;resize:vertical;line-height:1.45}
  .inp.big{width:100%;font-size:15px;padding:10px 12px}
  select.inp{padding-right:4px}
  .btn{border:1px solid var(--primary);background:var(--primary);color:var(--primary-ink);border-radius:999px;padding:7px 12px;font-weight:600;min-height:32px}
  .btn:hover{filter:brightness(1.07)}
  .btn:disabled{opacity:.55;cursor:default}
  .btn.ghost{background:transparent;color:var(--text);border-color:var(--border)}
  .btn.ghost:hover{background:var(--primary-soft)}
  .btn.sm{padding:4px 9px;min-height:28px;font-size:12px}
  .btn.danger{color:var(--bad);border-color:var(--border);background:transparent}
  .btn.danger:hover{background:var(--bad-soft)}
  .link{border:0;background:none;color:var(--accent-ink);padding:0 4px;font-size:12px}
  .link.danger{color:var(--bad)}
  .link.muted-link{color:var(--muted)}
  .hint{margin:6px 0 0;color:var(--muted);font-size:12px}
  .muted{color:var(--muted)}.small{font-size:12px}
  .spacer{flex:1}
  .check{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted);margin:8px 0 0}
  .cur-title{font-weight:600;margin-bottom:4px;word-break:break-word}
  .tog{display:flex;gap:10px;align-items:flex-start;margin:8px 0;cursor:pointer}
  .tog input{position:absolute;opacity:0;width:1px;height:1px}
  .tog-ui{flex:none;width:34px;height:20px;border-radius:20px;background:var(--border);position:relative;transition:background .15s;margin-top:1px}
  .tog-ui::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s;box-shadow:0 1px 2px rgba(0,0,0,.25)}
  .tog input:checked + .tog-ui{background:var(--accent)}
  .tog input:checked + .tog-ui::after{transform:translateX(14px)}
  .tog input:focus-visible + .tog-ui{box-shadow:0 0 0 3px rgba(16,163,127,.25)}
  .tog-txt{display:flex;flex-direction:column}.tog-txt small{color:var(--muted);font-size:12px}
  .flist{border:1px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:6px}
  .frow{display:flex;align-items:center;border-bottom:1px solid var(--border)}
  .frow:last-child{border-bottom:0}
  .frow.on{background:var(--primary-soft)}
  .fname{flex:1;display:flex;gap:6px;align-items:center;border:0;background:none;padding:7px 8px 7px 0;text-align:left;min-width:0}
  .fico{color:var(--muted);width:12px;text-align:center}
  .fdot{width:10px;height:10px;border-radius:3px;flex:none}
  .fpin{font-size:10px}
  .frow.drop{background:var(--accent-soft);outline:2px dashed var(--accent);outline-offset:-2px}
  .citem[draggable="true"]{cursor:grab}
  .hit{display:block;width:100%;text-align:left;border:0;background:none;padding:7px 4px;border-bottom:1px solid var(--border)}
  .hit:hover{background:var(--bg2)}
  .hit-t{display:block;font-weight:600;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hit-s{display:block;color:var(--muted);font-size:12px;margin-top:2px}
  .hit mark{background:#fde68a;color:inherit;border-radius:2px;padding:0 1px}
  .count{margin-left:auto;color:var(--muted);font-size:12px;padding-right:4px}
  .factions{display:none;padding-right:4px}
  .frow:hover .factions,.frow:focus-within .factions{display:flex}
  .factions button{border:0;background:none;width:24px;height:24px;border-radius:6px;color:var(--muted);font-size:12px}
  .factions button:hover{background:var(--bg2);color:var(--text)}
  .clist{margin-top:6px}
  .chead{display:flex;justify-content:space-between;align-items:center;padding:4px 2px 6px;font-size:12px;color:var(--muted)}
  .chead label{display:flex;gap:6px;align-items:center}
  .citem{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-radius:8px}
  .citem:hover{background:var(--bg2)}
  .citem.cur .ctitle{color:var(--accent-ink)}
  .citem input{margin-top:3px}
  .cmain{flex:1;min-width:0}
  .ctitle{border:0;background:none;padding:0;text-align:left;width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
  .ctitle:hover{text-decoration:underline}
  .chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:3px}
  .chip{font-size:11px;padding:1px 7px;border-radius:20px;background:var(--bg2);color:var(--muted);border:1px solid var(--border)}
  .chip.f{background:var(--accent-soft);color:var(--accent-ink);border-color:transparent}
  .bulk{position:sticky;bottom:0;background:var(--bg);border-top:1px solid var(--border);padding:10px 16px;display:none;box-shadow:0 -6px 20px rgba(0,0,0,.06)}
  .bulk.on{display:block}
  .bulk-n{font-weight:600;margin-bottom:6px;display:flex;align-items:center;gap:4px}
  .bulk-actions{display:flex;gap:6px;flex-wrap:wrap}
  .bulk-actions select{max-width:130px}
  .cats{display:flex;gap:4px;flex-wrap:wrap;margin:8px 0}
  .cat{border:1px solid var(--border);background:var(--bg);border-radius:20px;padding:3px 10px;font-size:12px;color:var(--muted)}
  .cat.on{background:var(--primary);border-color:var(--primary);color:var(--primary-ink)}
  .plist{display:flex;flex-direction:column;gap:8px;margin-top:8px}
  .pcard{border:1px solid var(--border);border-radius:10px;padding:10px}
  .ptop{display:flex;justify-content:space-between;gap:8px;align-items:center}
  .pbody{color:var(--muted);font-size:12px;margin:4px 0 8px;white-space:pre-wrap}
  .pactions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .qstatus{font-size:12px;color:var(--muted);margin:4px 0}
  .qstatus.on{color:var(--accent-ink);font-weight:600}
  .qlist{margin:6px 0 0;padding-left:20px;font-size:12px}
  .qlist li{padding:2px 0}
  .qlist li > *{vertical-align:middle}
  .qtext{display:inline-block;max-width:calc(100% - 24px)}
  .tbl{width:100%;border-collapse:collapse;margin:8px 0;font-size:12px}
  .tbl td,.tbl th{border:1px solid var(--border);padding:4px 6px;text-align:left;vertical-align:top}
  .tbl th{background:var(--bg2);font-weight:600}
  .okline{color:var(--good);font-weight:600;margin-top:8px}
  .ref{display:flex;gap:8px;padding:8px 0;border-top:1px solid var(--border)}
  .ref:first-child{border-top:0}
  .ref-main{flex:1;min-width:0}.ref-text{word-break:break-word}
  .ref a{color:var(--accent-ink)}
  .badge{flex:none;font-size:11px;font-weight:700;border-radius:6px;padding:2px 6px;height:fit-content;white-space:nowrap}
  .badge.found{background:var(--good-soft);color:var(--good)}
  .badge.partial,.badge.pending{background:var(--warn-soft);color:var(--warn)}
  .badge.missing,.badge.mismatch,.badge.error{background:var(--bad-soft);color:var(--bad)}
  .mlist{max-height:46vh;overflow-y:auto;border:1px solid var(--border);border-radius:10px;margin-top:6px}
  .mitem{display:flex;gap:8px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--border);cursor:pointer}
  .mitem:last-child{border-bottom:0}
  .role{flex:none;font-size:10px;font-weight:700;border-radius:5px;padding:1px 5px;background:var(--bg2);color:var(--muted)}
  .role.assistant{background:var(--accent-soft);color:var(--accent-ink)}
  .mtext{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .nav{margin:0;padding:0 0 0 22px;color:var(--muted)}
  .nav li{padding:2px 0}
  .nav li > *{vertical-align:middle}
  .nav-q{border:0;background:none;padding:2px 0;text-align:left;color:var(--text);max-width:calc(100% - 28px)}
  .nav-q:hover{color:var(--accent-ink);text-decoration:underline}
  .star{border:0;background:none;color:var(--muted);font-size:14px;padding:0 4px}
  .nav li.marked .star,.star:hover{color:#e0a100}
  .sub-h{font-weight:700;font-size:12px;margin:12px 0 4px}
  .rec{border:1px solid var(--border);border-radius:8px;padding:6px 8px;margin:4px 0}
  .rec-text{white-space:pre-wrap;word-break:break-word;font-size:12px}
  .rec-meta{display:flex;align-items:center;gap:4px;font-size:12px;min-width:0}
  .rec-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;font-weight:600}
  .alert{background:var(--warn-soft);color:var(--text);border:1px solid var(--warn);border-radius:10px;padding:8px 10px;margin-bottom:6px}
  .alert b{color:var(--warn)}
  .bm-chat{margin-bottom:8px}.bm-title{font-weight:600;font-size:12px;margin-bottom:2px}
  .bm-item{display:block;border:0;background:none;padding:2px 0;text-align:left;color:var(--muted);width:100%}
  .bm-item:hover{color:var(--accent-ink)}
  .stats{display:flex;gap:8px}
  .stats > div{flex:1;background:var(--bg2);border-radius:10px;padding:8px;text-align:center}
  .stats b{display:block;font-size:18px}.stats small{color:var(--muted);font-size:11px}
  .modal{position:fixed;inset:0;z-index:2147483002;background:rgba(10,14,30,.35);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
  .mbox{background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow);width:min(520px,100%);padding:16px;max-height:76vh;overflow:auto}
  .mbox h3{margin:0 0 4px;font-size:15px}
  .pal{padding:10px}
  .pal-list{max-height:50vh;overflow-y:auto;margin:8px 0}
  .pal-item{padding:8px 10px;border-radius:8px;cursor:pointer;display:flex;flex-direction:column}
  .pal-item span{color:var(--muted);font-size:12px}
  .pal-item.on,.pal-item:hover{background:var(--primary-soft)}
  .hbar{position:fixed;z-index:2147483003;display:flex;gap:2px;background:var(--bg);border:1px solid var(--border);border-radius:8px;box-shadow:var(--shadow);padding:3px}
  .hbar button{border:0;background:none;padding:4px 8px;border-radius:6px;font-size:12px;font-weight:600;color:var(--accent-ink);white-space:nowrap}
  .hbar button:hover{background:var(--accent-soft)}
  .msgbar{opacity:.92}
  .selbar{gap:5px;padding:5px 6px;align-items:center}
  .selbar .sw{width:20px;height:20px;border-radius:50%;padding:0;border:2px solid var(--bg);box-shadow:0 0 0 1px var(--border)}
  .selbar .sw:hover{transform:scale(1.12)}
  .hl-list{display:flex;flex-direction:column;gap:6px}
  .hl{display:flex;gap:8px;align-items:flex-start}
  .hl-sw{width:10px;height:10px;border-radius:3px;flex:none;margin-top:4px}
  .hl-t{flex:1;min-width:0;border:0;background:none;padding:0;text-align:left;color:var(--text);font-size:12px}
  .hl-t:hover{color:var(--accent-ink)}
  .hl-t small{display:block;color:var(--muted);margin-top:2px}
  .toasts{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483004;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(440px,calc(100vw - 32px))}
  .toast{background:#1c2233;color:#fff;padding:9px 14px;border-radius:10px;box-shadow:var(--shadow);font-size:13px;transition:opacity .3s,transform .3s;text-align:center;pointer-events:auto;display:flex;gap:12px;align-items:center}
  .toast-act{border:1px solid rgba(255,255,255,.5);background:transparent;color:#fff;border-radius:7px;padding:3px 10px;font-weight:700;font-size:12px;flex:none}
  .toast-act:hover{background:rgba(255,255,255,.15)}
  .toast.good{background:#1f6e43}.toast.warn{background:#8a5300}.toast.bad{background:#a83226}
  .toast.out{opacity:0;transform:translateY(6px)}
  @media (prefers-reduced-motion:reduce){.panel,.toast,.tog-ui,.tog-ui::after{transition:none}}
  `;
})();
