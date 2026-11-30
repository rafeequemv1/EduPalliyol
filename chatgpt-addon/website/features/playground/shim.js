/* Lets the real extension code run on a normal web page for the live demo:
   a stand-in for chrome.storage / chrome.runtime that keeps data in this tab's
   sessionStorage (so a demo survives a reload), and canned answers for the
   source-check lookups the extension's background worker normally does. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var scene = params.get('scene') || 'free';
  var KEY = 'epg-demo:' + scene;
  window.EPG_DEMO = { scene: scene, key: KEY, mode: params.get('mode') || 'watch' };

  // ?fresh=1 (used by the features page) starts the demo from scratch.
  if (params.get('fresh')) {
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY + ':tour'); } catch (e) { /* ignore */ }
    params.delete('fresh');
    history.replaceState({}, '', location.pathname + (params.toString() ? '?' + params.toString() : ''));
  }

  var data;
  try { data = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
  if (!data) data = {};
  var changeListeners = [];
  var messageListeners = [];
  var clone = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  var persist = function () { try { sessionStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* full: keep in memory */ } };
  var fire = function (changes) {
    setTimeout(function () { changeListeners.forEach(function (fn) { try { fn(changes, 'local'); } catch (e) { console.error(e); } }); }, 0);
  };

  var local = {
    get: function (keys) {
      var out = {};
      if (keys == null) Object.keys(data).forEach(function (k) { out[k] = clone(data[k]); });
      else [].concat(keys).forEach(function (k) { if (k in data) out[k] = clone(data[k]); });
      return Promise.resolve(out);
    },
    set: function (obj) {
      var changes = {};
      Object.keys(obj).forEach(function (k) { changes[k] = { oldValue: data[k], newValue: clone(obj[k]) }; data[k] = clone(obj[k]); });
      persist();
      fire(changes);
      return Promise.resolve();
    },
    remove: function (keys) {
      var changes = {};
      [].concat(keys).forEach(function (k) { changes[k] = { oldValue: data[k] }; delete data[k]; });
      persist();
      fire(changes);
      return Promise.resolve();
    },
    clear: function () { data = {}; persist(); return Promise.resolve(); }
  };

  // Canned source-check results for the demo's references.
  var DOIS = {
    '10.1038/nrm1525': { title: 'The complex architecture of oxygenic photosynthesis', year: 2004 },
    '10.1042/ebc20160016': { title: 'Photosynthesis', year: 2016 }
  };
  function background(msg) {
    if (msg.type === 'crossref-doi') {
      var hit = DOIS[String(msg.doi).toLowerCase()];
      return hit ? { ok: true, data: hit } : { ok: true, data: null, registered: false };
    }
    if (msg.type === 'crossref-search') {
      var q = String(msg.query).toLowerCase();
      if (q.indexOf('oxygenic') >= 0) return { ok: true, items: [{ doi: '10.1038/nrm1525', title: 'The complex architecture of oxygenic photosynthesis', year: 2004 }] };
      return { ok: true, items: [{ doi: '10.1111/example', title: 'Leaf anatomy of rice cultivars in coastal Karnataka', year: 2011 }] };
    }
    return { ok: false, error: 'Not available in the demo' };
  }

  window.chrome = window.chrome || {};
  window.chrome.storage = { local: local, onChanged: { addListener: function (fn) { changeListeners.push(fn); } } };
  window.chrome.runtime = {
    id: 'demo',
    lastError: null,
    sendMessage: function (msg, cb) {
      var res = background(msg);
      setTimeout(function () { cb && cb(res); }, 350 + Math.random() * 350);
    },
    onMessage: { addListener: function (fn) { messageListeners.push(fn); } }
  };

  // Seed a scene's starting data once per tab (Reset clears it).
  window.EPG_DEMO.seed = function (obj) {
    if (data.__seeded) return false;
    Object.keys(obj).forEach(function (k) { data[k] = clone(obj[k]); });
    data.__seeded = true;
    persist();
    return true;
  };
  window.EPG_DEMO.reset = function () { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY + ':tour'); } catch (e) { /* ignore */ } };
})();
