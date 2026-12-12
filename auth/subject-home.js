/* شاشة المادة: شبكة المصادر + أكورديون الوحدات (المواصفة، القسم 3).
   كل رقم بيتحسب وقت العرض من الـAPI أو من فهرس الكتاب؛ اللي مش معروف بيختفي. */
(function () {
  'use strict';
  if (window.StudyHome) return;

  var API = 'https://study-books.salah-study.workers.dev';
  var SUBJECTS = {
    drama: 'الدراما', criticism: 'النقد', phonetics: 'الصوتيات', listening: 'الاستماع',
    skills: 'المهارات', translation: 'الترجمة', essay: 'المقال'
  };
  function key() {
    var m = /\/([a-z]+)\/(index\.html)?$/.exec(location.pathname);
    return m ? m[1] : '';
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var ICON = {
    book: '<path d="M4 19.5V6a2 2 0 0 1 2-2h12v16H6.5a2.5 2.5 0 0 0 0 5H18"/><path d="M8 7h7M8 11h5"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z"/>',
    audio: '<path d="M3 10.5v3M6.5 7.5v9M10 5v14M13.5 8v8M17 6.5v11M20.5 9.5v5"/>',
    slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    quiz: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M8 12l2.5 2.5L16 9"/>',
    review: '<path d="M12 3l1.9 4.6 4.9.4-3.7 3.2 1.1 4.8L12 13.5 7.8 16l1.1-4.8L5.2 8l4.9-.4z"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24">' + (ICON[name] || ICON.review) + '</svg>';
  }
  function card(opts) {
    var tag = opts.href ? 'a' : 'button';
    var c = el(tag, 'sh-card' + (opts.wide ? ' wide' : '') + (opts.state === 'wip' ? ' wip' : '') + (opts.state === 'soon' ? ' soon' : ''));
    if (tag === 'button') c.type = 'button';
    if (opts.href) { c.href = opts.href; }
    var ic = el('span', 'sh-ico'); ic.innerHTML = icon(opts.icon);
    c.appendChild(ic);
    c.appendChild(el('span', 'sh-t', opts.title));
    if (opts.desc) c.appendChild(el('span', 'sh-d', opts.desc));
    if (opts.start) {
      var st = el('span', 'sh-start', opts.start + ' \u2190');
      c.appendChild(st);
    }
    if (opts.badge) c.appendChild(el('span', 'sh-badge', opts.badge));
    var ar = el('span', 'sh-arrow');
    ar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg>';
    c.appendChild(ar);
    if (opts.act) c.addEventListener('click', function (e) { e.preventDefault(); opts.act(); });
    return c;
  }
  /* الوحدات: من فهرس الكتاب جوه الفريم (نفس الدومين) */
  function readToc(cb) {
    /* القايمة من الدرج الأول: الدرج عنده نفس الوحدات من غير ما ننزّل الكتاب
       (كانت بتستنى إطار الكتاب — 272 كيلو + 26 كيلو — عشان تعرض القايمة). */
    /* الدرج لو كان مبني بالفعل: قايمة فورًا من غير أي شبكة. غير كده بنمشي على
       مسار الإطار زي ما كان — من غير أي تأخير (التأخير كان بيأخر القايمة على
       الشبكات البطيئة لأن سكربت الدرج نفسه بيتأخر). */
    /* 1) إعداد المادة نفسه: فوري، من غير شبكة ومن غير إطار الكتاب */
    /* القايمة من إعداد المادة أو من صفوف الدرج — الاتنين من غير شبكة.
       بنحاول 5 ثواني (سكربت الدرج بيتأخر على الشبكات البطيئة) وبعدها الإطار. */
    var tries = 0;
    (function localUnits() {
      try {
        if (window.StudyDrawer && window.StudyDrawer.unitLabels) {
          var fromCfg = parseUnits(window.StudyDrawer.unitLabels());
          if (fromCfg && fromCfg.length) { cb(fromCfg); return; }
        }
      } catch (e) {}
      try {
        if (window.StudyDrawer && window.StudyDrawer.ensure) {
          window.StudyDrawer.ensure();
          var quick = fromDrawer();
          if (quick && quick.length) { cb(quick); return; }
        }
      } catch (e) {}
      if (++tries < 16) { setTimeout(localUnits, 300); return; }
      frameToc(cb);
    })();
  }
  /* آخر حل: فهرس إطار الكتاب (بيحمّل الكتاب، فبنستخدمه بس لو الدرج فاضي) */
  function frameToc(cb) {
    var tries = 0;
    (function look() {
      var f = document.getElementById('bkLiveBook');
      var d = null;
      try { d = f && (f.contentDocument || (f.contentWindow && f.contentWindow.document)); } catch (e) { d = null; }
      if (!d || !d.querySelector('.toc-group-header')) {
        if (++tries < 40) { setTimeout(look, 500); return; }
        cb(fromDrawer()); return;          /* الفهرس لسه مجاش: بنقرا من الدرج */
      }
      var groups = [].slice.call(d.querySelectorAll('.toc-group-header'));
      var titles = groups.map(function (g) { return g.textContent; });
      var units = parseUnits(titles);
      if (!units.length) { cb(fromDrawer()); return; }
      cb(units);
    })();
  }
  /* الأرقام مكان الترتيب اللفظي: «الوحدة الأولى» بقت شارة رقم، والاسم بيفضل
     موضوع الوحدة لوحده. كل المواد بنفس الشكل. */
  var ORD_N = { 'الأولى': 1, 'الثانية': 2, 'الثالثة': 3, 'الرابعة': 4, 'الخامسة': 5, 'السادسة': 6, 'السابعة': 7, 'الثامنة': 8, 'التاسعة': 9, 'العاشرة': 10 };
  function unitTopic(u) {
    var t = String(u.name || '').replace(/^★\s*/, '').trim();
    t = t.replace(UNIT_RE, '').replace(/^[:：\-–—]\s*/, '');
    t = t.replace(/\s*\((?:Unit|Lecture|Chapter|Module|Part|Lesson)[^)]*\)\s*$/i, '').trim();
    /* الرقم «1.0 —» أو «1.2:» بيبقى شارة جنب الاسم، مش جزء منه */
    t = t.replace(/^\d+(?:\.\d+)?\s*[\u2014\u2013\-:|\u00b7]\s*/, '').trim();
    t = t.replace(/\s*\((?:Module|Unit)\s*[^)]*\)\s*$/i, '').trim();
    return t || String(u.name || '').trim();
  }
  function unitNum(u) { return ORD_N[u.n] || parseInt(u.n, 10) || u.o || 0; }
  /* الوحدات بأي تسمية بيسميها الكتاب: وحدة / محاضرة / فصل. الرقم من الكلمة
     الترتيبية نفسها (الوحدة الثانية = 2) مش من ترتيب الصف، عشان الترقيم يتبع
     الكتاب مش ترتيب القائمة. */
  var ORD_W = { 'الأولى': 1, 'الاولى': 1, 'الأول': 1, 'التانية': 2, 'الثانية': 2, 'الثاني': 2, 'الثالثة': 3, 'الثالث': 3,
    'الرابعة': 4, 'الرابع': 4, 'الخامسة': 5, 'الخامس': 5, 'السادسة': 6, 'السادس': 6, 'السابعة': 7, 'السابع': 7,
    'الثامنة': 8, 'الثامن': 8, 'التاسعة': 9, 'التاسع': 9, 'العاشرة': 10, 'العاشر': 10,
    'أولاً': 1, 'اولا': 1, 'ثانياً': 2, 'ثانيا': 2, 'ثالثاً': 3, 'ثالثا': 3, 'رابعاً': 4, 'رابعا': 4 };
  var ORD_ANY = Object.keys(ORD_W).join('|');
  var UNIT_RE = new RegExp('(?:الوحدة|المحاضرة|الفصل|الجزء|Unit|Lecture|Chapter)\\s*[#:]?\\s*(' + ORD_ANY + '|\\d+)', 'i');
  var PLAIN_ORD = new RegExp('^(' + ORD_ANY + ')\\s*[:：]', 'i');
  var NOT_UNIT = /(خريطة المقرر|مدخل|بنك الأسئلة|قواميس|قاموس|دليل|فهرس|غلاف|مقدمة الكتاب|البداية|الكتاب الأصلي|صور الصفحات|الجزء الناقص|مراجعة نهائية)/;
  function parseUnits(titles) {
    var out = [], seq = 0;
    titles.forEach(function (raw) {
      var t = String(raw || '').replace(/\s+/g, ' ').replace(/^★\s*/, '').trim();
      if (!t) return;
      /* الكتاب نفسه بيقول على دول «غير مقرر حتى الآن» فمش جزء من المنهج */
      if (key() === 'listening' && /(Chapter\s*8|Chapter\s*9|الوحدة الثامنة|الوحدة التاسعة)/.test(t)) return;
      /* الكتاب نفسه معلّم على الوحدة «غير مقررة»: مش جزء من المنهج، مبتتعرضش خالص */
      if (/غير\s*مقرر/.test(t)) return;
      var m = t.match(UNIT_RE), n = 0, kind = 'الوحدة';
      /* كلمة زي «مدخل» أو «دليل» مبتخرجش وحدة مكتوب عليها «الوحدة 1» */
      if (!m && NOT_UNIT.test(t)) return;
      if (m) {
        kind = (/المحاضرة|Lecture/i.test(m[0]) ? 'المحاضرة' : /الفصل|Chapter/i.test(m[0]) ? 'الفصل' : /الجزء/.test(m[0]) ? 'الجزء' : 'الوحدة');
        n = ORD_W[m[1]] || parseInt(m[1], 10) || 0;
      } else {
        var p = t.match(PLAIN_ORD);            /* «أولاً: …» عند الترجمة */
        if (!p) return;                        /* مش وحدة ولا قسم مرقّم: صف فرعي */
        n = ORD_W[p[1]] || 0;
        kind = 'القسم';
      }
      if (!n) { seq += 1; n = seq; } else { seq = n; }
      if (out.some(function (x) { return x.o === n; })) return;
      out.push({ name: t, n: String(n), o: n, kind: kind });
    });
    out.sort(function (a, b) { return a.o - b.o; });
    /* مادة مفيهاش تسمية «وحدة/محاضرة/فصل»: بناخد كل الأقسام المهمة بترتيبها،
       أحسن من إن الطالب ميشوفش أي تقسيم للمنهج */
    if (out.length < 2) {
      out = [];
      var k = 0;
      titles.forEach(function (raw) {
        var t2 = String(raw || '').replace(/\s+/g, ' ').replace(/^★\s*/, '').trim();
        if (!t2 || NOT_UNIT.test(t2)) return;
        k += 1;
        out.push({ name: t2, n: String(k), o: k, kind: 'القسم' });
      });
    }
    return out;
  }
  /* نفس الوحدات اللي في الدرج: مصدر تاني خفيف لو فهرس الإطار لسه بيتحمّل */
  function fromDrawer() {
    var d = document.getElementById('courseDrawer');
    if (!d) return [];
    var rows = [].slice.call(d.querySelectorAll('.nav-item, .drawer-row'));
    /* سهم الصف «›» وبادج الحجم بيدخلوا في الاسم لو قريت textContent زي ما هو */
    return parseUnits(rows.map(function (r) {
      var t = r.cloneNode(true);
      [].slice.call(t.querySelectorAll('.arrow, .badge-count, .nav-size')).forEach(function (x) {
        if (x.parentNode) x.parentNode.removeChild(x);
      });
      return t.textContent.replace(/[\u203A\u2039]/g, '');
    }));
  }
  function count(list) { return list && list.length ? list.length : 0; }
  function fetchList(kind, subject) {
    return fetch(API + '/' + kind + '?subject=' + encodeURIComponent(subject), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { return (j && (j[kind] || j.clips)) || []; })
      .catch(function () { return []; });
  }

  /* ── الإعدادات: الوضع الليلي، حجم الخط، لغة العرض ─────────────────────
     دي الحاجات اللي مش بتاعة المادة، فمكانها هنا مش في درج المادة. */
  function openSettings() {
    if (document.getElementById('shAa')) return;
    var scrim = el('div', 'sh-aa-scrim'); scrim.id = 'shAaScrim';
    var sheet = el('div', 'sh-aa'); sheet.id = 'shAa';
    sheet.setAttribute('dir', 'rtl');
    sheet.setAttribute('role', 'dialog');
    var hd = el('div', 'sh-aa-hd');
    hd.appendChild(el('b', '', 'الإعدادات'));
    var x = el('button', 'sh-aa-x', '\u2715');
    x.type = 'button'; x.setAttribute('aria-label', 'إغلاق');
    hd.appendChild(x);
    sheet.appendChild(hd);
    function close() {
      if (sheet.parentNode) sheet.parentNode.removeChild(sheet);
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
    }
    x.addEventListener('click', close);
    scrim.addEventListener('click', close);

    function api() { return (window.STUDY_TOOLS && window.STUDY_TOOLS.settings) || null; }

    /* حجم الخط */
    var row = el('div', 'sh-aa-row');
    var minus = el('button', 'sh-aa-b', 'A-'); minus.type = 'button';
    minus.setAttribute('aria-label', 'تصغير الخط');
    var lv = el('span', 'sh-aa-lv', '');
    var plus = el('button', 'sh-aa-b', 'A+'); plus.type = 'button';
    plus.setAttribute('aria-label', 'تكبير الخط');
    function paintPx() {
      var px = 17;
      try { px = Math.round(parseFloat(getComputedStyle(document.body).fontSize)) || 17; } catch (e) {}
      lv.textContent = px + 'px';
    }
    function step(d) {
      var a = api();
      if (a && a.fontStep) a.fontStep(d);
      setTimeout(paintPx, 120);
    }
    minus.addEventListener('click', function () { step(-1); });
    plus.addEventListener('click', function () { step(1); });
    row.appendChild(minus); row.appendChild(lv); row.appendChild(plus);
    sheet.appendChild(row);
    paintPx();

    /* الوضع الليلي */
    var dark = el('button', 'sh-aa-item');
    dark.type = 'button';
    dark.id = 'shAaDark';
    function paintDark() { dark.textContent = 'الوضع الليلي: ' + (isDark() ? 'مفتوح' : 'مقفول'); }
    dark.addEventListener('click', function () { toggleDark(); paintDark(); });
    paintDark();
    sheet.appendChild(dark);

    /* لغة العرض */
    var a2 = api();
    if (a2 && a2.cycleLang) {
      var lang = el('button', 'sh-aa-item');
      lang.type = 'button';
      lang.id = 'shAaLang';
      function paintLang() {
        var v = 'ثنائي';
        try { v = a2.lang() || 'ثنائي'; } catch (e) {}
        lang.textContent = 'لغة العرض: ' + v;
      }
      lang.addEventListener('click', function () {
        try { a2.cycleLang(); } catch (e) {}
        setTimeout(paintLang, 160);
      });
      paintLang();
      sheet.appendChild(lang);
    }

    document.body.appendChild(scrim);
    document.body.appendChild(sheet);
  }

  /* ── الشريط السفلي: أربع تابات ثابتة، بيختفي وقت التشغيل والقراءة ── */
  var TABS = [
    { id: 'home', label: 'الرئيسية', icon: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>',
      act: function () {
        /* عمرها ما بتطلّع الطالب بره المادة: لو الشاشة لسه ما اتبنتش بنبنيها */
        var h = document.getElementById('p-home') || (typeof ensureHost === 'function' ? ensureHost() : null);
        if (!h) return;
        [].slice.call(document.querySelectorAll('.panel')).forEach(function (p) { p.classList.remove('on'); });
        h.classList.add('on');
        document.body.classList.add('sh-home-on');
        document.body.classList.remove('sh-reading');
        if (window.scrollTo) window.scrollTo(0, 0);
      } },
    { id: 'plan', label: 'المقرر', icon: '<path d="M4 19.5V6a2 2 0 0 1 2-2h12v16H6.5a2.5 2.5 0 0 0 0 5H18"/><path d="M8 7h7"/>',
      act: function () { drawerRow('المقرر'); } },
    { id: 'mine', label: 'كتبي', icon: '<path d="M5 4h6v16H5zM13 4h6v16h-6z"/>',
      act: function () { drawerRow('كتب'); } },
    { id: 'set', label: 'الإعدادات', icon: '<circle cx="12" cy="12" r="3.1"/><path d="M19.1 14.6a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.1a1.65 1.65 0 0 0-1.08-1.5 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.1a1.65 1.65 0 0 0 1.5-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.1a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.1a1.65 1.65 0 0 0-1.51 1z"/>',
      act: function () { openSettings(); } }
  ];
  function drawerRow(match) {
    if (window.StudyDrawer && window.StudyDrawer.open) window.StudyDrawer.open();
    else {
      var av = document.querySelector('.drama-avatar') || document.querySelector('.course-avatar');
      if (av) av.click();
    }
    setTimeout(function () {
      var d = document.getElementById('courseDrawer');
      if (!d) return;
      var rows = [].slice.call(d.querySelectorAll('.nav-item'));
      var hit = rows.filter(function (r) { return (r.textContent || '').indexOf(match) >= 0; })[0];
      if (hit) hit.click();
    }, 420);
  }
  function buildBar() {
    if (document.querySelector('.sh-tabbar')) return;
    var bar = el('div', 'sh-tabbar');
    bar.id = 'shTabbar';
    TABS.forEach(function (t, i) {
      var b = el('button', 'sh-tab' + (i === 0 ? ' on' : ''));
      b.type = 'button';
      var ic = el('span', 'sh-tab-ico');
      ic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + t.icon + '</svg>';
      b.appendChild(ic);
      b.appendChild(el('span', 'sh-tab-lb', t.label));
      b.addEventListener('click', function () { bar.classList.remove('hide'); t.act(); });
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
    /* بيختفي وقت تشغيل الصوت/الفيديو وأثناء القراءة، ويرجع بأول لمسة */
    document.addEventListener('play', function () { bar.classList.add('hide'); }, true);
    document.addEventListener('pause', function () { bar.classList.remove('hide'); }, true);
    document.addEventListener('ended', function () { bar.classList.remove('hide'); }, true);
    /* «في القراءة» = صفحة الكتاب مفتوحة في الصفحات الجديدة، أو sh-reading في
       الخمس مواد القديمة (الكتاب فيها مش لوحة #p-book). قبل كده الشريط كان
       بيختفي في الدراما ويفضل ظاهر في الاستماع/المهارات/الترجمة/المقال/الصوتيات. */
    function inReading() {
      var pb = document.getElementById('p-book');
      return !!((pb && pb.classList.contains('on')) || document.body.classList.contains('sh-reading'));
    }
    document.addEventListener('touchstart', function () {
      if (inReading()) return;
      bar.classList.remove('hide');
    }, { passive: true });
    var pBook = document.getElementById('p-book');
    if (window.MutationObserver) {
      if (pBook) {
        new MutationObserver(function () { bar.classList.toggle('hide', inReading()); })
          .observe(pBook, { attributes: true, attributeFilter: ['class'] });
      }
      new MutationObserver(function () { bar.classList.toggle('hide', inReading()); })
        .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    bar.classList.toggle('hide', inReading());
  }
  /* العدّاد الوحيد على صفحة المادة: كبسولة 64×32 في البار، رقمها من الكتاب
     اللي جوه الإطار، والضغط عليها بيروح لخانة رقم الصفحة نفسها. */
  function buildCounter() {
    if (document.getElementById('shPg')) return;
    var hd = document.querySelector('.bk-header');
    if (!hd) return;
    /* القرار الأخير: مكان العدّاد شريط تقدم 4px ذهبي، والعدّاد نفسه ممنوع نسخة تانية */
    var b = el('button', 'sh-pg');
    b.id = 'shPg';
    b.type = 'button';
    b.setAttribute('aria-label', 'روح لصفحة');
    b.textContent = '— / —';
    b.hidden = true;
    hd.appendChild(b);
    var pr = el('span', 'sh-prog');
    pr.id = 'shProg';
    var pi = el('i', '');
    pi.id = 'shProgBar';
    pr.appendChild(pi);
    hd.appendChild(pr);
    function frame() {
      var f = document.getElementById('bkLiveBook'), d = null;
      try { d = f && (f.contentDocument || (f.contentWindow && f.contentWindow.document)); } catch (e) { d = null; }
      return d;
    }
    /* الإجمالي من الـAPI (عدد صفحات الـPDF)، والصفحة الحالية «—» لحد ما يبقى
       عندنا رقم صفحة PDF حقيقي: رقم الإطار هو صفحات الشرح ومش رقم الكتاب. */
    var apiTotal = 0;
    fetch(API + '/books', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var list = (j && j.books) || [], sub = SUBJECTS[key()], best = 0;
      list.forEach(function (x) {
        if (sub && x.subject !== sub) return;
        if ((x.pages || 0) > best) best = x.pages || 0;
      });
      apiTotal = best;
      read();
    }).catch(function () {});
    function read() {
      var d = frame(), t = '';
      if (d) {
        var inp = d.querySelector('.page-input');
        var v = inp ? String(inp.value || '').trim() : '';
        if (/^\d+\s*\/\s*\d+$/.test(v)) t = v.replace(/\s*/g, '');
      }
      if (!t) t = apiTotal ? '— / ' + apiTotal : '— / —';
      if (b.textContent !== t) b.textContent = t;
      var pct = 0, m = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
      if (m && +m[2] > 0) pct = Math.round(+m[1] / +m[2] * 100);
      var pb = document.getElementById('shProgBar');
      if (pb) pb.style.width = pct + '%';
    }
    b.addEventListener('click', function () {
      var d = frame(); if (!d) return;
      var inp = d.querySelector('.page-input');
      if (inp) { try { inp.focus(); if (inp.select) inp.select(); } catch (e) {} }
      var dr = d.querySelector('#pageDropBtn'); if (dr) { try { dr.click(); } catch (e) {} }
    });
    read();
    setInterval(read, 800);
  }

  /* ── كبسولة أدوات القارئ (قرار الموديلات): فوق الشريط السفلي، 4 أهداف
     44×44، الفهرس · الشرح · الأسئلة · Aa. مفيش زرار تقليب جواها. ───────── */
  function frameDoc() {
    var f = document.getElementById('bkLiveBook');
    try { return f ? (f.contentDocument || (f.contentWindow && f.contentWindow.document)) : null; } catch (e) { return null; }
  }
  /* ── «نزّل المادة كلها»: كل وسائط المادة مرة واحدة، بحجمها قبل التنزيل
     وبنسية تقدم. على بيانات الموبايل بيسأل الأول. ─────────────── */
  function fmtMB(n) {
    if (!n) return '';
    return n > 1048576 ? (Math.round(n / 1048576 * 10) / 10) + 'MB' : Math.round(n / 1024) + 'KB';
  }
  function onWifi() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return true;                       /* مش عارف: مانعرضش تحذير كاذب */
    if (c.type) return c.type === 'wifi' || c.type === 'ethernet';
    return !/^(slow-)?2g$|^3g$/.test(c.effectiveType || '');
  }
  function mediaList(sub) {
    return Promise.all([fetchList('videos', sub), fetchList('audio', sub), fetchList('slides', sub)])
      .then(function (r) {
        var out = [];
        /* نفس مسارات التشغيل اللي في الدرج: /videos/<id> و /audio/<id> و /slides/<id> */
        [['videos', r[0]], ['audio', r[1]], ['slides', r[2]]].forEach(function (pair) {
          pair[1].forEach(function (x) {
            if (!x || !x.id) return;
            out.push({ url: API + '/' + pair[0] + '/' + x.id, size: x.size || 0 });
          });
        });
        return out;
      });
  }
  /* ── «ابدأ من هنا»: زر واحد في كل مادة يودّي لأول حاجة ناقصة ────────
     لو الطالب واقف في نص الكتاب بيكمّل من مكانه، ولو جديد بيفتح أول وحدة
     ليها ملفات. مفيش قرار على الطالب. */
  /* فتح الكتاب من أي مكان. مبدأين:
     1) الشاشة بتتفتح فورًا — مش بنستنى الإطار ولا بنستنى أي حاجة تانية.
     2) المسار ده عمره ما بيعمل تنقل (مفيش location/history): لو الإطار لسه
        بيتحمّل بنعرض «بنجهّز الكتاب…» لحد ما يجي، ومش بنرجع للرف. */
  function bookWait(on) {
    var w = document.getElementById('shBookWait');
    if (!on) { if (w && w.parentNode) w.parentNode.removeChild(w); return; }
    if (w) return;
    w = el('div', 'sh-bookwait');
    w.id = 'shBookWait';
    w.innerHTML = '<span class="sh-bw-sp"></span><span>بنجهّز الكتاب…</span>';
    (document.getElementById('p-book') || document.getElementById('bookViewport') || document.body).appendChild(w);
  }
  function openBook() {
    document.body.classList.remove('sh-home-on');
    var f = frameEl();
    if (f) {
      var empty = !f.getAttribute('src');
      if (empty) {
        bookWait(true);
        f.addEventListener('load', function () { bookWait(false); }, { once: true });
        /* شبكة بطيئة: لو الإطار اتأخر أكتر من 20 ثانية منسيبش الرسالة معلّقة للأبد */
        setTimeout(function () { if (f.getAttribute('src')) bookWait(false); }, 20000);
      }
      frameNow();
    }
    if (typeof window.go === 'function') { window.go('book'); return true; }
    openLegacy();
    return true;
  }
  function buildStart(sub) {
    if (document.getElementById('shStart')) return;
    var b = el('button', 'sh-start-here');
    b.id = 'shStart';
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13"/><path d="M13 6l6 6-6 6"/></svg><span>ابدأ من هنا</span>';
    var host = document.querySelector('#p-home .sh-home') || document.getElementById('p-home');
    if (host) host.insertBefore(b, host.firstChild);
    b.addEventListener('click', openBook);
  }

  function buildDownloadAll(sub) {
    if (document.getElementById('shDlAll')) return;
    var box = el('div', 'sh-dlall');
    box.id = 'shDlAll';
    var b = el('button', 'sh-dlall-b', 'نزّل المادة كلها');
    b.type = 'button';
    var note = el('span', 'sh-dlall-n', '');
    box.appendChild(b); box.appendChild(note);
    /* مكانه بعد الكروت على طول: ده أهم زر في الشاشة بالنسبة لصلاح */
    var grid = document.querySelector('#p-home .sh-grid');
    if (grid && grid.parentNode) grid.parentNode.insertBefore(box, grid.nextSibling);
    else {
      var host = document.getElementById('p-home');
      if (host) host.appendChild(box);
    }
    var list = null;
    mediaList(sub).then(function (l) { list = l; });
    b.addEventListener('click', function () {
      if (!window.caches) { note.textContent = 'المتصفح ده مش بيدعم التخزين أوفلاين.'; return; }
      Promise.resolve(list || mediaList(sub)).then(function (l) {
        list = l;
        if (!l.length) { note.textContent = 'مفيش وسائط للمادة دي.'; return; }
        var total = l.reduce(function (a, x) { return a + (x.size || 0); }, 0);
        if (!onWifi() && !window.confirm('انت على بيانات موبايل. تنزيل المادة كلها حوالي ' + (fmtMB(total) || 'غير معروف') + ' — أكمل؟')) return;
        var done = 0;
        b.disabled = true;
        function step(i) {
          if (i >= l.length) {
            b.textContent = 'كل المادة متخزنة';
            note.textContent = fmtMB(total) + ' على الجهاز';
            return;
          }
          var it = l[i];
          fetch(it.url).then(function (r) { if (r.ok) return r.blob(); }).then(function (blob) {
            if (!blob) throw new Error('x');
            return caches.open('drama-media-v1').then(function (c) { return c.put(it.url, new Response(blob, { headers: { 'Content-Type': blob.type || 'application/octet-stream' } })); });
          }).catch(function () {}).then(function () {
            done += 1;
            var pct = Math.round(done / l.length * 100);
            b.textContent = 'بننزل… ' + pct + '%';
            note.textContent = done + ' من ' + l.length + (total ? ' · ' + fmtMB(total) : '');
            step(i + 1);
          });
        }
        step(0);
      });
    });
  }

  /* كان هنا درج تاني (الفهرس/الشرح/الأسئلة/العرض) وكان مخفي في الحالتين
     (بيتخفي على الرئيسية وبيتزح بره في القراءة) — يعني زرار ميّت. الدرج الظاهر
     هو .bk-dock بتاع book-chrome، فاتشال ده من الكود. الكلاس فضل لأن عليه
     مساحة تحت المحتوى. */
  function buildDock() {
    document.body.classList.add('has-sh-dock');
  }

  /* شيت العرض: حجم الخط، الوضع الليلي، واللغة — كل عنصر 44 أو أكتر */
  function buildHeader(sub) {
    document.body.classList.add('sh-ui');
    var hd = document.querySelector('.bk-header');
    if (!hd || hd.getAttribute('data-sh') === '1') return;
    hd.setAttribute('data-sh', '1');
    var box = el('div', 'sh-hd');
    var back = el('button', 'sh-back');
    back.type = 'button';
    back.setAttribute('aria-label', 'رجوع');
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
    back.addEventListener('click', function () {
      /* رجوع = شاشة المادة. الخروج للرف بقى من زر «رفوف الكتب» في الدرج بس. */
      if (backToSubject()) return;
      if (typeof ensureHost === 'function') ensureHost();
      backToSubject();
    });
    var tt = el('div', 'sh-hd-t');
    tt.appendChild(el('b', '', sub));
    tt.appendChild(el('span', '', 'مذاكرة تفاعلية'));
    box.appendChild(tt);
    box.appendChild(back);
    hd.appendChild(box);
  }

  /* الصفحات الخمسة القديمة ملهاش #p-home: بنعمله ونحط الشاشة الجديدة قبل
     منطقة الكتاب، والكتاب نفسه بيتخبى لحد ما الطالب يضغط «الكتاب التفاعلي». */
  function ensureHost() {
    var host = document.getElementById('p-home');
    if (host) return host;
    var mv = document.getElementById('bookViewport');
    if (!mv || !mv.parentNode) return null;
    host = el('div', 'panel sh-panel');
    host.id = 'p-home';
    mv.parentNode.insertBefore(host, mv);
    document.body.classList.add('sh-legacy');
    return host;
  }
  function openLegacy() {
    document.body.classList.add('sh-reading');
    if (window.scrollTo) window.scrollTo(0, 0);
  }

  /* الكتاب جوه إطار تقيل (ميجابايت+): مش بنحمّله قبل ما الشاشة ترسم. بيتبعت
     بعد ما الصفحة تبقى جاهزة، ولو الطالب داس على الكتاب قبل كده بنحمّله فورًا. */
  function frameEl() { return document.getElementById('bkLiveBook'); }
  function deferFrame() {
    var f = frameEl();
    if (!f) return;
    if (f.getAttribute('data-deferred') === '1') return;   /* مرة واحدة بس، وإلا الإطار بيتبني تاني */
    var src = f.getAttribute('src');
    if (!src) return;
    f.setAttribute('data-deferred', '1');
    f.setAttribute('data-src', src);
    f.removeAttribute('src');
    function later() {
      var g = frameEl();
      if (g && !g.getAttribute('src') && g.getAttribute('data-src')) g.setAttribute('src', g.getAttribute('data-src'));
    }
    if (window.requestIdleCallback) window.requestIdleCallback(later, { timeout: 2500 });
    else setTimeout(later, 1500);
  }
  function frameNow() {
    var g = frameEl();
    if (g && !g.getAttribute('src') && g.getAttribute('data-src')) g.setAttribute('src', g.getAttribute('data-src'));
  }

  /* ── الوضع الليلي: مفتاح واحد مشترك مع الرف (site_look) ────────────────
     قبل كده التوجل كان بيقلب كلاس على الـbody وبس، فأي ريفريش بيرجّعه فاتح،
     والرف كان ليه مفتاح تاني. دلوقتي الاتنين بيقروا ويكتبوا نفس المكان. */
  var THEME_KEY = 'site_look';
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function themePref() {
    var v = readJSON(THEME_KEY);
    return (v && typeof v.dark === 'boolean') ? v.dark : null;
  }
  function saveThemePref(on) {
    try {
      var v = readJSON(THEME_KEY) || {};
      v.dark = !!on;
      localStorage.setItem(THEME_KEY, JSON.stringify(v));
    } catch (e) {}
  }
  /* إعداد المادة نفسه (لو الصفحة بتحفظ مفتاحها) أهم من المفتاح المشترك */
  function pageThemePref() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k === THEME_KEY || !/(_settings$|^study_settings_v1$)/.test(k)) continue;
        var v = readJSON(k);
        if (v && (v.theme === 'dark' || v.theme === 'light')) return v.theme === 'dark';
      }
    } catch (e) {}
    return null;
  }
  function isDark() {
    return document.body.classList.contains('dk') || document.body.classList.contains('dark-mode');
  }
  var MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>';
  var SUN = '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>';
  function paintThemeBtn() {
    var b = document.getElementById('courseThemeBtn');
    if (!b) return;
    var on = isDark();
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (on ? SUN : MOON) + '</svg>';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'الوضع النهاري' : 'الوضع الليلي');
    b.setAttribute('title', on ? 'الوضع النهاري' : 'الوضع الليلي');
  }
  function applyDark(on, save) {
    on = !!on;
    document.body.classList.toggle('dk', on);
    document.body.classList.toggle('dark-mode', on);
    try { var d = frameDoc(); if (d && d.body) d.body.classList.toggle('dk', on); } catch (e) {}
    if (save) {
      saveThemePref(on);
      try { if (typeof window.setTheme === 'function') window.setTheme(on ? 'dark' : 'light'); } catch (e) {}
    }
    paintThemeBtn();
  }
  function toggleDark() { applyDark(!isDark(), true); }

  function mount() {
    /* deferFrame() بيتبني في الإطار حمل مكرر، فمش مستخدم دلوقتي */
    var host = ensureHost();
    if (!host || host.getAttribute('data-sh') === '1') return;
    var sub = SUBJECTS[key()];
    if (!sub) return;
    host.setAttribute('data-sh', '1');
    host.innerHTML = '';
    var wrap = el('div', 'sh-home');
    host.appendChild(wrap);
    showHome(host);

    var grid = el('div', 'sh-grid');
    wrap.appendChild(grid);
    var unitsBox = el('div', 'sh-acc');
    var have = {};   /* الوحدات اللي عندها ملفات فعلية */
    var h = el('div', 'sh-h', 'وحدات المنهج');
    var note = el('div', 'sh-note', 'بجيب الوحدات…');

    /* الكتاب التفاعلي: بعرض العمودين، وده مرجع المادة */
    var book = card({
      wide: true, icon: 'book', title: 'الكتاب التفاعلي', state: 'ok',
      desc: 'المقرر كامل — اقرأ، ظلّل، واسأل',
      act: openBook
    });
    grid.appendChild(book);

    /* الأقسام اللي جوه الصفحة نفسها (ملخص/تعريفات/أسئلة المحاضرات/أسئلة الكتاب)
       كان بيوصلها شريط تابات سفلي، والشاشة الجديدة شالته — فبقت في الـDOM ومش
       ظاهرة. كل قسم موجود بياخد كارت بيروحه. */
    function panelCard(id, icon, title, desc, badge) {
      if (!document.getElementById(id) || !window.go) return null;
      return card({
        icon: icon, title: title, desc: desc, badge: badge, state: 'ok',
        act: function () {
          /* الإطار عنده z-index عالي وبيغطي اللوحات: بيتشال من الشاشة طول ما
             اللوحة النشطة مش الكتاب */
          document.body.classList.add('sh-home-on');
          window.go(id.replace('p-', ''));
        }
      });
    }
    var sumCard = panelCard('p-summary', 'review', 'الملخص والتعريفات', 'الملخص والتعريفات في صفحة واحدة');
    if (sumCard) grid.appendChild(sumCard);
    var qCard = panelCard('p-questions', 'quiz', 'أسئلة المحاضرات والكتاب', 'أسئلة المحاضرات وأسئلة الكتاب');
    if (qCard) grid.appendChild(qCard);

    /* شارة واحدة لكل الكروت: رقم + اللي بيعدّه، بجمع عربي سليم */
    function mediaUnit(forms) {
      return function (n) {
        if (n === 1) return forms[0];
        if (n === 2) return forms[1];
        if (n >= 3 && n <= 10) return forms[2];
        return forms[3];
      };
    }
    var MEDIA_UNIT = {
      videos: mediaUnit(['فيديو', 'فيديو', 'فيديوهات', 'فيديو']),
      audio: mediaUnit(['ملخص', 'ملخص', 'ملخصات', 'ملخص']),
      slides: mediaUnit(['سلايد', 'سلايد', 'سلايدات', 'سلايد'])
    };
    /* كروت الوسائط بتترسم فورًا بأرقام فاضية، والأرقام بتتملا مكانها لما
       الليستة توصل: قبل كده كانت بتتضاف بعد الرسم فبتزق اللي تحتها (CLS). */
    var mediaTiles = [
      { icon: 'video', title: 'فيديوهات المادة', n: 0, kind: 'videos', desc: 'شرح الوحدات بالفيديو' },
      { icon: 'audio', title: 'ملخصات صوتية', n: 0, kind: 'audio', desc: 'اسمع وانت ماشي' },
      { icon: 'slides', title: 'سلايدات المحاضرات', n: 0, kind: 'slides', desc: 'عرض المحاضرة' },
      { icon: 'quiz', title: 'بنك الكويزات', n: 0, kind: 'quiz', desc: 'اختبر نفسك' }
    ];
    var tileEls = {};
    mediaTiles.forEach(function (t) {
      var c = card({
        icon: t.icon, title: t.title, desc: t.desc, badge: '', state: 'ok',
        act: function () {
          if (t.kind === 'quiz' && document.getElementById('p-questions') && window.go) {
            document.body.classList.add('sh-home-on'); window.go('questions'); return;
          }
          openDrawerAt(t.kind);
        }
      });
      /* الشارة موجودة من الأول (مخفية) عشان كتابة الرقم فيها مغيرش ارتفاع الكارت */
      if (!c.querySelector('.sh-badge')) {
        var ph = el('span', 'sh-badge');
        ph.style.visibility = 'hidden';
        c.appendChild(ph);
      }
      tileEls[t.kind] = c;
      grid.appendChild(c);
    });
    function setTile(kind, n) {
      var c = tileEls[kind];
      if (!c) return;
      var b = c.querySelector('.sh-badge');
      var label = n ? n + ' ' + MEDIA_UNIT[kind](n) : '';
      if (!b) { b = el('span', 'sh-badge'); c.appendChild(b); }
      b.textContent = label;
      b.style.visibility = label ? '' : 'hidden';
    }
    Promise.all([fetchList('videos', sub), fetchList('audio', sub), fetchList('slides', sub)])
      .then(function (res) {
        var vids = res[0], auds = res[1], slds = res[2];
        setTile('videos', count(vids));
        setTile('audio', count(auds));
        setTile('slides', count(slds));
        /* الوحدات اللي ملهاش ملفات لسه: صف مطوي، بيتفتح بس لما يكون فيه عناصر */
        vids.concat(auds).concat(slds).forEach(function (x) {
          var s2 = String(x.section || '');
          var m2 = s2.match(/(\d+)/);
          if (m2) have[m2[1]] = 1;
        });
        /* مفيش عناصر للنوع ده: الكارت بيتشال (نادر، وبيحصل فوق الشاشة) */
        ['videos', 'audio', 'slides'].forEach(function (k) {
          if (!mediaTiles.filter(function (x) { return x.kind === k; })[0]) return;
          var n = k === 'videos' ? count(vids) : k === 'audio' ? count(auds) : count(slds);
          if (!n && tileEls[k] && tileEls[k].parentNode) tileEls[k].parentNode.removeChild(tileEls[k]);
        });
      });

    wrap.appendChild(h);
    wrap.appendChild(unitsBox);
    buildBar();
    buildHeader(sub);
    buildCounter();
    buildDock();
    buildDownloadAll(sub);
    buildStart(sub);

    var unitsHost = el('div', 'sh-acc-body');
    unitsHost.id = 'shUnits';
    unitsHost.appendChild(note);   /* جوه الليستة: شيلها مبيزقش اللي تحتها */
    unitsBox.appendChild(unitsHost);
    function renderUnits(units) {
      unitsHost.innerHTML = '';
      note.remove();
      if (!units.length) {
        var emp = el('div', 'sh-empty');
        var eic = el('span', '');
        eic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>';
        emp.appendChild(eic);
        emp.appendChild(el('p', '', 'الفهرس لسه مجاش. جرّب تحدّثه، ولو فضل فاضي افتح الكتاب مرة.'));
        var eb = el('button', '', 'تحديث الفهرس');
        eb.type = 'button';
        eb.addEventListener('click', function () {
          eb.disabled = true;
          eb.textContent = 'بحدث…';
          var box = document.getElementById('shUnits');
          if (box) { box.innerHTML = '<div class="sh-note">بقرا الفهرس…</div>'; }
          readToc(function (u2) { renderUnits(u2); });
        });
        emp.appendChild(eb);
        unitsHost.appendChild(emp);
        return;
      }
      units.forEach(function (u, i) {
        var has = !!have[u.o];
        var box = el('div', 'sh-unit' + (i === 0 && has ? ' open' : '') + (has ? '' : ' soon'));
        var sum = el('button', 'sh-sum');
        sum.type = 'button';
        sum.appendChild(el('span', 'sh-num', String(unitNum(u))));   /* رقم الكتاب، مش ترتيب الصف */
        sum.appendChild(el('span', 'sh-name', unitTopic(u)));
        if (!has) {
          /* مالهاش أي ملف لسه: تفضل ظاهرة بعلامة «قريباً» ومابتتفتحش */
          sum.appendChild(el('span', 'sh-soon', 'قريباً'));
          sum.disabled = true;
          sum.setAttribute('aria-disabled', 'true');
        } else {
          var ch = el('span', 'sh-chev');
          ch.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
          sum.appendChild(ch);
          sum.addEventListener('click', function () { box.classList.toggle('open'); });
        }
        box.appendChild(sum);
        unitsHost.appendChild(box);
      });

    }
    readToc(function (units) { renderUnits(units); });
  }

  /* the drawer already lists every source; the cards go straight to that list */
  function openDrawerAt(kind) {
    if (window.StudyDrawer && window.StudyDrawer.open) window.StudyDrawer.open();
    else {
      var av = document.querySelector('.drama-avatar') || document.querySelector('.course-avatar');
      if (av) av.click();
    }
    var labels = { videos: 'فيديوهات المادة', audio: 'ملخصات', slides: 'سلايدات' };
    setTimeout(function () {
      var d = document.getElementById('courseDrawer');
      if (!d) return;
      var lab = [].slice.call(d.querySelectorAll('.section-label')).filter(function (x) {
        return (x.textContent || '').indexOf(labels[kind] || '') >= 0;
      })[0];
      if (lab && lab.scrollIntoView) lab.scrollIntoView({ block: 'center' });
    }, 420);
  }

  /* الشاشة الجديدة هي الافتراضي: أول ما تتزرع بتاخد الشاشة، والكتاب بيرجع
     لما الطالب يضغط «الكتاب التفاعلي». مرة واحدة بس، عشان أي زر بعد كده ميترجعش. */
  /* رجوع لصفحة المادة نفسها (مش للرفوف): زر الرجوع جوه الكتاب بينده هنا */
  function backToSubject() {
    var h = document.getElementById('p-home');
    if (!h) return false;
    [].slice.call(document.querySelectorAll('.panel')).forEach(function (p) { p.classList.remove('on'); });
    h.classList.add('on');
    document.body.classList.add('sh-home-on');
    document.body.classList.remove('sh-reading', 'bk-focus');
    if (window.scrollTo) window.scrollTo(0, 0);
    return true;
  }

  function showHome(host) {
    if (window.__shHomeShown) return;
    window.__shHomeShown = true;
    var panels = [].slice.call(document.querySelectorAll('.panel'));
    panels.forEach(function (p) { p.classList.remove('on'); });
    host.classList.add('on');
    document.body.classList.remove('sh-reading');
    /* الكتاب عايش في إطار فوق الشاشة: لازم يتخبى وهو مش معروض، وإلا بياكل اللمس */
    document.body.classList.add('sh-home-on');
  }

  window.StudyHome = { mount: mount, back: backToSubject, openBook: openBook, toggleDark: toggleDark, isDark: isDark, paintTheme: paintThemeBtn };
  function bootTheme() {
    var pref = pageThemePref();
    if (pref === null) pref = themePref();
    if (pref !== null) applyDark(pref, false);
    paintThemeBtn();
    /* الصفحة نفسها ممكن تطبّق وضعها بعدينا (كل مادة بتحفظ إعدادها): بنعيد
       رسم الأيقونة مع أي تغيير في كلاسات الـbody، وإلا الزر بيفضل بنص غلط */
    try {
      if (window.MutationObserver) {
        new MutationObserver(function () { paintThemeBtn(); })
          .observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bootTheme(); mount(); });
  else { bootTheme(); mount(); }
  setTimeout(mount, 1500);
})();
