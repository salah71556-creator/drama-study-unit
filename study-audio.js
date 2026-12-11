/* Study audio: one entry inside the assistant card on the book screen.
   Plays a two-voice Egyptian Arabic discussion of the open page, then shows page questions.
   Stored results come from books/pages/<book>/study.json; the worker is only a fallback. */
(function () {
  "use strict";

  var WORKER = "https://study-ai.salah-study.workers.dev";
  var CHUNK = 20;
  var CHUNK_SMALL = 4;

  var book = (function () {
    var m = location.pathname.match(/\/(drama|criticism|phonetics)\//);
    return m ? m[1] : null;
  })();
  if (!book) return;

  var S = { page: -1, token: 0, audio: null, urls: [], chunks: null, idx: 0, playing: false, qsPage: -1, busy: false, say: 0, rate: 1, cs: 20, skip: {}, pk: "", dlPlan: null };
  var store = null, storeLoading = null;
  var ui = null;

  /* ---------- audio saved on the device: download once, then play with no network ----------
     Chunks are kept in Cache Storage, never in a "drama-*" cache: sw.js deletes every
     "drama-*" cache when it updates, which would silently throw away what he downloaded. */
  var ACACHE = "saudio-1";
  var AIDX = "saudio-index-1";
  var ACAP = 150 * 1024 * 1024;

  function cachesOk() { return !!(window.caches && window.caches.open); }

  /* the key carries a fingerprint of the script, so a page whose dialogue was rewritten
     is a different entry instead of playing the old voices */
  function chunkKey(pk, i, part) {
    var txt = "", h = 5381, j;
    for (j = 0; j < part.length; j++) txt += (part[j] && part[j].t) || "";
    for (j = 0; j < txt.length; j++) h = (((h << 5) + h) ^ txt.charCodeAt(j)) >>> 0;
    return new URL("./__saudio/" + pk + "/" + i + "-" + h.toString(36) + txt.length.toString(36), location.href).href;
  }

  function pageKeyNow() {
    var k = storeKey();
    return k !== null ? book + "/" + k : book + "/L" + pageIndex();
  }

  function idxRead() { try { return JSON.parse(localStorage.getItem(AIDX) || "{}") || {}; } catch (e) { return {}; } }
  function idxWrite(o) { try { localStorage.setItem(AIDX, JSON.stringify(o)); } catch (e) {} }
  function idxGet(pk) { return idxRead()[pk] || null; }
  function idxDrop(pk) { var o = idxRead(); delete o[pk]; idxWrite(o); }

  function dropPage(rec) {
    if (!cachesOk() || !rec || !rec.keys) return;
    caches.open(ACACHE).then(function (c) {
      Object.keys(rec.keys).forEach(function (i) { c.delete(rec.keys[i]); });
    }).catch(function () {});
  }

  function idxPut(pk, i, key, bytes, total) {
    var o = idxRead(), rec = o[pk] || { keys: {}, total: total, bytes: 0, at: 0 };
    rec.total = total;
    if (!rec.keys[i]) { rec.keys[i] = key; rec.bytes = (rec.bytes || 0) + (bytes || 0); }
    rec.at = Date.now();
    o[pk] = rec;
    /* keep the device from filling up: the oldest pages go first */
    var all = Object.keys(o), sum = 0, x;
    for (x = 0; x < all.length; x++) sum += o[all[x]].bytes || 0;
    if (sum > ACAP) {
      all.sort(function (a, b) { return (o[a].at || 0) - (o[b].at || 0); });
      for (x = 0; x < all.length && sum > ACAP; x++) {
        if (all[x] === pk) continue;
        sum -= o[all[x]].bytes || 0;
        dropPage(o[all[x]]);
        delete o[all[x]];
      }
    }
    idxWrite(o);
  }

  function savedKeys(rec) {
    if (!rec || !rec.total || !rec.keys) return null;
    var out = [], i;
    for (i = 0; i < rec.total; i++) { if (!rec.keys[i]) return null; out.push(rec.keys[i]); }
    return out;
  }

  function getCached(key) {
    if (!cachesOk()) return Promise.resolve(null);
    return caches.open(ACACHE).then(function (c) { return c.match(key); })
      .then(function (r) { return r ? r.blob() : null; })
      .catch(function () { return null; });
  }

  function putCached(key, blob) {
    if (!cachesOk()) return Promise.reject(new Error("nocache"));
    return caches.open(ACACHE).then(function (c) {
      return c.put(key, new Response(blob, { headers: { "Content-Type": "audio/wav", "x-size": String(blob.size) } }));
    });
  }

  /* how big a page is before anything downloads: fitted against real chunks from all
     three books, lands within about a tenth of the real size */
  function estBytes(turns) {
    var chars = 0, i;
    for (i = 0; i < turns.length; i++) chars += String(turns[i].t || "").length;
    return Math.max(200000, Math.round(3163 * chars + 36885 * turns.length - 39408));
  }

  function mb(n) { return n < 1000000 ? Math.max(1, Math.round(n / 1000)) + " \u0643\u064a\u0644\u0648" : (n / 1000000).toFixed(1) + " \u0645\u064a\u062c\u0627"; }

  /* Pages that were encoded once on the server have a small mp3 instead of the
     multi-megabyte audio the worker sends. sizes.json says which pages have one and
     how big it is, so the size is exact before anything downloads. */
  var asize = null, asizeLoading = null;
  function loadAudioSizes() {
    if (asize) return Promise.resolve(asize);
    if (asizeLoading) return asizeLoading;
    var url = new URL("../books/audio/" + book + "/sizes.json", location.href).href;
    asizeLoading = getCached(url).then(function (blob) {
      if (blob) return blob.text();
      return fetch(url, { cache: "force-cache" }).then(function (r) {
        if (!r.ok) throw new Error("sizes");
        return r.text().then(function (txt) {
          putCached(url, new Blob([txt], { type: "application/json" })).catch(function () {});
          return txt;
        });
      });
    }).then(function (txt) { asize = JSON.parse(txt) || {}; return asize; })
      .catch(function () { asizeLoading = null; asize = {}; return asize; });
    return asizeLoading;
  }

  function staticFor(pk) {
    var k = storeKey();
    if (k === null || !asize || !asize[k]) return null;
    return {
      url: new URL("../books/audio/" + book + "/" + ("00" + (parseInt(k, 10) + 1)).slice(-3) + ".mp3", location.href).href,
      bytes: asize[k]
    };
  }

  /* plays the small file straight from the device when it is already saved */
  function playStatic(st, token) {
    var pk = pageKeyNow();
    S.playing = true;
    if (ui) { ui.play.textContent = "\u23f9 \u0648\u0642\u0651\u0641"; ui.play.classList.add("on"); }
    (getCached(st.url) || Promise.resolve(null)).then(function (blob) {
      if (blob) return blob;
      if (!navigator.onLine) throw new Error("offline");
      return fetch(st.url, { cache: "force-cache" }).then(function (r) {
        if (!r.ok) throw new Error("mp3");
        return r.blob();
      }).then(function (b) {
        putCached(st.url, b).then(function () { idxPut(pk, 0, st.url, b.size, 1); if (ui) dlRefresh(); }).catch(function () {});
        return b;
      });
    }).then(function (blob) {
      if (token !== S.token) return;
      var url = URL.createObjectURL(blob);
      S.urls.push(url);
      var a = new Audio(url);
      S.audio = a;
      a.addEventListener("timeupdate", function () { if (a.duration) bar((a.currentTime / a.duration) * 100); }, false);
      a.addEventListener("ended", function () { stopPlayUI(); meta(""); bar(100); }, false);
      a.addEventListener("error", function () { meta("الصوت وقف. جرّب تاني."); stopPlayUI(); }, false);
      meta("شغال\u2026");
      a.play().catch(function () { meta("المتصفح منع التشغيل. دوس على الزرار تاني."); stopPlayUI(); });
    }).catch(function (e) {
      if (token !== S.token) return;
      meta((e && e.message) === "offline" ? "الصوت ده مش متنزّل على جهازك. الكتاب شغال عادي." : "الصوت مش جاهز دلوقتي. جرّب تاني.");
      stopPlayUI();
    });
  }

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
      ".sa-pod-say{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}" +
      ".sa-pod-dl{margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}" +
      ".sa-pod-say .sa-pod-btn{font-size:.8em;padding:6px 12px}" +
      ".sa-pod-rate{font-size:.78em;color:#5d6b7a;background:none;border:0;cursor:pointer;padding:4px 6px}" +
      ".sa-pod-qs{margin-top:10px}" +
      ".sa-pod-q{font-size:.88em;line-height:1.7;color:#1d2733;margin:0 0 8px;font-weight:700}" +
      ".sa-pod-o{display:block;width:100%;text-align:right;font:inherit;font-size:.85em;line-height:1.6;padding:8px 10px;margin:0 0 6px;border:1px solid #d8cdb5;border-radius:10px;background:#fffdf9;color:#1d2733;cursor:pointer}" +
      ".sa-pod-o.right{background:#eaf5ea;border-color:#9ec79e}" +
      ".sa-pod-o.wrong{background:#fbeceb;border-color:#dda6a1}" +
      ".sa-pod-why{margin:2px 0 12px;font-size:.82em;line-height:1.7;color:#5d6b7a}" +
      ".sa-pod-exam{margin-top:10px;padding:10px;border-radius:10px;background:#f2f5f8;border:1px solid #dbe3ea;font-size:.82em;line-height:1.7;color:#1d2733;direction:ltr;text-align:left}";
    document.head.appendChild(s);
  }

  /* The readers keep their page in private variables, so read the page the reader is
     actually showing instead of guessing: the original-book overlay when it is open,
     the book's own page label, or the global reader state drama/criticism expose. */
  var lastReader = -1;

  function overlayIndex() {
    try {
      var sc = document.getElementById("pbkScroll");
      if (!sc || !sc.children.length) return -1;
      var top = sc.scrollTop + 8, best = 0, bd = 1e9;
      for (var i = 0; i < sc.children.length; i++) {
        var d = Math.abs(sc.children[i].offsetTop - top);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    } catch (e) { return -1; }
  }

  function readerIndex() {
    try {
      var bp = document.getElementById("bookPage");
      var k = bp && bp.querySelector(".chapter-kicker");
      var m = k && String(k.textContent).match(/\u0635\u0641\u062d\u0629\s*(\d+)/);
      if (m) { lastReader = Math.max(0, parseInt(m[1], 10) - 1); return lastReader; }
      var nodes = document.querySelectorAll("#bookWrap .bk-page");
      if (nodes.length) {
        var mid = (window.innerHeight || 800) / 2, best = 0, bd = 1e9;
        for (var i = 0; i < nodes.length; i++) {
          var r = nodes[i].getBoundingClientRect();
          var d = Math.abs((r.top + r.bottom) / 2 - mid);
          if (d < bd) { bd = d; best = i; }
        }
        lastReader = best;
        return best;
      }
    } catch (e) {}
    return lastReader >= 0 ? lastReader : 0;
  }

  function pageIndex() {
    var o = overlayIndex();
    if (o >= 0) return o;
    try {
      if (typeof window.visiblePage === "function") return window.visiblePage();
      if (window.S && typeof window.S.page === "number") return window.S.page;
    } catch (e) {}
    return readerIndex();
  }

  /* study.json and pairs.json are keyed to the original book's pages. The phonetics
     reader shows 38 lesson pages that bank does not cover, so a lesson page is never
     looked up there; the original-book overlay page still is. */
  function storeKey() {
    if (book !== "phonetics") return String(pageIndex());
    var o = overlayIndex();
    return o >= 0 ? String(o) : null;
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
      var bp = document.getElementById("bookPage");
      if (bp) {
        var b = String(bp.innerText || bp.textContent || "").replace(/\s+/g, " ").trim();
        if (b.length >= 60) return b;
      }
      var nodes = document.querySelectorAll("#bookWrap .bk-page, .bk-page");
      var n = nodes[idx] || nodes[0];
      return n ? String(n.innerText || n.textContent || "").replace(/\s+/g, " ").trim() : "";
    } catch (e) { return ""; }
  }

  function pageText() {
    var idx = pageIndex();
    if (storeKey() === null) {
      var on = domText(idx);
      if (on.length >= 60) return Promise.resolve(on.slice(0, 12000));
    }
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

  /* phonetics lesson pages read their own question file, keyed by the lesson number he sees */
  var lessons = null, lessonsLoading = null;
  function loadLessons() {
    if (lessons) return Promise.resolve(lessons);
    if (lessonsLoading) return lessonsLoading;
    lessonsLoading = fetch("../books/pages/phonetics/lessons.json", { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("lessons"); return r.json(); })
      .then(function (j) { lessons = j || {}; return lessons; })
      .catch(function () { lessonsLoading = null; lessons = {}; return lessons; });
    return lessonsLoading;
  }

  var pairsCache = null, pairsLoading = null;
  function loadPairs() {
    if (pairsCache) return Promise.resolve(pairsCache);
    if (pairsLoading) return pairsLoading;
    pairsLoading = fetch("../books/pages/" + book + "/pairs.json", { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("pairs"); return r.json(); })
      .then(function (j) { pairsCache = j || {}; return pairsCache; })
      .catch(function () { pairsCache = {}; return pairsCache; });
    return pairsLoading;
  }

  function playPairs() {
    sync();
    var key = storeKey();
    loadPairs().then(function (all) {
      var rec = key !== null && all && all[key];
      var list = (rec && rec.pairs) || [];
      var words = [];
      list.forEach(function (p) {
        var w = String((p && p.w) || "").replace(/[^A-Za-z' -]/g, "").trim();
        if (w && words.indexOf(w) < 0) words.push(w);
      });
      if (words.length < 2) { meta("الصفحة دي مفيهاش أزواج صوتية جاهزة."); return; }
      meta("بجهّز الأزواج\u2026");
      fetch(WORKER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "tts_en", lines: words.slice(0, 24) })
      }).then(function (r) {
        if (r.status !== 200) throw new Error("tts" + r.status);
        return r.blob();
      }).then(function (blob) {
        var url = URL.createObjectURL(blob);
        S.urls.push(url);
        var a = new Audio(url);
        S.audio = a;
        meta("بيقرأ الأزواج\u2026");
        a.addEventListener("ended", function () { meta(""); }, false);
        a.play().catch(function () { meta("دوس على الزرار تاني عشان يشتغل."); });
      }).catch(function (e) {
        var code = (e && e.message) || "";
        if (code === "tts429") meta("الأزواج لسه بيتجهزوا. جرّب تاني بعد شوية.");
        else meta("مش قادر أشغّل الأزواج دلوقتي.");
      });
    });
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
    if (e === "offline") return "الأسئلة دي محتاجة نت أول مرة عشان تتجهّز، وبعدها بتتقرا من غير نت. الكتاب شغال عادي.";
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
    sayStop();
    stopAudio();
    S.chunks = null; S.pending = null; S.idx = 0; S.playing = false; S.busy = false;
    if (!ui) return;
    ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629";
    ui.play.classList.remove("on");
    ui.qs.textContent = "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0635\u0641\u062d\u0629";
    meta("");
    bar(0);
    S.pk = ""; S.dlPlan = null;
    ui.qsOut.hidden = true;
    ui.qsOut.textContent = "";
    dlRefresh();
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
      var k = storeKey();
      var e = k !== null && st && st[k];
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

  function netChunk(part) {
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
    });
  }

  function doFetchChunk(i) {
    var all = S.turns || [];
    var part = all.slice(i * S.cs, i * S.cs + S.cs);
    if (!part.length) return Promise.resolve(null);
    var pk = S.pk || pageKeyNow();
    var total = Math.ceil(all.length / S.cs);
    var key = chunkKey(pk, i, part);
    var keep = S.cs === CHUNK;   /* only full-size chunks are worth keeping */
    return (keep ? getCached(key) : Promise.resolve(null)).then(function (hit) {
      if (hit) { idxPut(pk, i, key, hit.size, total); return URL.createObjectURL(hit); }
      return netChunk(part).then(function (blob) {
        /* what he already listened to online stays on the device: the page then plays
           with no network next time without downloading anything again */
        if (keep) putCached(key, blob).then(function () {
          idxPut(pk, i, key, blob.size, total);
          if (ui) dlRefresh();
        }).catch(function () {});
        return URL.createObjectURL(blob);
      });
    }).then(function (url) {
      S.chunks = S.chunks || {};
      S.chunks[i] = url;
      S.urls.push(url);
      return url;
    });
  }

  function stopPlayUI() {
    S.playing = false;
    if (!ui) return;
    ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629";
    ui.play.classList.remove("on");
  }

  /* plays the saved chunks in order, touching the network for nothing */
  function playSaved(keys, token) {
    var i = 0;
    S.playing = true;
    if (ui) { ui.play.textContent = "\u23f9 \u0648\u0642\u0651\u0641"; ui.play.classList.add("on"); }
    function step() {
      if (token !== S.token) return;
      if (i >= keys.length) { stopPlayUI(); meta(""); bar(100); return; }
      getCached(keys[i]).then(function (blob) {
        if (token !== S.token) return;
        if (!blob) throw new Error("miss");
        var url = URL.createObjectURL(blob);
        S.urls.push(url);
        var a = new Audio(url);
        S.audio = a;
        a.addEventListener("timeupdate", function () {
          if (a.duration) bar(((i + a.currentTime / a.duration) / keys.length) * 100);
        }, false);
        a.addEventListener("ended", function () { i++; step(); }, false);
        a.addEventListener("error", function () { meta("الصوت وقف. جرّب تاني."); stopPlayUI(); }, false);
        meta("بيقرأ من جهازك، من غير نت…");
        a.play().catch(function () { meta("المتصفح منع التشغيل. دوس على الزرار تاني."); stopPlayUI(); });
      }).catch(function () {
        if (token !== S.token) return;
        meta("جزء من الصوت مش موجود على الجهاز. نزّله تاني.");
        stopPlayUI();
      });
    }
    step();
  }

  function playFrom(i, token) {
    if (token !== S.token) return;
    S.idx = i;
    var total = Math.ceil((S.turns || []).length / S.cs);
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
      if (code === "tts429" && S.cs !== CHUNK_SMALL) {
        S.cs = CHUNK_SMALL; S.chunks = {}; S.pending = null;
        meta("بجرّب الأجزاء الجاهزة\u2026");
        playFrom(0, token);
        return;
      }
      if (code === "tts429") {
        S.skip[i] = true;
        meta("جزء من الصوت لسه بيتجهز، بكمل الباقي\u2026");
        playFrom(i + 1, token);
        return;
      }
      meta("الصوت مش جاهز دلوقتي. جرّب تاني بعد شوية.");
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
    var token = ++S.token;
    var pk = pageKeyNow();
    /* a page he already saved plays straight from the device, with no network at all */
    var keys = savedKeys(idxGet(pk));
    if (keys) { playSaved(keys, token); return; }
    var st = staticFor(pk);
    if (st) { playStatic(st, token); return; }
    if (!navigator.onLine) { meta("الصوت ده مش متنزّل على جهازك. الكتاب شغال عادي."); return; }
    S.busy = true;
    S.pk = pk;
    ui.play.disabled = true;
    meta("بجهّز الصفحة\u2026");
    getScript().then(function (script) {
      ui.play.disabled = false;
      if (token !== S.token) return;
      if (!script) { meta("الصفحة دي مفيهاش نص كفاية."); S.busy = false; return; }
      S.turns = script.turns;
      S.cs = CHUNK; S.skip = {};
      if (!S.chunks) S.chunks = {};
      if (S.idx >= Math.ceil(script.turns.length / S.cs)) S.idx = 0;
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

  /* ---------- the download control ---------- */

  function dlReset() {
    if (!ui) return;
    ui.dlYes.hidden = true;
    ui.dlNo.hidden = true;
    ui.dl.hidden = false;
    ui.dl.disabled = false;
    ui.dl.textContent = "\u2b07\ufe0f \u0646\u0632\u0651\u0644 \u0627\u0644\u0635\u0648\u062a";
    ui.dl.classList.remove("on");
  }

  /* shows whether this page is already on the device, and how big it is */
  function dlRefresh() {
    if (!ui) return;
    var pk = pageKeyNow();
    var rec = idxGet(pk);
    if (rec && savedKeys(rec)) {
      ui.dl.disabled = true;
      ui.dl.textContent = "\u2713 \u0627\u0644\u0635\u0648\u062a \u0645\u062d\u0641\u0648\u0638";
      ui.dl.classList.add("on");
      ui.dlYes.hidden = true;
      ui.dlNo.hidden = true;
      /* the browser can clear saved audio on its own; do not claim it is there if it is not */
      var keys = savedKeys(rec);
      if (cachesOk()) caches.open(ACACHE).then(function (c) {
        return Promise.all(keys.map(function (k) { return c.match(k).then(function (r) { return !!r; }); }));
      }).then(function (has) {
        if (pageKeyNow() !== pk || !ui) return;
        for (var i = 0; i < has.length; i++) if (!has[i]) { idxDrop(pk); dlReset(); return; }
      }).catch(function () {});
      return;
    }
    dlReset();
    /* the size on the button itself, so he sees it before he taps anything */
    var st2 = staticFor(pk);
    if (st2) { ui.dl.textContent = "\u2b07\ufe0f \u0646\u0632\u0651\u0644 \u0627\u0644\u0635\u0648\u062a (" + mb(st2.bytes) + ")"; return; }
    var kk = storeKey();
    var turns = kk !== null && store && store[kk] && store[kk].podcast && store[kk].podcast.turns;
    if (turns && turns.length) ui.dl.textContent = "\u2b07\ufe0f \u0646\u0632\u0651\u0644 \u0627\u0644\u0635\u0648\u062a (" + mb(estBytes(turns)) + ")";
  }

  function dlAsk() {
    sync();
    if (!cachesOk()) { meta("المتصفح ده مش بيسيبني أحفظ الصوت على الجهاز. جرّب من كروم أو سفاري."); return; }
    var pk = pageKeyNow();
    if (savedKeys(idxGet(pk))) { dlRefresh(); return; }
    var st0 = staticFor(pk);
    if (st0) {
      if (!navigator.onLine) { meta("الصوت محتاج نت أول مرة عشان ينزل. الكتاب شغال عادي."); return; }
      S.dlPlan = { pk: pk, staticUrl: st0.url, est: st0.bytes };
      meta("الصوت ده " + mb(st0.bytes) + "، بينزل مرة واحدة وبعدها بيشتغل من غير نت.");
      if (ui) { ui.dl.hidden = true; ui.dlYes.hidden = false; ui.dlNo.hidden = false; }
      return;
    }
    meta("بجيب حجم الصوت\u2026");
    getScript().then(function (script) {
      if (!script || !script.turns || !script.turns.length) { meta("الصفحة دي مفيهاش نص كفاية."); return; }
      if (!navigator.onLine) { meta("الصوت محتاج نت أول مرة عشان ينزل. الكتاب شغال عادي."); return; }
      S.dlPlan = { pk: pk, turns: script.turns, est: estBytes(script.turns) };
      meta("الصوت ده حوالي " + mb(S.dlPlan.est) + " ميجا، بينزل مرة واحدة وبعدها بيشتغل من غير نت.");
      if (ui) { ui.dl.hidden = true; ui.dlYes.hidden = false; ui.dlNo.hidden = false; }
    }).catch(function (e) { meta(errLine(e && e.message)); });
  }

  function dlCancel() {
    S.dlPlan = null;
    meta("");
    dlRefresh();
  }

  function dlErr(e) {
    var m = (e && e.message) || "";
    if (m === "nocache") return "المتصفح ده مش بيسيبني أحفظ الصوت على الجهاز.";
    if (/quota/i.test(String((e && e.name) || "") + " " + m)) return "مساحة الجهاز مش كفاية. امسح صوت صفحات قديمة وجرّب تاني.";
    if (!navigator.onLine || /tts0|Failed to fetch|NetworkError/.test(m)) return "النت فصل في النص. جرّب تاني.";
    return "مش قادر أنزّل الصوت دلوقتي. جرّب تاني.";
  }

  function dlGo() {
    var plan = S.dlPlan;
    if (!plan) return;
    if (ui) { ui.dl.hidden = false; ui.dl.disabled = true; ui.dlYes.hidden = true; ui.dlNo.hidden = true; }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    if (plan.staticUrl) {
      meta("بنزّل الصوت\u2026");
      bar(10);
      fetch(plan.staticUrl, { cache: "force-cache" }).then(function (r) {
        if (!r.ok) throw new Error("mp3");
        return r.blob();
      }).then(function (b) {
        return putCached(plan.staticUrl, b).then(function () { return b.size; });
      }).then(function (n) {
        idxPut(plan.pk, 0, plan.staticUrl, n, 1);
        S.dlPlan = null;
        bar(0);
        dlRefresh();
        meta("اتحفظ على جهازك (" + mb(n) + "). بيشتغل من غير نت.");
      }).catch(function (e) {
        S.dlPlan = null;
        bar(0);
        dlRefresh();
        meta(dlErr(e));
      });
      return;
    }
    var turns = plan.turns, total = Math.ceil(turns.length / CHUNK), done = 0, got = 0;
    var chain = Promise.resolve();
    meta("بنزّل الصوت\u2026 0%");
    bar(1);
    for (var i = 0; i < total; i++) (function (i) {
      chain = chain.then(function () {
        var part = turns.slice(i * CHUNK, i * CHUNK + CHUNK);
        var key = chunkKey(plan.pk, i, part);
        return getCached(key).then(function (hit) {
          if (hit) { return hit.size; }
          return netChunk(part).then(function (blob) {
            return putCached(key, blob).then(function () { return blob.size; });
          });
        }).then(function (n) {
          got += n;
          done++;
          idxPut(plan.pk, i, key, n, total);
          meta("بنزّل الصوت\u2026 " + Math.round((done / total) * 100) + "%");
          bar((done / total) * 100);
        });
      });
    })(i);
    chain.then(function () {
      S.dlPlan = null;
      bar(0);
      dlRefresh();
      meta("اتحفظ على جهازك (" + mb(got) + " ميجا). بيشتغل من غير نت.");
    }).catch(function (e) {
      S.dlPlan = null;
      bar(0);
      dlRefresh();
      meta(dlErr(e));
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
    ui.qs.disabled = true;
    var token = S.token;
    var waiting = el("div", "sa-pod-why", "بجهّز أسئلة الصفحة\u2026");
    ui.qsOut.hidden = false;
    ui.qsOut.textContent = "";
    ui.qsOut.appendChild(waiting);
    var lk = book === "phonetics" && storeKey() === null ? String(pageIndex() + 1) : null;
    (lk !== null ? loadLessons() : loadStore()).then(function (st) {
      var k = lk !== null ? lk : storeKey();
      var e = k !== null && st && st[k];
      if (e && e.questions && e.questions.questions && e.questions.questions.length) return e.questions;
      if (!navigator.onLine) throw new Error("offline");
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

  var SAY = window.speechSynthesis || null;

  function voices() {
    try { return SAY ? (SAY.getVoices() || []) : []; } catch (e) { return []; }
  }

  function arabicVoice() {
    var vs = voices();
    for (var i = 0; i < vs.length; i++) {
      if (/^ar[-_]?eg/i.test(vs[i].lang || "")) return vs[i];
    }
    for (var j = 0; j < vs.length; j++) {
      if (/^ar/i.test(vs[j].lang || "")) return vs[j];
    }
    return null;
  }

  function englishVoice() {
    var vs = voices();
    for (var i = 0; i < vs.length; i++) {
      if (/^en[-_]?us/i.test(vs[i].lang || "")) return vs[i];
    }
    for (var j = 0; j < vs.length; j++) {
      if (/^en/i.test(vs[j].lang || "")) return vs[j];
    }
    return null;
  }

  function isArabic(t) {
    return /[\u0600-\u06FF]/.test(t);
  }

  function splitLong(t, max) {
    var out = [], buf = "";
    var parts = String(t).split(/(?<=[.!?\u061F])\s+/);
    parts.forEach(function (p) {
      if ((buf + " " + p).length > max && buf) { out.push(buf); buf = p; }
      else buf = buf ? buf + " " + p : p;
    });
    if (buf) out.push(buf);
    return out;
  }

  function sayStop() {
    S.say++;
    if (SAY) { try { SAY.cancel(); } catch (e) {} }
    if (ui && ui.sayBtn) {
      ui.sayBtn.textContent = "\ud83d\udd08 \u0627\u0642\u0631\u0623 \u0628\u0635\u0648\u062a \u0627\u0644\u062c\u0647\u0627\u0632";
      ui.sayBtn.classList.remove("on");
    }
  }

  function sayQueue(segments, token) {
    if (token !== S.say) return;
    var item = segments.shift();
    if (!item) {
      sayStop();
      return;
    }
    var v = item.ar ? arabicVoice() : englishVoice();
    var u = new SpeechSynthesisUtterance(item.t);
    u.lang = item.ar ? "ar-EG" : "en-US";
    if (v) u.voice = v;
    u.rate = item.ar ? S.rate : (book === "phonetics" ? Math.min(S.rate, 0.85) : S.rate);
    u.onend = function () { sayQueue(segments, token); };
    u.onerror = function () { sayQueue(segments, token); };
    try { SAY.speak(u); } catch (e) { sayStop(); }
  }

  function voicesReady() {
    return new Promise(function (res) {
      if (!SAY) { res(); return; }
      if (voices().length) { res(); return; }
      var done = false;
      function finish() { if (!done) { done = true; res(); } }
      try { SAY.addEventListener("voiceschanged", finish, false); } catch (e) {}
      window.setTimeout(finish, 1500);
      try { SAY.getVoices(); } catch (e) {}
    });
  }

  function sayStart() {
    if (!SAY) { meta("المتصفح ده مش بيدعم القراءة بصوت الجهاز. جرّب من متصفح تاني."); return; }
    voicesReady().then(sayStart2);
  }

  function sayStart2() {
    if (!navigator.onLine) { /* on-device reading works offline */ }
    if (arabicVoice() === null) {
      meta("جهازك مفيهوش صوت عربي. نزّل صوت عربي من إعدادات الجهاز، أو شغّل صوت المذاكرة الجاهز.");
      return;
    }
    var token = ++S.say;
    meta("بجهّز القراءة\u2026");
    loadStore().then(function (st) {
      if (token !== S.say) return;
      var k = storeKey();
      var e = k !== null && st && st[k];
      var segs = [];
      if (e && e.podcast && e.podcast.turns && e.podcast.turns.length) {
        e.podcast.turns.forEach(function (t) {
          var txt = String(t.t || "").trim();
          if (!txt) return;
          splitLong(txt, 220).forEach(function (piece) {
            segs.push({ t: piece, ar: isArabic(piece) });
          });
        });
        if (e.questions && e.questions.exam) {
          segs.push({ t: String(e.questions.exam), ar: false });
        }
      } else {
        return pageText().then(function (text) {
          if (token !== S.say) return;
          if (!text) { meta("الصفحة دي مفيهاش نص كفاية."); sayStop(); return; }
          splitLong(text, 220).forEach(function (piece) {
            segs.push({ t: piece, ar: isArabic(piece) });
          });
          meta("بيقرأ\u2026");
          sayQueue(segs, token);
        });
      }
      meta("بيقرأ\u2026");
      sayQueue(segs, token);
    }).catch(function () { meta("مش قادر أقرا الصفحة دي."); sayStop(); });
  }

  function sayToggle() {
    sync();
    if (!SAY) { meta("المتصفح ده مش بيدعم القراءة بصوت الجهاز."); return; }
    if (SAY.speaking || SAY.pending) { sayStop(); meta(""); return; }
    if (S.playing) { S.token++; stopAudio(); S.playing = false; if (ui) { ui.play.textContent = "\ud83c\udfa7 \u0627\u0633\u0645\u0639 \u0627\u0644\u0645\u0630\u0627\u0643\u0631\u0629"; ui.play.classList.remove("on"); } }
    sayStart();
    if (ui && ui.sayBtn && (SAY.speaking || SAY.pending)) {
      ui.sayBtn.textContent = "\u23f8 \u0648\u0642\u0641 \u0627\u0644\u0642\u0631\u0627\u0621\u0629";
      ui.sayBtn.classList.add("on");
    }
  }

  function sayRate() {
    var rates = [1, 1.25, 1.5, 0.85];
    var i = rates.indexOf(S.rate);
    S.rate = rates[(i + 1) % rates.length];
    if (ui && ui.rateBtn) ui.rateBtn.textContent = (S.rate === 1 ? "1\u00d7" : S.rate + "\u00d7") + " \u0627\u0644\u0633\u0631\u0639\u0629";
    if (SAY && (SAY.speaking || SAY.pending)) { sayStop(); meta(""); }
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
    var sayRow = el("div", "sa-pod-say");
    var bSay = el("button", "sa-pod-btn", "\ud83d\udd08 \u0627\u0642\u0631\u0623 \u0628\u0635\u0648\u062a \u0627\u0644\u062c\u0647\u0627\u0632");
    var bRate = el("button", "sa-pod-rate", "1\u00d7 \u0627\u0644\u0633\u0631\u0639\u0629");
    bSay.type = "button"; bRate.type = "button";
    var bPairs = el("button", "sa-pod-btn", "\ud83d\udd24 \u0627\u0633\u0645\u0639 \u0627\u0644\u0623\u0632\u0648\u0627\u062c");
    bPairs.type = "button";
    bPairs.hidden = true;
    sayRow.appendChild(bSay); sayRow.appendChild(bPairs); sayRow.appendChild(bRate);
    var qsOut = el("div", "sa-pod-qs"); qsOut.hidden = true;
    var dlRow = el("div", "sa-pod-dl");
    var bDl = el("button", "sa-pod-btn", "\u2b07\ufe0f \u0646\u0632\u0651\u0644 \u0627\u0644\u0635\u0648\u062a");
    var bYes = el("button", "sa-pod-btn on", "\u064a\u0646\u0632\u0644");
    var bNo = el("button", "sa-pod-btn", "\u0644\u0623");
    bDl.type = "button"; bYes.type = "button"; bNo.type = "button";
    bYes.hidden = true; bNo.hidden = true;
    dlRow.appendChild(bDl); dlRow.appendChild(bYes); dlRow.appendChild(bNo);
    box.appendChild(row); box.appendChild(sayRow); box.appendChild(dlRow); box.appendChild(m); box.appendChild(bars); box.appendChild(qsOut);
    host.appendChild(box);
    ui = { box: box, play: bPlay, qs: bQs, meta: m, bars: bars, fill: fill, qsOut: qsOut, sayBtn: bSay, rateBtn: bRate, pairsBtn: bPairs, dl: bDl, dlYes: bYes, dlNo: bNo };
    bPlay.addEventListener("click", togglePlay, false);
    bQs.addEventListener("click", toggleQs, false);
    bSay.addEventListener("click", sayToggle, false);
    bRate.addEventListener("click", sayRate, false);
    bPairs.addEventListener("click", playPairs, false);
    bDl.addEventListener("click", dlAsk, false);
    bYes.addEventListener("click", dlGo, false);
    bNo.addEventListener("click", dlCancel, false);
    if (book === "phonetics") {
      loadPairs().then(function (all) {
        var key = storeKey();
        var rec = key !== null && all && all[key];
        if (rec && (rec.pairs || []).length >= 2) bPairs.hidden = false;
      });
    }
    S.page = pageIndex();
    /* only the tiny sizes manifest is fetched up front: study.json is hundreds of KB and
       must not be pulled just to put a number on a button */
    loadAudioSizes().then(function () { if (ui) dlRefresh(); }).catch(function () {});
  }

  /* sits inside the assistant card, so there is still only one entry on the page */
  function place() {
    if (ui && ui.box && ui.box.parentNode) return true;
    var card = document.querySelector("#p-book .sa-wrap") || document.querySelector(".sa-wrap");
    if (card) { build(card); return true; }
    /* newer assistant builds have no card wrapper: the controls live straight in a sheet,
       so the audio entry sits under its first row and only while the book tab is open */
    var sheet = document.querySelector(".sa-sheet");
    if (!sheet || !document.querySelector("#p-book.on")) return false;
    build(sheet);
    var strip = sheet.querySelector(".sa-strip");
    if (strip && strip.parentNode === sheet && strip.nextSibling) sheet.insertBefore(ui.box, strip.nextSibling);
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
    /* the page label is rewritten on every page turn, so it is the one reliable signal
       that the open page changed: without it the panel keeps the old page's audio state */
    /* the assistant card lives in a sheet that is built when he opens it, which can be
       long after this script boots: follow the DOM so the audio entry appears then too */
    if (window.MutationObserver) {
      var lastTry = 0;
      new MutationObserver(function () {
        if (ui && ui.box && ui.box.parentNode) return;
        var now = Date.now();
        if (now - lastTry < 400) return;
        lastTry = now;
        place();
      }).observe(document.body, { childList: true, subtree: true });
    }
    var pill = document.getElementById("pgPill");
    if (pill && window.MutationObserver) {
      new MutationObserver(function () { if (ui) sync(); }).observe(pill, { childList: true, characterData: true, subtree: true });
    }
    /* the phonetics reader scrolls its own container and swaps the page in place, so a page
       change can happen with no window scroll: follow it, so questions never lag the page */
    var bv = document.getElementById("bookViewport");
    if (bv) {
      bv.addEventListener("scroll", function () { if (ui) sync(); }, { passive: true });
      if (window.MutationObserver) new MutationObserver(function () { if (ui) sync(); }).observe(bv, { childList: true, subtree: true });
    }
    window.addEventListener("pagehide", function () { sayStop(); stopAudio(); }, false);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { sayStop(); if (S.playing) { S.token++; stopAudio(); S.playing = false; } }
    }, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
