/* The book pages' shared chrome: the «رفوف الكتب» pill, the way back to the
   shelf, and the two helpers the drawer rows need. One copy for all of them. */
(function () {
  'use strict';
  if (window.BookChrome) return;

  /* the site's own way back: the bar's ‹ المواد link pointed at the shelf folder */
  function shelfUrl() { return new URL('../', location.href).href; }
  function goToBookshelves() { location.href = shelfUrl(); }
  window.goToBookshelves = goToBookshelves;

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
    document.body.appendChild(btn);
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
        '<span class="audio-time" id="audioTimeDisplay">00:00 / 00:00</span>' +
        '<button type="button" class="close-player-btn" id="closeDialogueBtn" aria-label="إغلاق">✕</button>' +
      '</div>' +
      '<div class="player-controls-row">' +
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

  /* ── the subject's own book, on Drive ────────────────────────────────
     One clear link in the header of every subject page. It opens that
     subject's Drive folder (essay: the single merged file he reads) in a
     new tab, so every file the doctor gave is one tap away; nothing else
     about the page changes. */
  var BOOK_LINKS = {
    drama: 'https://drive.google.com/drive/folders/1rziuLN5mGE-J905V3Dqw9leBW2KhaG_f',
    criticism: 'https://drive.google.com/drive/folders/1sdSgVB0BkE-6v2_MqjCxV_KpYYLa5XnE',
    phonetics: 'https://drive.google.com/drive/folders/1mUnm5NJpLzazdnAVc8L04S6AGH0ckY8l',
    listening: 'https://drive.google.com/drive/folders/1yJ7V7H5kPeNXBTTNvmVV7BTJc9f5qHMd',
    skills: 'https://drive.google.com/drive/folders/1wmVfOdbNLjSueQsl-_4te9AwjDtDjMLV',
    translation: 'https://drive.google.com/drive/folders/1WeirA1qvy-JXCU9WpLfcy-c91XQyXwqN',
    essay: 'https://drive.google.com/file/d/1RnxoWE05cOYlH5D3YaG5UFEVQ7dF156r/view'
  };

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
    var link = document.getElementById('bookOnDriveRow');
    if (link && prof.nextElementSibling !== link) prof.insertAdjacentElement('afterend', link);
  }

  /* one row in the drawer, right under «رفوف الكتب», same shape as the others */
  function addDrawerLink() {
    var href = BOOK_LINKS[subjectId()];
    if (!href || document.getElementById('bookOnDriveRow')) return;
    var d = document.getElementById('sideDrawer');
    if (!d) return;
    var shelf = d.querySelector('.drawer-profile') || d.querySelector('.drawer-item');
    if (!shelf) return;
    var a = document.createElement('a');
    a.id = 'bookOnDriveRow';
    a.className = 'drawer-item';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.style.textDecoration = 'none';
    a.textContent = '\u{1F4D5} الكتاب على الدرايف \u2197';
    a.setAttribute('aria-label', 'كتاب المادة على الدرايف — يفتح في تاب جديد');
    /* the book opens for a signed-in account only; otherwise the same Google
       sign-in the site uses asks for it instead of the file */
    a.addEventListener('click', function (e) {
      var acc = window.StudyAccount;
      if (acc && acc.signedIn && acc.signedIn()) return;
      e.preventDefault();
      if (acc && acc.open) acc.open();
      if (acc && acc.signIn) acc.signIn();
    });
    shelf.insertAdjacentElement('afterend', a);
  }

  /* the subject's sections, the way الصوتيات has them: a section appears only
     when that subject's own material has it and the page already has the view */
  var SECTIONS = {
    drama: [['\u{1F4D6} الكتاب', 'book'], ['\u{1F393} نظام التعلم', 'index'], ['\u{1F9EA} المعمل', 'questions']],
    criticism: [['\u{1F4D6} الكتاب', 'book'], ['\u{1F9EA} المعمل', 'questions']],
    listening: [['\u{1F4D6} الكتاب', 'book'], ['\u{1F393} نظام التعلم', 'index'], ['\u{1F9EA} المعمل', 'questions']],
    skills: [['\u{1F4D6} الكتاب', 'book'], ['\u{1F393} نظام التعلم', 'index'], ['\u{1F9EA} المعمل', 'questions']],
    translation: [['\u{1F4D6} الكتاب', 'book']],
    essay: [['\u{1F4D6} الكتاب', 'book'], ['\u{1F9EA} المعمل', 'questions']]
  };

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

  function sectionTarget(act) {
    if (act === 'book') return typeof window.go === 'function' || !!document.querySelector('.nav [data-tab="book"]');
    return !!drawerRowByText(act === 'index' ? 'الفهرس' : 'الأسئلة');
  }

  function runSection(act) {
    if (act === 'book') {
      if (typeof window.go === 'function') { window.go('book'); return; }
      var b = document.querySelector('.nav [data-tab="book"]');
      if (b) b.click();
      return;
    }
    var row = drawerRowByText(act === 'index' ? 'الفهرس' : 'الأسئلة');
    if (row) row.click();
  }

  function addSectionRows() {
    var list = SECTIONS[subjectId()];
    var d = document.getElementById('sideDrawer');
    if (!list || !d) return;
    var base = document.getElementById('bookOnDriveRow') || d.querySelector('.drawer-item');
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
      b.textContent = label;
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
  var CONTACTS = [
    { id: 'instagram', label: '\u{1F4F7} انستجرام', href: 'https://www.instagram.com/salaheldein.ahmed/' },
    { id: 'whatsapp', label: '\u{1F4AC} واتساب', href: 'https://wa.me/201024206263' }
  ];

  function addContactLinks() {
    var d = document.getElementById('sideDrawer');
    if (!d || document.getElementById('contactRow-instagram')) return;
    var last = document.getElementById('bookOnDriveRow') || d.querySelector('.drawer-item');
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
      a.textContent = c.label + ' \u2197';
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
    var ids = ['wordPopover', 'wordToast', 'selTool'];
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
      document.body.classList.toggle('bk-focus');
    }, false);
  }

  window.BookChrome = {
    shelf: shelfUrl, go: goToBookshelves, reading: reading,
    openMenu: openMenuPanel, click: click, cycleLang: cycleLangMenu, langLabel: langLabel,
    pad: padClearOfFloats, dock: buildDock, focus: function (v) {
      document.body.classList.toggle('bk-focus', v === undefined ? undefined : !!v);
    },
    flip: flipView, view: bookView, canFlip: canFlip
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
    addDrawerLink();
    setTimeout(addDrawerLink, 900);
    setTimeout(addSectionRows, 1000);
    setTimeout(addSectionRows, 2200);
    document.addEventListener('click', function () {
      setTimeout(function () { addDrawerLink(); orderDrawer(); }, 120);
      setTimeout(addDrawerLink, 600);
      setTimeout(addSectionRows, 150);
      setTimeout(addSectionRows, 700);
    }, true);
    /* the per-page recorded audio is off the book pages: he does not want it */
    // loadAudioManifest();
    bindFocus();
    stripAssistant();
    [80, 400, 1200, 2500].forEach(function (t) { setTimeout(stripAssistant, t); });
    setTimeout(function () { addDrawerLink(); addContactLinks(); orderDrawer(); }, 600);
    setTimeout(orderDrawer, 1500);
    padClearOfFloats();
    window.addEventListener('resize', padClearOfFloats);
    window.addEventListener('orientationchange', function () { setTimeout(padClearOfFloats, 300); });
    setInterval(padClearOfFloats, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
