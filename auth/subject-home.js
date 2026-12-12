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
  function count(list) { return list && list.length ? list.length : 0; }
  function fetchList(kind, subject) {
    return fetch(API + '/' + kind + '?subject=' + encodeURIComponent(subject), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { return (j && (j[kind] || j.clips)) || []; })
      .catch(function () { return []; });
  }

  function mount() {
    var host = document.getElementById('p-home');
    if (!host || host.getAttribute('data-sh') === '1') return;
    var sub = SUBJECTS[key()];
    if (!sub) return;
    host.setAttribute('data-sh', '1');
    host.innerHTML = '';
    var wrap = el('div', 'sh-home');
    host.appendChild(wrap);

    var grid = el('div', 'sh-grid');
    wrap.appendChild(grid);
    var unitsBox = el('div', 'sh-acc');
    var h = el('div', 'sh-h', 'وحدات المنهج');
    var note = el('div', 'sh-note', 'بجيب الوحدات…');

    /* الكتاب التفاعلي: بعرض العمودين، وده مرجع المادة */
    var book = card({
      wide: true, icon: 'book', title: 'الكتاب التفاعلي', state: 'ok', badge: 'متاح',
      desc: 'المقرر كامل — اقرأ، ظلّل، واسأل',
      act: function () { if (window.go) window.go('book'); }
    });
    grid.appendChild(book);

    Promise.all([fetchList('videos', sub), fetchList('audio', sub), fetchList('slides', sub)])
      .then(function (res) {
        var vids = res[0], auds = res[1], slds = res[2];
        var tiles = [
          { icon: 'video', title: 'فيديوهات المادة', n: count(vids), kind: 'videos', desc: 'شرح الوحدات بالفيديو' },
          { icon: 'audio', title: 'ملخصات صوتية', n: count(auds), kind: 'audio', desc: 'اسمع وانت ماشي' },
          { icon: 'slides', title: 'سلايدات المحاضرات', n: count(slds), kind: 'slides', desc: 'عرض المحاضرة' },
          { icon: 'quiz', title: 'بنك الكويزات', n: 0, kind: 'quiz', desc: 'اختبر نفسك' }
        ];
        tiles.forEach(function (t) {
          if (!t.n && t.kind !== 'quiz') return;         /* مفيش عناصر: مش بنعرض كارت فاضي */
          grid.appendChild(card({
            icon: t.icon, title: t.title, desc: t.desc,
            badge: t.n ? t.n + ' ' + (t.kind === 'videos' ? 'فيديوهات' : t.kind === 'audio' ? 'ملخصات' : 'سلايدات') : 'متاح',
            state: 'ok',
            act: function () { openDrawerAt(t.kind); }
          }));
        });
      });

    wrap.appendChild(h);
    wrap.appendChild(note);
    wrap.appendChild(unitsBox);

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
        sum.appendChild(el('span', 'sh-name', u.name));
        var ch = el('span', 'sh-chev');
        ch.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
        sum.appendChild(ch);
        sum.addEventListener('click', function () { box.classList.toggle('open'); });
        box.appendChild(sum);
        unitsBox.appendChild(box);
      });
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

  window.StudyHome = { mount: mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  setTimeout(mount, 1500);
})();
