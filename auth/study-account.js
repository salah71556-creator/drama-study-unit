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

  /* The owner's own accounts, under the S. Only a link he gave us is live;
     the rest stay visibly marked as missing instead of pointing nowhere. */
  var ICON = {"whatsapp": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", "instagram": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077", "facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", "telegram": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z", "x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"};
  var SOCIAL = [
    { id: 'whatsapp',  label: '\u0648\u0627\u062a\u0633\u0627\u0628', url: 'https://wa.me/201024206263' },
    { id: 'instagram', label: '\u0625\u0646\u0633\u062a\u062c\u0631\u0627\u0645', url: 'https://www.instagram.com/salaheldein.ahmed/' },
    { id: 'telegram',  label: '\u062a\u0644\u064a\u062c\u0631\u0627\u0645', url: 'https://t.me/salahEldeinAhmed' },
    { id: 'x',         label: '\u0625\u0643\u0633', url: 'https://x.com/salaheldeinah' }
  ];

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
        }).catch(function (e) { loaded = false; reject(e); });
      };
      s.onerror = function () { loaded = false; reject(new Error('engine failed to load')); };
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
    btn.hidden = false;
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
    /* المساحة محجوزة دايمًا، والوش بيتحسب من الحساب: حرف أو أيقونة، ومفيش حرف ثابت */
    ini.hidden = false;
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
    /* لوحة بيفتحها زرار: تقرا كـdialog، والمفتاح بيرجع لمكانه لما تتقفل */
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'القائمة الشخصية');

    /* رأس واحد: أفاتار + اسم + إيميل + ✕ في سطر واحد (56px) */
    var hd = el('div', 'acct-hd');
    hd.id = 'acctHead';
    var hdAv = el('div', 'avatar-large acct-hd-av');
    hdAv.id = 'acctHeadAv';
    var hdTx = el('div', 'acct-hd-t');
    var hdNm = el('strong', 'acct-hd-n');
    hdNm.id = 'acctHeadName';
    var hdEm = el('span', 'acct-hd-e');
    hdEm.id = 'acctHeadMail';
    hdTx.appendChild(hdNm);
    hdTx.appendChild(hdEm);
    var xBtn = el('button', 'acct-close', '\u2715');
    xBtn.type = 'button';
    xBtn.setAttribute('aria-label', '\u0625\u063a\u0644\u0627\u0642 \u0627\u0644\u0642\u0627\u0626\u0645\u0629');
    xBtn.addEventListener('click', close);
    hd.appendChild(hdAv);
    hd.appendChild(hdTx);
    hd.appendChild(xBtn);
    drawer.appendChild(hd);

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

    /* under the avatar: site settings, then his own accounts */
    drawer.appendChild(settingsRow());
    drawer.appendChild(divider(''));

    // the lesson the page is showing: it left the header, it lives here now
    var lessonEl = document.querySelector('.bk-lesson');
    var lesson = lessonEl ? lessonEl.textContent.replace(/\s+/g, ' ').trim() : '';
    if (lesson) {
      var lr = el('div', 'drawer-lesson', lesson);
      drawer.appendChild(lr);
      drawer.appendChild(divider(''));
    }

    drawer.appendChild(settingsPanel(t));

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
    /* الحالة الابتدائية هي «مش مربوط»: المحرّك هو اللي بيقلبها لو فيه حساب،
       عشان اللي مش مسجّل مايشوفش «تسجيل الخروج» و«زامن دلوقتي» قبل ما المحرّك يرد */
    syncRow.hidden = true;
    outRow.hidden = true;
    inRow.hidden = false;
    inRow.addEventListener('click', function () {
      if (sync) return sync.signIn();
      /* المحرّك لسه بيتحمّل: نستناه بدل ما الزرار يبقى ضغطة ميتة */
      loadEngine().then(function () { if (sync) sync.signIn(); }).catch(function () {});
    });
    footer.appendChild(syncRow);
    footer.appendChild(inRow);
    var hint = el('p', 'acct-hint', '\u0633\u062c\u0651\u0644 \u0628\u062c\u0648\u062c\u0644 \u0639\u0634\u0627\u0646 \u062a\u0642\u062f\u0645\u0643 \u064a\u062a\u0632\u0627\u0645\u0646 \u0628\u064a\u0646 \u0623\u062c\u0647\u0632\u062a\u0643\u060c \u0648\u062a\u0643\u0645\u0651\u0644 \u0645\u0646 \u062d\u064a\u062b \u0648\u0642\u0641\u062a \u0639\u0644\u0649 \u0623\u064a \u062c\u0647\u0627\u0632.');
    hint.id = 'acctHint';
    footer.appendChild(hint);
    footer.appendChild(outRow);
    drawer.appendChild(footer);
    drawer.appendChild(divider(''));
    drawer.appendChild(socialBlock());

    document.addEventListener('keydown', function (e) {
      if (!drawer || !drawer.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      /* مفتاح Tab بيلف جوه الدرج ما يخرجش منه ورا الباكدروب */
      var f = [].slice.call(drawer.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,[tabindex]:not([tabindex="-1"])'))
        .filter(function (n) { return n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    });

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    drawer.__parts = { avL: avL, name: nm, mail: em, state: st, syncRow: syncRow, outRow: outRow, inRow: inRow, close: xBtn };
  }

  /* the page's own settings, if it has any */
  function settingsApi() {
    var t = tools();
    if (t && t.settings) return t.settings;
    return null;
  }

  function settingsRow(jump) {
    var b = el('button', 'drawer-item acct-set-row');
    /* one gold stroke icon, the same weight as the social icons */
    b.innerHTML = '<svg class="set-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="3.1"/>' +
      '<path d="M19.1 14.6a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.1a1.65 1.65 0 0 0-1.08-1.5 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.1a1.65 1.65 0 0 0 1.5-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.1a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.1a1.65 1.65 0 0 0-1.51 1z"/></svg>' +
      '<span>\u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0645\u0648\u0642\u0639</span>';
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      if (jump) {                        /* the page already carries the panel */
        var t = document.querySelector(jump);
        if (t) {
          var panel = t.closest ? t.closest('.drawer-panel, .side-drawer') : null;
          if (panel) panel.scrollTop = Math.max(0, t.offsetTop - 18);
          else if (t.scrollIntoView) t.scrollIntoView({ block: 'start' });
          t.classList.add('acct-flash');
          setTimeout(function () { t.classList.remove('acct-flash'); }, 1400);
        }
        return;
      }
      var host = b.closest ? b.closest('.drawer-panel, .side-drawer') : null;
      var p = (host || document).querySelector('.acct-settings');
      if (!p) return;
      var open = p.hidden;
      p.hidden = !open;
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.classList.toggle('on', open);
      if (open && p.scrollIntoView) p.scrollIntoView({ block: 'nearest' });
    });
    return b;
  }

  /* the settings themselves: only the controls this page really has */
  function settingsPanel(t) {
    var api = settingsApi();
    var box = el('div', 'drawer-section acct-settings');
    box.hidden = true;

    if (!api) {
      box.appendChild(el('p', 'acct-note', '\u0627\u0644\u0635\u0641\u062d\u0629 \u062f\u064a \u0645\u0641\u064a\u0647\u0627\u0634 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0642\u0631\u0627\u0621\u0629. \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0645\u0648\u062c\u0648\u062f\u0629 \u062c\u0648\u0647 \u0635\u0641\u062d\u0627\u062a \u0627\u0644\u0645\u0648\u0627\u062f.'));
      return box;
    }

    if (api.dark && api.setDark) {
      var c1 = el('div', 'drawer-control');
      c1.appendChild(el('span', '', '\u{1F319} \u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u0644\u064a\u0644\u064a'));
      var tg = document.createElement('input');
      tg.type = 'checkbox';
      tg.className = 'toggle-switch';
      try { tg.checked = !!api.dark(); } catch (e) {}
      tg.addEventListener('change', function () {
        api.setDark(tg.checked);
        document.documentElement.classList.toggle('site-dark', !!tg.checked);
        document.body.classList.toggle('dark-mode', !!tg.checked);
      });
      c1.appendChild(tg);
      box.appendChild(c1);
    }

    if (api.fontStep) {
      var c2 = el('div', 'drawer-control');
      c2.appendChild(el('span', '', 'Aa \u062d\u062c\u0645 \u0627\u0644\u062e\u0637'));
      var bs = el('div', 'font-btns');
      var dec = el('button', '', '-A'); dec.type = 'button';
      var val = el('span', 'font-value', '');
      var inc = el('button', '', '+A'); inc.type = 'button';
      var names = { 'fs-sm': '\u0635\u063a\u064a\u0631', 'fs-md': '\u0645\u062a\u0648\u0633\u0637', 'fs-lg': '\u0643\u0628\u064a\u0631' };
      var paintFont = function () {
        var m = /\bfs-(sm|md|lg)\b/.exec(document.body.className || '');
        val.textContent = names[m ? 'fs-' + m[1] : 'fs-md'];
      };
      paintFont();
      dec.addEventListener('click', function () { api.fontStep(-1); setTimeout(paintFont, 120); });
      inc.addEventListener('click', function () { api.fontStep(1); setTimeout(paintFont, 120); });
      bs.appendChild(dec); bs.appendChild(val); bs.appendChild(inc);
      c2.appendChild(bs);
      box.appendChild(c2);
    }

    if (api.cycleLang) {
      var c3 = el('div', 'drawer-control');
      var lab = el('span', '', '\u{1F310} \u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0636: ' + (api.lang ? api.lang() : ''));
      c3.appendChild(lab);
      c3.appendChild(el('span', 'acct-chev', '\u2304'));
      c3.addEventListener('click', function () {
        api.cycleLang();
        lab.textContent = '\u{1F310} \u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0636: ' + (api.lang ? api.lang() : '');
      });
      box.appendChild(c3);
    }

    var flip = api.flip || (window.BookChrome && window.BookChrome.flip);
    var view = api.view || (window.BookChrome && window.BookChrome.view);
    if (flip) {
      var c4 = el('div', 'drawer-control');
      c4.appendChild(el('span', '', '\u{1F5BC} \u0635\u0648\u0631\u0629 / \u0646\u0635'));
      var mode = el('span', '', view && view() === 'img' ? '\u0635\u0648\u0631\u0629' : '\u0646\u0635');
      c4.appendChild(mode);
      c4.addEventListener('click', function () {
        flip();
        setTimeout(function () { mode.textContent = view && view() === 'img' ? '\u0635\u0648\u0631\u0629' : '\u0646\u0635'; }, 140);
      });
      box.appendChild(c4);
    }

    return box;
  }

  /* his accounts, with the official marks; a missing link says so */
  function socialBlock() {
    var wrap = el('div', 'acct-social');
    wrap.setAttribute('dir', 'rtl');
    wrap.appendChild(el('div', 'section-label', '\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627'));

    var row = el('div', 'acct-social-row');
    var note = el('p', 'acct-note acct-social-note', '');
    var missing = [];

    for (var i = 0; i < SOCIAL.length; i++) {
      (function (it) {
        var node;
        var svg = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + ICON[it.id] + '"/></svg>';
        if (it.url) {
          node = document.createElement('a');
          node.href = it.url;
          node.target = '_blank';
          node.rel = 'noopener';
          node.className = 'soc';
        } else {
          node = document.createElement('button');
          node.type = 'button';
          node.className = 'soc miss';
          missing.push(it.label);
          node.addEventListener('click', function () {
            note.textContent = it.label + ': \u0627\u0644\u0644\u064a\u0646\u0643 \u0644\u0633\u0647 \u0645\u0634 \u0645\u062a\u0633\u062c\u0644.';
            note.hidden = false;
          });
        }
        node.setAttribute('aria-label', it.label + (it.url ? '' : ' \u2014 \u0627\u0644\u0644\u064a\u0646\u0643 \u0646\u0627\u0642\u0635'));
        node.innerHTML = svg;
        row.appendChild(node);
      })(SOCIAL[i]);
    }

    wrap.appendChild(row);
    if (missing.length) {
      note.textContent = '\u0644\u064a\u0646\u0643 \u0646\u0627\u0642\u0635: ' + missing.join('\u060c ');
      wrap.appendChild(note);
    }
    return wrap;
  }

  /* the course drawer on the subject pages opens from the same S: it gets the
     same two blocks, and its settings row jumps to the panel it already has */
  function mountInto(host, jump) {
    if (!host || host.getAttribute('data-study-menu') === '1') return;
    host.setAttribute('data-study-menu', '1');
    host.appendChild(settingsRow(jump || null));
    if (!jump) host.appendChild(settingsPanel(tools()));
  }

  /* his own accounts sit under the study, never above it */
  function socialInto(host) {
    if (!host || host.getAttribute('data-study-social') === '1') return;
    host.setAttribute('data-study-social', '1');
    var wrap = el('div', 'acct-social-wrap');
    wrap.appendChild(divider(''));
    wrap.appendChild(socialBlock());
    host.appendChild(wrap);
    return wrap;
  }
  window.StudyMenu = { mount: mountInto, social: socialInto };

  /* the shelves are the site root, and BASE is this script's own folder, so the
     link lands on the root from any depth (a book page sits two levels down) */
  function goShelf() { location.href = new URL('../', BASE).href; }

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
    return b;                       // no × on any row: he cancelled it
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
    try { drawer.__parts.close.focus({ preventScroll: true }); } catch (e) {}
  }

  function close() {
    if (!drawer) return;
    var had = drawer.contains(document.activeElement);
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    document.documentElement.classList.remove('acct-drawer-open');
    if (had) {
      var back = (mounts[0] && mounts[0].__parts && mounts[0].__parts.btn) || null;
      try { if (back) back.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  var PERSON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.6" r="3.6"/><path d="M4.9 20c.9-3.6 3.7-5.6 7.1-5.6s6.2 2 7.1 5.6"/></svg>';
  function initialOf(i) {
    var s = String((i && (i.name || i.email)) || '').trim();
    return s ? s.charAt(0).toUpperCase() : '';
  }
  function paintFace(span, i) {
    if (!span) return;
    var ch = initialOf(i);
    if (ch) { span.textContent = ch; span.classList.remove('neutral'); }
    else { span.innerHTML = PERSON_ICON; span.classList.add('neutral'); }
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
      var hide = info.status === 'setup' || info.configured === false;
      if (p.always) hide = false;      // the book header always shows its circle
      mounts[i].hidden = hide;
      p.btn.hidden = hide;
      if (hide) continue;
      paintFace(p.ini, info);
      p.ini.hidden = false;
      p.btn.dataset.tone = toneOf(info);
      p.dot.dataset.tone = toneOf(info);
      p.btn.setAttribute('aria-label', 'القائمة الشخصية' + (info.email ? ': ' + info.email : ''));
    }
    if (!drawer) return;
    var prof = document.getElementById('drawerProfileBlock');
    if (prof) prof.hidden = true;          /* the head above replaced this block */
    var hN = document.getElementById('acctHeadName');
    var hE = document.getElementById('acctHeadMail');
    var hA = document.getElementById('acctHeadAv');
    if (hN) hN.textContent = info.name || (signedIn ? '' : '\u062d\u0633\u0627\u0628\u0643');
    if (hE) hE.textContent = signedIn ? (info.email || '') + (info.status ? ' \u00b7 ' + stateWord(info) : '') : stateWord(info);
    var hintEl = document.getElementById('acctHint');
    if (hintEl) hintEl.hidden = signedIn;   /* مسجّل: الرأس فيه البيانات، مفيش داعي للسطر */
    if (hA) paintFace(hA, info);
    var d = drawer.__parts;
    paintFace(d.avL, info);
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
    /* #acct من أي مكان (زرار «تسجيل الدخول» في شريط البوابة) بيفتح الدرج،
       حتى لو المحرّك كان محمّل خلاص واللينك اتغيّر من غير إعادة تحميل */
    window.addEventListener('hashchange', function () {
      if (location.hash === '#acct') open();
    });
    renderAll();          // the drawer's own rows must work even before the account answers
    if (!window.StudySync && !(window.STUDY_FIREBASE_CONFIG && window.STUDY_FIREBASE_CONFIG.apiKey)) return;
    loadEngine().catch(function () { /* never break the page */ });
  });
})();
