// Message-box behaviour: Enter-for-new-line, "only from my notes" mode,
// counting sends, the // prompt trigger and filling text carried from another chat.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { dom } = EPG;
  EPG.composerBypass = false;

  const inComposer = (t) => {
    const c = dom.composer();
    return !!(c && t && (c === t || c.contains(t)));
  };

  // What the message should become before sending (notes-only prefix, pinned
  // rules suffix), or null when nothing needs adding.
  function transform(text) {
    let out = text;
    let changed = false;
    if (EPG.settings.notesOnly && !text.includes(EPG.study.NOTES_MARK)) {
      out = EPG.study.TEXT.notesOnly + '\n\n' + out;
      changed = true;
    }
    const r = EPG.rules.currentText;
    if (r && !text.includes(EPG.rules.MARK) && EPG.rules.shouldApply()) {
      out += EPG.rules.format(r);
      changed = true;
    }
    return changed ? out : null;
  }

  // Never lose the message: if adding text fails, send what the user wrote.
  async function injectAndSend(full) {
    EPG.injecting = true; // don't save our own edit as an "unsent draft"
    try {
      try {
        dom.setComposer(full);
        await EPG.sleep(80);
      } catch (e) {
        console.error('[EPG] inject', e);
      }
      await dom.send();
    } finally {
      setTimeout(() => { EPG.injecting = false; }, 1000);
    }
  }

  function beforeSend(text) {
    hist.i = -1;
    hist.shown = null;
    EPG.usage.record();
    EPG.safety.markSent(text);
  }

  function insertNewline(target) {
    EPG.composerBypass = true;
    let handled = false;
    try {
      const ev = new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, shiftKey: true, bubbles: true, cancelable: true
      });
      target.dispatchEvent(ev);
      handled = ev.defaultPrevented;
    } finally {
      EPG.composerBypass = false;
    }
    if (handled) return;
    const c = dom.composer();
    if (c && c.tagName === 'TEXTAREA') c.setRangeText('\n', c.selectionStart, c.selectionEnd, 'end');
    else document.execCommand('insertLineBreak');
  }

  document.addEventListener('keydown', (e) => {
    if (EPG.composerBypass || e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (!inComposer(e.target)) return;
    const s = EPG.settings;
    const mod = e.ctrlKey || e.metaKey;

    if (s.enterNewline && !mod && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      insertNewline(e.target);
      return;
    }

    const isSend = s.enterNewline ? mod : !e.shiftKey && !mod && !e.altKey;
    if (!isSend) return;
    const text = dom.composerText();
    if (!text.trim() || dom.isGenerating()) return;

    beforeSend(text);
    const full = transform(text);
    if (full) {
      e.preventDefault();
      e.stopImmediatePropagation();
      injectAndSend(full).catch((err) => EPG.toast(err.message, 'bad'));
    } else if (s.enterNewline) {
      e.preventDefault();
      e.stopImmediatePropagation();
      dom.send().catch((err) => EPG.toast(err.message, 'bad'));
    }
  }, true);

  document.addEventListener('click', (e) => {
    if (EPG.composerBypass) {
      EPG.usage.record();
      return;
    }
    const btn = e.target.closest && e.target.closest(EPG.SEL.send);
    if (!btn) return;
    const text = dom.composerText();
    if (!text.trim()) return;
    beforeSend(text);
    const full = transform(text);
    if (full) {
      e.preventDefault();
      e.stopImmediatePropagation();
      injectAndSend(full).catch((err) => EPG.toast(err.message, 'bad'));
    }
  }, true);

  // ↑/↓ in an empty message box cycles through the prompts you sent before.
  const hist = { i: -1, shown: null };
  const norm = (t) => (t || '').replace(/\s+/g, ' ').trim();
  document.addEventListener('keydown', (e) => {
    if (!EPG.settings.arrowHistory || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || !inComposer(e.target)) return;
    const text = dom.composerText();
    const browsing = hist.i >= 0 && norm(text) === norm(hist.shown);
    if (!browsing && (text.trim() || e.key === 'ArrowDown')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    EPG.store.get('sentPrompts').then((list) => {
      if (!list.length) return;
      let i = hist.i + (e.key === 'ArrowUp' ? 1 : -1);
      if (i >= list.length) i = list.length - 1;
      EPG.injecting = true;
      if (i < 0) { hist.i = -1; hist.shown = null; dom.setComposer(''); }
      else { hist.i = i; hist.shown = list[i].text; dom.setComposer(list[i].text); }
      setTimeout(() => { EPG.injecting = false; }, 50);
    });
  }, true);

  // Save drafts as you type.
  document.addEventListener('input', (e) => {
    if (inComposer(e.target)) EPG.safety.onInput();
  }, true);

  // Typing // at the start of a line opens the prompt library.
  document.addEventListener('input', (e) => {
    if (!EPG.settings.slashPrompts || !inComposer(e.target)) return;
    const text = dom.composerText();
    if (/(^|\s)\/\/$/.test(text)) {
      const c = dom.composer();
      if (c.tagName === 'TEXTAREA') {
        c.setRangeText('', c.selectionStart - 2, c.selectionStart, 'end');
        c.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        document.execCommand('delete');
        document.execCommand('delete');
      }
      EPG.emit('palette');
    }
  }, true);

  // Text carried over from another chat ("Continue in a new chat").
  async function fillPending() {
    const p = await EPG.store.get('pendingCompose');
    if (!p || Date.now() - p.t > 3 * 60 * 1000) return;
    if (dom.chatId()) return; // only on a fresh chat
    const c = await EPG.waitFor(() => dom.composer(), 10000);
    if (!c) return;
    await EPG.store.set('pendingCompose', null);
    await EPG.sleep(300);
    dom.setComposer(p.text);
    if (p.send) {
      await EPG.sleep(300);
      await dom.send();
      return;
    }
    EPG.toast(p.from === 'menu' ? 'Your selection is in the message box. Press Enter to send.' : 'Your previous chat is in the message box. Review it, then press Enter.', 'good');
  }

  EPG.composer = { fillPending, transform };
})();
