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
    if (opts.badge) c.appendChild(el('span', 'sh-badge', opts.badge));
    if (opts.act) c.addEventListener('click', function (e) { e.preventDefault(); opts.act(); });
    return c;
  }
  /* الوحدات: من فهرس الكتاب جوه الفريم (نفس الدومين) */
  function readToc(cb) {
    var tries = 0;
    (function look() {
      var f = document.getElementById('bkLiveBook');
      var d = null;
      try { d = f && (f.contentDocument || (f.contentWindow && f.contentWindow.document)); } catch (e) { d = null; }
      if (!d || !d.querySelector('.toc-group-header')) {
        if (++tries < 24) { setTimeout(look, 500); return; }
        cb([]); return;
      }
      var groups = [].slice.call(d.querySelectorAll('.toc-group-header'));
      var units = [];
      groups.forEach(function (g) {
        var t = (g.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t) return;
        if (!/مقرر/.test((g.querySelector('.toc-badge-in') || {}).textContent || '★ مقرر')) return;
        var m = t.match(/الوحدة\s+(الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة|\d+)/);
        if (!m) return;                       /* المقرر نفسه والقواميس مش وحدات */
        var name = t.replace(/^★\s*/, '').replace(/\s*\(.*?\)\s*$/, '').trim();
        units.push({ name: name, n: m[1] });
      });
      var ORD = { 'الأولى': 1, 'الثانية': 2, 'الثالثة': 3, 'الرابعة': 4, 'الخامسة': 5, 'السادسة': 6, 'السابعة': 7, 'الثامنة': 8, 'التاسعة': 9, 'العاشرة': 10 };
      units.forEach(function (u) { u.o = ORD[u.n] || (parseInt(u.n, 10) || 99); });
      units.sort(function (a, b) { return a.o - b.o; });
      cb(units);
    })();
  }
  /* الأرقام مكان الترتيب اللفظي: «الوحدة الأولى» بقت شارة رقم، والاسم بيفضل
     موضوع الوحدة لوحده. كل المواد بنفس الشكل. */
  var ORD_N = { 'الأولى': 1, 'الثانية': 2, 'الثالثة': 3, 'الرابعة': 4, 'الخامسة': 5, 'السادسة': 6, 'السابعة': 7, 'الثامنة': 8, 'التاسعة': 9, 'العاشرة': 10 };
  function unitTopic(u) {
    var t = String(u.name || '').replace(/^★\s*/, '');
    t = t.replace(/الوحدة\s+(الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة|\d+)\s*[:：-]?\s*/, '');
    return t.trim() || String(u.name || '').trim();
  }
  function unitNum(u) { return ORD_N[u.n] || parseInt(u.n, 10) || u.o || 0; }
  function count(list) { return list && list.length ? list.length : 0; }
  function fetchList(kind, subject) {
    return fetch(API + '/' + kind + '?subject=' + encodeURIComponent(subject), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { return (j && (j[kind] || j.clips)) || []; })
      .catch(function () { return []; });
  }

  /* ── الشريط السفلي: أربع تابات ثابتة، بيختفي وقت التشغيل والقراءة ── */
  var TABS = [
    { id: 'home', label: 'الرئيسية', icon: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>',
      act: function () {
        var h = document.getElementById('p-home');
        if (h) {
          [].slice.call(document.querySelectorAll('.panel')).forEach(function (p) { p.classList.remove('on'); });
          h.classList.add('on');
          document.body.classList.add('sh-home-on');
          document.body.classList.remove('sh-reading');
          if (window.scrollTo) window.scrollTo(0, 0);
          return;
        }
        location.href = new URL('../', location.href).href;
      } },
    { id: 'plan', label: 'المقرر', icon: '<path d="M4 19.5V6a2 2 0 0 1 2-2h12v16H6.5a2.5 2.5 0 0 0 0 5H18"/><path d="M8 7h7"/>',
      act: function () { drawerRow('المقرر'); } },
    { id: 'mine', label: 'كتبي', icon: '<path d="M5 4h6v16H5zM13 4h6v16h-6z"/>',
      act: function () { drawerRow('كتب'); } },
    { id: 'set', label: 'الإعدادات', icon: '<circle cx="12" cy="12" r="3.1"/><path d="M19.1 14.6a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.1a1.65 1.65 0 0 0-1.08-1.5 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.1a1.65 1.65 0 0 0 1.5-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.1a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.1a1.65 1.65 0 0 0-1.51 1z"/>',
      act: function () { if (window.StudyAccount && window.StudyAccount.open) window.StudyAccount.open(); else drawerRow('إعدادات'); } }
  ];
  function drawerRow(match) {
    var av = document.querySelector('.drama-avatar') || document.querySelector('.course-avatar');
    if (av) av.click();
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
    document.addEventListener('touchstart', function () {
      var reading = document.getElementById('p-book');
      if (reading && reading.classList.contains('on')) return;
      bar.classList.remove('hide');
    }, { passive: true });
    var pBook = document.getElementById('p-book');
    if (pBook && window.MutationObserver) {
      new MutationObserver(function () {
        bar.classList.toggle('hide', pBook.classList.contains('on'));
      }).observe(pBook, { attributes: true, attributeFilter: ['class'] });
    }
  }
  /* العدّاد الوحيد على صفحة المادة: كبسولة 64×32 في البار، رقمها من الكتاب
     اللي جوه الإطار، والضغط عليها بيروح لخانة رقم الصفحة نفسها. */
  function buildCounter() {
    if (document.getElementById('shPg')) return;
    var hd = document.querySelector('.bk-header');
    if (!hd) return;
    var b = el('button', 'sh-pg');
    b.id = 'shPg';
    b.type = 'button';
    b.setAttribute('aria-label', 'روح لصفحة');
    b.textContent = '— / —';
    hd.appendChild(b);
    function frame() {
      var f = document.getElementById('bkLiveBook'), d = null;
      try { d = f && (f.contentDocument || (f.contentWindow && f.contentWindow.document)); } catch (e) { d = null; }
      return d;
    }
    function read() {
      var d = frame(), t = '';
      if (d) {
        var inp = d.querySelector('.page-input'), pill = d.querySelector('#pgPill');
        var v = inp ? String(inp.value || '').trim() : '';
        if (/^\d+\s*\/\s*\d+$/.test(v)) t = v.replace(/\s*/g, '');
        else if (pill) t = (pill.textContent || '').trim();
      }
      if (b.textContent !== (t || '— / —')) b.textContent = t || '— / —';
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
    back.addEventListener('click', function () { location.href = new URL('../', location.href).href; });
    var tt = el('div', 'sh-hd-t');
    tt.appendChild(el('b', '', sub));
    tt.appendChild(el('span', '', 'المقرر كامل — مذاكرة تفاعلية'));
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
      wide: true, icon: 'book', title: 'الكتاب التفاعلي', state: 'ok', badge: 'متاح',
      desc: 'المقرر كامل — اقرأ، ظلّل، واسأل',
      act: function () {
        document.body.classList.remove('sh-home-on');
        frameNow();
        if (window.go) { window.go('book'); return; }
        openLegacy();
      }
    });
    grid.appendChild(book);

    /* الأقسام اللي جوه الصفحة نفسها (ملخص/تعريفات/أسئلة المحاضرات/أسئلة الكتاب)
       كان بيوصلها شريط تابات سفلي، والشاشة الجديدة شالته — فبقت في الـDOM ومش
       ظاهرة. كل قسم موجود بياخد كارت بيروحه. */
    function panelCard(id, icon, title, desc, badge) {
      if (!document.getElementById(id) || !window.go) return null;
      return card({
        icon: icon, title: title, desc: desc, badge: badge, state: 'ok',
        act: function () { document.body.classList.remove('sh-home-on'); window.go(id.replace('p-', '')); }
      });
    }
    var sumCard = panelCard('p-summary', 'review', 'الملخص والتعريفات', 'الملخص والتصريفات في صفحة واحدة', 'متاح');
    if (sumCard) grid.appendChild(sumCard);
    var qCard = panelCard('p-questions', 'quiz', 'أسئلة المحاضرات والكتاب', 'أسئلة المحاضرات وأسئلة الكتاب', 'متاح');
    if (qCard) grid.appendChild(qCard);

    Promise.all([fetchList('videos', sub), fetchList('audio', sub), fetchList('slides', sub)])
      .then(function (res) {
        var vids = res[0], auds = res[1], slds = res[2];
        var tiles = [
          { icon: 'video', title: 'فيديوهات المادة', n: count(vids), kind: 'videos', desc: 'شرح الوحدات بالفيديو' },
          { icon: 'audio', title: 'ملخصات صوتية', n: count(auds), kind: 'audio', desc: 'اسمع وانت ماشي' },
          { icon: 'slides', title: 'سلايدات المحاضرات', n: count(slds), kind: 'slides', desc: 'عرض المحاضرة' },
          { icon: 'quiz', title: 'بنك الكويزات', n: 0, kind: 'quiz', desc: 'اختبر نفسك' }
        ];
        /* الوحدات اللي ملهاش ملفات لسه: صف مطوي، بيتفتح بس لما يكون فيه عناصر */
        vids.concat(auds).concat(slds).forEach(function (x) {
          var s2 = String(x.section || '');
          var m2 = s2.match(/(\d+)/);
          if (m2) have[m2[1]] = 1;
        });
        tiles.forEach(function (t) {
          if (!t.n && t.kind !== 'quiz') return;         /* مفيش عناصر: مش بنعرض كارت فاضي */
          grid.appendChild(card({
            icon: t.icon, title: t.title, desc: t.desc,
            badge: t.n ? t.n + ' ' + (t.kind === 'videos' ? 'فيديوهات' : t.kind === 'audio' ? 'ملخصات' : 'سلايدات') : 'متاح',
            state: 'ok',
            act: function () {
              if (t.kind === 'quiz' && document.getElementById('p-questions') && window.go) {
                document.body.classList.remove('sh-home-on'); window.go('questions'); return;
              }
              openDrawerAt(t.kind);
            }
          }));
        });
      });

    wrap.appendChild(h);
    wrap.appendChild(note);
    wrap.appendChild(unitsBox);
    buildBar();
    buildHeader(sub);
    buildCounter();

    readToc(function (units) {
      note.remove();
      if (!units.length) {
        unitsBox.appendChild(el('div', 'sh-note', 'مفيش وحدات في فهرس الكتاب.'));
        return;
      }
      units.forEach(function (u, i) {
        var box = el('div', 'sh-unit' + (i === 0 ? ' open' : ''));
        var sum = el('button', 'sh-sum');
        sum.type = 'button';
        sum.appendChild(el('span', 'sh-num', String(i + 1)));
        sum.appendChild(el('span', 'sh-name', unitTopic(u)));
        var ch = el('span', 'sh-chev');
        ch.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
        sum.appendChild(ch);
        sum.addEventListener('click', function () { box.classList.toggle('open'); });
        box.appendChild(sum);
        unitsBox.appendChild(box);
      });

      /* صف «قيد الإنشاء»: وحدات في الفهرس وملهاش ملفات فيديو/صوت/سلايدات لسه */
      var missing = units.filter(function (u) { return !have[u.o]; });
      if (missing.length) {
        var wip = el('div', 'sh-unit sh-wip');
        var wsum = el('button', 'sh-sum');
        wsum.type = 'button';
        var wn = el('span', 'sh-num', String(missing.length));
        wn.setAttribute('dir', 'ltr');
        wsum.appendChild(wn);
        wsum.appendChild(el('span', 'sh-name', 'قيد الإنشاء'));
        wsum.appendChild(el('span', 'sh-meta', 'ملهاش ملفات لسه'));
        var wch = el('span', 'sh-chev');
        wch.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
        wsum.appendChild(wch);
        wsum.addEventListener('click', function () { wip.classList.toggle('open'); });
        wip.appendChild(wsum);
        var wl = el('div', 'sh-lessons');
        missing.forEach(function (u) {
          var r = el('div', 'sh-lesson');
          r.appendChild(el('span', 'sh-ld', 'الوحدة ' + unitNum(u) + ' · ' + unitTopic(u)));
          wl.appendChild(r);
        });
        wip.appendChild(wl);
        unitsBox.appendChild(wip);
      }
    });
  }

  /* the drawer already lists every source; the cards go straight to that list */
  function openDrawerAt(kind) {
    var av = document.querySelector('.drama-avatar') || document.querySelector('.course-avatar');
    if (av) av.click();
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

  window.StudyHome = { mount: mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  setTimeout(mount, 1500);
})();
