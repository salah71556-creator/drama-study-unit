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
          { label: '🎧 الوحدة 1: التحيات (Unit One: Greetings)', arrow: true, page: 7 },
          { label: '🎧 ⚠️ الجزء الناقص (ملف 2 — ص 19–21)', arrow: true, page: 8 },
          { label: '🎧 الوحدة 1: تابع المجاملات والتدريبات (pp. ', arrow: true, page: 9 },
          { label: '🎧 الوحدة 2: الشكر والأسف والاعتذار والردود', arrow: true, page: 14 },
          { label: '🎧 أولاً: التعبير عن الشكر والامتنان (Gratitude ·', arrow: true, page: 19 },
          { label: '🎧 ثانيًا: الندم والاعتذار والرد عليها (Apologizi', arrow: true, page: 22 },
          { label: '🎧 نهاية الوحدة 2 (Unit Two Closing · pp. 4', arrow: true, page: 29 },
          { label: '🎧 الوحدة 3: تقديم الطلبات وطلب المساعدة (U', arrow: true, page: 31 },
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
          { label: '🎧 الوحدة 8: التعبير عن الشك وعدم اليقين (C', arrow: true, page: 81 },
          { label: '🎧 الوحدة 9: الحديث عن أحداث المستقبل (Chap', arrow: true, page: 87 }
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
    /* الوش بيتأكد كل نبضة: لو أي حاجة على الصفحة مسحت الأيقونة، بترجع */
    var face = document.getElementById('courseAvatarIni');
    if (face && !face.textContent.trim() && !face.querySelector('svg')) paintFace(face, accountName());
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
  /* مفيش حرف ثابت: أول حرف من الاسم أو الإيميل، ولو مفيش حاجة أيقونة شخص */
  var PERSON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.6" r="3.6"/><path d="M4.9 20c.9-3.6 3.7-5.6 7.1-5.6s6.2 2 7.1 5.6"/></svg>';
  function initial(name) {
    var t = String(name || '').trim();
    if (!t || t === '\u062d\u0633\u0627\u0628\u0643') return '';
    return t.charAt(0).toUpperCase();
  }
  function paintFace(span, name) {
    if (!span) return;
    var ch = initial(name);
    if (ch) { span.textContent = ch; span.classList.remove('neutral'); }
    else { span.innerHTML = PERSON_ICON; span.classList.add('neutral'); }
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
    /* كان هنا جرس «الإشعارات» بيعمل توست «مفيش إشعارات جديدة» وبس: زرار ميّت.
       بقى زر الوضع الليلي، بنفس المكان وبنفس المقاس. الحالة بتتحفظ في site_look
       (نفس مفتاح الرف) فبتفضل بعد الريفريش وبين الصفحات. */
    var theme = el('button', 'drama-icon-btn');
    theme.type = 'button';
    theme.id = 'courseThemeBtn';
    theme.setAttribute('aria-label', 'الوضع الليلي');
    theme.setAttribute('aria-pressed', 'false');
    theme.addEventListener('click', function () {
      if (window.StudyHome && window.StudyHome.toggleDark) { window.StudyHome.toggleDark(); return; }
      var on = !(document.body.classList.contains('dk') || document.body.classList.contains('dark-mode'));
      document.body.classList.toggle('dk', on);
      document.body.classList.toggle('dark-mode', on);
      try { var v = JSON.parse(localStorage.getItem('site_look') || '{}') || {}; v.dark = on; localStorage.setItem('site_look', JSON.stringify(v)); } catch (e) {}
    });
    var av = el('button', 'drama-avatar');
    av.type = 'button';
    av.setAttribute('aria-label', 'الحساب');
    var ini = el('span', 'ini');
    ini.id = 'courseAvatarIni';
    ini.style.lineHeight = '1';
    av.appendChild(ini);
    av.appendChild(el('span', 'dot'));
    av.addEventListener('click', function () { open(); });
    acts.appendChild(av); acts.appendChild(theme);
    /* subject-home.js بيتحمّل بعد الملف ده، فبنلوّن الأيقونة أول ما يبقى جاهز */
    (function paintThemeSoon(n) {
      if (window.StudyHome && window.StudyHome.paintTheme) { window.StudyHome.paintTheme(); return; }
      if (n > 20) return;
      setTimeout(function () { paintThemeSoon(n + 1); }, 250);
    })(0);

    /* التنقل بالسحب بس: مفيش أزرار تقليب تحت. العداد بيفضل في الهيدر */
    var nav = el('div', 'drama-pagenav');
    var num = el('span', 'pn-num', '\u2014');
    num.id = 'coursePageNum';
    nav.appendChild(num);

    /* in RTL the first child is the rightmost: account + bell right, the page counter left */
    wrap.appendChild(acts); wrap.appendChild(pick); wrap.appendChild(nav);
    h.appendChild(wrap);

    setInterval(paintPage, 700);
    paintPage();

    var nm = accountName();
    paintFace(ini, nm);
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
    /* الإيموجي بتطلع مربعات فاضية على تليفونه، والأرقام كفاية: بنشيلها من
       نص الصفوف كلها، وكل صف بيفضل يقول اللي بيفتحه بالكلام */
    var clean = String(text == null ? '' : text)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/gu, '')
      .replace(/^\s+|\s+$/g, '');
    var esc = String(clean)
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
          /* the title is its own block: full width, two lines at most, so the
             card keeps one shape whatever the title's length */
          var row = nav('', {
            arrow: true,
            act: function () {
              close();
              location.href = new URL('../read/?id=' + encodeURIComponent(b.id), location.href).href;
            }
          });
          row.insertBefore(el('span', 'bt', b.title || '\u0643\u062a\u0627\u0628'), row.firstChild);
          /* pages and weight on their own line, so a long title never pushes them into the link */
          var meta = [b.pages ? b.pages + ' \u0635\u0641\u062d\u0629' : '', b.size ? fmtSize(b.size) : '']
            .filter(Boolean).join(' \u00b7 ');
          if (meta) {
            row.classList.add('book-item');
            row.appendChild(el('span', 'book-meta', meta));
          }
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

  /* ── the player's own styles ────────────────────────────────────────────
     They live here, beside the code that builds the player, so the shared
     stylesheet keeps its single owner. Nothing here touches the drawer. */
  var PLAYER_CSS = [
    '.video-box{position:relative}',
    '.video-big{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:64px;border:0;border-radius:50%;background:rgba(216,185,106,.95);color:#141E2B;display:flex;align-items:center;justify-content:center;z-index:3;box-shadow:0 8px 26px rgba(0,0,0,.45);cursor:pointer}',
    '.video-big svg{width:28px;height:28px;margin-inline-start:3px}',
    '.video-big[hidden]{display:none}',
    '.video-msg{position:absolute;left:10px;right:10px;top:50%;transform:translateY(-50%);z-index:4;text-align:center;color:#f4efe6;font:700 13px/1.7 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:rgba(13,22,38,.95);border:1px solid #3a4657;border-radius:14px;padding:14px}',
    '.video-msg[hidden]{display:none}',
    '.video-msg button{margin-top:10px;min-height:44px;padding:0 18px;border-radius:12px;border:0;background:#C9A227;color:#141E2B;font:800 13px/1 inherit;cursor:pointer}',
    '.video-sheet .books-note a{color:#D8B96A;font-weight:800;text-decoration:underline}',
    '.slide-box.deck{flex-direction:column;align-items:stretch}',
    '.slide-pages{flex:1;min-height:0;width:100%;overflow:auto;-webkit-overflow-scrolling:touch;display:flex;align-items:flex-start;justify-content:center;background:#0d1626}',
    '.slide-pages canvas{display:block;margin:0 auto;border-radius:8px;background:#fff}',
    '.slide-pages .slide-loading{color:#9fb0c4;font:700 13px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;padding:22px 10px;text-align:center}',
    '.slide-pgnav{display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 0 0}',
    '.slide-pgnav button{min-width:44px;min-height:44px;border-radius:12px;border:1px solid #3a4657;background:none;color:#dfe5ec;font:800 16px/1 inherit;cursor:pointer}',
    '.slide-pgnav button:disabled{opacity:.35;cursor:default}',
    '.slide-pgnav .pg-n{font:800 12px/1 inherit;color:#9fb0c4;min-width:56px;text-align:center;direction:ltr}',
    '.src-sheet{position:fixed;left:0;right:0;top:0;bottom:0;z-index:1300;background:#0d1626;display:flex;flex-direction:column;direction:rtl;color:#e9eef5}',
    '#videosSection .nav-item{align-items:center;gap:8px;flex-wrap:nowrap}',
    '#videosSection .nav-label{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;text-align:right;overflow:hidden}',
    '#videosSection .v-name{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;max-width:100%;overflow:hidden;white-space:normal;overflow-wrap:anywhere;line-height:1.35;font-size:12.5px}',
    '#videosSection .nav-item.video-item{min-height:80px;height:80px;box-sizing:border-box}',
    '#videosSection .nav-label .v-sub{display:flex;align-items:center;gap:6px;flex:0 0 auto;order:0;max-width:100%;overflow:hidden;color:#8d96a1;font-size:11.5px;font-weight:600;margin-top:2px;white-space:nowrap}',
    '#videosSection .v-sub .v-kind{overflow:hidden;text-overflow:ellipsis;min-width:0}',
    '#videosSection .v-sub .badge-count{flex:0 0 auto;margin:0}',
    '#videosSection .m-num{flex:0 0 auto}',
    '#videosSection .badge-count{flex:0 0 auto}',
    '#videosSection .arrow{flex:0 0 auto}',
    '.src-sheet svg.ic{width:15px;height:15px;flex:0 0 auto;fill:none;stroke:#A98A48;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round;vertical-align:-3px;margin-inline-end:6px}',
    '.src-title svg.ic{display:none}',
    '.src-hd{display:flex;align-items:center;gap:6px;padding:8px 10px 4px}',
    '.src-tt{flex:1;min-width:0;text-align:center}',
    '.src-title{display:block;font:800 15px/1.35 inherit;color:#f4efe6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.src-sub{display:block;font:600 11.5px/1.4 inherit;color:#9fb0c4;margin-top:2px}',
    '.src-ico{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:0;background:none;color:#cfd8e3;display:flex;align-items:center;justify-content:center;cursor:pointer;font:16px/1 inherit}',
    '.src-ico svg{width:20px;height:20px}',
    '.src-tabs{display:flex;gap:8px;justify-content:center;padding:2px 10px 8px;flex-wrap:wrap}',
    '.src-tab{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 15px;border-radius:999px;border:1px solid #3a4657;background:#101c2e;color:#cfd8e3;font:800 13px/1 inherit;cursor:pointer}',
    '.src-tab svg{width:16px;height:16px}',
    '.src-tab.on{background:#1b2942;border-color:#D8B96A;color:#F5DE9E}',
    '.src-stage{flex:0 0 auto;padding:0 10px}',
    '.src-stage .video-box{flex:0 0 auto;padding:0}',
    '.src-stage .video-box video{max-height:38vh;border-radius:14px}',
    '.src-cap{position:absolute;left:0;right:0;top:0;padding:8px 12px 20px;background:linear-gradient(180deg,rgba(8,14,24,.88),rgba(8,14,24,0));color:#f4efe6;font:800 12.5px/1.4 inherit;text-align:center;border-radius:14px 14px 0 0;pointer-events:none}',
    '.src-stage .slide-box{flex:0 0 auto;height:auto;padding:0;flex-direction:column}',
    '.src-stage .slide-pages{flex:0 0 auto;height:auto;max-height:38vh}',
    '.src-stage .au-card{margin:0}',
    '.src-stage .au-wave{max-height:56px}',
    '.src-empty{color:#9fb0c4;font:700 13px/1.7 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;text-align:center;padding:26px 12px}',
    '.src-acts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px 10px 2px}',
    '.src-acts .video-bar{background:none;padding:0}',
    '.src-acts .books-note{color:#8d96a1;text-align:center;padding:2px 10px 0;font-size:11.5px}',
    '.src-lh{display:flex;align-items:baseline;gap:8px;padding:8px 16px 4px}',
    '.src-lh b{font:800 13.5px/1.4 inherit;color:#F5DE9E}',
    '.src-lh span{font:600 11.5px/1.4 inherit;color:#9fb0c4}',
    '.src-list{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 10px 14px;display:flex;flex-direction:column;gap:8px}',
    '.src-row{display:flex;align-items:center;gap:10px;background:#111d30;border:1px solid rgba(216,185,106,.14);border-radius:14px;padding:9px 11px;cursor:pointer}',
    '.src-row.on{border-color:#D8B96A}',
    '.src-row.soon{cursor:default;opacity:.92}',
    '.src-play{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:0;background:#C9A227;color:#141E2B;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.src-play svg{width:18px;height:18px;margin-inline-start:2px}',
    '.src-row.soon .src-play{background:#2a3444;color:#8d96a1;cursor:default}',
    '.src-mid{flex:1;min-width:0;text-align:right}',
    '.src-name{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:800 13px/1.5 inherit;color:#f0f3f8}',
    '.src-desc{display:block;font:600 11.5px/1.4 inherit;color:#93a0b1;margin-top:2px}',
    '.src-num{display:inline-block;font:800 11px/1 inherit;color:#E3C77C;background:rgba(216,185,106,.14);border-radius:8px;padding:3px 6px;margin-inline-end:6px;vertical-align:1px}',
    '.src-badge{flex:0 0 auto;font:800 11px/1 inherit;padding:6px 10px;border-radius:999px}',
    '.src-badge.ok{background:rgba(46,160,90,.18);color:#5fd08a;border:1px solid rgba(46,160,90,.5)}',
    '.src-badge.soon{background:rgba(216,185,106,.14);color:#E3C77C;border:1px solid rgba(216,185,106,.45)}'
  ].join('\n');
  function playerCss() {
    if (document.getElementById('playerCss')) return;
    var st = document.createElement('style');
    st.id = 'playerCss';
    st.textContent = PLAYER_CSS;
    document.head.appendChild(st);
  }

  /* PDF.js is already in the repo: the phone's own browser refuses to draw a
     PDF inside an iframe, so the deck is drawn here as pages instead */
  var PDF_LIB = null, PDF_LOAD = null;
  function pdfjs() {
    if (PDF_LIB) return Promise.resolve(PDF_LIB);
    if (PDF_LOAD) return PDF_LOAD;
    PDF_LOAD = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = new URL('../vendor/pdf.min.js', location.href).href;
      s.onload = function () {
        var lib = window.pdfjsLib;
        if (!lib) { rej(new Error('no-lib')); return; }
        try { lib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.js', location.href).href; } catch (e) {}
        PDF_LIB = lib; res(lib);
      };
      s.onerror = function () { rej(new Error('no-script')); };
      document.head.appendChild(s);
    });
    PDF_LOAD.catch(function () { PDF_LOAD = null; });
    return PDF_LOAD;
  }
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
  /* "الوحدة 1 — الدراما وأشكالها — سلايدات" under a unit already named
     "الوحدة 1" only needs the last part to be clear */
  /* the row's own number and its words: the number comes from the title when
     it carries one, otherwise from the section it belongs to. Every slide and
     audio row used to read «سلايدات» / «ملخص صوتي» alone, so four rows looked
     identical and the unit was gone. */
  function mediaText(title, section) {
    var t = String(title || '').trim();
    var sec = secKey(section);
    var m = sec.match(/\d+(?:[.\-]\d+)?/);
    var num = m ? m[0] : '';
    if (num) {
      var re = new RegExp('^(?:\\u0627\\u0644\\u0648\\u062d\\u062f\\u0629\\s*)?' + num.replace('.', '\\.') + '\\s*(?:[\\u2014\\u2013:\\-|]\\s*)?');
      var cut = t.replace(re, '').trim();
      if (cut && cut !== t) t = cut;
    }
    if (sec && t.indexOf(sec) === 0) t = t.slice(sec.length).replace(/^[\s\u2014\u2013:\-]+/, '');
    return { num: num, text: t || sec || String(title || '').trim() };
  }

  function mediaLabel(title, section, lastOnly) {
    var t = String(title || '').trim(), sec = secKey(section);
    if (sec && t.indexOf(sec) === 0) t = t.slice(sec.length).replace(/^[\s\u2014\u2013:\-]+/, '');
    if (lastOnly) {
      var parts = t.split(/\s*[\u2014\u2013]\s*/).filter(function (x) { return x.trim(); });
      if (parts.length > 1) t = parts[parts.length - 1];
    }
    return t || sec || String(title || '').trim();
  }
  /* «1.1 — ليه بتدرس النقد» → العنوان «ليه بتدرس النقد» والرقم شارة صغيرة.
     الرقم مش ترتيب يعرفه الطالب، فمابيبقاش جزء من العنوان. */
  function splitNum(t) {
    var raw = String(t || '').trim();
    var m = /^(\d+(?:\.\d+)?)\s*(?:[\u2014\u2013\-:|\u00b7]\s*)?(.+)$/.exec(raw);
    if (!m) return { num: '', text: raw };
    var rest = String(m[2] || '').trim();
    /* رقم لوحده من غير عنوان مش بنلمسه */
    if (!rest || !/[\u0621-\u064A]/.test(rest)) return { num: '', text: raw };
    return { num: m[1], text: rest };
  }
  function numChip(n) {
    if (!n) return null;
    var c = el('span', 'm-num', n);
    return c;
  }
  function titledRowText(txt) { return splitNum(txt).text; }

  function secNum(s) { var m = secKey(s).match(/^(\d+)(?:[.\-](\d+))?/); return m ? [parseInt(m[1], 10), parseInt(m[2] || '0', 10)] : [9999, 9999]; }
  /* the flat, ordered lists the sheets step through: a slide viewer's «next»
     is the next slide of the subject, whichever unit it belongs to */
  var MEDIA = { videos: [], slides: [], audio: [] };

  /* a clip whose length the shelf never learned (duration=0) keeps its badge
     empty until the student plays it once; then the length is on the row for
     good, with no extra request on a data budget */
  function clipLength(v) {
    if (v.duration) return v.duration;
    try { return +localStorage.getItem('vdur:' + v.id) || 0; } catch (e) { return 0; }
  }
  function keepLength(id, sec) {
    if (!sec || !isFinite(sec)) return;
    try { localStorage.setItem('vdur:' + id, String(Math.round(sec))); } catch (e) {}
  }

  /* every media row in the drawer is built the same way: a small number chip,
     one line for the name (a long name is cut, not wrapped over four lines),
     an optional muted line, the length or size, then the arrow */
  function shortName(t) {
    return String(t || '').replace(/\s*[\u2014\u2013-]\s*(\u0633\u0644\u0627\u064a\u062f\u0627\u062a|\u0645\u0644\u062e\u0635 \u0635\u0648\u062a\u064a)\s*$/, '').trim();
  }
  function mediaRow(text, num, badge, act, cls, sub) {
    var row = el('button', 'nav-item' + (cls ? ' ' + cls : ''));
    row.type = 'button';
    var chip = numChip(num);
    if (chip) row.appendChild(chip);
    var box = el('span', 'nav-label');
    box.appendChild(el('span', 'v-name', shortName(text)));
    /* المدة/الحجم على سطر النوع مش عمود لوحده: عمود الشارة كان بياكل 53px من
       عرض الاسم، والاسم الطويل (زي «الأصوات الأنفية وغيرها من السواكن
       (Nasal & Other Consonants)») كان بيتقص في نصه */
    if (sub || badge) {
      var subLine = el('span', 'v-sub');
      if (sub) subLine.appendChild(el('span', 'v-kind', sub));
      if (badge) subLine.appendChild(el('span', 'badge-count', badge));
      box.appendChild(subLine);
    }
    row.appendChild(box);
    row.appendChild(el('span', 'arrow', '\u203A'));
    if (act) row.addEventListener('click', act);
    return row;
  }

  function fillVideos(body) {
    /* the rows' own styles must be there before the rows are, not only after a
       sheet opens: without this the drawer showed tall, wrapped, misordered rows */
    playerCss();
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
      MEDIA = { videos: [], slides: [], audio: [] };
      order.sort(function (a, b) { var x = secNum(a), y = secNum(b); return x[0] - y[0] || x[1] - y[1] || (a < b ? -1 : a > b ? 1 : 0); });

      if (!order.length) {
        /* a subject whose syllabus has units but no file yet still needs the
           screen: every tab then lists its units as «قيد الإنشاء» */
        if (!syllabusUnits().length) { if (box) box.style.display = 'none'; return; }
        if (box) {
          box.style.display = '';
          var lbl = box.querySelector('.section-label');
          if (lbl) lbl.textContent = '\u{1F4DA} \u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u0627\u062f\u0629';
        }
        body.appendChild(nav('\u{1F4DA} \u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u0627\u062f\u0629', {
          arrow: true, act: function () { openSources('videos', null); }
        }));
        return;
      }
      if (box) box.style.display = '';

      order.forEach(function (k) {
        var u = units[k];
        var hasVideo = u.videos.length > 0;
        /* a unit with no video still shows its slides and audio, under its own name */
        if (!hasVideo) {
          body.appendChild(el('div', 'media-sec', u.sec || '\u0648\u062d\u062f\u0629 \u063a\u064a\u0631 \u0645\u0631\u0642\u0651\u0645\u0629'));
        }
        u.videos.forEach(function (v) {
          MEDIA.videos.push(v);
          /* a long title like «1.3 — وظيفة النقد | مصطلحات: …» splits at the
             first «|»: the head is the row's title, the rest a muted line under
             it, one line each, and the row keeps its height */
          var rawT = String(v.title || v.section || '');
          var pipeAt = rawT.indexOf('|');
          var headT = pipeAt > 0 ? rawT.slice(0, pipeAt).trim() : rawT;
          var tailT = pipeAt > 0 ? rawT.slice(pipeAt + 1).trim() : '';
          var vt = mediaText(mediaLabel(headT, v.section, false), v.section);
          var row = mediaRow(vt.text, vt.num, (clipLength(v) ? fmtDur(clipLength(v)) : ''), function () { openSources('videos', v); }, 'video-item', tailT || '\u0634\u0631\u062d \u0645\u0631\u0626\u064a');
          var state = el('span', 'v-state', '');
          row.appendChild(state);
          stored(v.id).then(function (yes) { state.textContent = yes ? '\u2713 \u0645\u062a\u062e\u0632\u0646' : ''; state.className = 'v-state' + (yes ? ' on' : ''); });
          body.appendChild(row);
        });
        u.slides.forEach(function (sl) {
          MEDIA.slides.push(sl);
          var st = mediaText(sl.title || sl.section, sl.section);
          var srow = mediaRow(st.text, st.num, fmtSize(sl.size), function () { openSources('slides', sl); }, 'slide-item', '\u0633\u0644\u0627\u064a\u062f\u0627\u062a');
          body.appendChild(srow);
        });
        u.audio.forEach(function (a) {
          MEDIA.audio.push(a);
          var at = mediaText(a.title || a.section, a.section);
          var arow = mediaRow(at.text, at.num, (a.duration ? fmtDur(a.duration) : fmtSize(a.size)), function () { openSources('audio', a); }, 'slide-item audio-item', '\u0645\u0644\u062e\u0635 \u0635\u0648\u062a\u064a');
          body.appendChild(arow);
        });
      });
    })
      .catch(function () {
        body.innerHTML = '';
        body.appendChild(el('div', 'books-note', '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u062c\u064a\u0628 \u0627\u0644\u0641\u064a\u062f\u064a\u0648\u0647\u0627\u062a \u062f\u0644\u0648\u0642\u062a\u064a.'));
      });
  }

  /* ── ONE SWIPE RULE FOR THE WHOLE SITE ───────────────────────────────────
     a drag toward the LEFT goes forward, a drag toward the RIGHT goes back.
     Every paging surface calls this helper, so no two of them can end up
     mirrored. `skip` names a subtree whose own gestures belong to it. */
  function swipeNav(node, onNext, onPrev, skip) {
    var sx = null, sy = 0, st = 0, moved = false;
    node.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { sx = null; return; }
      if (skip && e.target && e.target.closest && e.target.closest(skip)) { sx = null; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); moved = false;
    }, { passive: true });
    node.addEventListener('touchmove', function (e) {
      if (sx === null || e.touches.length !== 1) return;
      var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { moved = true; if (e.cancelable) e.preventDefault(); }
    }, { passive: false });
    node.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, dt = Date.now() - st;
      sx = null;
      if (!moved || dt > 800 || Math.abs(dx) < 50 || Math.abs(dy) > 70) return;
      if (dx < 0) { if (onNext) onNext(); } else if (onPrev) onPrev();
    }, { passive: true });
  }

  /* step a sheet to its neighbour in the same unit, the same way every time */
  function sheetStep(wrap, list, index, openFn, pause, skip) {
    if (!list || list.length < 2) return;
    function step(n) {
      if (n < 0 || n >= list.length) return;
      if (pause) pause();
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      openFn(list[n], list, n);
    }
    swipeNav(wrap, function () { step(index + 1); }, function () { step(index - 1); }, skip);
  }

  /* the two arrows a paging sheet carries: forward is the left one */
  function stepBar(bar, list, index, openFn, pause) {
    if (!list || list.length < 2) return;
    var row = el('div', 'sheet-step');
    function mk(txt, label, n) {
      var b = el('button', 'step-btn', txt);
      b.type = 'button'; b.setAttribute('aria-label', label);
      b.disabled = n < 0 || n >= list.length;
      b.addEventListener('click', function () {
        if (b.disabled) return;
        if (pause) pause();
        var w = bar.parentNode;
        if (w && w.parentNode) w.parentNode.removeChild(w);
        openFn(list[n], list, n);
      });
      return b;
    }
    row.appendChild(mk('\u2039 \u0627\u0644\u0644\u064a \u0642\u0628\u0644\u0647', '\u0627\u0644\u0633\u0627\u0628\u0642', index - 1));
    var n = el('span', 'step-n', (index + 1) + ' / ' + list.length);
    n.setAttribute('dir', 'ltr');
    row.appendChild(n);
    row.appendChild(mk('\u0627\u0644\u0644\u064a \u0628\u0639\u062f\u0647 \u203a', '\u0627\u0644\u062a\u0627\u0644\u064a', index + 1));
    bar.appendChild(row);
  }

  /* slides: the file on the worker, shown in an overlay over the site */
  /* ── «مصادر المادة»: شاشة واحدة، تلات تابات، مشغل فوق وليستة الدروس تحت ──
     الشكل اللي صلاح بعته. المشغلات نفسها هي اللي كانت شغالة: الفيديو بزرار
     التشغيل الكبير ومعالجة الخطأ، والسلايدات على canvas، والصوت بتنزيل واحد. */
  var SRC_KINDS = [
    { key: 'videos', label: '\u0641\u064a\u062f\u064a\u0648', head: '\u0641\u064a\u062f\u064a\u0648\u0647\u0627\u062a \u0627\u0644\u0645\u0627\u062f\u0629',
      icon: 'M3.5 6.5h12.5v11H3.5zM16 10.2l4.5-2.6v8.8L16 13.8' },
    { key: 'slides', label: '\u0627\u0644\u0633\u0644\u0627\u064a\u062f\u0627\u062a', head: '\u0633\u0644\u0627\u064a\u062f\u0627\u062a \u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0627\u062a',
      icon: 'M3.5 4.5h17v11h-17zM9 19.5h6M12 15.5v4' },
    { key: 'audio', label: '\u0627\u0644\u0635\u0648\u062a', head: '\u0627\u0644\u0645\u0644\u062e\u0635\u0627\u062a \u0627\u0644\u0635\u0648\u062a\u064a\u0629',
      icon: 'M4 9.5h3l4-4v13l-4-4H4zM16.2 9.2a4 4 0 0 1 0 5.6M18.6 6.8a7.4 7.4 0 0 1 0 10.4' }
  ];
  function srcKind(k) {
    for (var i = 0; i < SRC_KINDS.length; i++) if (SRC_KINDS[i].key === k) return SRC_KINDS[i];
    return SRC_KINDS[0];
  }
  function numOfSection(sec) {
    var m = String(sec == null ? '' : sec).match(/\d+(?:[.\-]\d+)?/);
    return m ? m[0].replace('-', '.') : '';
  }

  /* the syllabus itself says what the subject contains: a unit with no file of
     one kind is not missing data, it is still being made */
  var SYLLABUS = null;
  function syllabusUnits() {
    if (SYLLABUS) return SYLLABUS;
    var c = cfg(), out = [], seen = {};
    var words = {
      '\u0627\u0644\u0623\u0648\u0644': 1, '\u0627\u0644\u0623\u0648\u0644\u0649': 1,
      '\u0627\u0644\u062b\u0627\u0646\u064a': 2, '\u0627\u0644\u062b\u0627\u0646\u064a\u0629': 2,
      '\u0627\u0644\u062b\u0627\u0644\u062b': 3, '\u0627\u0644\u062b\u0627\u0644\u062b\u0629': 3,
      '\u0627\u0644\u0631\u0627\u0628\u0639': 4, '\u0627\u0644\u0631\u0627\u0628\u0639\u0629': 4,
      '\u0627\u0644\u062e\u0627\u0645\u0633': 5, '\u0627\u0644\u062e\u0627\u0645\u0633\u0629': 5,
      '\u0627\u0644\u0633\u0627\u062f\u0633': 6, '\u0627\u0644\u0633\u0627\u062f\u0633\u0629': 6,
      '\u0627\u0644\u0633\u0627\u0628\u0639': 7, '\u0627\u0644\u0633\u0627\u0628\u0639\u0629': 7,
      '\u0627\u0644\u062b\u0627\u0645\u0646': 8, '\u0627\u0644\u062b\u0627\u0645\u0646\u0629': 8,
      '\u0627\u0644\u062a\u0627\u0633\u0639': 9, '\u0627\u0644\u062a\u0627\u0633\u0639\u0629': 9,
      '\u0627\u0644\u0639\u0627\u0634\u0631': 10, '\u0627\u0644\u0639\u0627\u0634\u0631\u0629': 10
    };
    ((c && c.sections) || []).forEach(function (sec) {
      ((sec && sec.rows) || []).forEach(function (r) {
        var t = String(r.label || '');
        var isUnit = /\u0648\u062d\u062f\u0629|\u0645\u062d\u0627\u0636\u0631\u0629|\u062f\u0631\u0633|Lecture|Unit/i.test(t);
        var isTopic = r.page != null && !/\u062f\u0644\u064a\u0644|\u062a\u0646\u0638\u064a\u0645|\u0645\u0642\u0631\u0631|\u0628\u0646\u0643|\u0623\u0633\u0626\u0644\u0629|\u0643\u0648\u064a\u0632|\u0642\u0627\u0645\u0648\u0633/.test(t);
        if (!isUnit && !isTopic) return;
        var num = numOfSection(t), k;
        if (!num) { for (k in words) if (t.indexOf(k) >= 0) { num = String(words[k]); break; } }
        var name = t.replace(/^[^\u0621-\u064Aa-zA-Z0-9]+/, '')
          .replace(/^\u0627\u0644\u0648\u062d\u062f\u0629\s*\S+\s*[:\u061a]?\s*/, '')
          .replace(/^\u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0629\s*\S+\s*[:\u061a]?\s*/, '')
          .replace(/^\u0627\u0644\u062f\u0631\u0633\s*\S+\s*[:\u061a]?\s*/, '')
          .replace(/^\(?Lecture\s*\d+\)?\s*/i, '')
          .trim();
        if (!num) num = 't' + (out.length + 1);
        if (seen[num]) return;
        seen[num] = 1;
        out.push({ num: num, name: name || t });
      });
    });
    SYLLABUS = out;
    return out;
  }

  function srcDesc(kind, it) {
    if (kind === 'videos') return '\u0634\u0631\u062d \u0645\u0631\u0626\u064a' + (it && clipLength(it) ? ' \u00b7 ' + fmtDur(clipLength(it)) : '');
    if (kind === 'slides') return '\u0633\u0644\u0627\u064a\u062f\u0627\u062a' + (it && it.size ? ' \u00b7 ' + fmtSize(it.size) : '');
    return '\u0645\u0644\u062e\u0635 \u0635\u0648\u062a\u064a' + (it && (it.duration || it.size) ? ' \u00b7 ' + (it.duration ? fmtDur(it.duration) : fmtSize(it.size)) : '');
  }

  /* what the tab shows: the files that exist, then the syllabus units that have
     no file of this kind yet, each with its own state */
  function srcList(kind) {
    var rows = [], have = {};
    (MEDIA[kind] || []).forEach(function (x) {
      var n = numOfSection(x.section);
      if (n) have[n] = 1;
      rows.push({ item: x, num: n, text: mediaText(x.title || x.section, x.section).text, ok: true });
    });
    syllabusUnits().forEach(function (u) {
      if (have[u.num]) return;
      rows.push({ item: null, num: u.num, text: u.name, ok: false });
    });
    rows.sort(function (a, b) {
      var x = parseFloat(a.num) || 999, y = parseFloat(b.num) || 999;
      if (x !== y) return x - y;
      if (a.ok !== b.ok) return a.ok ? -1 : 1;
      return 0;
    });
    return rows;
  }

  var DOCTOR = null, DOCTOR_P = null;
  function doctorLine(span) {
    function paint() { if (span) span.textContent = (DOCTOR ? DOCTOR + ' \u00b7 ' : '') + '\u0645\u0642\u0631\u0631 \u0627\u0644\u0645\u0646\u0647\u062c \u0627\u0644\u0645\u0639\u062a\u0645\u062f'; }
    paint();
    if (DOCTOR !== null || DOCTOR_P) return;
    DOCTOR = '';
    DOCTOR_P = fetch(new URL('../subjects.json', location.href).href)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var id = subjectId();
        ((j && j.subjects) || []).forEach(function (x) { if (x.id === id && x.doctor) DOCTOR = x.doctor; });
        paint();
        return DOCTOR;
      }).catch(function () { return ''; });
  }

  var SRC = null;
  function closeSources() {
    var cur = SRC;
    SRC = null;
    if (cur && cur.cleanup) { try { cur.cleanup(); } catch (e) {} }
    if (cur && cur.stop) { try { cur.stop(); } catch (e) {} }
    var w = document.getElementById('sourcesSheet');
    if (w && w.parentNode) w.parentNode.removeChild(w);
  }

  function openSources(kind, item) {
    playerCss();
    /* الدرج كان بيفضل مفتوح وبيبان شريط منه تحت الشاشة — يتقفل خالص بدل ما يتزح */
    try { if (window.StudyDrawer && window.StudyDrawer.isOpen()) window.StudyDrawer.close(); } catch (e) {}
    var old = document.getElementById('sourcesSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = el('div', 'src-sheet');
    wrap.id = 'sourcesSheet';
    wrap.setAttribute('dir', 'rtl');
    var subj = SUBJECT_AR[subjectId()] || '';

    var hd = el('div', 'src-hd');
    var cog = el('button', 'src-ico');
    cog.type = 'button';
    cog.setAttribute('aria-label', '\u0625\u0639\u062f\u0627\u062f\u0627\u062a');
    cog.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="3.1"/><path d="M12 3.6v2.2M12 18.2v2.2M4.4 12H6.6M17.4 12h2.2M6.6 6.6l1.6 1.6M15.8 15.8l1.6 1.6M17.4 6.6l-1.6 1.6M8.2 15.8l-1.6 1.6"/></svg>';
    cog.addEventListener('click', function () { try { if (window.StudyDrawer) window.StudyDrawer.open(); } catch (e) {} });
    var x = el('button', 'src-ico src-x', '\u2715');
    x.type = 'button';
    x.setAttribute('aria-label', '\u0625\u063a\u0644\u0627\u0642');
    x.addEventListener('click', closeSources);
    var tt = el('div', 'src-tt');
    tt.appendChild(el('span', 'src-title', subj ? subj + ' \u2014 \u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629' : '\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629'));
    var subEl = el('span', 'src-sub', '');
    tt.appendChild(subEl);
    hd.appendChild(cog); hd.appendChild(tt); hd.appendChild(x);
    wrap.appendChild(hd);

    var tabs = el('div', 'src-tabs');
    var stage = el('div', 'src-stage');
    var acts = el('div', 'src-acts');
    var lh = el('div', 'src-lh');
    var listBox = el('div', 'src-list');
    SRC_KINDS.forEach(function (k) {
      var b = el('button', 'src-tab');
      b.type = 'button';
      b.setAttribute('data-kind', k.key);
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + k.icon + '"/></svg><span>' + k.label + '</span>';
      b.addEventListener('click', function () { paintKind(k.key); });
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);
    wrap.appendChild(stage);
    wrap.appendChild(acts);
    wrap.appendChild(lh);
    wrap.appendChild(listBox);
    document.body.appendChild(wrap);

    /* the site's own bottom bar stays visible under the sheet, the way the
       mock has it */
    var tb = document.getElementById('shTabbar');
    if (tb) {
      var st = getComputedStyle(tb);
      if (st.display !== 'none' && st.visibility !== 'hidden' && !tb.classList.contains('hide')) {
        wrap.style.bottom = (Math.round(tb.getBoundingClientRect().height) || 0) + 'px';
      }
    }
    deEmoji(wrap);
    watchGate(wrap);
    doctorLine(subEl);

    var curKind = kind, mount = null;

    function stopMount() {
      if (mount && mount.stop) { try { mount.stop(); } catch (e) {} }
      mount = null;
    }

    /* on Android the back button must close this screen, not leave the page:
       one history entry is pushed when it opens, and the back press that pops
       it closes the sheet. Escape does the same on a keyboard. */
    var pushed = false, popped = false;
    try { history.pushState({ srcSheet: 1 }, ''); pushed = true; } catch (e) {}
    function onPop() { popped = true; closeSources(); }
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') closeSources(); }
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    SRC = {
      stop: stopMount,
      cleanup: function () {
        window.removeEventListener('popstate', onPop);
        window.removeEventListener('keydown', onKey);
        if (pushed && !popped) { try { history.back(); } catch (e) {} }
      }
    };

    function show(k, it) {
      stopMount();
      stage.innerHTML = '';
      acts.innerHTML = '';
      if (!it) {
        stage.hidden = true;
        acts.appendChild(el('div', 'books-note', '\u0645\u0641\u064a\u0634 \u0645\u0644\u0641 \u0641\u064a \u0627\u0644\u062a\u0627\u0628 \u062f\u0647 \u0644\u0633\u0647 \u2014 \u0627\u0644\u062f\u0631\u0648\u0633 \u0627\u0644\u0644\u064a \u062a\u062d\u062a \u0642\u064a\u062f \u0627\u0644\u0625\u0646\u0634\u0627\u0621.'));
        return;
      }
      stage.hidden = false;
      var fn = k === 'videos' ? openPlayer : k === 'audio' ? openAudio : openSlides;
      mount = fn(it, stage) || null;
      var rows = listBox.querySelectorAll('.src-row');
      for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('on', rows[i].getAttribute('data-id') === it.id);
    }

    function paintKind(k, prefer) {
      curKind = k;
      var bs = tabs.querySelectorAll('.src-tab');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-kind') === k);
      var meta = srcKind(k), rows = srcList(k), first = null;
      lh.innerHTML = '';
      lh.appendChild(el('b', '', meta.head));
      lh.appendChild(el('span', '', '\u0627\u0644\u062f\u0631\u0648\u0633 \u0627\u0644\u0645\u062a\u0627\u062d\u0629'));
      listBox.innerHTML = '';
      rows.forEach(function (r) {
        var row = el('div', 'src-row' + (r.ok ? '' : ' soon'));
        var pb = el('button', 'src-play');
        pb.type = 'button';
        pb.innerHTML = r.ok
          ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 8.4v7.2M8.4 12h7.2"/></svg>';
        pb.setAttribute('aria-label', r.ok ? '\u062a\u0634\u063a\u064a\u0644' : '\u0642\u064a\u062f \u0627\u0644\u0625\u0646\u0634\u0627\u0621');
        var mid = el('div', 'src-mid');
        var nm = el('span', 'src-name');
        /* the name alone: a bare unit number in front of it reads as a lesson
           number that means nothing to the student */
        nm.appendChild(document.createTextNode(r.text));
        mid.appendChild(nm);
        mid.appendChild(el('span', 'src-desc', r.ok ? srcDesc(k, r.item) : srcDesc(k, null) + ' \u00b7 \u062c\u0627\u0631\u064a \u0627\u0644\u0625\u0639\u062f\u0627\u062f'));
        var bd = el('span', 'src-badge ' + (r.ok ? 'ok' : 'soon'), r.ok ? '\u0645\u062a\u0627\u062d' : '\u0642\u064a\u062f \u0627\u0644\u0625\u0646\u0634\u0627\u0621');
        row.appendChild(pb); row.appendChild(mid); row.appendChild(bd);
        if (r.ok) {
          row.setAttribute('data-id', r.item.id);
          if (!first) first = r.item;
          pb.addEventListener('click', function () { show(k, r.item); });
          row.addEventListener('click', function (e) { if (e.target !== pb) show(k, r.item); });
        } else {
          pb.disabled = true;
        }
        listBox.appendChild(row);
      });
      show(k, prefer || first);
    }
    paintKind(kind, item);
  }

  function openSlides(sl, host) {
    var list = MEDIA.slides, index = list.indexOf(sl);
    var old = host ? null : document.getElementById('slideSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = host || el('div', 'video-sheet slide-sheet');
    if (!host) {
      wrap.id = 'slideSheet';
      wrap.setAttribute('dir', 'rtl');
      var hd = el('div', 'plan-hd');
      var slhead = splitNum(sl.title || sl.section || '\u0633\u0644\u0627\u064a\u062f\u0632');
      hd.appendChild(el('b', '', slhead.text));
      if (slhead.num) hd.appendChild(numChip(slhead.num));
      var x = el('button', 'plan-x', '\u2715');
      x.type = 'button';
      x.addEventListener('click', function () { wrap.remove(); });
      hd.appendChild(x);
      wrap.appendChild(hd);
    }

    playerCss();
    var url = BOOKS_API + '/slides/' + sl.id;
    var isPdf = !sl.ext || /pdf/i.test(sl.ext);
    var box = el('div', 'slide-box');
    var pages = null, canvas = null, docP = null, pageNo = 1, pageCount = 0, busy = false;
    var pgPrev = null, pgNext = null, pgN = null;

    function showPage() {
      if (!docP || !pages || !canvas) return;
      docP.then(function (doc) {
        if (!doc || busy) return;
        busy = true;
        doc.getPage(pageNo).then(function (page) {
          var base = page.getViewport({ scale: 1 });
          var avail = Math.max(160, (pages.clientWidth || 340) - 8);
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          var vp = page.getViewport({ scale: (avail / base.width) * dpr });
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          canvas.style.width = Math.round(vp.width / dpr) + 'px';
          canvas.style.height = Math.round(vp.height / dpr) + 'px';
          return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        }).then(function () {
          busy = false;
          if (pgN) pgN.textContent = pageNo + ' / ' + pageCount;
          if (pgPrev) pgPrev.disabled = pageNo <= 1;
          if (pgNext) pgNext.disabled = pageNo >= pageCount;
          if (pages) pages.scrollTop = 0;
        }).catch(function () { busy = false; });
      });
    }
    function goPage(n) {
      if (n < 1 || (pageCount && n > pageCount) || n === pageNo) return;
      pageNo = n; showPage();
    }
    /* a browser with no PDF viewer inside a frame leaves a white box; this one
       draws the deck itself, one page at a time, and keeps the frame as a
       fallback for the day PDF.js cannot load */
    function giveUp() {
      if (!pages || !pages.parentNode) return;
      var fr = document.createElement('iframe');
      fr.src = url;
      fr.className = 'slide-frame';
      fr.title = sl.title || '\u0633\u0644\u0627\u064a\u062f\u0632';
      pages.parentNode.replaceChild(fr, pages);
      pages = null;
      if (list && list.length > 1) {
        var sl1 = el('div', 'slide-swipe l'), sr1 = el('div', 'slide-swipe r');
        box.appendChild(sl1); box.appendChild(sr1);
      }
    }
    function openDeck() {
      /* a slow 3G line must not leave «بنجهّز السلايدات…» on the screen for ever */
      var timer = setTimeout(function () { if (!pageCount) giveUp(); }, 12000);
      var vendorBase = new URL('../vendor/', location.href).href;
      docP = pdfjs().then(function (lib) {
        return lib.getDocument({
          url: url,
          cMapUrl: vendorBase + 'cmaps/',
          cMapPacked: true,
          standardFontDataUrl: vendorBase + 'standard_fonts/'
        }).promise;
      }).then(function (doc) {
        clearTimeout(timer);
        pageCount = doc.numPages || 1;
        var load = pages && pages.querySelector('.slide-loading');
        if (load && load.parentNode) load.parentNode.removeChild(load);
        if (canvas) canvas.hidden = false;
        showPage();
        return doc;
      }).catch(function () {
        clearTimeout(timer);
        giveUp();
        return null;
      });
    }

    if (isPdf) {
      box.classList.add('deck');
      pages = el('div', 'slide-pages');
      pages.appendChild(el('div', 'slide-loading', '\u0628\u0646\u062c\u0647\u0651\u0632 \u0627\u0644\u0633\u0644\u0627\u064a\u062f\u0627\u062a\u2026'));
      canvas = document.createElement('canvas');
      canvas.hidden = true;
      pages.appendChild(canvas);
      box.appendChild(pages);

      var nav = el('div', 'slide-pgnav');
      pgPrev = el('button', '', '\u2039');
      pgPrev.type = 'button';
      pgPrev.setAttribute('aria-label', '\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0644\u064a \u0642\u0628\u0644\u0647\u0627');
      pgPrev.addEventListener('click', function () { goPage(pageNo - 1); });
      pgN = el('span', 'pg-n', '\u2026');
      pgNext = el('button', '', '\u203a');
      pgNext.type = 'button';
      pgNext.setAttribute('aria-label', '\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0644\u064a \u0628\u0639\u062f\u0647\u0627');
      pgNext.addEventListener('click', function () { goPage(pageNo + 1); });
      nav.appendChild(pgPrev); nav.appendChild(pgN); nav.appendChild(pgNext);
      box.appendChild(nav);
      swipeNav(pages, function () { goPage(pageNo + 1); }, function () { goPage(pageNo - 1); });
      /* the page was drawn for the width it had at that moment: a phone turned
         sideways, or a narrower screen, used to keep the old, too-wide page */
      var resizeT = null;
      window.addEventListener('resize', function () {
        if (!pages) return;
        clearTimeout(resizeT);
        resizeT = setTimeout(function () { if (pageCount) { busy = false; showPage(); } }, 180);
      });
      window.addEventListener('orientationchange', function () {
        if (!pages) return;
        setTimeout(function () { if (pageCount) { busy = false; showPage(); } }, 320);
      });
      openDeck();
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
    if (!host) stepBar(bar, list, index, openSlides, null);
    wrap.appendChild(bar);
    if (!host) {
      document.body.appendChild(wrap);
      sheetStep(wrap, list, index, openSlides, null, '.slide-pages, .slide-frame, .slide-pgnav');
    }
    deEmoji(wrap);
    if (!host) watchGate(wrap);
    return { stop: function () { pages = null; }, el: wrap };
  }

  /* the sign-in bar sits above everything at the bottom of the screen: a
     full-screen sheet gives it that height back so nothing hides under it */
  function clearGate(sheet) {
    var bar = document.querySelector('[data-study-gate]');
    sheet.style.paddingBottom = bar ? (bar.offsetHeight + 8) + 'px' : '';
  }
  function watchGate(sheet) {
    clearGate(sheet);
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function () { clearGate(sheet); });
    mo.observe(document.body, { childList: true });
    setTimeout(function () { mo.disconnect(); }, 20000);
  }

  /* ── subtitles: a .vtt beside the audio file, shown only when it is really there ── */
  function parseVtt(text) {
    var out = [], blocks = String(text || '').replace(/\r/g, '').split('\n\n');
    for (var i = 0; i < blocks.length; i++) {
      var lines = blocks[i].split('\n').filter(function (l) { return l.trim(); });
      if (!lines.length) continue;
      var j = 0;
      if (lines[0].indexOf('-->') < 0 && lines[1] && lines[1].indexOf('-->') >= 0) j = 1;
      if (!lines[j] || lines[j].indexOf('-->') < 0) continue;
      var m = lines[j].split('-->');
      var cue = { start: vttTime(m[0]), end: vttTime(m[1]), text: lines.slice(j + 1).join(' ') };
      if (cue.start != null && cue.end != null && cue.text) out.push(cue);
    }
    return out;
  }
  function vttTime(s) {
    var m = String(s || '').trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/);
    if (!m) return null;
    return (parseInt(m[1] || '0', 10) * 3600) + (parseInt(m[2], 10) * 60) + parseInt(m[3], 10) + parseInt((m[4] + '00').slice(0, 3), 10) / 1000;
  }

  /* the audio overview: cover with the waveform on it, transport, speeds and
     the one sentence being spoken right now */
  function openAudio(a, host) {
    var list = MEDIA.audio, index = list.indexOf(a);
    playerCss();
    var old = host ? null : document.getElementById('audioSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = host || el('div', 'video-sheet audio-sheet');
    if (!host) {
      wrap.id = 'audioSheet';
      wrap.setAttribute('dir', 'rtl');
      var hd = el('div', 'plan-hd');
      var ahead = splitNum(a.title || a.section || '\u0645\u0644\u062e\u0635 \u0635\u0648\u062a\u064a');
      hd.appendChild(el('b', '', ahead.text));
      if (ahead.num) hd.appendChild(numChip(ahead.num));
      var x = el('button', 'plan-x', '\u2715');
      x.type = 'button';
      x.addEventListener('click', function () { stopAudio(); wrap.remove(); });
      hd.appendChild(x);
      wrap.appendChild(hd);
    }

    var au = document.createElement('audio');
    au.preload = 'auto';
    au.style.display = 'none';
    /* one download feeds the player and the waveform. It used to be two: a
       fetch for the peaks and the <audio> pulling the same 6 MB again. */
    var aSrc = BOOKS_API + '/audio/' + a.id;
    var loadP = null, loadCtl = null, blobUrl = null;

    var card = el('div', 'au-card');
    /* the owner's call: no cover artwork in the player — the golden waveform
       is the card's top, the way the mock has it */
    var wave = null;
    function showWave() {
      if (wave) return;
      wave = el('canvas', 'au-wave');
      wave.setAttribute('dir', 'ltr');
      if (prog && prog.parentNode === card) card.insertBefore(wave, prog);
      else card.appendChild(wave);
      drawWave(0);
    }

    var prog = document.createElement('input');
    prog.type = 'range'; prog.min = 0; prog.max = 1000; prog.value = 0;
    prog.className = 'au-prog';
    prog.setAttribute('dir', 'ltr');
    prog.setAttribute('aria-label', '\u0627\u0644\u062a\u0642\u062f\u0645');
    card.appendChild(prog);
    showWave();
    var times = el('div', 'au-times');
    times.setAttribute('dir', 'ltr');
    var cur = el('span', 'au-cur', '0:00');
    var tot = el('span', 'au-tot', a.duration ? fmtDur(a.duration) : '--:--');
    times.appendChild(cur); times.appendChild(tot);
    card.appendChild(times);

    var ctrl = el('div', 'au-ctrl');
    ctrl.setAttribute('dir', 'ltr');
    function jumpBtn(back) {
      var b = el('button', 'au-jump');
      b.type = 'button';
      b.setAttribute('aria-label', back ? '\u0631\u062c\u0648\u0639 10 \u062b\u0648\u0627\u0646' : '\u062a\u0642\u062f\u064a\u0645 10 \u062b\u0648\u0627\u0646');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
        (back ? '<path d="M4 12a8 8 0 1 1 2.7 6"/><path d="M4 6.5V12h5.5"/>' : '<path d="M20 12a8 8 0 1 0-2.7 6"/><path d="M20 6.5V12h-5.5"/>') +
        '</svg><span>10</span>';
      b.addEventListener('click', function () { au.currentTime = Math.max(0, Math.min((au.duration || 0), au.currentTime + (back ? -10 : 10))); });
      return b;
    }
    var play = el('button', 'au-play');
    play.type = 'button';
    play.setAttribute('aria-label', '\u062a\u0634\u063a\u064a\u0644');
    play.innerHTML = '<svg class="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>' +
                     '<svg class="i-pause" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5h3.2v13H8zM12.8 5.5H16v13h-3.2z"/></svg>';
    var mute = el('button', 'au-mute');
    mute.type = 'button';
    mute.setAttribute('aria-label', '\u0627\u0644\u0635\u0648\u062a');
    mute.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3L12 5.5v13L7 14.5H4z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>';
    mute.addEventListener('click', function () { au.muted = !au.muted; mute.classList.toggle('off', au.muted); });
    ctrl.appendChild(jumpBtn(true)); ctrl.appendChild(play); ctrl.appendChild(jumpBtn(false)); ctrl.appendChild(mute);
    card.appendChild(ctrl);

    card.appendChild(el('div', 'au-rule'));
    var bar = el('div', 'au-speeds');
    [[0.75, '\u00d70.75'], [1, '\u0639\u0627\u062f\u064a (\u00d71.0)'], [1.25, '\u00d71.25'], [1.5, '\u00d71.5'], [2, '\u00d72']].forEach(function (sp) {
      var b = el('button', 'speed au-chip' + (sp[0] === 1 ? ' on' : ''), sp[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        au.playbackRate = sp[0];
        var all = bar.querySelectorAll('.au-chip');
        for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
      });
      bar.appendChild(b);
    });
    var subBtn = el('button', 'speed sub-btn', '\u0627\u0644\u0646\u0635');
    subBtn.type = 'button';
    subBtn.hidden = true;
    bar.appendChild(subBtn);   /* last in an LTR row: the multipliers read 0.75 → 2 first */
    card.appendChild(bar);
    wrap.appendChild(card);
    wrap.appendChild(au);
    if (!host) {
      document.body.appendChild(wrap);
      watchGate(wrap);
    }

    /* the audio saves offline the same way a video does: one gold button, and
       «امسح النسخة» only once the file is really on the device */
    var abar = el('div', 'video-bar');
    var adl = el('button', 'plan-open', '\u2B07\uFE0F \u0646\u0632\u0651\u0644 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0635\u0648\u062a\u064a' + (a.size ? ' (' + fmtSize(a.size) + ')' : ''));
    adl.type = 'button';
    var adel = el('button', 'video-del', '\u{1F5D1} \u0627\u0645\u0633\u062d \u0627\u0644\u0646\u0633\u062e\u0629');
    adel.type = 'button';
    var anote = el('div', 'books-note', '');
    abar.appendChild(adl); abar.appendChild(adel);
    wrap.appendChild(abar);
    wrap.appendChild(anote);
    var aurl = BOOKS_API + '/audio/' + a.id;
    function aHas() {
      if (!window.caches) return Promise.resolve(false);
      return caches.open(VID_CACHE).then(function (c) { return c.match(aurl); }).then(function (h) { return !!h; }).catch(function () { return false; });
    }
    function aPaint() {
      aHas().then(function (yes) {
        adl.hidden = yes; adel.hidden = !yes;
        anote.textContent = yes ? '\u0645\u062a\u062e\u0632\u0646 \u0639\u0644\u0649 \u0627\u0644\u062c\u0647\u0627\u0632 \u2014 \u0647\u064a\u062a\u0634\u063a\u0644 \u0645\u0646\u0647 \u0645\u0646 \u063a\u064a\u0631 \u0646\u062a.' : '';
      });
    }
    adl.addEventListener('click', function () {
      if (!window.caches) { anote.textContent = '\u0627\u0644\u0645\u062a\u0635\u0641\u062d \u062f\u0647 \u0645\u0634 \u0628\u064a\u062f\u0639\u0645 \u0627\u0644\u062a\u062e\u0632\u064a\u0646 \u0623\u0648\u0641\u0644\u0627\u064a\u0646.'; return; }
      adl.disabled = true; anote.textContent = '\u0628\u0646\u0646\u0632\u0644\u2026';
      caches.open(VID_CACHE).then(function (c) {
        return fetch(aurl, { cache: 'no-store' }).then(function (r) {
          if (!r.ok) throw new Error('http' + r.status);
          return c.put(aurl, r.clone()).then(function () { return true; });
        });
      }).then(function () {
        anote.textContent = '\u062a\u0645. \u0627\u0644\u0645\u0644\u0641 \u0628\u0642\u0649 \u0645\u062a\u062e\u0632\u0646.'; adl.disabled = false; aPaint();
      }).catch(function () { anote.textContent = '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u0646\u0632\u0644\u0647 \u062f\u0644\u0648\u0642\u062a\u064a.'; adl.disabled = false; });
    });
    var adelArmed = 0, adelLabel = adel.textContent;
    adel.setAttribute('title', '\u0628\u064a\u0634\u064a\u0644 \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0645\u062a\u062e\u0632\u0646\u0629 \u0645\u0646 \u0627\u0644\u062c\u0647\u0627\u0632 \u0645\u0634 \u0627\u0644\u0635\u0648\u062a \u0646\u0641\u0633\u0647');
    adel.addEventListener('click', function () {
      if (!adelArmed) {
        adelArmed = 1;
        adel.textContent = '\u0645\u062a\u0623\u0643\u062f\u061f \u0627\u0645\u0633\u062d';
        anote.textContent = '\u0627\u0644\u0645\u0633\u062d \u0628\u064a\u0634\u064a\u0644 \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0644\u064a \u0639\u0644\u0649 \u062c\u0647\u0627\u0632\u0643 \u0628\u0633\u060c \u0648\u0627\u0644\u0635\u0648\u062a \u0641\u0636\u0644 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639. \u062f\u0648\u0633 \u062a\u0627\u0646\u064a \u0639\u0634\u0627\u0646 \u062a\u0623\u0643\u062f.';
        setTimeout(function () { if (adelArmed === 1) { adelArmed = 0; adel.textContent = adelLabel; aPaint(); } }, 6000);
        return;
      }
      adelArmed = 0;
      caches.open(VID_CACHE).then(function (c) { return c.delete(aurl); }).then(function () { adel.textContent = adelLabel; anote.textContent = '\u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u062a\u0645\u0633\u062d\u062a. \u0627\u0644\u0635\u0648\u062a \u0644\u0633\u0647 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639.'; aPaint(); });
    });
    aPaint();
    if (!host) sheetStep(wrap, list, index, openAudio, stopAudio, 'audio');
    loadAudio();
    deEmoji(wrap);
    return { stop: stopAudio, el: wrap };

    /* the waveform: real peaks from the bytes we already have, a shape from
       its length if the decode fails */
    var peaks = null, BARS = 88;
    function drawWave(progress) {
      if (!wave) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = wave.clientWidth || 300, h = wave.clientHeight || 74;
      wave.width = Math.round(w * dpr); wave.height = Math.round(h * dpr);
      var c = wave.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      var n = peaks ? peaks.length : BARS;
      var gap = 2, bw = Math.max(1.4, (w - gap * (n - 1)) / n);
      for (var i = 0; i < n; i++) {
        var v = peaks ? peaks[i] : (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)));
        var bh = Math.max(2, v * (h - 10));
        var xx = i * (bw + gap), yy = (h - bh) / 2;
        var played = progress != null && i / n <= progress;
        c.fillStyle = played ? '#F5DE9E' : 'rgba(216,185,106,.42)';
        c.beginPath();
        if (c.roundRect) c.roundRect(xx, yy, bw, bh, bw / 2); else c.rect(xx, yy, bw, bh);
        c.fill();
      }
    }
    window.addEventListener('resize', function () { drawWave(au.duration ? au.currentTime / au.duration : 0); });

    /* one fetch, with the percentage on the note line, and a stop when the
       student closes the sheet instead of downloading to the end */
    function peaksFrom(b) {
      b.arrayBuffer().then(function (buf) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) throw new Error('no audio ctx');
        var ac = new AC();
        return ac.decodeAudioData(buf).then(function (audio) {
          var ch = audio.getChannelData(0), step = Math.floor(ch.length / BARS) || 1, out = [];
          for (var i = 0; i < BARS; i++) {
            var s = i * step, peak = 0;
            for (var j = 0; j < step; j += 40) { var v = Math.abs(ch[s + j] || 0); if (v > peak) peak = v; }
            out.push(peak);
          }
          var max = Math.max.apply(null, out) || 1;
          peaks = out.map(function (v) { return Math.pow(v / max, 0.75); });
          ac.close && ac.close();
          drawWave(au.duration ? au.currentTime / au.duration : 0);
        });
      }).catch(function () {});
    }
    function paintLoad(pct) {
      anote.textContent = '\u0628\u0646\u062d\u0645\u0651\u0644 \u0627\u0644\u0635\u0648\u062a\u2026 ' + pct + '%';
    }
    function loadAudio() {
      if (loadP) return loadP;
      loadCtl = window.AbortController ? new AbortController() : null;
      loadP = fetch(aSrc, loadCtl ? { signal: loadCtl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) {
          if (!r.ok) throw new Error('http' + r.status);
          var total = +(r.headers.get('content-length') || a.size || 0), got = 0;
          if (!r.body || !r.body.getReader) return r.blob();
          var reader = r.body.getReader(), chunks = [];
          function pump() {
            return reader.read().then(function (x) {
              if (x.done) return;
              chunks.push(x.value); got += x.value.length;
              if (total) paintLoad(Math.min(99, Math.round(got / total * 100)));
              return pump();
            });
          }
          return pump().then(function () { return new Blob(chunks, { type: 'audio/mpeg' }); });
        })
        .then(function (b) {
          if (!b || !b.size) throw new Error('empty');
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          blobUrl = URL.createObjectURL(b);
          au.src = blobUrl;
          paintLoad(100);
          aPaint();
          peaksFrom(b);
          return b;
        })
        .catch(function (e) {
          loadP = null;
          if (e && e.name === 'AbortError') return null;
          anote.textContent = '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u062d\u0645\u0651\u0644 \u0627\u0644\u0635\u0648\u062a. \u0627\u0644\u0646\u062a \u0648\u0627\u0642\u0639\u061f \u062f\u0648\u0633 \u0627\u0644\u062a\u0634\u063a\u064a\u0644 \u062a\u0627\u0646\u064a.';
          return null;
        });
      return loadP;
    }
    function stopAudio() {
      try { au.pause(); } catch (e) {}
      if (loadCtl && loadCtl.abort) { try { loadCtl.abort(); } catch (e) {} }
      if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    }

    var dragging = false;
    function tick() {
      var d = au.duration || a.duration || 0, t = au.currentTime || 0;
      cur.textContent = fmtDur(t);
      if (d) tot.textContent = fmtDur(d);
      if (!dragging) prog.value = d ? Math.round(t / d * 1000) : 0;
      drawWave(d ? t / d : 0);
    }
    au.addEventListener('timeupdate', tick);
    au.addEventListener('loadedmetadata', function () { tick(); if (!a.duration && au.duration) tot.textContent = fmtDur(au.duration); });
    au.addEventListener('play', function () { wrap.classList.add('playing'); play.setAttribute('aria-label', '\u0625\u064a\u0642\u0627\u0641'); });
    au.addEventListener('pause', function () { wrap.classList.remove('playing'); play.setAttribute('aria-label', '\u062a\u0634\u063a\u064a\u0644'); });
    play.addEventListener('click', function () {
      if (!au.paused) { au.pause(); return; }
      if (!au.src) {
        /* the bytes are still on their way: start as soon as they land */
        loadAudio().then(function (b) { if (b) au.play().catch(function () {}); });
        return;
      }
      au.play().catch(function () { anote.textContent = '\u062f\u0648\u0633 \u0639\u0644\u0649 \u0627\u0644\u0632\u0631\u0627\u0631 \u062a\u0627\u0646\u064a \u0639\u0634\u0627\u0646 \u064a\u0634\u062a\u063a\u0644.'; });
    });
    prog.addEventListener('pointerdown', function () { dragging = true; });
    prog.addEventListener('pointerup', function () { dragging = false; });
    prog.addEventListener('input', function () {
      var d = au.duration || 0;
      if (d) { au.currentTime = (prog.value / 1000) * d; cur.textContent = fmtDur(au.currentTime); drawWave(prog.value / 1000); }
    });

    attachCues(a, wrap, au, subBtn);
  }

  /* the sentence being spoken, one at a time, from the clip's own .vtt */
  function attachCues(a, wrap, au, subBtn) {
    var tries = [];
    if (a.vtt) tries.push(a.vtt);
    tries.push(BOOKS_API + '/audio/' + a.id + '.vtt');
    tries.push('../audio/files/' + a.id + '.vtt');
    (function attempt(i) {
      if (i >= tries.length) return;
      fetch(tries[i], { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('none');
        return r.text();
      }).then(function (txt) {
        if (!/WEBVTT/.test(txt)) throw new Error('not vtt');
        var cues = parseVtt(txt);
        if (!cues.length) throw new Error('empty');
        build(txt, cues);
      }).catch(function () { attempt(i + 1); });
    })(0);

    function build(txt, cues) {
      var track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = '\u0627\u0644\u0646\u0635';
      track.srclang = /[\u0600-\u06FF]/.test(cues[0].text) ? 'ar' : 'en';
      track.src = URL.createObjectURL(new Blob([txt], { type: 'text/vtt' }));
      au.appendChild(track);

      var card = el('div', 'au-now');
      var top = el('div', 'au-now-top');
    top.setAttribute('dir', 'ltr');
      var when = el('span', 'au-now-t', '\u2022 0:00');
      var wv = el('span', 'au-now-w');
      wv.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 11v2M6.5 8.5v7M10 6v12M13.5 9.5v5M17 7.5v9M20.5 10.5v3"/></svg>';
      var lbl = el('span', 'au-now-l', '\u0627\u0644\u062c\u0645\u0644\u0629 \u0627\u0644\u062d\u0627\u0644\u064a\u0629');
      top.appendChild(when); top.appendChild(wv); top.appendChild(lbl);
      var body = el('div', 'au-now-x');
      var done = el('span', 'au-done', '');
      var rest = el('span', 'au-rest', '');
      body.appendChild(done); body.appendChild(rest);
      card.appendChild(top); card.appendChild(body);
      wrap.appendChild(card);

      /* what is coming next, blurred, until the student signs in */
      var peek = el('div', 'au-peek');
      var lines = el('div', 'au-peek-lines');
      /* tapping the blurred lines is the same sign-in as the login button */
      var lock = el('span', 'au-peek-lock');
      lock.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>' +
        '<span>\u0627\u0644\u062c\u0645\u0644 \u0627\u0644\u062c\u0627\u064a\u0629 \u2014 \u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0639\u0634\u0627\u0646 \u062a\u0634\u0648\u0641\u0647\u0627</span>';
      peek.appendChild(lines);
      peek.appendChild(lock);
      peek.addEventListener('click', function () {
        try { if (window.StudyAccount && window.StudyAccount.signIn) window.StudyAccount.signIn(); } catch (e) {}
      });
      wrap.appendChild(peek);
      var signedIn = false;
      try { signedIn = !!(window.StudyAccount && window.StudyAccount.signedIn && window.StudyAccount.signedIn()); } catch (e) {}
      peek.hidden = signedIn;
      var lastPeek = -1;
      function paintPeek(idx) {
        if (peek.hidden || idx === lastPeek) return;
        lastPeek = idx;
        var parts = [];
        for (var k = idx + 1; k < cues.length && parts.length < 3; k++) parts.push(cues[k].text);
        lines.textContent = parts.join(' ');
      }

      subBtn.hidden = false;
      subBtn.classList.add('on');
      subBtn.addEventListener('click', function () {
        var hide = !card.hidden;
        card.hidden = hide;
        subBtn.classList.toggle('on', !hide);
        var tt = au.textTracks && au.textTracks[0];
        if (tt) tt.mode = hide ? 'hidden' : 'showing';
      });

      var active = -1;
      au.addEventListener('timeupdate', function () {
        var t = au.currentTime, idx = -1;
        for (var i = 0; i < cues.length; i++) if (t >= cues[i].start && t <= cues[i].end) { idx = i; break; }
        if (idx < 0) return;
        var c = cues[idx];
        if (idx !== active) { active = idx; when.textContent = '\u2022 ' + fmtDur(c.start); paintPeek(idx); }
        var frac = Math.max(0, Math.min(1, (t - c.start) / Math.max(0.4, c.end - c.start)));
        var cut = Math.round(c.text.length * frac);
        done.textContent = c.text.slice(0, cut);
        rest.textContent = c.text.slice(cut);
      });
    }
  }

  /* اسم مقروء للملف اللي بيتنزل: من عنوان العنصر، مش من الهاش */
  function fileLabel(v, ext) {
    var raw = String((v && (v.title || v.section)) || '');
    raw = raw.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, ' ');
    raw = raw.split('|')[0];
    var sp = splitNum(raw);
    var base = (sp.text || raw).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (sp.num) base = base + ' - ' + sp.num;
    if (!base) base = 'المادة';
    if (base.length > 48) base = base.slice(0, 48).trim();
    return base + '.' + (ext || 'mp4');
  }

  function openPlayer(v, host) {
    var list = MEDIA.videos, index = list.indexOf(v);
    var old = host ? null : document.getElementById('videoSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = host || el('div', 'video-sheet');
    if (!host) {
      wrap.id = 'videoSheet';
      wrap.setAttribute('dir', 'rtl');
      var hd = el('div', 'plan-hd');
      var vhead = splitNum(v.title || '\u0641\u064a\u062f\u064a\u0648');
      hd.appendChild(el('b', '', vhead.text));
      if (vhead.num) hd.appendChild(numChip(vhead.num));
      var x = el('button', 'plan-x', '\u2715');
      x.type = 'button';
      x.addEventListener('click', function () { var vi = wrap.querySelector('video'); if (vi) vi.pause(); wrap.remove(); });
      hd.appendChild(x);
      wrap.appendChild(hd);
    }

    playerCss();
    var box = el('div', 'video-box');
    var video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    var src = videoUrl(v.id);
    video.src = src;
    /* a downloaded clip plays from the copy on the device, not from the network */
    cachedBlob(v.id).then(function (b) {
      if (!b || !b.size) return;
      if (video.currentTime > 0.5) return;
      var old = video.src;
      video.src = URL.createObjectURL(b);
      if (old && old.indexOf('blob:') !== 0) URL.revokeObjectURL(old);
      start();
    });

    /* the ▶ in the browser's own bar is 10px on a phone and the picture sits
       black at 0:00, so a 64px button stays on the picture until it plays */
    var big = el('button', 'video-big');
    big.type = 'button';
    big.setAttribute('aria-label', '\u062a\u0634\u063a\u064a\u0644 \u0627\u0644\u0641\u064a\u062f\u064a\u0648');
    big.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
    var msg = el('div', 'video-msg');
    msg.hidden = true;
    function paintBig() {
      var playing = !video.paused && !video.ended && video.readyState >= 2;
      big.hidden = playing || !msg.hidden;
    }
    function start() {
      var p = video.play();
      if (p && p.catch) p.catch(function () { paintBig(); });
    }
    big.addEventListener('click', function () { start(); });
    ['play', 'playing', 'pause', 'ended', 'canplay'].forEach(function (ev) { video.addEventListener(ev, paintBig); });

    /* a load that fails used to leave a black box for ever: say what happened
       and offer one retry */
    var tries = 0;
    function fail(text) {
      msg.innerHTML = '';
      msg.appendChild(document.createTextNode(text));
      if (tries < 2) {
        var again = el('button', '', '\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a');
        again.type = 'button';
        again.addEventListener('click', function () {
          tries++;
          msg.hidden = true;
          video.src = src + (src.indexOf('?') < 0 ? '?' : '&') + 'r=' + tries;
          video.load();
          start();
        });
        msg.appendChild(el('br'));
        msg.appendChild(again);
      }
      msg.hidden = false;
      paintBig();
    }
    video.addEventListener('error', function () {
      fail(!navigator.onLine
        ? '\u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u062f\u0647 \u0645\u0634 \u0645\u062a\u062e\u0632\u0646 \u0639\u0644\u0649 \u062c\u0647\u0627\u0632\u0643\u060c \u0648\u0645\u0641\u064a\u0634 \u0646\u062a \u062f\u0644\u0648\u0642\u062a\u064a. \u0627\u0646\u0632\u0651\u0644\u0647 \u0623\u0648\u0641\u0644\u0627\u064a\u0646 \u0623\u0648\u0644 \u0645\u0627 \u062a\u0631\u062c\u0639 \u0627\u0644\u0634\u0628\u0643\u0629.'
        : '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u062c\u064a\u0628 \u0627\u0644\u0641\u064a\u062f\u064a\u0648. \u0627\u0644\u0646\u062a \u0648\u0627\u0642\u0639 \u062f\u0644\u0648\u0642\u062a\u064a\u061f');
    });
    video.addEventListener('loadedmetadata', function () {
      keepLength(v.id, video.duration);
      paintBig();
    });
    box.appendChild(video);
    box.appendChild(big);
    box.appendChild(msg);
    if (host) box.appendChild(el('div', 'src-cap', splitNum(v.title || v.section || '').text));
    wrap.appendChild(box);

    var bar = el('div', 'video-bar');
    var dl = el('button', 'plan-open', '\u2B07\uFE0F \u0646\u0632\u0651\u0644 \u0644\u0644\u0645\u0634\u0627\u0647\u062f\u0629 \u0623\u0648\u0641\u0644\u0627\u064a\u0646 (' + fmtSize(v.size) + ')');
    dl.type = 'button';
    var del = el('button', 'video-del', '\u{1F5D1} \u0627\u0645\u0633\u062d \u0627\u0644\u0646\u0633\u062e\u0629');
    del.type = 'button';
    var note = el('div', 'books-note', '');
    bar.appendChild(dl); bar.appendChild(del);
    if (!host) stepBar(bar, list, index, openPlayer, function () { if (video) video.pause(); });
    wrap.appendChild(bar);
    wrap.appendChild(note);
    if (!host) {
      document.body.appendChild(wrap);
      sheetStep(wrap, list, index, openPlayer, function () { if (video) video.pause(); }, 'video');
      watchGate(wrap);
    }
    deEmoji(wrap);
    paintBig();
    /* the tap that opened this sheet is a real gesture, so the clip starts */
    start();

    /* the file the browser itself saves out of a video URL is named after the
       hash in the link and lands as .bin; this saves the cached copy under the
       clip's own name instead */
    function clipName() {
      var t = splitNum(v.title || v.section || 'video').text || 'video';
      t = t.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'video';
      return t + '.mp4';
    }
    function saveLink() {
      var a = document.createElement('a');
      a.href = '#';
      a.textContent = '\u0627\u062d\u0641\u0638 \u0627\u0644\u0645\u0644\u0641 \u0639\u0644\u0649 \u062c\u0647\u0627\u0632\u0643';
      a.addEventListener('click', function (e) {
        e.preventDefault();
        cachedBlob(v.id).then(function (b) {
          if (!b || !b.size) { note.textContent = '\u0645\u0641\u064a\u0634 \u0646\u0633\u062e\u0629 \u0645\u062a\u062e\u0632\u0646\u0629 \u062f\u0644\u0648\u0642\u062a\u064a.'; return; }
          var u = URL.createObjectURL(b);
          var link = document.createElement('a');
          link.href = u;
          link.download = clipName();
          document.body.appendChild(link);
          link.click();
          setTimeout(function () { URL.revokeObjectURL(u); if (link.parentNode) link.parentNode.removeChild(link); }, 5000);
        });
      });
      return a;
    }
    function refresh() {
      stored(v.id).then(function (yes) {
        dl.hidden = yes;
        del.hidden = !yes;
        delArmed = 0;
        note.innerHTML = '';
        if (yes) {
          note.appendChild(document.createTextNode('\u0645\u062a\u062e\u0632\u0646 \u0639\u0644\u0649 \u0627\u0644\u062c\u0647\u0627\u0632 \u2014 \u0647\u064a\u062a\u0641\u0631\u062c \u0645\u0646\u0647 \u0645\u0646 \u063a\u064a\u0631 \u0646\u062a. '));
          note.appendChild(saveLink());
        } else {
          note.textContent = '\u0645\u0634 \u0645\u062a\u062e\u0632\u0646 \u0644\u0633\u0647.';
        }
      });
    }
    dl.addEventListener('click', function () {
      if (!window.caches) { note.textContent = '\u0627\u0644\u0645\u062a\u0635\u0641\u062d \u062f\u0647 \u0645\u0634 \u0628\u064a\u062f\u0639\u0645 \u0627\u0644\u062a\u062e\u0632\u064a\u0646 \u0623\u0648\u0641\u0644\u0627\u064a\u0646.'; return; }
      dl.disabled = true;
      /* a 20-second download with no number looks frozen: count the bytes as
         they arrive and put the percentage on the button itself */
      var total = v.size || 0, got = 0;
      function paint(pct) {
        var t = '\u0628\u0646\u0646\u0632\u0644\u2026 ' + pct + '%';
        note.textContent = t;
        dl.textContent = t;
      }
      paint(0);
      caches.open(VID_CACHE).then(function (c) {
        return fetch(videoUrl(v.id), { cache: 'no-store' }).then(function (r) {
          if (!r.ok) throw new Error('http' + r.status);
          var ctype = r.headers.get('content-type') || 'video/mp4';
          var declared = parseInt(r.headers.get('content-length') || '0', 10) || 0;
          var fname = fileLabel(v, /pdf/i.test(ctype) ? 'pdf' : /audio/i.test(ctype) ? 'm4a' : 'mp4');
          /* الهيدرز لازم ASCII: الاسم العربي بيتكتب بصيغة RFC 5987 */
          var asciiName = fname.replace(/[^\x20-\x7E]/g, '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
          if (!/[A-Za-z0-9]/.test(asciiName)) asciiName = 'media-' + Date.now() + (/pdf/i.test(ctype) ? '.pdf' : /audio/i.test(ctype) ? '.m4a' : '.mp4');
          var disp = 'attachment; filename="' + asciiName + '"; filename*=UTF-8\'\'' + encodeURIComponent(fname);
          if (!r.body || !r.body.getReader) {
            return r.blob().then(function (b) {
              return c.put(videoUrl(v.id), new Response(b, { headers: {
                'Content-Type': ctype,
                'Content-Length': String(b.size),
                'Accept-Ranges': 'bytes',
                'Content-Disposition': disp
              } })).then(function () { return { size: b.size, blob: b, type: ctype, expected: declared || v.size || 0 }; });
            });
          }
          var reader = r.body.getReader(), chunks = [];
          function pump() {
            return reader.read().then(function (x) {
              if (x.done) return;
              chunks.push(x.value); got += x.value.length;
              if (total) paint(Math.min(99, Math.round(got / total * 100)));
              else paint(Math.min(99, Math.round(got / 1048576)));
              return pump();
            });
          }
          return pump().then(function () {
            var blob = new Blob(chunks, { type: ctype });
            return c.put(videoUrl(v.id), new Response(blob, { headers: {
              'Content-Type': ctype,
              'Content-Length': String(blob.size),
              'Accept-Ranges': 'bytes',
              'Content-Disposition': disp
            } })).then(function () { return { size: blob.size, blob: blob, type: ctype, expected: declared || v.size || 0 }; });
          });
        });
      }).then(function (res) {
        /* الناقص بس هو اللي غلط: مقارنة بالطول اللي الرد نفسه قاله، مش برقم
           الـAPI اللي ممكن يكون لحجم النسخة الأصلية قبل الضغط */
        if (res.expected && res.size < res.expected - 1024) throw new Error('short');
        /* الملف بيتحفظ باسم مقروء، مش بهاش */
        if (res.blob && window.URL && URL.createObjectURL) {
          try {
            var a = document.createElement('a');
            a.href = URL.createObjectURL(res.blob);
            a.download = fileLabel(v, /pdf/i.test(res.type || '') ? 'pdf' : /audio/i.test(res.type || '') ? 'm4a' : 'mp4');
            document.body.appendChild(a);
            a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
          } catch (e) {}
        }
        note.textContent = '\u062a\u0645. \u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u0628\u0642\u0649 \u0645\u062a\u062e\u0632\u0646.';
        dl.textContent = '\u2B07\uFE0F \u0646\u0632\u0651\u0644 \u0644\u0644\u0645\u0634\u0627\u0647\u062f\u0629 \u0623\u0648\u0641\u0644\u0627\u064a\u0646 (' + fmtSize(v.size) + ')';
        dl.disabled = false;
        refresh();
      }).catch(function (err) {
        note.textContent = '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u0646\u0632\u0644\u0647 \u062f\u0644\u0648\u0642\u062a\u064a.';
        dl.textContent = '\u2B07\uFE0F \u0646\u0632\u0651\u0644 \u0644\u0644\u0645\u0634\u0627\u0647\u062f\u0629 \u0623\u0648\u0641\u0644\u0627\u064a\u0646 (' + fmtSize(v.size) + ')';
        dl.disabled = false;
      });
    });
    var delArmed = 0, delLabel = del.textContent;
    del.setAttribute('title', '\u0628\u064a\u0634\u064a\u0644 \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0645\u062a\u062e\u0632\u0646\u0629 \u0645\u0646 \u0627\u0644\u062c\u0647\u0627\u0632 \u0645\u0634 \u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u0646\u0641\u0633\u0647');
    del.addEventListener('click', function () {
      /* one tap explains what «امسح النسخة» means, the second one does it */
      if (!delArmed) {
        delArmed = 1;
        del.textContent = '\u0645\u062a\u0623\u0643\u062f\u061f \u0627\u0645\u0633\u062d';
        note.textContent = '\u0627\u0644\u0645\u0633\u062d \u0628\u064a\u0634\u064a\u0644 \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0644\u064a \u0639\u0644\u0649 \u062c\u0647\u0627\u0632\u0643 \u0628\u0633\u060c \u0648\u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u0641\u0636\u0644 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639. \u062f\u0648\u0633 \u062a\u0627\u0646\u064a \u0639\u0634\u0627\u0646 \u062a\u0623\u0643\u062f.';
        setTimeout(function () { if (delArmed === 1) { delArmed = 0; del.textContent = delLabel; refresh(); } }, 6000);
        return;
      }
      delArmed = 0;
      caches.open(VID_CACHE).then(function (c) { return c.delete(videoUrl(v.id)); }).then(function () { del.textContent = delLabel; note.textContent = '\u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u062a\u0645\u0633\u062d\u062a. \u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u0644\u0633\u0647 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639.'; refresh(); });
    });
    refresh();
    return { stop: function () { try { video.pause(); } catch (e) {} }, el: wrap };
  }

  /* Emoji come out as empty boxes on the owner's phone, so every label carries
     an inline SVG icon instead: one stroke colour, inheriting the text colour. */
  /* The icon set the owner drew: one thin line, rounded, 24×24, currentColor.
     Each one means something different; nothing generic, nothing repeated. */
  var ICONS = {
    wave: ['M3 10.6v2.8M5.4 8.6v6.8M7.8 6.4v11.2M10.2 9.4v5.2M12.6 4.4v15.2M15 9.4v5.2M17.4 6.4v11.2M19.8 8.6v6.8'],
    tract: ['M15.6 3.4c-4.7 0-8.2 3.5-8.2 7.7 0 2 .8 3.3.8 4.7 0 1.3-1.3 2.5-1.3 4.3v1h4.6v-2.6',
            'M13.2 9.4c-1.7 0-2.8 1.1-2.8 2.4 0 1.1.7 1.8 1.7 2.1M9.6 13.9c-1.2.4-1.9 1.2-1.9 2.4',
            'M14.6 6.2c1.5.6 2.5 2 2.5 3.7'],
    vowelgrid: ['M4.6 4.6h13.2l-2.6 15H7.2z', 'M9.4 4.6 8.6 19.6M14.2 4.6 12.8 19.6',
            'M6 9.6h11M5.5 14.6h11.2',
            'M9.6 9a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8', 'M14 9a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8',
            'M8 14a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8', 'M12.4 14a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8'],
    arrows: ['M4 6.6c3.4-2.6 6.6-2.6 10 0M14 6.6h4M18 6.6l-2-2M18 6.6l-2 2',
            'M4 12c3.4-2.6 6.6-2.6 10 0M14 12h4M18 12l-2-2M18 12l-2 2',
            'M4 17.4c3.4-2.6 6.6-2.6 10 0M14 17.4h4M18 17.4l-2-2M18 17.4l-2 2'],
    gridwave: ['M3.6 5.6h16.8v12.8H3.6z', 'M3.6 9.9h16.8M3.6 14.2h16.8M9.6 5.6v12.8M14.4 5.6v12.8',
            'M3.6 12.6c1.3 0 1.3-2 2.6-2s1.3 2 2.6 2 1.3-2 2.6-2 1.3 2 2.6 2 1.3-2 2.6-2 1.3 2 2.6 2'],
    branch: ['M3.4 12h4.2M7.6 12c1.6 0 1.6-4.2 3.2-4.2h3.4M7.6 12c1.6 0 1.6 4.2 3.2 4.2h3.4',
            'M14.2 7.8h3.4M17.6 7.8l-1.6-1.6M17.6 7.8l-1.6 1.6',
            'M14.2 16.2h3.4M17.6 16.2l-1.6-1.6M17.6 16.2l-1.6 1.6',
            'M19.4 6.4c.7 0 .7 2.8 1.4 2.8M19.4 14.8c.7 0 .7 2.8 1.4 2.8'],
    brackets: ['M4.6 6.4v11.2M19.4 6.4v11.2',
            'M7.4 12c1.1 0 1.1-3.2 2.2-3.2s1.1 6.4 2.2 6.4 1.1-6.4 2.2-6.4 1.1 3.2 2.2 3.2'],
    cap: ['M3 9.6 12 5l9 4.6-9 4.6z', 'M6.6 11.7v4.1c0 1.6 2.4 2.7 5.4 2.7s5.4-1.1 5.4-2.7v-4.1',
            'M18.6 10.4v5.2', 'M18.6 15.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2'],
    keyboard: ['M3.6 6.6h16.8v10.8H3.6z', 'M6.6 9.9h1.4M10.3 9.9h1.4M14 9.9h1.4M17.7 9.9h1',
            'M6.6 13.2h1.4M10.3 13.2h1.4M14 13.2h1.4M17.7 13.2h1', 'M8.2 15.9h7.6'],
    key: ['M13.6 8.2a3.4 3.4 0 1 0-4.8 4.8 3.4 3.4 0 0 0 4.8-4.8', 'M10.2 11.6 3.4 18.4',
            'M3.4 18.4l-1.2-1.2M5.2 16.6l-1.2-1.2', 'M18.6 3.6v3.2M17 5.2h3.2'],
    flask: ['M9.4 3.6h5.2M10.3 3.6v5.4L5.9 17.4a1.7 1.7 0 0 0 1.5 2.5h9.2a1.7 1.7 0 0 0 1.5-2.5L13.7 9V3.6',
            'M8.1 14.6h7.8', 'M10.4 16.8a.7.7 0 1 0 0 1.4.7.7 0 0 0 0-1.4',
            'M13.6 16.1a.6.6 0 1 0 0 1.2.6.6 0 0 0 0-1.2'],
    openbook: ['M4 5.1c2.6-1 5.2-1 7 0v13.3c-1.8-1-4.4-1-7 0z',
            'M20 5.1c-2.6-1-5.2-1-7 0v13.3c1.8-1 4.4-1 7 0z', 'M14.4 5.6v6l1.8-1.4 1.8 1.4V5.9'],
    bubble: ['M4 6.2h11.4v8.2H9.2l-3.6 3v-3H4z',
            'M8.4 9.2a1.8 1.8 0 1 1 2.6 1.6c-.5.3-.8.7-.8 1.2v.3M10.2 13.5v.2'],
    bookq: ['M5 4.6h9.6v14H5z', 'M5 4.6h2.4v14H5',
            'M8.8 8.5a1.7 1.7 0 1 1 2.5 1.5c-.5.3-.8.6-.8 1.1v.3M10.4 12.7v.2',
            'M15.6 13.4a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6',
            'M14.5 15.7a1.2 1.2 0 1 1 1.8 1.1c-.3.2-.5.4-.5.8v.2M15.8 18.2v.1'],
    aa: ['M3.2 9.4 6 3.4l2.8 6M4.2 7.2h3.6',
            'M13.2 9.4V5.2h2.5a2.1 2.1 0 0 1 0 4.2h-2.5M13.2 7.3h2.4',
            'M3.2 14.8h17.6M3.2 18.8h17.6', 'M8.4 13.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4',
            'M15.2 17.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4'],
    moon: ['M15.8 4.2A7.6 7.6 0 1 0 19.6 15 6.4 6.4 0 0 1 15.8 4.2z', 'M18.6 3.4v3.2M17 5h3.2'],
    globe: ['M12 8.2a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4', 'M5.8 14.4h12.4',
            'M12 8.2c1.8 1.7 2.7 3.9 2.7 6.2s-.9 4.5-2.7 6.2c-1.8-1.7-2.7-3.9-2.7-6.2s.9-4.5 2.7-6.2',
            'M15.4 3.6h5v3.6h-3l-2 1.8v-1.8h-.6z'],
    closedbook: ['M6.6 3.6h10.4v16.8H6.6z', 'M6.6 3.6h2.2v16.8H6.6', 'M10.6 7.2h4.4v3.4h-4.4z',
            'M6.6 18.4c1.6.6 8.8.6 10.4 0']
  };

  /* which row wears which icon: the owner's own mapping first, then the same
     set for everything else, so no two rows repeat a meaning by accident */
  var ICON_RULES = [
    [/الفونولوجيا|علم الأصوات|phonology/i, 'wave'],
    [/أعضاء النطق|articulat/i, 'tract'],
    [/الأصوات المتحركة|vowels?/i, 'vowelgrid'],
    [/الطويلة|المزدوجة|diphthong/i, 'arrows'],
    [/الاحتكاكية|fricativ/i, 'gridwave'],
    [/الأنفية|الجانبية|nasal|lateral/i, 'branch'],
    [/الفونيمات|الألوفونات|النسخ|phonem|transcri/i, 'brackets'],
    [/نظام التعلم|التعلم|learning/i, 'cap'],
    [/لوحة الأصوات|soundboard/i, 'keyboard'],
    [/شفرات|بصمة|code/i, 'key'],
    [/المعمل|lab/i, 'flask'],
    [/إعدادات القراءة|حجم الخط|font/i, 'aa'],
    [/الوضع الليلي|ليلي|night|dark/i, 'moon'],
    [/لغة العرض|لغة|language/i, 'globe'],
    [/أسئلة المحاضرات/i, 'bubble'],
    [/أسئلة الكتاب/i, 'bookq'],
    [/بنك الأسئلة/i, 'vowelgrid'],
    [/كويز|quiz/i, 'brackets'],
    [/مدخل|مقدمة|introduction/i, 'tract'],
    [/تطور|عصور|تاريخ|history/i, 'arrows'],
    [/دليل|تنظيم|منهج|syllabus/i, 'gridwave'],
    [/ملحق|ملحقات|غير المقررة|appendix/i, 'branch'],
    [/سلايد|slides/i, 'gridwave'],
    [/فيديو|video|صوت|audio|ملخص صوتي/i, 'wave'],
    [/أسئلة|questions|exercises|تمارين/i, 'bubble'],
    [/نقد|كلاسيكي|موديول|أدب/i, 'brackets'],
    [/المقرر|المعتمد|محاضرة|lecture|مذاكرة|تقييم|قاموس|مصطلحات|مسرد/i, 'openbook'],
    [/الكتاب|book|رفوف|مكتبة|shelf/i, 'closedbook'],
    [/زامن|مزامنة|sync|مراجعة|review|تحديث/i, 'arrows'],
    [/خروج|logout/i, 'key']
  ];
  function iconFor(text, claim) {
    var t = String(text || ''), want = null;
    for (var i = 0; i < ICON_RULES.length; i++) if (ICON_RULES[i][0].test(t)) { want = ICON_RULES[i][1]; break; }
    return want || 'openbook';        /* the meaning wins over variety: never a wrong shape */
  }
  var KEEP_SYMBOLS = '\u2715\u2716\u2717\u2718\u2713\u2714\u00d7\u2039\u203a\u25b6\u2b06\u2b07\u21aa\u22ee\u2212';
  function stripEmoji(text) {
    return Array.from(String(text || '')).filter(function (ch) {
      var cp = ch.codePointAt(0);
      if (ch === '\uFE0F' || ch === '\u200D') return false;
      if (KEEP_SYMBOLS.indexOf(ch) >= 0) return true;      /* ✕ and ✓ are words here, not pictures */
      return !((cp >= 0x1F300 && cp <= 0x1FAFF) || (cp >= 0x2600 && cp <= 0x27BF));
    }).join('');
  }
  function iconSvg(name) {
    var ns = 'http://www.w3.org/2000/svg';
    var paths = ICONS[name] || ICONS.openbook;
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'ic');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.5');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', paths[i]);
      s.appendChild(p);
    }
    return s;
  }
  function iconHtml(name) {
    var paths = ICONS[name] || ICONS.openbook;
    var out = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">';
    for (var i = 0; i < paths.length; i++) out += '<path d="' + paths[i] + '"/>';
    return out + '</svg>';
  }
  /* labels written as plain text still get their icon here */
  function deEmoji(root) {
    if (!root || !document.createTreeWalker || !window.NodeFilter) return;
    var w = document.createTreeWalker(root, 4 /* SHOW_TEXT */, null);
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var raw = node.nodeValue || '';
      var plain = stripEmoji(raw).trim();
      if (!plain) { if (node.parentNode) node.parentNode.removeChild(node); return; }
      var host = node.parentNode;
      if (!host) return;
      /* only real labels wear an icon: a greeting or a counter is just words */
      var tag = host.tagName ? host.tagName.toLowerCase() : '';
      var cls = (host.className || '').toString();
      var isLabel = !/\bspeed\b|sub-btn|plan-x/.test(cls) && (tag === 'button' || tag === 'b' ||
        /section-label|drama-sheet-group|media-sec|plan-hd/.test(cls)) &&
        plain.length > 1 && !/^[+\-\u2212\u00d7\u2715\u2039\u203a\d\s.,xX]+$/.test(plain);
      var hadIcon = !isLabel || plain.length > 70 || (host.querySelector && host.querySelector('svg.ic'));
      /* nothing to add and nothing to take away: leave the node alone, or this
         pass would keep rewriting itself through the observer forever */
      if (hadIcon && stripEmoji(raw) === raw) return;
      /* one text node, not one per character: a row is a flex box, and flex
         throws away whitespace-only children, which ate every space between words */
      var text = stripEmoji(raw);
      var frag = document.createDocumentFragment();
      if (!hadIcon) { frag.appendChild(iconSvg(iconFor(plain))); text = text.replace(/^\s+/, ''); }
      frag.appendChild(document.createTextNode(text));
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

    /* إعدادات الموقع وحسابات صلاح under the same S, same blocks as the account menu */
    try { if (window.StudyMenu && window.StudyMenu.mount) window.StudyMenu.mount(DRW, '#readingSection'); } catch (e) {}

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
        if (/المذاكرة والتقييم/.test(sec.title)) box.id = 'evalSection';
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

    /* مكتبة المفردات: بياناتها على جهاز الطالب، ملهاش علاقة بالاشتراك —
       فمكانها في درج المادة جنب بنك الأسئلة والكويزات، مش ورا تسجيل دخول */
    var wordsRow = nav('\u{1F4D8} \u0645\u0643\u062a\u0628\u0629 \u0627\u0644\u0645\u0641\u0631\u062f\u0627\u062a', {
      act: function () {
        try {
          if (window.STUDY_TOOLS && window.STUDY_TOOLS.words) { close(); window.STUDY_TOOLS.words(); return; }
        } catch (e) {}
        try {
          if (window.StudyAssistant && window.StudyAssistant.vocab) { close(); window.StudyAssistant.vocab(); return; }
        } catch (e) {}
      }
    });
    wordsRow.id = 'row-words';
    var evalBox = document.getElementById('evalSection');
    if (evalBox) evalBox.appendChild(wordsRow);
    else {
      var wBox = el('div', 'drawer-section');
      wBox.appendChild(wordsRow);
      DRW.appendChild(wBox);
    }

    /* الإعدادات (الوضع الليلي، حجم الخط، لغة العرض) مكانها «الإعدادات» بس —
       الدرج بقى لحاجات المادة. شوف subject-home.js: openSettings(). */
    var read = el('div', 'drawer-section');
    read.id = 'readingSection';

    /* back to the book from a sub-section (the lab, the sound board, the rules) */
    var backRow = nav('\u{1F4D6} \u0627\u0644\u0643\u062a\u0627\u0628', {
      /* لو الكتاب لسه ما اتحمّلش (إطار مؤجّل على شبكة بطيئة) الضغط على سكشن
         جوه الإطار بيرجع false ويفضل الطالب مكانه. دلوقتي بيفتح الكتاب نفسه. */
      act: function () {
        if (!openSection('book')) {
          if (window.StudyHome && window.StudyHome.openBook) window.StudyHome.openBook();
          else {
            document.body.classList.remove('sh-home-on');
            if (window.go) window.go('book');
            else if (typeof openLegacy === 'function') openLegacy();
          }
        }
        close();
      }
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

    /* his own accounts are the last thing in the drawer, under every study section */
    var socialWrap = null;
    try { if (window.StudyMenu && window.StudyMenu.social) socialWrap = window.StudyMenu.social(DRW); } catch (e) {}

    document.body.appendChild(DRW);
    deEmoji(DRW);
    if (window.MutationObserver) {
      new MutationObserver(function () {
        deEmoji(DRW);
        /* a section that arrives late must not push his accounts up: they stay last */
        if (socialWrap && socialWrap.parentNode === DRW && DRW.lastElementChild !== socialWrap) {
          DRW.appendChild(socialWrap);
        }
      }).observe(DRW, { childList: true, subtree: true });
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

  /* فتح درج المادة من أي مكان (منها بوابة المحتوى: «سجّل دخولك»).
     بتشتغل حتى لو الدرج لسه ما اتبناش، وبترجّع true/false. */
  function open() {
    if (!DRW || !BD) build();
    if (!DRW || !BD) return false;
    try { if (window.StudyMenu && window.StudyMenu.mount) window.StudyMenu.mount(DRW, '#readingSection'); } catch (e) {}
    clearBookBar();
    sync();
    BD.classList.add('open');
    DRW.classList.add('open');
    document.body.classList.add('course-drawer-open');
    return true;
  }
  function close() {
    if (BD) BD.classList.remove('open');
    if (DRW) DRW.classList.remove('open');
    document.body.classList.remove('course-drawer-open');
  }
  /* نقطة نداء واحدة لشاشة «مصادر المادة» من بره الدرج (شاشة المادة / صف «الوسائط»).
     بتشتغل والدرج مقفول، وبتقفل الدرج لو كان مفتوح، وبترجّع true/false. */
  window.openMediaSources = function (kind) {
    try {
      if (window.StudyDrawer && window.StudyDrawer.isOpen()) window.StudyDrawer.close();
      openSources(kind || 'videos', null);
      return !!document.getElementById('sourcesSheet');
    } catch (e) { return false; }
  };
  window.StudyDrawer = { open: open, close: close, isOpen: function () { return !!(DRW && DRW.classList.contains('open')); },
    openMediaSources: function (kind) { return window.openMediaSources(kind); },
    /* بناء الدرج من غير فتحه: شاشة المادة بتقرا قايمة الوحدات منه بدل ما تنزّل الكتاب */
    ensure: function () { try { if (!DRW || !BD) build(); } catch (e) {} return !!DRW; },
    /* صفوف الوحدات من إعداد المادة نفسه (CONFIG): فوري، من غير أي شبكة
       ومن غير بناء الدرج — شاشة المادة بتقرا قايمة الوحدات من هنا */
    unitLabels: function () {
      var c = cfg(), out = [];
      if (!c || !c.sections) return out;
      c.sections.forEach(function (sec) {
        (sec.rows || []).forEach(function (r) {
          if (!r || !r.arrow || typeof r.page !== 'number') return;   /* الوحدات بس */
          var t = String(r.label || '');
          /* شيل الإيموجي من أول الاسم */
          t = t.replace(/^[^\u0621-\u064A0-9A-Za-z]+/, '').trim();
          if (t) out.push(t);
        });
      });
      return out;
    } };
  /* اسم واضح لوكيل الحساب وبوابة المحتوى */
  window.openCourseDrawer = open;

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

  /* ── شاشة المادة (المواصفة §3) ───────────────────────────────────────────
     بقت الافتراضي. ?ui=1 بيرجّع الشاشة القديمة لو احتجنا نرجع بسرعة. */
  if (!/[?&]ui=1\b/.test(location.search)) {
    var shc = document.createElement('link');
    shc.rel = 'stylesheet';
    shc.href = new URL('../auth/subject-home.css', location.href).href;
    document.head.appendChild(shc);
    var shj = document.createElement('script');
    shj.src = new URL('../auth/subject-home.js', location.href).href;
    document.head.appendChild(shj);
  }
