/* The course drawer, for the subjects that have one. Drama and criticism share
   the same panel and the same bar; each page brings its own sections, and every
   row lands on something real inside the book file that is actually served.
   Nothing in a book file is edited: its own controls are clicked. */
(function () {
  var DRW = null, BD = null, ready = false;

  var CONFIG = {
    drama: {
      book: 'drama.html',
      tag: 'مرحباً بك • مقرر الدراما',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر الدراما (المعتمد)', rows: [
          { label: '📋 دليل وتنظيم المنهج', arrow: true, page: 0 },
          { label: '🎭 الوحدة 1: مدخل إلى الدراما', arrow: true, page: 2 },
          { label: '🏛️ الوحدة 2: نشأة وتطور الدراما', arrow: true, page: 40 },
          { label: '🦊 الوحدة 4: مسرحية فولبوني', arrow: true, page: 61 }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ بنك الأسئلة الشامل', click: 'questionsBtn' },
          { label: '✏️ الكويزات الأربعة', click: 'quizzesBtn' },
          { label: '📖 قاموس المصطلحات المسرحية', page: 69 }
        ] },
        { title: '🗂️ ملحقات (غير مقررة)', rows: [
          { label: '📁 الوحدات غير المقررة (ماكبث، بيت الدمية...)', muted: true, page: 80 }
        ] }
      ]
    },
    essay: {
      book: 'essay.html',
      tag: 'مرحباً بك • مقرر كتابة المقال',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر كتابة المقال (المعتمد)', rows: [
          { label: '📘 المحاضرة الأولى (Lecture 1)', arrow: true, page: 0 },
          { label: '📘 المحاضرة الثانية (Lecture 2)', arrow: true, page: 11 },
          { label: '📘 المحاضرة الثالثة (Lecture 3)', arrow: true, page: 18 },
          { label: '📘 المحاضرة الرابعة (Lecture 4)', arrow: true, page: 25 },
          { label: '📘 المحاضرة الخامسة (Lecture 5)', arrow: true, page: 31 },
          { label: '📘 المحاضرة الثامنة (Lecture 8)', arrow: true, page: 40 },
          { label: '📘 المحاضرة التاسعة (Lecture 9)', arrow: true, page: 49 }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ بنك الأسئلة الشامل', click: 'questionsBtn' }
        ] }
      ]
    },
    phonetics: {
      book: 'phonetics.html',
      tag: 'مرحباً بك • مقرر الصوتيات',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر الصوتيات (المعتمد)', rows: [
          { label: '🔤 الوحدة 1: علم الصوتيات والفونولوجيا واللكنات و', arrow: true, page: 0 },
          { label: '🔤 الوحدة 2: أعضاء النطق ومخارج الأصوات السبعة (ص', arrow: true, page: 5 },
          { label: '🔤 الوحدة 3: الأصوات المتحركة والأصوات المعيارية ', arrow: true, page: 8 },
          { label: '🔤 الوحدة 4: المتحركات الطويلة والمزدوجة والثلاثي', arrow: true, page: 14 },
          { label: '🔤 الوحدة 5: الأصوات الاحتكاكية والمركبة وجدول ال', arrow: true, page: 21 },
          { label: '🔤 الوحدة 6: الأصوات الأنفية والجانبية وشبه الصائ', arrow: true, page: 26 },
          { label: '🔤 الوحدة 7: الفونيمات والألوفونات والنسخ الصوتي ', arrow: true, page: 32 },
          { label: '🎓 نظام التعلم (7)', sec: 'system' },
          { label: '🔤 لوحة الأصوات', sec: 'ipa' },
          { label: '⚡ شفرات البصمجة', sec: 'rules' },
          { label: '🧪 المعمل (100)', sec: 'lab' }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ أسئلة الكتاب (Exercises)', swap: 'phonetics-questions.html' }
        ] }
      ]
    },
    listening: {
      book: 'listening.html',
      tag: 'مرحباً بك • مقرر الاستماع والتحدث',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر الاستماع والتحدث (المعتمد)', rows: [
          { label: '🎧 📌 خريطة المقرر (حد المقرر: نهاية Have to (PDF ', arrow: true, page: 0 },
          { label: '🎧 مدخل إلى الاستماع والتحدث (Introduction)', arrow: true, page: 1 },
          { label: '🎧 الوحدة الأولى: التحيات (Unit One: Greetings)', arrow: true, page: 7 },
          { label: '🎧 ⚠️ الجزء الناقص (ملف 2 — ص 19–21)', arrow: true, page: 8 },
          { label: '🎧 الوحدة الأولى: تابع المجاملات والتدريبات (pp. ', arrow: true, page: 9 },
          { label: '🎧 الوحدة الثانية: الشكر والأسف والاعتذار والردود', arrow: true, page: 14 },
          { label: '🎧 أولاً: التعبير عن الشكر والامتنان (Gratitude ·', arrow: true, page: 19 },
          { label: '🎧 ثانيًا: الندم والاعتذار والرد عليها (Apologizi', arrow: true, page: 22 },
          { label: '🎧 نهاية الوحدة الثانية (Unit Two Closing · pp. 4', arrow: true, page: 29 },
          { label: '🎧 الوحدة الثالثة: تقديم الطلبات وطلب المساعدة (U', arrow: true, page: 31 },
          { label: '🎧 أولاً: طلب المساعدة (Asking for Help — ص 53–55', arrow: true, page: 39 },
          { label: '🎧 ثانياً: إعطاء النصيحة (Giving Advice — ص 56–61', arrow: true, page: 42 },
          { label: '🎧 ثالثاً: مسرد المصطلحات (Glossary — ص 62)', arrow: true, page: 46 },
          { label: '🎧 تمهيد ومراجع الكتاب (Pages 63–64)', arrow: true, page: 47 },
          { label: '🎧 التعبير عن الآراء والمشاعر (Pages 14–18)', arrow: true, page: 48 },
          { label: '🎧 المحادثة وحروف الجر (Conversation & Prepositio', arrow: true, page: 55 },
          { label: '🎧 الأفعال الناقصة (Modal Auxiliaries & Obligatio', arrow: true, page: 57 },
          { label: '🎧 تعبيرات المحادثة (Conversational Expressions)', arrow: true, page: 60 },
          { label: '🎧 الجزء الأول: الطلب وتقديم المساعدة (Making Req', arrow: true, page: 62 },
          { label: '🎧 الجزء الثاني: أهم المفردات والتعبيرات (Vocabul', arrow: true, page: 67 },
          { label: '🎧 المحادثة: نصيحة لصديق (Conversation)', arrow: true, page: 71 },
          { label: '🎧 طوّر محادثتك (Improving your conversation)', arrow: true, page: 73 },
          { label: '🎧 المراجعة النهائية (Review)', arrow: true, page: 80 },
          { label: '🎧 الوحدة الثامنة: التعبير عن الشك وعدم اليقين (C', arrow: true, page: 81 },
          { label: '🎧 الوحدة التاسعة: الحديث عن أحداث المستقبل (Chap', arrow: true, page: 87 }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ بنك الأسئلة الشامل', click: 'questionsBtn' }
        ] }
      ]
    },
    skills: {
      book: 'skills.html',
      tag: 'مرحباً بك • مقرر المهارات',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر المهارات (المعتمد)', rows: [
          { label: '📖 الفصل الأول: المعنى الحرفي والإيحائي (Chapter ', arrow: true, page: 0 },
          { label: '📖 الدلالات الإيحائية والحسية (ص 11 – 12)', arrow: true, page: 8 },
          { label: '📖 الدلالة الإيحائية في الصحافة والشعر (ص 13 – 15', arrow: true, page: 10 },
          { label: '📖 تمارين الدلالات الإيحائية (Exercises 6 – 10)', arrow: true, page: 13 },
          { label: '📖 الدلالات الإيحائية في الإعلانات (ص 19 – 20)', arrow: true, page: 13 },
          { label: '📖 أولاً: الإيحاءات في الإعلانات (Connotations in', arrow: true, page: 15 },
          { label: '📖 ثانيًا: الإيحاءات في الإقناع السياسي (Politica', arrow: true, page: 17 },
          { label: '📖 أولاً: الإيحاءات في الإقناع السياسي (Political', arrow: true, page: 22 },
          { label: '📖 الشرح: ص 35 – 45', arrow: true, page: 25 },
          { label: '📖 الشرح: ص 46 – 55', arrow: true, page: 32 },
          { label: '📖 الشرح: ص 56 – 65 (مع ص 60–61 من النسخة السابقة', arrow: true, page: 42 },
          { label: '📖 الشرح: ص 66 – 73', arrow: true, page: 51 },
          { label: '📖 الشرح: ص 78 – 85', arrow: true, page: 59 }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ بنك الأسئلة الشامل', click: 'questionsBtn' }
        ] }
      ]
    },
    translation: {
      book: 'translation.html',
      tag: 'مرحباً بك • مقرر الترجمة',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر الترجمة (المعتمد)', rows: [
          { label: '🌐 أولاً: خطاب السادات في الكنيست ونصوص الترجمة العملية', arrow: true, page: 0 },
          { label: '🌐 ثانياً: محاضرة يوم 24 نوفمبر 2026 (المفاهيم الأساسية)', arrow: true, page: 2 }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ أسئلة المنهج', click: 'questionsBtn' }
        ] }
      ]
    },
    criticism: {
      book: 'criticism.html',
      tag: 'مرحباً بك • مقرر النقد الأدبي',
      picker: 'toc',
      sections: [
        { title: '📚 مقرر النقد الأدبي (المعتمد)', rows: [
          { label: '📋 دليل المادة وتنظيم المنهج', arrow: true, page: 0 },
          { label: '📘 الموديول الأول: مدخل إلى النقد الأدبي', arrow: true, page: 1 },
          { label: '🏛️ الموديول الثاني: النقد الكلاسيكي', arrow: true, page: 16 },
          { label: '🕰️ تطور النقد عبر العصور', arrow: true, page: 39 }
        ] },
        { title: '📝 المذاكرة والتقييم', rows: [
          { label: '❓ بنك الأسئلة الشامل', click: 'questionsBtn' },
          { label: '🎓 أسئلة المحاضرات', filter: 'lecture' },
          { label: '📖 أسئلة الكتاب', filter: 'book' }
        ] }
      ]
    }
  };
  /* the shelf on the worker files books under the Arabic subject name */
  function subjectId() { var m = /\/([a-z]+)\/?(index\.html)?$/.exec(location.pathname); return m ? m[1] : ''; }

  var SUBJECT_AR = {
    drama: '\u0627\u0644\u062f\u0631\u0627\u0645\u0627',
    criticism: '\u0627\u0644\u0646\u0642\u062f',
    phonetics: '\u0627\u0644\u0635\u0648\u062a\u064a\u0627\u062a',
    listening: '\u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639',
    skills: '\u0627\u0644\u0645\u0647\u0627\u0631\u0627\u062a',
    translation: '\u0627\u0644\u062a\u0631\u062c\u0645\u0629',
    essay: '\u0627\u0644\u0645\u0642\u0627\u0644'
  };
  var BOOKS_API = 'https://study-books.salah-study.workers.dev';

  var FILTERS = [['all', 'الكل', '55'], ['lecture', 'أسئلة المحاضرات', '17'], ['book', 'أسئلة الكتاب', '38']];

  function cfg() {
    var m = /\/([a-z]+)\/(index\.html)?$/.exec(location.pathname);
    return CONFIG[m ? m[1] : ''] || null;
  }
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
  /* the book's own buttons toggle: remember which view is open so tapping the
     same row twice never closes it */
  function markView(v) {
    var d = book();
    if (d) d.documentElement.setAttribute('data-course-view', v);
  }
  function currentView() {
    var d = book();
    if (!d) return '';
    var bp = d.getElementById('bookPage');
    if (!bp) return '';
    if (bp.classList.contains('quizzes-mode-page')) return 'quizzes';
    if (bp.classList.contains('questions-mode-page')) return 'questions';
    if (bp.querySelector('.q-card')) return 'questions';
    return 'book';
  }
  function openView(id, view) {
    if (currentView() === view) return true;      /* already there: never toggle it away */
    return clickIn(id);
  }
  /* each book names its table of contents a little differently */
  function pageOf(el) {
    if (!el) return null;
    var attrs = ['data-page', 'data-toc-page', 'data-tocpg', 'data-val', 'data-jump'];
    for (var i = 0; i < attrs.length; i++) {
      var v = el.getAttribute(attrs[i]);
      if (v != null && v !== '') return parseInt(v, 10);
    }
    return null;
  }
  function tocNodes(d) {
    var nodes = d.querySelectorAll('#tocMenu .toc-group-header, #tocMenu .menu-item');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.classList.contains('toc-group-header')) out.push({ group: n.textContent });
      else {
        var pg = pageOf(n);
        if (pg != null) out.push({ el: n, page: pg, label: (n.querySelector('span') ? n.querySelector('span').textContent : n.textContent) });
      }
    }
    return out;
  }
  function goPage(n) {
    var d = book();
    if (!d) return false;
    var found = null, list = tocNodes(d);
    for (var i = 0; i < list.length; i++) if (list[i].page === n) { found = list[i].el; break; }
    if (found) { found.click(); markView('book'); return true; }
    var sel = d.getElementById('pageSelect');
    if (sel) {
      sel.value = String(n);
      var w = bookWin();
      sel.dispatchEvent(new (w && w.Event || Event)('change'));
      markView('book');
      return true;
    }
    /* no matching table-of-contents row: the book's own pager still knows the page */
    if (d.getElementById('pageDropBtn') || d.querySelector('#pageComboMenu .page-combo-item')) {
      turnTo(n);
      markView('book');
      return true;
    }
    return false;
  }
  function setFilter(kind) {
    var d = book();
    if (!d) return false;
    /* only open the bank when it is not already open: its button toggles */
    if (!openView('questionsBtn', 'questions')) return false;
    setTimeout(function () {
      var d2 = book();
      var chip = d2 && d2.querySelector('.q-cat-filter[data-filter="' + kind + '"]');
      if (chip) chip.click();
    }, 120);
    return true;
  }
  /* some books carry their own extra views (phonetics: the learning system,
     the IPA chart, the 25 rules, the 100-exercise lab) behind their own buttons */
  /* ── pages: the frame's own pager, driven from the bar ───────────────── */
  function pagerDoc() { return book(); }
  function pageItems(d) { return d ? d.querySelectorAll('#pageComboMenu .page-combo-item') : []; }
  function pageInfo() {
    var d = pagerDoc();
    if (!d) return null;
    var items = pageItems(d);
    var act = d.querySelector('#pageComboMenu .page-combo-item.active');
    var cur = act ? parseInt(act.getAttribute('data-val'), 10) : null;
    var total = items.length || 0;
    var sel = d.getElementById('pageSelect');
    if (cur === null) {
      var inp = d.getElementById('pageInput');
      var m = inp ? /(\d+)/.exec(inp.value || '') : null;
      if (m) cur = parseInt(m[1], 10) - 1;
      else if (sel && sel.selectedIndex >= 0) cur = sel.selectedIndex;
    }
    if (!total && sel) total = sel.options.length;
    if (cur === null || isNaN(cur)) cur = null;
    return { cur: cur, total: total };
  }
  function paintPage() {
    var n = document.getElementById('coursePageNum');
    if (!n) return;
    var info = pageInfo();
    if (!info || info.cur == null) { n.textContent = '\u2014'; return; }
    n.textContent = (info.cur + 1) + (info.total ? ' / ' + info.total : '');
    try { localStorage.setItem('pgidx:' + subjectId(), String(info.cur)); } catch (e) {}
  }
  function turnTo(n) {
    var d = pagerDoc();
    if (!d || n < 0) return;
    var info = pageInfo();
    if (info && info.total && n >= info.total) {
      var num = document.getElementById('coursePageNum');
      if (num) {
        var was = num.textContent;
        num.textContent = '\u0622\u062e\u0631 \u0635\u0641\u062d\u0629';
        setTimeout(function () { num.textContent = was; }, 1400);
      }
      return;
    }
    var pick = d.querySelector('#pageComboMenu .page-combo-item[data-val="' + n + '"]');
    if (pick) { pick.click(); setTimeout(paintPage, 90); return; }
    var drop = d.getElementById('pageDropBtn');
    if (drop) drop.click();
    setTimeout(function () {
      var it = d.querySelector('#pageComboMenu .page-combo-item[data-val="' + n + '"]');
      if (it) { it.click(); setTimeout(paintPage, 90); return; }
      var inp = d.getElementById('pageInput'), go = d.getElementById('pageGoBtn');
      if (inp && go) {
        inp.value = String(n + 1);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        go.click();
        setTimeout(paintPage, 120);
        return;
      }
      var sel = d.getElementById('pageSelect');
      if (sel) {
        sel.selectedIndex = n;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        setTimeout(paintPage, 120);
      }
    }, 60);
  }

  function openSection(sec) {
    var d = book();
    if (!d) return false;
    var b = d.querySelector('[data-sec="' + sec + '"]');
    if (!b) return false;
    b.click();
    return true;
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
  /* the three reading controls, and the state they show */
  function toggleDark(row) {
    clickIn('themeBtn') || clickIn('themeToggle');
    setTimeout(function () {
      paintReading(row);
      /* the book darkens inside its frame; the shell follows so the header and
         the drawer are not left bright around a dark page */
      var st = bookState();
      document.body.classList.toggle('dark-mode', !!st.dark);
    }, 120);
  }
  function cycleLang(row) {
    var order = ['ar-only', 'bilingual', 'en-only'];
    var cur = bookState().lang || 'ar-only';
    var next = order[(order.indexOf(cur) + 1) % order.length];
    if (!setLang(next)) {
      var btn = book() && book().getElementById('langBtn');
      if (btn) btn.click();
    }
    setTimeout(function () { paintReading(row); }, 160);
  }
  function paintReading(row) {
    var st = bookState();
    var d = document.getElementById('row-dark');
    if (d) d.setAttribute('aria-checked', st.dark ? 'true' : 'false'), d.classList.toggle('on', !!st.dark);
    var l = document.getElementById('row-lang');
    if (l) {
      var names = { 'ar-only': '\u0639\u0631\u0628\u064a \u0641\u0642\u0637', 'bilingual': '\u062b\u0646\u0627\u0626\u064a', 'en-only': 'English' };
      l.innerHTML = labelHtml('\u{1F310} \u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0636 \u2014 ' + (names[st.lang] || names['ar-only']));
    }
    var b = document.getElementById('row-book');
    if (b) b.hidden = !hasSections();
  }
  function hasSections() {
    var d = book();
    return !!(d && d.querySelector('[data-sec]'));
  }

  function accountRow(word) {
    var rows = document.querySelectorAll('#sideDrawer .drawer-item');
    for (var i = 0; i < rows.length; i++) if (rows[i].textContent.indexOf(word) >= 0) { rows[i].click(); return true; }
    return false;
  }

  /* ── the book's own top bar steps aside ─────────────────────────────── */
  function clearBookBar() {
    var d = book();
    if (!d || !d.body || d.documentElement.getAttribute('data-course-clean') === '1') return;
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
    d.documentElement.setAttribute('data-course-clean', '1');
  }

  /* ── the account, and the bar's own face ────────────────────────────── */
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
    if (!h || document.getElementById('courseBar')) return;
    var i, kids = h.children;
    for (i = 0; i < kids.length; i++) kids[i].style.display = 'none';

    var wrap = el('div', 'drama-bar');
    wrap.id = 'courseBar';

    /* the ⋮ did exactly what the account circle beside it does, so it is gone:
       the circle opens the drawer and everything the menu held lives there */

    var pick = el('button', 'drama-picker');
    pick.type = 'button';
    pick.id = 'coursePickerBtn';
    pick.innerHTML = '<span>اختر الوحدة</span><span class="caret">\u02C7</span>';
    pick.addEventListener('click', openPicker);

    var acts = el('div', 'drama-acts');
    var bell = el('button', 'drama-icon-btn');
    bell.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5 5 0 0 0-5 5v3.2c0 .6-.2 1.2-.6 1.7L5 15h14l-1.4-2.1c-.4-.5-.6-1.1-.6-1.7V8a5 5 0 0 0-5-5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 18a2.4 2.4 0 0 0 4.8 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    bell.type = 'button';
    bell.setAttribute('aria-label', 'الإشعارات');
    bell.addEventListener('click', function () { toast('مفيش إشعارات جديدة'); });
    var av = el('button', 'drama-avatar');
    av.type = 'button';
    av.setAttribute('aria-label', 'الحساب');
    var ini = el('span', 'ini', 'S');
    ini.id = 'courseAvatarIni';
    ini.style.lineHeight = '1';
    av.appendChild(ini);
    av.appendChild(el('span', 'dot'));
    av.addEventListener('click', function () { open(); });
    acts.appendChild(av); acts.appendChild(bell);

    /* the book's own pager lives inside the frame and its bar is hidden, so the
       bar carries a plain ‹ page › of its own and drives that pager */
    var nav = el('div', 'drama-pagenav');
    var next = el('button', 'pn-btn', '\u203A');
    next.type = 'button';
    next.setAttribute('aria-label', '\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u062a\u0627\u0644\u064a\u0629');
    var num = el('span', 'pn-num', '\u2014');
    num.id = 'coursePageNum';
    var prev = el('button', 'pn-btn', '\u2039');
    prev.type = 'button';
    prev.setAttribute('aria-label', '\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629');
    nav.appendChild(prev); nav.appendChild(num); nav.appendChild(next);
    nav.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.classList) return;
      var info = pageInfo();
      if (!info || info.cur == null) return;
      if (t === next) turnTo(info.cur + 1);
      else if (t === prev) turnTo(info.cur - 1);
    });

    /* in RTL the first child is the rightmost: account + bell right, page arrows left */
    wrap.appendChild(acts); wrap.appendChild(pick); wrap.appendChild(nav);
    h.appendChild(wrap);

    setInterval(paintPage, 700);
    paintPage();

    var nm = accountName();
    ini.textContent = initial(nm);
    var nmEl = document.getElementById('courseUserName');
    if (nmEl) nmEl.textContent = nm;
  }

  function toast(text) {
    var t = document.getElementById('courseToast');
    if (!t) {
      t = el('div', 'drama-toast');
      t.id = 'courseToast';
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(t.__t);
    t.__t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  /* ── the picker ─────────────────────────────────────────────────────── */
  /* the bar says where the student is, not «choose a unit» forever */
  function setPickerLabel(text) {
    var p = document.getElementById('coursePickerBtn');
    if (!p || !text) return;
    var span = p.querySelector('span');
    if (span) span.textContent = String(text).replace(/\s*[\u203A\u2039]\s*$/, '').trim();
  }

  function openPicker() {
    var d = book(), c = cfg();
    if (!d || !c) return;
    var sheet = document.getElementById('coursePicker');
    if (sheet) { sheet.classList.add('open'); return; }
    sheet = el('div', 'drama-sheet');
    sheet.id = 'coursePicker';
    var card = el('div', 'drama-sheet-card');
    var hd = el('div', 'drama-sheet-hd');
    hd.appendChild(el('strong', '', 'اختر الوحدة أو الفصل'));
    var x = el('button', 'drama-sheet-x', '\u2715');
    x.type = 'button';
    x.addEventListener('click', function () { sheet.classList.remove('open'); });
    hd.appendChild(x);
    card.appendChild(hd);
    var list = el('div', 'drama-sheet-list');

    if (c.picker === 'toc') {
      var nodes = tocNodes(d);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.group != null) {
          list.appendChild(el('div', 'drama-sheet-group', n.group));
        } else {
          var b = el('button', 'drama-sheet-row');
          b.type = 'button';
          b.textContent = n.label;
          (function (page, label) {
            b.addEventListener('click', function () { goPage(page); setPickerLabel(label); sheet.classList.remove('open'); });
          })(n.page, n.label);
          list.appendChild(b);
        }
      }
    } else if (c.picker === 'custom' && c.pickerRows) {
      c.pickerRows.forEach(function (r) {
        var b = el('button', 'drama-sheet-row');
        b.type = 'button';
        b.textContent = r.label;
        b.addEventListener('click', function () {
          if (typeof r.page === 'number') { goPage(r.page); setPickerLabel(r.label); } else if (r.filter) setFilter(r.filter);
          sheet.classList.remove('open');
        });
        list.appendChild(b);
      });
    } else {
      list.appendChild(el('div', 'drama-sheet-group', 'بنك الأسئلة'));
      FILTERS.forEach(function (f) {
        var b = el('button', 'drama-sheet-row');
        b.type = 'button';
        b.textContent = f[1] + ' (' + f[2] + ')';
        b.addEventListener('click', function () { setFilter(f[0]); sheet.classList.remove('open'); });
        list.appendChild(b);
      });
    }
    card.appendChild(list);
    sheet.appendChild(card);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.classList.remove('open'); });
    document.body.appendChild(sheet);
    deEmoji(sheet);
    sheet.classList.add('open');
  }

  /* ── the panel ──────────────────────────────────────────────────────── */
  /* «ص 11 – 12» flips in an RTL line, so a range is isolated as LTR */
  function labelHtml(text) {
    var esc = String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return esc.replace(/(\d+\s*[\u2013\u2014-]\s*\d+)/g, '<bdi dir="ltr">$1</bdi>');
  }

  function nav(label, opts) {
    opts = opts || {};
    var b = el('button', 'nav-item' + (opts.muted ? ' muted' : ''));
    b.innerHTML = labelHtml(label);
    b.type = 'button';
    if (opts.arrow) b.appendChild(el('span', 'arrow', '\u203A'));
    if (opts.badge) b.appendChild(el('span', 'badge-count', opts.badge));
    if (opts.act) b.addEventListener('click', function () { opts.act(); });
    return b;
  }
  function swapFile(name) {
    var f = document.getElementById('bkLiveBook');
    var c = cfg();
    if (!f) return false;
    var cur = f.getAttribute('src') || '';
    var target = cur.indexOf(name) >= 0 ? (c && c.book) : name;
    if (!target) return false;
    f.setAttribute('src', new URL('../books/live/' + target, location.href).href);
    return true;
  }

  function rowAction(row) {
    if (row.swap) { swapFile(row.swap); close(); return; }
    if (row.sec) { openSection(row.sec); close(); return; }
    if (row.click) {
      openView(row.click, row.click === 'quizzesBtn' ? 'quizzes' : 'questions');
      if (row.click === 'questionsBtn') {          /* «الشامل» means the whole bank */
        setTimeout(function () {
          var d = book();
          var chip = d && d.querySelector('.q-cat-filter[data-filter="all"]');
          if (chip) chip.click();
        }, 150);
      }
      close();
      return;
    }
    if (typeof row.page === 'number') { goPage(row.page); close(); return; }
    if (row.filter) { setFilter(row.filter); close(); }
  }

  /* ── the subject's shelf, straight from the worker ─────────────────────── */
  function fillShelf(body) {
    var name = SUBJECT_AR[subjectId()];
    if (!name) { if (body.parentNode) body.parentNode.style.display = 'none'; return; }
    fetch(BOOKS_API + '/books?subject=' + encodeURIComponent(name), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var list = (j && j.books) || [];
        body.innerHTML = '';
        if (!list.length) {
          body.appendChild(el('div', 'books-note', '\u0645\u0641\u064a\u0634 \u0643\u062a\u0628 \u0645\u0631\u0641\u0648\u0639\u0629 \u0644\u0644\u0645\u0627\u062f\u0629 \u062f\u064a \u0644\u0633\u0647.'));
          return;
        }
        list.forEach(function (b) {
          var row = nav('\u{1F4C4} ' + (b.title || '\u0643\u062a\u0627\u0628'), {
            arrow: true,
            badge: (b.pages ? b.pages + ' \u0635' : ''),
            act: function () {
              close();
              location.href = new URL('../read/?id=' + encodeURIComponent(b.id), location.href).href;
            }
          });
          /* the file's own address, so it can be opened or sent to anyone */
          var lnk = el('button', 'book-link', '\u{1F517} \u0644\u064a\u0646\u0643');
          lnk.type = 'button';
          lnk.setAttribute('aria-label', '\u0644\u064a\u0646\u0643 \u0627\u0644\u0643\u062a\u0627\u0628 \u0627\u0644\u0645\u0628\u0627\u0634\u0631');
          lnk.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var url = BOOKS_API + '/books/' + b.id;
            copyText(url, lnk);
          });
          var wrapRow = el('div', 'book-row');
          wrapRow.appendChild(row);
          wrapRow.appendChild(lnk);
          body.appendChild(wrapRow);
        });
      })
      .catch(function () {
        body.innerHTML = '';
        body.appendChild(el('div', 'books-note', '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u062c\u064a\u0628 \u0643\u062a\u0628 \u0627\u0644\u0645\u0627\u062f\u0629 \u062f\u0644\u0648\u0642\u062a\u064a.'));
      });
  }

  /* copy a link, and say so on the button itself */
  function copyText(text, btn) {
    var done = function () {
      var old = btn.textContent;
      btn.textContent = '\u2713 \u0627\u062a\u0646\u0633\u062e';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { window.prompt('\u0627\u0644\u0644\u064a\u0646\u0643', text); }
    }
  }

  /* ── المقرر: the seven subjects, where each one stopped, and its book ──── */
  var PLAN = [
    { name: '\u0627\u0644\u0646\u0642\u062f', doctor: '\u062f. \u0631\u063a\u062f\u0629', subject: '\u0627\u0644\u0646\u0642\u062f',
      stop: '\u0648\u0642\u0641\u0646\u0627 \u0639\u0646\u062f The origin and Development of Poetry \u2014 \u0635 48\u060c \u0648\u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u0644\u062d\u062f T.S Eliot.' },
    { name: '\u0627\u0644\u062f\u0631\u0627\u0645\u0627', doctor: '\u062f. \u0631\u0627\u0646\u064a\u0627', subject: '\u0627\u0644\u062f\u0631\u0627\u0645\u0627',
      stop: 'Unit 1 \u0648 2 \u0648 4\u060c \u0648\u0627\u0644\u0648\u0642\u0641\u0629 \u0639\u0646\u062f Volpone.' },
    { name: '\u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639', doctor: '\u062f. \u0645\u0631\u0648\u0629', subject: '\u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639',
      stop: '\u0635\u0641\u062d\u0629 50\u060c \u0648\u0628\u0639\u062f\u0647\u0627 \u00ab\u0647\u0646\u0642\u0641 \u0647\u0646\u0627 \u0641\u064a \u0627\u0644\u0645\u0646\u0647\u062c\u00bb.' },
    { name: '\u0627\u0644\u0642\u0631\u0627\u0621\u0629', doctor: '\u062f. \u0625\u0633\u0644\u0627\u0645', subject: '\u0627\u0644\u0645\u0647\u0627\u0631\u0627\u062a',
      stop: 'clues to personality and intention \u0635 70\u201373\u060c \u0648\u0628\u0639\u062f\u0647\u0627 talking the language of the audience.' },
    { name: '\u0627\u0644\u0643\u062a\u0627\u0628\u0629', doctor: '\u062f. \u0633\u0627\u0631\u0629', subject: '\u0627\u0644\u0645\u0642\u0627\u0644',
      stop: '\u0645\u0641\u064a\u0634 \u0648\u0642\u0641\u0629 \u0645\u062d\u062f\u062f\u0629\u061b \u0622\u062e\u0631 \u0645\u062d\u0627\u0636\u0631\u0629 \u0627\u0644\u062a\u0627\u0633\u0639\u0629 Process and Narrative.' },
    { name: '\u0627\u0644\u062a\u0631\u062c\u0645\u0629', doctor: '\u062f. \u062d\u0645\u062f\u064a', subject: '\u0627\u0644\u062a\u0631\u062c\u0645\u0629',
      stop: '\u0645\u0641\u064a\u0634 \u0648\u0642\u0641\u0629 \u0645\u062d\u062f\u062f\u0629.' },
    { name: '\u0627\u0644\u0635\u0648\u062a\u064a\u0627\u062a', doctor: '\u062f. \u0641\u0627\u0637\u0645\u0629 \u0627\u0644\u0632\u0647\u0631\u0627\u0621', subject: '\u0627\u0644\u0635\u0648\u062a\u064a\u0627\u062a',
      stop: '\u0645\u0641\u064a\u0634 \u0648\u0642\u0641\u0629 \u0645\u0648\u062b\u0642\u0629.' }
  ];

  function openPlan() {
    var old = document.getElementById('planSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var wrap = el('div', 'plan-sheet');
    wrap.id = 'planSheet';
    wrap.setAttribute('dir', 'rtl');

    var hd = el('div', 'plan-hd');
    var t = el('b', '', '\u{1F4DA} \u0627\u0644\u0645\u0642\u0631\u0631');
    var x = el('button', 'plan-x', '\u2715');
    x.type = 'button';
    x.setAttribute('aria-label', '\u0625\u063a\u0644\u0627\u0642');
    x.addEventListener('click', function () { wrap.remove(); });
    hd.appendChild(t); hd.appendChild(x);
    wrap.appendChild(hd);

    var body = el('div', 'plan-body');
    wrap.appendChild(body);
    document.body.appendChild(wrap);
    deEmoji(wrap);

    fetch(BOOKS_API + '/books', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { render((j && j.books) || []); })
      .catch(function () { render([]); });

    function render(books) {
      body.innerHTML = '';
      PLAN.forEach(function (p) {
        var card = el('div', 'plan-card');
        var h = el('div', 'plan-name', p.name + ' \u2014 ' + p.doctor);
        var stop = el('div', 'plan-stop', p.stop);
        card.appendChild(h);
        card.appendChild(stop);

        var mine = books.filter(function (b) { return b.subject === p.subject; });
        if (mine.length) {
          var line = el('div', 'plan-links');
          mine.slice(0, 4).forEach(function (b) {
            var a = document.createElement('a');
            a.className = 'plan-open';
            a.href = BOOKS_API + '/books/' + b.id;
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = '\u{1F4C4} ' + (b.title || '\u0627\u0644\u0643\u062a\u0627\u0628');
            line.appendChild(a);
          });
          if (mine.length > 4) line.appendChild(el('span', 'plan-more', '+' + (mine.length - 4) + ' \u0643\u062a\u0627\u0628'));
          card.appendChild(line);
        } else {
          card.appendChild(el('div', 'plan-none', '\u0645\u0641\u064a\u0634 \u0643\u062a\u0627\u0628 \u0645\u0631\u0641\u0648\u0639 \u0644\u0644\u0645\u0627\u062f\u0629 \u062f\u064a.'));
        }
        body.appendChild(card);
      });
    }
  }

  /* ── videos: list, play, and keep a copy for offline ─────────────────── */
  var VID_CACHE = 'site-media-v1';
  function fmtDur(sec) {
    sec = Math.max(0, sec | 0);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function fmtSize(b) {
    if (!b) return '';
    return b > 1048576 ? (Math.round(b / 1048576 * 10) / 10) + ' \u0645\u064a\u062c\u0627' : Math.round(b / 1024) + ' \u0643\u064a\u0644\u0648';
  }
  function videoUrl(id) { return BOOKS_API + '/videos/' + id; }
  function cachedBlob(id) {
    if (!window.caches) return Promise.resolve(null);
    return caches.open(VID_CACHE).then(function (c) { return c.match(videoUrl(id)); })
      .then(function (hit) { return hit ? hit.blob() : null; }).catch(function () { return null; });
  }
  function stored(id) {
    if (!window.caches) return Promise.resolve(false);
    return caches.open(VID_CACHE).then(function (c) { return c.match(videoUrl(id)); }).then(function (hit) { return !!hit; }).catch(function () { return false; });
  }
  /* one fetch that still works after the network drops: last good answer is kept */
  function cachedJSON(key, url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) {
        try { localStorage.setItem('media:' + key, JSON.stringify(j)); } catch (e) {}
        return j || {};
      })
      .catch(function () {
        try { var s = localStorage.getItem('media:' + key); if (s) return JSON.parse(s); } catch (e) {}
        return {};
      });
  }
  function secKey(s) { return String(s == null ? '' : s).trim(); }
  function secNum(s) { var m = secKey(s).match(/^(\d+)(?:[.\-](\d+))?/); return m ? [parseInt(m[1], 10), parseInt(m[2] || '0', 10)] : [9999, 9999]; }
  function fillVideos(body) {
    var name = SUBJECT_AR[subjectId()];
    if (!name) { if (body.parentNode) body.parentNode.style.display = 'none'; return; }
    var q = '?subject=' + encodeURIComponent(name);
    Promise.all([
      cachedJSON('videos:' + name, BOOKS_API + '/videos' + q),
      cachedJSON('slides:' + name, BOOKS_API + '/slides' + q),
      cachedJSON('audio:' + name, BOOKS_API + '/audio' + q)
    ]).then(function (res) {
      var vids = (res[0] && res[0].videos) || [];
      var slides = (res[1] && res[1].slides) || [];
      var audio = (res[2] && (res[2].audio || res[2].clips)) || [];
      body.innerHTML = '';
      var box = body.parentNode;

      /* one unit per real section: video, slides and audio of 1.1 never mix with 1.10 */
      var units = {}, order = [];
      function unit(sec) {
        var k = secKey(sec);
        if (!units[k]) { units[k] = { sec: k, videos: [], slides: [], audio: [] }; order.push(k); }
        return units[k];
      }
      vids.forEach(function (v) { unit(v.section).videos.push(v); });
      slides.forEach(function (s) { unit(s.section).slides.push(s); });
      audio.forEach(function (a) { unit(a.section).audio.push(a); });
      order.sort(function (a, b) { var x = secNum(a), y = secNum(b); return x[0] - y[0] || x[1] - y[1] || (a < b ? -1 : a > b ? 1 : 0); });

      if (!order.length) { if (box) box.style.display = 'none'; return; }
      if (box) box.style.display = '';

      order.forEach(function (k) {
        var u = units[k];
        var hasVideo = u.videos.length > 0;
        /* a unit with no video still shows its slides and audio, under its own name */
        if (!hasVideo) {
          body.appendChild(el('div', 'media-sec', u.sec || '\u0648\u062d\u062f\u0629 \u063a\u064a\u0631 \u0645\u0631\u0642\u0651\u0645\u0629'));
        }
        u.videos.forEach(function (v) {
          var row = nav('\u25B6\uFE0F ' + (v.title || '\u0641\u064a\u062f\u064a\u0648'), { arrow: false, badge: (v.duration ? fmtDur(v.duration) : ''), act: function () { openPlayer(v); } });
          row.classList.add('video-item');
          var state = el('span', 'v-state', '');
          row.appendChild(state);
          stored(v.id).then(function (yes) { state.textContent = yes ? '\u2713 \u0645\u062a\u062e\u0632\u0646' : ''; state.className = 'v-state' + (yes ? ' on' : ''); });
          body.appendChild(row);
        });
        u.slides.forEach(function (sl) {
          var srow = nav('\u{1F4D1} ' + (sl.title || sl.section || '\u0633\u0644\u0627\u064a\u062f\u0632'), { arrow: true, badge: fmtSize(sl.size), act: function () { openSlides(sl); } });
          srow.classList.add('slide-item');
          body.appendChild(srow);
        });
        u.audio.forEach(function (a) {
          var arow = nav('\u{1F3A7} ' + (a.title || a.section || '\u0645\u0644\u062e\u0635 \u0635\u0648\u062a\u064a'), { arrow: true, badge: (a.duration ? fmtDur(a.duration) : ''), act: function () { openAudio(a); } });
          arow.classList.add('slide-item', 'audio-item');
          body.appendChild(arow);
        });
      });
    })
      .catch(function () {
        body.innerHTML = '';
        body.appendChild(el('div', 'books-note', '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u062c\u064a\u0628 \u0627\u0644\u0641\u064a\u062f\u064a\u0648\u0647\u0627\u062a \u062f\u0644\u0648\u0642\u062a\u064a.'));
      });
  }

  /* slides: the file on the worker, shown in an overlay over the site */
  function openSlides(sl) {
    var old = document.getElementById('slideSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = el('div', 'video-sheet slide-sheet');
    wrap.id = 'slideSheet';
    wrap.setAttribute('dir', 'rtl');
    var hd = el('div', 'plan-hd');
    hd.appendChild(el('b', '', sl.title || sl.section || '\u0633\u0644\u0627\u064a\u062f\u0632'));
    var x = el('button', 'plan-x', '\u2715');
    x.type = 'button';
    x.addEventListener('click', function () { wrap.remove(); });
    hd.appendChild(x);
    wrap.appendChild(hd);

    var url = BOOKS_API + '/slides/' + sl.id;
    var isPdf = !sl.ext || /pdf/i.test(sl.ext);
    var box = el('div', 'slide-box');
    if (isPdf) {
      var fr = document.createElement('iframe');
      fr.src = url;
      fr.className = 'slide-frame';
      fr.title = sl.title || '\u0633\u0644\u0627\u064a\u062f\u0632';
      box.appendChild(fr);
    } else {
      var img = document.createElement('img');
      img.src = url; img.alt = ''; img.className = 'slide-img';
      box.appendChild(img);
    }
    wrap.appendChild(box);

    var bar = el('div', 'video-bar');
    var open = document.createElement('a');
    open.className = 'plan-open';
    open.href = url; open.target = '_blank'; open.rel = 'noopener';
    open.textContent = '\u2B06\uFE0F \u0627\u0641\u062a\u062d \u0628\u0631\u0627\u0647';
    bar.appendChild(open);
    wrap.appendChild(bar);
    document.body.appendChild(wrap);
    deEmoji(wrap);
  }

  /* the audio overview: a plain player with a speed control */
  function openAudio(a) {
    var old = document.getElementById('audioSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = el('div', 'video-sheet audio-sheet');
    wrap.id = 'audioSheet';
    wrap.setAttribute('dir', 'rtl');
    var hd = el('div', 'plan-hd');
    hd.appendChild(el('b', '', a.title || a.section || '\u0645\u0644\u062e\u0635 \u0635\u0648\u062a\u064a'));
    var x = el('button', 'plan-x', '\u2715');
    x.type = 'button';
    x.addEventListener('click', function () { var au = wrap.querySelector('audio'); if (au) au.pause(); wrap.remove(); });
    hd.appendChild(x);
    wrap.appendChild(hd);

    var box = el('div', 'audio-box');
    var au = document.createElement('audio');
    au.controls = true;
    au.preload = 'metadata';
    au.src = BOOKS_API + '/audio/' + a.id;
    box.appendChild(au);
    wrap.appendChild(box);

    var bar = el('div', 'video-bar');
    [0.75, 1, 1.25, 1.5, 2].forEach(function (r) {
      var b = el('button', 'speed' + (r === 1 ? ' on' : ''), (r === 1 ? '\u0639\u0627\u062f\u064a' : r + '\u00d7'));
      b.type = 'button';
      b.addEventListener('click', function () {
        au.playbackRate = r;
        var all = bar.querySelectorAll('.speed');
        for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
      });
      bar.appendChild(b);
    });
    wrap.appendChild(bar);
    document.body.appendChild(wrap);
    deEmoji(wrap);
  }

  function openPlayer(v) {
    var old = document.getElementById('videoSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = el('div', 'video-sheet');
    wrap.id = 'videoSheet';
    wrap.setAttribute('dir', 'rtl');
    var hd = el('div', 'plan-hd');
    hd.appendChild(el('b', '', v.title || '\u0641\u064a\u062f\u064a\u0648'));
    var x = el('button', 'plan-x', '\u2715');
    x.type = 'button';
    x.addEventListener('click', function () { var vi = wrap.querySelector('video'); if (vi) vi.pause(); wrap.remove(); });
    hd.appendChild(x);
    wrap.appendChild(hd);

    var box = el('div', 'video-box');
    var video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = videoUrl(v.id);
    /* a downloaded clip plays from the copy on the device, not from the network */
    cachedBlob(v.id).then(function (b) {
      if (!b || !b.size) return;
      if (video.currentTime > 0.5) return;
      var old = video.src;
      video.src = URL.createObjectURL(b);
      if (old && old.indexOf('blob:') !== 0) URL.revokeObjectURL(old);
    });
    box.appendChild(video);
    wrap.appendChild(box);

    var bar = el('div', 'video-bar');
    var dl = el('button', 'plan-open', '\u2B07\uFE0F \u0646\u0632\u0651\u0644 \u0644\u0644\u0645\u0634\u0627\u0647\u062f\u0629 \u0623\u0648\u0641\u0644\u0627\u064a\u0646 (' + fmtSize(v.size) + ')');
    dl.type = 'button';
    var del = el('button', 'video-del', '\u{1F5D1} \u0627\u0645\u0633\u062d \u0627\u0644\u0646\u0633\u062e\u0629');
    del.type = 'button';
    var note = el('div', 'books-note', '');
    bar.appendChild(dl); bar.appendChild(del);
    wrap.appendChild(bar);
    wrap.appendChild(note);
    document.body.appendChild(wrap);
    deEmoji(wrap);

    function refresh() {
      stored(v.id).then(function (yes) {
        dl.hidden = yes;
        del.hidden = !yes;
        note.textContent = yes ? '\u0645\u062a\u062e\u0632\u0646 \u0639\u0644\u0649 \u0627\u0644\u062c\u0647\u0627\u0632 \u2014 \u0647\u064a\u062a\u0641\u0631\u062c \u0645\u0646\u0647 \u0645\u0646 \u063a\u064a\u0631 \u0646\u062a.' : '\u0645\u0634 \u0645\u062a\u062e\u0632\u0646 \u0644\u0633\u0647.';
      });
    }
    dl.addEventListener('click', function () {
      if (!window.caches) { note.textContent = '\u0627\u0644\u0645\u062a\u0635\u0641\u062d \u062f\u0647 \u0645\u0634 \u0628\u064a\u062f\u0639\u0645 \u0627\u0644\u062a\u062e\u0632\u064a\u0646 \u0623\u0648\u0641\u0644\u0627\u064a\u0646.'; return; }
      dl.disabled = true;
      note.textContent = '\u0628\u0646\u0646\u0632\u0644\u2026';
      caches.open(VID_CACHE).then(function (c) {
        return fetch(videoUrl(v.id), { cache: 'no-store' }).then(function (r) {
          if (!r.ok) throw new Error('http' + r.status);
          return c.put(videoUrl(v.id), r.clone()).then(function () { return r.blob(); });
        });
      }).then(function (blob) {
        if (v.size && Math.abs(blob.size - v.size) > 1024) throw new Error('size');
        note.textContent = '\u062a\u0645. \u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u0628\u0642\u0649 \u0645\u062a\u062e\u0632\u0646.';
        dl.disabled = false;
        refresh();
      }).catch(function () {
        note.textContent = '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u0646\u0632\u0644\u0647 \u062f\u0644\u0648\u0642\u062a\u064a.';
        dl.disabled = false;
      });
    });
    del.addEventListener('click', function () {
      caches.open(VID_CACHE).then(function (c) { return c.delete(videoUrl(v.id)); }).then(function () { note.textContent = '\u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u062a\u0645\u0633\u062d\u062a.'; refresh(); });
    });
    refresh();
  }

  /* Emoji come out as empty boxes on the owner's phone, so every label carries
     an inline SVG icon instead: one stroke colour, inheriting the text colour. */
  var ICO_PATHS = {
    folder: 'M3 7.4h5.2l1.6 2H21v8.9a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 18.3z',
    books: 'M4 5.4h4.4v13.2H4zM9.4 5.4H14v13.2H9.4zM15.6 6.2l3.5 1-3 11.5-3.5-1z',
    book: 'M4 5.1c2.6-1 5.2-1 7 0v13.3c-1.8-1-4.4-1-7 0zM20 5.1c-2.6-1-5.2-1-7 0v13.3c1.8-1 4.4-1 7 0z',
    slides: 'M3.5 4.6h17v11h-17zM8 19.4h8M12 15.6v3.8',
    doc: 'M6 3.4h8l4 4v13.2H6zM14 3.4v4h4',
    video: 'M3.4 6.6h11.2v10.8H3.4zM14.6 11l6-3.4v8.8l-6-3.4z',
    play: 'M8 5.4l10 6.6-10 6.6z',
    headphones: 'M4.4 15.2v-2.6a7.6 7.6 0 0 1 15.2 0v2.6M4.4 14.2h2.5v6H5.9a1.5 1.5 0 0 1-1.5-1.5zM19.6 14.2h-2.5v6h1a1.5 1.5 0 0 0 1.5-1.5z',
    bank: 'M3 10.1L12 4.5l9 5.6M5 10.1v9.2M9.6 10.1v9.2M14.4 10.1v9.2M19 10.1v9.2M3 20.4h18',
    globe: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM3.6 12h16.8M12 3.5c2.4 2.3 3.6 5.3 3.6 8.5S14.4 18.2 12 20.5c-2.4-2.3-3.6-5.3-3.6-8.5S9.6 5.8 12 3.5z',
    pencil: 'M4 20l1-4.2L16.4 4.4a1.8 1.8 0 0 1 2.5 0l.7.7a1.8 1.8 0 0 1 0 2.5L8.2 19z',
    cap: 'M3 9.6L12 5l9 4.6-9 4.6zM6.6 11.7v4.1c0 1.6 2.4 2.7 5.4 2.7s5.4-1.1 5.4-2.7v-4.1',
    moon: 'M20 14.6A8.5 8.5 0 0 1 9.4 4 8.5 8.5 0 1 0 20 14.6z',
    gear: 'M12 8.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zM12 3.5l1.2 2.2 2.5-.5.6 2.5 2.2 1.2-1 2.4 1 2.4-2.2 1.2-.6 2.5-2.5-.5L12 20.5l-1.2-2.2-2.5.5-.6-2.5-2.2-1.2 1-2.4-1-2.4 2.2-1.2.6-2.5 2.5.5z',
    link: 'M9.6 14.4l4.8-4.8M8.2 11.4l-2 2a3.5 3.5 0 0 0 5 5l2-2M15.8 12.6l2-2a3.5 3.5 0 0 0-5-5l-2 2',
    refresh: 'M20 12a8 8 0 1 1-2.7-6M20 4.6v5.2h-5.2',
    logout: 'M14 4.6H6.6v14.8H14M11 12h9M17.2 8.6L20.6 12l-3.4 3.4',
    trash: 'M4.6 7h14.8M9 7V4.8h6V7M6.6 7l1 13h8.8l1-13M10.4 10.4v6.2M13.6 10.4v6.2',
    flask: 'M9 3.6h6M10 3.6v5.2L5.7 17a1.6 1.6 0 0 0 1.4 2.4h9.8a1.6 1.6 0 0 0 1.4-2.4L14 8.8V3.6',
    help: 'M9.4 9.2a2.7 2.7 0 1 1 3.9 2.4c-.8.4-1.3 1-1.3 1.9v.6M12 17.3v.2',
    pin: 'M12 20.8s5.8-5.2 5.8-9.8a5.8 5.8 0 1 0-11.6 0c0 4.6 5.8 9.8 5.8 9.8zM12 11.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z',
    lock: 'M6.6 10.4h10.8v9.2H6.6zM9.1 10.4V8a2.9 2.9 0 0 1 5.8 0v2.4',
    clock: 'M12 3.6a8.4 8.4 0 1 0 0 16.8 8.4 8.4 0 0 0 0-16.8zM12 7.6v4.8l3.2 1.9',
    dot: 'M12 6.6a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8z'
  };
  var ICO_EMOJI = {
    '\u{1F5C2}': 'folder', '\u{1F4C1}': 'folder', '\u{1F4C2}': 'folder',
    '\u{1F4DA}': 'books', '\u{1F4D5}': 'books',
    '\u{1F4D6}': 'book', '\u{1F4D7}': 'book', '\u{1F4D8}': 'book', '\u{1F4D9}': 'book',
    '\u{1F4D1}': 'slides', '\u{1F4C4}': 'doc', '\u{1F4C3}': 'doc', '\u{1F4CB}': 'doc',
    '\u{1F3AC}': 'video', '\u25B6': 'play', '\u{1F3A7}': 'headphones', '\u{1F3A5}': 'video',
    '\u{1F3DB}': 'bank', '\u{1F30D}': 'globe', '\u{1F310}': 'globe', '\u{1F5FA}': 'globe',
    '\u{1F4DD}': 'pencil', '\u270F': 'pencil', '\u{1F393}': 'cap',
    '\u{1F319}': 'moon', '\u{1F31B}': 'moon', '\u2699': 'gear',
    '\u{1F517}': 'link', '\u{1F504}': 'refresh', '\u{1F501}': 'refresh', '\u{1F503}': 'refresh',
    '\u{1F6AA}': 'logout', '\u{1F5D1}': 'trash', '\u{1F9EA}': 'flask',
    '\u2753': 'help', '\u2754': 'help', '\u{1F570}': 'clock', '\u23F0': 'clock', '\u{1F551}': 'clock', '\u{1F4C5}': 'doc', '\u{1F5D3}': 'doc', '\u{1F4CC}': 'pin', '\u{1F512}': 'lock', '\u{1F513}': 'lock'
  };
  function svgIcon(name) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'ic');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', ICO_PATHS[name] || ICO_PATHS.doc);
    s.appendChild(p);
    return s;
  }
  function deEmoji(root) {
    if (!root || !document.createTreeWalker || !window.NodeFilter) return;
    var w = document.createTreeWalker(root, 4 /* SHOW_TEXT */, null);
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var chars = Array.from(node.nodeValue || ''), hit = false, out = [];
      chars.forEach(function (ch) {
        if (ch === '\uFE0F' || ch === '\u200D') { hit = true; return; }
        if (ICO_EMOJI[ch]) { out.push(svgIcon(ICO_EMOJI[ch])); hit = true; return; }
        var cp = ch.codePointAt(0);
        if ('\u2715\u2716\u2717\u2718\u2713\u2714\u00d7\u2b07\u2b06'.indexOf(ch) >= 0) { out.push(document.createTextNode(ch)); return; }
        if ((cp >= 0x1F300 && cp <= 0x1FAFF) || (cp >= 0x2600 && cp <= 0x27BF)) { out.push(svgIcon('dot')); hit = true; return; }
        out.push(document.createTextNode(ch));
      });
      if (!hit) return;
      var frag = document.createDocumentFragment();
      out.forEach(function (x) { frag.appendChild(x); });
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    });
  }

  function build() {
    if (DRW) return;
    var c = cfg();
    DRW = el('aside', 'drawer-panel course-drawer');
    DRW.id = 'courseDrawer';
    DRW.setAttribute('dir', 'rtl');
    DRW.setAttribute('aria-label', 'قائمة المادة');

    var x = el('button', 'drama-close', '\u2715');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق القائمة');
    x.addEventListener('click', close);
    DRW.appendChild(x);

    var hd = el('div', 'drawer-header');
    var av = el('div', 'avatar-circle', 'S');
    av.id = 'courseDrawerInitial';
    hd.appendChild(av);
    var meta = el('div', 'user-meta');
    var nm = el('strong', 'user-name', '');
    nm.id = 'courseUserName';
    meta.appendChild(nm);
    meta.appendChild(el('span', 'course-tag', (c && c.tag) || 'مرحباً بك'));
    hd.appendChild(meta);
    DRW.appendChild(hd);

    /* «المقرر» sits right under the account, before the course itself */
    var planBox = el('div', 'drawer-section');
    planBox.appendChild(nav('\u{1F4DA} \u0627\u0644\u0645\u0642\u0631\u0631', {
      arrow: true,
      act: function () { openPlan(); }
    }));
    DRW.appendChild(planBox);

    if (c) {
      c.sections.forEach(function (sec) {
        var box = el('div', 'drawer-section');
        box.appendChild(el('div', 'section-label', sec.title));
        sec.rows.forEach(function (r) {
          box.appendChild(nav(r.label, {
            arrow: r.arrow, badge: r.badge, muted: r.muted,
            act: function () { rowAction(r); }
          }));
        });
        DRW.appendChild(box);
      });
    }

    /* the book's own reading controls live behind a bar we hide, so the drawer
       carries them: dark mode, the language of the display, and the font size */
    var read = el('div', 'drawer-section');
    read.id = 'readingSection';
    read.appendChild(el('div', 'section-label', '\u2699\uFE0F \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0627\u0644\u0642\u0631\u0627\u0621\u0629'));

    var darkRow = nav('\u{1F319} \u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u0644\u064a\u0644\u064a', {
      act: function () { toggleDark(darkRow); }
    });
    darkRow.id = 'row-dark';
    read.appendChild(darkRow);

    var langRow = nav('\u{1F310} \u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0636', {
      act: function () { cycleLang(langRow); }
    });
    langRow.id = 'row-lang';
    read.appendChild(langRow);

    var fontBox = el('div', 'setting-row');
    fontBox.appendChild(el('span', '', 'Aa \u062d\u062c\u0645 \u0627\u0644\u062e\u0637'));
    var fc = el('div', 'font-controls');
    var dec = el('button', '', '-'); dec.type = 'button';
    dec.setAttribute('aria-label', '\u062a\u0635\u063a\u064a\u0631 \u0627\u0644\u062e\u0637');
    dec.addEventListener('click', function () { clickIn('fontDecBtn') || clickIn('fontDownBtn'); });
    var inc = el('button', '', '+'); inc.type = 'button';
    inc.setAttribute('aria-label', '\u062a\u0643\u0628\u064a\u0631 \u0627\u0644\u062e\u0637');
    inc.addEventListener('click', function () { clickIn('fontIncBtn') || clickIn('fontUpBtn'); });
    fc.appendChild(dec); fc.appendChild(inc);
    fontBox.appendChild(fc);
    read.appendChild(fontBox);

    /* back to the book from a sub-section (the lab, the sound board, the rules) */
    var backRow = nav('\u{1F4D6} \u0627\u0644\u0643\u062a\u0627\u0628', {
      act: function () { openSection('book'); close(); }
    });
    backRow.id = 'row-book';
    read.appendChild(backRow);
    DRW.appendChild(read);
    paintReading();

    /* the subject's videos: small MP4s, playable here and downloadable for offline */
    var vbox = el('div', 'drawer-section');
    vbox.id = 'videosSection';
    vbox.appendChild(el('div', 'section-label', '\u{1F3AC} \u0641\u064a\u062f\u064a\u0648\u0647\u0627\u062a \u0627\u0644\u0645\u0627\u062f\u0629'));
    var vbody = el('div', 'videos-body');
    vbody.appendChild(el('div', 'books-note', '\u0628\u0646\u062c\u064a\u0628 \u0627\u0644\u0641\u064a\u062f\u064a\u0648\u0647\u0627\u062a\u2026'));
    vbox.appendChild(vbody);
    DRW.appendChild(vbox);
    fillVideos(vbody);

    /* the subject's own books: the PDFs uploaded for this subject, opened in the reader */
    var shelf = el('div', 'drawer-section');
    shelf.id = 'booksSection';
    shelf.appendChild(el('div', 'section-label', '\u{1F4D5} \u0643\u062a\u0628 \u0627\u0644\u0645\u0627\u062f\u0629'));
    var shelfBody = el('div', 'books-body');
    shelfBody.appendChild(el('div', 'books-note', '\u0628\u0646\u062c\u064a\u0628 \u0627\u0644\u0643\u062a\u0628\u2026'));
    shelf.appendChild(shelfBody);
    DRW.appendChild(shelf);
    fillShelf(shelfBody);

    var shelfRow = nav('\u{1F4DA} \u0631\u0641\u0648\u0641 \u0627\u0644\u0643\u062a\u0628', {
      act: function () { close(); location.href = new URL('../', location.href).href; }
    });
    shelfRow.id = 'row-shelves';
    DRW.appendChild(shelfRow);

    /* the account rows at the foot of the drawer */
    var foot = el('div', 'drawer-footer');
    var syncBtn = nav('\u{1F504} \u0632\u0627\u0645\u0646 \u062f\u0644\u0648\u0642\u062a\u064a', { act: function () { accountRow('\u0632\u0627\u0645\u0646'); } });
    syncBtn.id = 'course-sync';
    var outBtn = nav('\u{1F6AA} \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062e\u0631\u0648\u062c', { act: function () { accountRow('\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062e\u0631\u0648\u062c'); } });
    outBtn.id = 'course-logout';
    var inBtn = nav('\u21AA \u0633\u062c\u0651\u0644 \u0628\u062c\u0648\u062c\u0644', { act: function () { accountRow('\u0633\u062c\u0651\u0644 \u0628\u062c\u0648\u062c\u0644'); } });
    inBtn.id = 'course-signin';
    foot.appendChild(syncBtn); foot.appendChild(outBtn); foot.appendChild(inBtn);
    DRW.appendChild(foot);

    document.body.appendChild(DRW);
    deEmoji(DRW);
    if (window.MutationObserver) {
      new MutationObserver(function () { deEmoji(DRW); }).observe(DRW, { childList: true, subtree: true });
    }

    BD = el('div', 'drawer-backdrop');
    BD.id = 'courseDrawerBackdrop';
    BD.addEventListener('click', close);
    document.body.appendChild(BD);

    setInterval(paintPage, 700);
    paintPage();

    var nm = accountName();
    var ini = document.getElementById('courseDrawerInitial');
    if (ini) ini.textContent = initial(nm);
    var nmEl = document.getElementById('courseUserName');
    if (nmEl) nmEl.textContent = nm;
    accountState();
  }

  /* the account rows only appear when they can do their job */
  function accountState() {
    var signed = false;
    try { signed = !!(window.StudyAccount && window.StudyAccount.signedIn && window.StudyAccount.signedIn()); } catch (e) {}
    var a = document.getElementById('course-sync'), b = document.getElementById('course-logout'), c = document.getElementById('course-signin');
    if (a) a.hidden = !signed;
    if (b) b.hidden = !signed;
    if (c) c.hidden = signed;
  }

  function sync() {
    accountState();
    var nm = accountName();
    var nmEl = document.getElementById('courseUserName');
    if (nmEl) nmEl.textContent = nm;
    var ini = document.getElementById('courseAvatarIni');
    if (ini) ini.textContent = initial(nm);
    var din = document.getElementById('courseDrawerInitial');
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
    document.body.classList.add('course-drawer-open');
  }
  function close() {
    if (BD) BD.classList.remove('open');
    if (DRW) DRW.classList.remove('open');
    document.body.classList.remove('course-drawer-open');
  }

  function boot() {
    if (ready) return;
    ready = true;
    buildBar();
    clearBookBar();
    var f = document.getElementById('bkLiveBook');
    if (f) f.addEventListener('load', function () { clearBookBar(); sync(); });
    setTimeout(buildBar, 800);
    setTimeout(clearBookBar, 800);
    setTimeout(buildBar, 2000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  [400, 1200, 2400].forEach(function (t) { setTimeout(boot, t); });
})();
