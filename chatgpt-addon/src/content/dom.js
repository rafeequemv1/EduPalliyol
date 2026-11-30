// Everything that reads ChatGPT's page lives here, so when ChatGPT changes its
// markup there is one file to fix. We never insert nodes into ChatGPT's own
// React tree (that can crash the page); we only read it and set attributes.
(() => {
  'use strict';
  const EPG = window.EPG;

  const SEL = {
    msg: '[data-message-author-role]',
    turn: 'article[data-testid^="conversation-turn"], [data-testid^="conversation-turn-"]',
    send: 'button[data-testid="send-button"], #composer-submit-button, button[aria-label="Send prompt"], button[aria-label="Send message"]',
    stop: 'button[data-testid="stop-button"]',
    model: 'button[data-testid="model-switcher-dropdown-button"]',
    newChat: 'a[data-testid="create-new-chat-button"], [data-testid="create-new-chat-button"], nav a[href="/"]'
  };
  EPG.SEL = SEL;

  const visible = (el) => !!el && el.getClientRects().length > 0;

  const dom = {
    chatId() {
      const m = location.pathname.match(/\/c\/([\w-]+)/);
      return m ? m[1] : null;
    },

    chatTitle() {
      const id = dom.chatId();
      if (id) {
        const link = document.querySelector(`a[href$="/c/${id}"]`);
        const t = link && link.textContent.trim();
        if (t) return t;
      }
      const t = document.title.replace(/\s*[-|]\s*ChatGPT\s*$/i, '').trim();
      return t && t !== 'ChatGPT' ? t : 'Untitled chat';
    },

    messages() {
      return [...document.querySelectorAll(SEL.msg)]
        .filter((el) => !el.parentElement?.closest(SEL.msg)) // ignore nested
        .map((el, i) => ({
          el,
          i,
          role: el.getAttribute('data-message-author-role'),
          id: el.getAttribute('data-message-id') || `m${i}`
        }))
        .filter((m) => m.role === 'user' || m.role === 'assistant');
    },

    contentEl(msgEl) {
      return msgEl.querySelector('.markdown') || msgEl.querySelector('.whitespace-pre-wrap') || msgEl;
    },

    messageText(m) {
      return (dom.contentEl(m.el).innerText || dom.contentEl(m.el).textContent || '').trim();
    },

    turnEl(msgEl) {
      return msgEl.closest(SEL.turn) || msgEl;
    },

    composer() {
      const cands = [
        ...document.querySelectorAll('#prompt-textarea[contenteditable="true"], .ProseMirror[contenteditable="true"]'),
        ...document.querySelectorAll('textarea#prompt-textarea, form textarea, main textarea')
      ];
      return cands.find(visible) || cands[0] || null;
    },

    composerText() {
      const el = dom.composer();
      if (!el) return '';
      return el.tagName === 'TEXTAREA' ? el.value : (el.innerText || '').replace(/\n$/, '');
    },

    // mode: 'replace' | 'append' | 'prepend'
    setComposer(text, { mode = 'replace' } = {}) {
      const el = dom.composer();
      if (!el) throw new Error('Could not find the ChatGPT message box.');
      el.focus();
      const cur = dom.composerText();
      let full = text;
      if (mode === 'append' && cur.trim()) full = cur.replace(/\s+$/, '') + '\n\n' + text;
      if (mode === 'prepend' && cur.trim()) full = text + '\n\n' + cur;

      if (el.tagName === 'TEXTAREA') {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        setter.call(el, full);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      // Select everything in the editor, then paste over it. ChatGPT's editor
      // (ProseMirror) turns pasted plain text into proper paragraphs.
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!full) {
        document.execCommand('delete');
        return;
      }
      const dt = new DataTransfer();
      dt.setData('text/plain', full);
      const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      if (!ev.defaultPrevented) document.execCommand('insertText', false, full);
    },

    sendButton() {
      return [...document.querySelectorAll(SEL.send)].find((b) => visible(b) && !b.disabled) || null;
    },

    async send() {
      const btn = await EPG.waitFor(() => dom.sendButton(), 4000, 100);
      if (!btn) throw new Error('The send button is not ready yet.');
      EPG.composerBypass = true;
      try { btn.click(); } finally { EPG.composerBypass = false; }
    },

    isGenerating() {
      return !!document.querySelector(SEL.stop);
    },

    model() {
      const b = document.querySelector(SEL.model);
      const t = b && (b.getAttribute('aria-label') || b.textContent || '').replace(/^Model selector,?\s*/i, '').trim();
      return t ? t.slice(0, 40) : 'ChatGPT';
    },

    // Chats listed in ChatGPT's own sidebar (used when the API is unavailable).
    sidebarChats() {
      const seen = new Map();
      for (const a of document.querySelectorAll('a[href*="/c/"]')) {
        const m = a.getAttribute('href').match(/\/c\/([\w-]+)/);
        if (!m || seen.has(m[1])) continue;
        const title = a.textContent.trim();
        seen.set(m[1], { id: m[1], title: title || 'Untitled chat' });
      }
      return [...seen.values()];
    },

    openChat(id) {
      const link = document.querySelector(`a[href$="/c/${id}"]`);
      if (link) link.click();
      else location.assign(`/c/${id}`);
    },

    newChat() {
      const btn = document.querySelector(SEL.newChat);
      if (btn) btn.click();
      else location.assign('/');
    },

    scrollToMessage(id) {
      const m = dom.messages().find((x) => x.id === id);
      if (!m) return false;
      const turn = dom.turnEl(m.el);
      turn.removeAttribute('data-epg-hidden');
      turn.scrollIntoView({ behavior: 'smooth', block: 'start' });
      turn.classList.add('epg-flash');
      setTimeout(() => turn.classList.remove('epg-flash'), 1800);
      return true;
    }
  };

  EPG.dom = dom;
})();
