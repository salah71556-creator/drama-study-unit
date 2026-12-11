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
    host.classList.add('bk-menu-host');
    b.click();
    setTimeout(function () {
      document.addEventListener('click', function off(e) {
        if (host.contains(e.target)) return;
        host.classList.remove('bk-menu-host');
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

  window.BookChrome = {
    shelf: shelfUrl, go: goToBookshelves, reading: reading,
    openMenu: openMenuPanel, click: click, cycleLang: cycleLangMenu, langLabel: langLabel
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
