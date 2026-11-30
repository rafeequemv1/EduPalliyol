// Pinned rules: instructions that ChatGPT tends to forget in long chats
// ("British English", "no emojis", "cite sources"). They are added to your
// messages automatically. Rules come from three levels, all combined:
// global, the chat's folder (and its parent folders), and the chat itself.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { dom, store } = EPG;
  const MARK = '[My standing rules — follow all of them in this reply]';

  const rules = {
    MARK,
    currentText: '',   // combined rules for the open chat (kept in sync, read on send)

    // Combined rules for the open chat, from global + folders + chat.
    async compute() {
      const [r, meta, folders] = await Promise.all([store.get('rules'), store.get('chatMeta'), store.get('folders')]);
      const cid = dom.chatId();
      const parts = [];
      if (r.global && r.global.on !== false && (r.global.text || '').trim()) parts.push(r.global.text.trim());
      const fid = cid && meta[cid] && meta[cid].folderId;
      const chain = [];
      let f = folders.find((x) => x.id === fid);
      const guard = new Set();
      while (f && !guard.has(f.id)) {
        guard.add(f.id);
        chain.unshift(f.id);
        f = folders.find((x) => x.id === f.parentId);
      }
      for (const id of chain) if ((r.folders[id] || '').trim()) parts.push(r.folders[id].trim());
      if (cid && (r.chats[cid] || '').trim()) parts.push(r.chats[cid].trim());
      return parts.join('\n');
    },

    async refresh() {
      rules.currentText = await rules.compute();
      EPG.emit('rules-changed', rules.currentText);
      return rules.currentText;
    },

    // Should the rules go on the message about to be sent?
    shouldApply() {
      const every = EPG.settings.rulesEvery;
      const sent = dom.messages().filter((m) => m.role === 'user').length;
      if (!every) return sent === 0;
      return sent % every === 0;
    },

    format(text) {
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
        .map((l) => (/^[-*•]\s/.test(l) ? l.replace(/^[*•]/, '-') : `- ${l}`));
      return `\n\n${MARK}\n${lines.join('\n')}`;
    },

    // A user message without the text this extension added (notes-only prefix, rules).
    clean(text) {
      let t = text;
      const i = t.indexOf(MARK);
      if (i >= 0) t = t.slice(0, i);
      const notes = EPG.study.TEXT.notesOnly;
      if (t.startsWith(notes)) t = t.slice(notes.length);
      return t.trim();
    },

    checkPrompt(text) {
      return `Check your previous answer against these rules:\n${text}\n\nList any rule you broke (or say "All rules followed"). If you broke any, rewrite the answer so it follows all of them.`;
    }
  };

  EPG.rules = rules;
})();
