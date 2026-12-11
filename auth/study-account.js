/* Account avatar for the site's top bar. Classic script, self-contained.
 *
 * Load it with a slot on the page:
 *   <div data-study-account></div>
 *   <link rel="stylesheet" href="auth/study-account.css">
 *   <script src="auth/firebase-config.js"></script>
 *   <script src="auth/study-account.js"></script>
 *
 * The avatar is a link to auth/account.html, a page of its own: pressing back
 * returns to the shelf, nothing covers the grid. Signed out the bar shows
 * nothing here at all.
 */
(function () {
  'use strict';
  if (window.StudyAccount) return;

  var BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  var ACCOUNT_URL = BASE + 'account.html';
  var sync = null;
  var mounts = [];
  var loaded = false;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function slots() {
    return [].slice.call(document.querySelectorAll('[data-study-account]'));
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function loadEngine() {
    if (loaded) return Promise.resolve(sync);
    loaded = true;
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = BASE + 'study-sync.js';
      s.async = true;
      s.onload = function () {
        sync = window.StudySync;
        sync.loadCore().then(function () {
          sync.init();
          renderAll();
          sync.subscribe(paint);
          resolve(sync);
        }).catch(reject);
      };
      s.onerror = function () { reject(new Error('engine failed to load')); };
      document.head.appendChild(s);
    });
  }

  function renderAll() {
    mounts = slots();
    for (var i = 0; i < mounts.length; i++) render(mounts[i]);
  }

  function render(host) {
    if (host.dataset.studyAccountBuilt === '1') return;
    host.dataset.studyAccountBuilt = '1';
    host.innerHTML = '';
    host.className = 'acct';
    host.setAttribute('dir', 'rtl');

    // one round avatar: photo when there is one, initial otherwise
    var btn = el('a', 'acct-av');
    btn.href = ACCOUNT_URL;
    btn.hidden = true;
    var img = document.createElement('img');
    img.alt = '';
    img.hidden = true;
    var ini = el('span', 'acct-av__i');
    btn.appendChild(img);
    btn.appendChild(ini);
    host.appendChild(btn);

    host.__parts = { btn: btn, img: img, ini: ini };
  }

  function initialOf(info) {
    var s = (info.name || info.email || '?').trim();
    return s ? s.charAt(0).toUpperCase() : '?';
  }

  function stateWord(info) {
    switch (info.status) {
      case 'ok': return 'متزامن';
      case 'syncing': return 'بيزامن';
      case 'busy': return 'بيفتح';
      case 'paused': return 'موقوف';
      case 'expired': return 'دخول تاني';
      case 'pending': return 'لسه بيتظبط';
      default: return '';
    }
  }

  function stateTone(info) {
    switch (info.status) {
      case 'ok': return 'ok';
      case 'syncing':
      case 'busy': return 'busy';
      case 'paused':
      case 'expired':
      case 'pending': return 'warn';
      default: return 'idle';
    }
  }

  function paint(info) {
    if (!info) return;
    for (var i = 0; i < mounts.length; i++) {
      var p = mounts[i].__parts;
      if (p) paintOne(mounts[i], p, info);
    }
  }

  function paintOne(host, p, info) {
    if (info.status === 'setup' || info.configured === false) {
      host.hidden = true;
      return;
    }
    var signedIn = !!info.email;
    host.hidden = !signedIn;          // signed out: nothing in the bar at all
    p.btn.hidden = !signedIn;
    if (!signedIn) return;

    var photo = info.photo || '';
    if (photo) {
      p.img.src = photo;
      p.img.hidden = false;
      p.ini.hidden = true;
    } else {
      p.img.hidden = true;
      p.ini.hidden = false;
      p.ini.textContent = initialOf(info);
    }
    p.btn.dataset.tone = stateTone(info);
    p.btn.setAttribute('aria-label', 'الحساب: ' + (info.email || '') + ' · ' + stateWord(info));
  }

  window.StudyAccount = { reload: renderAll, url: ACCOUNT_URL };

  ready(function () {
    if (!window.StudySync && !(window.STUDY_FIREBASE_CONFIG && window.STUDY_FIREBASE_CONFIG.apiKey)) return;
    if (!slots().length) return;
    loadEngine().catch(function () { /* never break the page */ });
  });
})();
