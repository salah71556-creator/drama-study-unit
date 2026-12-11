/* Study audio: one entry inside the assistant card on the book screen.
   Plays a two-voice Egyptian Arabic discussion of the open page, then shows page questions.
   Stored results come from books/pages/<book>/study.json; the worker is only a fallback. */
(function () {
  "use strict";

  var WORKER = "https://study-ai.salah-study.workers.dev";
  var CHUNK = 20;

  var book = (function () {
    var m = location.pathname.match(/\/(drama|criticism|phonetics)\//);
    return m ? m[1] : null;
  })();
  if (!book) return;

  var S = { page: -1, token: 0, audio: null, urls: [], chunks: null, idx: 0, playing: false, qsPage: -1, busy: false };
  var store = null, storeLoading = null;
  var ui = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function style() {
    if (document.getElementById("saPodStyle")) return;
    var s = el("style");
    s.id = "saPodStyle";
    s.textContent =
      ".sa-pod{margin:12px 0 2px;padding-top:10px;border-top:1px solid #e6ddcb}" +
      ".sa-pod-row{display:flex;gap:8px;flex-wrap:wrap}" +
      ".sa-pod-btn{font:inherit;font-size:.85em;padding:8px 14px;border-radius:999px;border:1px solid #d8cdb5;background:#f7f3ea;color:#1d2733;cursor:pointer;line-height:1.2}" +
      ".sa-pod-btn.on{background:#132238;color:#f7f3ea;border-color:#132238}" +
      ".sa-pod-btn[disabled]{opacity:.55;cursor:default}" +
      ".sa-pod-meta{margin-top:8px;font-size:.82em;color:#5d6b7a;line-height:1.6}" +
      ".sa-pod-bars{margin-top:8px;height:4px;border-radius:999px;background:#e9e2d3;overflow:hidden}" +
      ".sa-pod-fill{height:100%;width:0;background:#b8891e;transition:width .25s linear}" +
      ".sa-pod-qs{margin-top:10px}" +
      ".sa-pod-q{font-size:.88em;line-height:1.7;color:#1d2733;margin:0 0 8px;font-weight:700}" +
      ".sa-pod-o{display:block;width:100%;text-align:right;font:inherit;font-size:.85em;line-height:1.6;padding:8px 10px;margin:0 0 6px;border:1px solid #d8cdb5;border-radius:10px;background:#fffdf9;color:#1d2733;cursor:pointer}" +
      ".sa-pod-o.right{background:#eaf5ea;border-color:#9ec79e}" +
      ".sa-pod-o.wrong{background:#fbeceb;border-color:#dda6a1}" +
      ".sa-pod-why{margin:2px 0 12px;font-size:.82em;line-height:1.7;color:#5d6b7a}" +
      ".sa-pod-exam{margin-top:10px;padding:10px;border-radius:10px;background:#f2f5f8;border:1px solid #dbe3ea;font-size:.82em;line-height:1.7;color:#1d2733;direction:ltr;text-align:left}";
    document.head.appendChild(s);
  }

  function pageIndex() {
    try {
      if (typeof window.visiblePage === "function") return window.visiblePage();
      if (window.S && typeof window.S.page === "number") return window.S.page;
    } catch (e) {}
    return 0;
  }

  var texts = null, textsLoading = null;
  function loadTexts() {
    if (texts) return Promise.resolve(texts);
    if (textsLoading) return textsLoading;
    textsLoading = fetch("../books/pages/" + book + "/text.json", { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("text"); return r.json(); })
      .then(function (j) { texts = j; return j; })
      .catch(function () { textsLoading = null; texts = null; return null; });
    return textsLoading;
  }

  function domText(idx) {
    try {
      var nodes = document.querySelectorAll("#bookWrap .bk-page, .bk-page");
      var n = nodes[idx] || nodes[0];
      return n ? String(n.innerText || n.textContent || "").replace(/\s+/g, " ").trim() : "";
    } catch (e) { return ""; }
  }

  function pageText() {
    var idx = pageIndex();
    return loadTexts().then(function (list) {
      var t = String((list && list[idx]) || "").replace(/\s+/g, " ").trim();
      if (t.length >= 60) return t.slice(0, 12000);
      var d = domText(idx);
      return d.length >= 60 ? d.slice(0, 12000) : "";
    });
  }

  function loadStore() {
    if (store) return Promise.resolve(store);
    if (storeLoading) return storeLoading;
    storeLoading = fetch("../books/pages/" + book + "/study.json", { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("store"); return r.json(); })
      .then(function (j) { store = j || {}; return store; })
      .catch(function () { storeLoading = null; store = {}; return store; });
    return storeLoading;
  }

  function post(body) {
    return fetch(WORKER, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; });
    });
  }

  function errLine(e) {
    if (e === "limit_hour" || e === "limit_day" || e === "limit_global" || e === "gemini_quota") {
      return "الصوت مش جاهز للصفحة دي دلوقتي. جرّب تاني بعد شوية.";
    }
    if (e === "busy") return "الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.";
    return "حصلت مشكلة في تجهيز الصفحة دي. جرّب تاني.";
  }

  function meta(text) {
    if (!ui) return;
    ui.meta.textContent = text || "";
    ui.meta.hidden = !text;
  }

  function bar(pct) {
    if (!ui) return;
    ui.bars.hidden = !(pct > 0);
    ui.fill.style.width = Math.max(0, Math.min(100, pct)) + "%";
  }

  function reset() {
    S.token++;
    stopAudio();
    S.chunks = null; S.pending = null; S.idx = 0; S.playing = false; S.busy = false;
    if (!ui) return;
    ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629";
    ui.play.classList.remove("on");
    ui.qs.textContent = "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0635\u0641\u062d\u0629";
    meta("");
    bar(0);
    ui.qsOut.hidden = true;
    ui.qsOut.textContent = "";
  }

  function stopAudio() {
    if (S.audio) {
      try { S.audio.pause(); } catch (e) {}
      S.audio = null;
    }
    S.urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    S.urls = [];
  }

  function sync() {
    var idx = pageIndex();
    if (idx !== S.page) { S.page = idx; reset(); }
  }

  function getScript() {
    return loadStore().then(function (st) {
      var e = st && st[String(pageIndex())];
      if (e && e.podcast && e.podcast.turns && e.podcast.turns.length >= 4) return e.podcast;
      return pageText().then(function (text) {
        if (!text) return null;
        return post({ mode: "podcast", text: text }).then(function (r) {
          if (r.s === 200 && r.j && r.j.turns) return r.j;
          throw new Error(r.j && r.j.error ? r.j.error : "podcast");
        });
      });
    });
  }

  function chunkAudio(turns) {
    return post({ mode: "tts", turns: turns }).then(function (r) {
      if (r.s !== 200) throw new Error("tts");
      return r;
    });
  }

  function fetchChunk(i) {
    if (S.chunks && S.chunks[i] !== undefined) return Promise.resolve(S.chunks[i]);
    S.pending = S.pending || {};
    if (S.pending[i]) return S.pending[i];
    S.pending[i] = doFetchChunk(i);
    return S.pending[i];
  }

  function doFetchChunk(i) {
    var all = S.turns || [];
    var part = all.slice(i * CHUNK, i * CHUNK + CHUNK);
    if (!part.length) return Promise.resolve(null);
    function once() {
      return fetch(WORKER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "tts", turns: part })
      }).then(function (r) {
        if (r.status !== 200) throw new Error("tts" + r.status);
        return r.blob();
      });
    }
    return once().catch(function () {
      return new Promise(function (res) { window.setTimeout(res, 6000); }).then(once);
    }).then(function (blob) {
      S.chunks = S.chunks || {};
      S.chunks[i] = URL.createObjectURL(blob);
      S.urls.push(S.chunks[i]);
      return S.chunks[i];
    });
  }

  function playFrom(i, token) {
    if (token !== S.token) return;
    S.idx = i;
    var total = Math.ceil((S.turns || []).length / CHUNK);
    if (i >= total) {
      S.playing = false;
      if (ui) { ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629"; ui.play.classList.remove("on"); }
      meta("");
      bar(100);
      return;
    }
    meta("بجهّز الجزء " + (i + 1) + " من " + total + "\u2026");
    fetchChunk(i).then(function (url) {
      if (token !== S.token) return;
      if (!url) return;
      if (i + 1 < total) fetchChunk(i + 1).catch(function () {});
      var a = new Audio(url);
      S.audio = a;
      a.addEventListener("timeupdate", function () {
        if (!a.duration) return;
        bar(((i + a.currentTime / a.duration) / total) * 100);
      }, false);
      a.addEventListener("ended", function () { playFrom(i + 1, token); }, false);
      a.addEventListener("error", function () {
        meta("الصوت وقف. جرّب تاني.");
        S.playing = false;
        if (ui) { ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629"; ui.play.classList.remove("on"); }
      }, false);
      meta("شغال\u2026");
      a.play().catch(function () {
        meta("المتصفح منع التشغيل. دوس على الزرار تاني.");
        S.playing = false;
        if (ui) { ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629"; ui.play.classList.remove("on"); }
      });
    }).catch(function (e) {
      if (token !== S.token) return;
      var code = (e && e.message) || "";
      if (code === "tts429") meta("الصفحة دي لسه بيتجهز صوتها. الأسئلة شغالة عادي. جرّب تاني بعد شوية.");
      else meta("الصوت مش جاهز دلوقتي. جرّب تاني بعد شوية.");
      S.playing = false;
      if (ui) { ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629"; ui.play.classList.remove("on"); }
    });
  }

  function togglePlay() {
    sync();
    if (S.playing) {
      S.token++;
      stopAudio();
      S.playing = false;
      ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629";
      ui.play.classList.remove("on");
      meta("");
      return;
    }
    if (S.busy) return;
    if (!navigator.onLine) { meta("الصوت محتاج نت. الكتاب شغال عادي."); return; }
    S.busy = true;
    S.token++;
    var token = S.token;
    ui.play.disabled = true;
    meta("بجهّز الصفحة\u2026");
    getScript().then(function (script) {
      ui.play.disabled = false;
      if (token !== S.token) return;
      if (!script) { meta("الصفحة دي مفيهاش نص كفاية."); S.busy = false; return; }
      S.turns = script.turns;
      if (!S.chunks) S.chunks = {};
      if (S.idx >= Math.ceil(script.turns.length / CHUNK)) S.idx = 0;
      S.playing = true;
      S.busy = false;
      ui.play.textContent = "\u23f9 \u0648\u0642\u0651\u0641";
      ui.play.classList.add("on");
      playFrom(S.idx || 0, token);
    }).catch(function (e) {
      ui.play.disabled = false;
      S.busy = false;
      meta(errLine(e && e.message));
    });
  }

  function renderQs(out, data) {
    out.textContent = "";
    out.hidden = false;
    var qs = (data && data.questions) || [];
    if (!qs.length) {
      out.appendChild(el("div", "sa-pod-why", "مفيش أسئلة للصفحة دي دلوقتي. جرّب تاني بعد شوية."));
      return;
    }
    qs.forEach(function (q, qi) {
      out.appendChild(el("p", "sa-pod-q", (qi + 1) + ". " + q.q));
      var why = el("div", "sa-pod-why");
      why.hidden = true;
      var done = false;
      q.o.forEach(function (opt, oi) {
        var b = el("button", "sa-pod-o", opt);
        b.type = "button";
        b.addEventListener("click", function () {
          if (done) return;
          done = true;
          if (oi === q.c) {
            b.classList.add("right");
          } else {
            b.classList.add("wrong");
            var right = out.querySelectorAll(".sa-pod-o");
            Array.prototype.forEach.call(right, function (n) {
              if (n.textContent === q.o[q.c]) n.classList.add("right");
            });
          }
          why.textContent = q.why || "";
          why.hidden = !q.why;
        }, false);
        out.appendChild(b);
      });
      out.appendChild(why);
    });
    if (data.exam) {
      var ex = el("div", "sa-pod-exam", data.exam);
      out.appendChild(ex);
    }
  }

  function toggleQs() {
    sync();
    if (!ui.qsOut.hidden) { ui.qsOut.hidden = true; ui.qsOut.textContent = ""; return; }
    if (ui.qs.disabled) return;
    if (!navigator.onLine) { renderQs(ui.qsOut, null); return; }
    ui.qs.disabled = true;
    var token = S.token;
    var waiting = el("div", "sa-pod-why", "بجهّز أسئلة الصفحة\u2026");
    ui.qsOut.hidden = false;
    ui.qsOut.textContent = "";
    ui.qsOut.appendChild(waiting);
    loadStore().then(function (st) {
      var e = st && st[String(pageIndex())];
      if (e && e.questions && e.questions.questions && e.questions.questions.length) return e.questions;
      return pageText().then(function (text) {
        if (!text) throw new Error("empty");
        return post({ mode: "questions", text: text }).then(function (r) {
          if (r.s === 200 && r.j && r.j.questions) return r.j;
          throw new Error(r.j && r.j.error ? r.j.error : "questions");
        });
      });
    }).then(function (data) {
      ui.qs.disabled = false;
      if (token !== S.token) return;
      renderQs(ui.qsOut, data);
    }).catch(function (e) {
      ui.qs.disabled = false;
      if (token !== S.token) return;
      ui.qsOut.textContent = "";
      ui.qsOut.appendChild(el("div", "sa-pod-why", errLine(e && e.message)));
    });
  }

  function build(host) {
    style();
    var box = el("div", "sa-pod");
    box.setAttribute("data-no-word", "1");
    var row = el("div", "sa-pod-row");
    var bPlay = el("button", "sa-pod-btn", "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629");
    var bQs = el("button", "sa-pod-btn", "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0635\u0641\u062d\u0629");
    bPlay.type = "button"; bQs.type = "button";
    row.appendChild(bPlay); row.appendChild(bQs);
    var m = el("div", "sa-pod-meta"); m.hidden = true;
    var bars = el("div", "sa-pod-bars"); bars.hidden = true;
    var fill = el("div", "sa-pod-fill");
    bars.appendChild(fill);
    var qsOut = el("div", "sa-pod-qs"); qsOut.hidden = true;
    box.appendChild(row); box.appendChild(m); box.appendChild(bars); box.appendChild(qsOut);
    host.appendChild(box);
    ui = { box: box, play: bPlay, qs: bQs, meta: m, bars: bars, fill: fill, qsOut: qsOut };
    bPlay.addEventListener("click", togglePlay, false);
    bQs.addEventListener("click", toggleQs, false);
    S.page = pageIndex();
  }

  /* sits inside the assistant card, so there is still only one entry on the page */
  function place() {
    if (ui && ui.box && ui.box.parentNode) return true;
    var card = document.querySelector("#p-book .sa-wrap") || document.querySelector(".sa-wrap");
    if (!card) return false;
    build(card);
    return true;
  }

  function boot() {
    var tries = 0;
    (function again() {
      if (place()) return;
      if (++tries > 40) return;
      window.setTimeout(again, 300);
    })();
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest || !t.closest("[data-tab]")) return;
      window.setTimeout(place, 250);
      window.setTimeout(place, 900);
    }, true);
    window.addEventListener("scroll", function () { if (ui) sync(); }, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
