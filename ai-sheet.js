/* مساعد المذاكرة الذكي: his sheet, hosted on the subject pages.
   The answers are built from the page the reader is on, from that page's own text, and say so. */
(function () {
  "use strict";
  var SUBJ = (location.pathname.match(/\/(drama|criticism|phonetics|skills|listening|translation|essay)\//) || [])[1] || "";
  var MKEY = "salah-ai-model";
  var textCache = null;
  var pageCache = -1;

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function currentPage() {
    try { if (window.S && typeof S.page === "number") return S.page; } catch (e) {}
    try { if (window.state && typeof state.page === "number") return state.page; } catch (e) {}
    try {
      var on = document.querySelector("[data-page].on, .bk-page.on, .pbk-pg.on");
      if (on) return parseInt(on.getAttribute("data-page"), 10) || 0;
    } catch (e) {}
    /* the text subjects keep their page inside a closure, so read the page they show on screen */
    try {
      var pi = document.querySelector("#pageInput, .page-input");
      if (pi && pi.value) { var m1 = pi.value.match(/(\d+)/); if (m1) return Math.max(0, parseInt(m1[1], 10) - 1); }
    } catch (e) {}
    try {
      var pill = document.querySelector(".page-counter, .pg-pill, #pgPill");
      if (pill) { var m2 = pill.textContent.match(/(\d+)/); if (m2) return Math.max(0, parseInt(m2[1], 10) - 1); }
    } catch (e) {}
    return 0;
  }
  function loadText() {
    if (textCache) return Promise.resolve(textCache);
    if (!SUBJ) return Promise.resolve([]);
    return fetch("../books/pages/" + SUBJ + "/text.json", { cache: "force-cache" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (j) { textCache = Array.isArray(j) ? j : []; return textCache; })
      .catch(function () { textCache = []; return textCache; });
  }
  function pageText(n) {
    return loadText().then(function (arr) { return (arr[n] || "").toString(); });
  }
  function sectionName(txt) {
    var t = (txt || "").replace(/\s+/g, " ").trim();
    if (!t) return "";
    var first = t.slice(0, 70);
    var cut = first.split(/[.!?،؛:]/)[0];
    if (cut.length < 4) cut = first;
    return cut.length > 46 ? cut.slice(0, 46).replace(/\s+\S*$/, "") + "…" : cut;
  }
  function sentences(txt) {
    return (txt || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 30; });
  }
  function short(s, n) {
    var w = s.split(/\s+/);
    return w.length > n ? w.slice(0, n).join(" ") + "…" : s;
  }

  /* ---------- the answers: everything below quotes the page, nothing is invented ---------- */
  function answerExplain(txt, n) {
    var ss = sentences(txt).slice(0, 3);
    if (!ss.length) return null;
    var ol = el("ol", "ai-list");
    ss.forEach(function (s, i) {
      var li = el("li");
      li.appendChild(el("span", "num-badge", String(i + 1)));
      var box = el("div");
      box.appendChild(el("strong", null, "من الصفحة: "));
      box.appendChild(document.createTextNode(short(s, 24)));
      li.appendChild(box);
      ol.appendChild(li);
    });
    return {
      head: "✨ الفكرة في الصفحة " + (n + 1) + ":",
      body: ol,
      tip: "💡 ده نص الصفحة نفسها. لو عايز شرح أوسع، اسأل عن جملة بعينها."
    };
  }
  function answerSummary(txt, n) {
    var ss = sentences(txt);
    if (!ss.length) return null;
    var picks = [];
    for (var i = 0; i < ss.length && picks.length < 4; i += Math.max(1, Math.floor(ss.length / 4))) picks.push(ss[i]);
    var ol = el("ol", "ai-list");
    picks.forEach(function (s, i) {
      var li = el("li");
      li.appendChild(el("span", "num-badge", String(i + 1)));
      var box = el("div");
      box.appendChild(document.createTextNode(short(s, 26)));
      li.appendChild(box);
      ol.appendChild(li);
    });
    return { head: "✨ ملخص الصفحة " + (n + 1) + ":", body: ol, tip: "💡 الجمل دي مأخوذة من أول كل جزء في الصفحة." };
  }
  function answerQuiz(txt, n) {
    var ss = sentences(txt).filter(function (s) { return /\b(is|are|means|defined as|refers to)\b|يتكون|هي|هو /.test(s); });
    if (!ss.length) ss = sentences(txt);
    if (!ss.length) return null;
    var ol = el("ol", "ai-list");
    ss.slice(0, 3).forEach(function (s, i) {
      var li = el("li");
      li.appendChild(el("span", "num-badge", String(i + 1)));
      var box = el("div");
      box.appendChild(el("strong", null, "س: "));
      box.appendChild(document.createTextNode("كمّل: " + short(s.replace(/^[^.]+\.\s*/, ""), 18)));
      box.appendChild(document.createElement("br"));
      box.appendChild(el("span", null, "ج: " + short(s, 22)));
      li.appendChild(box);
      ol.appendChild(li);
    });
    return { head: "❓ اختبر نفسك في الصفحة " + (n + 1) + ":", body: ol, tip: "💡 الإجابات من الصفحة، غطّيها وجرّب تجاوب الأول." };
  }
  function answerWords(txt, n) {
    var stop = " the and for with that this from have been they their there which while about after before into over under these those such more most than then them was were will would could should being other some what when where your you are not but all can had has its our out one two how why use used also each both only just like make made many much very same does did doing during between through because however therefore ".split(" ");
    var seen = {}, out = [];
    sentences(txt).forEach(function (s) {
      (s.match(/[A-Za-z][A-Za-z'-]{6,}/g) || []).forEach(function (w) {
        var k = w.toLowerCase();
        if (stop.indexOf(k) >= 0 || seen[k]) return;
        seen[k] = 1; out.push({ w: w, s: s });
      });
    });
    if (!out.length) return null;
    var list = out.slice(0, 6);
    var ol = el("ol", "ai-list");
    list.forEach(function (o, i) {
      var li = el("li");
      li.appendChild(el("span", "num-badge", String(i + 1)));
      var box = el("div");
      box.appendChild(el("strong", null, o.w + ": "));
      box.appendChild(document.createTextNode(short(o.s, 16)));
      li.appendChild(box);
      ol.appendChild(li);
    });
    var add = el("button", "suggestion-chip", "➕ أضف الكلمات دي للمفردات");
    add.type = "button";
    add.addEventListener("click", function () {
      try {
        var d = JSON.parse(localStorage.getItem("salah-vocab-v1") || "{}");
        d.words = d.words || [];
        var have = {};
        d.words.forEach(function (w) { have[(w.group || "") + "|" + String(w.en).toLowerCase()] = 1; });
        var added = 0;
        list.forEach(function (o) {
          var key = SUBJ + "|" + o.w.toLowerCase();
          if (have[key]) return;
          d.words.push({ id: "w" + Date.now() + added, en: o.w, ar: "", ex: o.s, group: SUBJ, page: n + 1, box: 0, correct: 0, wrong: 0, last: 0, next: 0 });
          have[key] = 1; added++;
        });
        localStorage.setItem("salah-vocab-v1", JSON.stringify(d));
        add.textContent = added ? "✓ اتضافت " + added + " كلمة" : "الكلمات دي موجودة عندك";
        add.disabled = true;
      } catch (e) { add.textContent = "مش قدرت أحفظ"; }
    });
    return { head: "🔍 كلمات من الصفحة " + (n + 1) + ":", body: ol, extra: add, tip: "💡 الكلمات من نص الصفحة، ومعاها الجملة اللي جت فيها." };
  }
  function answerFor(q, txt, n) {
    if (/لخّص|ملخص/.test(q)) return answerSummary(txt, n);
    if (/اختبر|سؤال/.test(q)) return answerQuiz(txt, n);
    if (/كلمات|مفردات/.test(q)) return answerWords(txt, n);
    return answerExplain(txt, n);
  }

  /* ---------- the sheet ---------- */
  /* one delegated handler on document, in the capture phase: a re-rendered button is a new node, but
     every click still passes through here, so nothing needs rebinding when the reader redraws the page */
  var api = {};
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#openAiBtn") || t.closest(".ai-fab-btn")) {
      e.preventDefault(); e.stopPropagation();
      if (api.open) api.open();
      return;
    }
    if (t.closest("#closeAiBtn")) { e.stopPropagation(); if (api.close) api.close(); return; }
    var tab = t.closest(".model-tab");
    if (tab) { e.stopPropagation(); if (api.model) api.model(tab); return; }
    if (t.closest(".chip") || t.closest(".suggestion-chip") || t.closest(".send-btn")) {
      if (api.beforePrompt) api.beforePrompt();
    }
  }, true);

  function build() {
    var wrap = el("div");
    wrap.id = "aiSheetHost";
    wrap.setAttribute("dir", "rtl");
    wrap.innerHTML = "<div class=\"scrim-overlay\" id=\"scrimOverlay\"></div>\n<div class=\"ai-bottom-sheet\" id=\"aiBottomSheet\">\n  <header class=\"sheet-header\">\n    <button class=\"close-btn\" id=\"closeAiBtn\" aria-label=\"إغلاق\">✕</button>\n    <div class=\"model-toggle\">\n      <button class=\"model-tab\" data-model=\"gemini\">Gemini</button>\n      <button class=\"model-tab active\" data-model=\"chatgpt\">ChatGPT</button>\n    </div>\n    <div class=\"sheet-title-box\">\n      <div class=\"title-main\">\n        <span>مساعد المذاكرة الذكي</span>\n        <svg class=\"gold-sparkle\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z\"/></svg>\n      </div>\n      <div class=\"title-sub\">مرتبط بـ: ص 1</div>\n    </div>\n  </header>\n  <div class=\"chips-scroll-container\">\n    <button class=\"chip\" onclick=\"quickPrompt('اشرح الفقرة')\">💡 اشرح الفقرة</button>\n    <button class=\"chip\" onclick=\"quickPrompt('لخّص الصفحة')\">📝 لخّص الصفحة</button>\n    <button class=\"chip\" onclick=\"quickPrompt('اختبرني في الصفحة')\">❓ اختبرني</button>\n    <button class=\"chip\" onclick=\"quickPrompt('استخرج الكلمات الصعبة')\">🔍 استخرج الكلمات</button>\n  </div>\n  <div class=\"chat-conversation\" id=\"chatConversation\"></div>\n  <div class=\"follow-up-suggestions\">\n    <button class=\"suggestion-chip\" onclick=\"quickPrompt('اعطيني مثال على فقرة كاملة')\">📝 اعطيني مثال</button>\n    <button class=\"suggestion-chip\" onclick=\"quickPrompt('اسألني سؤال سريع لاختبار فهمي')\">❓ اسألني سؤال سريع</button>\n  </div>\n  <footer class=\"sheet-input-bar\">\n    <form id=\"aiInputForm\" class=\"input-form\">\n      <button type=\"button\" class=\"mic-btn\" aria-label=\"تسجيل صوتي\" title=\"التسجيل الصوتي لسه مش شغال\">\n        <svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z\"/><path d=\"M19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8\"/></svg>\n      </button>\n      <input type=\"text\" id=\"aiTextInput\" class=\"chat-input\" placeholder=\"اكتب سؤالك عن الصفحة...\" required autocomplete=\"off\">\n      <span class=\"page-badge\">ص 1</span>\n      <button type=\"submit\" class=\"send-btn\" aria-label=\"إرسال\">\n        <svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"22\" y1=\"2\" x2=\"11\" y2=\"13\"></line><polygon points=\"22 2 15 22 11 13 2 9 22 2\"></polygon></svg>\n      </button>\n    </form>\n  </footer>\n</div>\n<button type=\"button\" class=\"back-shelves-btn\" id=\"backToShelves\">\n  <svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20\"/><path d=\"M8 7h6\"/><path d=\"M8 11h4\"/><path d=\"m11 15-3-3 3-3\"/></svg>\n  <span>رفوف الكتب</span>\n</button>\n<button type=\"button\" class=\"ai-fab-btn\" id=\"openAiBtn\" aria-label=\"مساعد المذاكرة الذكي\">\n  <svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#D4AF37\" stroke-width=\"2\"><path d=\"M12 3v4M12 17v4M5 12H1m22 0h-4M18.36 5.64l-2.82 2.82M8.46 15.54l-2.82 2.82M18.36 18.36l-2.82-2.82M8.46 8.46 5.64 5.64M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z\"/></svg>\n</button>";
    document.body.appendChild(wrap);

    var fab = document.getElementById("openAiBtn");
    var sheet = document.getElementById("aiBottomSheet");
    var scrim = document.getElementById("scrimOverlay");
    var closeBtn = document.getElementById("closeAiBtn");
    var form = document.getElementById("aiInputForm");
    var input = document.getElementById("aiTextInput");
    var conv = document.getElementById("chatConversation");
    var tabs = document.querySelectorAll(".model-tab");

    function syncModel() {
      var m = localStorage.getItem(MKEY) || "chatgpt";
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle("active", tabs[i].getAttribute("data-model") === m);
      }
    }
    function openSheet() {
      syncModel();
      sheet.classList.add("active");
      scrim.classList.add("active");
      sheet.setAttribute("aria-hidden", "false");
      fab.setAttribute("aria-expanded", "true");
      document.body.classList.add("ai-sheet-open");
      /* RTL scroll containers start at the far end in Chrome: put the chips back at their first item */
      var chips = sheet.querySelector(".chips-scroll-container");
      if (chips) { try { chips.scrollLeft = 0; } catch (e) {} }
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 320);
      paintContext();
    }
    function closeSheet() {
      sheet.classList.remove("active");
      scrim.classList.remove("active");
      sheet.setAttribute("aria-hidden", "true");
      fab.setAttribute("aria-expanded", "false");
    window.openAiSheet = openSheet;
    api.open = openSheet; api.close = closeSheet;
    /* the reader can re-write the page when a tab opens, which drops every listener but keeps inline
       attributes: the button carries one so it still opens the sheet after that */
    fab.setAttribute("onclick", "window.openAiSheet&&window.openAiSheet()");
      document.body.classList.remove("ai-sheet-open");
    }
    fab.setAttribute("aria-expanded", "false");
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "مساعد المذاكرة الذكي");
    /* the book tab stops click propagation on the page, so the button also answers to a pointer release */
    var lastOpen = 0;
    function openOnce() { var t = Date.now(); if (t - lastOpen < 400) return; lastOpen = t; openSheet(); }
    fab.addEventListener("click", openOnce, false);
    fab.addEventListener("pointerup", openOnce, false);
    closeBtn.addEventListener("click", closeSheet, false);
    scrim.addEventListener("click", closeSheet, false);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); }, false);

    api.model = function (tab) {
      try { localStorage.setItem(MKEY, tab.getAttribute("data-model")); } catch (e) {}
      syncModel();
    };
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener("click", function () {
        try { localStorage.setItem(MKEY, this.getAttribute("data-model")); } catch (e) {}
        syncModel();
      }, false);
    }
    var mic = sheet.querySelector(".mic-btn");
    if (mic) mic.addEventListener("click", function () { mic.blur(); }, false);

    /* the sheet is tied to the page the reader is on */
    function paintContext() {
      var n = currentPage();
      pageCache = n;
      pageText(n).then(function (txt) {
        var name = sectionName(txt);
        var sub = sheet.querySelector(".title-sub");
        if (sub) {
          var line = "مرتبط بـ: ص " + (n + 1) + (name ? " • " + name : "");
          sub.textContent = line;
          sub.setAttribute("title", line);
        }
        var badge = sheet.querySelector(".page-badge");
        if (badge) badge.textContent = "ص " + (n + 1);
      });
    }

    function appendUserMessage(text) {
      var row = el("div", "msg-row user-row");
      row.appendChild(el("div", "msg-bubble user-bubble", text));
      conv.appendChild(row);
      conv.scrollTop = conv.scrollHeight;
    }
    function appendAiResponse(query) {
      var n = currentPage();
      pageText(n).then(function (txt) {
        var a = answerFor(query, txt, n);
        var row = el("div", "msg-row ai-row");
        var bub = el("div", "msg-bubble ai-bubble");
        if (!a) {
          bub.appendChild(el("div", "ai-header", "✨ مساعد المذاكرة الذكي:"));
          bub.appendChild(el("p", null, "مش لاقي نص للصفحة دي. جرّب تسأل وأنا أرد من الصفحة اللي انت عليها."));
        } else {
          bub.appendChild(el("div", "ai-header", a.head));
          bub.appendChild(a.body);
          if (a.extra) bub.appendChild(a.extra);
          var tip = el("div", "ai-analogy", a.tip);
          bub.appendChild(tip);
        }
        row.appendChild(bub);
        conv.appendChild(row);
        conv.scrollTop = conv.scrollHeight;
      });
    }
    window.quickPrompt = function (promptText) {
      input.value = promptText;
      if (form.dispatchEvent) form.dispatchEvent(new Event("submit", { cancelable: true }));
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) return;
      appendUserMessage(q);
      input.value = "";
      appendAiResponse(q);
    }, false);

    var back = document.getElementById("backToShelves");
    if (back) back.addEventListener("click", function () { location.href = "../"; }, false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build, { once: true });
  else build();
  /* the sheet lives on body, outside anything the reader redraws; if it ever goes, it comes back whole */
  try {
    new MutationObserver(function () {
      var host = document.getElementById("aiSheetHost");
      if (!host) { setTimeout(function () { if (!document.getElementById("aiSheetHost")) build(); }, 60); return; }
      if (host.parentNode !== document.body) { document.body.appendChild(host); return; }
      if (host !== document.body.lastElementChild) document.body.appendChild(host);
    }).observe(document.body, { childList: true });
  } catch (e) {}
})();
