/* The book pages' shared chrome: the «رفوف الكتب» pill, the way back to the
   shelf, and the two helpers the drawer rows need. One copy for all of them. */
(function () {
  'use strict';
  if (window.BookChrome) return;

  /* the site's own way back: the bar's ‹ المواد link pointed at the shelf folder */
  /* BASE is this script's folder (.../auth/): the shelves are one level up from
     it, whatever depth the page that loaded it sits at */
  var BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  function shelfUrl() { return new URL('../', BASE).href; }
  function goToBookshelves() { location.href = shelfUrl(); }
  window.goToBookshelves = goToBookshelves;

  /* داخل شاشة المادة الكتاب بيعيش في إطار، والبار فوقه هو اللي بيحمل العدّاد:
     عدّاد الإطار الداخلي بيتشال عشان مايبقاش فيه رقمين على نفس الشاشة. */
  try {
    if (window.top !== window.self) {
      var embedded = document.createElement('style');
      embedded.textContent = '.bk-pager,.pg-nav{display:none !important}' +
        /* الشاشة فوقها بار موحّد وكبسولة أدوات، فشريط الكتاب الداخلي بيتشال
           كله عشان مايبقاش فيه بارين فوق بعض */
        ' header.top-bar{display:none !important}' +
        ' body{padding-top:0 !important}' +
        ' #wrap,#bookWrap,#bookViewport{padding-top:0 !important;margin-top:0 !important}';
      document.head.appendChild(embedded);
    }
  } catch (e) {}

  /* ── the book page's own header block: type only, no markup touched ──────
     The four elements the reviewer named, mapped to the classes the book files
     really use: .syllabus-badge-bar (the green box), .spb-main (its badge),
     .spb-sub (the unit line), .chapter-kicker (the gold chip that repeated the
     unit and the title), h1.book-title, and the banner's bottom rule. */
  var BOOK_TYPE = [
    '.syllabus-badge-bar{background:none !important;border:0 !important;box-shadow:none !important;',
    'padding:0 0 8px !important;gap:10px !important;border-radius:0 !important;min-height:0 !important}',
    '.syllabus-badge-bar .spb-main{font-size:11px !important;font-weight:800 !important;letter-spacing:0;',
    'background:none !important;border:0 !important;padding:0 !important;color:#0f766e !important}',
    '.syllabus-badge-bar .spb-sub{font-size:11px !important;font-weight:700 !important;color:#7b8794 !important;',
    'background:none !important;border:0 !important;padding:0 !important}',
    '.chapter-kicker{display:none !important}',
    '.chapter-banner{border-bottom:2px solid var(--gold,#b8891e) !important;padding-bottom:8px !important;margin-bottom:14px !important}',
    'h1.book-title{font-size:21px !important;line-height:1.35 !important;font-weight:800 !important;',
    'unicode-bidi:plaintext !important;text-align:start !important;margin:0 !important;color:#132238 !important}',
    'body.dark-mode h1.book-title{color:#F4F6F9 !important}',
    'body.dark-mode .syllabus-badge-bar .spb-main{color:#5EEAD4 !important;background:rgba(45,212,191,.14) !important;',
    'padding:2px 8px !important;border-radius:999px !important}',
    'body.dark-mode .syllabus-badge-bar .spb-sub{color:#9CA6B5 !important}',
    'body.dark-mode .chapter-kicker{color:#E2B857 !important}',
    'body.dark-mode .chapter-banner{border-bottom-color:#8A6D2F !important}',
    /* الفهرس: قائمة بعرض الشاشة تحت الشريط، مش 265px تطلع بره 320 */
    '#tocMenu{position:fixed !important;inset-inline-start:12px !important;inset-inline-end:12px !important;top:56px !important;width:auto !important;max-width:none !important;min-width:0 !important}',
    /* الفهرس: لازم يبقى بعرض الشاشة ناقص 12 من كل ناحية، ومفيش قاعدة تانية تكسره */
    '#tocMenu,#tocMenu.open,.dropdown-menu#tocMenu{left:12px !important;right:12px !important;width:auto !important;' +
      'max-width:none !important;min-width:0 !important;box-sizing:border-box !important}',
    /* كل هدف لمس في الكتاب ≥ 44×44 من غير ما المقاس الظاهر يكبر */
    '.top-bar button,.top-bar a,.font-btn,.theme-btn,.toolbar button{min-width:44px !important;min-height:44px !important;display:inline-flex !important;align-items:center !important;justify-content:center !important}',
    /* كل هدف لمس 44 من غير ما الشكل يكبر: منطقة اللمس شفافة حوالين الأيقونة */
    '.font-btn,.theme-btn,.toolbar button,.sheet .hd button,.dropdown-menu button{min-width:44px !important;min-height:44px !important}',
    /* بنك الأسئلة بيحط ٢٢ ألف عنصر في الصفحة: المتصفح بيتخطى تخطيط ورسم أي
       سؤال بره الشاشة، فالصفحة بتفتح وبتتسكرول من غير ما تتعلّق */
    '.q-card,.q-block,.q-item,[id^="q"] .q-question-area,.q-exam-header~*{content-visibility:auto;contain-intrinsic-size:180px}',
    /* زر «المزيد» والعدّاد تحت بنك الأسئلة */
    '.q-pager-more{display:block;width:100%;margin:14px 0 6px;min-height:44px;border-radius:12px;border:1px solid #E5D9C3;' +
      'background:#FFFDF9;color:#18243A;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}',
    '.q-pager-count{text-align:center;font-size:12px;font-weight:700;color:#525866;padding:6px 0 2px}',
    'body{padding-top:0 !important}',
    '#wrap,#bookWrap,#bookViewport{padding-top:0 !important;margin-top:0 !important}',
    /* لو حد فتح ملف الكتاب لوحده (مش جوه شاشة المادة): البار بيبقى موجود،
       فبيتسحب أفقيًا بدل ما أزراره تتقص على 320 */
    '@media (max-width:480px){header.top-bar{justify-content:flex-start !important;overflow-x:auto !important;' +
      'overflow-y:hidden !important;-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
      'header.top-bar::-webkit-scrollbar{display:none}' +
      'header.top-bar>*{flex:0 0 auto !important}}'
  ].join('');
  function paintBookDoc(doc) {
    try {
      if (!doc || !doc.documentElement) return;
      if (doc.getElementById('bkBookType')) return;
      var st = doc.createElement('style');
      st.id = 'bkBookType';
      st.textContent = BOOK_TYPE;
      (doc.head || doc.documentElement).appendChild(st);
      /* قائمة الفهرس جوه حاوية فيها transform، فـposition:fixed بتتحسب عليها
         وبتطلع صفر عرض. بننقلها لجسم الصفحة نفسها. */
      try {
        var menu = doc.getElementById('tocMenu');
        if (menu && doc.body && menu.parentNode !== doc.body) doc.body.appendChild(menu);
      } catch (e) {}
    } catch (e) {}
  }
  function paintBookFrames() {
    var frs = document.querySelectorAll('iframe');
    for (var i = 0; i < frs.length; i++) {
      var f = frs[i], src = f.src || '';
      if (src.indexOf('/books/live/') < 0) continue;
      var d = null;
      try { d = f.contentDocument; } catch (e) { d = null; }
      if (d) paintBookDoc(d);
      if (!f.getAttribute('data-bk-type')) {
        f.setAttribute('data-bk-type', '1');
        f.addEventListener('load', function () {
          try { paintBookDoc(this.contentDocument); } catch (e) {}
        });
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintBookFrames);
  document.addEventListener('pointerdown', function (ev) {
    var p = document.getElementById('wpop');
    if (!p || !p.classList.contains('on')) return;
    if (ev.target === p || (p.contains && p.contains(ev.target))) return;
    p.classList.remove('on');
  }, true);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      var p = document.getElementById('wpop');
      if (p) p.classList.remove('on');
    }
  }, false);

  window.addEventListener('load', function () { paintBookFrames(); setTimeout(warmCache, 1200); });
  [400, 1200, 2600, 5000].forEach(function (t) { setTimeout(paintBookFrames, t); });

  var btn = null;

  /* the reading page: everything but the subject's home panel */
  function reading() {
    var f = window.STUDY_CHROME_READING;
    if (typeof f === 'function') { try { return !!f(); } catch (e) { return true; } }
    var home = document.getElementById('p-home');
    if (home) return !home.classList.contains('on');
    return true;
  }

  function paint() {
    if (!btn) return;
    var on = reading();
    var key = on ? '1' : '0';
    if (btn.dataset.on === key) return;
    btn.dataset.on = key;
    btn.hidden = !on;
    btn.style.display = on ? '' : 'none';
  }

  function build() {
    if (btn) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'backToShelvesBtn';
    btn.className = 'back-shelves-fab';
    btn.setAttribute('dir', 'rtl');
    btn.setAttribute('aria-label', 'رجوع لرفوف الكتب');
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h6"/><path d="M8 11h4"/></svg><span>رفوف الكتب</span>';
    btn.addEventListener('click', goToBookshelves);
    /* the way back is a row in the course drawer now: a floating button kept
       landing on the text and on the question-bank answers, on every subject */
    paint();
    try {
      new MutationObserver(paint).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-dtab'] });
    } catch (e) {}
    document.addEventListener('click', function () { setTimeout(paint, 60); }, true);
  }

  /* a bar list (الفهرس، اللغة) opens as a panel under the header instead */
  function openMenuPanel(id) {
    var b = document.getElementById(id === 'toc' ? 'tocBtn' : 'langBtn');
    if (!b) return false;
    var host = b.parentElement;
    if (!host) return false;
    host.classList.remove('bk-hidden');
    host.classList.add('bk-menu-host');
    b.click();
    setTimeout(function () {
      document.addEventListener('click', function off(e) {
        if (e.target === b) return;
        host.classList.remove('bk-menu-host');
        host.classList.add('bk-hidden');
        document.removeEventListener('click', off, true);
      }, true);
    }, 0);
    return true;
  }

  /* the language list's own items: step to the next one, the page applies it */
  function langItems() {
    var m = document.getElementById('langMenu');
    return m ? [].slice.call(m.querySelectorAll('.menu-item')) : [];
  }
  function langLabel() {
    var items = langItems();
    for (var i = 0; i < items.length; i++) if (items[i].classList.contains('active')) return items[i].textContent.replace(/[✓\s]+$/, '').trim();
    var b = document.getElementById('langBtn');
    return b ? b.textContent.replace('🌐', '').trim() : '';
  }
  function cycleLangMenu() {
    var items = langItems();
    if (!items.length) return false;
    var cur = -1;
    for (var i = 0; i < items.length; i++) if (items[i].classList.contains('active')) cur = i;
    items[(cur + 1) % items.length].click();
    return true;
  }
  function click(id) { var b = document.getElementById(id); if (b) { b.click(); return true; } return false; }

  /* ── the study assistant is not part of a book page ──────────────────
     He wants the page to be the book: no floating assistant, no sheet, no
     caption bar. The library itself stays, because the drawer's المفردات row
     is StudyAssistant.vocab(); only its page furniture is taken away. */
  function stripAssistant() {
    var kill = ['.sa-fab', '#saCapRow', '#saSheet', '#saToast', '#openAiBtn', '#aiSheetHost'];
    for (var i = 0; i < kill.length; i++) {
      var els = document.querySelectorAll(kill[i]);
      for (var j = 0; j < els.length; j++) if (els[j].parentNode) els[j].parentNode.removeChild(els[j]);
    }
  }

  /* ── the book itself ─────────────────────────────────────────────────
     Each subject page carries the doctor's own HTML file, untouched, in a
     frame under our header: his text, his layout, his controls. Nothing is
     restyled and nothing is rewritten; the file is served as it was. */
  var LIVE_BOOKS = {
    drama: 'drama.html', criticism: 'criticism.html', essay: 'essay.html',
    listening: 'listening.html', skills: 'skills.html',
    translation: 'translation.html', phonetics: 'phonetics.html'
  };
  /* phonetics came with a second file: the written exercises */
  var LIVE_EXTRA = { phonetics: { file: 'phonetics-questions.html', label: 'أسئلة الكتاب', back: 'الكتاب' } };

  /* ── معنى الكلمة من مكتبة المادة ─────────────────────────────────────
     الكتاب نفسه جوه فريم، فالضغط بيحصل هناك. بنقرا الكلمة اللي تحت الصباع
     من نص الفريم، وندوّر عليها في books/pages/<المادة>/words.json، ونطلع
     بابل صغيرة في الصفحة الكبيرة. الكلمة اللي مش في المكتبة مابتطلعش حاجة:
     مفيش ترجمة من عندنا. */
  var WORD_DICT = { subject: '', map: null, pending: null };

  function wpopCSS() {
    if (document.getElementById('wpopCSS')) return;
    var s = document.createElement('style');
    s.id = 'wpopCSS';
    s.textContent =
      '#wpop{position:fixed;z-index:1400;max-width:min(300px,calc(100vw - 16px));box-sizing:border-box;' +
      'background:#fffdf9;color:#1f2933;border:1px solid #e2d8c3;border-radius:14px;padding:12px 14px 13px;' +
      'box-shadow:0 10px 30px rgba(12,26,42,.22);font:inherit;font-size:.95em;line-height:1.6;direction:rtl;text-align:right;display:none}' +
      '#wpop.on{display:block}' +
      '#wpop .wp-en{direction:ltr;text-align:left;font-weight:700;font-size:1.02em;color:#0e2a44;margin:0 0 4px;word-break:break-word}' +
      '#wpop .wp-ar{color:#243447}' +
      '#wpop .wp-ex{margin-top:6px;font-size:.84em;color:#5d6b7a;direction:ltr;text-align:left}' +
      '#wpop{padding:12px 52px 13px 14px}' +
      '#wpop .wp-x{position:absolute;top:8px;left:8px;width:36px;height:36px;border:1px solid #ddd3bd;' +
      'background:#f6f1e6;color:#3d4a57;font-size:15px;font-weight:700;line-height:1;cursor:pointer;border-radius:12px;' +
      'display:flex;align-items:center;justify-content:center}' +
      '#wpop .wp-x:active{background:#eae2d0}' +
      'body.dark-mode #wpop{background:#16202c;color:#e7edf4;border-color:#2a3a4d;box-shadow:0 10px 30px rgba(0,0,0,.5)}' +
      'body.dark-mode #wpop .wp-en{color:#f0d48a}' +
      'body.dark-mode #wpop .wp-ar{color:#dbe6f1}' +
      'body.dark-mode #wpop .wp-ex{color:#9fb0c2}' +
      'body.dark-mode #wpop .wp-x{color:#dbe6f1;background:#22303f;border-color:#33465c}' +
      '#wpopToast{position:fixed;z-index:1401;display:inline-block;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;background:#132238;color:#f7f3ea;' +
      'font:inherit;font-size:.85em;line-height:1.5;padding:9px 14px;border-radius:999px;box-shadow:0 6px 18px rgba(8,20,32,.3);' +
      'direction:rtl;text-align:center;opacity:0;transform:translateY(6px);transition:opacity .18s ease,transform .18s ease;pointer-events:none}' +
      '#wpopToast.on{opacity:1;transform:translateY(0)}' +
      'body.dark-mode #wpopToast{background:#e8eef6;color:#16202c}';
    document.head.appendChild(s);
  }

  function wpopEl() {
    var el = document.getElementById('wpop');
    if (el) return el;
    wpopCSS();
    el = document.createElement('div');
    el.id = 'wpop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'wp-x';
    x.setAttribute('aria-label', 'اقفل المعنى');
    x.textContent = '✕';
    x.addEventListener('click', function (e) { e.stopPropagation(); wpopHide(); }, false);
    el.appendChild(x);
    el.addEventListener('click', function (e) { e.stopPropagation(); }, false);
    document.body.appendChild(el);
    return el;
  }

  function wpopHide() {
    var el = document.getElementById('wpop');
    if (el) el.classList.remove('on');
  }

  /* كلمة إنجليزي اتلمست ومش في المكتبة: رد فعل صغير بدل ما يبان إن الموقع عطل */
  var toastTimer = null;
  function wpopToast(text, cx, cy) {
    wpopCSS();
    var el = document.getElementById('wpopToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wpopToast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('on');
    var q = el.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.max(8, Math.min((cx || vw / 2) - q.width / 2, vw - q.width - 8));
    var top = Math.max(8, Math.min((cy || vh / 2) + 18, vh - q.height - 8));
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 1600);
  }

  function wpopShow(word, entry, cx, cy, box) {
    var el = wpopEl();
    el.textContent = '';
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'wp-x';
    x.setAttribute('aria-label', 'اقفل المعنى');
    x.textContent = '✕';
    x.addEventListener('click', function (e) { e.stopPropagation(); wpopHide(); }, false);
    el.appendChild(x);
    var en = document.createElement('div'); en.className = 'wp-en'; en.textContent = entry.en || word;
    var ar = document.createElement('div'); ar.className = 'wp-ar'; ar.textContent = entry.ar || '';
    el.appendChild(en); el.appendChild(ar);
    if (entry.ex) {
      var ex = document.createElement('div'); ex.className = 'wp-ex'; ex.textContent = entry.ex;
      el.appendChild(ex);
    }
    el.classList.add('on');
    /* تحت الكلمة اللي داس عليها مش فوقها، وفوقها لو مفيش مساحة تحت */
    var q = el.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.max(8, Math.min(cx - q.width / 2, vw - q.width - 8));
    var below = (box && box.bottom ? box.bottom : cy) + 12;
    var above = (box && box.top ? box.top : cy) - q.height - 12;
    var top = below;
    if (top + q.height > vh - 8) top = Math.max(8, above);
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function wordDict() {
    var id = subjectId();
    if (WORD_DICT.map && WORD_DICT.subject === id) return Promise.resolve(WORD_DICT.map);
    if (WORD_DICT.pending && WORD_DICT.subject === id) return WORD_DICT.pending;
    WORD_DICT.subject = id;
    WORD_DICT.map = null;
    WORD_DICT.pending = fetch(new URL('../books/pages/' + id + '/words.json', location.href).href, { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var map = {};
        if (j && j.words) {
          j.words.forEach(function (w) {
            if (!w || !w.en) return;
            var k = String(w.en).toLowerCase().trim();
            if (!map[k]) map[k] = w;
          });
        }
        WORD_DICT.map = map;
        return map;
      })
      .catch(function () { WORD_DICT.map = {}; return WORD_DICT.map; });
    return WORD_DICT.pending;
  }

  function wordAtPoint(doc, x, y) {
    var r = null;
    try {
      if (doc.caretRangeFromPoint) r = doc.caretRangeFromPoint(x, y);
      else if (doc.caretPositionFromPoint) {
        var pos = doc.caretPositionFromPoint(x, y);
        if (pos) { r = doc.createRange(); r.setStart(pos.offsetNode, pos.offset); r.setEnd(pos.offsetNode, pos.offset); }
      }
    } catch (e) { return null; }
    if (!r || !r.startContainer || r.startContainer.nodeType !== 3) return null;
    var t = r.startContainer.nodeValue || '';
    var i = r.startOffset, a = i, b = i;
    var isWordChar = function (ch) { return /[A-Za-z'\-]/.test(ch); };
    while (a > 0 && isWordChar(t.charAt(a - 1))) a--;
    while (b < t.length && isWordChar(t.charAt(b))) b++;
    var w = t.slice(a, b).replace(/^[-']+|[-']+$/g, '');
    if (w.length < 3 || !/[A-Za-z]/.test(w)) return null;
    var box = null;
    try {
      var rr = doc.createRange();
      rr.setStart(r.startContainer, a);
      rr.setEnd(r.startContainer, b);
      var q = rr.getBoundingClientRect();
      if (q && q.width) box = { top: q.top, bottom: q.bottom, left: q.left, right: q.right };
    } catch (e) {}
    return { word: w, box: box };
  }

  function bindWordLookup(f) {
    var doc = null;
    try { doc = f.contentDocument; } catch (e) { doc = null; }
    if (!doc || doc.__wpopBound) return;
    doc.__wpopBound = true;
    wordDict();

    /* بنقرا الكلمة من نص الفريم، والبابل بتتطلع في الصفحة الكبيرة */
    function lookup(fx, fy) {
      var hit = wordAtPoint(doc, fx, fy);
      if (!hit) { wpopHide(); return; }
      var word = hit.word;
      var fr = f.getBoundingClientRect();
      var cx = fr.left + fx, cy = fr.top + fy;
      var box = hit.box ? { top: fr.top + hit.box.top, bottom: fr.top + hit.box.bottom } : null;
      wordDict().then(function (map) {
        if (!map) { wpopHide(); return; }
        var found = map[word.toLowerCase()];
        if (!found) {
          var low = word.toLowerCase();
          for (var k in map) {
            if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
            if (k.split(/[^a-z']+/).indexOf(low) >= 0) { found = map[k]; break; }
          }
        }
        if (!found) {
          /* مفيش ترجمة من عندنا، بس مفيش سكوت برضه */
          wpopHide();
          wpopToast('الكلمة دي مش في مكتبتك', cx, cy);
          return;
        }
        wpopShow(word, found, cx, cy, box);
      });
    }

    var lastAt = 0, lastX = -1, lastY = -1;
    function fresh(x, y) {
      var now = Date.now();
      if (now - lastAt < 450 && Math.abs(x - lastX) < 8 && Math.abs(y - lastY) < 8) return false;
      lastAt = now; lastX = x; lastY = y;
      return true;
    }
    /* جوّه الفريم: الكتاب بياكل الـclick في أماكن كتير، فبنسمع على pointerup كمان */
    function inFrame(ev) {
      if (!ev || typeof ev.clientX !== 'number') return;
      if (!fresh(ev.clientX, ev.clientY)) return;
      var tgt = ev.target;
      var tag = tgt && tgt.tagName ? String(tgt.tagName).toUpperCase() : '';
      if (tag === 'A' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'LABEL') return;
      lookup(ev.clientX, ev.clientY);
    }
    /* لو حاجة فوق الفريم مسكت الضغط، بنترجم الإحداثيات ونقراها برضه */
    function overFrame(ev) {
      if (!ev || typeof ev.clientX !== 'number') return;
      var top = document.elementFromPoint(ev.clientX, ev.clientY);
      if (top !== f) return;
      var fr = f.getBoundingClientRect();
      if (!fresh(ev.clientX, ev.clientY)) return;
      lookup(ev.clientX - fr.left, ev.clientY - fr.top);
    }
    doc.addEventListener('pointerup', inFrame, true);
    doc.addEventListener('click', inFrame, true);
    document.addEventListener('pointerup', overFrame, true);
    document.addEventListener('click', overFrame, true);
    doc.addEventListener('scroll', function () { wpopHide(); }, true);
  }

  /* ── آخر صفحة وقف عندها ────────────────────────────────────────────────
     الكتاب جوه فريم وبيعيد التحميل كل مرة، فبنحفظ رقم الصفحة بنفسنا ونرجّعه
     أول ما الفريم يفتح: «الكتاب يفتح على آخر صفحة» بدل الفهرس كل مرة. */
  function pageKey() { return 'pgidx:' + subjectId(); }

  function framePage(d) {
    try {
      var inp = d.getElementById('pageInput');
      if (inp) {
        var m = /(\d+)/.exec(inp.value || '');
        if (m) return parseInt(m[1], 10) - 1;
      }
      var sel = d.getElementById('pageSelect');
      if (sel && sel.options && sel.options.length) return sel.selectedIndex;
    } catch (e) {}
    return null;
  }

  function goFramePage(d, n) {
    try {
      var inp = d.getElementById('pageInput');
      if (inp) {
        inp.value = String(n + 1);
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        return true;
      }
      var sel = d.getElementById('pageSelect');
      if (sel && sel.options && sel.options.length) {
        sel.selectedIndex = Math.min(n, sel.options.length - 1);
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    } catch (e) {}
    return false;
  }

  function bindPageMemory(f) {
    var d = null;
    try { d = f.contentDocument; } catch (e) { d = null; }
    if (!d || d.__pgMem) return;
    d.__pgMem = true;
    var saved = null;
    try { saved = parseInt(localStorage.getItem(pageKey()), 10); } catch (e) { saved = null; }
    if (saved != null && !isNaN(saved) && saved > 0) {
      var cur = framePage(d);
      if (cur !== saved) setTimeout(function () { goFramePage(d, saved); }, 120);
    }
    setInterval(function () {
      try {
        if (!f.contentDocument) return;
        var n = framePage(f.contentDocument);
        if (n == null || n < 0) return;
        localStorage.setItem(pageKey(), String(n));
      } catch (e) {}
    }, 900);
  }

  function liveFrame() { return document.getElementById('bkLiveBook'); }

  /* ── أول زيارة: الصفحة نفسها مش بتتحكم فيها الـSW لحظة تثبيتها، فمش بتتخزن.
     بنعمل «تسخين» مرة واحدة بعد ما الـSW يبقى جاهز: نفس الملفات بتتطلب تاني
     وبتعدي على الـSW فبتتخزن، فالطالب اللي فتح الكتاب مرة واحدة يلاقيه أوفلاين. */
  /* ── قسم جوه الصفحة (زي بنك الأسئلة) بدل الكتاب ────────────────────────
     الكتاب الحي عايش في إطار ثابت فوق الصفحة، فأي قسم بيترسم في حاوية
     الصفحة الأصلية بيبقى مستخبي ورا الإطار. الدالة دي بتشيل الإطار وتفضي
     المكان للحاوية، وبترجّعه لما تقفل. */
  function sectionMode(on) {
    document.body.classList.toggle('bk-in-section', !!on);
    /* الإطار ثابت فوق الصفحة، فلازم يتشال بالعافية — قواعد الستايل لوحدها
       بتتغلب عليها قواعد تانية بـ!important */
    var f = document.getElementById('bkLiveBook');
    if (f) {
      if (on) f.style.setProperty('display', 'none', 'important');
      else f.style.removeProperty('display');
    }
    if (on) {
      document.body.classList.remove('bk-focus');
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    /* الإطار كان متأجل: القسم قفل، فنبني الكتاب دلوقتي */
    else maybeBook();
  }

  /* ── التسخين: الصفحة نفسها بس ────────────────────────────────────────
     كان بيعيد طلب الكتاب (267 كيلو مضغوط في المهارات) وstudy-assistant.js
     (20 كيلو) وwords.json بعد 400 مللي من التحميل، فالصفحة والملفات دي كانت
     بتنزل مرتين في أول زيارة: مرة من الإطار والوسم ومرة من هنا. الإطار بيدخل
     الكاش وهو بيتحمّل لوحده، فمفيش داعي نطلبه تاني. */
  function warmCache() {
    try {
      if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return;
      if (sessionStorage.getItem('bk-warmed') === '1') return;
      sessionStorage.setItem('bk-warmed', '1');
      setTimeout(function () {
        fetch(location.href, { cache: 'reload' }).catch(function () {});
      }, 400);
    } catch (e) {}
  }

  function hideOwnCounters() {
    /* his file brings its own page bar, so our counter would lie */
    var counters = document.querySelectorAll('.pg-pill, .bk-header .bk-pager');
    for (var c = 0; c < counters.length; c++) counters[c].style.display = 'none';
  }

  function makeBookFrame(file) {
    var f = document.createElement('iframe');
    f.id = 'bkLiveBook';
    f.className = 'bk-live-book';
    f.title = '\u0627\u0644\u0643\u062a\u0627\u0628';
    f.addEventListener('load', function () {
      bindFrameFocus(f);
      bindWordLookup(f);
      bindPageMemory(f);
      if (document.body.classList.contains('bk-focus')) { focusFrame(false); focusFrame(true); }
      liftCurtain();
    });
    f.src = new URL('../books/live/' + file, location.href).href;
    return f;
  }

  /* ── تأجيل إطار الكتاب ───────────────────────────────────────────────
     الكتاب أكبر ملف في الصفحة (923 كيلو خام / 267 كيلو مضغوط في المهارات)،
     وبيتحمّل كله قبل ما الطالب يشوف حاجة. الخطة: بلوك خفيف بنفس المقاس
     (#bkBookSlot) والإطار الحقيقي بيتعمل أول ما الكتاب يتفتح.
     الشرط الوحيد اللي موقّفها: قايمة الوحدات في شاشة المادة (#shUnits في
     subject-home.js) بتتقرا من فهرس الكتاب جوه الإطار — لو الإطار اتأجل،
     القايمة تفضل فاضية 20 ثانية لحد ما تقع على الدرج. فالتأجيل بيشتغل بس
     على صفحة مفيهاش قايمة وحدات.
     **لما فصل القايمة عن الإطار يخلص: خلي UNITS_FROM_FRAME=false.** */
  var UNITS_FROM_FRAME = true;
  var bookDeferred = null;
  var bookBuild = null;
  function hasUnitsList() {
    return !!document.getElementById('shUnits') ||
      !!document.querySelector('script[src*="subject-home"]');
  }
  function canDeferBook() {
    if (bookDeferred === null) bookDeferred = !(UNITS_FROM_FRAME && hasUnitsList());
    return bookDeferred;
  }
  /* بنبني الكتاب أول ما يبقى هو اللي على الشاشة: مفيش قسم مفتوح، والشاشة
     الرئيسية للمادة اتقفلت. */
  function bookWanted() {
    if (document.body.classList.contains('bk-in-section')) return false;
    if (document.body.classList.contains('sh-home-on')) return false;
    return true;
  }
  function maybeBook() {
    if (!bookBuild) return;
    if (!bookWanted()) return;
    bookBuild();
  }
  function deferBook(file) {
    var slot = document.createElement('div');
    slot.id = 'bkBookSlot';
    slot.className = 'bk-book-slot';
    slot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(slot);
    document.body.classList.add('has-live-book');
    hideOwnCounters();
    addLiveExtraRow();
    liftCurtain();          /* مفيش إطار بنستناه: الصفحة جاهزة من أول لحظة */
    bookBuild = function () {
      var s = document.getElementById('bkBookSlot');
      bookBuild = null;
      if (!s || liveFrame()) return;
      s.parentNode.replaceChild(makeBookFrame(file), s);
    };
    try {
      new MutationObserver(maybeBook).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-dtab'] });
    } catch (e) {}
    /* شاشة المادة بتتقفل بتغيير كلاس البانل نفسه، مش كلاس الـbody دايمًا */
    var tries = 0;
    (function watchHome() {
      var home = document.getElementById('p-home');
      if (home) {
        if (!home.__bkWatched) {
          home.__bkWatched = 1;
          try { new MutationObserver(maybeBook).observe(home, { attributes: true, attributeFilter: ['class', 'style'] }); } catch (e) {}
        }
        maybeBook();
        return;
      }
      /* صفحة من غير شاشة رئيسية: الكتاب هو اللي على الشاشة من الأول */
      if (++tries > 25) { maybeBook(); return; }
      setTimeout(watchHome, 100);
    })();
    document.addEventListener('click', function () { setTimeout(maybeBook, 120); }, true);
  }

  function mountLiveBook() {
    var id = subjectId(), file = LIVE_BOOKS[id];
    if (!file || liveFrame() || document.getElementById('bkBookSlot')) return;
    if (canDeferBook()) { deferBook(file); return; }
    document.body.appendChild(makeBookFrame(file));
    document.body.classList.add('has-live-book');
    hideOwnCounters();
    addLiveExtraRow();
  }

  /* the shell used to paint in full before the book arrived; a curtain in the
     page's own HTML covers that gap and lifts the moment the book is in */
  function liftCurtain() {
    var c = document.getElementById('bkCurtain');
    if (!c) return;
    c.classList.add('off');
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 220);
  }

  function addLiveExtraRow() {
    var extra = LIVE_EXTRA[subjectId()];
    var d = document.getElementById('sideDrawer');
    if (!extra || !d || document.getElementById('sec-liveExtra')) return;
    var base = d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!base) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'drawer-item';
    b.id = 'sec-liveExtra';
    b.innerHTML = rowHtml('flask', extra.label);
    b.addEventListener('click', function () {
      var f = liveFrame();
      if (!f) return;
      var onQuestions = f.getAttribute('data-view') === 'questions';
      f.src = new URL('../books/live/' + (onQuestions ? LIVE_BOOKS[subjectId()] : extra.file), location.href).href;
      f.setAttribute('data-view', onQuestions ? 'book' : 'questions');
      b.innerHTML = onQuestions ? rowHtml('flask', extra.label) : rowHtml('book', extra.back);
      if (window.StudyAccount && window.StudyAccount.close) window.StudyAccount.close();
    });
    base.insertAdjacentElement('afterend', b);
  }

  /* ── the cluster becomes one docked bar at the bottom ──────────────── */
  function buildDock() {
    if (document.getElementById('bkDock')) return;
    var bar = document.querySelector('.ai-bar');
    var fm = document.getElementById('fmBtn');
    if (!bar && !fm) return;
    var src = [];
    if (bar) [].forEach.call(bar.querySelectorAll('button'), function (b) { src.push(b); });
    if (fm) src.push(fm);
    function pick(word) {
      for (var i = 0; i < src.length; i++) {
        if (src[i].textContent.replace(/\s+/g, '').indexOf(word) === 0) return src.splice(i, 1)[0];
      }
      return null;
    }
    var dock = document.createElement('div');
    dock.className = 'bk-dock';
    dock.id = 'bkDock';
    ['لخص', 'اسمع', 'اسأل', 'تركيز'].forEach(function (w) {
      var b = pick(w);
      if (b) dock.appendChild(b);
    });
    src.forEach(function (b) {                            // anything else keeps a home
      if (b.textContent.replace(/\s+/g, '').indexOf('ترجم') === 0) return;   // he does not want it
      dock.appendChild(b);
    });
    document.body.appendChild(dock);
    document.body.classList.add('has-dock');
    if (bar) bar.style.display = 'none';
  }

  /* ── the header's dialogue button and its player ─────────────────────
     Only on a subject that has per-page audio; the button is disabled on a
     page with no file rather than playing nothing. */
  var audioSizes = null, audioBtn = null, playerBar = null, audioEl = null, curPage = null, speedIdx = 0;
  var speeds = [1, 1.2, 1.5];

  function subject() {
    var m = /\/([a-z]+)\/(index\.html)?$/.exec(location.pathname);
    return m ? m[1] : (window.STUDY_SUBJECT || '');
  }
  function audioUrl(file) { return new URL('../books/audio/' + subject() + '/' + file, location.href).href; }
  function mp3For(page) {
    if (!audioSizes) return null;
    if (!audioSizes[String(page - 1)]) return null;
    return audioUrl(('00' + page).slice(-3) + '.mp3');
  }
  function pageNum() {
    if (typeof window.STUDY_PAGE === 'function') { try { var v = window.STUDY_PAGE(); if (v) return v; } catch (e) {} }
    var el = document.getElementById('pgPill');
    var m = el && /(\d+)/.exec(el.textContent);
    if (m) return +m[1];
    var inp = document.getElementById('pageInput');
    m = inp && /(\d+)/.exec(inp.value || '');
    if (m) return +m[1];
    var sel = document.getElementById('pageSelect');
    m = sel && /(\d+)/.exec(sel.value || '');
    if (m) return +m[1];
    return 1;
  }
  function fmt(sec) {
    if (!isFinite(sec)) return '00:00';
    var m = Math.floor(sec / 60).toString().padStart(2, '0');
    var s = Math.floor(sec % 60).toString().padStart(2, '0');
    return m + ':' + s;
  }
  function loadPageDialogue(pageNumber, audioSrc) {
    var lab = document.getElementById('dialoguePageLabel');
    if (lab) lab.textContent = 'حوار صوتي • ص ' + pageNumber;
    if (audioEl && audioSrc) audioEl.src = audioSrc;
    var seek = document.getElementById('audioSeekBar');
    if (seek) seek.value = 0;
    var t = document.getElementById('audioTimeDisplay');
    if (t) t.textContent = '00:00 / 00:00';
  }
  window.loadPageDialogue = loadPageDialogue;

  function closePlayer() {
    if (audioEl) { try { audioEl.pause(); } catch (e) {} }
    if (playerBar) playerBar.hidden = true;
    if (audioBtn) audioBtn.classList.remove('playing');
  }

  function buildPlayer() {
    if (playerBar) return;
    playerBar = document.createElement('div');
    playerBar.className = 'dialogue-player-bar';
    playerBar.id = 'dialoguePlayerBar';
    playerBar.hidden = true;
    playerBar.innerHTML =
      '<div class="player-top-info">' +
        '<span class="hosts-badge">🎧 <span id="dialoguePageLabel">حوار صوتي • ص 1</span></span>' +
        '<span class="audio-time" id="audioTimeDisplay" dir="ltr">00:00 / 00:00</span>' +
        '<button type="button" class="close-player-btn" id="closeDialogueBtn" aria-label="إغلاق">✕</button>' +
      '</div>' +
      '<div class="player-controls-row" dir="ltr">' +
        '<button type="button" class="play-circle-btn" id="playPauseDialogueBtn">▶</button>' +
        '<button type="button" class="speed-pill-btn" id="speedDialogueBtn">1x</button>' +
        '<input class="audio-seek-bar" id="audioSeekBar" type="range" min="0" max="100" value="0" step="0.1" aria-label="التقدم">' +
      '</div>' +
      '<audio id="pageDialogueAudio" preload="none"></audio>';
    document.body.appendChild(playerBar);
    audioEl = document.getElementById('pageDialogueAudio');

    document.getElementById('closeDialogueBtn').addEventListener('click', closePlayer);
    document.getElementById('playPauseDialogueBtn').addEventListener('click', function () {
      var b = document.getElementById('playPauseDialogueBtn');
      if (audioEl.paused) {
        audioEl.play();
        b.textContent = '⏸';
        if (audioBtn) audioBtn.classList.add('playing');
      } else {
        audioEl.pause();
        b.textContent = '▶';
        if (audioBtn) audioBtn.classList.remove('playing');
      }
    });
    document.getElementById('speedDialogueBtn').addEventListener('click', function () {
      speedIdx = (speedIdx + 1) % speeds.length;
      audioEl.playbackRate = speeds[speedIdx];
      this.textContent = speeds[speedIdx] + 'x';
    });
    audioEl.addEventListener('timeupdate', function () {
      if (audioEl.duration) {
        document.getElementById('audioSeekBar').value = (audioEl.currentTime / audioEl.duration) * 100;
        document.getElementById('audioTimeDisplay').textContent = fmt(audioEl.currentTime) + ' / ' + fmt(audioEl.duration);
      }
    });
    document.getElementById('audioSeekBar').addEventListener('input', function () {
      if (audioEl.duration) audioEl.currentTime = (this.value / 100) * audioEl.duration;
    });
  }

  function syncAudioPage() {
    if (!audioBtn) return;
    var p = pageNum();
    if (p === curPage) return;
    curPage = p;
    var src = mp3For(p);
    if (!src) {
      audioBtn.disabled = true;
      audioBtn.setAttribute('aria-disabled', 'true');
      audioBtn.title = 'مفيش حوار صوتي للصفحة دي';
      if (playerBar && !playerBar.hidden) closePlayer();
      return;
    }
    audioBtn.disabled = false;
    audioBtn.removeAttribute('aria-disabled');
    audioBtn.title = 'الحوار الصوتي';
    loadPageDialogue(p, src);
  }

  function buildAudio() {
    var hdr = document.querySelector('.bk-header');
    if (!hdr) return;
    audioBtn = document.createElement('button');
    audioBtn.type = 'button';
    audioBtn.id = 'audioDialogueBtn';
    audioBtn.className = 'header-audio-btn';
    audioBtn.setAttribute('aria-label', 'الحوار الصوتي');
    audioBtn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v6H5a1 1 0 0 1-1-1z"/><path d="M20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg>';
    /* the circle and the account sit together at the far left */
    var acct = hdr.querySelector('[data-study-account]');
    if (acct) {
      var left = document.createElement('div');
      left.className = 'bk-left';
      acct.parentNode.insertBefore(left, acct);
      left.appendChild(audioBtn);
      left.appendChild(acct);
    } else {
      hdr.appendChild(audioBtn);
    }
    buildPlayer();
    audioBtn.addEventListener('click', function () {
      playerBar.hidden = false;
      audioBtn.classList.add('playing');
      try { audioEl.play(); } catch (e) {}
      document.getElementById('playPauseDialogueBtn').textContent = '⏸';
    });
    syncAudioPage();
    setInterval(syncAudioPage, 400);
  }

  function loadAudioManifest() {
    var url = new URL('../books/audio/' + subject() + '/sizes.json', location.href).href;
    fetch(url, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('no audio');
      return r.json();
    }).then(function (j) {
      if (!j || !Object.keys(j).length) return;
      audioSizes = j;
      buildAudio();
    }).catch(function () { /* this subject has no per-page audio: no button */ });
  }

  /* the text must be able to scroll clear of the floating controls: the pill,
     the assistant, the word tools, the zoom pair. Their positions are his;
     only the reading column's bottom padding moves. */
  function reallyVisible(el) {
    for (var p = el; p && p.nodeType === 1; p = p.parentElement) {
      var c = getComputedStyle(p);
      if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) === 0) return false;
      if (p === document.body) break;
    }
    return true;
  }

  function paintedTop(el) {
    if (!el || el.hidden) return null;
    if (!reallyVisible(el)) return null;
    var cs = getComputedStyle(el);
    var b = el.getBoundingClientRect();
    if (b.width < 4 || b.height < 4) return null;
    /* only the controls that sit near the bottom block the end of the text;
       the assistant's circle floats mid-edge and the text scrolls past it */
    if (b.bottom < window.innerHeight - 240) return null;
    var bg = cs.backgroundColor;
    var painted = bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)';
    if (painted && b.height <= 220) return b.top;
    var best = null;
    for (var i = 0; i < el.children.length; i++) {
      var t = paintedTop(el.children[i]);
      if (t !== null && (best === null || t < best)) best = t;
    }
    return best;
  }

  function padClearOfFloats() {
    var host = document.querySelector('#bookWrap') || document.querySelector('#bookPage') ||
               document.querySelector('#bookViewport') || document.querySelector('#wrap');
    if (!host) return;
    var vh = window.innerHeight, top = vh;
    var sels = ['.ai-bar', '.asst', '.pz', '.seltool', '#fmBtn', '.adobe-scrub', '.sa-fab',
                '#backToShelvesBtn', '.foot-nav', '.page-foot-nav', '#audioBar'];
    for (var i = 0; i < sels.length; i++) {
      var els = document.querySelectorAll(sels[i]);
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (getComputedStyle(el).position !== 'fixed') continue;
        var t = paintedTop(el);
        if (t !== null && t < vh && t > vh * 0.4 && t < top) top = t;
      }
    }
    var need = Math.max(0, Math.min(300, Math.round(vh - top) + 24));
    if (need > 0) host.style.paddingBottom = need + 'px';
  }
  /* ── the S circle is the page switch ─────────────────────────────────
     A book page shows either its image or its text. That used to be a strip
     above the page; it is the header's avatar now: a tap flips the view, a
     long press still opens the account drawer. Pages without a text layer
     keep the avatar as it was. */
  var VIEW_WORD = { img: 'وضع الصورة', txt: 'وضع النص' };

  /* some subjects carry their page as authored study text and keep the real
     page in a full-screen «الكتاب الأصلي» overlay: there the same tap flips
     between that text and the real page, and nothing authored is replaced. */
  function origOverlay() { return document.getElementById('origOv'); }
  function overlayOpen() {
    var o = origOverlay();
    return !!o && getComputedStyle(o).display !== 'none';
  }
  function canFlip() {
    return typeof window.__setBookView === 'function' || !!origOverlay();
  }

  function flipView() {
    if (typeof window.__setBookView === 'function') {
      var now = (typeof window.__bookView === 'function') ? window.__bookView() : 'img';
      var next = now === 'txt' ? 'img' : 'txt';
      window.__setBookView(next, true);
      if (typeof window.toast === 'function') window.toast(VIEW_WORD[next]);
      return true;
    }
    if (!origOverlay()) return false;
    if (overlayOpen()) {
      var close = document.getElementById('origClose');
      if (close) close.click(); else origOverlay().style.display = 'none';
      if (typeof window.toast === 'function') window.toast(VIEW_WORD.txt);
      return true;
    }
    var open = document.getElementById('origBookBtn');
    if (!open) return false;
    open.click();
    if (typeof window.toast === 'function') window.toast(VIEW_WORD.img);
    return true;
  }

  function labelAvatar() { /* the circle opens the drawer; the view switch is a drawer row */ }

  function bindAvatarSwitch() {
    var HOLD = 500, timer = null, held = false;
    function hit(e) {
      var b = e.target && e.target.closest ? e.target.closest('#profileBtn') : null;
      return (b && canFlip()) ? b : null;
    }
    function clear() { clearTimeout(timer); timer = null; }
    document.addEventListener('pointerdown', function (e) {
      if (!hit(e)) return;
      held = false;
      clear();
      timer = setTimeout(function () {
        held = true;
        if (window.StudyAccount && window.StudyAccount.open) window.StudyAccount.open();
        setTimeout(function () { held = false; }, 900);   /* a press that opens the drawer must not eat the next tap */
      }, HOLD);
    }, true);
    ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, clear, true);
    });
    document.addEventListener('click', function (e) {
      if (!hit(e)) return;
      clear();
      e.preventDefault();
      e.stopPropagation();          /* the avatar's own drawer listener must not also run */
      if (held) { held = false; return; }
      flipView();
    }, true);
    labelAvatar();
    setTimeout(labelAvatar, 1200);   /* the account script paints the avatar a moment later */
  }

  /* what the drawer's «صورة / نص» row shows: which of the two is on screen */
  function bookView() {
    if (typeof window.__bookView === 'function') return window.__bookView();
    return overlayOpen() ? 'img' : 'txt';
  }

  function subjectId() {
    var m = /\/([a-z]+)\/(index\.html)?$/.exec(location.pathname);
    return m ? m[1] : '';
  }

  /* the order he asked for: «رفوف الكتب», then the account block, then the book
     link under it. The account block lives further down the drawer by default,
     so it is moved up here once its rows exist. */
  function orderDrawer() {
    var d = document.getElementById('sideDrawer');
    if (!d) return;
    var prof = d.querySelector('.drawer-profile');
    if (!prof) return;
    var first = null, rows = d.querySelectorAll('.drawer-item');
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === 'bookOnDriveRow') continue;
      first = rows[i]; break;
    }
    if (!first) return;
    if (first.nextElementSibling !== prof) first.insertAdjacentElement('afterend', prof);
  }


  /* the subject's sections, the way الصوتيات has them: a section appears only
     when that subject's own material has it and the page already has the view */
  /* emoji showed as empty boxes on the owner's phone, so the rows carry line icons */
  var ROW_ICO = {
    book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.1c2.6-1 5.2-1 7 0v13.3c-1.8-1-4.4-1-7 0z"/><path d="M20 5.1c-2.6-1-5.2-1-7 0v13.3c1.8-1 4.4-1 7 0z"/></svg>',
    index: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.6L12 5l9 4.6-9 4.6z"/><path d="M6.6 11.7v4.1c0 1.6 2.4 2.7 5.4 2.7s5.4-1.1 5.4-2.7v-4.1"/></svg>',
    flask: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.6h6"/><path d="M10 3.6v5.2L5.7 17a1.6 1.6 0 0 0 1.4 2.4h9.8a1.6 1.6 0 0 0 1.4-2.4L14 8.8V3.6"/></svg>'
  };
  function rowHtml(ico, label) { return ROW_ICO[ico] + '<span>' + label + '</span>'; }
  var SECTIONS = {
    drama: [['الكتاب', 'book'], ['نظام التعلم', 'index']],
    criticism: [['الكتاب', 'book']],
    listening: [['الكتاب', 'book'], ['نظام التعلم', 'index']],
    skills: [['الكتاب', 'book'], ['نظام التعلم', 'index']],
    translation: [['الكتاب', 'book']],
    essay: [['الكتاب', 'book']]
  };

  /* المفردات: أدوات المساعد بتتشال من صفحة الكتاب، فالمكتبة بتتفتح من هنا */
  function addVocabRow() {
    var d = document.getElementById('sideDrawer');
    if (!d || document.getElementById('sec-vocab')) return;
    if (!(window.StudyAssistant && typeof window.StudyAssistant.vocab === 'function')) return;
    var anchor = document.getElementById('sec-index') || document.getElementById('sec-book');
    var prof = d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!anchor && !prof) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'drawer-item';
    b.id = 'sec-vocab';
    b.innerHTML = rowHtml('index', 'المفردات');
    b.addEventListener('click', function () {
      if (window.StudyAccount && window.StudyAccount.close) window.StudyAccount.close();
      var dd = document.getElementById('sideDrawer');
      if (dd && dd.classList.contains('open')) {
        var back = document.querySelector('.drawer-backdrop');
        if (back) back.click();
      }
      setTimeout(function () { try { window.StudyAssistant.vocab(); } catch (e) {} }, 200);
    });
    if (anchor) anchor.insertAdjacentElement('afterend', b);
    else prof.insertAdjacentElement('afterend', b);
  }

  /* شرح الترجمة: أربع صفحات قديمة بقت قسم لوحدها جوه الكتاب، وشريط الكتاب
     مخفي في الشل، فبنفتحها من صف في الدروج */
  function addSharhRow() {
    var d = document.getElementById('sideDrawer');
    if (!d || document.getElementById('sec-sharh')) return;
    var f = liveFrame();
    var has = false;
    try { has = !!(f && f.contentDocument && f.contentDocument.getElementById('sharhBtn')); } catch (e) { has = false; }
    if (!has) return;
    var base = document.getElementById('sec-vocab') || document.getElementById('sec-book') || document.getElementById('sec-index') ||
               d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!base) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'drawer-item';
    b.id = 'sec-sharh';
    b.innerHTML = rowHtml('book', 'شرح');
    b.addEventListener('click', function () {
      if (window.StudyAccount && window.StudyAccount.close) window.StudyAccount.close();
      var dd = document.getElementById('sideDrawer');
      if (dd && dd.classList.contains('open')) {
        var back = document.querySelector('.drawer-backdrop');
        if (back) back.click();
      }
      setTimeout(function () {
        try {
          var fr = liveFrame();
          var btn = fr && fr.contentDocument && fr.contentDocument.getElementById('sharhBtn');
          if (btn) btn.click();
        } catch (e) {}
      }, 220);
    });
    base.insertAdjacentElement('afterend', b);
  }

  /* قسم الأسئلة: زرار الصفحة مستخبي في شريط مخفي، فبنحط له صف في الدروج
     يفتحه ويقفله (وبيسيب مكان الإطار وقت ما هو مفتوح) */
  function addQuestionsRow() {
    var d = document.getElementById('sideDrawer');
    if (!d || document.getElementById('sec-questions')) return;
    if (!document.getElementById('questionsBtn')) return;
    var base = document.getElementById('sec-sharh') || document.getElementById('sec-vocab') ||
               document.getElementById('sec-book') || document.getElementById('sec-index') ||
               d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!base) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'drawer-item';
    b.id = 'sec-questions';
    b.innerHTML = rowHtml('flask', 'الأسئلة');
    b.addEventListener('click', function () {
      if (window.StudyAccount && window.StudyAccount.close) window.StudyAccount.close();
      var dd = document.getElementById('sideDrawer');
      if (dd && dd.classList.contains('open')) {
        var back = document.querySelector('.drawer-backdrop');
        if (back) back.click();
      }
      setTimeout(function () {
        try {
          if (document.body.classList.contains('bk-in-section')) window.BookChrome.closeSection();
          else window.BookChrome.openSection('questionsBtn');
        } catch (e) {}
      }, 220);
    });
    base.insertAdjacentElement('afterend', b);
  }

  function drawerRowByText(word) {
    var d = document.getElementById('sideDrawer');
    if (!d) return null;
    var rows = d.querySelectorAll('.drawer-item');
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === 'bookOnDriveRow' || rows[i].id.indexOf('sec-') === 0) continue;
      if (rows[i].textContent.indexOf(word) >= 0) return rows[i];
    }
    return null;
  }

  /* the rows stand on the page's own study tools; the old drawer rows that used
     to carry them are gone with the old content */
  function sectionTarget(act) {
    if (act === 'book') return typeof window.go === 'function' || !!document.querySelector('.nav [data-tab="book"]');
    var t = window.STUDY_TOOLS;
    return !!(t && typeof t[act] === 'function');
  }

  function runSection(act) {
    if (act === 'book') {
      if (typeof window.go === 'function') { window.go('book'); return; }
      var b = document.querySelector('.nav [data-tab="book"]');
      if (b) b.click();
      return;
    }
    var t = window.STUDY_TOOLS;
    if (t && typeof t[act] === 'function') { try { t[act](); } catch (e) {} }
  }

  function addSectionRows() {
    var list = SECTIONS[subjectId()];
    var d = document.getElementById('sideDrawer');
    if (!list || !d) return;
    var base = d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!base) return;
    var prev = base;
    for (var i = 0; i < list.length; i++) {
      var label = list[i][0], act = list[i][1];
      var id = 'sec-' + act;
      if (document.getElementById(id)) { prev = document.getElementById(id); continue; }
      if (!sectionTarget(act)) continue;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'drawer-item';
      b.id = id;
      b.innerHTML = rowHtml(act === 'index' ? 'index' : 'book', label);
      b.setAttribute('data-act', act);
      b.addEventListener('click', function (ev) {
        var a = ev.currentTarget.getAttribute('data-act');
        if (window.StudyAccount && window.StudyAccount.close) window.StudyAccount.close();
        setTimeout(function () { runSection(a); }, 180);
      });
      prev.insertAdjacentElement('afterend', b);
      prev = b;
    }
  }

  /* the old study rows are now inside the sections: hide them, keep their
     handlers so the section rows still drive them */
  function hideOldStudyRows() {
    var words = ['الأسئلة', 'الفهرس', 'امتحن'];
    for (var i = 0; i < words.length; i++) {
      var row = drawerRowByText(words[i]);
      if (row) row.style.display = 'none';
    }
  }

  /* contact rows in the drawer, opening in a new tab */
  /* the real marks, in their own colours: Instagram's gradient camera and
     WhatsApp's green handset, on the same 28px badge so the two rows match */
  var IG_PATH = 'M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63c-.79.3-1.46.72-2.12 1.38C1.36 2.68.94 3.35.63 4.14.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.3.79.72 1.46 1.38 2.12.66.66 1.33 1.08 2.12 1.38.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56.79-.3 1.46-.72 2.12-1.38.66-.66 1.08-1.33 1.38-2.12.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91-.3-.79-.72-1.46-1.38-2.12C21.32 1.36 20.65.94 19.86.63 19.1.33 18.22.13 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.85-10.4a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z';
  var WA_PATH = 'M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.004c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01zm-7.01 15.24h-.003a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23a8.2 8.2 0 0 1 8.23 8.24c0 4.54-3.7 8.23-8.24 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z';
  var CONTACTS = [
    { id: 'instagram', label: 'انستجرام', href: 'https://www.instagram.com/salaheldein.ahmed/', brand: 'ig', path: IG_PATH },
    { id: 'whatsapp', label: 'واتساب', href: 'https://wa.me/201024206263', brand: 'wa', path: WA_PATH }
  ];

  function addContactLinks() {
    var d = document.getElementById('sideDrawer');
    if (!d || document.getElementById('contactRow-instagram')) return;
    var last = d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!last) return;
    for (var i = 0; i < CONTACTS.length; i++) {
      var c = CONTACTS[i];
      if (!c.href) continue;
      var a = document.createElement('a');
      a.className = 'drawer-item';
      a.id = 'contactRow-' + c.id;
      a.href = c.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.style.textDecoration = 'none';
      a.classList.add('contact-row');
      a.innerHTML = '<span class="contact-brand ' + c.brand + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="' + c.path + '"/></svg></span>' +
        '<span class="contact-label">' + c.label + '</span>' +
        '<span class="contact-arrow" aria-hidden="true">\u2197</span>';
      a.setAttribute('aria-label', c.label + ' — يفتح في تاب جديد');
      last.insertAdjacentElement('afterend', a);
      last = a;
    }
  }

  /* a tap on the page itself is focus: every piece of chrome fades out and the
     page takes the screen; another tap brings it back. Selection, scrolling,
     links and the page's own word taps are left alone. */
  var tapStart = null;
  function isChrome(el) {
    return !!(el.closest && el.closest('.bk-header,.bk-dock,.back-shelves-fab,#openAiBtn,.sa-fab,#sideDrawer,.drawer-backdrop,.dialogue-player-bar'));
  }
  function isInteractive(el) {
    return !!(el.closest && el.closest('a,button,input,select,textarea,label,[contenteditable],[role=button],[role=link],[data-word],.w,.word,.st-word,.hl,.word-popover,#wordToast,.seltool'));
  }
  function hasSelection() {
    try { var sel = window.getSelection(); return !!(sel && String(sel).length); } catch (e) { return false; }
  }
  function popoverOpen() {
    var ids = ['wordPopover', 'wordToast', 'selTool', 'wpop'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && (el.classList.contains('on') || el.classList.contains('show') || getComputedStyle(el).display === 'block')) return true;
    }
    return false;
  }
  function bindFocus() {
    var host = document.querySelector('#bookViewport') || document.querySelector('#bookWrap') || document.querySelector('#wrap');
    if (!host) return;
    host.addEventListener('pointerdown', function (e) { tapStart = { x: e.clientX, y: e.clientY }; }, true);
    host.addEventListener('click', function (e) {
      if (e.target === document.documentElement || isChrome(e.target) || isInteractive(e.target)) return;
      if (tapStart && (Math.abs(e.clientX - tapStart.x) > 8 || Math.abs(e.clientY - tapStart.y) > 8)) return;
      if (hasSelection() || popoverOpen()) return;
      toggleFocus();
    }, false);
  }

  /* ── focus hides both bars: ours and the book's own ───────────────────
     The book is his file, so nothing in it is edited: its top bar is hidden
     and the reading area that sat under it moves up, then both come back
     exactly as they were. */
  var frameTap = null;

  function toggleFocus() {
    var on = document.body.classList.toggle('bk-focus');
    focusFrame(on);
  }

  function frameDoc() {
    var f = liveFrame();
    if (!f) return null;
    try { return f.contentDocument || (f.contentWindow && f.contentWindow.document); } catch (e) { return null; }
  }

  function focusFrame(on) {
    var f = liveFrame(), d = frameDoc();
    if (!f || !d || !d.body) return;
    var win = f.contentWindow, doc = d;
    if (on) {
      if (doc.documentElement.getAttribute('data-bk-focus') === '1') return;
      var vw = doc.documentElement.clientWidth, all = doc.body.querySelectorAll('*');
      var bars = [], i, el, cs, r;
      for (i = 0; i < all.length; i++) {
        el = all[i]; cs = win.getComputedStyle(el); r = el.getBoundingClientRect();
        if (cs.position === 'fixed' && r.top <= 2 && r.height > 0 && r.height < 140 && r.width >= vw * 0.7) bars.push({ el: el, h: Math.round(r.height) });
      }
      if (!bars.length) return;
      var h = 0;
      for (i = 0; i < bars.length; i++) h = Math.max(h, bars[i].h);
      for (i = 0; i < bars.length; i++) {
        el = bars[i].el;
        el.setAttribute('data-bk-display', el.style.display || '');
        el.style.display = 'none';
      }
      for (i = 0; i < all.length; i++) {
        el = all[i]; cs = win.getComputedStyle(el);
        if (cs.position === 'fixed' && Math.abs(parseFloat(cs.top) - h) < 2) {
          el.setAttribute('data-bk-top', el.style.top || '');
          el.style.top = '0px';
        }
      }
      doc.documentElement.setAttribute('data-bk-focus', '1');
    } else {
      if (doc.documentElement.getAttribute('data-bk-focus') !== '1') return;
      var hid = doc.querySelectorAll('[data-bk-display]');
      for (var j = 0; j < hid.length; j++) { hid[j].style.display = hid[j].getAttribute('data-bk-display'); hid[j].removeAttribute('data-bk-display'); }
      var mv = doc.querySelectorAll('[data-bk-top]');
      for (j = 0; j < mv.length; j++) { mv[j].style.top = mv[j].getAttribute('data-bk-top'); mv[j].removeAttribute('data-bk-top'); }
      doc.documentElement.removeAttribute('data-bk-focus');
    }
  }

  /* the same tap works inside the book: a tap on the page, not on his controls */
  function bindFrameFocus(f) {
    var d = frameDoc();
    if (!d || d.__bkFocusBound) return;
    d.__bkFocusBound = true;
    d.addEventListener('pointerdown', function (e) { frameTap = { x: e.clientX, y: e.clientY }; }, true);
    d.addEventListener('click', function (e) {
      var t = e.target;
      /* his question bank is a view of its own: a tap there is his, never ours */
      var view = f && f.getAttribute ? f.getAttribute('data-view') : null;
      if (view && view !== 'book') return;
      if (t && t.closest && t.closest('.q-card,.q-cards-list,.q-bank,.quiz-card,.question-card,.questions-mode-page,.quizzes-mode-page')) return;
      if (frameTap && (Math.abs(e.clientX - frameTap.x) > 8 || Math.abs(e.clientY - frameTap.y) > 8)) return;
      if (t && t.closest && t.closest('button,a,input,select,textarea,label,[contenteditable="true"],[role="button"]')) return;
      /* his cards and tiles are clickable: a tap on one is his, not ours */
      for (var n = t, hops = 0; n && n.nodeType === 1 && hops < 4; n = n.parentElement, hops++) {
        if (d.defaultView.getComputedStyle(n).cursor === 'pointer') return;
      }
      var sel = d.getSelection && d.getSelection();
      if (sel && String(sel).length) return;
      toggleFocus();
    }, false);
  }

  window.BookChrome = {
    shelf: shelfUrl, go: goToBookshelves, reading: reading,
    openMenu: openMenuPanel, click: click, cycleLang: cycleLangMenu, langLabel: langLabel,
    pad: padClearOfFloats, dock: buildDock, focus: function (v) {
      document.body.classList.toggle('bk-focus', v === undefined ? undefined : !!v);
    },
    flip: flipView, view: bookView, canFlip: canFlip,
    section: sectionMode,
    /* قسم جوه الصفحة: بنسيب مكان الإطار، وبعدين بندوس زر القسم اللي في الصفحة */
    /* id ممكن يكون نص واحد أو لستة: بندوس أول زرار موجود فيها.
       وopts.after بيتنده بعد ما القسم يفتح (لو صاحب البانل عايز يحدد قسم داخلي) */
    openSection: function (id, opts) {
      var ids = Array.isArray(id) ? id : [id];
      sectionMode(true);
      var ok = false;
      for (var i = 0; i < ids.length && !ok; i++) ok = click(ids[i]);
      if (!ok) { sectionMode(false); return false; }
      if (opts && typeof opts.after === 'function') {
        setTimeout(function () { try { opts.after(); } catch (e) {} }, 120);
      }
      return true;
    },
    closeSection: function () { sectionMode(false); }
  };

  /* the floating +/− pair sat on top of the page text; pinch-zoom stays */
  function dropZoomPair() {
    var els = document.querySelectorAll('.pz');
    for (var i = 0; i < els.length; i++) els[i].parentNode.removeChild(els[i]);
  }

  /* nothing recorded plays on a book page: no header button, no player bar */
  function dropAudio() {
    var ids = ['audioDialogueBtn', 'audioBar', 'audioPlayerBar'];
    for (var i = 0; i < ids.length; i++) {
      var n = document.getElementById(ids[i]);
      if (n && n.parentNode) n.parentNode.removeChild(n);
    }
    var btns = document.querySelectorAll('.header-audio-btn, #audioBtn');
    for (var j = 0; j < btns.length; j++) {
      if (btns[j].parentNode) btns[j].parentNode.removeChild(btns[j]);
    }
  }

  /* الوضع الليلي lives in the S drawer only: the page's own settings sheet
     keeps its other rows, its theme row is gone. */
  function hideThemeRows() {
    var btns = document.querySelectorAll('#setModal [data-set="theme"]');
    for (var i = 0; i < btns.length; i++) {
      var row = btns[i].closest ? btns[i].closest('.set-row') : null;
      if (row) row.style.display = 'none';
    }
  }
  document.addEventListener('click', function () { setTimeout(hideThemeRows, 30); }, true);

  function boot() {
    build();
    hideThemeRows();
    buildDock();
    dropZoomPair();
    dropAudio();
    setTimeout(function () { addSectionRows(); addVocabRow(); addSharhRow(); addQuestionsRow(); }, 1000);
    setTimeout(function () { addSectionRows(); addVocabRow(); addSharhRow(); addQuestionsRow(); }, 2200);
    document.addEventListener('click', function () {
      setTimeout(orderDrawer, 120);
      setTimeout(function () { addSectionRows(); addVocabRow(); addSharhRow(); addQuestionsRow(); }, 150);
      setTimeout(function () { addSectionRows(); addVocabRow(); addSharhRow(); addQuestionsRow(); }, 700);
    }, true);
    /* the per-page recorded audio is off the book pages: he does not want it */
    // loadAudioManifest();
    bindFocus();
    stripAssistant();
    mountLiveBook();
    setTimeout(mountLiveBook, 900);
    setTimeout(liftCurtain, 6000);
    setTimeout(mountLiveBook, 2000);
    [80, 400, 1200, 2500].forEach(function (t) { setTimeout(stripAssistant, t); });
    setTimeout(function () { addContactLinks(); orderDrawer(); }, 600);
    setTimeout(orderDrawer, 1500);
    padClearOfFloats();
    window.addEventListener('resize', padClearOfFloats);
    window.addEventListener('orientationchange', function () { setTimeout(padClearOfFloats, 300); });
    setInterval(padClearOfFloats, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
