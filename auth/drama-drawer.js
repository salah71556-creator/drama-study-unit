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
    hd.appendChild(el('div', 'avatar-circle', 'S'));
    var meta = el('div', 'user-meta');
    meta.appendChild(el('strong', 'user-name', 'صلاح'));
    meta.appendChild(el('span', 'course-tag', 'مرحباً بك • مقرر الدراما (د. رانيا)'));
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

    DRW.appendChild(section('💬 مجتمع المادة', [
      nav('🟢 جروب واتساب المادة', { href: 'https://wa.me/201024206263' }),
      nav('📸 انستغرام المادة', { href: 'https://www.instagram.com/salaheldein.ahmed/' })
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
    clearBookBar();
    var f = document.getElementById('bkLiveBook');
    if (f) f.addEventListener('load', function () { clearBookBar(); sync(); });
    setTimeout(bindAvatar, 800);
    setTimeout(clearBookBar, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  [400, 1200, 2400].forEach(function (t) { setTimeout(boot, t); });
})();
