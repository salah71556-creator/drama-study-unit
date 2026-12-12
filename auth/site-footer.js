/* the quiet line at the foot of every page: whose site this is, taken from the
   signed-in Google account rather than typed in by hand */
(function () {
  "use strict";
  function name() {
    try {
      var s = window.StudySync && window.StudySync.status && window.StudySync.status();
      if (s && s.name) return s.name;
      if (s && s.email) return String(s.email).split("@")[0];
    } catch (e) {}
    return "";
  }
  function paint() {
    var f = document.getElementById("siteFooter");
    if (!f) {
      f = document.createElement("footer");
      f.id = "siteFooter";
      f.dir = "rtl";
      f.style.cssText = "text-align:center;padding:18px 16px 26px;font:700 11px/1.6 'Segoe UI',system-ui,-apple-system,'Noto Sans Arabic',Tahoma,sans-serif;color:#59626d;letter-spacing:.01em";
      document.body.appendChild(f);
    }
    var n = name();
    f.textContent = n ? "\u0635\u0646\u0639 \u0628\u0648\u0627\u0633\u0637\u0629 " + n : "\u0645\u0646\u0635\u0629 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629";
  }
  function start() {
    paint();
    var tries = 0;
    var t = setInterval(function () {
      paint();
      if (++tries > 20) clearInterval(t);
    }, 500);
    try {
      if (window.StudySync && window.StudySync.on) window.StudySync.on(paint);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
