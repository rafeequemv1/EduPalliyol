/* Animated feature demos for the features page.
   Each <div class="md-stage" data-demo="NAME"> gets a scaled mock browser
   (ChatGPT-like chat + the companion panel), a cursor that moves, clicks and
   types, and a caption per step. Demos play only while visible, loop, and
   restart when you switch to them. With reduced motion they wait for Play. */
(function () {
  'use strict';
  var W = 960;
  var CANCEL = { cancelled: true };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SIDEBAR = '<span>✎ New chat</span><p>Today</p><span class="on">Photosynthesis for Class 9</span><span>Newton\'s laws practice</span><span>Malayalam essay: Onam</span><p>Previous 7 days</p><span>Chemistry revision</span><span>History notes</span><span>Lesson plan: fractions</span><span>Biology diagrams</span>';
  var CURSOR = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2.5v17.2l4.6-4.4 3 6.7 3-1.3-3-6.6h6.4z" fill="#0d0d0d" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  var TABS = ['Chats', 'Prompts', 'Rules', 'Study', 'Export', 'Tools'];

  var ANSWER = '<h4>Photosynthesis, simply</h4><p>Plants make <b>glucose</b> from sunlight, water and carbon dioxide, inside the <i>chloroplasts</i> of leaf cells.</p>' +
    '<div class="dm-eq">6CO<sub>2</sub> + 6H<sub>2</sub>O → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6O<sub>2</sub></div>' +
    '<table><tr><th>Part</th><th>Role</th></tr><tr><td>Chlorophyll</td><td>Absorbs sunlight</td></tr><tr><td>Stomata</td><td>Let gases in and out</td></tr></table>';
  var REFS = '<ol><li>Nelson &amp; Ben-Shem (2004). The complex architecture of oxygenic photosynthesis. <i>Nat Rev Mol Cell Biol</i>. doi:10.1038/nrm1525</li>' +
    '<li>Johnson, M. P. (2016). Photosynthesis. <i>Essays in Biochemistry</i>, 60(3). doi:10.1042/EBC20160016</li>' +
    '<li>Kumar &amp; Mehta (2019). Light-harvesting in Kerala paddy leaves under monsoon clouds. <i>Indian J. Plant Light</i>, 7.</li></ol>';

  function panelHTML(tab, body, rulesOn) {
    return '<div class="dm-ph"><span class="dm-logo"></span><div class="dm-pt"><b>EduPalliyol Companion</b><small>Photosynthesis for Class 9</small></div>' +
      '<span class="dm-pill' + (rulesOn ? '' : ' hide') + '">Rules on</span><span style="color:#8f8f8f">✕</span></div>' +
      '<div class="dm-tabs">' + TABS.map(function (t) { return '<span' + (t === tab ? ' class="on"' : '') + '>' + t + '</span>'; }).join('') + '</div>' +
      '<div class="dm-pbody">' + body + '</div>';
  }

  // ---------------------------------------------------------------- player
  function Demo(host) {
    this.host = host;
    this.name = host.getAttribute('data-demo');
    this.scene = SCENES[this.name];
    this.token = 0;
    this.paused = reduce;
    this.inView = false;
    this.wasHidden = false;
    this.build();
    var self = this;
    new IntersectionObserver(function (es) { self.inView = es[0].isIntersecting; }, { threshold: 0.25 }).observe(this.wrap);
    this.start();
  }

  Demo.prototype.build = function () {
    var h = this.host;
    h.classList.add('dm-player');
    h.innerHTML =
      '<div class="dm-wrap" role="img" aria-label="Animated demo: ' + this.scene.label + '"><div class="dm-canvas">' +
        '<div class="dm-browser"><div class="dm-bar"><i></i><i></i><i></i><span class="dm-url">chatgpt.com</span></div>' +
          '<div class="dm-app"><aside class="dm-side">' + SIDEBAR + '</aside>' +
            '<main class="dm-chat"><div class="dm-top">ChatGPT 5 ▾</div><div class="dm-thread"></div>' +
              '<div class="dm-composer"><div class="dm-input"></div><span class="dm-send">↑</span></div></main>' +
            '<div class="dm-launch"><span class="dm-logo"></span></div><section class="dm-panel"></section>' +
            '<div class="dm-toasts"></div><div class="dm-overlay"></div></div>' +
        '</div><div class="dm-cursor">' + CURSOR + '</div>' +
      '</div></div>' +
      '<div class="dm-controls">' +
        '<button type="button" class="dm-ctl dm-toggle" aria-label="Pause demo"></button>' +
        '<p class="dm-cap" aria-live="polite"><b></b><span></span></p>' +
        '<span class="dm-dots" aria-hidden="true">' + this.scene.steps.map(function () { return '<i></i>'; }).join('') + '</span>' +
        '<button type="button" class="dm-ctl dm-replay" aria-label="Replay demo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>' +
      '</div>';
    this.wrap = h.querySelector('.dm-wrap');
    this.canvas = h.querySelector('.dm-canvas');
    this.cursor = h.querySelector('.dm-cursor');
    var self = this;
    var fit = function () { self.canvas.style.setProperty('--dm-s', String(self.wrap.clientWidth / W)); };
    new ResizeObserver(fit).observe(this.wrap);
    fit();
    h.querySelector('.dm-toggle').addEventListener('click', function () { self.paused = !self.paused; self.drawToggle(); });
    h.querySelector('.dm-replay').addEventListener('click', function () { self.paused = false; self.drawToggle(); self.start(); });
    this.drawToggle();
  };

  Demo.prototype.drawToggle = function () {
    var b = this.host.querySelector('.dm-toggle');
    b.setAttribute('aria-label', this.paused ? 'Play demo' : 'Pause demo');
    b.innerHTML = this.paused
      ? '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor"/></svg>';
  };

  Demo.prototype.visible = function () {
    return this.inView && this.host.offsetParent !== null && !document.hidden;
  };

  Demo.prototype.start = function () {
    var self = this;
    var t = ++this.token;
    (async function () {
      try {
        for (;;) {
          self.reset();
          self.scene.setup(self.api());
          for (var i = 0; i < self.scene.steps.length; i++) {
            self.caption(i);
            await self.scene.steps[i][1](self.api(t));
            await self.wait(1700, t); // time to read the result of each step
          }
          self.caption(self.scene.steps.length);
          await self.wait(3200, t);
        }
      } catch (e) {
        if (e !== CANCEL) console.error(e);
      }
    })();
  };

  Demo.prototype.caption = function (i) {
    var steps = this.scene.steps;
    var done = i >= steps.length;
    var cap = this.host.querySelector('.dm-cap');
    cap.querySelector('b').textContent = done ? 'DONE' : (i + 1) + '/' + steps.length;
    cap.querySelector('span').textContent = done ? this.scene.outro : steps[i][0];
    this.host.querySelectorAll('.dm-dots i').forEach(function (d, j) {
      d.className = j === i ? 'on' : j < i || done ? 'done' : '';
    });
  };

  // Time only passes while the demo is visible and playing. When it comes back
  // into view after being hidden (another feature was shown), it restarts.
  Demo.prototype.wait = function (ms, t) {
    var self = this;
    t = t || this.token;
    return new Promise(function (resolve, reject) {
      var left = ms;
      (function tick() {
        if (t !== self.token) return reject(CANCEL);
        var vis = self.visible();
        if (!vis) self.wasHidden = true;
        else if (self.wasHidden) { self.wasHidden = false; self.start(); return reject(CANCEL); }
        if (vis && !self.paused) left -= 50;
        if (left <= 0) return resolve();
        setTimeout(tick, 50);
      })();
    });
  };

  Demo.prototype.reset = function () {
    var q = this.q.bind(this);
    q('.dm-thread').innerHTML = '';
    q('.dm-input').textContent = '';
    q('.dm-input').classList.remove('focus');
    q('.dm-panel').classList.remove('open');
    q('.dm-panel').innerHTML = '';
    q('.dm-app').classList.remove('has-panel');
    q('.dm-toasts').innerHTML = '';
    q('.dm-overlay').className = 'dm-overlay';
    q('.dm-overlay').innerHTML = '';
    this.canvas.querySelectorAll('.dm-reload, .dm-hbar, .dm-key, .dm-menu').forEach(function (e) { e.remove(); });
    this.cursor.style.transition = 'none';
    this.cursor.style.transform = 'translate(560px, 330px)';
    void this.cursor.offsetWidth;
    this.cursor.style.transition = '';
  };

  Demo.prototype.q = function (sel) { return this.canvas.querySelector(sel); };

  // Position of an element inside the unscaled canvas.
  Demo.prototype.pos = function (el, fx, fy) {
    var c = this.canvas.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    var s = c.width / W || 1;
    return { x: (r.left - c.left + r.width * (fx == null ? 0.5 : fx)) / s, y: (r.top - c.top + r.height * (fy == null ? 0.5 : fy)) / s };
  };

  // The helpers scenes use.
  Demo.prototype.api = function (t) {
    var self = this;
    t = t || this.token;
    var q = function (sel) {
      var el = typeof sel === 'string' ? self.canvas.querySelector(sel) : sel;
      if (!el) throw new Error('demo "' + self.name + '": missing ' + sel);
      return el;
    };
    var api = {
      q: q,
      canvas: self.canvas,
      pos: function (el, fx, fy) { return self.pos(q(el), fx, fy); },
      k: function (key) { return q('[data-k="' + key + '"]'); },
      wait: function (ms) { return self.wait(ms, t); },
      thread: function (msgs) {
        var th = q('.dm-thread');
        th.innerHTML = '';
        msgs.forEach(function (m) { api.msg(m[0], m[1], m[2]); });
        th.scrollTop = th.scrollHeight;
      },
      msg: function (role, html, key) {
        var d = document.createElement('div');
        d.className = 'dm-msg ' + role;
        if (key) d.setAttribute('data-k', key);
        d.innerHTML = html;
        var th = q('.dm-thread');
        th.appendChild(d);
        th.scrollTop = th.scrollHeight;
        return d;
      },
      panel: function (tab, body, opts) {
        opts = opts || {};
        var p = q('.dm-panel');
        p.innerHTML = panelHTML(tab, body, opts.rules);
        if (opts.open !== false) { p.classList.add('open'); q('.dm-app').classList.add('has-panel'); }
      },
      openPanel: function () { q('.dm-panel').classList.add('open'); q('.dm-app').classList.add('has-panel'); },
      move: async function (el, fx, fy) {
        var p = self.pos(q(el), fx, fy);
        self.cursor.style.transform = 'translate(' + (p.x - 4) + 'px,' + (p.y - 3) + 'px)';
        await api.wait(800);
      },
      click: async function (el, fx, fy) {
        el = q(el);
        await api.move(el, fx, fy);
        self.cursor.classList.remove('click');
        void self.cursor.offsetWidth;
        self.cursor.classList.add('click');
        el.classList.add('dm-press');
        await api.wait(170);
        el.classList.remove('dm-press');
        await api.wait(150);
      },
      type: async function (el, text, speed) {
        el = q(el);
        el.classList.add('focus');
        for (var i = 0; i < text.length; i++) {
          el.textContent += text[i];
          await api.wait(speed || 38);
        }
      },
      blur: function (el) { q(el).classList.remove('focus'); },
      stream: async function (el, text, speed) {
        el = q(el);
        el.classList.add('dm-stream');
        var words = text.split(/(\s+)/);
        for (var i = 0; i < words.length; i++) {
          el.textContent += words[i];
          q('.dm-thread').scrollTop = 1e6;
          await api.wait(speed || 45);
        }
        el.classList.remove('dm-stream');
      },
      toast: function (msg, kind, action) {
        var d = document.createElement('div');
        d.className = 'dm-toast' + (kind ? ' ' + kind : '');
        d.innerHTML = '<span>' + msg + '</span>' + (action ? '<span class="act">' + action + '</span>' : '');
        q('.dm-toasts').appendChild(d);
        if (!action) setTimeout(function () { d.remove(); }, 2600);
        return d;
      },
      overlay: function (html) { var o = q('.dm-overlay'); o.innerHTML = html; o.classList.add('on'); return o; },
      closeOverlay: function () { var o = q('.dm-overlay'); o.classList.remove('on'); o.innerHTML = ''; },
      add: function (html, parent) {
        var tpl = document.createElement('template');
        tpl.innerHTML = html.trim();
        var el = tpl.content.firstElementChild;
        (parent ? q(parent) : q('.dm-app')).appendChild(el);
        return el;
      },
      send: async function (text, extraHTML) {
        await api.click('.dm-send');
        var input = q('.dm-input');
        input.textContent = '';
        input.classList.remove('focus');
        var m = api.msg('user', '');
        m.textContent = text;
        if (extraHTML) m.insertAdjacentHTML('beforeend', extraHTML);
        return m;
      }
    };
    return api;
  };

  // ---------------------------------------------------------------- scenes
  var SCENES = {
    recover: {
      label: 'a draft restored after a reload, and an answer lost to a network error recovered from a saved copy',
      outro: 'Nothing you type or read is lost — it all stays in your browser.',
      setup: function (a) { a.thread([['user', 'Explain photosynthesis for Class 9'], ['ai', ANSWER]]); },
      steps: [
        ['You start writing a long prompt…', async function (a) {
          await a.click('.dm-input', 0.2);
          await a.type('.dm-input', 'Give me 10 numerical problems on Newton\'s second law, with answers at the end', 26);
        }],
        ['…and the page reloads. Normally, it\'s gone.', async function (a) {
          var r = a.add('<div class="dm-reload"></div>', '.dm-browser');
          a.q('.dm-input').textContent = '';
          a.blur('.dm-input');
          await a.wait(1100);
          r.remove();
        }],
        ['The companion saved it. Click Restore.', async function (a) {
          var t = a.toast('You have an unsent message here.', 'plain', 'Restore');
          await a.wait(600);
          await a.click(t.querySelector('.act'));
          t.remove();
          a.q('.dm-input').textContent = 'Give me 10 numerical problems on Newton\'s second law, with answers at the end';
        }],
        ['You send it — and the answer dies with a network error.', async function (a) {
          await a.send(a.q('.dm-input').textContent);
          var m = a.msg('ai', '<p></p>', 'ans');
          await a.stream(m.querySelector('p'), 'Problem 1: A 5 kg box is pushed with a force of 20 N. Find its acceleration. Problem 2: A 1200 kg car speeds up at 2.5 m/s². What force acts on it? Problem 3:', 55);
          m.className = 'dm-msg err';
          m.innerHTML = '⚠ A network error occurred. The answer could not be loaded.';
        }],
        ['Open Recover: the half-written answer was saved.', async function (a) {
          a.panel('Tools', '<div class="dm-sec"><h5>Recover</h5><div class="dm-alert"><b>1 saved message is not on the page now</b>Your saved copy has it.<div class="dm-row"><span class="dm-btn" data-k="dl">Download saved copy</span><span class="dm-btn ghost">Copy missing messages</span></div></div>' +
            '<div class="dm-hint" style="margin-top:8px;font-weight:700;color:#0d0d0d">Recently sent</div><div class="dm-item"><span class="grow">Give me 10 numerical problems on Newton\'s…</span><span class="dm-link">Insert</span></div>' +
            '<div class="dm-hint" style="margin-top:8px;font-weight:700;color:#0d0d0d">Saved copies</div><div class="dm-item"><span class="grow"><b>This chat:</b> 4 messages · just now</span><span class="dm-link">Download</span></div></div>', { open: false });
          await a.click('.dm-launch');
          a.openPanel();
          await a.wait(500);
          await a.click(a.k('dl'));
          a.toast('Saved copy downloaded (.md)');
        }]
      ]
    },

    rules: {
      label: 'writing pinned rules that are added to every message automatically',
      outro: 'Your rules stay fresh, even fifty messages into a chat.',
      setup: function (a) {
        a.thread([['user', 'Hi! Can you help me revise biology?'], ['ai', '<p>Of course! What topic would you like to start with?</p>']]);
        a.panel('Rules', '<div class="dm-sec"><h5>Everywhere</h5><div class="dm-row"><span class="dm-chk on"></span><span>Use these in every chat</span></div><div class="dm-field ta" data-k="rules" data-ph="One rule per line"></div></div>' +
          '<div class="dm-sec"><h5>This chat only</h5><div class="dm-field ta" data-ph="Rules just for this chat" style="min-height:40px"></div></div>' +
          '<div class="dm-sec"><h5>How often</h5><div class="dm-row"><span class="dm-hint" style="margin:0">Add rules to</span><span class="dm-select">Every message</span></div><div class="dm-pre" data-k="preview" style="display:none"></div></div>');
      },
      steps: [
        ['Write your rules once, one per line.', async function (a) {
          await a.click(a.k('rules'));
          await a.type(a.k('rules'), 'Use British English\nNo emojis\nKeep it under 100 words', 32);
          a.blur(a.k('rules'));
        }],
        ['A green badge shows they\'re on, with a preview.', async function (a) {
          a.q('.dm-pill').classList.remove('hide');
          var p = a.k('preview');
          p.textContent = '[My standing rules]\n- Use British English\n- No emojis\n- Keep it under 100 words';
          p.style.display = 'block';
          await a.move('.dm-pill');
        }],
        ['Send a message as usual.', async function (a) {
          await a.click('.dm-input', 0.2);
          await a.type('.dm-input', 'Why are leaves green?', 45);
          await a.send('Why are leaves green?', '<span class="dm-rules">[My standing rules]\n- Use British English · No emojis · Under 100 words</span>');
        }],
        ['Your rules ride along — and ChatGPT follows them.', async function (a) {
          var m = a.msg('ai', '<p></p>');
          await a.stream(m.querySelector('p'), 'Leaves look green because chlorophyll absorbs red and blue light and reflects green. In autumn, chlorophyll breaks down, so the yellow and orange colours underneath show through.', 50);
        }]
      ]
    },

    copy: {
      label: 'copying an answer into Word with its table and equation intact',
      outro: 'Headings, bold, tables and equations survive the paste.',
      setup: function (a) { a.thread([['user', 'Explain photosynthesis for Class 9, with the equation'], ['ai', ANSWER, 'ans']]); },
      steps: [
        ['Hover any answer.', async function (a) {
          var ans = a.k('ans');
          await a.move(ans.querySelector('h4'), 0.3);
          var bar = a.add('<div class="dm-hbar"><span data-k="word">Copy for Word</span><span data-k="docs">Copy for Docs</span><span>Markdown</span></div>', a.canvas);
          var p = a.pos(ans, 1, 0);
          bar.style.left = (p.x - bar.offsetWidth) + 'px';
          bar.style.top = (p.y + 2) + 'px';
          await a.wait(60);
          bar.classList.add('on');
        }],
        ['Click Copy for Word.', async function (a) {
          await a.click(a.k('word'));
          a.toast('Copied with formatting — paste into Word.');
        }],
        ['Paste: the table, headings and equation come across intact.', async function (a) {
          a.q('.dm-hbar').classList.remove('on');
          a.overlay('<div class="dm-doc"><div class="dm-doc-bar">Photosynthesis notes.docx — Word</div><div class="dm-doc-body" data-k="doc"></div></div>');
          await a.move(a.k('doc'), 0.3, 0.3);
          a.k('doc').innerHTML = '<h4>Photosynthesis, simply</h4><p>Plants make <b>glucose</b> from sunlight, water and carbon dioxide, inside the <i>chloroplasts</i> of leaf cells.</p><div class="dm-eq">6CO<sub>2</sub> + 6H<sub>2</sub>O → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6O<sub>2</sub></div><table><tr><th>Part</th><th>Role</th></tr><tr><td>Chlorophyll</td><td>Absorbs sunlight</td></tr><tr><td>Stomata</td><td>Let gases in and out</td></tr></table>';
          await a.wait(1600);
        }],
        ['Using Google Docs? Copy for Docs does the same.', async function (a) {
          a.closeOverlay();
          a.q('.dm-hbar').classList.add('on');
          await a.wait(300);
          await a.click(a.k('docs'));
          a.toast('Copied with formatting — paste into Google Docs.');
        }]
      ]
    },

    chats: {
      label: 'loading every chat, filtering old ones and archiving them in one go',
      outro: 'Hundreds of old chats, cleaned up in seconds.',
      setup: function (a) {
        a.thread([['user', 'Explain photosynthesis for Class 9'], ['ai', ANSWER]]);
        var list = ['Photosynthesis for Class 9|Science|exam', 'Newton\'s laws practice|Physics|', 'Malayalam essay: Onam|Languages|', 'Chemistry revision||', 'History notes||', 'Lesson plan: fractions|Teaching|'];
        a.panel('Chats', '<div class="dm-sec"><h5>Folders</h5><div class="dm-list"><div class="dm-item"><span class="grow">◎ All chats</span><span class="dm-hint" style="margin:0" data-k="all">6</span></div><div class="dm-item"><span class="grow">▸ Science</span><span class="dm-hint" style="margin:0">2</span></div><div class="dm-item"><span class="grow">▸ Languages</span><span class="dm-hint" style="margin:0">1</span></div></div></div>' +
          '<div class="dm-sec"><h5>Chats</h5><div class="dm-row"><span class="dm-select">All tags</span><span class="dm-select" data-k="date">Any time</span></div><div class="dm-row"><span class="dm-btn ghost" data-k="load">Load all chats</span><span class="dm-hint" style="margin:0" data-k="status"></span></div>' +
          '<div class="dm-row" style="justify-content:space-between"><span class="dm-hint" style="margin:0" data-k="count">6 chats</span><span class="dm-link" data-k="selall" style="visibility:hidden">Select all</span></div><div class="dm-list" data-k="list">' +
          list.map(function (c) { var p = c.split('|'); return '<div class="dm-item"><span class="dm-chk"></span><span class="grow">' + p[0] + '</span>' + (p[1] ? '<span class="dm-chip f">' + p[1] + '</span>' : '') + '</div>'; }).join('') +
          '</div></div><div class="dm-bulk" data-k="bulk"><b data-k="nsel">37 selected</b><div class="dm-row"><span class="dm-select" style="flex:none;width:90px">Move to…</span><span class="dm-btn">Export</span><span class="dm-btn" data-k="archive">Archive</span><span class="dm-btn danger">Delete</span></div></div>');
      },
      steps: [
        ['Load your whole history, not just the sidebar.', async function (a) {
          await a.click(a.k('load'));
          a.k('status').textContent = '214 chats loaded';
          a.k('count').textContent = '214 chats';
          a.k('all').textContent = '214';
        }],
        ['Filter: older than 6 months.', async function (a) {
          await a.click(a.k('date'));
          var d = a.k('date');
          var menu = a.add('<div class="dm-menu" style="width:150px"><span>Any time</span><span>Last 30 days</span><span>Older than 1 month</span><span data-k="opt">Older than 6 months</span><span>Older than 1 year</span></div>', '.dm-pbody');
          menu.style.left = (d.offsetLeft) + 'px';
          menu.style.top = (d.offsetTop + d.offsetHeight + 2) + 'px';
          await a.wait(300);
          await a.move(a.k('opt'));
          a.k('opt').classList.add('on');
          await a.click(a.k('opt'));
          menu.remove();
          d.textContent = 'Older than 6 months';
          a.k('count').textContent = '37 chats';
          a.k('selall').textContent = 'Select all 37';
          a.k('selall').style.visibility = 'visible';
          a.k('list').innerHTML = ['Trip planning 2025', 'Old project ideas', 'Random questions', 'Recipe ideas', 'Cover letter draft', 'Python homework help'].map(function (t) { return '<div class="dm-item"><span class="dm-chk"></span><span class="grow">' + t + '</span></div>'; }).join('');
        }],
        ['Select all 37 in one click.', async function (a) {
          await a.click(a.k('selall'));
          a.k('list').querySelectorAll('.dm-chk').forEach(function (c) { c.classList.add('on'); });
          a.k('bulk').classList.add('on');
        }],
        ['Archive them all at once.', async function (a) {
          await a.click(a.k('archive'));
          a.overlay('<div class="dm-modal"><h6>Archive 37 chats in your ChatGPT account?</h6><div class="dm-hint">You can find them later under Settings → Archived chats.</div><div class="dm-row" style="justify-content:flex-end;margin-top:10px"><span class="dm-btn ghost">Cancel</span><span class="dm-btn" data-k="ok">OK</span></div></div>');
          await a.wait(500);
          await a.click(a.k('ok'));
          a.closeOverlay();
          a.k('bulk').classList.remove('on');
          a.k('list').querySelectorAll('.dm-item').forEach(function (i) { i.style.opacity = '0'; });
          a.k('count').textContent = '0 chats';
          a.k('selall').style.visibility = 'hidden';
          a.toast('Archived 37 chats.');
        }]
      ]
    },

    study: {
      label: 'checking an answer\'s references in Crossref and exporting flashcards',
      outro: 'Made-up sources get caught before they reach your essay.',
      setup: function (a) {
        a.thread([['user', 'Give me 3 sources I can cite'], ['ai', REFS]]);
        a.panel('Study', '<div class="dm-sec"><h5>Check sources</h5><span class="dm-btn" data-k="check">Check sources in answer</span><div data-k="refs"></div></div>' +
          '<div class="dm-sec"><h5>Flashcards</h5><div class="dm-row"><span class="dm-btn">Ask ChatGPT for cards</span><span class="dm-btn ghost" data-k="cards">Get cards from answer</span></div><div data-k="found"></div></div>');
      },
      steps: [
        ['Click Check sources.', async function (a) {
          await a.click(a.k('check'));
          a.k('refs').innerHTML = ['Nelson & Ben-Shem (2004). The complex architecture…', 'Johnson, M. P. (2016). Photosynthesis. Essays in…', 'Kumar & Mehta (2019). Light-harvesting in Kerala…']
            .map(function (t, i) { return '<div class="dm-item wrap" data-k="r' + i + '"><span class="dm-badge pend">Checking…</span><span class="grow">' + t + '</span></div>'; }).join('');
        }],
        ['Each reference is looked up in Crossref…', async function (a) {
          for (var i = 0; i < 3; i++) {
            await a.wait(650);
            var b = a.k('r' + i).querySelector('.dm-badge');
            if (i < 2) { b.className = 'dm-badge found'; b.textContent = 'Found'; }
            else { b.className = 'dm-badge miss'; b.textContent = 'Not found'; }
          }
        }],
        ['…and the made-up one is flagged.', async function (a) {
          var r = a.k('r2');
          r.classList.add('flash');
          r.insertAdjacentHTML('beforeend', '');
          await a.move(r, 0.3);
          await a.wait(900);
          r.classList.remove('flash');
        }],
        ['Then turn answers into flashcards for Anki or Quizlet.', async function (a) {
          await a.click(a.k('cards'));
          a.k('found').innerHTML = '<div class="dm-hint" style="color:#0e7c5e;font-weight:700">5 cards found</div><div class="dm-row"><span class="dm-btn" data-k="anki">Anki</span><span class="dm-btn">Quizlet</span><span class="dm-btn">CSV</span></div>';
          await a.click(a.k('anki'));
          a.toast('flashcards-anki.txt downloaded');
        }]
      ]
    },

    prompts: {
      label: 'typing two slashes to pick a saved prompt and fill in its blank',
      outro: 'Your best prompts, one keystroke away.',
      setup: function (a) { a.thread([['user', 'Explain photosynthesis for Class 9'], ['ai', ANSWER]]); },
      steps: [
        ['Type // in the message box.', async function (a) {
          await a.click('.dm-input', 0.2);
          await a.type('.dm-input', '//', 140);
          await a.wait(250);
          a.q('.dm-input').textContent = '';
          a.blur('.dm-input');
          a.overlay('<div class="dm-modal dm-pal"><div class="dm-field focus" data-k="search"></div>' +
            '<div data-k="items"><div class="dm-pal-item on"><b>Explain simply</b><span>Explain {{topic}} to a Class {{class}} student…</span></div><div class="dm-pal-item" data-k="mal"><b>Explain in Malayalam</b><span>Explain {{topic}} in simple Malayalam (മലയാളം)…</span></div><div class="dm-pal-item"><b>Chapter to notes</b><span>Turn the following into revision notes…</span></div><div class="dm-pal-item"><b>Make flashcards</b><span>Make {{count}} flashcards about {{topic}}…</span></div><div class="dm-pal-item"><b>Model exam answer</b><span>Write a model answer for this {{marks}}-mark question…</span></div></div></div>');
        }],
        ['Search your saved prompts.', async function (a) {
          await a.type(a.k('search'), 'malay', 90);
          a.k('items').querySelectorAll('.dm-pal-item').forEach(function (i) { if (i !== a.k('mal')) i.style.display = 'none'; });
          a.k('mal').classList.add('on');
          await a.click(a.k('mal'), 0.3);
        }],
        ['Fill in the blank.', async function (a) {
          a.overlay('<div class="dm-modal"><h6>Explain in Malayalam</h6><div class="dm-hint" style="margin-bottom:4px">topic</div><div class="dm-row"><div class="dm-field" data-k="topic"></div></div><div class="dm-row" style="justify-content:flex-end"><span class="dm-btn" data-k="ins">Insert</span><span class="dm-btn ghost">Insert &amp; send</span></div></div>');
          await a.click(a.k('topic'));
          await a.type(a.k('topic'), 'photosynthesis', 55);
        }],
        ['It lands in the message box, ready to send.', async function (a) {
          await a.click(a.k('ins'));
          a.closeOverlay();
          a.q('.dm-input').textContent = 'Explain photosynthesis in simple Malayalam (മലയാളം) for a school student. Keep important technical words in English inside brackets.';
          await a.move('.dm-input', 0.5);
        }]
      ]
    },

    export: {
      label: 'choosing only the answers and saving the chat as a PDF',
      outro: 'Any chat, or just the parts you need, in the format you need.',
      setup: function (a) {
        a.thread([['user', 'Explain photosynthesis for Class 9'], ['ai', ANSWER], ['user', 'Give me 3 sources I can cite'], ['ai', REFS]]);
        var rows = [['You', 'Explain photosynthesis for Class 9'], ['GPT', 'Photosynthesis, simply. Plants make glucose…'], ['You', 'Give me 3 sources I can cite'], ['GPT', 'Nelson & Ben-Shem (2004). The complex…']];
        a.panel('Export', '<div class="dm-sec"><h5>Export this chat</h5><div class="dm-row"><span class="dm-btn">Markdown</span><span class="dm-btn" data-k="pdf">PDF</span><span class="dm-btn">Word</span></div><div class="dm-row"><span class="dm-btn ghost" data-k="cw">Copy for Word</span><span class="dm-btn ghost">Copy for Google Docs</span></div></div>' +
          '<div class="dm-sec"><h5>Messages to include</h5><div class="dm-row"><span class="dm-btn ghost">All</span><span class="dm-btn ghost">Questions</span><span class="dm-btn ghost" data-k="ans">Answers</span><span class="dm-btn ghost">None</span></div><div class="dm-hint" data-k="n">4 of 4 messages selected</div><div data-k="rows">' +
          rows.map(function (r) { return '<div class="dm-item"><span class="dm-chk on' + (r[0] === 'You' ? ' u' : '') + '"></span><span class="dm-role' + (r[0] === 'GPT' ? ' ai' : '') + '">' + r[0] + '</span><span class="grow">' + r[1] + '</span></div>'; }).join('') + '</div></div>');
      },
      steps: [
        ['Choose what to include — here, only the answers.', async function (a) {
          await a.click(a.k('ans'));
          a.k('rows').querySelectorAll('.dm-chk.u').forEach(function (c) { c.classList.remove('on'); });
          a.k('n').textContent = '2 of 4 messages selected';
        }],
        ['Pick a format: PDF.', async function (a) { await a.click(a.k('pdf')); }],
        ['Save as PDF — clean, with real equations.', async function (a) {
          a.overlay('<div class="dm-doc"><div class="dm-doc-bar pdf">Print · Save as PDF</div><div class="dm-doc-body"><h4>Photosynthesis for Class 9</h4><div class="dm-doc-role">ChatGPT</div><p>Plants make <b>glucose</b> from sunlight, water and carbon dioxide.</p><div class="dm-eq">6CO<sub>2</sub> + 6H<sub>2</sub>O → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6O<sub>2</sub></div><div class="dm-doc-role">ChatGPT</div><p>1. Nelson &amp; Ben-Shem (2004)… 2. Johnson (2016)… 3. Kumar &amp; Mehta (2019)…</p></div></div>');
          await a.wait(1800);
          a.closeOverlay();
        }],
        ['Or copy the selection straight into Word or Google Docs.', async function (a) {
          await a.click(a.k('cw'));
          a.toast('Copied with formatting — paste into Word.');
        }]
      ]
    },

    longchats: {
      label: 'jumping to a question in a long chat, turning on speed mode and carrying the chat into a new one',
      outro: 'Long chats stay fast, and starting fresh keeps your context.',
      setup: function (a) {
        a.thread([['user', 'Explain photosynthesis for Class 9'], ['ai', ANSWER], ['user', 'What about respiration?', 'q2'], ['ai', '<p>Respiration releases energy from glucose. It happens in the mitochondria and uses oxygen, giving off carbon dioxide and water.</p>'],
          ['user', 'Compare the two in a table'], ['ai', '<table><tr><th></th><th>Photosynthesis</th><th>Respiration</th></tr><tr><td>Where</td><td>Chloroplasts</td><td>Mitochondria</td></tr><tr><td>Energy</td><td>Stored</td><td>Released</td></tr></table>'],
          ['user', 'Give me 3 sources I can cite'], ['ai', REFS]]);
        a.panel('Tools', '<div class="dm-sec"><h5>Jump to a question (4)</h5><div class="dm-list"><div class="dm-item"><span class="grow">1. Explain photosynthesis for Class 9</span><span>☆</span></div><div class="dm-item" data-k="j2"><span class="grow">2. What about respiration?</span><span>☆</span></div><div class="dm-item"><span class="grow">3. Compare the two in a table</span><span>☆</span></div><div class="dm-item"><span class="grow">4. Give me 3 sources I can cite</span><span>☆</span></div></div></div>' +
          '<div class="dm-sec"><h5>Long chats</h5><div class="dm-hint" style="margin:0 0 4px">48 messages · about 21,400 words — answers may get worse.</div><div class="dm-row"><span class="dm-tog" data-k="speed"></span><b>Speed mode</b></div></div>' +
          '<div class="dm-sec"><h5>Continue in a new chat</h5><span class="dm-btn" data-k="carry">Quick carry-over</span><div class="dm-hint">Nothing is sent until you press Enter.</div></div>');
      },
      steps: [
        ['Jump straight to any question.', async function (a) {
          await a.click(a.k('j2'), 0.3);
          var q = a.k('q2');
          var th = a.q('.dm-thread');
          th.scrollTop = q.offsetTop - th.offsetTop - 10;
          q.classList.add('hl');
          await a.wait(1000);
          q.classList.remove('hl');
        }],
        ['Speed mode keeps very long chats smooth.', async function (a) {
          await a.click(a.k('speed'));
          a.k('speed').classList.add('on');
        }],
        ['Start fresh without losing context.', async function (a) {
          await a.click(a.k('carry'));
          a.q('.dm-thread').innerHTML = '';
          a.q('.dm-side span.on').classList.remove('on');
          a.q('.dm-input').textContent = 'I\'m continuing a previous chat titled "Photosynthesis for Class 9".\n## What I asked\n1. Explain photosynthesis…  2. What about respiration?…';
          a.toast('Your previous chat is in the message box.');
        }],
        ['Review it, then press Enter to carry on.', async function (a) { await a.move('.dm-input', 0.4); }]
      ]
    },

    tools: {
      label: 'bookmarking a question, setting a weekly limit and making Enter add a new line',
      outro: 'Small things that save you every day.',
      setup: function (a) {
        a.thread([['user', 'Explain photosynthesis for Class 9'], ['ai', ANSWER]]);
        a.panel('Tools', '<div class="dm-sec"><h5>Jump to a question (1)</h5><div class="dm-list"><div class="dm-item"><span class="grow">1. Explain photosynthesis for Class 9</span><span data-k="star" style="font-size:14px">☆</span></div></div></div>' +
          '<div class="dm-sec"><h5>Bookmarks</h5><div data-k="bm" class="dm-hint" style="margin:0">Star a question to bookmark it.</div></div>' +
          '<div class="dm-sec"><h5>Usage</h5><div class="dm-stats"><div><b>4</b><small>last 3 h</small></div><div><b>12</b><small>today</small></div><div><b>61</b><small>7 days</small></div></div><div class="dm-row"><span class="dm-hint" style="margin:0">Warn at</span><div class="dm-field" data-k="cap" style="flex:none;width:52px"></div><span class="dm-btn ghost" data-k="save">Save</span></div></div>' +
          '<div class="dm-sec"><h5>Settings</h5><div class="dm-row"><span class="dm-tog" data-k="enter"></span><b>Enter adds a new line</b></div></div>');
      },
      steps: [
        ['Star a question to bookmark it.', async function (a) {
          await a.click(a.k('star'));
          a.k('star').textContent = '★';
          a.k('star').style.color = '#e0a100';
          a.k('bm').innerHTML = '<b style="color:#0d0d0d">Photosynthesis for Class 9</b><br>★ Explain photosynthesis for Class 9';
        }],
        ['Get a warning before you hit your limit.', async function (a) {
          await a.click(a.k('cap'));
          await a.type(a.k('cap'), '80', 120);
          a.blur(a.k('cap'));
          await a.click(a.k('save'));
          a.toast('Saved. You\'ll be warned at 64 and 80 messages a week.');
        }],
        ['Make Enter add a new line…', async function (a) {
          await a.click(a.k('enter'));
          a.k('enter').classList.add('on');
          await a.click('.dm-input', 0.2);
          await a.type('.dm-input', 'First point', 45);
          var k = a.add('<div class="dm-key">Enter ↵</div>', '.dm-browser');
          await a.wait(500);
          k.remove();
          await a.type('.dm-input', '\nSecond point', 45);
        }],
        ['…and Ctrl + Enter to send.', async function (a) {
          var k = a.add('<div class="dm-key">Ctrl + Enter</div>', '.dm-browser');
          await a.wait(700);
          k.remove();
          a.q('.dm-input').textContent = '';
          a.blur('.dm-input');
          a.msg('user', 'First point\nSecond point');
        }]
      ]
    }
  };

  function init() {
    document.querySelectorAll('.md-stage[data-demo]').forEach(function (el) {
      if (SCENES[el.getAttribute('data-demo')]) new Demo(el);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
