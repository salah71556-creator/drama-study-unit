/* Account drawer for the study site. Classic script, self-contained.
 *
 * Load it with a slot in the top bar:
 *   <div data-study-account></div>
 *   <link rel="stylesheet" href="auth/study-account.css">
 *   <script src="auth/firebase-config.js"></script>
 *   <script src="auth/study-account.js"></script>
 *
 * The avatar button sits in the bar and opens the side drawer: profile block,
 * then the study-only sections when the page provides their handlers, then
 * زامن دلوقتي and تسجيل الخروج. Signed out, the bar shows no avatar and the
 * drawer shows the sign-in row only.
 */
(function () {
  'use strict';
  if (window.StudyAccount) return;

  var BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  var sync = null;
  var mounts = [];
  var loaded = false;
  var drawer = null, backdrop = null, built = false;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function slots() { return [].slice.call(document.querySelectorAll('[data-study-account]')); }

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
          if (location.hash === '#acct') open();
          resolve(sync);
        }).catch(reject);
      };
      s.onerror = function () { reject(new Error('engine failed to load')); };
      document.head.appendChild(s);
    });
  }

  /* The page can offer its own study tools and reading settings; when it does
     not, those sections are simply not shown. Nothing is invented here. */
  function tools() { return window.STUDY_TOOLS || null; }

  function renderAll() {
    mounts = slots();
    for (var i = 0; i < mounts.length; i++) render(mounts[i]);
    buildDrawer();
  }

  function render(host) {
    if (host.dataset.studyAccountBuilt === '1') return;
    host.dataset.studyAccountBuilt = '1';
    var always = (host.getAttribute('data-study-account') || '') === 'always';
    host.innerHTML = '';
    host.className = 'acct';
    host.setAttribute('dir', 'rtl');

    var btn = el('button', 'avatar-btn');
    btn.id = 'profileBtn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'القائمة الشخصية');
    btn.hidden = !always;
    var ini = el('span', 'avatar-btn__i');
    var img = document.createElement('img');
    img.alt = '';
    img.hidden = true;
    var dot = el('span', 'status-dot');
    btn.appendChild(ini);
    btn.appendChild(img);
    btn.appendChild(dot);
    host.appendChild(btn);

    btn.addEventListener('click', function () { toggle(); });
    if (always) { ini.textContent = 'S'; ini.hidden = false; }
    host.__parts = { btn: btn, ini: ini, img: img, dot: dot, always: always };
  }

  function buildDrawer() {
    if (built) return;
    built = true;

    backdrop = el('div', 'drawer-backdrop');
    backdrop.id = 'drawerBackdrop';
    backdrop.addEventListener('click', close);

    drawer = el('aside', 'side-drawer');
    drawer.id = 'sideDrawer';
    drawer.setAttribute('dir', 'rtl');

    var t = tools();

    // رفوف الكتب: one way back to the subjects, above the account block
    if (t) {
      drawer.appendChild(item('📚 رفوف الكتب', t.shelf || goShelf, true));
      drawer.appendChild(divider(''));
    }

    // profile block: right under رفوف الكتب
    var prof = el('div', 'drawer-profile');
    var avL = el('div', 'avatar-large');
    var info = el('div', 'profile-info');
    var nm = el('strong');
    var em = el('span');
    var st = el('small', 'sync-status');
    info.appendChild(nm);
    info.appendChild(em);
    info.appendChild(st);
    prof.appendChild(avL);
    prof.appendChild(info);
    prof.id = 'drawerProfileBlock';
    drawer.appendChild(prof);
    drawer.appendChild(divider(''));

    // the lesson the page is showing: it left the header, it lives here now
    var lessonEl = document.querySelector('.bk-lesson');
    var lesson = lessonEl ? lessonEl.textContent.replace(/\s+/g, ' ').trim() : '';
    if (lesson) {
      var lr = el('div', 'drawer-lesson', lesson);
      drawer.appendChild(lr);
      drawer.appendChild(divider(''));
    }

    // study tools: only when the page hands them over
    if (t) {
      var sec1 = el('div', 'drawer-section');
      sec1.appendChild(el('h3', 'section-label', 'أدوات الدراسة'));
      if (t.questions) sec1.appendChild(item('❓ الأسئلة', t.questions));
      if (t.index) sec1.appendChild(item('📑 الفهرس والشرح', t.index));
      if (t.mastery) sec1.appendChild(item('🎯 امتحن', t.mastery));
      if (t.words) sec1.appendChild(item('🔖 المفردات - كلماتي', t.words));
      if (t.original) sec1.appendChild(item('📄 الصفحة الأصلية', t.original));
      if (sec1.childNodes.length > 1) {
        drawer.appendChild(sec1);
        drawer.appendChild(divider(''));
      }
    }

    // reading settings: only when the page hands them over
    var set = t && t.settings;
    if (set) {
      var sec2 = el('div', 'drawer-section');
      sec2.appendChild(el('h3', 'section-label', 'إعدادات القراءة'));

      if (set.dark && set.setDark) {
      var c1 = el('div', 'drawer-control');
      c1.appendChild(el('span', '', '🌙 الوضع الليلي'));
      var toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.id = 'darkModeToggle';
      toggle.className = 'toggle-switch';
      toggle.checked = !!set.dark();
      toggle.addEventListener('change', function () { set.setDark(toggle.checked); });
      c1.appendChild(toggle);
      sec2.appendChild(c1);
      }

      /* صورة / نص: the book page's own view switch, here beside the reading settings */
      var flipFn = (set.flip) || (window.BookChrome && window.BookChrome.flip);
      var viewFn = (set.view) || (window.BookChrome && window.BookChrome.view);
      if (flipFn) {
        var c0 = el('div', 'drawer-control');
        c0.appendChild(el('span', '', '🖼 صورة / نص'));
        var mode = el('span', '', '');
        var word = function () {
          var v = viewFn ? viewFn() : 'img';
          return v === 'img' ? 'صورة' : 'نص';
        };
        mode.textContent = word();
        c0.appendChild(mode);
        c0.addEventListener('click', function () {
          close();
          flipFn();
          setTimeout(function () { mode.textContent = word(); }, 120);
        });
        sec2.appendChild(c0);
      }

      if (set.fontStep) {
      var c2 = el('div', 'drawer-control');
      c2.appendChild(el('span', '', 'Aa حجم الخط'));
      var btns = el('div', 'font-btns');
      var dec = el('button', '', '-A'); dec.type = 'button';
      var inc = el('button', '', '+A'); inc.type = 'button';
      dec.addEventListener('click', function () { set.fontStep(-1); });
      inc.addEventListener('click', function () { set.fontStep(1); });
      btns.appendChild(dec); btns.appendChild(inc);
      c2.appendChild(btns);
      sec2.appendChild(c2);
      }

      if (set.cycleLang) {
      var c3 = el('div', 'drawer-control');
      var langLabel = el('span', '', '🌐 اللغة: ' + (set.lang ? set.lang() : 'عربي'));
      c3.appendChild(langLabel);
      var chev = el('span', '', '⌄');
      c3.appendChild(chev);
      c3.addEventListener('click', function () {
        set.cycleLang();
        langLabel.textContent = '🌐 اللغة: ' + (set.lang ? set.lang() : '');
      });
      sec2.appendChild(c3);
      }

      drawer.appendChild(sec2);
      drawer.appendChild(divider(''));
    }

    // account rows
    var footer = el('div', 'drawer-footer');
    var syncRow = el('button', 'drawer-item', '🔄 زامن دلوقتي');
    syncRow.type = 'button';
    syncRow.addEventListener('click', function () { if (sync) sync.syncNow('manual'); });
    var outRow = el('button', 'drawer-item logout', '↪ تسجيل الخروج');
    outRow.type = 'button';
    outRow.addEventListener('click', function () { if (sync) sync.signOut().then(close); });
    var inRow = el('button', 'drawer-item', '↪ سجّل بجوجل');
    inRow.type = 'button';
    inRow.hidden = true;
    inRow.addEventListener('click', function () { if (sync) sync.signIn(); });
    footer.appendChild(syncRow);
    footer.appendChild(inRow);
    footer.appendChild(outRow);
    drawer.appendChild(footer);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) close();
    });

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    drawer.__parts = { avL: avL, name: nm, mail: em, state: st, syncRow: syncRow, outRow: outRow, inRow: inRow };
  }

  function goShelf() { location.href = new URL('../', location.href).href; }

  function divider(cls) {
    var hr = el('hr', 'drawer-divider' + (cls ? ' ' + cls : ''));
    return hr;
  }

  function item(label, fn, noX) {
    var b = el('button', 'drawer-item', label);
    b.type = 'button';
    b.addEventListener('click', function () {
      close();                       // never leave the drawer over a page we moved to
      try { fn(); } catch (e) {}
    });
    if (noX) return b;
    var x = el('span', 'row-x', '\u00d7');
    x.setAttribute('role', 'button');
    x.setAttribute('tabindex', '0');
    x.setAttribute('aria-label', 'إخفاء السطر');
    x.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var hidden = b.classList.toggle('row-hidden');
      x.textContent = hidden ? '\u21ba' : '\u00d7';
      x.setAttribute('aria-label', hidden ? 'إظهار السطر' : 'إخفاء السطر');
    });
    b.appendChild(x);
    return b;
  }

  function toggle() {
    if (!drawer) { open(); return; }
    if (drawer.classList.contains('open')) close();
    else open();
  }

  function open() {
    buildDrawer();
    paint(sync ? sync.status() : null);
    backdrop.classList.add('open');
    drawer.classList.add('open');
    document.documentElement.classList.add('acct-drawer-open');
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    document.documentElement.classList.remove('acct-drawer-open');
  }

  function initialOf(i, fallbackS) {
    var s = (i.name || i.email || '').trim();
    if (s) return s.charAt(0).toUpperCase();
    return fallbackS ? 'S' : '?';
  }

  function stateWord(i) {
    switch (i.status) {
      case 'ok': return 'متزامن' + (i.lastSync ? ' • آخر مزامنة ' + rel(i.lastSync) : '');
      case 'syncing': return 'بيزامن دلوقتي…';
      case 'busy': return 'بيفتح جوجل…';
      case 'paused': return 'المزامنة واقفة • محفوظ على جهازك';
      case 'expired': return 'محتاج تدخل بجوجل تاني';
      case 'pending': return 'الحساب لسه بيتظبط';
      case 'signedout': return 'الحساب مش مربوط';
      default: return '';
    }
  }

  function toneOf(i) {
    if (i.status === 'ok') return 'ok';
    if (i.status === 'paused' || i.status === 'expired' || i.status === 'pending') return 'warn';
    return 'idle';
  }

  function rel(ts) {
    var m = Math.floor(Math.max(0, Date.now() - ts) / 60000);
    if (m < 1) return 'دلوقتي';
    if (m === 1) return 'قبل دقيقة';
    if (m === 2) return 'قبل دقيقتين';
    if (m < 60) return 'قبل ' + m + ' دقايق';
    var h = Math.floor(m / 60);
    if (h === 1) return 'قبل ساعة';
    if (h === 2) return 'قبل ساعتين';
    if (h < 24) return 'قبل ' + h + ' ساعات';
    var d = Math.floor(h / 24);
    return d === 1 ? 'امبارح' : 'قبل ' + d + ' أيام';
  }

  function paint(info) {
    if (!info) return;
    var signedIn = !!info.email;
    for (var i = 0; i < mounts.length; i++) {
      var p = mounts[i].__parts;
      if (!p) continue;
      var hide = info.status === 'setup' || info.configured === false || !signedIn;
      if (p.always) hide = false;      // the book header always shows its circle
      mounts[i].hidden = hide;
      p.btn.hidden = hide;
      if (hide) continue;
      p.ini.textContent = initialOf(info, p.always);
      p.ini.hidden = false;
      p.btn.dataset.tone = toneOf(info);
      p.dot.dataset.tone = toneOf(info);
      p.btn.setAttribute('aria-label', 'القائمة الشخصية: ' + (info.email || ''));
    }
    if (!drawer) return;
    var prof = document.getElementById('drawerProfileBlock');
    if (prof) prof.hidden = signedIn;      /* signed in: no account block in the menu */
    var d = drawer.__parts;
    d.avL.textContent = initialOf(info, true);
    d.name.textContent = info.name || '';
    d.name.hidden = !info.name;
    d.mail.textContent = info.email || '';
    d.state.textContent = (signedIn ? '● ' : '') + stateWord(info);
    d.state.dataset.tone = toneOf(info);
    d.syncRow.hidden = !signedIn;
    d.outRow.hidden = !signedIn;
    d.inRow.hidden = signedIn;
  }

  window.StudyAccount = {
    reload: renderAll, open: open, close: close,
    /* the page's own Google sign-in, and whether it is already done */
    signIn: function () { if (sync && sync.signIn) { try { return sync.signIn(); } catch (e) {} } return null; },
    signedIn: function () { try { var i = sync && sync.status && sync.status(); return !!(i && i.email); } catch (e) { return false; } }
  };

  ready(function () {
    if (!slots().length) return;
    renderAll();          // the drawer's own rows must work even before the account answers
    if (!window.StudySync && !(window.STUDY_FIREBASE_CONFIG && window.STUDY_FIREBASE_CONFIG.apiKey)) return;
    loadEngine().catch(function () { /* never break the page */ });
  });
})();
