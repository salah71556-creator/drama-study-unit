/* Account chip for the study site. Classic script, self-contained.
 *
 * Load it with a slot on the page:
 *   <div data-study-account></div>
 *   <link rel="stylesheet" href="auth/study-account.css">
 *   <script src="auth/firebase-config.js"></script>
 *   <script src="auth/study-account.js"></script>
 *
 * Signed out: one button and one short line. Signed in: one compact row
 * (initial, email, sync state) that opens a small sheet. If
 * firebase-config.js has no project in it, nothing renders at all.
 */
(function () {
  'use strict';
  if (window.StudyAccount) return;

  var BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  var sync = null;
  var mounts = [];
  var loaded = false;
  var sheet = null, scrim = null;
  var lastInfo = null;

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

  /* ------------------------------------------------------------- markup */

  var G_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-2.7-.4-3.9H24v7.1h12.1c-.2 1.8-1.5 4.5-4.3 6.3l6.6 5.1c3.9-3.6 6.7-8.9 6.7-14.6z"/>' +
    '<path fill="#34A853" d="M24 46c5.9 0 10.9-1.9 14.5-5.3l-6.9-5.4c-1.9 1.3-4.4 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-7.1 5.5C8 41.2 15.4 46 24 46z"/>' +
    '<path fill="#FBBC05" d="M11.5 28.4c-.5-1.4-.8-2.9-.8-4.4s.3-3 .8-4.4l-7.1-5.5C2.9 17.1 2 20.4 2 24s.9 6.9 2.4 9.9l7.1-5.5z"/>' +
    '<path fill="#EA4335" d="M24 10.5c3.2 0 6 1.1 8.2 3.1l5.9-5.9C34.9 4.2 29.9 2 24 2 15.4 2 8 6.8 4.4 14.1l7.1 5.5c1.8-5.3 6.7-9.1 12.5-9.1z"/></svg>';

  var ICON_SYNC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>';
  var ICON_OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/></svg>';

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

    // signed out: one button, one short line
    var out = el('div', 'acct__out');
    var cta = el('button', 'acct__cta');
    cta.type = 'button';
    cta.innerHTML = '<span class="acct__g">' + G_SVG + '</span><span>سجّل بجوجل</span>';
    var hint = el('p', 'acct__hint', 'تقدّمك يفضل معاك لو غيّرت الموبايل');
    out.appendChild(cta);
    out.appendChild(hint);

    // signed in: one compact row
    var row = el('button', 'acct__row');
    row.type = 'button';
    row.setAttribute('aria-haspopup', 'dialog');
    var av = el('span', 'acct__av');
    var mail = el('span', 'acct__mail');
    var state = el('span', 'acct__state');
    var dot = el('i', 'acct__dot');
    var word = el('span', 'acct__word');
    state.appendChild(dot);
    state.appendChild(word);
    row.appendChild(av);
    row.appendChild(mail);
    row.appendChild(state);

    host.appendChild(out);
    host.appendChild(row);

    cta.addEventListener('click', function () {
      if (cta.disabled) return;
      cta.disabled = true;
      sync.signIn().then(function () { cta.disabled = false; });
    });

    row.addEventListener('click', function () { openSheet(); });

    host.__parts = { out: out, cta: cta, hint: hint, row: row, av: av, mail: mail, dot: dot, word: word };
  }

  /* -------------------------------------------------------------- sheet */

  function buildSheet() {
    if (sheet) return;
    scrim = el('div', 'acct-scrim');
    scrim.hidden = true;

    sheet = el('div', 'acct-sheet');
    sheet.hidden = true;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'الحساب');

    var grip = el('div', 'acct-sheet__grip');

    var head = el('div', 'acct-sheet__head');
    var av = el('span', 'acct__av acct__av--lg');
    var who = el('div', 'acct-sheet__who');
    var name = el('p', 'acct-sheet__name');
    var mail = el('p', 'acct-sheet__mail');
    who.appendChild(name);
    who.appendChild(mail);
    var x = el('button', 'acct-sheet__x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق');
    head.appendChild(av);
    head.appendChild(who);
    head.appendChild(x);

    var st = el('p', 'acct-sheet__state');
    var dot = el('i', 'acct__dot');
    var stText = el('span');
    st.appendChild(dot);
    st.appendChild(stText);

    var rows = el('div', 'acct-sheet__rows');
    var syncRow = makeRow('زامن دلوقتي', ICON_SYNC);
    var outRow = makeRow('تسجيل الخروج', ICON_OUT);
    rows.appendChild(syncRow);
    rows.appendChild(outRow);

    sheet.appendChild(grip);
    sheet.appendChild(head);
    sheet.appendChild(st);
    sheet.appendChild(rows);
    document.body.appendChild(scrim);
    document.body.appendChild(sheet);

    sheet.__parts = { av: av, name: name, mail: mail, st: st, dot: dot, stText: stText, syncRow: syncRow, outRow: outRow };

    function close() {
      sheet.classList.remove('is-open');
      scrim.classList.remove('is-open');
      setTimeout(function () {
        if (!sheet.classList.contains('is-open')) { sheet.hidden = true; scrim.hidden = true; }
      }, 190);
    }

    x.addEventListener('click', close);
    scrim.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sheet.hidden) close();
    });
    syncRow.addEventListener('click', function () { sync.syncNow('manual'); });
    outRow.addEventListener('click', function () { sync.signOut().then(close); });

    sheet.__close = close;
  }

  function makeRow(label, icon) {
    var b = el('button', 'acct-row');
    b.type = 'button';
    var i = el('span', 'acct-row__i');
    i.innerHTML = icon;
    var t = el('span', 'acct-row__t', label);
    b.appendChild(i);
    b.appendChild(t);
    return b;
  }

  function openSheet() {
    buildSheet();
    scrim.hidden = false;
    sheet.hidden = false;
    paintSheet(lastInfo);
    // force a layout read so the slide-up transition still runs, without
    // depending on requestAnimationFrame (which some browsers throttle away)
    void sheet.offsetHeight;
    scrim.classList.add('is-open');
    sheet.classList.add('is-open');
  }

  /* -------------------------------------------------------------- paint */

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

  function relTime(ts) {
    if (!ts) return '';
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
    if (d === 1) return 'امبارح';
    return 'قبل ' + d + ' أيام';
  }

  function detailLine(info) {
    switch (info.status) {
      case 'ok': return info.lastSync ? 'متزامن · آخر مزامنة ' + relTime(info.lastSync) : 'متزامن';
      case 'syncing': return 'بيزامن دلوقتي…';
      case 'busy': return 'بيفتح جوجل…';
      case 'paused': return 'المزامنة واقفة · تقدّمك محفوظ على جهازك';
      case 'expired': return 'محتاج تدخل بجوجل تاني';
      case 'pending': return 'الحساب لسه بيتظبط';
      default: return '';
    }
  }

  function paint(info) {
    if (!info) return;
    lastInfo = info;
    for (var i = 0; i < mounts.length; i++) {
      var p = mounts[i].__parts;
      if (p) paintOne(mounts[i], p, info);
    }
    paintSheet(info);
  }

  function paintOne(host, p, info) {
    if (info.status === 'setup' || info.configured === false) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    var signedIn = !!info.email;
    p.out.hidden = signedIn;
    p.row.hidden = !signedIn;
    if (!signedIn) return;

    p.av.textContent = initialOf(info);
    p.mail.textContent = info.email || '';
    p.mail.title = info.email || '';
    var word = stateWord(info);
    p.word.textContent = word;
    p.dot.dataset.tone = stateTone(info);
    p.row.dataset.state = info.status;
    p.row.setAttribute('aria-label', 'الحساب: ' + (info.email || '') + ' · ' + word);
  }

  function paintSheet(info) {
    if (!sheet || sheet.hidden || !info) return;
    var p = sheet.__parts;
    p.av.textContent = initialOf(info);
    p.name.textContent = info.name || '';
    p.name.hidden = !info.name;
    p.mail.textContent = info.email || '';
    p.stText.textContent = detailLine(info);
    p.dot.dataset.tone = stateTone(info);
    p.st.dataset.tone = stateTone(info);
  }

  window.StudyAccount = { reload: renderAll };

  ready(function () {
    if (!window.StudySync && !(window.STUDY_FIREBASE_CONFIG && window.STUDY_FIREBASE_CONFIG.apiKey)) return;
    if (!slots().length) return;
    loadEngine().catch(function () { /* never break the page */ });
  });
})();
