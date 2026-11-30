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

  function needsNotesPrefix(text) {
    return EPG.settings.notesOnly && text.trim() && !text.includes(EPG.study.NOTES_MARK);
  }

  async function prefixAndSend() {
    dom.setComposer(EPG.study.TEXT.notesOnly, { mode: 'prepend' });
    await EPG.sleep(80);
    await dom.send();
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

    EPG.usage.record();
    if (needsNotesPrefix(text)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      prefixAndSend().catch((err) => EPG.toast(err.message, 'bad'));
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
    EPG.usage.record();
    if (needsNotesPrefix(text)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      prefixAndSend().catch((err) => EPG.toast(err.message, 'bad'));
    }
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
    EPG.toast('Your previous chat is in the message box. Review it, then press Enter.', 'good');
  }

  EPG.composer = { fillPending };
})();
