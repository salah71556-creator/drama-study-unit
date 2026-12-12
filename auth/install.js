/* شريط «ثبّت التطبيق» على الموقع.
   بيظهر بس لما المتصفح يعلن إن التطبيق قابل للتثبيت (beforeinstallprompt)،
   وبيختفي بعد التثبيت أو لو الطالب قفله (٣٠ يوم). مفيش زرار بيعمل حاجة وهمية:
   الضغط بينده على نافذة التثبيت الحقيقية بتاعة المتصفح. */
(function () {
  'use strict';
  if (window.__instBar) return;
  window.__instBar = true;

  var KEY = 'install_dismissed_v1';
  /* الإخفاء بيتحفظ في مكانين: localStorage وكوكي. لو التخزين مليان (QuotaExceeded)
     أو المتصفح مانعه، setItem بيرمي والاخفاء كان بيضيع — فالشريط كان بيرجع في كل
     صفحة. الكوكي مساحتها منفصلة وبتفضل سنة، فالإخفاء بيفضل محفوظ. */
  var COOKIE = 'install_off';
  var deferred = null, bar = null;

  function cookieGet() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)install_off=(\d+)/);
      return m ? +m[1] : 0;
    } catch (e) { return 0; }
  }
  function cookieSet(t) {
    try { document.cookie = COOKIE + '=' + t + ';path=/;max-age=' + (400 * 24 * 3600) + ';SameSite=Lax'; } catch (e) {}
  }
  function remembered() {
    var t = 0;
    try { t = +localStorage.getItem(KEY) || 0; } catch (e) { t = 0; }
    if (!t) t = cookieGet();
    return t;
  }
  function remember() {
    var t = Date.now();
    try { localStorage.setItem(KEY, String(t)); } catch (e) {}
    cookieSet(t);
  }
  function dismissed() {
    var t = remembered();
    return !!t && (Date.now() - t) < 180 * 24 * 3600 * 1000;
  }
  function standalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
             window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function icon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11"/><path d="M8 10l4 4 4-4"/><path d="M5 19h14"/></svg>';
  }
  function build() {
    if (bar) return bar;
    bar = document.createElement('div');
    bar.className = 'inst-bar';
    bar.id = 'instBar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'تثبيت التطبيق');
    bar.innerHTML =
      '<span class="inst-ic">' + icon() + '</span>' +
      '<span class="inst-tx">ثبّت التطبيق<small>يفتح من الشاشة الرئيسية</small></span>' +
      '<button type="button" class="inst-go">تثبيت</button>' +
      '<button type="button" class="inst-x" aria-label="إغلاق">\u00d7</button>';
    document.body.appendChild(bar);
    bar.querySelector('.inst-x').addEventListener('click', function () {
      hide();
      remember();
    });
    bar.querySelector('.inst-go').addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (c) {
        if (c && c.outcome === 'accepted') { hide(); remember(); }
        /* لو قفل نافذة التثبيت بنفسه: مانرجعش نزن عليه في كل صفحة */
        else if (c && c.outcome === 'dismissed') remember();
        deferred = null;
      }).catch(function () {});
    });
    return bar;
  }
  /* الشريط بياخد مساحته في التخطيط: المحتوى بيتزح بقدر ارتفاعه بالظبط،
     والزح بيمشي مع نفس مدة الحركة عشان مفيش قفزة. */
  function reserve(on) {
    var h = on ? ((bar ? Math.round(bar.getBoundingClientRect().height) : 0) || 56) : 0;
    document.body.style.setProperty('--inst-h', h + 'px');
    document.body.classList.toggle('inst-on', !!on);
  }
  function show() {
    if (dismissed() || standalone()) return;
    build().classList.add('on');
    reserve(true);
  }
  function hide() { if (bar) bar.classList.remove('on'); reserve(false); }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    show();
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    hide();
    remember();
  });
  /* iOS Safari مابيديش beforeinstallprompt: بنقول الطريقة بس، من غير زرار وهمي */
  window.addEventListener('load', function () {
    setTimeout(function () {
      var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream;
      var safari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
      if (ios && safari && !standalone() && !dismissed()) {
        build();
        bar.querySelector('.inst-tx').innerHTML = 'ثبّت التطبيق<small>زر المشاركة ← إضافة إلى الشاشة الرئيسية</small>';
        bar.querySelector('.inst-go').style.display = 'none';
        bar.classList.add('on');
      }
    }, 1200);
  });
})();
