/* study-tap.js — صوت على الإجابة + معنى أي كلمة إنجليزي في أي خانة.
   Loaded by the book pages (drama, criticism, phonetics).
   - No audio files and no download on the sound path: the two sounds are made
     by the browser's own audio engine, so they work offline and cost nothing.
   - Meaning: the page's own word popover shows the offline meaning first, then
     this file adds one short line with the meaning inside the sentence.
   - Everything is wrapped in try/catch: muted phone, blocked audio, no network
     and a missing popover all fail silently. */
(function () {
  "use strict";

  var WORKER = "https://study-ai.salah-study.workers.dev";
  var CACHE_KEY = "stap_mean_v1";
  var COOL_KEY = "stap_cool_v1";
  var SOUND_KEY = "study_sound";

  /* ---------------- 1. sounds ---------------- */
  var actx = null;
  function audio() {
    if (actx) return actx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    } catch (e) { actx = null; }
    return actx;
  }
  function note(c, at, hz, dur, type, peak) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(hz, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(at);
    o.stop(at + dur + 0.02);
  }
  function play(kind) {
    var c = audio();
    if (!c) return;
    try {
      if (c.state === "suspended") {
        var p = c.resume();
        if (p && p.catch) p.catch(function () {});
      }
      var t = c.currentTime + 0.02;
      if (kind === "ok") {
        /* three soft rising notes, then a quiet sparkle on top */
        var up = [[523.25, 0], [659.25, 0.075], [783.99, 0.15]];
        for (var i = 0; i < up.length; i++) {
          note(c, t + up[i][1], up[i][0], 0.30, "sine", 0.16);
          note(c, t + up[i][1], up[i][0] * 2, 0.16, "sine", 0.05);
        }
        note(c, t + 0.15, 1046.5, 0.40, "triangle", 0.06);
      } else {
        /* two low falling notes: soft, never a buzzer */
        note(c, t, 233.08, 0.16, "sine", 0.12);
        note(c, t + 0.06, 174.61, 0.22, "sine", 0.10);
      }
    } catch (e) {}
  }
  function soundAllowed() {
    try { if (localStorage.getItem(SOUND_KEY) === "off") return false; } catch (e) {}
    return true;
  }
  window.StudySound = { play: play };

  /* ---------------- 2. sound on every answer ---------------- */
  var CHOICE = ".opt,[data-c],.rule-opt-btn,.q-opt";
  var lastSound = 0;
  function groupOf(el) {
    return el.closest(".opts,.rule-q-item") || el.parentElement;
  }
  function answerTap(el) {
    if (!soundAllowed()) return;
    if (Date.now() - lastSound < 350) return;
    var group = groupOf(el);
    if (group && group.getAttribute && group.getAttribute("data-done") === "1") return;
    var c = el.getAttribute("data-c");
    if (c === "1") { lastSound = Date.now(); play("ok"); return; }
    if (c === "0") { lastSound = Date.now(); play("bad"); return; }
    /* pages that mark the answer with a class instead of data-c */
    setTimeout(function () {
      if (Date.now() - lastSound < 350) return;
      var cls = String(el.className || "");
      if (/(^|[\s-])(bad|wrong|wrong-pick|incorrect)([\s-]|$)/.test(cls)) {
        lastSound = Date.now(); play("bad");
      } else if (/(^|[\s-])(ok|correct|correct-pick|right)([\s-]|$)/.test(cls)) {
        lastSound = Date.now(); play("ok");
      }
    }, 150);
  }
  /* An option is a live answer button only when the page can actually answer
     it (it has an answer handler or the markup carries the right answer) and
     it is still open. Everything else is plain text and can be tapped for a
     meaning, which is what the criticism page's options are. */
  function choiceState(choice) {
    var group = groupOf(choice);
    var done = !!(group && group.getAttribute && group.getAttribute("data-done") === "1");
    var marked = /(^|[\s-])(ok|bad|correct|correct-pick|wrong|wrong-pick)([\s-]|$)/.test(String(choice.className || ""));
    var hasAnswer = choice.getAttribute("data-c") !== null;
    var handles = typeof window.pickOpt === "function";
    return { done: done, isButton: !done && !marked && (hasAnswer || handles) };
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    /* a word inside an answer option: the meaning once the question is answered,
       the answer itself while it is still open (that tap is how he answers) */
    /* no popover on this page: leave every tap exactly as the page has it */
    var w = typeof window.openWordPopover === "function" ? t.closest(".w") : null;
    if (w) {
      var inChoice = w.closest(CHOICE);
      if (inChoice && !choiceState(inChoice).isButton) {
        e.stopPropagation();
        e.preventDefault();
        try { window.openWordPopover(w, w.textContent); } catch (err) {}
        return;
      }
    }
    var choice = t.closest(CHOICE);
    if (choice) answerTap(choice);
  }, true);

  /* ---------------- 3. meaning inside the sentence ---------------- */
  function aiBox() {
    var pop = document.getElementById("wordPopover");
    if (!pop) return null;
    var b = document.getElementById("stapAi");
    if (!b) {
      b = document.createElement("div");
      b.id = "stapAi";
      b.className = "wp-ctx on";
      b.setAttribute("data-stap", "1");
      pop.appendChild(b);
    }
    return b;
  }
  function reflow() {
    if (typeof window.positionWordPopover === "function") {
      try { window.positionWordPopover(); } catch (e) {}
    }
  }
  function say(text) {
    var b = aiBox();
    if (!b) return;
    b.textContent = text;
    reflow();
  }
  function blockOf(el) {
    var n = el;
    while (n && n !== document.body) {
      if (n.nodeType === 1) {
        if (n.hasAttribute && n.hasAttribute("data-content-id")) return n;
        var cl = n.classList;
        if (cl && (cl.contains("q-txt") || cl.contains("src-sent") || cl.contains("fq") ||
                   cl.contains("fa") || cl.contains("idea-txt") || cl.contains("ot"))) return n;
        if (n.tagName === "LI" || n.tagName === "P") return n;
      }
      n = n.parentElement;
    }
    return el.parentElement || el;
  }
  function sentenceFor(el, word) {
    var txt = "";
    try { txt = (blockOf(el).textContent || "").replace(/\s+/g, " ").trim(); } catch (e) {}
    if (!txt) return "";
    var i = txt.toLowerCase().indexOf(String(word).toLowerCase());
    if (i < 0) return txt.slice(0, 170);
    var from = Math.max(0, i - 100), to = Math.min(txt.length, i + word.length + 100);
    return txt.slice(from, to).trim();
  }
  function clean(t) {
    t = String(t || "").replace(/\s+/g, " ").trim();
    t = t.replace(/^(معلومة إضافية خارج المقرر|ملاحظة|معلومة)[:：\s-]*/i, "");
    t = t.replace(/^["'«»]+|["'«»]+$/g, "").trim();
    if (t.length > 220) {
      t = t.slice(0, 220);
      var cut = t.lastIndexOf(" ");
      if (cut > 120) t = t.slice(0, cut);
      t += "…";
    }
    return t;
  }
  function cacheGet(k) {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}")[k] || null; } catch (e) { return null; }
  }
  function cachePut(k, v) {
    try {
      var o = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
      o[k] = v;
      var keys = Object.keys(o);
      if (keys.length > 120) delete o[keys[0]];
      localStorage.setItem(CACHE_KEY, JSON.stringify(o));
    } catch (e) {}
  }
  function cooling() {
    try { return Number(localStorage.getItem(COOL_KEY) || 0) > Date.now(); } catch (e) { return false; }
  }
  function cool() {
    try { localStorage.setItem(COOL_KEY, String(Date.now() + 10 * 60 * 1000)); } catch (e) {}
  }
  var asked = 0;
  function enrich(el, raw) {
    var word = String(raw || (el && el.textContent) || "").replace(/[^A-Za-zÀ-ſ'’-]+/g, " ").trim();
    if (!word) return;
    word = word.split(/\s+/)[0];
    var sentence = sentenceFor(el, word);
    var key = (word + "|" + sentence.slice(0, 40)).toLowerCase();
    var hit = cacheGet(key);
    if (hit) { say(hit); return; }
    if (!navigator.onLine) { say("المعنى في الجملة محتاج نت. المعنى العام فوق شغال من غير نت."); return; }
    if (cooling()) { say("المعنى في الجملة وقف شوية (وصلنا للحد). المعنى العام فوق."); return; }
    if (!sentence) { say("المعنى في الجملة محتاج نت. المعنى العام فوق."); return; }
    say("بدور على معناها في الجملة…");
    var ticket = ++asked;
    var body = {
      mode: "assistant",
      m: "",
      q: 'قول معنى كلمة "' + word + '" في الجملة دي بالمصري في سطر واحد قصير جدًا (٨ كلمات بالكتير)، من غير أي مقدمة: ' + sentence,
      ctx: sentence
    };
    fetch(WORKER, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) { return { s: r.status, j: j }; })
        .catch(function () { return { s: r.status, j: {} }; });
    }).then(function (res) {
      if (ticket !== asked) return;
      if (res.s === 200 && res.j && res.j.text) {
        var text = clean(res.j.text);
        if (text) { cachePut(key, text); say(text); return; }
      }
      var err = String((res.j && res.j.error) || "");
      if (/^limit_|gemini_quota/.test(err)) {
        cool();
        say("المعنى في الجملة وقف شوية (وصلنا للحد). المعنى العام فوق.");
      } else {
        say("مش قادر أجيب المعنى في الجملة دلوقتي. المعنى العام فوق.");
      }
    }).catch(function () {
      if (ticket !== asked) return;
      say("محتاج نت للمعنى في الجملة. المعنى العام فوق شغال من غير نت.");
    });
  }
  function hookPopover() {
    if (typeof window.openWordPopover !== "function") return;
    if (window.openWordPopover.__stap) return;
    var orig = window.openWordPopover;
    var wrapped = function (el, raw) {
      var out = orig.apply(this, arguments);
      try { enrich(el, raw); } catch (e) {}
      return out;
    };
    wrapped.__stap = true;
    window.openWordPopover = wrapped;
  }

  /* ---------------- 4. words become tappable in every tab ---------------- */
  var PANEL_IDS = ["p-summary", "p-questions", "p-review"];
  var io = null;
  var scanTimer = null;
  function wrapBlock(b) {
    if (!b || b.nodeType !== 1) return;
    if (b.getAttribute("data-wr") === "1") return;
    if (b.closest && b.closest("#bookWrap")) return;
    try { window.postRender(b, true); } catch (e) {}
    b.setAttribute("data-wr", "1");
  }
  function scan() {
    if (typeof window.postRender !== "function") return;
    for (var p = 0; p < PANEL_IDS.length; p++) {
      var panel = document.getElementById(PANEL_IDS[p]);
      if (!panel) continue;
      var blocks = panel.querySelectorAll("[data-content-id]");
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        if (b.getAttribute("data-wr") === "1" || b.__stapQueued) continue;
        b.__stapQueued = 1;
        if (io) io.observe(b); else wrapBlock(b);
      }
    }
  }
  function queueScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 140);
  }
  function initWords() {
    if (typeof window.postRender !== "function") return;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          io.unobserve(entries[i].target);
          wrapBlock(entries[i].target);
        }
      }, { rootMargin: "450px 0px 450px 0px" });
    }
    try {
      new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest(".subtab,[data-tab],.nav")) setTimeout(scan, 220);
    }, true);
    scan();
  }

  function boot() {
    hookPopover();
    initWords();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
