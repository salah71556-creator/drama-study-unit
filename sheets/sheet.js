/* Study sheet renderer: JSON sheet -> HTML string. No dependencies. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SheetRender = api;
})(typeof self !== 'undefined' ? self : this, function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function en(word) { return '<b class="en" dir="ltr">' + esc(word) + '</b>'; }
  // *phrase* -> the same warm band the English words get (both languages)
  function md(text) {
    return esc(text).replace(/\*([^*]+)\*/g, '<span class="k">$1</span>');
  }
  function bdi(word) { return '<bdi dir="ltr">' + esc(word) + '</bdi>'; }

  function renderSheet(s) {
    var words = s.words.map(function (w) {
      var note = w.note ? ' <span class="w-note">(' + esc(w.note) + ')</span>' : '';
      var label = esc(w.en);
      if (w.stress && w.stress.length) {
        var out = '', last = 0;
        w.stress.forEach(function (r) {
          out += esc(w.en.slice(last, r[0])) +
                 '<span class="st">' + esc(w.en.slice(r[0], r[1])) + '</span>';
          last = r[1];
        });
        label = out + esc(w.en.slice(last));
      }
      return '<span class="w">' + label + '</span>' + note;
    }).join(', ');

    var diff = s.diff.map(function (d) {
      return '<li><span class="w-en" dir="ltr">' + esc(d.en) + '</span>' +
             '<span class="w-ar"><span class="colon">:</span> ' + md(d.ar) +
             (d.ex ? ' <span class="ex">(' + esc(d.ex) + ')</span>' : '') + '</span></li>';
    }).join('');

    var exam = s.exam.map(function (e) {
      return '<li>' + en(e.en) + ': ' + md(e.line) + '</li>';
    }).join('');

    var ztona = s.ztona.map(function (z) {
      return '<span class="pair">' + en(z.en) + '<span class="eq">=</span>' +
             '<span class="ar-w">' + esc(z.ar) + '</span></span>';
    }).join('');

    var theme = (s.groupLabel ? esc(s.groupLabel) + ': ' : '') + esc(s.theme);

    return '' +
      '<div class="wrap"><article class="sheet" dir="rtl">' +
        '<header class="grp">' +
          '<div class="grp-words">' +
            (s.groupNo ? '<span class="grp-no">' + esc(s.groupNo) + '.</span> ' : '') +
            words +
          '</div>' +
          '<div class="grp-theme">' + theme + '</div>' +
        '</header>' +

        '<section class="sec">' +
          '<h2><span class="dot">•</span>الموقف والمعنى بالبلدي:</h2>' +
          '<p class="sit">' + md(s.situation) + '</p>' +
        '</section>' +

        '<section class="sec">' +
          '<h2><span class="dot">•</span>' + esc(s.diffTitle || 'الفروق في الإيحاء') +
            ' <span class="en-label">(' + esc(s.diffEn || 'Connotations') + '):</span></h2>' +
          '<ul class="diff">' + diff + '</ul>' +
        '</section>' +

        '<section class="exam"><div class="exam-inner">' +
          '<h3>ULTRA-CONCISE EXAM Answer: <bdi class="hl">(إجابة الامتحان)</bdi></h3>' +
          '<ul class="ex">' + exam + '</ul>' +
          '<div class="ztona"><b>الزتونة:</b><div class="grid">' + ztona + '</div></div>' +
          (s.drill && s.drill.length ? '<div class="drill"><b>الإجابة في الدريل:</b> ' +
            s.drill.map(function (d) { return '<span class="d-item"><bdi dir="ltr">' + esc(d.q) + ') ' + esc(d.a) + '</bdi></span>'; }).join('<span class="d-sep">·</span>') +
            '</div>' : '') +
        '</div></section>' +

        (s.book ? '<div class="src">من ' + esc(s.book) +
          (s.bookPage ? '، صفحة ' + esc(s.bookPage) : '') +
          (s.srcNote ? ' — <bdi>' + esc(s.srcNote) + '</bdi>' : '') +
          '</div>' +
          '<div class="src">' + (s.footerNote || 'الكلمات زي ما الكتاب كتبها.') + '</div>' : '') +
      '</article></div>';
  }

  function pageHtml(s, cssHref) {
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(s.theme) + '</title>' +
      '<link rel="stylesheet" href="' + (cssHref || 'sheet.css') + '">' +
      '<script>window.addEventListener("load",function(){' +
        'var sh=document.querySelector(".sheet"),p=document.querySelector(".sit");' +
        'if(!sh||!p)return;' +
        'var y=p.getBoundingClientRect().top-sh.getBoundingClientRect().top-parseFloat(getComputedStyle(sh).paddingTop);' +
        'var pt=parseFloat(getComputedStyle(sh).getPropertyValue("--pitch"))||38;' +
        'var o=Math.round(y)%pt;' +
        'sh.style.backgroundPosition="0 0, 0 "+(o+33)+"px";' +
      '});</script>' +
      '</head><body>' + renderSheet(s) + '</body></html>';
  }

  return { renderSheet: renderSheet, pageHtml: pageHtml, esc: esc };
});
