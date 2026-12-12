/* ══ قاعدة السحب الواحدة للموقع (INTERACTION.md §1) ══════════════════════
   السحب لليسار = اللي بعده، ولليمين = اللي قبله. الحد 58px والميل 1.45 في
   كل الكتب وكل الصفحات، ومفيش صفحة بتمشي بالعكس. */
(function () {
  'use strict';
  if (window.StudySwipe) return;
  var THRESH = 58, SLOPE = 1.45;
  function bind(el, o) {
    if (!el) return null;
    o = o || {};
    var th = o.threshold || THRESH, sl = o.slope || SLOPE;
    var sx = null, sy = 0;
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { sx = null; return; }
      if (o.guard && !o.guard(e)) { sx = null; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (sx === null || e.changedTouches.length !== 1) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) < th || Math.abs(dx) <= Math.abs(dy) * sl) return;
      if (o.guard && !o.guard(e)) return;
      if (dx < 0) { if (o.next) o.next(); }
      else if (o.prev) o.prev();
    }, { passive: true });
    return el;
  }
  /* مفيش تحديد نص: السحب بيقلّب صفحة، والتحديد بيختار كلام */
  function noSelection() {
    var s = window.getSelection && window.getSelection();
    return !(s && s.toString().trim().length > 0);
  }
  window.StudySwipe = { bind: bind, noSelection: noSelection, THRESH: THRESH, SLOPE: SLOPE };
})();
