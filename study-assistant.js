/* Study assistant: small contextual controls inside the page, never a floating button.
   Talks to the existing worker: POST {mode:"assistant", m, q, ctx} -> {text} | {error}. */
(function () {
  "use strict";
  var WORKER = "https://study-ai.salah-study.workers.dev";
  var subject = (function () {
    var m = location.pathname.match(/\/(drama|criticism|phonetics)\//);
    return m ? m[1] : null;
  })();

  var BOOK_LABELS = [
    "اشرح المقطع",
    "ترجم بأسلوب أبسط",
    "اديني مثالًا",
    "اسألني عنه",
    "اربطه بما قبله",
    "إيه المتوقع ييجي منه في الامتحان؟"
  ];
  var WRONG_LABELS = [
    "ليه إجابتي غلط؟",
    "إيه الفكرة اللي أنا ملخبط فيها؟",
    "اعمل لي سؤالًا مشابهًا",
    "رجعني للصفحة اللي فيها الإجابة",
    "اشرح الفرق بين اختياري والإجابة الصحيحة"
  ];
  var HOME_LABELS = ["اشرحلي الفكرة دي", "اديني مثال", "اسألني سؤال", "لخص النقطة دي"];

  var ctxCache = null;
  var ctxHost = null;
  var POD = { state: "idle", page: -1, token: 0, audio: null, urls: [], idx: 0, qs: null, qsPage: -1, promises: [], total: 0, failed: false, ui: null };
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA=";
  var CHUNK = 4;

  function pageNow() {
    try {
      if (typeof window.visiblePage === "function") return window.visiblePage();
      if (window.S && typeof window.S.page === "number") return window.S.page;
    } catch (e) {}
    return -1;
  }

  function pageText() {
    return new Promise(function (res) {
      var idx = pageNow();
      try {
        if (typeof window.loadTexts === "function") {
          window.loadTexts().then(function (list) {
            var t = String((list && list[idx]) || "").replace(/\s+/g, " ").trim();
            res({ text: t.length >= 60 ? t.slice(0, 12000) : "", page: idx });
          }).catch(function () { res({ text: "", page: idx }); });
          return;
        }
      } catch (e) {}
      var t = contextText();
      res({ text: t.length >= 60 ? t.slice(0, 12000) : "", page: idx });
    });
  }

  function post(body) {
    return fetch(WORKER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, s: r.status, j: j }; });
      });
  }

  function errText(e) {
    if (e === "limit_hour" || e === "limit_day" || e === "limit_global" || e === "gemini_quota") {
      return "وصلنا للحد المسموح من الصوت دلوقتي. جرّب بعد شوية.";
    }
    if (e === "busy") return "الخدمة مشغولة دلوقتي. جرّب تاني بعد لحظات.";
    return "حصلت مشكلة في التجهيز. جرّب تاني.";
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function style() {
    if (document.getElementById("saStyle")) return;
    var s = el("style");
    s.id = "saStyle";
    s.textContent =
      ".sa-wrap{margin:14px 12px;padding:12px;border:1px solid #e6ddcb;border-radius:14px;background:#fffdf9;font-family:inherit}" +
      ".sa-t{font-weight:700;font-size:.95em;color:#132238;margin:0 0 8px}" +
      ".sa-chips{display:flex;flex-wrap:wrap;gap:6px}" +
      ".sa-chip{font:inherit;font-size:.82em;padding:6px 10px;border-radius:999px;border:1px solid #d8cdb5;background:#f7f3ea;color:#1d2733;cursor:pointer;line-height:1.2}" +
      ".sa-chip:active{background:#efe7d6}" +
      ".sa-row{display:flex;gap:6px;margin-top:10px}" +
      ".sa-in{flex:1;min-width:0;font:inherit;font-size:.85em;padding:8px 10px;border:1px solid #d8cdb5;border-radius:10px;background:#fff;color:#1d2733}" +
      ".sa-go{font:inherit;font-size:.85em;padding:8px 14px;border:0;border-radius:10px;background:#132238;color:#f7f3ea;cursor:pointer}" +
      ".sa-out{margin-top:10px;font-size:.88em;line-height:1.7;color:#1d2733;white-space:pre-wrap;word-wrap:break-word}" +
      ".sa-out:empty{display:none}" +
      ".sa-sub{margin:12px 0 6px;font-size:.8em;color:#7b8794}" +
      ".sa-mic{font:inherit;font-size:1em;padding:8px 10px;border:1px solid #d8cdb5;border-radius:10px;background:#f7f3ea;color:#1d2733;cursor:pointer;line-height:1}" +
      ".sa-mic.on{background:#132238;color:#f7f3ea;border-color:#132238}" +
      ".sa-spk{margin-top:8px;font:inherit;font-size:.8em;padding:6px 10px;border-radius:999px;border:1px solid #d8cdb5;background:#f7f3ea;color:#1d2733;cursor:pointer}" +
      ".sa-toggle{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;font:inherit;font-size:.88em;font-weight:700;color:#132238;background:none;border:0;padding:0;cursor:pointer;text-align:start}" +
      ".sa-toggle .sa-arrow{font-size:.9em;color:#b8891e}" +
      ".sa-wrap.sa-closed{margin:8px 12px;padding:9px 12px;border-radius:12px}" +
      ".sa-wrap.sa-closed .sa-body{display:none}" +
      ".sa-wrap.sa-collapsible .sa-out{display:none}" +
      ".sa-wrap.sa-collapsible .sa-out.sa-show{display:block;margin:10px 0 0;padding:10px 12px;border:1px solid #e6ddcb;border-radius:12px;background:#fffdf9;max-height:45vh;overflow:auto}" +
      "@media(min-width:600px){.sa-wrap{max-width:760px;margin-inline:auto}.sa-chip{font-size:.86em;padding:8px 14px}.sa-in,.sa-go{font-size:.9em;padding:10px 12px}}" +
      "@media(min-width:1100px){.sa-wrap{max-width:900px}}" +
      ".sa-body #asst{margin:10px 0 0;padding:0;border:0;background:none;box-shadow:none}" +
      ".sa-body #asst .asst-modes{margin-bottom:8px}" +
      ".sa-airow{display:flex!important;gap:8px;flex-wrap:wrap;margin:14px 0 0!important;padding:12px 0 0!important;border-top:1px solid #e6ddcb;position:static!important;inset:auto!important;top:auto!important;bottom:auto!important;left:auto!important;right:auto!important;z-index:auto!important;background:none!important;box-shadow:none!important}" +
      ".sa-airow button{font:inherit;font-size:.85em;padding:8px 14px;border-radius:999px;border:1px solid #d8cdb5;background:#f7f3ea;color:#132238;cursor:pointer}";
      +".sa-pod{margin:0 0 12px;padding:0 0 10px;border-bottom:1px solid #e6ddcb}.sa-pod-row{display:flex;gap:6px;flex-wrap:wrap}.sa-pod-btn{font:inherit;font-size:.84em;padding:8px 12px;border-radius:10px;border:1px solid #d8cdb5;background:#f7f3ea;color:#132238;cursor:pointer;line-height:1.2}.sa-pod-btn.on{background:#132238;color:#f7f3ea;border-color:#132238}.sa-pod-meta{margin-top:8px;font-size:.8em;line-height:1.6;color:#6d7885}.sa-pod-bars{margin-top:7px;height:3px;background:#efe7d6;border-radius:999px;overflow:hidden}.sa-pod-fill{height:100%;width:0;background:#b8891e;transition:width .25s linear}.sa-q-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:10px 0 2px;font-weight:700;font-size:.86em;color:#132238}.sa-q-tag{font-weight:400;font-size:.78em;color:#9aa4b0}.sa-q{padding:10px 0 0;border-top:1px solid #efe7d6;margin-top:10px}.sa-q-t{font-size:.86em;line-height:1.7;color:#1d2733;margin-bottom:8px}.sa-q-opts{display:flex;flex-direction:column;gap:6px}.sa-q-o{font:inherit;font-size:.82em;line-height:1.5;text-align:start;padding:8px 10px;border-radius:10px;border:1px solid #e0d7c4;background:#fff;color:#1d2733;cursor:pointer}.sa-q-o.ok{background:#eef6ef;border-color:#3f8a5c;color:#1d4a30}.sa-q-o.no{background:#fbeeec;border-color:#c0604f;color:#7a2f22}.sa-q-a{margin-top:8px;font-size:.8em;line-height:1.7;color:#4a5563;border-inline-start:2px solid #b8891e;padding-inline-start:8px}.sa-q-a:empty{display:none}"
    document.head.appendChild(s);
  }

  function build(host, labels, heading, collapse) {
    if (!host || host.querySelector(".sa-wrap")) return;
    style();
    var wrap = el("div", "sa-wrap" + (collapse ? " sa-closed sa-collapsible" : ""));
    var body = el("div", "sa-body");
    var out = el("div", "sa-out");
    if (collapse) {
      var tg = el("button", "sa-toggle", heading);
      tg.type = "button";
      tg.setAttribute("aria-expanded", "false");
      var ar = el("span", "sa-arrow", "\u25be");
      tg.appendChild(ar);
      wrap.appendChild(out);
      wrap.appendChild(tg);
      var hideTimer = null;
      var pinned = false;
      wrap._saApi = {
        card: function (text) {
          out.textContent = text;
          out.classList.add("sa-show");
          out.scrollTop = 0;
          if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
          if (!pinned) {
            hideTimer = window.setTimeout(function () {
              if (pinned) return;
              wrap.classList.add("sa-closed");
              tg.setAttribute("aria-expanded", "false");
              ar.textContent = "\u25be";
              out.classList.remove("sa-show");
            }, 30000);
          }
        },
        collapseNow: function () {
          if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
          wrap.classList.add("sa-closed");
          tg.setAttribute("aria-expanded", "false");
          ar.textContent = "\u25be";
          out.classList.remove("sa-show");
        }
      };
      tg.addEventListener("click", function () {
        var closed = wrap.classList.toggle("sa-closed");
        tg.setAttribute("aria-expanded", closed ? "false" : "true");
        ar.textContent = closed ? "\u25be" : "\u25b4";
        if (!closed && out.textContent) out.classList.add("sa-show");
      }, false);
      out.addEventListener("click", function () {
        pinned = true;
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      }, false);
    } else {
      body.appendChild(el("p", "sa-t", heading));
    }
    var input = el("input", "sa-in");
    input.type = "text";
    input.setAttribute("placeholder", "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0627\u0644\u0644\u064a \u0642\u062f\u0627\u0645\u0643\u2026");
    var chips = el("div", "sa-chips");
    labels.forEach(function (label) {
      var b = el("button", "sa-chip", label);
      b.type = "button";
      b.addEventListener("click", function () { ask(label, out, input); }, false);
      chips.appendChild(b);
    });
    body.appendChild(chips);
    if (labels === BOOK_LABELS) {
      body.appendChild(el("div", "sa-sub", "\u0644\u0648 \u0625\u062c\u0627\u0628\u062a\u0643 \u063a\u0644\u0637:"));
      var chips2 = el("div", "sa-chips");
      WRONG_LABELS.forEach(function (label) {
        var b = el("button", "sa-chip", label);
        b.type = "button";
        b.addEventListener("click", function () { ask(label, out, input); }, false);
        chips2.appendChild(b);
      });
      body.appendChild(chips2);
    }
    if (labels === BOOK_LABELS) {
      var pod = buildPod();
      body.insertBefore(pod.box, body.firstChild);
      POD.ui = pod;
      window.setInterval(function () {
        if (POD.ui && POD.state === "playing" && POD.page >= 0 && pageNow() !== POD.page) resetPod(POD.ui);
      }, 1200);
    }
    var row = el("div", "sa-row");
    var go = el("button", "sa-go", "\u0627\u0633\u0623\u0644");
    go.type = "button";
    row.appendChild(input);
    row.appendChild(go);
    if (SR) {
      var mic = el("button", "sa-mic", "\ud83c\udfa4");
      mic.type = "button";
      mic.setAttribute("aria-label", "\u0627\u0633\u0623\u0644 \u0628\u0635\u0648\u062a\u0643");
      mic.title = "\u0627\u0633\u0623\u0644 \u0628\u0635\u0648\u062a\u0643";
      mic.addEventListener("click", function () { listen(mic, input, out); }, false);
      row.appendChild(mic);
    }
    body.appendChild(row);
    if (!collapse) body.appendChild(out);
    go.addEventListener("click", function () { ask(input.value.trim(), out, input); }, false);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); ask(input.value.trim(), out, input); }
    }, false);
    wrap.appendChild(body);
    host.appendChild(wrap);
  }

  function contextText() {
    if (ctxCache !== null) return ctxCache;
    var src = ctxHost || document.querySelector("main") || document.body;
    var t = "";
    try { t = (src.innerText || src.textContent || "").replace(/\s+/g, " ").trim(); } catch (e) { t = ""; }
    if (t.length > 4000) t = t.slice(0, 4000);
    ctxCache = t;
    return t;
  }

  function say(node, text) { node.textContent = text; }

  function ask(q, out, input) {
    if (!q || q.length < 2) { say(out, "اكتب سؤالك الأول."); return; }
    if (!navigator.onLine) { say(out, "المساعد محتاج نت. باقي المذاكرة شغالة عادي."); return; }
    say(out, "بفكر…");
    var body;
    try {
      body = JSON.stringify({ mode: "assistant", m: "", q: q, ctx: contextText() });
    } catch (e) { say(out, "حصلت مشكلة، جرّب تاني."); return; }
    fetch(WORKER, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body
    }).then(function (r) {
      return r.json().then(function (j) { return { s: r.status, j: j }; }).catch(function () { return { s: r.status, j: {} }; });
    }).then(function (res) {
      if (res.s === 200 && res.j && res.j.text) { speakable(out, res.j.text); return; }
      var e = res.j && res.j.error;
      if (e === "limit_hour" || e === "limit_day" || e === "limit_global" || e === "gemini_quota") {
        say(out, "وصلنا للحد المسموح دلوقتي. جرّب بعد شوية أو بكرة.");
      } else {
        say(out, "حصلت مشكلة، جرّب تاني.");
      }
    }).catch(function () {
      say(out, "مش قادر أوصل للمساعد دلوقتي. جرّب تاني.");
    });
  }

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var SPK = window.speechSynthesis || null;

  function pickVoice() {
    if (!SPK) return null;
    var vs = [];
    try { vs = SPK.getVoices() || []; } catch (e) { vs = []; }
    for (var i = 0; i < vs.length; i++) {
      if (vs[i] && /^ar/i.test(vs[i].lang || "")) return vs[i];
    }
    return null;
  }

  function speakable(node, text) {
    say(node, text);
    var w = node.closest ? node.closest(".sa-wrap") : null;
    if (w && w._saApi) { w._saApi.card(text); }
    if (!SPK) return;
    var b = el("button", "sa-spk", "🔊 اسمع الإجابة");
    b.type = "button";
    b.addEventListener("click", function () {
      if (SPK.speaking || SPK.pending) {
        try { SPK.cancel(); } catch (e) {}
        b.textContent = "🔊 اسمع الإجابة";
        return;
      }
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ar-EG";
      var v = pickVoice();
      if (v) u.voice = v;
      u.onend = function () { b.textContent = "🔊 اسمع الإجابة"; };
      u.onerror = function () { b.textContent = "🔊 اسمع الإجابة"; };
      b.textContent = "⏹ وقّف";
      try { SPK.speak(u); } catch (e) { b.textContent = "🔊 اسمع الإجابة"; }
    }, false);
    node.appendChild(document.createElement("br"));
    node.appendChild(b);
  }

  function listen(mic, input, out) {
    if (!SR) { say(out, "المتصفح ده مش بيدعم الصوت. اكتب سؤالك."); return; }
    if (mic.getAttribute("data-on") === "1") {
      try { if (mic._rec) mic._rec.stop(); } catch (e) {}
      return;
    }
    var rec;
    try { rec = new SR(); } catch (e) { say(out, "الصوت مش شغال دلوقتي. اكتب سؤالك."); return; }
    mic._rec = rec;
    rec.lang = "ar-EG";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = function () {
      mic.setAttribute("data-on", "1"); mic.classList.add("on"); mic.textContent = "⏹";
      say(out, "بسمعك… اتكلم وبعد ما تخلص هسأل.");
    };
    rec.onresult = function (ev) {
      var t = "";
      try { t = ev.results[0][0].transcript || ""; } catch (e) { t = ""; }
      input.value = t;
      if (t) ask(t, out, input); else say(out, "مسعتش حاجة. جرّب تاني.");
    };
    rec.onerror = function (ev) {
      var code = ev && ev.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        say(out, "المايك مش مسموح. اسمح للموقع يستخدم المايك من إعدادات المتصفح، أو اكتب سؤالك.");
      } else if (code === "no-speech") {
        say(out, "مسعتش حاجة. جرّب تاني.");
      } else if (code === "aborted") {
        say(out, "");
      } else {
        say(out, "الصوت مش شغال دلوقتي. اكتب سؤالك.");
      }
    };
    rec.onend = function () {
      mic.removeAttribute("data-on"); mic.classList.remove("on"); mic.textContent = "🎤";
    };
    try { rec.start(); }
    catch (e) {
      mic.removeAttribute("data-on"); mic.classList.remove("on"); mic.textContent = "🎤";
      say(out, "الصوت مش شغال دلوقتي. اكتب سؤالك.");
    }
  }

  function buildPod() {
    var box = el("div", "sa-pod");
    box.setAttribute("data-no-word", "1");
    var row = el("div", "sa-pod-row");
    var bPlay = el("button", "sa-pod-btn", "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629");
    var bQs = el("button", "sa-pod-btn", "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0635\u0641\u062d\u0629");
    bPlay.type = "button"; bQs.type = "button";
    row.appendChild(bPlay); row.appendChild(bQs);
    var meta = el("div", "sa-pod-meta");
    var bars = el("div", "sa-pod-bars");
    var fill = el("div", "sa-pod-fill");
    bars.appendChild(fill); meta.hidden = true; bars.hidden = true;
    var qsOut = el("div", "sa-pod-qsout");
    qsOut.hidden = true;
    box.appendChild(row); box.appendChild(meta); box.appendChild(bars); box.appendChild(qsOut);
    bPlay.addEventListener("click", function () { togglePod(bPlay, meta, bars, fill, qsOut); }, false);
    bQs.addEventListener("click", function () { loadQs(bQs, qsOut); }, false);
    return { box: box, play: bPlay, qs: bQs, meta: meta, bars: bars, fill: fill, qsOut: qsOut };
  }

  function say2(p, t) { p.meta.textContent = t; p.meta.hidden = !t; }

  function setPlayBtn(p, label, on) {
    p.play.textContent = label;
    if (on) p.play.classList.add("on"); else p.play.classList.remove("on");
  }

  function resetPod(p) {
    POD.token++;
    POD.state = "idle";
    POD.idx = 0;
    if (POD.audio) { try { POD.audio.pause(); } catch (e) {} POD.audio.removeAttribute("src"); }
    for (var i = 0; i < POD.urls.length; i++) { try { URL.revokeObjectURL(POD.urls[i]); } catch (e) {} }
    POD.urls = [];
    if (p) { setPlayBtn(p, "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629", false); say2(p, ""); p.bars.hidden = true; p.fill.style.width = "0%"; }
  }
  function ensureAudio(p) {
    if (POD.audio) return POD.audio;
    var a = new Audio();
    a.preload = "auto";
    a.setAttribute("playsinline", "");
    a.addEventListener("timeupdate", function () {
      if (!p || !POD.total) return;
      var d = a.duration || 0;
      var part = d > 0 ? (a.currentTime / d) : 0;
      var pct = Math.min(100, ((POD.idx + part) / POD.total) * 100);
      p.fill.style.width = pct.toFixed(1) + "%";
    }, false);
    POD.audio = a;
    return a;
  }

  function playFrom(p, i, token) {
    if (token !== POD.token) return;
    if (i >= POD.promises.length) {
      POD.state = "idle";
      setPlayBtn(p, "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629", false);
      say2(p, POD.failed ? "\u062e\u0644\u0635\u060c \u0641\u064a \u062c\u0632\u0621 \u0645\u0634 \u0631\u0636\u064a \u064a\u062a\u062d\u0645\u0651\u0644. \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a." : "\u062e\u0644\u0635 \u0627\u0644\u0641\u062d\u0635. \u062a\u0633\u0645\u0639\u0647 \u062a\u0627\u0646\u064a \u0648\u0642\u062a \u0645\u0627 \u062a\u062d\u0628.");
      p.fill.style.width = "100%";
      return;
    }
    POD.idx = i;
    var a = ensureAudio(p);
    say2(p, "\u0628\u0634\u063a\u0651\u0644 \u0627\u0644\u062c\u0632\u0621 " + (i + 1) + " \u0645\u0646 " + POD.promises.length + "\u2026");
    POD.promises[i].then(function (url) {
      if (token !== POD.token) return;
      a.onended = function () { playFrom(p, i + 1, token); };
      a.onerror = function () { POD.failed = true; playFrom(p, i + 1, token); };
      a.src = url;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { POD.state = "paused"; setPlayBtn(p, "\u25b6 \u0643\u0645\u0651\u0644", false); });
      POD.state = "playing";
    }).catch(function () {
      if (token !== POD.token) return;
      POD.failed = true;
      say2(p, "\u062c\u0632\u0621 \u0645\u0646 \u0627\u0644\u0635\u0648\u062a \u0645\u0634 \u0631\u0636\u064a \u064a\u062a\u062d\u0645\u0651\u0644\u060c \u0628\u0643\u0645\u0651\u0644 \u0627\u0644\u0628\u0627\u0642\u064a\u2026");
      window.setTimeout(function () { playFrom(p, i + 1, token); }, 900);
    });
  }
  function ttsUrl(turns) {
    return fetch(WORKER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "tts", turns: turns }) })
      .then(function (r) { if (!r.ok) throw new Error("tts"); return r.blob(); })
      .then(function (b) { var u = URL.createObjectURL(b); POD.urls.push(u); return u; });
  }

  function togglePod(p, meta, bars, fill, qsOut) {
    if (POD.state === "playing" || POD.state === "loading") {
      if (POD.state === "playing") { try { POD.audio.pause(); } catch (e) {} }
      resetPod(p);
      return;
    }
    if (!navigator.onLine) { say2(p, "\u0627\u0644\u0635\u0648\u062a \u0645\u062d\u062a\u0627\u062c \u0646\u062a. \u0627\u0644\u0643\u062a\u0627\u0628 \u0648\u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629 \u0634\u063a\u0627\u0644\u064a\u0646 \u0639\u0627\u062f\u064a."); return; }
    resetPod(p);
    var token = POD.token;
    POD.state = "loading"; POD.failed = false; POD.promises = []; POD.total = 0;
    setPlayBtn(p, "\u23f8 \u0648\u0642\u0651\u0641", true);
    bars.hidden = false; fill.style.width = "2%";
    say2(p, "\u0628\u062c\u0647\u0651\u0632 \u0627\u0644\u062d\u0648\u0627\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u062d\u0629\u2026");
    var a0 = ensureAudio(p); try { a0.src = SILENT; a0.play(); } catch (e) {}
    pageText().then(function (ctx) {
      if (token !== POD.token) return;
      if (!ctx.text) { resetPod(p); say2(p, "\u0627\u0644\u0635\u0641\u062d\u0629 \u062f\u064a \u0645\u0641\u064a\u0647\u0627\u0634 \u0646\u0635 \u0643\u0641\u0627\u064a\u0629 \u0644\u0644\u0634\u0631\u062d. \u062c\u0631\u0651\u0628 \u0635\u0641\u062d\u0629 \u062a\u0627\u0646\u064a\u0629."); return; }
      POD.page = ctx.page;
      return post({ mode: "podcast", text: ctx.text }).then(function (r) {
        if (token !== POD.token) return;
        if (!r.ok || !r.j || !r.j.turns || !r.j.turns.length) { resetPod(p); say2(p, errText(r.j && r.j.error)); return; }
        var turns = r.j.turns;
        for (var i = 0; i < turns.length; i += CHUNK) POD.promises.push(ttsUrl(turns.slice(i, i + CHUNK)));
        POD.total = POD.promises.length;
        say2(p, "\u0628\u062a\u062d\u0645\u0651\u0644 \u0627\u0644\u0635\u0648\u062a\u2026");
        playFrom(p, 0, token);
      });
    }).catch(function () { if (token === POD.token) { resetPod(p); say2(p, errText("")); } });
  }
  function loadQs(btn, out) {
    var idx = pageNow();
    if (POD.qs && POD.qsPage === idx && out.childNodes.length) { out.hidden = false; return; }
    if (!navigator.onLine) { out.hidden = false; out.textContent = "\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0645\u062d\u062a\u0627\u062c\u0629 \u0646\u062a. \u0627\u0644\u0643\u062a\u0627\u0628 \u0634\u063a\u0627\u0644 \u0639\u0627\u062f\u064a."; return; }
    out.hidden = false;
    out.textContent = "\u0628\u062c\u0647\u0651\u0632 \u0623\u0633\u0626\u0644\u0629 \u0645\u0646 \u0627\u0644\u0635\u0641\u062d\u0629\u2026";
    pageText().then(function (ctx) {
      if (!ctx.text) { out.textContent = "\u0627\u0644\u0635\u0641\u062d\u0629 \u062f\u064a \u0645\u0641\u064a\u0647\u0627\u0634 \u0646\u0635 \u0643\u0641\u0627\u064a\u0629 \u0644\u0644\u0623\u0633\u0626\u0644\u0629. \u062c\u0631\u0651\u0628 \u0635\u0641\u062d\u0629 \u062a\u0627\u0646\u064a\u0629."; return; }
      return post({ mode: "questions", text: ctx.text }).then(function (r) {
        if (!r.ok || !r.j || !r.j.questions || !r.j.questions.length) { out.textContent = errText(r.j && r.j.error); return; }
        POD.qs = r.j.questions; POD.qsPage = ctx.page;
        renderQs(out, r.j.questions);
      });
    }).catch(function () { out.textContent = errText(""); });
  }

  function renderQs(out, list) {
    out.innerHTML = "";
    var head = el("div", "sa-q-head", "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0635\u0641\u062d\u0629");
    var tag = el("span", "sa-q-tag", "\u0645\u0648\u0644\u0651\u062f\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0635\u0646\u0627\u0639\u064a");
    head.appendChild(tag);
    out.appendChild(head);
    list.forEach(function (q, n) {
      var card = el("div", "sa-q");
      card.appendChild(el("div", "sa-q-t", (n + 1) + ". " + q.q));
      var opts = el("div", "sa-q-opts");
      var ans = el("div", "sa-q-a");
      ans.hidden = true;
      q.o.forEach(function (o, k) {
        var b = el("button", "sa-q-o", o);
        b.type = "button";
        b.addEventListener("click", function () {
          if (card.getAttribute("data-done") === "1") return;
          card.setAttribute("data-done", "1");
          if (k === q.c) { b.classList.add("ok"); } else {
            b.classList.add("no");
            var right = opts.children[q.c];
            if (right) right.classList.add("ok");
          }
          ans.hidden = false;
          ans.textContent = (k === q.c ? "\u0635\u062d. " : "\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d: " + q.o[q.c] + ". ") + (q.why || "");
        }, false);
        opts.appendChild(b);
      });
      card.appendChild(opts);
      card.appendChild(ans);
      out.appendChild(card);
    });
  }

  function start() {
    if (subject === "drama" || subject === "criticism") {
      var home = document.getElementById("p-home");
      var book = document.getElementById("p-book");
      ctxHost = book || home;
      build(home, HOME_LABELS, "مساعد المادة");
      var holder = el("div");
      build(holder, BOOK_LABELS, "مساعد الكتاب", true);
      if (book) book.appendChild(holder);
      function adoptShadow(sheet) {
    var i, j, sr, els;
    var all = document.querySelectorAll("*");
    for (i = 0; i < all.length; i++) {
      sr = all[i].shadowRoot;
      if (!sr) continue;
      els = sr.querySelectorAll("button");
      var tools = null, zoom = null, view = null;
      for (j = 0; j < els.length; j++) {
        var t = (els[j].textContent || "").trim();
        if (!tools && t.indexOf("\u0645\u0644\u062e\u0635 \u0627\u0644\u0635\u0641\u062d\u0629") > -1) tools = els[j].parentNode;
        if (!view && (t === "\u0635\u0648\u0631\u0629" || t === "\u0646\u0635")) view = els[j].parentNode;
        if (!zoom && (t === "+" || t === "\uff0b")) {
          var par = els[j].parentNode;
          if (par && par.querySelectorAll("button").length >= 2 && (par.textContent || "").indexOf("%") > -1) zoom = par;
        }
      }
      if (tools && tools.parentNode && sheet && tools.parentNode !== sheet) {
        tools.classList.add("sa-airow");
        sheet.appendChild(tools);
      }
      if (view && view !== tools && view.parentNode && sheet && view.parentNode !== sheet) {
        view.classList.add("sa-airow");
        sheet.appendChild(view);
      }
      if (zoom && zoom.parentNode !== sheet) {
        zoom.classList.add("sa-zoom");
        if (sheet) sheet.appendChild(zoom);
      }
    }
  }

  function adopt() {
        var body = holder.querySelector(".sa-body");
        if (!body) return;
        var app = document.getElementById("asst");
        if (app && app.parentNode !== body) {
          var podBox = body.querySelector(".sa-pod");
          body.insertBefore(app, podBox ? podBox.nextSibling : body.firstChild);
        }
        var sheet = document.querySelector("#setModal .sheet");
        var ais = document.querySelectorAll(".ai-bar");
        if (sheet) {
          for (var k = 0; k < ais.length; k++) {
            var ai = ais[k];
            if (ai.parentNode === sheet) continue;
            ai.classList.add("sa-airow");
            sheet.appendChild(ai);
          }
        }
        adoptShadow(sheet);
        var fm = document.getElementById("fmBtn");
        var bar = document.querySelector(".top-bar .bar-group") || document.querySelector(".top .bar-group") || document.querySelector(".top");
        if (fm && bar && fm.parentNode !== bar) {
          fm.classList.add("sa-fm");
          bar.appendChild(fm);
        }
      }
      function move() {
        if (!book || !holder.parentNode) return;
        var anchor = book.querySelector("#bookWrap") || book.querySelector(".ai-bar");
        if (!anchor || !anchor.parentNode) return;
        if (holder.nextElementSibling !== anchor) anchor.parentNode.insertBefore(holder, anchor);
        adopt();
      }
      adopt();
      window.setTimeout(adopt, 600);
      window.setTimeout(adopt, 1800);
      document.addEventListener("click", function (e) {
        var t2 = e.target;
        if (t2 && t2.closest && (t2.closest("[data-tab]") || t2.closest("[data-pg],[data-page],.pg-step,#pgPill"))) {
          var ws = document.querySelectorAll(".sa-wrap");
          for (var q = 0; q < ws.length; q++) { if (ws[q]._saApi) ws[q]._saApi.collapseNow(); }
        }
        var t = e.target;
        if (!t || !t.closest || !t.closest("[data-tab]")) return;
        window.setTimeout(move, 200);
        window.setTimeout(move, 900);
      }, true);
      return;
    }
    if (subject === "phonetics") {
      var m = document.querySelector("main");
      ctxHost = m;
      var host = el("div");
      if (m && m.parentNode) m.parentNode.insertBefore(host, m);
      build(host, BOOK_LABELS, "مساعد الكتاب", true);
      return;
    }
    var main = document.querySelector("main");
    ctxHost = main;
    build(main, HOME_LABELS, "مساعد المذاكرة");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
