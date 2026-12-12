/* Locked material behind a signed-in account.
 *
 * The books, page images, videos, slides and audio left the public site repo
 * for a private one, and the study-books Worker hands them out only to a
 * signed-in account. This file gets that account's short signed token and puts
 * it on every request the pages make for that material, so the pages
 * themselves did not have to be rewritten: the image, iframe and media `src`
 * setters and window.fetch are wrapped instead.
 *
 * It does nothing at all unless it is switched on, either with ?gate=1 on the
 * page or window.STUDY_GATE_ENABLED = true before this file loads. That is how
 * the change is tested on the live site without touching a normal visit.
 *
 * Load it after auth/study-account.js on any page that shows material.
 */
(function () {
  'use strict';
  if (window.StudyGate) return;

  var ON = (function () {
    try { return window.STUDY_GATE_ENABLED === true || /[?&]gate=1\b/.test(location.search); } catch (e) { return false; }
  })();

  /* البوابة مقفولة = الملف ده مايعملش أي حاجة خالص. كان بيرجع قبل start() بس،
     بعد ما كان لافّ window.fetch — فأي طلب لملف محتوى أو للمساعد كان بيطلع
     شريط «سجّل دخولك» لطالب مش محتاج تسجيل، والباب مقفول. */
  if (!ON) return;

  /* the Worker that holds the files, and the assistant */
  var API = 'https://study-books-next.salah-study.workers.dev';
  var AI = 'https://study-ai-next.salah-study.workers.dev';
  var API_ORIGIN = (function () { try { return new URL(API).origin; } catch (e) { return ''; } })();
  var AI_ORIGIN = (function () { try { return new URL(AI).origin; } catch (e) { return ''; } })();
  var SITE_PATH = '/drama-study-unit/';
  var DIRS = ['books/pages/', 'books/files/', 'books/audio/', 'videos/files/', 'slides/files/', 'audio/files/'];   /* books/live/ مش هنا: صفحات القارئ كود، واللي بيتقفل هو الصور والنصوص جواها */
  var FILE_ROUTE = /^\/(books|videos|slides|audio)\/[a-f0-9]{8,40}(\/cover)?$/;
  var KEY = 'study-gate-token';
  var cache = null, pending = null, bar = null;

  function nowSec() { return Math.floor(Date.now() / 1000); }

  function relative(pathname) {
    var p = String(pathname || '');
    if (p.indexOf(SITE_PATH) === 0) p = p.slice(SITE_PATH.length);
    return p.replace(/^\/+/, '');
  }

  /* what a URL asks for, as {kind, path}, or null when it is not material */
  function locked(url) {
    try {
      var abs = new URL(String(url), location.href);
      if (abs.origin === location.origin) {
        var p = relative(abs.pathname);
        for (var i = 0; i < DIRS.length; i++) if (p.indexOf(DIRS[i]) === 0) return { kind: 'site', path: p, url: abs };
        return null;
      }
      if (API_ORIGIN && abs.origin === API_ORIGIN) {
        if (abs.pathname.indexOf('/f/') === 0) return { kind: 'worker', path: abs.pathname, url: abs };
        if (FILE_ROUTE.test(abs.pathname)) return { kind: 'worker', path: abs.pathname, url: abs };
      }
    } catch (e) {}
    return null;
  }

  function withToken(hit, t, inPath) {
    if (hit.kind === 'site') {
      return inPath
        ? API + '/f/t/' + encodeURIComponent(t) + '/' + hit.path
        : API + '/f/' + hit.path + '?t=' + encodeURIComponent(t);
    }
    hit.url.searchParams.set('t', t);
    return hit.url.toString();
  }

  function stored() {
    try {
      var j = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (j && j.t && j.e && j.e > nowSec() + 240) return j;
    } catch (e) {}
    return null;
  }

  function keep(token, exp) {
    cache = { t: token, e: exp };
    try { sessionStorage.setItem(KEY, JSON.stringify({ t: token, e: exp })); } catch (e) {}
  }

  function drop() {
    cache = null;
    try { sessionStorage.removeItem(KEY); } catch (e) {}
  }

  /* the account's Firebase ID token, from the site's own sign-in engine */
  function idToken(tries) {
    var s = window.StudySync;
    var got = (s && typeof s.idToken === 'function') ? Promise.resolve(s.idToken()).catch(function () { return null; }) : Promise.resolve(null);
    return got.then(function (t) {
      if (t) return t;
      if ((tries || 0) >= 3) return null;
      return new Promise(function (r) { setTimeout(r, 500); }).then(function () { return idToken((tries || 0) + 1); });
    });
  }

  function token() {
    if (cache && cache.e > nowSec() + 240) return Promise.resolve(cache.t);
    var j = stored();
    if (j) { cache = j; return Promise.resolve(j.t); }
    if (pending) return pending;
    pending = idToken(0).then(function (id) {
      if (!id) { pending = null; offerSignIn(); return null; }
      return fetch(API + '/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: id })
      }).then(function (r) {
        if (!r.ok) throw new Error('session ' + r.status);
        return r.json();
      }).then(function (j2) {
        pending = null;
        if (!j2 || !j2.token) { offerSignIn(); return null; }
        keep(j2.token, j2.exp);
        hideBar();
        return j2.token;
      });
    }).catch(function () {
      pending = null;
      offerSignIn();
      return null;
    });
    return pending;
  }

  /* ── the sign-in bar ───────────────────────────────────────────────────── */
  /* الشريط بياخد مساحته في التخطيط (مش بيغطي التنقل السفلي)، وبيقعد فوق
     التنقل مش فوقه، وله زرار إغلاق، ومابيظهرش على مشغل فيديو شغال. */
  var BAR_KEY = 'study-gate-bar-off';

  function barDismissed() {
    try { return sessionStorage.getItem(BAR_KEY) === '1'; } catch (e) { return false; }
  }
  function dismissBar() {
    try { sessionStorage.setItem(BAR_KEY, '1'); } catch (e) {}
    hideBar();
  }
  function tabbarH() {
    var t = document.getElementById('shTabbar');
    if (!t) return 0;
    var st = getComputedStyle(t);
    if (st.display === 'none' || st.visibility === 'hidden') return 0;
    if (t.classList.contains('hide')) return 0;
    return Math.round(t.getBoundingClientRect().height) || 0;
  }
  function videoOnScreen() {
    if (document.fullscreenElement) return true;
    var vs = document.querySelectorAll('video');
    for (var i = 0; i < vs.length; i++) {
      var r = vs[i].getBoundingClientRect();
      if (r.width > 120 && r.height > 80) {
        var st = getComputedStyle(vs[i]);
        if (st.display !== 'none' && st.visibility !== 'hidden') return true;
      }
    }
    return false;
  }
  var origPad = null;   /* the page's own bottom padding, put back when the bar goes */

  /* التنقل السفلي بيتعمل بعد الملف ده على صفحات المواد، فالشريط مايقيسهوش مرة
     واحدة وخلاص: بيتابع أي تغيير في مقاسه أو ظهوره، وإلا بيقعد على مكانه. */
  function watchTabbar() {
    var t = document.getElementById('shTabbar');
    if (!t) return false;
    if (!t.__gateWatch && window.ResizeObserver) {
      t.__gateWatch = 1;
      try { new ResizeObserver(function () { layoutBar(); }).observe(t); } catch (e) {}
    }
    return true;
  }
  function layoutBar() {
    if (!bar) return;
    var tb = tabbarH();
    bar.style.bottom = tb + 'px';
    var h = Math.round(bar.getBoundingClientRect().height) || 0;
    if (document.body) {
      if (origPad === null) origPad = document.body.style.paddingBottom;
      document.body.style.paddingBottom = (h + tb) + 'px';
    }
    document.documentElement.style.setProperty('--gate-bar-h', h + 'px');
  }
  /* الفريم مايعرضش واجهة بنفسه: بيطلب من الصفحة الأم تفتح درج الحساب
     (postMessage على نفس الأصل). */
  function inFrame() {
    try { return window.parent !== window; } catch (e) { return true; }
  }

  /* جوه فريم القارئ مفيش واجهة خالص: main.book-viewport عنده display:flex
     وflex-direction:row وflex-wrap:nowrap، فأي عنصر بنحطه بيتزنق جنب عمود النص
     (اتقاس: 185px والعمود 141px) وبيبوّظ الصفحة. الفريم بيطلب من الصفحة الأم
     بس، وهي عندها شريط جاهز بيقعد فوق التنقل السفلي + درج الحساب. */
  function frameNotice() {
    if (bar) return;
    bar = true;                      /* مرة واحدة بس، مش لكل صورة */
    try { parent.postMessage({ studyGate: 'signin' }, location.origin); } catch (e) {}
  }

  /* مسجّل ولا لأ؟ لو مسجّل والتوكن فشل، المشكلة نت مش تسجيل — والرسالة لازم تختلف */
  function signedIn() {
    try {
      var s = window.StudySync;
      var i = (s && s.status) ? s.status() : null;
      return !!(i && (i.email || i.uid));
    } catch (e) { return false; }
  }

  /* رسالة فشل واضحة بدل صفحة فاضية أو صور مكسورة */
  function offerOffline() {
    if (bar || !document.body) return;
    var wrap = document.createElement('div');
    wrap.setAttribute('data-study-gate', '');
    wrap.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:70;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 44px 10px 14px;background:#161a1f;color:#f4efe6;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;box-shadow:0 -6px 24px rgba(0,0,0,.25);direction:rtl';
    var words = document.createElement('span');
    words.textContent = 'مش قادرين نوصل للسيرفر. جرّب تاني.';
    var again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'حاول تاني';
    again.style.cssText = 'flex:0 0 auto;border:0;border-radius:999px;padding:8px 18px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:#e8c98a;color:#1a1a1a;font:inherit;font-weight:600;cursor:pointer';
    again.onclick = function () {
      drop();
      hideBar();
      token().then(function (t) { if (t) sweep(document); else offerOffline(); });
    };
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', 'اقفل الشريط');
    x.style.cssText = 'position:absolute;top:50%;left:4px;transform:translateY(-50%);width:44px;height:44px;border:0;padding:0;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center';
    var xo = document.createElement('span');
    xo.textContent = '✕';
    xo.style.cssText = 'display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.12);color:#f4efe6;font:16px/1 system-ui';
    x.appendChild(xo);
    x.onclick = function () { try { sessionStorage.setItem(BAR_KEY, '1'); } catch (e) {} hideBar(); };
    wrap.appendChild(x);
    wrap.appendChild(words);
    wrap.appendChild(again);
    document.body.appendChild(wrap);
    bar = wrap;
    layoutBar();
    window.addEventListener('resize', layoutBar);
  }

  function offerSignIn() {
    watchVideo();
    if (bar || !document.body) return;
    if (inFrame()) return frameNotice();
    if (barDismissed()) return;
    if (videoOnScreen()) return;   /* مش فوق المشغل */
    var wrap = document.createElement('div');
    wrap.setAttribute('data-study-gate', '');
    wrap.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:70;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 44px 10px 14px;background:#161a1f;color:#f4efe6;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;box-shadow:0 -6px 24px rgba(0,0,0,.25);direction:rtl';
    var words = document.createElement('span');
    words.textContent = 'الكتب والفيديوهات للمسجلين. سجّل دخولك.';
    var go = document.createElement('button');
    go.type = 'button';
    go.textContent = 'تسجيل الدخول';
    go.style.cssText = 'flex:0 0 auto;border:0;border-radius:999px;padding:8px 18px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;background:#e8c98a;color:#1a1a1a;font:inherit;font-weight:600;cursor:pointer';
    go.onclick = function () {
      try {
        if (window.StudyAccount && window.StudyAccount.open) return window.StudyAccount.open();
        if (window.StudySync && window.StudySync.signIn) return window.StudySync.signIn();
      } catch (e) {}
      location.href = SITE_PATH + '#acct';
    };
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', 'اقفل الشريط');
    /* ٤٤px منطقة لمس، والدايرة اللي بيشوفها المستخدم زي ما هي ٣٤px جواها */
    x.style.cssText = 'position:absolute;top:50%;left:4px;transform:translateY(-50%);width:44px;height:44px;border:0;padding:0;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center';
    var xo = document.createElement('span');
    xo.textContent = '✕';
    xo.style.cssText = 'display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.12);color:#f4efe6;font:16px/1 system-ui';
    x.appendChild(xo);
    x.onclick = dismissBar;
    wrap.appendChild(x);
    wrap.appendChild(words);
    wrap.appendChild(go);
    document.body.appendChild(wrap);
    bar = wrap;
    layoutBar();
    /* أول ١٠ ثواني: يلقط التنقل السفلي أول ما يتعمل */
    var tries = 0;
    var iv = setInterval(function () {
      if (!bar || watchTabbar() || ++tries > 40) { clearInterval(iv); layoutBar(); }
    }, 250);
    window.addEventListener('resize', layoutBar);
    window.addEventListener('orientationchange', layoutBar);
    setTimeout(layoutBar, 60);
  }

  /* فيديو شغال أو شاشة كاملة: الشريط بيسيب المكان فورًا */
  function watchVideo() {
    if (window.__gateVideoWatch) return;
    window.__gateVideoWatch = true;
    document.addEventListener('play', function (e) {
      var t = e.target;
      if (t && t.tagName === 'VIDEO') hideBar();
    }, true);
    document.addEventListener('fullscreenchange', function () {
      if (document.fullscreenElement) hideBar();
    }, false);
  }

  function hideBar() {
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    bar = null;
    if (document.body) document.body.style.paddingBottom = origPad || '';
    origPad = null;
    document.documentElement.style.removeProperty('--gate-bar-h');
  }

  /* ── the requests the pages make ───────────────────────────────────────── */
  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url);
      var hit = url ? locked(url) : null;
      if (hit) {
        return token().then(function (t) {
          if (!t) return origFetch.call(window, input, init);
          return origFetch.call(window, withToken(hit, t, false), init);
        });
      }
      var toAi = false;
      if (url) { try { toAi = new URL(url, location.href).origin === AI_ORIGIN; } catch (e) {} }
      if (toAi) {
        return token().then(function (t) {
          if (!t) { offerSignIn(); return origFetch.call(window, input, init); }
          var opts = {};
          if (init) for (var k in init) if (Object.prototype.hasOwnProperty.call(init, k)) opts[k] = init[k];
          var h = new Headers(opts.headers || (typeof input === 'string' ? undefined : input && input.headers) || undefined);
          h.set('Authorization', 'Bearer ' + t);
          opts.headers = h;
          return origFetch.call(window, input, opts);
        });
      }
    } catch (e) {}
    return origFetch.apply(window, arguments);
  };

  /* ── the elements that show it ─────────────────────────────────────────── */
  /* an iframe carries the token in its path, so the relative URLs inside it
     keep the token when they resolve */
  function wrapSrc(ctor, inPath) {
    if (!ctor || !ctor.prototype) return;
    var d = Object.getOwnPropertyDescriptor(ctor.prototype, 'src');
    if (!d || !d.set) return;
    try {
      Object.defineProperty(ctor.prototype, 'src', {
        configurable: true,
        enumerable: d.enumerable,
        get: d.get,
        set: function (v) {
          var self = this;
          var hit = locked(v);
          if (!hit) return d.set.call(self, v);
          /* العنصر ده اتغلّف: sweep مايعيدش يضبط src بتاعه، وإلا بيتحمّل مرتين
             (مرة من الرابط العام ومرة من الـWorker) */
          try { self.__gateHandled = 1; } catch (e) {}
          token().then(function (t) {
            if (!t) return d.set.call(self, v);
            d.set.call(self, withToken(hit, t, inPath && hit.kind === 'site'));
          }).catch(function () { d.set.call(self, v); });
        }
      });
    } catch (e) {}
  }

  /* markup that was parsed before this file ran never went through a setter */
  function sweep(root) {
    var list = (root || document).querySelectorAll('img,iframe,video,audio,source');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.__gateHandled) continue;
      var raw = el.getAttribute('src');
      if (!raw) continue;
      if (!locked(raw)) continue;
      try { el.__gateHandled = 1; } catch (e) {}
      try { el.src = raw; } catch (e) {}
    }
  }

  function start() {
    wrapSrc(window.HTMLImageElement, false);
    wrapSrc(window.HTMLIFrameElement, true);
    wrapSrc(window.HTMLMediaElement, false);
    wrapSrc(window.HTMLSourceElement, false);
    sweep(document);
    try {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          /* العنصر اللي اتضاف بس، مش الصفحة كلها: sweep على document مع كل
             تغيير كان بيعيد فحص كل صورة وفريم في الصفحة */
          for (var j = 0; j < added.length; j++) if (added[j].nodeType === 1) sweep(added[j]);
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
    /* فريم القارئ بيطلب من الصفحة الأم تفتح درج الحساب */
    try {
      window.addEventListener('message', function (e) {
        if (!e || e.origin !== location.origin) return;
        if (!e.data || e.data.studyGate !== 'signin') return;
        try {
          /* مسجّل ومش لاقي توكن = مشكلة نت، مش تسجيل */
          if (signedIn()) { offerOffline(); return; }
          /* درج المادة هو اللي بيفتح على صفحات المواد؛ درج الحساب العام مخفي
             هناك (#sideDrawer{display:none} في course-drawer.css) */
          if (window.StudyDrawer && window.StudyDrawer.open) window.StudyDrawer.open();
          else if (window.StudyAccount && window.StudyAccount.open) window.StudyAccount.open();
        } catch (err) {}
      });
    } catch (e) {}
    /* a fresh sign-in changes the token: fetch a new one and re-run the page's
       locked pieces */
    try {
      if (window.StudySync && window.StudySync.on) {
        window.StudySync.on(function (s) {
          var signed = !!(s && (s.uid || s.email || s.state === 'ok'));
          drop();
          if (!signed) return;
          token().then(function (t) { if (t) { hideBar(); sweep(document); } });
        });
      }
    } catch (e) {}
  }

  if (!ON) return;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.StudyGate = {
    on: true,
    token: token,
    url: function (path) { return token().then(function (t) { return t ? API + '/f/' + String(path).replace(/^\/+/, '') + '?t=' + encodeURIComponent(t) : null; }); },
    signedIn: function () { return !!cache; },
    reset: drop
  };
})();
