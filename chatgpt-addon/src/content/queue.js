// Prompt queue and chains: line up prompts and send each one when ChatGPT has
// finished answering the last. A chain is a saved prompt whose steps are
// separated by lines containing only ---; running it queues every step.
(() => {
  'use strict';
  const EPG = window.EPG;
  const { dom } = EPG;
  const answers = () => dom.messages().filter((m) => m.role === 'assistant').length;

  const q = {
    items: [],      // [{id, text}]
    running: false,
    status: '',
    sent: 0,

    add(texts) {
      for (const t of [].concat(texts)) if (t && t.trim()) q.items.push({ id: EPG.uid(), text: t.trim() });
      emit();
    },
    remove(id) { q.items = q.items.filter((i) => i.id !== id); emit(); },
    clear() { q.items = []; q.running = false; q.status = ''; emit(); },
    pause() { q.running = false; q.status = 'Paused.'; emit(); },

    // Split text into separate prompts: by --- lines if present, else by blank lines, else one per line.
    split(text) {
      if (/^\s*---\s*$/m.test(text)) return text.split(/^\s*---\s*$/m).map((x) => x.trim()).filter(Boolean);
      if (/\n\s*\n/.test(text.trim())) return text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
      return text.split('\n').map((x) => x.trim()).filter(Boolean);
    },

    async start() {
      if (q.running || !q.items.length) return;
      q.running = true;
      q.sent = 0;
      emit();
      while (q.running && q.items.length) {
        q.status = 'Waiting for ChatGPT to finish…';
        emit();
        await EPG.waitFor(() => !dom.isGenerating(), 10 * 60 * 1000, 400);
        if (!q.running) break;
        const item = q.items[0];
        const before = answers();
        q.status = `Sending ${q.sent + 1}: ${item.text.slice(0, 50)}${item.text.length > 50 ? '…' : ''}`;
        emit();
        try {
          // Same as typing it yourself: pinned rules and notes-only mode apply.
          const full = EPG.composer.transform(item.text) || item.text;
          EPG.usage.record();
          EPG.safety.markSent(item.text);
          EPG.injecting = true;
          dom.setComposer(full);
          await EPG.sleep(150);
          await dom.send();
        } catch (e) {
          q.running = false;
          q.status = `Stopped: ${e.message}`;
          emit();
          break;
        } finally {
          setTimeout(() => { EPG.injecting = false; }, 800);
        }
        q.items.shift();
        q.sent++;
        emit();
        // Wait for the answer to start, then to finish.
        await EPG.waitFor(() => dom.isGenerating() || answers() > before, 30000, 200);
        await EPG.waitFor(() => !dom.isGenerating(), 10 * 60 * 1000, 400);
        await EPG.sleep(1200);
      }
      if (q.running) {
        q.running = false;
        q.status = `Done — sent ${q.sent} prompt${q.sent === 1 ? '' : 's'}.`;
        EPG.toast('Prompt queue finished.', 'good');
        emit();
      }
    }
  };

  function emit() { EPG.emit('queue', q); }
  EPG.queue = q;
})();
