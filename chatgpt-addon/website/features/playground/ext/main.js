// Starts everything and reacts to page navigation and new messages.
(() => {
  'use strict';
  const EPG = window.EPG;
  if (EPG.started) return;
  EPG.started = true;
  const { dom } = EPG;

  EPG.applyCollapse = () => {
    const keep = EPG.settings.collapseKeep || 0;
    const turns = [...new Set(dom.messages().map((m) => dom.turnEl(m.el)))];
    let hidden = 0;
    turns.forEach((t, i) => {
      if (keep > 0 && i < turns.length - keep) { t.setAttribute('data-epg-hidden', '1'); hidden++; }
      else t.removeAttribute('data-epg-hidden');
    });
    return { hidden, total: turns.length };
  };

  async function scrollPending() {
    let p;
    try { p = JSON.parse(sessionStorage.getItem('epg-scroll') || 'null'); } catch { p = null; }
    if (!p || p.chatId !== dom.chatId()) return;
    sessionStorage.removeItem('epg-scroll');
    const ok = await EPG.waitFor(() => dom.messages().some((m) => m.id === p.msgId), 10000);
    if (ok) setTimeout(() => dom.scrollToMessage(p.msgId), 300);
  }

  function onRoute() {
    EPG.panelState.selected.clear();
    EPG.panelState.cards = null;
    EPG.panelState.refs = null;
    EPG.panelState.studyMsg = 'last';
    if (!dom.chatId()) EPG.composer.fillPending();
    scrollPending();
    EPG.rules.refresh();
    setTimeout(() => EPG.safety.offerDraft(), 1500);
    setTimeout(() => { EPG.applyCollapse(); EPG.panel.refreshIfIdle(); EPG.marks.apply(); EPG.marks.stamp(); }, 800);
  }

  function applyWidth() {
    const w = EPG.settings.chatWidth || 'default';
    const html = document.documentElement;
    html.classList.toggle('epg-w-wide', w === 'wide');
    html.classList.toggle('epg-w-full', w === 'full');
  }

  async function init() {
    await EPG.loadSettings();
    EPG.panel.mount();
    document.documentElement.classList.toggle('epg-speed', !!EPG.settings.speedMode);
    applyWidth();

    EPG.store.onChange((ch) => {
      if (ch.settings) {
        EPG.settings = { ...EPG.DEFAULTS.settings, ...(ch.settings.newValue || {}) };
        document.documentElement.classList.toggle('epg-speed', !!EPG.settings.speedMode);
        applyWidth();
        EPG.panel.applyLauncher();
        EPG.marks.stamp();
      }
      if (ch.highlights) { EPG.marks.apply(); EPG.panel.refreshIfIdle(['chat']); }
      if (ch.folders || ch.chatMeta) EPG.panel.refreshIfIdle(['chats', 'chat']);
      if (ch.rules || ch.folders || ch.chatMeta) EPG.rules.refresh();
      if (ch.prompts) EPG.panel.refreshIfIdle(['prompts']);
    });

    // ChatGPT is a single-page app: watch the address for chat changes.
    let lastPath = location.pathname;
    setInterval(() => {
      if (location.pathname !== lastPath) {
        lastPath = location.pathname;
        onRoute();
      }
    }, 500);

    // New messages: keep "show last N" applied and the navigator fresh.
    const onMutate = EPG.debounce(() => {
      if (EPG.settings.collapseKeep) EPG.applyCollapse();
      EPG.marks.apply();
      EPG.marks.stamp();
      if (!dom.isGenerating()) EPG.panel.refreshIfIdle(['chat']);
    }, 900);
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.target.closest && m.target.closest('#epg-host')) continue;
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && (n.matches?.(EPG.SEL.msg) || n.querySelector?.(EPG.SEL.msg))) { onMutate(); return; }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });

    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === 'toggle-panel') EPG.panel.toggleOpen();
      if (msg && msg.type === 'prompt-palette') EPG.panel.openPalette();
    });

    EPG.safety.start();
    EPG.clean.maybeRun();
    onRoute();
  }

  init().catch((e) => console.error('[EPG] failed to start', e));
})();
