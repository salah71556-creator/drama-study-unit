/* Reader port: the reading view owns #bookWrap; his app keeps its chrome, home, questions and review. */
(function () {
  var api = null, guard = false, booted = false;

  function q(id) { return document.getElementById(id); }
  function book() { return (typeof window.BOOK_PAGES !== 'undefined' && window.BOOK_PAGES) || null; }
  function cur() {
    var S = window.S;
    return (S && typeof S.page === 'number') ? S.page : 0;
  }
  function total() { var b = book(); return b ? b.length : 89; }

  /* Section gate: study-tools decides whether the next part is locked. */
  function gateBlocked(target) {
    try {
      return !!(window.StudyTools && window.StudyTools.blockMove && window.StudyTools.blockMove(target));
    } catch (e) { return false; }
  }

  function ensureHost() {
    var wrap = q('bookWrap');
    if (!wrap) return null;
    var h = q('readerHost');
    if (!h || h.parentNode !== wrap) {
      wrap.innerHTML = '';
      h = document.createElement('div');
      h.id = 'readerHost';
      wrap.appendChild(h);
    }
    return h;
  }

  function mountAt(idx) {
    var h = ensureHost();
    if (!h || !window.ReaderPort) return;
    if (api) { try { api.destroy(); } catch (e) {} api = null; }
    var S = window.S || {};
    api = window.ReaderPort.mount(h, {
      lang: S.lang || 'bi',
      storageKey: 'drama',
      page: idx + 1,
      onPageChange: function (p) {
        if (guard) return;
        if (gateBlocked(p - 1)) {
          guard = true;
          try { if (api) api.setPage(cur() + 1); } catch (e) {}
          guard = false;
          return;
        }
        guard = true;
        try {
          if (window.S) {
            S.page = Math.max(0, Math.min(total() - 1, p - 1));
            window.markPageRead(S.page);
            window.saveProgress();
            window.updatePill();
            window.updateHome();
          }
        } catch (e) {}
        guard = false;
      }
    });
  }

  // the reader owns its page once mounted; his pill and progress follow it
  function syncFromReader() {
    if (!api || !api.getPage) return;
    var p = api.getPage();
    if (!window.S || S.page === p - 1) return;
    try {
      S.page = Math.max(0, Math.min(total() - 1, p - 1));
      window.markPageRead(S.page);
      window.saveProgress();
      window.updatePill();
      window.updateHome();
    } catch (e) {}
  }

  function show(idx) {
    if (!window.ReaderPort) return;
    if (!api) mountAt(idx); else { try { api.setPage(idx + 1); } catch (e) { mountAt(idx); } }
    var sc = q('wrap');
    if (sc) sc.scrollTop = 0;
  }

  /* His own selection toolbar must not open on a selection inside the reader:
     it sends the text to his worker, which answers with a word-by-word gloss pile
     instead of the stored Arabic sentence. The reader brings its own toolbar. */
  function insideReader(sel) {
    try {
      if (!sel || !sel.rangeCount) return false;
      var node = sel.getRangeAt(0).commonAncestorContainer;
      var el = node.nodeType === 1 ? node : node.parentElement;
      if (el && el.closest && el.closest('#readerHost')) return true;
      // the reader lives in a shadow root: any shadow selection on this page is the reader's
      var root = node.getRootNode ? node.getRootNode() : null;
      if (root && root.host) return true;
      return false;
    } catch (e) {
      return false;
    }
  }

  function guardSelection() {
    var orig = window.isSelectionInAppContent;
    if (typeof orig !== 'function' || orig.__portWrapped) return;
    var wrapped = function (sel) {
      if (insideReader(sel)) {
        var t = document.getElementById('selTool');
        if (t) t.classList.remove('on');
        return false;
      }
      return orig.apply(this, arguments);
    };
    wrapped.__portWrapped = true;
    window.isSelectionInAppContent = wrapped;
  }

  /* His sentence translation falls back to joining per-word dictionary glosses with " / "
     when it finds no stored sentence: that is not a translation and must never be shown.
     For two words or more we answer from stored Arabic only, or say there is none. */
  function normText(v) {
    return String(v || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function collectPairs(node, out, depth) {
    if (!node || depth > 8 || out.length > 6000) return;
    if (Array.isArray(node)) {
      node.forEach(function (x) { collectPairs(x, out, depth + 1); });
      return;
    }
    if (typeof node !== 'object') return;
    // explicit pairs his summary data uses: ideaEn <-> idea, en <-> ar, textEn <-> textAr
    var named = [['ideaEn', 'idea'], ['ideaEn', 'ideaAr'], ['en', 'ar'], ['textEn', 'textAr'], ['meanEn', 'mean']];
    named.forEach(function (k) {
      if (typeof node[k[0]] === 'string' && typeof node[k[1]] === 'string' && /[\u0600-\u06FF]/.test(node[k[1]])) {
        out.push([node[k[0]], node[k[1]]]);
      }
    });
    Object.keys(node).forEach(function (k) {
      var v = node[k];
      if (v && typeof v === 'object') collectPairs(v, out, depth + 1);
      else if (typeof v === 'string' && /En$/.test(k)) {
        var base = k.slice(0, -2);
        var cands = [node[base], node[base + 'Ar'], node[base + 'AR']];
        for (var i = 0; i < cands.length; i++) {
          if (typeof cands[i] === 'string' && /[\u0600-\u06FF]/.test(cands[i])) { out.push([v, cands[i]]); break; }
        }
      }
    });
  }

  var PAIRS = null;
  function storedPairs() {
    if (PAIRS) return PAIRS;
    PAIRS = [];
    try { collectPairs(window.SUMMARY, PAIRS, 0); } catch (e) {}
    return PAIRS;
  }

  function guardSentenceTranslation() {
    var orig = window.translateSelectedEnglishText;
    if (typeof orig !== 'function' || orig.__portWrapped) return;
    var wrapped = function (raw, ctx) {
      var text = String(raw || '').replace(/\s+/g, ' ').trim();
      var words = text.split(' ').filter(Boolean);
      if (words.length < 2) {
        var one = orig.apply(this, arguments);
        if (typeof one === 'string' && one.indexOf(' / ') >= 0) one = one.split(' / ')[0].replace(/[.؛;]\s*$/, '').trim();
        return one;
      }
      var n = normText(text);
      var dict = window.PHRASE_DICT || {};
      if (n && Object.prototype.hasOwnProperty.call(dict, n)) return dict[n];
      var sent = window.SENTENCE_TRANSLATIONS || [];
      var i, sn;
      for (i = 0; i < sent.length; i++) {
        sn = normText(sent[i][0]);
        if (sn && n.indexOf(sn) >= 0 && sn.length / Math.max(1, n.length) >= 0.85) return sent[i][1];
      }
      for (i = 0; i < sent.length; i++) {
        sn = normText(sent[i][0]);
        if (sn && sn.indexOf(n) >= 0 && n.length / Math.max(1, sn.length) >= 0.85) return sent[i][1];
      }
      var pairs = storedPairs();
      for (i = 0; i < pairs.length; i++) {
        var en = normText(pairs[i][0]);
        if (!en) continue;
        if (en === n || (n.length >= 12 && en.indexOf(n) >= 0 && n.length / en.length >= 0.6) || (en.indexOf(n) >= 0 && en.length / n.length >= 0.85)) {
          return pairs[i][1];
        }
      }
      return 'مفيش ترجمة مخزّنة للجملة دي.';
    };
    wrapped.__portWrapped = true;
    window.translateSelectedEnglishText = wrapped;
  }

  /* His pill is the only page control left now that the strip is gone:
     tapping it opens a box that takes the number PRINTED on the page. */
  function pagePicker() {
    var pill = document.getElementById('pgPill');
    if (!pill || pill.__portPicker) return;
    pill.__portPicker = true;
    pill.style.cursor = 'pointer';
    pill.setAttribute('role', 'button');
    var box = null;

    function close() {
      if (box && box.parentNode) box.parentNode.removeChild(box);
      box = null;
      document.removeEventListener('pointerdown', onDoc, true);
    }

    function onDoc(e) {
      if (!box) return;
      if (box.contains(e.target) || e.target === pill) return;
      close();
    }

    function open() {
      if (box && !box.parentNode) box = null;
      if (box) { close(); return; }
      var cur = api && api.getPrinted ? api.getPrinted() : 1;
      box = document.createElement('div');
      box.id = 'portPagePick';
      box.style.cssText = 'position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:3000;' +
        'background:var(--pp);border:1.5px solid var(--gd);border-radius:14px;' +
        'box-shadow:0 10px 28px rgba(19,34,56,.24);padding:10px 12px;direction:rtl;' +
        'font:700 14px system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;color:var(--tx);min-width:210px';
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:8px';
      var lab = document.createElement('span');
      lab.textContent = 'روح لصفحة';
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'numeric';
      inp.setAttribute('aria-label', 'رقم الصفحة');
      inp.value = String(cur);
      inp.style.cssText = 'width:78px;text-align:center;font:800 15px system-ui;padding:6px 8px;' +
        'border:1px solid var(--bd);border-radius:9px;background:var(--bg);color:var(--tx);direction:ltr';
      var go = document.createElement('button');
      go.type = 'button';
      go.textContent = 'روح';
      go.style.cssText = 'background:var(--nv);color:#fbf8f1;border:0;border-radius:9px;padding:7px 14px;font:800 13px system-ui;cursor:pointer';
      var hint = document.createElement('div');
      hint.style.cssText = 'margin-top:7px;font:600 11.5px system-ui;color:var(--mu);min-height:14px';
      row.appendChild(lab); row.appendChild(inp); row.appendChild(go);
      box.appendChild(row); box.appendChild(hint);

      function submit() {
        var raw = String(inp.value || '').replace(/[^0-9]/g, '');
        var n = parseInt(raw, 10);
        if (!raw || isNaN(n)) { hint.textContent = 'اكتب رقم الصفحة.'; inp.focus(); return; }
        if (!api || !api.setPrinted) { hint.textContent = 'مش قادر أروح للصفحة دلوقتي.'; return; }
        if (api.setPrinted(n)) {
          syncFromReader();
          setTimeout(syncFromReader, 250);
          close();
          return;
        }
        hint.textContent = 'مفيش صفحة بالرقم ده في الكتاب.';
        inp.select();
      }

      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submit(); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); }
      });
      go.addEventListener('click', function (e) { e.preventDefault(); submit(); });

      document.body.appendChild(box);
      document.addEventListener('pointerdown', onDoc, true);
      setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 60);
    }

    pill.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      // no page on screen, no page box: outside the book tab the bar is decoration
      if (document.body.getAttribute('data-dtab') !== 'book') return;
      open();
    }, true);
  }

  /* One short Egyptian meaning per word, everywhere on the site.
     His own popover printed every merged sense joined with slashes. */
  var EG = {
    'characteristic': 'صفة بتميّزه',
    'characteristics': 'صفات بتميّزه',
    'drama': 'فن التمثيل اللي بيحكي حكاية على المسرح',
    'dramatic': 'درامي، فيه صراع وشد',
    'playwright': 'كاتب المسرحيات',
    'play': 'مسرحية',
    'plays': 'مسرحيات',
    'theatre': 'المسرح',
    'theater': 'المسرح',
    'comedy': 'كوميديا، مسرحية بتضحّك',
    'tragedy': 'تراجيديا، نهايتها حزينة',
    'plot': 'الأحداث اللي بتمشي ورا بعضها',
    'character': 'شخصية في المسرحية',
    'characters': 'شخصيات المسرحية',
    'action': 'الحركة والأفعال على المسرح',
    'imitation': 'محاكاة، تقليد للواقع',
    'audience': 'الجمهور',
    'stage': 'خشبة المسرح',
    'act': 'فصل من المسرحية',
    'scene': 'مشهد',
    'dialogue': 'حوار بين الشخصيات',
    'chorus': 'الجوقة اللي بتعلّق على الأحداث',
    'ritual': 'طقس',
    'performance': 'العرض',
    'actor': 'ممثل',
    'script': 'نص المسرحية',
    'theme': 'الفكرة الأساسية',
    'conflict': 'الصراع',
    'protagonist': 'البطل',
    'antagonist': 'اللي بيقف ضد البطل',
    'catharsis': 'التنفيس، الجمهور يفضّي مشاعره',
    'hamartia': 'الغلطة اللي بتوقّع البطل',
    'satire': 'نقد بالضحك',
    'farce': 'مسرحية هزلية مبالغ فيها',
    'melodrama': 'دراما مشاعرها مبالغ فيها',
    'soliloquy': 'مناجاة الشخصية لنفسها على المسرح',
    'monologue': 'كلام طويل لشخصية واحدة',
    'aside': 'كلام بيقوله الممثل للجمهور لوحده',
    'climax': 'لحظة الذروة',
    'denouement': 'الخاتمة اللي العقدة بتتحل فيها',
    'exposition': 'المقدمة اللي بتعرّفنا بالأحداث',
    'genre': 'نوع فني',
    'convention': 'اتفاق متعارف عليه في المسرح',
    'myth': 'أسطورة',
    'legend': 'حكاية قديمة مش مؤكدة',
    'realism': 'الواقعية',
    'naturalism': 'الطبيعية، الحياة زي ما هي',
    'symbolism': 'الرمزية',
    'absurd': 'اللامعقول',
    'epic': 'ملحمي',
    'essential': 'أساسي',
    'quality': 'صفة',
    'humour': 'روح الفكاهة',
    'humor': 'روح الفكاهة',
    'tragic': 'مأساوي',
    'comic': 'كوميدي',
    'irony': 'سخرية القدر',
    'structure': 'البناء',
    'unity': 'وحدة العمل الفني',
    'emotion': 'مشاعر',
    'passion': 'انفعال قوي',
    'moral': 'أخلاقي'
  };

  function normKey(v) {
    return String(v || '').toLowerCase().replace(/[^a-z]/g, '');
  }

  function oneMeaning(g) {
    var s = String(g || '');
    var line = s.split('\n')[0] || '';
    line = line.split(' / ')[0] || line;
    line = line.replace(/\([^)]*\)/g, ' ');
    line = line.replace(/\s+/g, ' ').trim();
    line = line.replace(/[.;؛]\s*$/, '').trim();
    return line;
  }

  function guardWordPopover() {
    try { window.__readerEg = EG; } catch (e) {}
    var orig = window.lookupWordInfo;
    if (typeof orig !== 'function' || orig.__portWrapped) return;
    var wrapped = function (raw) {
      var info = orig.apply(this, arguments);
      if (!info) return info;
      var key = normKey(raw) || normKey(info.word);
      var meaning = EG[key] || EG[normKey(info.word)] || oneMeaning(info.meaning);
      return { word: info.word, meaning: meaning, ctx: info.ctx };
    };
    wrapped.__portWrapped = true;
    window.lookupWordInfo = wrapped;
    // and the raw table, for any other path that reads it
    try {
      var table = window.DICT;
      if (table) {
        Object.keys(table).forEach(function (k) {
          if (Object.prototype.hasOwnProperty.call(EG, k)) table[k] = EG[k];
        });
      }
    } catch (e) {}
  }

  function boot() {
    if (booted || !window.ReaderPort) return;
    booted = true;
    guardSelection();
    guardSentenceTranslation();
    pagePicker();
    guardWordPopover();
    // the pill speaks printed page numbers, the way he does
    var origPill = window.updatePill;
    if (typeof origPill === 'function' && !origPill.__portWrapped) {
      var pillWrapped = function () {
        origPill.apply(this, arguments);
        try {
          if (!api || !api.getPrinted) return;
          var n = api.getPrinted();
          var el = document.getElementById('pgPill');
          if (el) el.innerHTML = ((window.S && S.lang === 'en') ? 'Page ' : 'صفحة ') + '<bdi dir="ltr">' + n + '</bdi>';
          var badge = document.getElementById('adobeBadge');
          if (badge) badge.innerHTML = '<bdi dir="ltr">' + n + '</bdi>';
        } catch (e) {}
      };
      pillWrapped.__portWrapped = true;
      window.updatePill = pillWrapped;
    }

    window.renderBook = function (targetPage) {
      var dest = (typeof targetPage === 'number') ? targetPage : cur();
      if (dest < 0) dest = 0;
      if (dest > total() - 1) dest = total() - 1;
      try {
        window.S.page = dest;
        window.markPageRead(dest);
        window.updatePill();
        window.updateHome();
      } catch (e) {}
      show(dest);
    };

    window.changePage = function (dir) {
      var np = cur() + dir;
      if (np < 0 || np > total() - 1) return;
      if (dir > 0 && gateBlocked(np)) return;
      try { window.closeWordPopover(); window.clearSelTool(); } catch (e) {}
      try {
        window.S.page = np;
        window.markPageRead(np);
        window.saveProgress();
        window.updatePill();
      } catch (e) {}
      var pb = q('p-book');
      if (pb && !pb.classList.contains('on')) { try { window.go('book'); } catch (e) {} }
      show(np);
    };

    window.cycleLang = function () {
      var o = ['bi', 'ar', 'en'];
      var S = window.S || {};
      S.lang = o[(o.indexOf(S.lang) + 1) % 3];
      try { window.saveSettings(); window.applyLang(); } catch (e) {}
      if (api) { try { api.setLang(S.lang); } catch (e) {} }
    };

    /* His reader chrome (language pill, page arrows, page box) belongs to the book tab only:
       on الرئيسية, الملخص, الأسئلة and المراجعة it is hidden, and it comes back as he left it. */
    function topBar(tab) {
      try { document.body.setAttribute('data-dtab', tab || 'home'); } catch (e) {}
    }
    var origGo = window.go;
    if (typeof origGo === 'function' && !origGo.__portWrapped) {
      var goWrapped = function (tab) {
        var r = origGo.apply(this, arguments);
        topBar(tab);
        return r;
      };
      goWrapped.__portWrapped = true;
      window.go = goWrapped;
    }
    var onPanel = document.querySelector('.panel.on');
    topBar(((onPanel && onPanel.id) || 'p-home').replace(/^p-/, ''));

    var pb = q('p-book');
    if (pb && pb.classList.contains('on')) show(cur());
  }

  if (window.ReaderPort) boot();
  else window.addEventListener('load', boot);
})();
