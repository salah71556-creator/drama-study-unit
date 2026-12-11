/* Study tools for the drama book.
   1) فهرس الكتاب: built from the book's own structure pages (drama/index-data.json).
   2) قفل الأجزاء: the next part stays locked until the student passes a short test on the part he is leaving.
   3) اشرح بصوتك: he explains the page aloud, we transcribe it and grade it against the page. */
(function () {
  "use strict";

  var WORKER = "https://study-ai.salah-study.workers.dev";
  var LS_GATE = "drama_full_gate_v1";
  var DATA = null, DATA_P = null;
  var API = null;            /* the mounted reader */
  var suppress = 0;          /* >0 while we move the reader ourselves */
  var pending = null;        /* page we were trying to reach when the gate fired */
  var skipped = {};          /* session-only skips */
  var quiz = null;           /* running quiz state */

  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function page() { return (window.S && typeof S.page === "number") ? S.page : 0; }
  function total() { return (window.BOOK_PAGES && BOOK_PAGES.length) || 89; }
  function msg(ar, en) { return (window.S && S.lang === "en") ? en : ar; }

  /* ---------- data ---------- */
  function loadData() {
    if (DATA) return Promise.resolve(DATA);
    if (DATA_P) return DATA_P;
    DATA_P = fetch("index-data.json", { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("data");
      return r.json();
    }).then(function (j) { DATA = j; return j; }).catch(function (e) {
      DATA_P = null; throw e;
    });
    return DATA_P;
  }

  function gateFor(p) {
    if (!DATA) return null;
    var g = DATA.gates;
    for (var i = 0; i < g.length; i++) if (p >= g[i].start && p <= g[i].end) return g[i];
    return null;
  }
  function unitKey(g) { return g.from + "-" + g.to; }
  function gateLabel(g) {
    return g.from === g.to ? (g.from + " " + g.title) : (g.from + " – " + g.to + " " + g.title);
  }
  function gateChip(g) {
    var n = el("span", "st-seg");
    n.setAttribute("dir", "ltr");
    var b = el("b", null, (g.from === g.to) ? g.from : (g.from + " \u2192 " + g.to));
    var i = el("i", null, g.title);
    n.appendChild(b);
    n.appendChild(i);
    return n;
  }

  /* ---------- saved state ---------- */
  function readStore() {
    try { return JSON.parse(localStorage.getItem(LS_GATE) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeStore(o) {
    try { localStorage.setItem(LS_GATE, JSON.stringify(o)); } catch (e) {}
  }
  function attempt(g) {
    var s = readStore();
    var r = s[unitKey(g)];
    return (r && typeof r.score === "number" && r.n) ? r : null;
  }
  function passed(g) {
    var r = attempt(g);
    return !!(r && r.score / r.n >= 0.8);
  }
  function bandOf(score, n) {
    if (!n || typeof score !== "number") return null;
    var p = score / n;
    if (p >= 0.8) return { k: "mastered", t: "أتقنت" };
    if (p >= 0.6) return { k: "partial", t: "فهم جزئي" };
    return { k: "review", t: "راجع" };
  }
  function bandFor(g) {
    var r = attempt(g);
    return r ? bandOf(r.score, r.n) : null;
  }
  function markAttempt(g, score, n) {
    var s = readStore();
    var prev = s[unitKey(g)] || {};
    var b = bandOf(score, n);
    s[unitKey(g)] = {
      score: score, n: n, at: Date.now(),
      pass: !!(b && b.k === "mastered"),
      best: Math.max(score, typeof prev.best === "number" ? prev.best : 0)
    };
    writeStore(s);
  }

  /* ---------- sheet plumbing ---------- */
  var sheets = {};
  function sheet(id, cls) {
    if (sheets[id]) return sheets[id];
    var wrap = el("div", "st-sheet " + (cls || ""));
    wrap.id = id;
    var bg = el("div", "st-bg");
    var panel = el("div", "st-panel");
    wrap.appendChild(bg);
    wrap.appendChild(panel);
    bg.addEventListener("click", function () { closeSheet(id); });
    document.body.appendChild(wrap);
    sheets[id] = { wrap: wrap, panel: panel };
    return sheets[id];
  }
  function openSheet(id) {
    var s = sheets[id];
    if (!s) return;
    s.wrap.classList.add("on");
    document.documentElement.classList.add("st-lock");
  }
  function closeSheet(id) {
    var s = sheets[id];
    if (!s) return;
    s.wrap.classList.remove("on");
    if (!document.querySelector(".st-sheet.on")) document.documentElement.classList.remove("st-lock");
  }
  function head(title, sub) {
    var h = el("div", "st-head");
    var box = el("div", "st-head-t");
    box.appendChild(el("div", "st-title", title));
    if (sub) box.appendChild(el("div", "st-sub", sub));
    h.appendChild(box);
    var x = el("button", "st-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    h.appendChild(x);
    return { node: h, x: x };
  }

  /* one retry when Google's per-minute image quota trips, it clears in seconds */
  function postOnce(body) {
    return fetch(WORKER, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) { return { s: r.status, j: j }; }).catch(function () { return { s: r.status, j: {} }; });
    });
  }
  function postWorker(body) {
    return postOnce(body).then(function (res) {
      var e = res.j && res.j.error;
      if (e === "gemini_quota" || res.s === 429) {
        return new Promise(function (ok) { setTimeout(ok, 4000); }).then(function () { return postOnce(body); });
      }
      return res;
    });
  }

  /* ---------- 1. index ---------- */
  var idxUnit = 0;

  function currentSection(p) {
    if (!DATA) return null;
    var best = null;
    DATA.units.forEach(function (u) {
      u.items.forEach(function (it) {
        if (it.p <= p && (!best || it.p >= best.p)) best = it;
      });
    });
    if (!best && DATA.units.length && DATA.units[0].items.length) best = DATA.units[0].items[0];
    return best;
  }

  function openIndex() {
    loadData().then(function () {
      var s = sheet("stIdx", "st-tall");
      s.panel.innerHTML = "";
      var h = head("فهرس الكتاب", "من صفحات البنية في الكتاب نفسه");
      h.x.addEventListener("click", function () { closeSheet("stIdx"); });
      s.panel.appendChild(h.node);

      var tabs = el("div", "st-tabs");
      DATA.units.forEach(function (u, i) {
        var b = el("button", "st-tab" + (i === idxUnit ? " on" : ""));
        b.type = "button";
        b.appendChild(el("span", "st-tab-ar", u.ar));
        b.appendChild(el("span", "st-tab-en", u.en));
        b.addEventListener("click", function () {
          idxUnit = i;
          renderIndexList();
          Array.prototype.forEach.call(tabs.children, function (c, k) { c.classList.toggle("on", k === i); });
        });
        tabs.appendChild(b);
      });
      s.panel.appendChild(tabs);

      var list = el("div", "st-list");
      list.id = "stIdxList";
      s.panel.appendChild(list);
      renderIndexList();
      openSheet("stIdx");
    }).catch(function () {
      toast(msg("الفهرس مش راضي يفتح دلوقتي.", "The index did not load."));
    });
  }

  function renderIndexList() {
    var list = document.getElementById("stIdxList");
    if (!list || !DATA) return;
    var u = DATA.units[idxUnit];
    var here = currentSection(page());
    list.innerHTML = "";
    u.items.forEach(function (it) {
      var row = el("button", "st-row" + (here && here.n === it.n ? " cur" : ""));
      row.type = "button";
      row.appendChild(el("span", "st-num", it.n));
      var t = el("span", "st-t");
      t.appendChild(el("span", "st-tt", it.t));
      if (here && here.n === it.n) t.appendChild(el("span", "st-here", "أنت هنا"));
      row.appendChild(t);
      row.appendChild(el("span", "st-p", String(it.p + 1)));
      row.addEventListener("click", function () {
        closeSheet("stIdx");
        jumpTo(it.p);
      });
      list.appendChild(row);
    });
    var cur = list.querySelector(".st-row.cur");
    if (cur && cur.scrollIntoView) {
      setTimeout(function () { try { cur.scrollIntoView({ block: "center" }); } catch (e) {} }, 30);
    }
  }

  /* ---------- 2. gates ---------- */
  function refreshGateHint() {
    if (!DATA) return;
    var g = gateFor(page());
    var b = g ? bandFor(g) : null;
    var nb = document.getElementById("nextPgBtn");
    if (nb) {
      nb.classList.remove("st-gated", "st-b-mastered", "st-b-partial", "st-b-review", "st-b-none");
      if (g) nb.classList.add("st-gated", "st-b-" + (b ? b.k : "none"));
      nb.setAttribute("aria-label", b ? ("إتقان الجزء: " + b.t) : "الصفحة التالية");
    }
    var chip = document.getElementById("stMasBtn");
    if (chip) {
      var lab = chip.querySelector(".st-mlab");
      if (lab) lab.textContent = b ? b.t : "امتحن";
      chip.classList.remove("st-m-mastered", "st-m-partial", "st-m-review", "st-m-none");
      chip.classList.add("st-m-" + (b ? b.k : "none"));
      chip.setAttribute("aria-label", "إتقان الجزء: " + (b ? b.t : "لسه مامتحنتش"));
    }
  }

  /* called from the reader for every page change; returns true when it must be stopped */
  /* Movement is never stopped. The old gate is a mastery indicator now: it tells him
     where he stands and offers the check, and he decides. */
  function blockMove(target) {
    return false;
  }

  function questionsFor(g) {
    var T = window.TRAIN_QUESTIONS || [];
    var out = [];
    for (var i = 0; i < T.length; i++) {
      var q = T[i];
      if (q && q.opts && q.opts.length >= 3 && typeof q.correct === "number" &&
          q.page != null && q.page >= g.start && q.page <= g.end) out.push(q);
    }
    return out;
  }

  function showMastery(g) {
    var s = sheet("stLock");
    s.panel.innerHTML = "";
    var box = el("div", "st-lockbox");
    var ic = el("div", "st-lockic");
    ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
    box.appendChild(ic);
    var r = attempt(g);
    var b = bandFor(g);
    box.appendChild(el("div", "st-lockt", b ? b.t : "لسه مامتحنتش على الجزء ده"));
    box.appendChild(el("div", "st-locksub", "الجزء اللي إنت فيه:"));
    box.appendChild(gateChip(g));
    if (r) {
      var sc = el("div", "st-lockscore", "آخر نتيجة: " + r.score + " / " + r.n);
      box.appendChild(sc);
    }
    box.appendChild(el("p", "st-lockp", "الامتحان 5 أسئلة قصيرة من الجزء ده، ونتيجته بتوريك إنت فين:"));
    box.appendChild(el("p", "st-lockp2", "أقل من 60%: راجع · من 60 لـ 79%: فهم جزئي · 80% وأكتر: أتقنت."));
    box.appendChild(el("p", "st-lockp2", "مفيش قفل على الصفحات. تقدر تكمّل في أي وقت، والامتحان اختياري."));
    var go = el("button", "st-primary", r ? "امتحن تاني" : "امتحن على الجزء ده");
    go.type = "button";
    go.addEventListener("click", function () { closeSheet("stLock"); startQuiz(g); });
    box.appendChild(go);
    var skip = el("button", "st-ghost", "مش دلوقتي");
    skip.type = "button";
    skip.addEventListener("click", function () { closeSheet("stLock"); });
    box.appendChild(skip);
    s.panel.appendChild(box);
    openSheet("stLock");
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function startQuiz(g) {
    var pool = shuffle(questionsFor(g).slice());
    var qs = pool.slice(0, Math.min(5, pool.length));
    quiz = { g: g, qs: qs, i: 0, right: 0, answered: false, target: pending };
    pending = null;
    renderQuiz();
  }

  function renderQuiz() {
    var s = sheet("stQuiz");
    s.panel.innerHTML = "";
    var h = head("امتحان سريع", null);
    var sub = el("div", "st-sub st-subchip");
    sub.appendChild(gateChip(quiz.g));
    h.node.querySelector(".st-head-t").appendChild(sub);
    h.x.addEventListener("click", function () { closeSheet("stQuiz"); quiz = null; refreshGateHint(); });
    s.panel.appendChild(h.node);

    var bar = el("div", "st-qbar");
    var fill = el("i");
    fill.style.width = Math.round((quiz.i / quiz.qs.length) * 100) + "%";
    bar.appendChild(fill);
    s.panel.appendChild(bar);

    var q = quiz.qs[quiz.i];
    var card = el("div", "st-qcard");
    card.appendChild(el("div", "st-qcount", "سؤال " + (quiz.i + 1) + " من " + quiz.qs.length));
    card.appendChild(el("div", "st-qtext", q.q));
    var opts = el("div", "st-opts");
    q.opts.forEach(function (o, k) {
      var b = el("button", "st-opt");
      b.type = "button";
      b.appendChild(el("span", "st-lt", "ABCD"[k] || String(k + 1)));
      b.appendChild(el("span", "st-ot", o));
      b.addEventListener("click", function () { answer(k, b, opts); });
      opts.appendChild(b);
    });
    card.appendChild(opts);
    var next = el("button", "st-primary st-next", "التالي");
    next.type = "button";
    next.disabled = true;
    next.addEventListener("click", function () { nextQ(); });
    card.appendChild(next);
    s.panel.appendChild(card);
    quiz.nextBtn = next;
    openSheet("stQuiz");
  }

  function answer(k, btn, opts) {
    if (quiz.answered) return;
    quiz.answered = true;
    var q = quiz.qs[quiz.i];
    Array.prototype.forEach.call(opts.children, function (c, i) {
      if (i === q.correct) c.classList.add("ok");
      if (i === k && i !== q.correct) c.classList.add("bad");
    });
    if (k === q.correct) quiz.right++;
    else mstAdd({ q: q.q, opts: q.opts, correct: q.correct, chosen: k, page: q.page, src: "quiz" });
    quiz.nextBtn.disabled = false;
    quiz.nextBtn.textContent = (quiz.i + 1 >= quiz.qs.length) ? "شوف النتيجة" : "التالي";
    quiz.nextBtn.focus && quiz.nextBtn.focus();
  }

  function nextQ() {
    quiz.answered = false;
    if (quiz.i + 1 >= quiz.qs.length) { finishQuiz(); return; }
    quiz.i++;
    renderQuiz();
  }

  function finishQuiz() {
    var g = quiz.g, n = quiz.qs.length, right = quiz.right;
    var b = bandOf(right, n);
    var ok = !!(b && b.k === "mastered");
    var s = sheet("stQuiz");
    s.panel.innerHTML = "";
    var h = head("نتيجة الامتحان", null);
    var sub2 = el("div", "st-sub st-subchip");
    sub2.appendChild(gateChip(g));
    h.node.querySelector(".st-head-t").appendChild(sub2);
    h.x.addEventListener("click", function () { closeSheet("stQuiz"); refreshGateHint(); });
    s.panel.appendChild(h.node);
    var box = el("div", "st-resbox " + (ok ? "ok" : "bad"));
    box.appendChild(el("div", "st-score", right + " / " + n));
    box.appendChild(el("div", "st-verdict", ok ? "أتقنت. تمام كده." : (b && b.k === "partial" ? "فهم جزئي. محتاج مراجعة خفيفة." : "راجع الجزء ده تاني قبل ما تكمّل.")));
    s.panel.appendChild(box);

    markAttempt(g, right, n);
    if (ok) {
      var go = el("button", "st-primary", "كمّل للجزء اللي بعده");
      go.type = "button";
      go.addEventListener("click", function () {
        closeSheet("stQuiz");
        refreshGateHint();
        jumpTo(g.end + 1, true);
      });
      s.panel.appendChild(go);
      var later = el("button", "st-ghost", "مش دلوقتي");
      later.type = "button";
      later.addEventListener("click", function () { closeSheet("stQuiz"); refreshGateHint(); });
      s.panel.appendChild(later);
    } else {
      var pages = el("div", "st-pages");
      pages.appendChild(el("div", "st-pages-t", "الصفحات اللي ترجعلها:"));
      var wrap = el("div", "st-chips");
      for (var p = g.start; p <= g.end; p++) {
        (function (pp) {
          var c = el("button", "st-chip", String(pp + 1));
          c.type = "button";
          c.addEventListener("click", function () {
            closeSheet("stQuiz");
            jumpTo(pp, true);
          });
          wrap.appendChild(c);
        })(p);
      }
      pages.appendChild(wrap);
      s.panel.appendChild(pages);
      var again = el("button", "st-primary", "امتحن تاني");
      again.type = "button";
      again.addEventListener("click", function () { startQuiz(g); });
      s.panel.appendChild(again);
      var cont = el("button", "st-ghost", "كمّل عادي");
      cont.type = "button";
      cont.addEventListener("click", function () { closeSheet("stQuiz"); refreshGateHint(); });
      s.panel.appendChild(cont);
    }
    quiz = null;
    openSheet("stQuiz");
  }

  /* ---------- jumping ---------- */
  function jumpTo(p, force) {
    p = Math.max(0, Math.min(total() - 1, p));
    if (!force && blockMove(p)) return;
    if (window.S) S.page = p;
    try {
      if (window.markPageRead) window.markPageRead(p);
      if (window.saveProgress) window.saveProgress();
      if (window.updatePill) window.updatePill();
      if (window.updateHome) window.updateHome();
    } catch (e) {}
    if (API && API.setPage) {
      suppress++;
      try { API.setPage(p + 1); } catch (e) {}
      suppress--;
    } else if (window.renderBook) {
      window.renderBook(p);
    }
    try { if (window.go) window.go("book"); } catch (e) {}
    refreshGateHint();
  }

  /* ---------- 3. voice explain ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var SPK = window.speechSynthesis || null;
  var rec = null, recOn = false, heard = "", interim = "", recT0 = 0, tick = null;

  function voiceBox() {
    var host = document.getElementById("asst");
    if (!host) return null;
    var box = host.querySelector(".st-voice");
    if (box) return box;
    box = el("div", "st-voice");
    var row0 = el("div", "st-vrow");
    var btn = el("button", "st-round st-mic");
    btn.type = "button";
    btn.id = "stVoiceBtn";
    btn.setAttribute("aria-label", "اشرح الصفحة بصوتك");
    btn.title = "اشرح الصفحة بصوتك";
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5M8.5 21.5h7"/></svg><span class="st-stop" aria-hidden="true"></span>';
    btn.addEventListener("click", function () { recOn ? stopRec() : startRec(); });
    row0.appendChild(btn);
    var pbtn = el("button", "st-vbtn st-vbtn2");
    pbtn.type = "button";
    pbtn.id = "stPhotoBtn";
    pbtn.setAttribute("aria-label", "صوّر صفحة وأنا أشرحها");
    pbtn.innerHTML = '<span class="st-vic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.2"/></svg></span><span class="st-vtx">صوّر صفحة</span>';
    pbtn.addEventListener("click", function () { photoIntro(); });
    row0.appendChild(pbtn);
    box.appendChild(row0);
    var live = el("div", "st-vlive");
    live.id = "stVoiceLive";
    live.hidden = true;
    box.appendChild(live);
    var out = el("div", "st-vout");
    out.id = "stVoiceOut";
    out.hidden = true;
    box.appendChild(out);
    var row = host.querySelector(".asst-row");
    if (row && row.parentNode) row.parentNode.insertBefore(box, row.nextSibling);
    else host.appendChild(box);
    return box;
  }

  function vbtn() { return document.getElementById("stVoiceBtn"); }
  function setBtn(state, label) {
    var b = vbtn();
    if (!b) return;
    b.classList.toggle("on", state === "rec");
    b.classList.toggle("busy", state === "busy");
    b.setAttribute("aria-label", label || (state === "rec" ? "وقّف التسجيل" : "اشرح الصفحة بصوتك"));
  }
  function live(t) {
    var l = document.getElementById("stVoiceLive");
    if (!l) return;
    l.hidden = !t;
    l.textContent = t || "";
  }
  function vout(html) {
    var o = document.getElementById("stVoiceOut");
    if (!o) return;
    o.hidden = !html;
    o.innerHTML = html || "";
  }

  function startRec() {
    if (!SR) {
      vout('<div class="st-note">المتصفح ده مش بيدعم التسجيل بالصوت. اكتب سؤالك في المساعد تحت.</div>');
      return;
    }
    if (!navigator.onLine) {
      vout('<div class="st-note">التصحيح محتاج نت. الكتاب شغال عادي.</div>');
      return;
    }
    vout("");
    heard = ""; interim = "";
    try { rec = new SR(); } catch (e) { vout('<div class="st-note">التسجيل مش شغال دلوقتي.</div>'); return; }
    rec.lang = "ar-EG";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onstart = function () {
      recOn = true; recT0 = Date.now();
      setBtn("rec", "وقّف التسجيل · 0:00");
      live("بسمعك… اتكلم براحتك.");
      clearInterval(tick);
      tick = setInterval(function () {
        var s = Math.floor((Date.now() - recT0) / 1000);
        var clock = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
        live((heard + interim).trim() ? ((heard + interim).trim() + "  ·  " + clock) : ("بسمعك… " + clock));
      }, 500);
    };
    rec.onresult = function (ev) {
      var add = "", itm = "";
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (r.isFinal) add += r[0].transcript + " ";
        else itm += r[0].transcript;
      }
      if (add) heard += add;
      interim = itm;
      live((heard + interim).trim() || "بسمعك…");
    };
    rec.onerror = function (ev) {
      var c = ev && ev.error;
      stopRec(true);
      if (c === "not-allowed" || c === "service-not-allowed") {
        vout('<div class="st-note">المايك مش مسموح. اسمح للموقع يستخدم المايك من إعدادات المتصفح.</div>');
      } else if (c === "no-speech") {
        vout('<div class="st-note">مسعتش حاجة. جرّب تاني واتكلم أقرب للمايك.</div>');
      } else if (c !== "aborted") {
        vout('<div class="st-note">التسجيل وقف. جرّب تاني.</div>');
      }
    };
    rec.onend = function () {
      if (!recOn) return;
      /* the engine stops on a long pause; start it again while he is still recording */
      try { rec.start(); return; } catch (e) {}
      stopRec();
    };
    try { rec.start(); } catch (e) {
      vout('<div class="st-note">التسجيل مش شغال دلوقتي. جرّب تاني.</div>');
    }
  }

  function stopRec(silent) {
    recOn = false;
    clearInterval(tick);
    setBtn("idle");
    try { if (rec) rec.stop(); } catch (e) {}
    rec = null;
    if (silent) return;
    var text = (heard + " " + interim).replace(/\s+/g, " ").trim();
    live("");
    if (text.length < 8) {
      vout('<div class="st-note">مسعتش شرح كفاية. جرّب تاني واتكلم أطول شوية.</div>');
      return;
    }
    grade(text);
  }

  function pageText() {
    var idx = page();
    var T = window.__stTexts;
    if (T && T[idx]) return String(T[idx]);
    return "";
  }

  function loadTexts() {
    if (window.__stTexts) return Promise.resolve(window.__stTexts);
    return fetch("../books/pages/drama/text.json", { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("text"); return r.json(); })
      .then(function (j) { window.__stTexts = j; return j; });
  }

  function grade(text) {
    setBtn("busy", "بقيّم شرحك…");
    vout('<div class="st-note">بسمعك… بقيّم اللي قلته على نص الصفحة.</div>');
    loadTexts().then(function (list) {
      var t = String(list[page()] || "").replace(/\s+/g, " ").trim();
      if (t.length < 60) throw new Error("thin");
      if (t.length > 12000) t = t.slice(0, 12000);
      var prompt = "الطالب بيشرح الصفحة دي بكلامه هو. قيّم شرحه من نص الصفحة بس.\n" +
        "اكتب ٣ سطور بس بالظبط، كل سطر يبدأ بكلمة من دول وبعدها نقطتين:\n" +
        "صح: اللي قاله صح\nناقص: اللي نسي أو ماقلوش\nغلط: اللي قاله غلط\n" +
        "لو مفيش غلط اكتب في سطر غلط: مفيش. بالمصري، من غير أي كلام تاني.\n" +
        "شرح الطالب: " + text;
      return postWorker({ mode: "assistant", m: "maqrar", q: prompt, ctx: t });
    }).then(function (res) {
      setBtn("idle");
      if (res.s === 200 && res.j && res.j.text) { renderGrade(res.j.text, text); return; }
      var e = res.j && res.j.error, m = "حصلت مشكلة، جرّب تاني.";
      if (e === "limit_hour" || e === "limit_day" || e === "limit_global" || e === "gemini_quota") {
        m = "وصلنا للحد المسموح دلوقتي. جرّب بعد شوية.";
      } else if (e === "busy") {
        m = "الخدمة مشغولة دلوقتي، جرّب بعد دقيقة.";
      }
      vout('<div class="st-note">' + m + '</div>');
    }).catch(function () {
      setBtn("idle");
      vout('<div class="st-note">مش قادر أقيّم دلوقتي. جرّب تاني.</div>');
    });
  }

  function split(text) {
    var s = String(text || "").replace(/\r/g, "");
    s = s.replace(/^\s*(من المقرر|معلومة إضافية خارج المقرر|شرح مبني على المقرر|مساعد المنصة)\s*:?\s*/,"");
    var cut = s.indexOf("المادة:");
    if (cut > 0) s = s.slice(0, cut);
    var out = { right: "", missing: "", wrong: "" };
    s.split(/\n+/).forEach(function (line) {
      var l = line.replace(/^[\s\-•*✅➕❌]+/, "").trim();
      var m = l.match(/^(صح|ناقص|غلط)\s*:?\s*(.*)$/);
      if (!m) {
        if (out.right && !out.missing && !out.wrong) out.right += " " + l;
        return;
      }
      var k = m[1] === "صح" ? "right" : (m[1] === "ناقص" ? "missing" : "wrong");
      out[k] = (out[k] ? out[k] + " " : "") + m[2].trim();
    });
    return out;
  }

  function renderGrade(raw, said) {
    var p = split(raw);
    if (!p.right && !p.missing && !p.wrong) {
      vout('<div class="st-grade"><div class="st-g-h">تقييم شرحك</div><div class="st-g-b">' + esc(raw) + '</div></div>');
      return;
    }
    function blk(kind, label, body, icon) {
      if (!body) return "";
      return '<div class="st-g st-' + kind + '"><div class="st-g-h"><span class="st-g-i">' + icon + '</span>' + label + '</div><div class="st-g-b">' + esc(body) + '</div></div>';
    }
    var html = '<div class="st-grade">' +
      '<div class="st-g-said"><span>اللي قلته</span>' + esc(said) + '</div>' +
      blk("ok", "صح", p.right, "✓") +
      blk("miss", "ناقص", p.missing, "+") +
      blk("bad", "غلط", p.wrong, "✕") +
      '<button type="button" class="st-speak" id="stSpeak">🔊 اسمع التقييم</button>' +
      '</div>';
    vout(html);
    var sp = document.getElementById("stSpeak");
    if (sp) sp.addEventListener("click", function () {
      if (!SPK) { sp.textContent = "الصوت مش متاح هنا"; return; }
      if (SPK.speaking) { SPK.cancel(); sp.textContent = "🔊 اسمع التقييم"; return; }
      var u = new SpeechSynthesisUtterance("صح: " + (p.right || "مفيش") + ". ناقص: " + (p.missing || "مفيش") + ". غلط: " + (p.wrong || "مفيش"));
      u.lang = "ar-EG";
      var vs = SPK.getVoices() || [];
      for (var i = 0; i < vs.length; i++) if (/^ar/i.test(vs[i].lang || "")) { u.voice = vs[i]; break; }
      u.onend = function () { sp.textContent = "🔊 اسمع التقييم"; };
      sp.textContent = "⏹ وقّف";
      SPK.speak(u);
    });
  }

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; });
  }

  function toast(m) {
    var t = document.getElementById("toast"), s = document.getElementById("toastMsg");
    if (!t || !s) return;
    s.textContent = m;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }


  /* ---------- 4. a photographed page ---------- */
  var LS_PHOTO = "drama_full_photo_v1";
  var photoBusy = false;

  function hashStr(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + "-" + str.length.toString(36);
  }
  function photoCache() {
    try { return JSON.parse(localStorage.getItem(LS_PHOTO) || "{}") || {}; } catch (e) { return {}; }
  }
  function photoSave(k, text) {
    var c = photoCache();
    c[k] = { t: text, at: Date.now() };
    var ks = Object.keys(c);
    if (ks.length > 24) {
      ks.sort(function (a, b) { return (c[a].at || 0) - (c[b].at || 0); });
      for (var i = 0; i < ks.length - 24; i++) delete c[ks[i]];
    }
    try { localStorage.setItem(LS_PHOTO, JSON.stringify(c)); } catch (e) {}
  }

  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), fr = new FileReader();
      fr.onload = function () {
        img.onload = function () {
          var max = 1400, w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) { rej(new Error("image")); return; }
          if (Math.max(w, h) > max) { var k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
          var c = document.createElement("canvas");
          c.width = w; c.height = h;
          var g = c.getContext("2d");
          g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
          g.drawImage(img, 0, 0, w, h);
          var d = c.toDataURL("image/jpeg", 0.82);
          res({ b64: d.split(",")[1], mime: "image/jpeg", thumb: d });
        };
        img.onerror = function () { rej(new Error("image")); };
        img.src = fr.result;
      };
      fr.onerror = function () { rej(new Error("read")); };
      fr.readAsDataURL(file);
    });
  }

  function photoPanel() {
    var s = sheet("stPhoto", "st-tall");
    s.panel.innerHTML = "";
    var h = head("صفحة مصوّرة", "أي صفحة من أي كتاب أو من نوتاتك");
    h.x.addEventListener("click", function () { closeSheet("stPhoto"); });
    s.panel.appendChild(h.node);
    var body = el("div", "st-phbody");
    body.id = "stPhBody";
    s.panel.appendChild(body);
    return body;
  }

  function photoIntro() {
    var body = photoPanel();
    var box = el("div", "st-phintro");
    box.appendChild(el("div", "st-pht", "صوّر الصفحة وأنا أقراها وأشرحها لك"));
    box.appendChild(el("div", "st-php", "الصورة تطلع واضحة، والإضاءة تكون على الورق. الشرح بالمصري، والمصطلح الإنجليزي زي ما هو."));
    var b = el("button", "st-primary", "اختار صورة أو صوّر");
    b.type = "button";
    b.addEventListener("click", pickPhoto);
    box.appendChild(b);
    body.appendChild(box);
    openSheet("stPhoto");
  }

  function pickPhoto() {
    var inp = document.getElementById("stPhInput");
    if (!inp) {
      inp = el("input");
      inp.type = "file";
      inp.accept = "image/*";
      inp.id = "stPhInput";
      inp.setAttribute("capture", "environment");
      inp.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
      inp.addEventListener("change", function () {
        var f = inp.files && inp.files[0];
        inp.value = "";
        if (f) readPhoto(f);
      });
      document.body.appendChild(inp);
    }
    inp.click();
  }

  function phBusy(text, thumb) {
    var body = document.getElementById("stPhBody");
    if (!body) return;
    body.innerHTML = "";
    if (thumb) {
      var im = el("img", "st-phthumb");
      im.src = thumb;
      im.alt = "";
      body.appendChild(im);
    }
    var w = el("div", "st-phwait");
    w.appendChild(el("div", "st-spin"));
    w.appendChild(el("div", "st-phwt", text));
    body.appendChild(w);
  }

  function readPhoto(file) {
    if (photoBusy) return;
    if (!file.type || file.type.indexOf("image/") !== 0) {
      var b0 = document.getElementById("stPhBody");
      if (b0) b0.innerHTML = '<div class="st-note">ده مش ملف صورة. اختار صورة من الكاميرا أو من الجهاز.</div>';
      return;
    }
    if (!navigator.onLine) {
      var b1 = document.getElementById("stPhBody");
      if (b1) b1.innerHTML = '<div class="st-note">قراية الصورة محتاجة نت. الكتاب شغال عادي.</div>';
      return;
    }
    photoBusy = true;
    phBusy("بجهّز الصورة…", null);
    shrink(file).then(function (img) {
      var key = hashStr(img.b64);
      var hit = photoCache()[key];
      if (hit && hit.t) { photoBusy = false; showPhotoResult(hit.t, img.thumb, true); return; }
      var t0 = Date.now();
      var tick = setInterval(function () {
        var s = Math.round((Date.now() - t0) / 1000);
        var wt = document.querySelector(".st-phwt");
        if (wt) wt.textContent = "بقرا الصفحة… " + s + " ثانية";
      }, 1000);
      var ask = "اقرا الصفحة اللي في الصورة. اشرحها لطالب جامعي بالمصري.\n" +
        "مضمون بس من غير كلام زيادة. اكتب 3 سطور بس، كل سطر يبدأ بكلمة من دول:\n" +
        "الموضوع: سطر واحد\nالخلاصة: سطرين كتير\nالمهم: 3 نقط قصيرة بينهم فاصلة\n" +
        "سيب المصطلح الإنجليزي بين قوسين زي ما هو مكتوب في الصفحة.";
      return postWorker({ mode: "vision", image: img.b64, mime: img.mime, ask: ask }).then(function (res) {
        clearInterval(tick);
        photoBusy = false;
        if (res.s === 200 && res.j && res.j.text) {
          photoSave(key, res.j.text);
          showPhotoResult(res.j.text, img.thumb, false);
          return;
        }
        var e = res.j && res.j.error, m = "مش قادر أقرا الصورة دلوقتي. جرّب تاني.";
        if (e === "bad_mode" || e === "unknown_mode") m = "قراية الصور لسه بتتظبط. جرّب تاني بعد شوية.";
        else if (e === "limit_hour" || e === "limit_day" || e === "limit_global" || e === "gemini_quota") m = "وصلنا للحد المسموح دلوقتي. جرّب بعد شوية.";
        else if (e === "too_large") m = "الصورة كبيرة. صوّرها تاني أو صغّرها شوية.";
        else if (e === "busy") m = "الخدمة مشغولة دلوقتي، جرّب بعد دقيقة.";
        var body = document.getElementById("stPhBody");
        if (body) {
          body.innerHTML = '<div class="st-note">' + m + '</div>';
          var again = el("button", "st-primary", "جرّب صورة تانية");
          again.type = "button";
          again.addEventListener("click", pickPhoto);
          body.appendChild(again);
        }
      });
    }).catch(function () {
      photoBusy = false;
      var body = document.getElementById("stPhBody");
      if (body) body.innerHTML = '<div class="st-note">مش قادر أفتح الصورة دي. جرّب صورة تانية.</div>';
    });
  }

  function showPhotoResult(raw, thumb, cached) {
    var body = document.getElementById("stPhBody");
    if (!body) return;
    body.innerHTML = "";
    if (thumb) {
      var im = el("img", "st-phthumb");
      im.src = thumb;
      im.alt = "";
      body.appendChild(im);
    }
    var parts = { subject: "", summary: "", key: "" };
    String(raw || "").split(/\n+/).forEach(function (line) {
      var l = line.replace(/^[\s\-•*]+/, "").trim();
      var m = l.match(/^(الموضوع|الخلاصة|المهم)\s*:?\s*(.*)$/);
      if (m) {
        var k = m[1] === "الموضوع" ? "subject" : (m[1] === "الخلاصة" ? "summary" : "key");
        parts[k] = (parts[k] ? parts[k] + " " : "") + m[2].trim();
      } else if (parts.summary && !parts.key) {
        parts.summary += " " + l;
      }
    });
    var wrap = el("div", "st-phres");
    if (parts.subject) wrap.appendChild(el("div", "st-phsubject", parts.subject));
    if (parts.summary) {
      var b = el("div", "st-phblock");
      b.appendChild(el("div", "st-phh", "الخلاصة"));
      b.appendChild(el("div", "st-phb", parts.summary));
      wrap.appendChild(b);
    }
    if (parts.key) {
      var b2 = el("div", "st-phblock");
      b2.appendChild(el("div", "st-phh", "المهم"));
      var ul = el("ul", "st-phul");
      parts.key.split(/\s*[,،]\s*/).forEach(function (x) {
        if (x.trim()) ul.appendChild(el("li", null, x.trim()));
      });
      b2.appendChild(ul);
      wrap.appendChild(b2);
    }
    if (!parts.subject && !parts.summary && !parts.key) {
      var b3 = el("div", "st-phblock");
      b3.appendChild(el("div", "st-phh", "اللي في الصفحة"));
      b3.appendChild(el("div", "st-phb", String(raw || "")));
      wrap.appendChild(b3);
    }
    if (cached) wrap.appendChild(el("div", "st-phcached", "الصفحة دي اتقرت قبل كده، مفيش استهلاك جديد."));
    body.appendChild(wrap);

    var speakText = [parts.subject, parts.summary, parts.key].filter(Boolean).join(". ");
    var row = el("div", "st-phrow");
    var sp = el("button", "st-phspk", "🔊 اسمع الشرح");
    sp.type = "button";
    sp.addEventListener("click", function () {
      if (!SPK) { sp.textContent = "الصوت مش متاح هنا"; return; }
      if (SPK.speaking) { SPK.cancel(); sp.textContent = "🔊 اسمع الشرح"; return; }
      var u = new SpeechSynthesisUtterance(speakText || String(raw || ""));
      u.lang = "ar-EG";
      var vs = SPK.getVoices() || [];
      for (var i = 0; i < vs.length; i++) if (/^ar/i.test(vs[i].lang || "")) { u.voice = vs[i]; break; }
      u.onend = function () { sp.textContent = "🔊 اسمع الشرح"; };
      sp.textContent = "⏹ وقّف";
      SPK.speak(u);
    });
    row.appendChild(sp);
    var again = el("button", "st-phagain", "صورة تانية");
    again.type = "button";
    again.addEventListener("click", pickPhoto);
    row.appendChild(again);
    body.appendChild(row);
  }

  /* ---------- 4. mistake tracker ---------- */
  var LS_MST = "drama_full_mistakes_v1";
  var H6 = 6 * 3600 * 1000, D1 = 24 * 3600 * 1000, D7 = 7 * D1;

  function mstRead() {
    try {
      var o = JSON.parse(localStorage.getItem(LS_MST) || "{}");
      return (o && o.items) || [];
    } catch (e) { return []; }
  }
  function mstWrite(items) {
    try { localStorage.setItem(LS_MST, JSON.stringify({ v: 1, items: items.slice(-200) })); } catch (e) {}
  }
  function mstKey(m) { return String(m.page) + "|" + String(m.q).slice(0, 90); }
  function mstOpen() { return mstRead().filter(function (x) { return !x.fixed; }); }
  function mstDue() {
    var now = Date.now();
    return mstOpen().filter(function (x) { return (x.dueAt || 0) <= now; });
  }
  function mstAdd(m) {
    if (!m || !m.q || !m.opts || m.opts.length < 2 || typeof m.correct !== "number") return;
    var items = mstRead(), k = mstKey(m), hit = null, i;
    for (i = 0; i < items.length; i++) if (items[i].key === k && !items[i].fixed) { hit = items[i]; break; }
    if (hit) {
      hit.chosen = m.chosen; hit.tries = (hit.tries || 1) + 1; hit.at = Date.now();
      hit.stage = 0; hit.dueAt = Date.now() + H6;
    } else {
      items.push({
        key: k, q: String(m.q), opts: m.opts.slice(0, 6), correct: m.correct, chosen: m.chosen,
        page: (typeof m.page === "number" ? m.page : page()), src: m.src || "",
        at: Date.now(), stage: 0, dueAt: Date.now() + H6, tries: 1, fixed: false
      });
    }
    mstWrite(items);
    mstRefresh();
  }
  function mstFix(item) {
    var items = mstRead();
    for (var i = 0; i < items.length; i++) if (items[i].key === item.key && !items[i].fixed) {
      items[i].fixed = true; items[i].fixedAt = Date.now();
    }
    mstWrite(items);
    mstRefresh();
  }
  function mstMiss(item) {
    var items = mstRead();
    for (var i = 0; i < items.length; i++) if (items[i].key === item.key && !items[i].fixed) {
      var it = items[i];
      it.tries = (it.tries || 1) + 1;
      it.stage = Math.min(2, (it.stage || 0) + 1);
      it.dueAt = Date.now() + (it.stage >= 2 ? D7 : D1);
    }
    mstWrite(items);
    mstRefresh();
  }

  function mstRefresh() {
    var n = mstOpen().length, d = mstDue().length;
    var lab = document.getElementById("mstCount");
    if (lab) { lab.textContent = n ? String(n) : ""; lab.hidden = !n; }
    var badge = document.getElementById("mstBadge");
    if (badge) { badge.textContent = n ? String(n) : ""; badge.hidden = !n; }
    var sub = document.getElementById("mstSub");
    if (sub) {
      sub.textContent = n
        ? (n === 1 ? "خطأ واحد مفتوح" : (n + " أخطاء مفتوحة")) + (d ? (" · " + (d === 1 ? "واحد مستني النهارده" : (d + " مستنيين النهارده"))) : " · مفيش حاجة مستحقة دلوقتي")
        : "مفيش أخطاء مفتوحة. اللي بتغلط فيه بيتسجل هنا لوحده.";
    }
    var btn = document.getElementById("mstGo");
    if (btn) btn.disabled = !n;
  }

  function mstCard() {
    var host = document.getElementById("p-review");
    if (!host || document.getElementById("mstCard")) return;
    var card = el("div", "mst-card");
    card.id = "mstCard";
    var top = el("div", "mst-top");
    var ttl = el("div", "mst-tt");
    ttl.appendChild(el("span", "mst-t", "أخطائي"));
    var cnt = el("span", "mst-count");
    cnt.id = "mstCount";
    ttl.appendChild(cnt);
    top.appendChild(ttl);
    card.appendChild(top);
    var sub = el("div", "mst-sub");
    sub.id = "mstSub";
    card.appendChild(sub);
    var go = el("button", "mst-go", "راجع أخطائي");
    go.type = "button";
    go.id = "mstGo";
    go.addEventListener("click", function () { openMistakes(); });
    card.appendChild(go);
    var deckTop = host.querySelector(".deck-top");
    if (deckTop && deckTop.parentNode === host) host.insertBefore(card, deckTop);
    else host.insertBefore(card, host.firstChild);
    mstRefresh();
  }

  var mstRun = null;
  function openMistakes() {
    var list = mstOpen().sort(function (a, b) { return (a.dueAt || 0) - (b.dueAt || 0); });
    if (!list.length) { toast(msg("مفيش أخطاء مفتوحة.", "No open mistakes.")); return; }
    mstRun = { list: list, i: 0, answered: false, right: 0 };
    renderMistake();
  }
  function renderMistake() {
    var s = sheet("stMst");
    s.panel.innerHTML = "";
    var it = mstRun.list[mstRun.i];
    var h = head("راجع أخطاءك", null);
    var sub = el("div", "st-sub st-subchip");
    sub.appendChild(el("span", null, "سؤال " + (mstRun.i + 1) + " من " + mstRun.list.length));
    h.node.querySelector(".st-head-t").appendChild(sub);
    h.x.addEventListener("click", function () { closeSheet("stMst"); mstRun = null; });
    s.panel.appendChild(h.node);

    var bar = el("div", "st-qbar");
    var fill = el("i");
    fill.style.width = Math.round((mstRun.i / mstRun.list.length) * 100) + "%";
    bar.appendChild(fill);
    s.panel.appendChild(bar);

    var card = el("div", "st-qcard");
    card.appendChild(el("div", "st-qtext", it.q));
    var src = el("div", "st-qsrc");
    var pb = el("button", "st-chip", "ص " + (it.page + 1));
    pb.type = "button";
    pb.addEventListener("click", function () { closeSheet("stMst"); jumpTo(it.page, true); });
    src.appendChild(el("span", null, "من "));
    src.appendChild(pb);
    card.appendChild(src);

    var opts = el("div", "st-opts");
    var order = it.opts.map(function (o, k) { return k; });
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    order.forEach(function (k) {
      var b = el("button", "st-opt");
      b.type = "button";
      b.appendChild(el("span", "st-lt", "ABCD"[order.indexOf(k)] || String(k + 1)));
      b.appendChild(el("span", "st-ot", it.opts[k]));
      b.addEventListener("click", function () { mstAnswer(k, b, opts, it); });
      opts.appendChild(b);
    });
    card.appendChild(opts);
    var fb = el("div", "st-mfb");
    fb.hidden = true;
    card.appendChild(fb);
    var next = el("button", "st-primary st-next", "التالي");
    next.type = "button";
    next.hidden = true;
    next.addEventListener("click", function () {
      mstRun.i++;
      if (mstRun.i >= mstRun.list.length) { finishMistakes(); return; }
      renderMistake();
    });
    card.appendChild(next);
    s.panel.appendChild(card);
    openSheet("stMst");
  }
  function mstAnswer(k, btn, opts, it) {
    if (mstRun.answered) return;
    mstRun.answered = true;
    var right = (k === it.correct);
    Array.prototype.forEach.call(opts.children, function (c, idx) {
      var real = null;
      Array.prototype.forEach.call(c.children, function () {});
      if (c.classList.contains("st-opt")) {
        if (c === btn) c.classList.add(right ? "ok" : "bad");
      }
    });
    if (!right) {
      Array.prototype.forEach.call(opts.children, function (c) {
        if (c.textContent.replace(/^[A-D]\s*/, "").trim() === String(it.opts[it.correct]).trim()) c.classList.add("ok");
      });
    }
    var fb = btn.parentNode.parentNode.querySelector(".st-mfb");
    if (fb) {
      fb.hidden = false;
      fb.textContent = right
        ? "تمام. اتقفلت من قائمة الأخطاء."
        : ("الإجابة الصح: " + it.opts[it.correct] + ". هترجع تاني " + (it.stage >= 2 ? "قبل الامتحان" : "بكرة") + ".");
      fb.className = "st-mfb " + (right ? "ok" : "bad");
    }
    if (right) { mstRun.right++; mstFix(it); } else mstMiss(it);
    var next = btn.parentNode.parentNode.querySelector(".st-next");
    if (next) { next.hidden = false; next.textContent = (mstRun.i + 1 >= mstRun.list.length) ? "شوف النتيجة" : "التالي"; }
  }
  function finishMistakes() {
    var s = sheet("stMst");
    s.panel.innerHTML = "";
    var h = head("خلّصت مراجعة الأخطاء", null);
    h.x.addEventListener("click", function () { closeSheet("stMst"); mstRun = null; });
    s.panel.appendChild(h.node);
    var box = el("div", "st-resbox ok");
    box.appendChild(el("div", "st-score", mstRun.right + " / " + mstRun.list.length));
    box.appendChild(el("div", "st-verdict", mstRun.right ? "اللي جاوبته صح اتشال من القائمة." : "لسه محتاجين مراجعة. جرّب تاني بعد شوية."));
    s.panel.appendChild(box);
    var done = el("button", "st-primary", "تمام");
    done.type = "button";
    done.addEventListener("click", function () { closeSheet("stMst"); mstRun = null; mstRefresh(); });
    s.panel.appendChild(done);
    mstRefresh();
    openSheet("stMst");
  }

  /* catches a wrong answer wherever the site asks a multiple-choice question */
  function mstHook() {
    document.addEventListener("click", function (ev) {
      var opt = ev.target && ev.target.closest ? ev.target.closest(".opt[data-c]") : null;
      if (!opt) return;
      if (opt.getAttribute("data-c") === "1") return;
      var qbox = opt.closest(".q");
      if (!qbox) return;
      var qt = qbox.querySelector(".q-txt");
      var all = qbox.querySelectorAll(".opt");
      if (!qt || all.length < 2) return;
      var opts = [], correct = -1, chosen = -1, i;
      for (i = 0; i < all.length; i++) {
        var ot = all[i].querySelector(".ot");
        opts.push(ot ? ot.textContent : all[i].textContent);
        if (all[i].getAttribute("data-c") === "1") correct = i;
        if (all[i] === opt) chosen = i;
      }
      if (correct < 0 || chosen < 0) return;
      var go = qbox.querySelector(".goto");
      var page = null;
      if (go) { var m = /gotoBook\((\d+)\)/.exec(go.getAttribute("onclick") || ""); if (m) page = parseInt(m[1], 10); }
      mstAdd({ q: qt.textContent, opts: opts, correct: correct, chosen: chosen, page: (page == null ? page0() : page), src: "book" });
    }, true);
  }
  function page0() { return (window.S && typeof S.page === "number") ? S.page : 0; }

  function addMstBadge() {
    var tab = document.querySelector('.nav button[data-tab="review"]');
    if (!tab || document.getElementById("mstBadge")) return;
    var b = el("span", "mst-badge");
    b.id = "mstBadge";
    b.hidden = true;
    tab.appendChild(b);
    mstRefresh();
  }

  window.Mistakes = {
    add: mstAdd,
    open: mstOpen,
    due: mstDue,
    refresh: mstRefresh,
    _clear: function () { try { localStorage.removeItem(LS_MST); } catch (e) {} mstRefresh(); }
  };

  /* ---------- wiring ---------- */
  function addIndexButton() {
    var bar = document.querySelector(".top");
    if (!bar || document.getElementById("stIdxBtn")) return;
    var b = el("button", "st-idxbtn");
    b.id = "stIdxBtn";
    b.type = "button";
    b.setAttribute("aria-label", "فهرس الكتاب");
    b.innerHTML = '<span class="st-iic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg></span><span>فهرس</span>';
    b.addEventListener("click", function (e) { e.preventDefault(); openIndex(); });
    var nav = bar.querySelector(".pg-nav");
    if (nav && nav.parentNode === bar) bar.insertBefore(b, nav);
    else bar.appendChild(b);
  }

  function addMasteryButton() {
    var bar = document.querySelector(".top");
    if (!bar || document.getElementById("stMasBtn")) return;
    var b = el("button", "st-idxbtn st-masbtn");
    b.id = "stMasBtn";
    b.type = "button";
    b.innerHTML = '<span class="st-mdot" aria-hidden="true"></span><span class="st-mlab">امتحن</span>';
    b.addEventListener("click", function (e) {
      e.preventDefault();
      if (!DATA) { toast(msg("لسه بيجهّز.", "Still loading.")); return; }
      var g = gateFor(page());
      if (!g) return;
      showMastery(g);
    });
    var idx = document.getElementById("stIdxBtn");
    if (idx && idx.parentNode === bar) bar.insertBefore(b, idx.nextSibling);
    else {
      var nav = bar.querySelector(".pg-nav");
      if (nav && nav.parentNode === bar) bar.insertBefore(b, nav);
      else bar.appendChild(b);
    }
  }

  function boot() {
    addIndexButton();
    addMasteryButton();
    try { mstCard(); mstHook(); addMstBadge(); } catch (e) {}
    voiceBox();
    loadData().then(function () { refreshGateHint(); }).catch(function () {});
    var orig = window.go;
    if (typeof orig === "function" && !orig.__stGo) {
      var w = function (tab) {
        var r = orig.apply(this, arguments);
        if (tab === "book") { refreshGateHint(); voiceBox(); }
        if (tab === "review") { try { mstCard(); mstRefresh(); } catch (e) {} }
        return r;
      };
      w.__stGo = true;
      window.go = w;
    }
    var origPill = window.updatePill;
    if (typeof origPill === "function" && !origPill.__stPill) {
      var p = function () {
        var r = origPill.apply(this, arguments);
        try { refreshGateHint(); } catch (e) {}
        return r;
      };
      p.__stPill = true;
      window.updatePill = p;
    }
  }

  window.StudyTools = {
    index: openIndex,
    mistakes: openMistakes,
    blockMove: blockMove,
    photo: photoIntro,
    _photoResult: showPhotoResult,
    refreshGate: refreshGateHint,
    _grade: grade,
    _split: split,
    gateState: function () { return { passed: readStore(), skipped: skipped }; },
    resetGates: function () { try { localStorage.removeItem(LS_GATE); } catch (e) {} skipped = {}; refreshGateHint(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
