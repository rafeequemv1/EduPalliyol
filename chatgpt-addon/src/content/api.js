// Talks to ChatGPT's own web API with the user's signed-in session, the same
// calls the ChatGPT website makes. Used for listing all chats, bulk archive /
// delete and bulk export. Every feature that uses it has a fallback or a clear
// error, because OpenAI can change these endpoints at any time.
(() => {
  'use strict';
  const EPG = window.EPG;
  let token = null;
  let tokenAt = 0;

  async function getToken() {
    if (token && Date.now() - tokenAt < 5 * 60 * 1000) return token;
    const r = await fetch('/api/auth/session', { credentials: 'include' });
    if (!r.ok) throw new Error(`Could not read your ChatGPT session (${r.status}).`);
    const j = await r.json();
    if (!j || !j.accessToken) throw new Error('You need to be signed in to ChatGPT.');
    token = j.accessToken;
    tokenAt = Date.now();
    return token;
  }

  async function call(path, opts = {}) {
    const t = await getToken();
    const r = await fetch('/backend-api' + path, {
      ...opts,
      credentials: 'include',
      headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opts.headers || {}) }
    });
    if (r.status === 401) token = null;
    if (!r.ok) throw new Error(`ChatGPT refused the request (${r.status}).`);
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }

  const api = {
    async listPage(offset = 0, limit = 100, archived = false) {
      const q = `?offset=${offset}&limit=${limit}&order=updated${archived ? '&is_archived=true' : ''}`;
      const j = await call('/conversations' + q);
      return { items: (j && j.items) || [], total: (j && j.total) || 0 };
    },

    async listAll(max = 2000, onProgress) {
      const out = [];
      let offset = 0;
      while (out.length < max) {
        const { items, total } = await api.listPage(offset, 100);
        out.push(...items.map((c) => ({ id: c.id, title: c.title || 'Untitled chat', updated: c.update_time })));
        onProgress && onProgress(out.length, total);
        if (items.length < 100 || out.length >= total) break;
        offset += items.length;
        await EPG.sleep(250);
      }
      return out;
    },

    get(id) {
      return call(`/conversation/${id}`);
    },

    archive(id) {
      return call(`/conversation/${id}`, { method: 'PATCH', body: JSON.stringify({ is_archived: true }) });
    },

    remove(id) {
      return call(`/conversation/${id}`, { method: 'PATCH', body: JSON.stringify({ is_visible: false }) });
    },

    rename(id, title) {
      return call(`/conversation/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) });
    },

    // Follow the conversation tree from the current message back to the start.
    toMessages(conv) {
      const map = (conv && conv.mapping) || {};
      let node = conv && conv.current_node;
      const out = [];
      const guard = new Set();
      while (node && map[node] && !guard.has(node)) {
        guard.add(node);
        const m = map[node].message;
        const role = m && m.author && m.author.role;
        if (m && (role === 'user' || role === 'assistant') && !(m.metadata && m.metadata.is_visually_hidden_from_conversation)) {
          const c = m.content || {};
          const parts = (c.parts || []).filter((p) => typeof p === 'string');
          const text = (parts.join('\n') || c.text || '').trim();
          if (text && (c.content_type === 'text' || c.content_type === 'multimodal_text' || !c.content_type)) {
            out.push({ role, md: text });
          }
        }
        node = map[node].parent;
      }
      return out.reverse();
    }
  };

  EPG.api = api;
})();
