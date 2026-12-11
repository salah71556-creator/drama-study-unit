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
      ".sa-row{display:flex;align-items:center;gap:4px;margin-top:10px;padding:4px 5px;border:1px solid #d8cdb5;border-radius:999px;background:#fff}" +
      ".sa-in{flex:1;min-width:0;font:inherit;font-size:.85em;padding:8px 6px;border:0;background:transparent;color:#1d2733;outline:none}" +
      ".sa-go{display:none;font:inherit;font-size:1em;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#132238;color:#f7f3ea;cursor:pointer;line-height:1}" +
      ".sa-row.typed .sa-go{display:block}" +
      ".sa-row.typed .sa-plus{display:none}" +
      ".sa-plus{font:inherit;font-size:1.15em;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:transparent;color:#5d6b7a;cursor:pointer;line-height:1}" +
      ".sa-out{margin-top:10px;font-size:.88em;line-height:1.7;color:#1d2733;white-space:pre-wrap;word-wrap:break-word}" +
      ".sa-out:empty{display:none}" +
      ".sa-sub{margin:12px 0 6px;font-size:.8em;color:#7b8794}" +
      ".sa-mic{font:inherit;font-size:1em;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#f7f3ea;color:#1d2733;cursor:pointer;line-height:1}" +
      ".sa-mic.on{background:#132238;color:#f7f3ea;border-color:#132238}" +
      ".sa-spk{margin-top:8px;font:inherit;font-size:.8em;padding:6px 10px;border-radius:999px;border:1px solid #d8cdb5;background:#f7f3ea;color:#1d2733;cursor:pointer}" +
      ".sa-fab{position:fixed;right:0;top:52%;transform:translateY(-50%);width:42px;height:46px;border-radius:20px 0 0 20px;" +
      "border:1px solid #d8cdb5;border-right:0;background:#fffdf9;color:#132238;font-size:18px;line-height:1;cursor:pointer;" +
      "box-shadow:0 2px 10px rgba(19,34,56,.12);z-index:900;display:flex;align-items:center;justify-content:center}" +
      ".sa-fab:active{transform:translateY(-50%) scale(.96)}" +
      ".sa-sheet{position:fixed;left:0;right:0;bottom:0;max-height:78vh;overflow:auto;background:#fbf7ef;border-radius:18px 18px 0 0;" +
      "box-shadow:0 -8px 30px rgba(19,34,56,.18);transform:translateY(106%);transition:transform .22s ease;z-index:950;padding:6px 4px 10px}" +
      ".sa-sheet.on{transform:translateY(0)}" +
      ".sa-sheet .sa-wrap{margin:0;border:0;border-radius:0;background:transparent}" +
      ".sa-sheet .sa-close{position:absolute;top:8px;left:10px;width:32px;height:32px;border:0;border-radius:50%;background:#efe7d6;color:#132238;font-size:17px;cursor:pointer}";
    document.head.appendChild(s);
  }

  function build(host, labels, heading) {
    if (!host || host.querySelector(".sa-wrap")) return;
    style();
    var wrap = el("div", "sa-wrap");
    wrap.appendChild(el("p", "sa-t", heading));
    var chips = el("div", "sa-chips");
    labels.forEach(function (label) {
      var b = el("button", "sa-chip", label);
      b.type = "button";
      b.addEventListener("click", function () { ask(label, out, input); }, false);
      chips.appendChild(b);
    });
    wrap.appendChild(chips);
    if (labels === BOOK_LABELS) {
      wrap.appendChild(el("div", "sa-sub", "لو إجابتك غلط:"));
      var chips2 = el("div", "sa-chips");
      WRONG_LABELS.forEach(function (label) {
        var b = el("button", "sa-chip", label);
        b.type = "button";
        b.addEventListener("click", function () { ask(label, out, input); }, false);
        chips2.appendChild(b);
      });
      wrap.appendChild(chips2);
    }
    /* one bar, the way WhatsApp does it: mic inside on the left, the words in the
       middle, the plus on the right, and the plus turns into send once he types */
    var row = el("div", "sa-row");
    var input = el("input", "sa-in");
    input.type = "text";
    input.setAttribute("placeholder", "اسأل عن اللي قدامك…");
    var mic = null;
    /* RTL: the first child sits on the right, so the plus goes first and the mic last */
    var plus = el("button", "sa-plus", "+");
    plus.type = "button";
    plus.setAttribute("aria-label", "صورة أو ملف");
    plus.title = "ابعت صورة";
    plus.addEventListener("click", function () {
      if (window.StudyTools && typeof window.StudyTools.photo === "function") { window.StudyTools.photo(); return; }
      say(out, "تصوير الصفحة متاح من تبويب الكتاب.");
    }, false);
    row.appendChild(plus);
    row.appendChild(input);
    var go = el("button", "sa-go", "▲");
    go.type = "button";
    go.setAttribute("aria-label", "ابعت السؤال");
    row.appendChild(go);
    if (SR) {
      mic = el("button", "sa-mic", "🎤");
      mic.type = "button";
      mic.setAttribute("aria-label", "اسأل بصوتك");
      mic.title = "اسأل بصوتك";
      mic.addEventListener("click", function () { listen(mic, input, out); }, false);
      row.appendChild(mic);
    }
    input.addEventListener("input", function () {
      row.classList.toggle("typed", input.value.trim().length > 0);
    }, false);
    wrap.appendChild(row);
    var out = el("div", "sa-out");
    wrap.appendChild(out);
    go.addEventListener("click", function () { ask(input.value.trim(), out, input); }, false);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); ask(input.value.trim(), out, input); }
    }, false);
    if (document.querySelector(".sa-sheet")) { host.appendChild(wrap); return; }
    var sheet = el("div", "sa-sheet");
    var close = el("button", "sa-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "إغلاق المساعد");
    close.addEventListener("click", function () { sheet.classList.remove("on"); }, false);
    sheet.appendChild(close);
    sheet.appendChild(wrap);
    document.body.appendChild(sheet);
    var fab = el("button", "sa-fab", "؟");
    fab.type = "button";
    fab.setAttribute("aria-label", "افتح المساعد");
    fab.title = "المساعد";
    fab.addEventListener("click", function () {
      sheet.classList.add("on");
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 260);
    }, false);
    document.body.appendChild(fab);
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

  function start() {
    if (subject === "drama" || subject === "criticism") {
      var home = document.getElementById("p-home");
      var book = document.getElementById("p-book");
      ctxHost = book || home;
      build(home, HOME_LABELS, "اسأل عن المادة");
      var holder = el("div");
      build(holder, BOOK_LABELS, "مساعد الكتاب");
      if (book) book.appendChild(holder);
      function move() {
        if (!book || !holder.parentNode) return;
        var anchor = book.querySelector("#bookWrap") || book.querySelector(".ai-bar");
        if (!anchor || !anchor.parentNode) return;
        if (holder.nextElementSibling === anchor) return;
        anchor.parentNode.insertBefore(holder, anchor);
      }
      document.addEventListener("click", function (e) {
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
      /* the reader is a fixed, scrollable viewport, so a card outside it is painted underneath it
         and can never be tapped. Keep the card in the reader's own scroll flow, after the page,
         so it never covers the text he is reading. */
      host.style.cssText = "flex:0 0 100%;max-width:780px";
      if (m) m.appendChild(host); else document.body.appendChild(host);
      build(host, BOOK_LABELS, "مساعد الكتاب");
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
