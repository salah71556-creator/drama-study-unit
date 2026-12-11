/* sheet-loader.js — opens one sheet, never the whole set.
   First open of a sheet: index.json (once) + that sheet's JSON + sheet.css/sheet.js (once each).
   Re-opening the same sheet: nothing leaves the device (localStorage). */
(function (global) {
  var BASE = (document.currentScript && document.currentScript.dataset.base) || './';
  var KEY = 'dsheet:v1:';
  var assetsReady = null, indexPromise = null;

  function withBase(p) { return BASE.replace(/\/$/, '') + '/' + p; }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('script ' + src)); };
      document.head.appendChild(s);
    });
  }

  function ensureAssets() {
    if (assetsReady) return assetsReady;
    if (!document.querySelector('link[data-sheets-css]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = withBase('sheet.css');
      l.setAttribute('data-sheets-css', '1');
      document.head.appendChild(l);
    }
    assetsReady = (global.SheetRender ? Promise.resolve() : loadScript(withBase('sheet.js')))
      .then(function () { if (!global.SheetRender) throw new Error('renderer missing'); });
    return assetsReady;
  }

  function cached(id) {
    try { var v = localStorage.getItem(KEY + id); return v ? JSON.parse(v) : null; }
    catch (e) { return null; }
  }

  function remember(id, data) {
    try { localStorage.setItem(KEY + id, JSON.stringify(data)); } catch (e) { /* quota or private mode */ }
  }

  function entryOf(id, list) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function fetchSheet(id) {
    return index().catch(function () { return []; }).then(function (list) {
      var e = entryOf(id, list) || {};
      var rev = e.v || '';
      var key = KEY + id + ':' + rev;
      var hit = cached(key);
      if (hit) return { sheet: hit, fromCache: true };
      return fetch(withBase('out/' + id + '.json') + (rev ? '?v=' + rev : ''), { cache: 'force-cache' })
        .then(function (r) { if (!r.ok) throw new Error('sheet ' + id + ' ' + r.status); return r.json(); })
        .then(function (d) { remember(key, d); return { sheet: d, fromCache: false }; });
    });
  }

  // index is small (~7 KB) and changes as sheets land: keep it for 10 minutes only
  var INDEX_TTL = 10 * 60 * 1000;
  function index() {
    if (!indexPromise) {
      var hit = null;
      try { hit = JSON.parse(localStorage.getItem(KEY + 'index') || 'null'); } catch (e) {}
      if (hit && hit.t && Date.now() - hit.t < INDEX_TTL) indexPromise = Promise.resolve(hit.d);
      else indexPromise = fetch(withBase('out/index.json'), { cache: 'no-cache' })
        .then(function (r) { return r.json(); })
        .then(function (d) { try { localStorage.setItem(KEY + 'index', JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} return d; });
    }
    return indexPromise;
  }

  function open(el, id) {
    return ensureAssets().then(function () { return fetchSheet(id); }).then(function (res) {
      el.innerHTML = global.SheetRender.renderSheet(res.sheet);
      return res;
    });
  }

  global.Sheets = { open: open, index: index, cached: cached };
})(window);
