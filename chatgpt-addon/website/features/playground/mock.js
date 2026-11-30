/* Behaviour of the ChatGPT-style demo page: chats, streaming answers, routing,
   and stand-ins for the ChatGPT web API calls the extension makes. */
(function () {
  'use strict';
  var DEMO = window.EPG_DEMO;
  // This page's folder, wherever the site is served from.
  var BASE = location.pathname.replace(/c\/[\w-]+\/?$/, '').replace(/index\.html$/, '');
  if (!/\/$/.test(BASE)) BASE += '/';
  DEMO.base = BASE;
  var QS = location.search;
  var now = Date.now() / 1000;
  var DAY = 86400;

  var EQ = '<span class="katex-display"><span class="katex"><span class="katex-mathml"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mn>6</mn><mi>C</mi><msub><mi>O</mi><mn>2</mn></msub><mo>+</mo><mn>6</mn><msub><mi>H</mi><mn>2</mn></msub><mi>O</mi><mo>→</mo><msub><mi>C</mi><mn>6</mn></msub><msub><mi>H</mi><mn>12</mn></msub><msub><mi>O</mi><mn>6</mn></msub><mo>+</mo><mn>6</mn><msub><mi>O</mi><mn>2</mn></msub></mrow><annotation encoding="application/x-tex">6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2</annotation></semantics></math></span><span class="katex-html" aria-hidden="true">6CO<sub>2</sub> + 6H<sub>2</sub>O → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6O<sub>2</sub></span></span></span>';
  var A = {
    photo: '<h3>Photosynthesis, simply</h3><p>Plants make their own food, <strong>glucose</strong>, using sunlight, water and carbon dioxide. It happens in the <em>chloroplasts</em> of leaf cells, where the green pigment chlorophyll traps light energy.</p>' + EQ +
      '<table><thead><tr><th>Part</th><th>Role</th></tr></thead><tbody><tr><td>Chlorophyll</td><td>Absorbs sunlight</td></tr><tr><td>Stomata</td><td>Let carbon dioxide in and oxygen out</td></tr><tr><td>Roots</td><td>Take up water</td></tr></tbody></table><p>Oxygen is released as a by-product — that\'s the oxygen we breathe.</p>',
    refs: '<ol><li>Nelson, N., &amp; Ben-Shem, A. (2004). The complex architecture of oxygenic photosynthesis. <em>Nature Reviews Molecular Cell Biology</em>, 5(12), 971–982. https://doi.org/10.1038/nrm1525</li>' +
      '<li>Johnson, M. P. (2016). Photosynthesis. <em>Essays in Biochemistry</em>, 60(3), 255–273. https://doi.org/10.1042/EBC20160016</li>' +
      '<li>Kumar, R., &amp; Mehta, S. (2019). Light-harvesting in Kerala paddy leaves under monsoon clouds. <em>Indian Journal of Plant Light</em>, 7, 12–19.</li></ol>',
    flash: '<p>Q: Where does photosynthesis happen?</p><p>A: In the chloroplasts of leaf cells</p><p>Q: Which pigment absorbs light?</p><p>A: Chlorophyll</p><p>Q: Which gas do plants take in?</p><p>A: Carbon dioxide</p><p>Q: What sugar is produced?</p><p>A: Glucose</p><p>Q: What gas is released?</p><p>A: Oxygen</p>',
    newton: '<p>Newton\'s second law says force equals mass times acceleration: <strong>F = ma</strong>. Doubling the force doubles the acceleration; doubling the mass halves it.</p><p>Example: a 5 kg trolley pushed with 20 N speeds up at 4 m/s².</p>',
    resp: '<p>Respiration releases energy from glucose. It happens in the <em>mitochondria</em>, uses oxygen, and gives off carbon dioxide and water.</p>',
    compare: '<table><thead><tr><th></th><th>Photosynthesis</th><th>Respiration</th></tr></thead><tbody><tr><td>Where</td><td>Chloroplasts</td><td>Mitochondria</td></tr><tr><td>Energy</td><td>Stored</td><td>Released</td></tr><tr><td>Gas used</td><td>Carbon dioxide</td><td>Oxygen</td></tr></tbody></table>',
    cell: '<p>The cell membrane controls what enters and leaves the cell. It is partially permeable: small molecules like water and oxygen pass through, larger ones need help.</p>',
    enzymes: '<p>Enzymes are proteins that speed up reactions without being used up. Each one fits a particular substance, like a key in a lock.</p>',
    onam: '<p>ഓണം കേരളത്തിന്റെ വിളവെടുപ്പ് ഉത്സവമാണ്. പൂക്കളം, ഓണസദ്യ, വള്ളംകളി എന്നിവ ഇതിന്റെ പ്രധാന ആകർഷണങ്ങളാണ്.</p>',
    brit: '<p>Leaves look green because chlorophyll absorbs red and blue light and reflects green. In autumn the chlorophyll breaks down, so the yellow and orange colours underneath show through.</p>',
    mal: '<p><strong>പ്രകാശസംശ്ലേഷണം (Photosynthesis)</strong> എന്നത് സസ്യങ്ങൾ സൂര്യപ്രകാശം ഉപയോഗിച്ച് ആഹാരം ഉണ്ടാക്കുന്ന പ്രക്രിയയാണ്. ഇലകളിലെ ഹരിതകം (chlorophyll) പ്രകാശം ആഗിരണം ചെയ്യുന്നു.</p><p>ചുരുക്കം: വെള്ളം + കാർബൺ ഡയോക്സൈഡ് + സൂര്യപ്രകാശം → ഗ്ലൂക്കോസ് + ഓക്സിജൻ.</p>',
    newtonProblems: '<p><strong>Problem 1.</strong> A 5 kg box is pushed with a force of 20 N on a smooth floor. Find its acceleration.</p><p><strong>Problem 2.</strong> A 1200 kg car speeds up from rest at 2.5 m/s². What force does the engine provide?</p><p><strong>Problem 3.</strong> A 0.5 kg ball is hit with a force of 40 N for 0.1 s. What is its change in velocity?</p><p><strong>Problem 4.</strong> Two forces of 30 N and 12 N act in opposite directions on a 6 kg block. Find the acceleration.</p><p><strong>Problem 5.</strong> A lift of mass 800 kg accelerates upward at 1.5 m/s². Find the tension in the cable.</p>',
    generic: '<p>Here\'s a short, clear answer. Let me know if you\'d like an example, a diagram description, or practice questions on this.</p>'
  };

  var CONVOS = {
    'aaa-111': { title: 'Photosynthesis for Class 9', t: now - 600, msgs: [['user', 'Explain photosynthesis for a Class 9 student, with the equation'], ['assistant', A.photo]] },
    'bbb-222': { title: 'Newton\'s laws practice', t: now - 0.3 * DAY, msgs: [['user', 'Explain Newton\'s second law simply'], ['assistant', A.newton]] },
    'ccc-333': { title: 'Sources for biology project', t: now - 0.5 * DAY, msgs: [['user', 'Make 5 flashcards on photosynthesis'], ['assistant', A.flash], ['user', 'Give me 3 sources I can cite'], ['assistant', A.refs]] },
    'ddd-444': { title: 'Malayalam essay: Onam', t: now - 2 * DAY, msgs: [['user', 'Write two lines about Onam in Malayalam'], ['assistant', A.onam]] },
    'eee-555': { title: 'Cell biology revision', t: now - 3 * DAY, msgs: [['user', 'Explain photosynthesis for a Class 9 student, with the equation'], ['assistant', A.photo], ['user', 'What about respiration?'], ['assistant', A.resp], ['user', 'Compare the two in a table'], ['assistant', A.compare], ['user', 'What does the cell membrane do?'], ['assistant', A.cell], ['user', 'And what are enzymes?'], ['assistant', A.enzymes], ['user', 'Give me 3 sources I can cite'], ['assistant', A.refs]] },
    'fff-666': { title: 'Chemistry revision plan', t: now - 4 * DAY, msgs: [['user', 'Make me a 5-day chemistry revision plan'], ['assistant', A.generic]] },
    'ggg-777': { title: 'Lesson plan: fractions', t: now - 6 * DAY, msgs: [['user', 'Lesson plan on fractions for Class 6'], ['assistant', A.generic]] },
    'hhh-888': { title: 'History notes: Mughal empire', t: now - 12 * DAY, msgs: [['user', 'Summarise the Mughal empire in 10 points'], ['assistant', A.generic]] },
    'iii-999': { title: 'Physics: light and refraction', t: now - 20 * DAY, msgs: [['user', 'What is refraction?'], ['assistant', A.generic]] }
  };
  // Older history that only "Load all chats" brings in.
  var OLD_TITLES = ['Trip planning 2025', 'Old project ideas', 'Random questions', 'Recipe ideas', 'Cover letter draft', 'Python homework help', 'Birthday gift ideas', 'Excel formula help', 'Hindi grammar doubts', 'Science fair topics', 'Cricket rules question', 'Poem about rain', 'Maths olympiad prep', 'Budget for hostel', 'Speech for assembly'];
  for (var i = 0; i < 205; i++) {
    var id = 'old-' + (1000 + i);
    CONVOS[id] = { title: OLD_TITLES[i % OLD_TITLES.length] + (i >= OLD_TITLES.length ? ' ' + (Math.floor(i / OLD_TITLES.length) + 1) : ''), t: now - (35 + i * 2.2) * DAY, old: true, msgs: [['user', 'Help me with this'], ['assistant', A.generic]] };
  }
  DEMO.convos = CONVOS;
  DEMO.patches = [];

  var $ = function (s) { return document.querySelector(s); };
  var thread = $('#thread');
  var composer = $('#prompt-textarea');
  var sendBtn = $('#send');
  var current = null;
  var streaming = false;
  var turn = 0;

  function chatIdFromPath() {
    var m = location.pathname.match(/\/c\/([\w-]+)/);
    return m ? m[1] : null;
  }
  function pathFor(id) { return BASE + (id ? 'c/' + id : '') + QS; }

  function renderSidebar() {
    var list = Object.keys(CONVOS).filter(function (id) { return !CONVOS[id].old && !CONVOS[id].hidden; })
      .sort(function (a, b) { return CONVOS[b].t - CONVOS[a].t; });
    $('#chatlist').innerHTML = list.map(function (id) {
      return '<a href="' + BASE + 'c/' + id + '"' + (id === current ? ' class="on"' : '') + '>' + escape(CONVOS[id].title) + '</a>';
    }).join('');
  }
  function escape(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var ACTIONS = '<div class="msg-actions"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 18.4 21H7V10l4.5-7a2.3 2.3 0 0 1 3.5 2.9Z"/></svg></span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg></span></div>';

  function messageEl(role, html, mid) {
    turn++;
    var art = document.createElement('article');
    art.setAttribute('data-testid', 'conversation-turn-' + turn);
    if (role === 'user') {
      art.innerHTML = '<div data-message-author-role="user" data-message-id="' + mid + '"><div class="whitespace-pre-wrap"></div></div>';
      art.querySelector('.whitespace-pre-wrap').textContent = html;
    } else {
      art.innerHTML = '<div data-message-author-role="assistant" data-message-id="' + mid + '"><div class="markdown">' + html + '</div></div>' + ACTIONS;
    }
    return art;
  }

  function renderThread() {
    thread.innerHTML = '';
    turn = 0;
    var c = current && CONVOS[current];
    if (!c) {
      thread.innerHTML = '<div class="empty">What are you working on?</div>';
    } else {
      c.msgs.forEach(function (m, i) { thread.appendChild(messageEl(m[0], m[1], current + '-m' + i)); });
    }
    $('#urlpath').textContent = current ? '/c/' + current : '';
    thread.scrollTop = thread.scrollHeight;
    var t = c ? c.title : 'ChatGPT';
    document.title = t;
  }

  function go(id, push) {
    current = id && CONVOS[id] ? id : null;
    if (push) history.pushState({}, '', pathFor(current));
    renderSidebar();
    renderThread();
  }

  // ---------- sending and streaming ----------
  function pick(text) {
    if (text.indexOf('[My standing rules') >= 0) return A.brit;
    if (/Check your previous answer against these rules/i.test(text)) return '<p>All rules followed: British English, no emojis, and under 100 words.</p>';
    if (/continuing a previous chat|handoff brief/i.test(text)) return '<p>Got it — we were revising photosynthesis and respiration for Class 9, and you\'d just asked for sources. What would you like to do next?</p>';
    if (/flashcard/i.test(text)) return A.flash;
    if (/malayalam|മലയാള/i.test(text)) return A.mal;
    if (/source|cite|reference/i.test(text)) return A.refs;
    if (/newton|problems/i.test(text)) return A.newtonProblems;
    if (/quiz/i.test(text)) return '<p><strong>Question 1 of 5.</strong> Where in the cell does photosynthesis happen?</p><p>A. Nucleus &nbsp; B. Chloroplast &nbsp; C. Mitochondria &nbsp; D. Ribosome</p>';
    if (/double-check|factual claim/i.test(text)) return '<p><strong>Claims in my answer:</strong></p><ul><li>Photosynthesis happens in chloroplasts — <em>high confidence</em>.</li><li>The equation 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ — <em>high</em>.</li><li>Stomata let gases in and out — <em>high</em>.</li></ul>';
    if (/leaves|green/i.test(text)) return A.brit;
    return A.generic;
  }

  function setStreaming(on) {
    streaming = on;
    sendBtn.setAttribute('data-testid', on ? 'stop-button' : 'send-button');
    sendBtn.setAttribute('aria-label', on ? 'Stop streaming' : 'Send prompt');
    sendBtn.innerHTML = on
      ? '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  }

  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  async function streamAnswer(html) {
    var c = CONVOS[current];
    var idx = c.msgs.length;
    c.msgs.push(['assistant', '']);
    var art = messageEl('assistant', '', current + '-m' + idx);
    thread.appendChild(art);
    var md = art.querySelector('.markdown');
    md.classList.add('cursor-blink');
    setStreaming(true);
    var tpl = document.createElement('template');
    tpl.innerHTML = html;
    var blocks = Array.prototype.slice.call(tpl.content.children);
    var fail = DEMO.failNext;
    DEMO.failNext = false;
    var started = Date.now();
    for (var b = 0; b < blocks.length; b++) {
      var block = blocks[b];
      if (block.tagName === 'P') {
        var p = document.createElement('p');
        md.appendChild(p);
        var words = block.textContent.split(/(\s+)/);
        for (var w = 0; w < words.length; w++) {
          p.textContent += words[w];
          thread.scrollTop = thread.scrollHeight;
          await wait(fail ? 70 : 28);
          if (fail && Date.now() - started > 5200) return failAnswer(art, idx);
        }
        p.innerHTML = block.innerHTML;
      } else {
        await wait(220);
        md.appendChild(block.cloneNode(true));
      }
      thread.scrollTop = thread.scrollHeight;
    }
    md.classList.remove('cursor-blink');
    c.msgs[idx][1] = html;
    setStreaming(false);
  }

  function failAnswer(art, idx) {
    CONVOS[current].msgs.splice(idx, 1);
    var err = document.createElement('div');
    err.className = 'err-banner';
    err.innerHTML = '⚠ A network error occurred. Please check your connection and try again. <button type="button">Retry</button>';
    art.replaceWith(err);
    setStreaming(false);
  }

  function send() {
    var text = composer.innerText.replace(/\n$/, '').trim();
    if (!text || streaming) return;
    if (!current) {
      var id = 'new-' + Date.now().toString(36);
      CONVOS[id] = { title: text.replace(/\[My standing rules[\s\S]*/, '').slice(0, 40), t: Date.now() / 1000, msgs: [] };
      go(id, true);
    }
    var c = CONVOS[current];
    c.t = Date.now() / 1000;
    c.msgs.push(['user', text]);
    thread.querySelector('.empty') && thread.querySelector('.empty').remove();
    thread.appendChild(messageEl('user', text, current + '-m' + (c.msgs.length - 1)));
    composer.innerHTML = '';
    thread.scrollTop = thread.scrollHeight;
    renderSidebar();
    setTimeout(function () { streamAnswer(pick(text)); }, 450);
  }

  sendBtn.addEventListener('click', function () { if (!streaming) send(); });
  composer.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.isComposing) { e.preventDefault(); send(); }
  });
  composer.addEventListener('input', function () { if (!composer.innerText.trim()) composer.innerHTML = ''; });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    if (a.id === 'newchat') { e.preventDefault(); go(null, true); return; }
    var m = (a.getAttribute('href') || '').match(/\/c\/([\w-]+)$/);
    if (m && a.closest('#chatlist')) { e.preventDefault(); go(m[1], true); }
  });
  window.addEventListener('popstate', function () { go(chatIdFromPath(), false); });
  $('#reload').addEventListener('click', function () { DEMO.reload(); });
  DEMO.reload = function () {
    var url = new URL(location.href);
    url.pathname = BASE + 'index.html';
    if (current) url.searchParams.set('chat', current);
    location.href = url.toString();
  };

  // ---------- ChatGPT web API stand-ins ----------
  var realFetch = window.fetch.bind(window);
  var json = function (o) { return Promise.resolve(new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } })); };
  window.fetch = function (input, init) {
    init = init || {};
    var url = new URL(typeof input === 'string' ? input : input.url, location.href);
    var p = url.pathname;
    if (/\/api\/auth\/session$/.test(p)) return json({ accessToken: 'demo-token' });
    if (/\/backend-api\/conversations$/.test(p)) {
      var off = +url.searchParams.get('offset') || 0;
      var lim = +url.searchParams.get('limit') || 100;
      var all = Object.keys(CONVOS).filter(function (id) { return !CONVOS[id].hidden; }).sort(function (a, b) { return CONVOS[b].t - CONVOS[a].t; });
      var items = all.slice(off, off + lim).map(function (id) { return { id: id, title: CONVOS[id].title, update_time: CONVOS[id].t }; });
      return new Promise(function (r) { setTimeout(function () { r(json({ items: items, total: all.length })); }, 250); }).then(function (x) { return x; });
    }
    var m = p.match(/\/backend-api\/conversation\/([\w-]+)$/);
    if (m && CONVOS[m[1]]) {
      var c = CONVOS[m[1]];
      if ((init.method || 'GET').toUpperCase() === 'PATCH') {
        var body = JSON.parse(init.body || '{}');
        DEMO.patches.push({ id: m[1], body: body });
        if (body.is_archived || body.is_visible === false) c.hidden = true;
        if (body.title) c.title = body.title;
        renderSidebar();
        return json({ success: true });
      }
      var mapping = { root: { parent: null, message: null } };
      var prev = 'root';
      c.msgs.forEach(function (msg, i) {
        var tpl = document.createElement('div');
        tpl.innerHTML = msg[1];
        var text = msg[0] === 'user' ? msg[1] : tpl.innerText;
        mapping['n' + i] = { parent: prev, message: { author: { role: msg[0] }, content: { content_type: 'text', parts: [text] } } };
        prev = 'n' + i;
      });
      return json({ title: c.title, current_node: prev, mapping: mapping });
    }
    return realFetch(input, init);
  };

  // ---------- start ----------
  var params = new URLSearchParams(location.search);
  var SCENE_CHAT = { study: 'ccc-333', export: 'ccc-333', longchats: 'eee-555', rules: 'bbb-222' };
  var start = chatIdFromPath() || params.get('chat') || SCENE_CHAT[DEMO.scene] || 'aaa-111';
  if (params.get('chat')) { params.delete('chat'); QS = params.toString() ? '?' + params.toString() : ''; }
  DEMO.go = go;
  DEMO.setStart = function (id) { go(id, false); history.replaceState({}, '', pathFor(current)); };
  DEMO.send = send;
  history.replaceState({}, '', pathFor(start === 'new' ? null : start));
  go(start === 'new' ? null : start, false);
})();
