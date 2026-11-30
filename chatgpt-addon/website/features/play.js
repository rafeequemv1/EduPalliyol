/* Embeds the live, interactive demos on the features page.
   Each <div class="pg" data-scene="…" data-poster="…"> becomes a scaled frame
   running the real extension on a ChatGPT-style page, with Watch / Try it
   yourself / Restart, a caption per step and a full-screen link. The frame is
   created the first time its feature is shown, and only plays while visible. */
(function () {
  'use strict';
  var W = 1180;
  var H = 740;
  var SMALL = 640; // below this width the live demo opens full screen instead
  var boxes = [];

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  // The demo page sits next to this script, wherever the site is served from.
  var PG = new URL('playground/index.html', (document.currentScript && document.currentScript.src) || location.href).href;
  var url = function (scene, mode, fresh) { return PG + '?scene=' + scene + '&mode=' + mode + (fresh ? '&fresh=1' : ''); };

  function setup(box) {
    var scene = box.getAttribute('data-scene');
    var poster = box.getAttribute('data-poster');
    var s = { box: box, scene: scene, mode: 'watch', frame: null, visible: false, inView: false };
    box.innerHTML = '';

    var bar = el('div', 'pg-bar');
    var watch = el('button', 'pg-mode on', '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>Watch');
    var tryIt = el('button', 'pg-mode', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4.3 15a1.5 1.5 0 0 1 2.4-1.8L9 15.5"/></svg>Try it yourself');
    var reset = el('button', 'pg-icon', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>');
    var full = el('a', 'pg-full', 'Full screen <span aria-hidden="true">↗</span>');
    [watch, tryIt, reset].forEach(function (b) { b.type = 'button'; });
    reset.setAttribute('aria-label', 'Restart the demo');
    reset.title = 'Restart';
    full.target = '_blank';
    full.rel = 'noopener';
    full.href = url(scene, 'try', true);
    var live = el('span', 'pg-live', '<i></i>Live demo · the real extension');
    bar.append(watch, tryIt, reset, live, full);

    var stage = el('div', 'pg-stage');
    var scaler = el('div', 'pg-scaler');
    stage.appendChild(scaler);
    var cover = el('div', 'pg-cover', (poster ? '<img src="' + poster + '" alt="" loading="lazy">' : '') +
      '<a class="pg-open" target="_blank" rel="noopener" href="' + url(scene, 'try', true) + '">Open the live demo ↗</a>');
    stage.appendChild(cover);

    var cap = el('p', 'pg-cap', '<b></b><span>Loading the live demo…</span>');
    cap.setAttribute('aria-live', 'polite');
    var dots = el('span', 'pg-dots');

    var foot = el('div', 'pg-foot');
    foot.append(cap, dots);
    box.append(bar, stage, foot);
    Object.assign(s, { watch: watch, tryIt: tryIt, stage: stage, scaler: scaler, cover: cover, cap: cap, dots: dots });

    watch.onclick = function () { setMode(s, 'watch'); };
    tryIt.onclick = function () { setMode(s, 'try'); };
    reset.onclick = function () { send(s, { cmd: 'reset', mode: s.mode }); };

    new ResizeObserver(function () { fit(s); }).observe(stage);
    new IntersectionObserver(function (es) { s.inView = es[0].isIntersecting; tick(s); }, { threshold: 0.2 }).observe(stage);
    boxes.push(s);
    fit(s);
  }

  function fit(s) {
    var w = s.stage.clientWidth;
    if (!w) return;
    var small = w < SMALL;
    s.box.classList.toggle('is-small', small);
    var k = w / W;
    s.scaler.style.transform = 'scale(' + k + ')';
    s.stage.style.height = small ? '' : (H * k) + 'px';
  }

  function send(s, msg) {
    if (!s.frame || !s.frame.contentWindow) return;
    msg.source = 'epg-parent';
    s.frame.contentWindow.postMessage(msg, '*');
  }

  function setMode(s, mode) {
    s.mode = mode;
    s.watch.classList.toggle('on', mode === 'watch');
    s.tryIt.classList.toggle('on', mode === 'try');
    if (!s.frame) return load(s);
    send(s, { cmd: 'mode', mode: mode });
  }

  function load(s) {
    if (s.frame || s.box.classList.contains('is-small')) return;
    var f = document.createElement('iframe');
    f.title = 'Live demo of the 100xChatGPT extension';
    f.setAttribute('allow', 'clipboard-read; clipboard-write');
    f.width = W;
    f.height = H;
    f.src = url(s.scene, s.mode, true);
    s.scaler.appendChild(f);
    s.frame = f;
    s.box.classList.add('is-live');
  }

  // Load on first show; tell the demo whether it's visible so Watch mode pauses off screen.
  function tick(s) {
    var shown = s.inView && s.box.offsetParent !== null && !document.hidden;
    if (shown && !s.frame) load(s);
    if (shown !== s.visible) { s.visible = shown; send(s, { cmd: 'visible', v: shown }); }
  }
  setInterval(function () { boxes.forEach(tick); }, 400);
  document.addEventListener('visibilitychange', function () { boxes.forEach(tick); });

  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.source !== 'epg-demo') return;
    var s = boxes.filter(function (b) { return b.frame && b.frame.contentWindow === e.source; })[0];
    if (!s) return;
    if (m.type === 'ready') {
      s.visible = false; tick(s);
      s.mode = m.mode;
      s.watch.classList.toggle('on', m.mode === 'watch');
      s.tryIt.classList.toggle('on', m.mode === 'try');
      drawDots(s, m.n, -1);
    }
    if (m.type === 'step') {
      s.cap.querySelector('b').textContent = (m.i + 1) + '/' + m.n;
      s.cap.querySelector('span').textContent = m.say;
      drawDots(s, m.n, m.i);
    }
    if (m.type === 'done') {
      s.cap.querySelector('b').textContent = 'DONE';
      s.cap.querySelector('span').textContent = m.mode === 'watch' ? 'Now click “Try it yourself” — it\'s the real extension.' : 'Nicely done. Everything you clicked is the real extension.';
      drawDots(s, m.n, m.n);
    }
  });

  function drawDots(s, n, i) {
    var html = '';
    for (var j = 0; j < n; j++) html += '<i class="' + (j === i ? 'on' : j < i ? 'done' : '') + '"></i>';
    s.dots.innerHTML = html;
  }

  function init() { document.querySelectorAll('.pg[data-scene]').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
