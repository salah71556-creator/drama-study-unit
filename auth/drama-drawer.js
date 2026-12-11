/* Drama only: his course drawer, wired to the book that is actually on the
   page. Every row below lands somewhere real inside the book file — the course
   map, the question bank, the four quizzes, the glossary, the unassigned units
   — and the reading settings drive the book's own theme, language and font
   controls. Nothing in the book file is edited: its controls are clicked. */
(function () {
  var DRW = null, BD = null, ready = false;

  function book() {
    var f = document.getElementById('bkLiveBook');
    if (!f) return null;
    try { return f.contentDocument || (f.contentWindow && f.contentWindow.document); } catch (e) { return null; }
  }
  function bookWin() {
    var f = document.getElementById('bkLiveBook');
    try { return f ? f.contentWindow : null; } catch (e) { return null; }
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* ── the book, through its own controls ─────────────────────────────── */
  function clickIn(id) {
    var d = book();
    var e = d && d.getElementById(id);
    if (!e) return false;
    e.click();
    return true;
  }
  function goPage(n) {
    var d = book();
    if (!d) return false;
    var item = d.querySelector('#tocMenu .menu-item[data-page="' + n + '"]');
    if (item) { item.click(); return true; }          /* his own TOC jumps and leaves any other view */
    var sel = d.getElementById('pageSelect');
    if (sel) {
      sel.value = String(n);
      var w = bookWin();
      sel.dispatchEvent(new (w && w.Event || Event)('change'));
      return true;
    }
    return false;
  }
  function setLang(mode) {
    var d = book();
    var b = d && d.querySelector('#langMenu .menu-item[data-lang="' + mode + '"]');
    if (b) { b.click(); return true; }
    return false;
  }
  function bookState() {
    var d = book();
    if (!d) return { dark: false, lang: 'ar-only' };
    var dark = d.body.classList.contains('dark-mode');
    var on = d.querySelector('#langMenu .menu-item.active');
    return { dark: dark, lang: on ? on.getAttribute('data-lang') : 'ar-only' };
  }
  function accountRow(word) {
    var rows = document.querySelectorAll('#sideDrawer .drawer-item');
    for (var i = 0; i < rows.length; i++) if (rows[i].textContent.indexOf(word) >= 0) { rows[i].click(); return true; }
    return false;
  }

  /* ── the book's own top bar steps aside ─────────────────────────────── */
  function clearBookBar() {
    var d = book();
    if (!d || !d.body || d.documentElement.getAttribute('data-drama-clean') === '1') return;
    var w = bookWin(), vw = d.documentElement.clientWidth;
    var all = d.body.querySelectorAll('*'), bars = [], i, e, cs, r;
    for (i = 0; i < all.length; i++) {
      e = all[i]; cs = w.getComputedStyle(e); r = e.getBoundingClientRect();
      if (cs.position === 'fixed' && r.top <= 2 && r.height > 0 && r.height < 140 && r.width >= vw * 0.7) bars.push({ el: e, h: Math.round(r.height) });
    }
    if (!bars.length) return;
    var h = 0;
    for (i = 0; i < bars.length; i++) h = Math.max(h, bars[i].h);
    for (i = 0; i < bars.length; i++) bars[i].el.style.display = 'none';
    for (i = 0; i < all.length; i++) {
      e = all[i]; cs = w.getComputedStyle(e);
      if (cs.position === 'fixed' && Math.abs(parseFloat(cs.top) - h) < 2) e.style.top = '0px';
    }
    d.documentElement.setAttribute('data-drama-clean', '1');
  }

  /* the two marks, in their own colours */
  var IG_PATH = 'M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63c-.79.3-1.46.72-2.12 1.38C1.36 2.68.94 3.35.63 4.14.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.3.79.72 1.46 1.38 2.12.66.66 1.33 1.08 2.12 1.38.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56.79-.3 1.46-.72 2.12-1.38.66-.66 1.08-1.33 1.38-2.12.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91-.3-.79-.72-1.46-1.38-2.12C21.32 1.36 20.65.94 19.86.63 19.1.33 18.22.13 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.85-10.4a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z';
  var WA_PATH = 'M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.004c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01zm-7.01 15.24h-.003a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23a8.2 8.2 0 0 1 8.23 8.24c0 4.54-3.7 8.23-8.24 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z';

  /* ── one switch for the two contact rows ──────────────────────────────
     true  : the mark, then the row's own words (as the mock-up has them)
     false : the mark alone, nothing written beside it                     */
  var CONTACT_LABEL = false;

  function contactRow(brand, label, href, path) {
    var a = el('a', 'nav-item contact-nav');
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', label);
    var b = el('span', 'contact-brand ' + brand);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="' + path + '"/></svg>';
    a.appendChild(b);
    if (CONTACT_LABEL) a.appendChild(el('span', 'contact-label', label));
    return a;
  }


  /* ── the page's own bar: picker in the middle, menu, bell, account ──── */
  function accountName() {
    try {
      var s = window.StudySync && window.StudySync.status && window.StudySync.status();
      if (s && s.name) return s.name;
      if (s && s.email) return String(s.email).split('@')[0];
    } catch (e) {}
    try { if (window.StudyAccount && !window.StudyAccount.signedIn()) return 'حسابك'; } catch (e) {}
    return 'حسابك';
  }
  function initial(name) {
    var t = String(name || '').trim();
    return t ? t.charAt(0) : 'S';
  }

  function buildBar() {
    var h = document.querySelector('.bk-header');
    if (!h || document.getElementById('dramaBar')) return;
    var i, kids = h.children;
    for (i = 0; i < kids.length; i++) kids[i].style.display = 'none';

    var wrap = el('div', 'drama-bar');
    wrap.id = 'dramaBar';

    var menu = el('button', 'drama-icon-btn drama-menu-btn', '\u22EE');
    menu.type = 'button';
    menu.id = 'dramaMenuBtn';
    menu.setAttribute('aria-label', 'القائمة');
    menu.addEventListener('click', function () { open(); });

    var pick = el('button', 'drama-picker');
    pick.type = 'button';
    pick.id = 'dramaPickerBtn';
    pick.innerHTML = '<span>اختر الوحدة أو الفصل</span><span class="caret">\u02C7</span>';
    pick.addEventListener('click', openPicker);

    var acts = el('div', 'drama-acts');
    var bell = el('button', 'drama-icon-btn');
    bell.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5 5 0 0 0-5 5v3.2c0 .6-.2 1.2-.6 1.7L5 15h14l-1.4-2.1c-.4-.5-.6-1.1-.6-1.7V8a5 5 0 0 0-5-5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 18a2.4 2.4 0 0 0 4.8 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    bell.type = 'button';
    bell.id = 'dramaBellBtn';
    bell.setAttribute('aria-label', 'الإشعارات');
    bell.addEventListener('click', function () { toast('مفيش إشعارات جديدة'); });
    var av = el('button', 'drama-avatar');
    av.type = 'button';
    av.id = 'dramaAvatarBtn';
    av.setAttribute('aria-label', 'الحساب');
    var ini = el('span', 'ini', 'S');
    ini.id = 'dramaAvatarIni';
    ini.style.lineHeight = '1';
    av.appendChild(ini);
    av.appendChild(el('span', 'dot'));
    av.addEventListener('click', function () { open(); });
    acts.appendChild(bell); acts.appendChild(av);

    wrap.appendChild(menu); wrap.appendChild(pick); wrap.appendChild(acts);
    h.appendChild(wrap);

    var nm = accountName();
    ini.textContent = initial(nm);
    var nmEl = document.getElementById('drama-user-name');
    if (nmEl) nmEl.textContent = nm;
  }

  function toast(text) {
    var t = document.getElementById('dramaToast');
    if (!t) {
      t = el('div', 'drama-toast');
      t.id = 'dramaToast';
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(t.__t);
    t.__t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  /* the picker: the book's own table of contents, grouped as it is */
  function openPicker() {
    var d = book();
    if (!d) return;
    var sheet = document.getElementById('dramaPicker');
    if (sheet) { sheet.classList.add('open'); return; }
    sheet = el('div', 'drama-sheet');
    sheet.id = 'dramaPicker';
    var card = el('div', 'drama-sheet-card');
    var hd = el('div', 'drama-sheet-hd');
    hd.appendChild(el('strong', '', 'اختر الوحدة أو الفصل'));
    var x = el('button', 'drama-sheet-x', '\u2715');
    x.type = 'button';
    x.addEventListener('click', function () { sheet.classList.remove('open'); });
    hd.appendChild(x);
    card.appendChild(hd);
    var list = el('div', 'drama-sheet-list');
    var nodes = d.querySelectorAll('#tocMenu .toc-group-header, #tocMenu .menu-item[data-page]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.classList.contains('toc-group-header')) {
        list.appendChild(el('div', 'drama-sheet-group', n.textContent));
      } else {
        var b = el('button', 'drama-sheet-row');
        b.type = 'button';
        b.textContent = (n.querySelector('span') ? n.querySelector('span').textContent : n.textContent);
        (function (page) {
          b.addEventListener('click', function () { goPage(page); sheet.classList.remove('open'); });
        })(parseInt(n.getAttribute('data-page'), 10));
        list.appendChild(b);
      }
    }
    card.appendChild(list);
    sheet.appendChild(card);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.classList.remove('open'); });
    document.body.appendChild(sheet);
    sheet.classList.add('open');
  }

  /* ── the panel ──────────────────────────────────────────────────────── */
  function section(title, rows) {
    var sec = el('div', 'drawer-section');
    sec.appendChild(el('div', 'section-label', title));
    rows.forEach(function (r) { sec.appendChild(r); });
    return sec;
  }
  function nav(label, opts) {
    opts = opts || {};
    var tag = opts.href ? 'a' : 'button';
    var b = el(tag, 'nav-item' + (opts.muted ? ' muted' : ''), label);
    if (opts.href) { b.href = opts.href; b.target = '_blank'; b.rel = 'noopener'; }
    else b.type = 'button';
    if (opts.arrow) { var a = el('span', 'arrow', '\u203A'); b.appendChild(a); }
    if (opts.badge) b.appendChild(el('span', 'badge-count', opts.badge));
    if (opts.act) b.addEventListener('click', function () { opts.act(b); });
    return b;
  }

  function build() {
    if (DRW) return;
    DRW = el('aside', 'drawer-panel');
    DRW.id = 'drama-drawer';
    DRW.setAttribute('dir', 'rtl');
    DRW.setAttribute('aria-label', 'قائمة مادة الدراما');

    var x = el('button', 'drama-close', '\u2715');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق القائمة');
    x.addEventListener('click', close);
    DRW.appendChild(x);

    var hd = el('div', 'drawer-header');
    var av = el('div', 'avatar-circle', 'S');
    av.id = 'dramaDrawerInitial';
    hd.appendChild(av);
    var meta = el('div', 'user-meta');
    var nm = el('strong', 'user-name', '');
    nm.id = 'drama-user-name';
    meta.appendChild(nm);
    var tag = el('span', 'course-tag', 'مرحباً بك • مقرر الدراما');
    meta.appendChild(tag);
    hd.appendChild(meta);
    DRW.appendChild(hd);

    DRW.appendChild(section('📚 مقرر الدراما (المعتمد)', [
      nav('📋 دليل وتنظيم المنهج', { arrow: true, act: function () { goPage(0); close(); } }),
      nav('🎭 الوحدة 1: مدخل إلى الدراما', { arrow: true, act: function () { goPage(2); close(); } }),
      nav('🏛️ الوحدة 2: نشأة وتطور الدراما', { arrow: true, act: function () { goPage(40); close(); } }),
      nav('🦊 الوحدة 4: مسرحية فولبوني', { arrow: true, act: function () { goPage(61); close(); } })
    ]));

    DRW.appendChild(section('📝 المذاكرة والتقييم', [
      nav('❓ بنك الأسئلة الشامل', { act: function () { clickIn('questionsBtn'); close(); } }),
      nav('✏️ الكويزات الأربعة', { badge: '124 سؤال', act: function () { clickIn('quizzesBtn'); close(); } }),
      nav('📖 قاموس المصطلحات المسرحية', { act: function () { goPage(69); close(); } })
    ]));

    DRW.appendChild(section('🗂️ ملحقات (غير مقررة)', [
      nav('📁 الوحدات غير المقررة (ماكبث، بيت الدمية...)', { muted: true, act: function () { goPage(80); close(); } })
    ]));

    /* reading settings: they drive the book's own theme, language and font */
    var set = el('div', 'drawer-section settings-area');
    set.appendChild(el('div', 'section-label', '⚙️ إعدادات القراءة'));
    var darkRow = el('div', 'setting-row');
    darkRow.appendChild(el('span', '', '🌙 الوضع الليلي'));
    var dark = document.createElement('input');
    dark.type = 'checkbox';
    dark.id = 'dark-mode-toggle';
    dark.addEventListener('change', function () { clickIn('themeBtn'); });
    darkRow.appendChild(dark);
    set.appendChild(darkRow);

    var langRow = el('div', 'setting-row');
    langRow.appendChild(el('span', '', '🌐 لغة العرض'));
    var sel = document.createElement('select');
    sel.id = 'lang-select';
    [['ar-only', 'عربي فقط'], ['bilingual', 'ثنائي (عربي/EN)'], ['en-only', 'English']].forEach(function (o) {
      var op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1];
      sel.appendChild(op);
    });
    sel.addEventListener('change', function () { setLang(sel.value); });
    langRow.appendChild(sel);
    set.appendChild(langRow);

    var fontRow = el('div', 'setting-row');
    fontRow.appendChild(el('span', '', 'Aa حجم الخط'));
    var fc = el('div', 'font-controls');
    var dec = el('button', '', '-'); dec.type = 'button';
    dec.setAttribute('aria-label', 'تصغير الخط');
    dec.addEventListener('click', function () { clickIn('fontDecBtn'); });
    var inc = el('button', '', '+'); inc.type = 'button';
    inc.setAttribute('aria-label', 'تكبير الخط');
    inc.addEventListener('click', function () { clickIn('fontIncBtn'); });
    fc.appendChild(dec); fc.appendChild(el('span', '', 'A')); fc.appendChild(inc);
    fontRow.appendChild(fc);
    set.appendChild(fontRow);
    DRW.appendChild(set);

    var foot = el('div', 'drawer-footer');
    var syncBtn = nav('🔄 زامن دلوقتي', { act: function () { accountRow('زامن'); } });
    syncBtn.id = 'drama-sync';
    var outBtn = nav('🚪 تسجيل الخروج', { act: function () { accountRow('تسجيل الخروج'); } });
    outBtn.id = 'drama-logout';
    var inBtn = nav('↪ سجّل بجوجل', { act: function () { accountRow('سجّل بجوجل'); } });
    inBtn.id = 'drama-signin';
    foot.appendChild(syncBtn); foot.appendChild(outBtn); foot.appendChild(inBtn);
    DRW.appendChild(foot);

    document.body.appendChild(DRW);

    BD = el('div', 'drawer-backdrop');
    BD.id = 'dramaDrawerBackdrop';
    BD.addEventListener('click', close);
    document.body.appendChild(BD);
  }

  /* the account rows only appear when they can do their job */
  function accountState() {
    var signed = false;
    try { signed = !!(window.StudyAccount && window.StudyAccount.signedIn && window.StudyAccount.signedIn()); } catch (e) {}
    var a = document.getElementById('drama-sync'), b = document.getElementById('drama-logout'), c = document.getElementById('drama-signin');
    if (a) a.hidden = !signed;
    if (b) b.hidden = !signed;
    if (c) c.hidden = signed;
  }

  function sync() {
    accountState();
    var nm = accountName();
    var nmEl = document.getElementById('drama-user-name');
    if (nmEl) nmEl.textContent = nm;
    var ini = document.getElementById('dramaAvatarIni');
    if (ini) ini.textContent = initial(nm);
    var din = document.getElementById('dramaDrawerInitial');
    if (din) din.textContent = initial(nm);
    var s = bookState();
    var t = document.getElementById('dark-mode-toggle');
    if (t) t.checked = !!s.dark;
    var l = document.getElementById('lang-select');
    if (l) l.value = s.lang;
  }

  function open() {
    build();
    clearBookBar();
    sync();
    BD.classList.add('open');
    DRW.classList.add('open');
    document.body.classList.add('drama-drawer-open');
  }
  function close() {
    if (BD) BD.classList.remove('open');
    if (DRW) DRW.classList.remove('open');
    document.body.classList.remove('drama-drawer-open');
  }

  /* the S in the header opens this drawer, not the site one */
  function bindAvatar() {
    var btn = document.getElementById('profileBtn');
    if (!btn || btn.__dramaDrawer) return;
    btn.__dramaDrawer = true;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (DRW && DRW.classList.contains('open')) close(); else open();
    }, true);
  }

  function boot() {
    if (ready) return;
    ready = true;
    bindAvatar();
    buildBar();
    clearBookBar();
    var f = document.getElementById('bkLiveBook');
    if (f) f.addEventListener('load', function () { clearBookBar(); sync(); });
    setTimeout(bindAvatar, 800);
    setTimeout(buildBar, 800);
    setTimeout(buildBar, 2000);
    setTimeout(clearBookBar, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  [400, 1200, 2400].forEach(function (t) { setTimeout(boot, t); });
})();
