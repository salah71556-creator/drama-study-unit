/* Account card for the study site. Classic script, self-contained.
 *
 * Load it with a slot on the page:
 *   <div data-study-account></div>
 *   <link rel="stylesheet" href="auth/study-account.css">
 *   <script src="auth/firebase-config.js"></script>
 *   <script src="auth/study-account.js"></script>
 *
 * If firebase-config.js has no project in it yet, this file renders nothing
 * and loads nothing else. No card, no request to Google, no storage writes.
 */
(function () {
  'use strict';
  if (window.StudyAccount) return;

  var BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  var sync = null;
  var mounts = [];
  var loaded = false;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function slots() {
    var found = [].slice.call(document.querySelectorAll('[data-study-account]'));
    return found;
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
          sync.subscribe(function (info) { paint(info); });
          resolve(sync);
        }).catch(reject);
      };
      s.onerror = function () { reject(new Error('engine failed to load')); };
      document.head.appendChild(s);
    });
  }

  /* ------------------------------------------------------------- markup */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderAll() {
    mounts = slots();
    for (var i = 0; i < mounts.length; i++) render(mounts[i]);
  }

  function render(host) {
    if (host.dataset.studyAccountBuilt === '1') return;
    host.dataset.studyAccountBuilt = '1';
    host.innerHTML = '';
    host.classList.add('acct');
    host.setAttribute('dir', 'rtl');

    var row = el('div', 'acct__row');
    var who = el('div', 'acct__who');
    var title = el('p', 'acct__title', 'تقدّمك معاك على كل جهاز');
    var sub = el('p', 'acct__sub', 'سجّل بجوجل، وتقدّمك وتظليلاتك يفضلوا معاك لو غيّرت الموبايل. الموقع شغال عادي من غير حساب.');
    who.appendChild(title);
    who.appendChild(sub);

    var actions = el('div', 'acct__actions');
    var btn = el('button', 'acct__btn', 'سجّل بجوجل');
    btn.type = 'button';
    actions.appendChild(btn);
    row.appendChild(who);
    row.appendChild(actions);

    var status = el('p', 'acct__status');

    var extra = el('div', 'acct__extra');
    extra.hidden = true;

    host.appendChild(row);
    host.appendChild(status);
    host.appendChild(extra);

    btn.addEventListener('click', function () {
      btn.disabled = true;
      var run = sync.status().status === 'signedout' || sync.status().status === 'expired'
        ? sync.signIn()
        : sync.syncNow('manual');
      run.then(function () { btn.disabled = false; });
    });

    host.__parts = { btn: btn, title: title, sub: sub, status: status, extra: extra, actions: actions };
    paint(sync ? sync.status() : { status: 'init', configured: false });
  }

  function relTime(ts) {
    if (!ts) return '';
    var diff = Math.max(0, Date.now() - ts);
    var m = Math.floor(diff / 60000);
    if (m < 1) return 'دلوقتي';
    if (m === 1) return 'قبل دقيقة';
    if (m === 2) return 'قبل دقيقتين';
    if (m < 60) return 'قبل ' + m + ' دقايق';
    var h = Math.floor(m / 60);
    if (h === 1) return 'قبل ساعة';
    if (h === 2) return 'قبل ساعتين';
    if (h < 24) return 'قبل ' + h + ' ساعات';
    var d = Math.floor(h / 24);
    if (d === 1) return 'امبارح';
    return 'قبل ' + d + ' أيام';
  }

  function paint(info) {
    if (!info) return;
    for (var i = 0; i < mounts.length; i++) {
      var p = mounts[i].__parts;
      if (!p) continue;
      paintOne(p, info);
    }
  }

  function paintOne(p, info) {
    var signedIn = !!info.email;
    p.btn.hidden = signedIn;
    p.btn.textContent = 'سجّل بجوجل';
    p.title.textContent = signedIn ? 'تقدّمك محفوظ على حسابك' : 'تقدّمك معاك على كل جهاز';
    p.sub.textContent = signedIn
      ? (info.email || '')
      : 'سجّل بجوجل، وتقدّمك وتظليلاتك يفضلوا معاك لو غيّرت الموبايل. الموقع شغال عادي من غير حساب.';
    p.sub.hidden = !p.sub.textContent;

    p.extra.innerHTML = '';
    p.extra.hidden = true;

    if (signedIn) {
      var bar = el('div', 'acct__bar');
      var again = el('button', 'acct__link', 'زامن دلوقتي');
      again.type = 'button';
      again.addEventListener('click', function () { sync.syncNow('manual'); });
      var out = el('button', 'acct__link', 'تسجيل الخروج');
      out.type = 'button';
      out.addEventListener('click', function () { sync.signOut(); });
      bar.appendChild(again);
      bar.appendChild(out);
      p.extra.appendChild(bar);
      p.extra.hidden = false;
    }

    var text = '';
    var tone = 'idle';
    switch (info.status) {
      case 'init':
        text = '';
        break;
      case 'setup':
        text = '';
        break;
      case 'signedout':
        text = 'الحساب مش مربوط. تقدّمك محفوظ على الجهاز ده بس.';
        break;
      case 'syncing':
        text = 'بيزامن…';
        tone = 'busy';
        break;
      case 'ok':
        text = info.lastSync ? 'آخر مزامنة: ' + relTime(info.lastSync) : 'جاهز للمزامنة';
        tone = 'ok';
        break;
      case 'busy':
        text = 'بيفتح جوجل…';
        tone = 'busy';
        break;
      case 'paused':
        text = 'المزامنة واقفة دلوقتي. كل حاجة محفوظة على جهازك، وهنحاول تاني لوحدنا.';
        tone = 'warn';
        break;
      case 'expired':
        text = 'محتاج تدخل بجوجل تاني عشان المزامنة ترجع.';
        tone = 'warn';
        break;
      case 'pending':
        text = 'الحساب لسه بيتظبط من ناحية جوجل. جرّب تاني بعد شوية، وتقدّمك محفوظ على جهازك.';
        tone = 'warn';
        break;
      default:
        text = '';
    }

    if (info.status === 'setup') {
      // Not set up yet: the card must not exist at all.
      p.status.textContent = '';
      p.status.hidden = true;
      var host = p.status.parentNode;
      if (host) host.hidden = true;
      return;
    }
    p.status.textContent = text;
    p.status.hidden = !text;
    p.status.dataset.tone = tone;
    if (info.code) p.status.dataset.code = info.code;
    var h = p.status.parentNode;
    if (h) h.hidden = false;
  }

  window.StudyAccount = { reload: renderAll };

  ready(function () {
    if (!window.StudySync && !(window.STUDY_FIREBASE_CONFIG && window.STUDY_FIREBASE_CONFIG.apiKey)) return;
    if (!slots().length) return;
    loadEngine().catch(function () { /* never break the page */ });
  });
})();
