/* Guided tours over the real extension running in the demo page.
   Watch: a cursor performs each step on the real UI.
   Try it yourself: a pulsing ring and a hint show where to click; the step
   advances when you do it ("Show me" performs it for you).
   Talks to the features page with postMessage. */
(function () {
  'use strict';
  var D = window.EPG_DEMO;
  var EPG = window.EPG;
  var P = EPG.panelState;
  var TOP = window.parent === window;
  var layer = document.getElementById('tour-layer');
  var TKEY = D.key + ':tour';

  // ---------- small helpers ----------
  var sr = function () { var h = document.getElementById('epg-host'); return h && h.shadowRoot; };
  var S = function (sel) { var r = sr(); return r ? r.querySelector(sel) : null; };
  var SA = function (sel) { var r = sr(); return r ? Array.prototype.slice.call(r.querySelectorAll(sel)) : []; };
  var Q = function (sel) { return document.querySelector(sel); };
  var QA = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var btn = function (text, scope) { return SA((scope || '') + ' button').filter(function (b) { return b.textContent.trim() === text && b.offsetParent; })[0] || null; };
  var sec = function (title) { return SA('.sec').filter(function (s) { var h = s.querySelector('h3'); return h && h.textContent.indexOf(title) === 0; })[0] || null; };
  var tog = function (label) { var t = SA('.tog').filter(function (l) { return l.textContent.indexOf(label) >= 0; })[0]; return t ? t.querySelector('.tog-ui') : null; };
  var composerText = function () { return EPG.dom.composerText(); };
  var count = function (role) { return QA('[data-message-author-role="' + role + '"]').length; };
  var lastOf = function (role) { var a = QA('[data-message-author-role="' + role + '"]'); return a[a.length - 1] || null; };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // Faster waits inside the extension when a demo step asks for it (bulk actions).
  var realSleep = EPG.sleep;
  EPG.sleep = function (ms) { return realSleep(D.fast ? Math.min(ms, 30) : ms); };

  // ---------- result cards: what you'd get, shown beside the demo ----------
  var cards = 0;
  D.cards = [];
  function card(kind, title, bodyHTML, extra) {
    cards++;
    D.cards.push(kind);
    var old = layer.querySelector('.tr-card');
    if (old) old.remove();
    var c = document.createElement('div');
    c.className = 'tr-card';
    c.innerHTML = '<div class="tr-card-h"><span>' + title + '</span><button type="button" aria-label="Close">✕</button></div><div class="tr-card-b">' + bodyHTML + '</div>' + (extra || '');
    c.querySelector('button').onclick = function () { c.remove(); };
    layer.appendChild(c);
    return c;
  }
  var realCopyRich = EPG.copyRich;
  EPG.copyRich = function (o) {
    var word = o.html.indexOf('<math') >= 0 || o.html.indexOf('<table') < 0;
    card('copy', word ? 'Pasted into Word' : 'Pasted into Google Docs', '<div class="tr-doc">' + o.html + '</div>');
    D.inRich = true; // a plain-text fallback inside copyRich shouldn't replace this card
    return realCopyRich(o).catch(function () { return false; }).then(function (r) { D.inRich = false; return r; });
  };
  var realCopyText = EPG.copyText;
  EPG.copyText = function (t) {
    if (D.inRich) return realCopyText(t).catch(function () { return false; });
    card('copy', 'Copied to your clipboard', '<pre class="tr-pre"></pre>').querySelector('pre').textContent = t.slice(0, 900);
    return realCopyText(t).catch(function () { return false; });
  };
  EPG.download = function (name, content) {
    var text = typeof content === 'string' ? content : '(file)';
    var c = card('download', 'Downloaded · ' + name, '<pre class="tr-pre"></pre>',
      '<div class="tr-card-f"><button type="button" class="tr-save">Save this file</button></div>');
    c.querySelector('pre').textContent = text.slice(0, 1400) + (text.length > 1400 ? '\n…' : '');
    c.querySelector('.tr-save').onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      a.download = name;
      a.click();
    };
  };
  EPG.md.printHTML = function (html) {
    var c = card('download', 'Print preview · Save as PDF', '<iframe class="tr-frame" title="PDF preview"></iframe>');
    c.querySelector('iframe').srcdoc = html;
  };

  // ---------- the overlay: ring, hint bubble, cursor ----------
  layer.innerHTML = '<div class="tr-ring"></div><div class="tr-bubble"><p class="tr-say"></p><div class="tr-actions"></div></div>' +
    '<div class="tr-cursor"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 2.5v17.2l4.6-4.4 3 6.7 3-1.3-3-6.6h6.4z" fill="#0d0d0d" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg></div>';
  var ring = layer.querySelector('.tr-ring');
  var bubble = layer.querySelector('.tr-bubble');
  var cursor = layer.querySelector('.tr-cursor');
  var target = null;

  (function follow() {
    var el = null;
    try { el = target && target(); } catch (e) { el = null; }
    if (el && el.getClientRects().length) {
      var r = el.getBoundingClientRect();
      ring.style.cssText = 'opacity:1;left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px';
      var bw = bubble.offsetWidth || 280;
      var bh = bubble.offsetHeight || 80;
      var below = r.bottom + bh + 18 < window.innerHeight;
      var top = below ? r.bottom + 14 : Math.max(8, r.top - bh - 14);
      var left = Math.max(10, Math.min(window.innerWidth - bw - 10, r.left + r.width / 2 - bw / 2));
      bubble.style.left = left + 'px';
      bubble.style.top = top + 'px';
      bubble.classList.toggle('above', !below);
      bubble.style.opacity = bubble.dataset.text ? '1' : '0';
    } else {
      ring.style.opacity = '0';
      if (bubble.dataset.free !== '1') bubble.style.opacity = '0';
    }
    requestAnimationFrame(follow);
  })();

  // ---------- tour state ----------
  var state;
  try { state = JSON.parse(sessionStorage.getItem(TKEY) || 'null'); } catch (e) { state = null; }
  if (!state) state = { mode: D.mode === 'try' ? 'try' : 'watch', step: 0 };
  var save = function () { try { sessionStorage.setItem(TKEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };
  D.visible = TOP;
  var token = 0;

  function post(msg) {
    msg.source = 'epg-demo';
    if (!TOP) window.parent.postMessage(msg, '*');
    if (TOP) drawBar(msg);
  }

  // Waits that only run while the demo is on screen.
  function wait(ms, t) {
    return new Promise(function (resolve, reject) {
      var left = ms;
      (function tick() {
        if (t !== token) return reject('cancel');
        if (D.visible || state.mode === 'try') left -= 50;
        if (left <= 0) return resolve();
        setTimeout(tick, 50);
      })();
    });
  }
  function until(fn, ms, t) {
    return new Promise(function (resolve, reject) {
      var start = Date.now();
      (function tick() {
        if (t !== token) return reject('cancel');
        var ok = false;
        try { ok = fn(); } catch (e) { ok = false; }
        if (ok) return resolve(true);
        if (ms && Date.now() - start > ms) return resolve(false);
        setTimeout(tick, 120);
      })();
    });
  }

  // Watch-mode actions on real elements.
  function H(t) {
    var h = {
      move: async function (el) {
        if (!el) return;
        var r = el.getBoundingClientRect();
        cursor.style.opacity = '1';
        cursor.style.transform = 'translate(' + (r.left + Math.min(r.width / 2, 40)) + 'px,' + (r.top + r.height / 2) + 'px)';
        await wait(750, t);
      },
      click: async function (get) {
        var el = await h.find(get);
        await h.move(el);
        cursor.classList.remove('click'); void cursor.offsetWidth; cursor.classList.add('click');
        await wait(160, t);
        el.click();
        await wait(250, t);
      },
      find: async function (get) {
        var el = null;
        await until(function () { el = typeof get === 'function' ? get() : get; return el && el.getClientRects().length; }, 8000, t);
        return el;
      },
      type: async function (get, text, speed) {
        var el = await h.find(get);
        await h.move(el);
        el.focus();
        var editable = el.isContentEditable;
        if (editable) {
          var range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
        for (var i = 0; i < text.length; i++) {
          if (editable) document.execCommand(text[i] === '\n' ? 'insertLineBreak' : 'insertText', false, text[i]);
          else { el.value += text[i]; el.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }
          await wait(speed || 45, t);
        }
        if (!editable) el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      },
      key: async function (get, key, opts) {
        var el = await h.find(get);
        el.focus();
        var ev = new KeyboardEvent('keydown', Object.assign({ key: key, code: key, keyCode: key === 'Enter' ? 13 : 0, bubbles: true, cancelable: true, composed: true }, opts || {}));
        el.dispatchEvent(ev);
        if (key === 'Enter' && !ev.defaultPrevented && el.isContentEditable) document.execCommand('insertLineBreak');
        await wait(300, t);
      },
      hover: async function (get) {
        var el = await h.find(get);
        await h.move(el);
        el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, composed: true }));
        await wait(300, t);
      },
      select: async function (get, value) {
        var el = await h.find(get);
        await h.move(el);
        el.value = value;
        el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        await wait(300, t);
      },
      wait: function (ms) { return wait(ms, t); }
    };
    return h;
  }

  function openPanel(tab, folds) {
    if (tab) P.tab = tab;
    (folds || []).forEach(function (f) { P.folds[f] = true; });
    if (!EPG.panel.isOpen) EPG.panel.toggleOpen(true);
    else EPG.panel.render();
  }

  // ---------- the tours ----------
  var composer = function () { return Q('#prompt-textarea'); };
  var TOURS = {
    recover: {
      intro: 'Never lose your work',
      steps: [
        { say: 'Start typing a long question in the message box.', target: composer,
          done: function () { return composerText().length > 25; },
          act: function (h) { return h.type(composer, 'Give me 10 practice problems on Newton\'s second law, with answers', 32); } },
        { say: 'Now reload the page. Without the extension, what you typed would be gone.', target: function () { return Q('#reload'); }, reloads: true,
          act: async function (h) { await h.wait(900); await h.click(function () { return Q('#reload'); }); } },
        { say: 'The companion saved it. Click Restore.', target: function () { return S('.toast-act'); },
          done: function () { return composerText().length > 25; },
          act: function (h) { return h.click(function () { return S('.toast-act'); }); } },
        { say: 'Send it. (In this demo the answer will fail halfway, like a real network error.)', target: function () { return Q('#send'); },
          setup: function () { D.failNext = true; },
          done: function () { return !!Q('.err-banner'); }, wait: 15000,
          act: function (h) { return h.click(function () { return Q('#send'); }); } },
        { say: 'The answer is gone from the page. Open the companion.', target: function () { return S('.launcher'); },
          done: function () { return EPG.panel.isOpen; },
          act: function (h) { return h.click(function () { return S('.launcher'); }); } },
        { say: 'It noticed straight away. Your saved copy kept the half-written answer — download it.', target: function () { return btn('Download saved copy'); },
          done: function (s) { return cards > s.cards; },
          act: function (h) { return h.click(function () { return btn('Download saved copy'); }); } }
      ]
    },

    rules: {
      intro: 'Pinned rules',
      start: function () { openPanel('rules'); },
      steps: [
        { say: 'Write your rules, one per line.', target: function () { var s = sec('Everywhere'); return s && s.querySelector('textarea'); },
          done: function () { var s = sec('Everywhere'); return s && s.querySelector('textarea').value.split('\n').filter(function (l) { return l.trim(); }).length >= 2; },
          act: function (h) { return h.type(function () { return sec('Everywhere').querySelector('textarea'); }, 'Use British English\nNo emojis\nKeep it under 100 words', 34); } },
        { say: 'The green “Rules on” badge shows they\'re active for this chat.', target: function () { return S('.pill:not(.hidden)'); }, info: true },
        { say: 'Ask something and press Enter.', target: composer,
          done: function (s) { return count('user') > s.users; },
          act: async function (h) { await h.type(composer, 'Why are leaves green?', 45); await h.key(composer, 'Enter'); } },
        { say: 'Your rules went along with the message — and the answer follows them.', target: function () { return lastOf('user'); }, info: true }
      ]
    },

    copy: {
      intro: 'Copy for Word & Docs',
      steps: [
        { say: 'Hover over the answer.', target: function () { return Q('[data-message-author-role="assistant"] h3'); },
          done: function () { return !!S('.msgbar:not(.hidden)'); },
          act: function (h) { return h.hover(function () { return Q('[data-message-author-role="assistant"] h3'); }); } },
        { say: 'Click “Copy for Word”.', target: function () { return SA('.msgbar button')[0]; },
          done: function (s) { return cards > s.cards; },
          act: function (h) { return h.click(function () { return SA('.msgbar button')[0]; }); } },
        { say: 'This is what lands in Word: a real table, bold text and an editable equation.', target: function () { return layer.querySelector('.tr-card'); }, info: true },
        { say: 'Hover the equation to copy just that one.', target: function () { return Q('.katex-html'); },
          done: function () { return !!S('.mathbar:not(.hidden)'); },
          act: function (h) { return h.hover(function () { return Q('.katex-html'); }); } },
        { say: 'Click “Copy LaTeX” — or “Copy for Word” for an editable equation.', target: function () { return SA('.mathbar button')[1]; },
          done: function (s) { return cards > s.cards; },
          act: function (h) { return h.click(function () { return SA('.mathbar button')[1]; }); } }
      ]
    },

    chats: {
      intro: 'Folders & bulk actions',
      start: function () { openPanel('chats'); },
      steps: [
        { say: 'Load your whole history — not just the sidebar.', target: function () { return btn('Load all chats') || btn('Reload chats'); },
          done: function () { return P.apiChats && P.apiChats.length > 100; },
          act: function (h) { return h.click(function () { return btn('Load all chats'); }); } },
        { say: 'Filter to chats older than 6 months.', target: function () { return S('select[aria-label="Filter by date"]'); },
          done: function () { return P.date === 'old180'; },
          act: function (h) { return h.select(function () { return S('select[aria-label="Filter by date"]'); }, 'old180'); } },
        { say: 'Select all of them at once.', target: function () { return SA('.chead .link').filter(function (b) { return /^Select all/.test(b.textContent); })[0]; },
          done: function () { return P.selected.size > 5; },
          act: function (h) { return h.click(function () { return SA('.chead .link').filter(function (b) { return /^Select all/.test(b.textContent); })[0]; }); } },
        { say: 'Archive them in one click.', target: function () { return SA('.bulk button').filter(function (b) { return b.textContent === 'Archive'; })[0]; },
          setup: function () { D.fast = true; },
          done: function () { return SA('.toast').some(function (x) { return /Archived/.test(x.textContent); }); }, wait: 15000,
          act: function (h) { return h.click(function () { return SA('.bulk button').filter(function (b) { return b.textContent === 'Archive'; })[0]; }); } }
      ]
    },

    study: {
      intro: 'Study tools',
      start: function () { openPanel('study'); },
      steps: [
        { say: 'Click “Check sources in answer”.', target: function () { return btn('Check sources in answer'); },
          done: function () { return P.refs && P.refs.length && P.refs.every(function (r) { return r.status !== 'pending'; }); }, wait: 12000,
          act: function (h) { return h.click(function () { return btn('Check sources in answer'); }); } },
        { say: 'Two real papers are found. The made-up one is flagged.', target: function () { return SA('.ref').filter(function (r) { return /Not found/.test(r.textContent); })[0]; }, info: true },
        { say: 'Now ask ChatGPT for flashcards.', target: function () { return btn('Ask ChatGPT for cards'); },
          done: function (s) { return count('assistant') > s.answers && !EPG.dom.isGenerating(); }, wait: 15000,
          act: function (h) { return h.click(function () { return btn('Ask ChatGPT for cards'); }); } },
        { say: 'Pull the cards out of that answer.', target: function () { return btn('Get cards from answer'); },
          done: function () { return P.cards && P.cards.length > 0; },
          act: function (h) { return h.click(function () { return btn('Get cards from answer'); }); } },
        { say: 'Download them for Anki (Quizlet and CSV work too).', target: function () { return btn('Anki'); },
          done: function (s) { return cards > s.cards; },
          act: function (h) { return h.click(function () { return btn('Anki'); }); } }
      ]
    },

    prompts: {
      intro: 'Prompt library',
      steps: [
        { say: 'Type // in the message box.', target: composer,
          done: function () { return !!S('.modal:not(.hidden) .pal'); },
          act: function (h) { return h.type(composer, '//', 160); } },
        { say: 'Search for “malayalam” and press Enter.', target: function () { return S('.modal:not(.hidden) .pal input'); },
          done: function () { var t = S('.modal:not(.hidden) .mbox h3'); return t && /Malayalam/.test(t.textContent); },
          act: async function (h) { await h.type(function () { return S('.modal .pal input'); }, 'malayalam', 70); await h.key(function () { return S('.modal .pal input'); }, 'Enter'); } },
        { say: 'Type a topic, then click Insert.', target: function () { return S('.modal:not(.hidden) .mbox input'); },
          done: function () { return /Malayalam/.test(composerText()); },
          act: async function (h) {
            await h.type(function () { return S('.modal .mbox input'); }, 'photosynthesis', 55);
            await h.click(function () { return SA('.modal button').filter(function (b) { return b.textContent === 'Insert'; })[0]; });
          } },
        { say: 'Press Enter to send it.', target: composer,
          done: function (s) { return count('assistant') > s.answers; }, wait: 12000,
          act: function (h) { return h.key(composer, 'Enter'); } }
      ]
    },

    queue: {
      intro: 'Prompt queue & chains',
      start: function () { openPanel('prompts', ['queue']); },
      steps: [
        { say: 'Type a few prompts, one per line.', target: function () { var s = sec('Prompt queue'); return s && s.querySelector('textarea'); },
          done: function () { var s = sec('Prompt queue'); return s && s.querySelector('textarea').value.split('\n').filter(function (l) { return l.trim(); }).length >= 2; },
          act: function (h) { return h.type(function () { return sec('Prompt queue').querySelector('textarea'); }, 'Why are leaves green?\nGive me 3 sources I can cite\nMake 3 flashcards on this', 30); } },
        { say: 'Add them to the queue.', target: function () { return btn('Add to queue'); },
          done: function () { return EPG.queue.items.length >= 2; },
          act: function (h) { return h.click(function () { return btn('Add to queue'); }); } },
        { say: 'Press Start — each prompt sends when the last answer is finished.', target: function () { return SA('button').filter(function (b) { return /^Start/.test(b.textContent.trim()) && b.offsetParent; })[0]; },
          done: function () { return !EPG.queue.running && EPG.queue.sent >= 2 && !EPG.dom.isGenerating(); }, wait: 60000,
          act: function (h) { return h.click(function () { return SA('button').filter(function (b) { return /^Start/.test(b.textContent.trim()); })[0]; }); } },
        { say: 'Chains work the same way: one saved prompt, several steps, one click.', target: function () { return SA('.pcard').filter(function (c) { return /Essay builder/.test(c.textContent); })[0]; }, info: true }
      ]
    },

    highlights: {
      intro: 'Highlights & search',
      steps: [
        { say: 'Select some text in the answer.', target: function () { return Q('[data-message-author-role="assistant"] .markdown p'); },
          done: function () { return !!S('.selbar:not(.hidden)'); },
          act: async function (h) {
            var p = Q('[data-message-author-role="assistant"] .markdown p');
            await h.move(p);
            var r = document.createRange();
            r.setStart(p.firstChild, 0);
            r.setEnd(p.querySelector('strong').firstChild, p.querySelector('strong').textContent.length);
            var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
            p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
            await h.wait(300);
          } },
        { say: 'Pick a colour.', target: function () { return SA('.selbar .sw')[0]; },
          done: function () { var x = CSS.highlights && (CSS.highlights.get('epg-yellow') || CSS.highlights.get('epg-green') || CSS.highlights.get('epg-blue') || CSS.highlights.get('epg-pink')); return ['yellow', 'green', 'blue', 'pink'].some(function (c) { var g = CSS.highlights.get('epg-' + c); return g && g.size > 0; }); },
          act: function (h) { return h.click(function () { return SA('.selbar .sw')[0]; }); } },
        { say: 'Now search inside your chats: open the companion.', target: function () { return S('.launcher'); },
          done: function () { return EPG.panel.isOpen; },
          act: function (h) { return h.click(function () { return S('.launcher'); }); } },
        { say: 'Tick “Search inside messages”.', target: function () { var l = SA('.check').filter(function (c) { return /Search inside messages/.test(c.textContent); })[0]; return l; },
          setup: function () { P.tab = 'chats'; EPG.panel.render(); },
          done: function () { return !!P.deep; },
          act: function (h) { return h.click(function () { return SA('.check').filter(function (c) { return /Search inside messages/.test(c.textContent); })[0].querySelector('input'); }); } },
        { say: 'Type a word from any answer — try “chlorophyll”.', target: function () { return S('input[type="search"]'); },
          done: function () { return SA('.hit').length > 0; }, wait: 10000,
          act: function (h) { return h.type(function () { return S('input[type="search"]'); }, 'chlorophyll', 70); } },
        { say: 'Click a result to jump straight to that message.', target: function () { return SA('.hit')[0]; },
          done: function () { return !!Q('.epg-flash'); },
          act: function (h) { return h.click(function () { return SA('.hit')[0]; }); } }
      ]
    },

    export: {
      intro: 'Export',
      start: function () { openPanel('export'); },
      steps: [
        { say: 'Keep only ChatGPT\'s answers.', target: function () { return btn('Answers'); },
          done: function () { return P.exportSel && P.exportSel.size === count('assistant'); },
          act: function (h) { return h.click(function () { return btn('Answers'); }); } },
        { say: 'Download them as Markdown — PDF and Word work the same way.', target: function () { return btn('Markdown'); },
          done: function (s) { return cards > s.cards; },
          act: function (h) { return h.click(function () { return btn('Markdown'); }); } },
        { say: 'Or copy the selection straight into Word.', target: function () { return btn('Copy for Word', '.body'); },
          done: function (s) { return cards > s.cards; },
          act: function (h) { return h.click(function () { return btn('Copy for Word', '.body'); }); } }
      ]
    },

    longchats: {
      intro: 'Long chats',
      start: function () { openPanel('chat', ['questions', 'long']); },
      steps: [
        { say: 'Jump straight to any question in a long chat.', target: function () { return SA('.nav-q')[2]; },
          done: function () { return !!Q('.epg-flash'); },
          act: function (h) { return h.click(function () { return SA('.nav-q')[2]; }); } },
        { say: 'Turn on Speed mode to keep very long chats smooth.', target: function () { return tog('Speed mode'); },
          done: function () { return EPG.settings.speedMode; },
          act: function (h) { return h.click(function () { return tog('Speed mode'); }); } },
        { say: 'Start fresh without losing context: click “Quick carry-over”.', target: function () { return btn('Quick carry-over'); },
          done: function () { return !EPG.dom.chatId() && /continuing a previous chat/.test(composerText()); }, wait: 10000,
          act: function (h) { return h.click(function () { return btn('Quick carry-over'); }); } },
        { say: 'Your context is in the message box. Press Enter to carry on.', target: composer,
          done: function (s) { return count('assistant') > s.answers; }, wait: 12000,
          act: function (h) { return h.key(composer, 'Enter'); } }
      ]
    },

    tools: {
      intro: 'Everyday tools',
      start: function () { openPanel('chat', ['questions']); },
      steps: [
        { say: 'Star a question to bookmark it.', target: function () { return SA('.star')[0]; },
          done: function () { return /★/.test((SA('.star')[0] || {}).textContent || ''); },
          act: function (h) { return h.click(function () { return SA('.star')[0]; }); } },
        { say: 'Open Settings.', target: function () { return S('.tabs button[data-tab="settings"]'); },
          done: function () { return P.tab === 'settings'; },
          act: function (h) { return h.click(function () { return S('.tabs button[data-tab="settings"]'); }); } },
        { say: 'Turn on “Enter adds a new line”.', target: function () { return tog('Enter adds a new line'); },
          done: function () { return EPG.settings.enterNewline; },
          act: function (h) { return h.click(function () { return tog('Enter adds a new line'); }); } },
        { say: 'Type, and press Enter — it adds a line instead of sending.', target: composer,
          done: function () { return /\n/.test(composerText()) && composerText().replace(/\s/g, '').length > 4; },
          act: async function (h) { await h.type(composer, 'First point', 45); await h.key(composer, 'Enter'); await h.type(composer, 'Second point', 45); } },
        { say: 'Press Ctrl+Enter (⌘+Enter on Mac) to send.', target: composer,
          done: function (s) { return count('user') > s.users; },
          act: function (h) { return h.key(composer, 'Enter', { ctrlKey: true }); } }
      ]
    }
  };

  var tour = TOURS[D.scene];

  // ---------- run ----------
  async function run() {
    if (!tour) return;
    var t = ++token;
    var steps = tour.steps;
    var mode = state.mode;
    // The demo has no real data, and some hosts block dialogs, so confirm and prompt answer for the visitor.
    window.confirm = function () { return true; };
    window.prompt = function (m, d) { return d || 'Science'; };
    try {
      await wait(700, t);
      if (state.step === 0 && tour.start) { tour.start(); await wait(500, t); }
      if (state.step > 0 && tour.start && !steps[state.step - 1].reloads) tour.start();
      for (var i = state.step; i < steps.length; i++) {
        var s = steps[i];
        state.step = i;
        save();
        if (s.setup) s.setup();
        var snap = { cards: cards, users: count('user'), answers: count('assistant') };
        target = s.target;
        bubble.dataset.text = '1';
        layer.querySelector('.tr-say').innerHTML = '<b>' + (i + 1) + '/' + steps.length + '</b> ' + s.say;
        drawActions(s, mode, snap, t);
        post({ type: 'step', i: i, n: steps.length, say: s.say, mode: mode });
        if (s.reloads) {
          // The page is about to reload: continue from the next step afterwards.
          var onReload = function () { state.step = i + 1; save(); };
          Q('#reload').addEventListener('click', onReload, true);
        }
        if (mode === 'watch') {
          await wait(1100, t);
          if (s.act) await s.act(H(t));
          else await H(t).move(s.target && s.target()); // explanation step: point at it
          if (s.done) await until(function () { return s.done(snap); }, s.wait || 8000, t);
          await wait(s.info ? 2600 : 1300, t);
        } else if (s.reloads) {
          await new Promise(function () {}); // the page reloads and the tour resumes
        } else if (s.info) {
          await new Promise(function (resolve) { s._next = resolve; });
        } else {
          await until(function () { return s.done(snap); }, 0, t);
          await wait(600, t);
        }
        if (t !== token) return;
      }
      target = null;
      bubble.dataset.text = '';
      cursor.style.opacity = '0';
      state.step = steps.length;
      save();
      post({ type: 'done', n: steps.length, mode: mode });
      showFinish();
    } catch (e) {
      if (e !== 'cancel') console.error(e);
    }
  }

  function drawActions(s, mode, snap, t) {
    var box = layer.querySelector('.tr-actions');
    box.innerHTML = '';
    if (mode !== 'try') return;
    var b = document.createElement('button');
    b.type = 'button';
    if (s.info) {
      b.textContent = 'Next';
      b.onclick = function () { s._next && s._next(); };
    } else {
      b.textContent = 'Show me';
      b.className = 'ghost';
      b.onclick = function () { s.act(H(t)).catch(function () {}); };
    }
    box.appendChild(b);
  }

  function showFinish() {
    var done = document.createElement('div');
    done.className = 'tr-finish';
    done.innerHTML = '<b>That\'s it!</b><span>' + (state.mode === 'watch' ? 'Now try it yourself — everything here is the real extension.' : 'Everything you clicked is the real extension.') + '</span>' +
      '<div><button type="button" data-cmd="try">Try it yourself</button><button type="button" class="ghost" data-cmd="watch">Watch again</button></div>';
    done.addEventListener('click', function (e) { var c = e.target.getAttribute('data-cmd'); if (c) restart(c); });
    layer.appendChild(done);
  }

  function restart(mode) {
    D.reset();
    try { sessionStorage.setItem(TKEY, JSON.stringify({ mode: mode, step: 0 })); } catch (e) { /* ignore */ }
    var url = new URL(location.href);
    url.pathname = D.base + 'index.html';
    url.searchParams.set('mode', mode);
    url.searchParams.delete('chat');
    location.href = url.toString();
  }

  window.__confirm = window.confirm;
  window.__prompt = window.prompt;

  // Commands from the features page.
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.source !== 'epg-parent') return;
    if (m.cmd === 'visible') D.visible = !!m.v;
    if (m.cmd === 'mode' || m.cmd === 'reset') restart(m.mode || state.mode);
  });

  // When opened on its own (phones), show a small control bar.
  function drawBar(msg) {
    var bar = Q('.tr-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'tr-bar';
      bar.innerHTML = '<span class="tr-bar-t"></span><button type="button" data-cmd="watch">Watch</button><button type="button" data-cmd="try">Try it</button>';
      bar.addEventListener('click', function (e) { var c = e.target.getAttribute('data-cmd'); if (c) restart(c); });
      document.body.appendChild(bar);
    }
    bar.querySelector('.tr-bar-t').textContent = (tour ? tour.intro : 'Live demo') + (msg.type === 'step' ? ' · ' + (msg.i + 1) + '/' + msg.n : ' · done');
  }

  if (!tour) return;
  post({ type: 'ready', mode: state.mode, n: tour.steps.length });
  if (state.step < tour.steps.length) run();
  else { post({ type: 'done', n: tour.steps.length, mode: state.mode }); showFinish(); }
})();
