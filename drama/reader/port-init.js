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
      var root = node.getRootNode ? node.getRootNode() : null;
      if (root && root.host && root.host.id === 'readerHost') return true;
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

  function boot() {
    if (booted || !window.ReaderPort) return;
    booted = true;
    guardSelection();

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

    var pb = q('p-book');
    if (pb && pb.classList.contains('on')) show(cur());
  }

  if (window.ReaderPort) boot();
  else window.addEventListener('load', boot);
})();
