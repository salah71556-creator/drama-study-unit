/* Study assistant: small contextual controls inside the page, never a floating button.
   Talks to the existing worker: POST {mode:"assistant", m, q, ctx} -> {text} | {error}. */
(function () {
  "use strict";
  var WORKER = "https://study-ai.salah-study.workers.dev";
  var subject = (function () {
    var m = location.pathname.match(/\/(drama|criticism|phonetics|skills|listening|essay|translation)\//);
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
      ".sa-chip{font:inherit;font-size:.8em;padding:6px 11px;border-radius:999px;border:1px solid #e2d9c8;background:#fffdf9;color:#1e3557;cursor:pointer;line-height:1.2}" +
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
      ".sa-fab{position:fixed;right:8px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;" +
      "border:1px solid #e6ddcb;background:rgba(255,253,249,.96);color:#b8891e;font-size:0;line-height:1;cursor:pointer;" +
      "box-shadow:0 2px 10px rgba(19,34,56,.14);z-index:900;display:flex;align-items:center;justify-content:center;" +
      "transition:opacity .16s ease,transform .22s ease;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}" +
      ".sa-fab.dragging{box-shadow:0 6px 18px rgba(19,34,56,.28)}" +
      ".sa-lockdot{position:absolute;top:3px;left:3px;width:7px;height:7px;border-radius:50%;background:#b8891e;box-shadow:0 0 0 2px rgba(255,253,249,.9)}" +
      ".sa-fab svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;display:block}" +
      ".sa-fab:active{transform:translateY(-50%) scale(.96)}" +
      ".sa-fab.on{opacity:0;pointer-events:none}" +
      /* the assistant shortcut: his CSS, verbatim */
      ".ai-shortcut-wrapper{position:fixed;bottom:20px;right:20px;z-index:1100;font-family:system-ui,-apple-system,\"Segoe UI\",Tahoma,sans-serif}" +
      ".ai-fab{width:56px;height:56px;border-radius:50%;background-color:#13213C;border:2px solid #9A7B3E;box-shadow:0 6px 18px rgba(15,30,54,.28);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .2s ease,box-shadow .2s ease;margin-right:auto;position:relative}" +
      ".ai-fab:active{transform:scale(.94)}" +
      ".ai-menu{position:absolute;bottom:70px;right:0;width:245px;background-color:#FAF8F5;border:1px solid #EAE6DF;border-radius:18px;padding:12px;box-shadow:0 12px 32px rgba(0,0,0,.14);opacity:0;visibility:hidden;transform:translateY(10px) scale(.95);transform-origin:bottom right;transition:opacity .22s ease,transform .22s cubic-bezier(.2,.8,.2,1),visibility .22s}" +
      ".ai-menu.open{opacity:1;visibility:visible;transform:translateY(0) scale(1)}" +
      ".ai-menu::after{content:\"\";position:absolute;bottom:-7px;right:21px;width:13px;height:13px;background-color:#FAF8F5;border-right:1px solid #EAE6DF;border-bottom:1px solid #EAE6DF;transform:rotate(45deg)}" +
      ".ai-menu-item{width:100%;background:transparent;border:none;padding:10px 8px;border-radius:10px;display:flex;align-items:center;justify-content:flex-start;gap:12px;font-size:14px;font-weight:500;color:#1E293B;cursor:pointer;transition:background-color .15s ease}" +
      ".ai-menu-item:hover{background-color:#EFECE6}" +
      ".ai-icon{color:#9A7B3E;display:flex;align-items:center;justify-content:center;flex-shrink:0}" +
      ".ai-menu-divider{border:none;border-top:1px solid #E6E2DA;margin:8px 0 10px}" +
      ".ai-external-row{display:flex;align-items:center;gap:8px}" +
      ".ai-pill-btn{flex:1;background-color:#FFFFFF;border:1px solid #E2DFD7;border-radius:999px;padding:7px 10px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:500;color:#1E293B;cursor:pointer;transition:background-color .15s ease,border-color .15s ease}" +
      ".ai-pill-btn:hover{background-color:#F4F1EA;border-color:#C5B89B}" +
      /* hosting only: the shortcut steps aside while the ask panel is open, and the swipe-lock dot
         that used to sit on the old round button now sits on his */
      ".ai-shortcut-wrapper.sa-hidden{opacity:0;pointer-events:none;transition:opacity .18s ease}" +
      ".ai-fab .sa-lockdot{position:absolute;top:2px;inset-inline-start:2px;width:10px;height:10px;border-radius:50%;background:#2e7d4f;box-shadow:0 0 0 2px #13213C;display:block}" +
      /* the button itself becomes the panel: it grows out of the same edge spot it sits in */
      ".sa-sheet{position:fixed;right:0;top:52%;left:auto;bottom:auto;width:min(300px,calc(100vw - 46px));max-height:min(56vh,380px);overflow:auto;" +
      "background:#fbf7ef;border:1px solid #d8cdb5;border-right:0;border-radius:18px 0 0 18px;box-shadow:-6px 10px 34px rgba(19,34,56,.2);" +
      "transform:translateY(-50%) scale(.08);transform-origin:100% 50%;opacity:0;pointer-events:none;" +
      "transition:transform .26s cubic-bezier(.2,.8,.25,1),opacity .16s ease;z-index:950;padding:0 0 14px}" +
      ".sa-sheet.on{transform:translateY(-50%) scale(1);opacity:1;pointer-events:auto}" +
      ".sa-sheet .sa-wrap{margin:0;border:0;border-radius:0;background:transparent;padding:0}" +
      ".sa-sheet{padding:0 0 14px}" +
      ".sa-grab{display:none}" +
      ".sa-head{display:none}" +
      ".sa-strip{display:flex;gap:6px;padding:10px 12px 8px;align-items:center}" +
      ".sa-sq{flex:0 0 auto;font:inherit;font-size:.78em;padding:8px 12px;border-radius:999px;border:1px solid #d8cdb5;background:#fffdf9;color:#1e3557;cursor:pointer;white-space:nowrap}" +
      ".sa-sq-more{background:#132238;color:#dfb84c;border-color:#132238;margin-inline-start:auto}" +
      ".sa-more{display:none;padding:0 0 4px;max-height:44vh;overflow:auto}" +
      ".sa-more.on{display:block}" +
      ".sa-head{padding:2px 16px 10px;border-bottom:1px solid #e6ddcb}" +
      ".sa-head .sa-t{margin:0;font-size:1.02em;letter-spacing:.2px}" +
      ".sa-hint{margin:3px 0 0;font-size:.76em;color:#7b8794;line-height:1.5}" +
      ".sa-sheet .sa-chips{padding:0 16px;margin-top:10px}" +
      ".sa-group{padding:0 16px}" +
      ".sa-group .sa-sub{margin:12px 0 6px}" +
      ".sa-sheet .sa-row{margin:12px 16px 0}" +
      ".sa-sheet .sa-out{margin:10px 16px 0}" +
      ".sa-hand{margin:14px 16px 0;padding-top:12px;border-top:1px solid #e6ddcb}" +
      ".sa-hand .sa-sub{margin:0 0 8px}" +
      ".sa-hand-btns{display:flex;gap:8px}" +
      ".sa-hand-btn{flex:1;font:inherit;font-size:.84em;padding:9px 10px;border-radius:12px;border:1px solid #d8cdb5;background:#fffdf9;color:#132238;cursor:pointer;line-height:1.2}" +
      ".sa-hand-btn:active{background:#efe7d6}" +
      ".sa-foot{position:sticky;bottom:0;display:flex;align-items:center;gap:10px;margin:0;padding:10px 16px 12px;background:#fbf7ef;border-top:1px solid #e6ddcb}" +
      ".sa-jump{flex:1;font:inherit;font-size:.82em;padding:9px 12px;border-radius:999px;border:1px solid #d8cdb5;background:#fffdf9;color:#132238;cursor:pointer}" +
      ".sa-close{flex:0 0 auto;margin:0;width:34px;height:34px;border:1px solid #d8cdb5;border-radius:50%;background:#efe7d6;color:#132238;font-size:15px;line-height:1;cursor:pointer}" +
      ".sa-back{position:fixed;inset:0;background:transparent;pointer-events:none;z-index:940}" +
      ".sa-back.on{pointer-events:auto}" +
      ".sa-sheet{z-index:950}" +
      ".pbk-fab{display:none!important}" +
      ".voc{position:fixed;inset:0;z-index:1200;background:#fbf7ef;display:none;flex-direction:column;direction:rtl;font-family:inherit}" +
      ".voc.on{display:flex}" +
      ".voc-h{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#132238;color:#fbf7ef}" +
      ".voc-h h2{margin:0;font-size:1em;font-weight:800;flex:1}" +
      ".voc-x{width:32px;height:32px;border:1px solid rgba(223,184,76,.5);border-radius:50%;background:transparent;color:#dfb84c;font-size:15px;line-height:1;cursor:pointer}" +
      ".voc-body{flex:1;overflow:auto;padding:12px 14px 20px}" +
      ".voc-tools{display:flex;gap:8px;margin-bottom:12px}" +
      ".voc-search{flex:1;min-width:0;font:inherit;font-size:.85em;padding:9px 12px;border:1px solid #d8cdb5;border-radius:999px;background:#fffdf9;color:#1e3557}" +
      ".voc-sort{font:inherit;font-size:.8em;padding:9px 8px;border:1px solid #d8cdb5;border-radius:999px;background:#fffdf9;color:#1e3557}" +
      ".voc-g{border:1px solid #e6ddcb;border-radius:14px;background:#fffdf9;padding:12px;margin-bottom:10px}" +
      ".voc-g-top{display:flex;align-items:baseline;gap:8px}" +
      ".voc-g-name{font-weight:800;font-size:.95em;color:#132238;flex:1}" +
      ".voc-g-count{font-size:.78em;color:#7b8794}" +
      ".voc-bar{height:6px;border-radius:999px;background:#efe7d6;margin:9px 0 7px;overflow:hidden}" +
      ".voc-bar i{display:block;height:100%;background:#dfb84c}" +
      ".voc-meta{display:flex;gap:10px;font-size:.74em;color:#5f6b78;flex-wrap:wrap}" +
      ".voc-add{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}" +
      ".voc-in{flex:1;min-width:110px;font:inherit;font-size:.84em;padding:9px 11px;border:1px solid #d8cdb5;border-radius:10px;background:#fffdf9;color:#1e3557}" +
      ".voc-save{font:inherit;font-size:.82em;padding:9px 14px;min-height:44px;border:0;border-radius:10px;background:#132238;color:#f7f3ea;cursor:pointer}" +
      ".voc-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 2px;border-bottom:1px solid #efe7d6;font-size:.86em;color:#1d2733}" +
      ".voc-en{font-weight:700;color:#132238;flex:1 1 42%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;text-align:right}" +
      ".voc-ar{color:#5f6b78;flex:1 1 42%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".voc-row .voc-open{font-size:.72em;padding:5px 9px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}" +
      ".voc-row .voc-st{font-size:.66em;padding:2px 7px}" +
      ".voc-st{font-size:.7em;padding:3px 8px;border-radius:999px;border:1px solid #d8cdb5;background:#f7f3ea;color:#5f6b78;white-space:nowrap}" +
      ".voc-st.learned{background:#eaf3e6;border-color:#bcd7b0;color:#3d6b2c}" +
      ".voc-st.learning{background:#fdf1d8;border-color:#e6cf9b;color:#8a6a1e}" +
      ".voc-del{width:44px;height:44px;border:1px solid #e6ddcb;border-radius:50%;background:transparent;color:#8c1d18;font-size:15px;line-height:1;cursor:pointer}" +
      ".voc-empty{font-size:.82em;color:#7b8794;text-align:center;padding:18px 0}" +
      ".voc-empty-state{display:flex;flex-direction:column;align-items:center;gap:8px;padding:36px 18px;text-align:center}" +
      ".voc-empty-ic{width:48px;height:48px;color:#8a6d2f;opacity:.85}" +
      ".voc-empty-ic svg{width:48px;height:48px}" +
      ".voc-empty-t{margin:0;font-size:1.05em;font-weight:700;color:#1f2933}" +
      ".voc-empty-p{margin:0;font-size:.88em;line-height:1.6;color:#6b7785;max-width:17em}" +
      ".voc-empty-b{margin-top:10px;min-height:48px;padding:0 20px;border:0;border-radius:12px;background:#0e2a44;color:#fff;font:inherit;font-size:.95em;font-weight:700}" +
      ".voc-side{display:flex;flex-direction:column;align-items:flex-end;gap:2px;min-width:62px}" +
      ".voc-rel{font-size:.7em;color:#8a94a0;white-space:nowrap}" +
      ".voc-row{min-height:80px}" +
      ".voc-shade{position:fixed;inset:0;background:rgba(8,20,32,.45);z-index:60}" +
      ".voc-sheet{position:fixed;left:0;right:0;bottom:0;z-index:61;background:#fff;border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(8,20,32,.25);max-height:70vh;overflow:auto;padding:8px 16px 18px}" +
      ".voc-grab{width:40px;height:4px;border-radius:2px;background:#d3d9df;margin:6px auto 10px}" +
      ".voc-sheet h3{margin:0 0 10px;font-size:1.02em;font-weight:700;color:#1f2933}" +
      ".voc-lab{display:block;font-size:.78em;font-weight:700;color:#6b7785;margin:10px 0 4px}" +
      ".voc-fld{width:100%;box-sizing:border-box;min-height:48px;padding:0 12px;border:1px solid #d7dde3;border-radius:12px;font:inherit;font-size:.98em;background:#fff;color:#1f2933}" +
      ".voc-fld:focus{outline:2px solid #b8891e;outline-offset:1px}" +
      ".voc-save-b{width:100%;min-height:48px;margin-top:16px;border:0;border-radius:12px;background:#0e2a44;color:#fff;font:inherit;font-size:1em;font-weight:700}" +
      ".voc-del-b{width:100%;min-height:48px;margin-top:8px;border:1px solid #f0c9c9;border-radius:12px;background:#fff;color:#b42318;font:inherit;font-size:.95em;font-weight:700}" +
      ".voc-cancel-b{width:100%;min-height:48px;margin-top:8px;border:0;border-radius:12px;background:#f2f5f7;color:#3d4a57;font:inherit;font-size:.95em;font-weight:700}" +
      ".voc-g-foot{margin-top:8px}" +
      ".voc-open{font:inherit;font-size:.78em;padding:7px 12px;border:1px solid #d8cdb5;border-radius:999px;background:#f7f3ea;color:#132238;cursor:pointer}" +
      ".voc-import{border:1px solid #e6ddcb;border-radius:14px;background:#fffdf9;padding:12px;margin-bottom:12px}" +
      ".voc-ta{width:100%;box-sizing:border-box;font:inherit;font-size:.84em;padding:9px 11px;border:1px solid #d8cdb5;border-radius:10px;background:#fff;color:#1e3557;resize:vertical;direction:ltr;text-align:left}" +
      ".voc-file{font:inherit;font-size:.78em;max-width:100%}" +
      ".voc-preview{margin-top:10px}" +
      ".sa-capture{position:fixed;z-index:1100;font:inherit;font-size:.74em;padding:6px 11px;border:0;border-radius:999px;background:#132238;color:#f7f3ea;box-shadow:0 4px 14px rgba(19,34,56,.3);cursor:pointer}" +
      ".sa-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:1300;background:#132238;color:#f7f3ea;font-size:.8em;padding:9px 16px;border-radius:999px;opacity:0;pointer-events:none;transition:opacity .2s ease;max-width:80vw;text-align:center}" +
      ".sa-toast.on{opacity:1}" +
      ".sa-caprow{position:fixed;left:0;right:0;bottom:60px;z-index:1100;display:none;gap:8px;padding:10px 12px;background:#fffdf9;border-top:1px solid #e6ddcb}" +
      ".sa-caprow.on{display:flex}" +
      ".sa-capin{flex:1;min-width:0;font:inherit;font-size:.86em;padding:9px 12px;border:1px solid #d8cdb5;border-radius:999px;background:#fff;color:#1e3557}" +
      ".sa-capok{font:inherit;font-size:.82em;padding:9px 16px;border:0;border-radius:999px;background:#132238;color:#f7f3ea;cursor:pointer}" +
      /* الوضع الليلي: المكتبة كانت بتفضل بيضة بالكامل جوه الوضع الليلي */
      "body.dark-mode .voc{background:#0f1a2b;color:#e8e2d4}" +
      "body.dark-mode .voc-h{background:#0c1728;color:#e8e2d4}" +
      "body.dark-mode .voc-g,body.dark-mode .voc-import{background:#101c2e;border-color:#1c2a3f}" +
      "body.dark-mode .voc-g-name,body.dark-mode .voc-en,body.dark-mode .voc-empty-t{color:#e8e2d4}" +
      "body.dark-mode .voc-g-count,body.dark-mode .voc-ar,body.dark-mode .voc-meta,body.dark-mode .voc-rel{color:#9ca6b5}" +
      "body.dark-mode .voc-bar{background:#1c2a3f}" +
      "body.dark-mode .voc-row{border-bottom-color:#1c2a3f;color:#e8e2d4}" +
      "body.dark-mode .voc-search,body.dark-mode .voc-sort,body.dark-mode .voc-in,body.dark-mode .voc-ta{background:#182332;border-color:#2a394e;color:#e8e2d4}" +
      "body.dark-mode .voc-save{background:#c9a24a;color:#101c2e}" +
      "body.dark-mode .voc-open{background:#182332;border-color:#2a394e;color:#e8e2d4}" +
      "body.dark-mode .voc-st{background:#182332;border-color:#2a394e;color:#9ca6b5}" +
      "body.dark-mode .voc-st.learned{background:#16281c;border-color:#2f4a33;color:#a9d39a}" +
      "body.dark-mode .voc-st.learning{background:#2a2416;border-color:#4a3d1f;color:#e2c78a}" +
      "body.dark-mode .voc-del{color:#f08a80;border-color:#2a394e}" +
      "body.dark-mode .voc-empty,body.dark-mode .voc-empty-p{color:#9ca6b5}" +
      "body.dark-mode .voc-shade{background:rgba(0,0,0,.6)}" +
      "body.dark-mode .voc-sheet{background:#101c2e;color:#e8e2d4}" +
      "body.dark-mode .voc-sheet h3{color:#e8e2d4}" +
      "body.dark-mode .voc-lab{color:#9ca6b5}" +
      "body.dark-mode .voc-fld{background:#182332;border-color:#2a394e;color:#e8e2d4}" +
      "body.dark-mode .voc-save-b{background:#c9a24a;color:#101c2e}" +
      "body.dark-mode .voc-cancel-b{background:#182332;color:#e8e2d4}" +
      "body.dark-mode .voc-del-b{background:#1b1418;border-color:#4a2b2b;color:#f08a80}" +
      "body.dark-mode .voc-grab{background:#2a394e}" +
      "body.dark-mode .voc-empty-b{background:#c9a24a;color:#101c2e}" +
      /* مساحة اللمس: علامة الحذف كانت 26px والإغلاق 32px، بنخلي مساحة اللمس 44 من غير ما الشكل يتغير */
      ".voc-x{position:relative}" +
      ".voc-x::after{content:\"\";position:absolute;inset:-6px;border-radius:50%}";
    document.head.appendChild(s);
  }

  var inputRef = null, outRef = null, chipsRef = null, wrongRef = null, sheetRef = null;

  function chipFor(label) {
    var b = el("button", "sa-chip", label);
    b.type = "button";
    b.addEventListener("click", function () { ask(label, outRef, inputRef); }, false);
    return b;
  }

  function build() {
    if (sheetRef && sheetRef.parentNode) return sheetRef;
    style();
    var sheet = el("div", "sa-sheet");
    sheet.id = "saSheet";
    sheetRef = sheet;
    var strip = el("div", "sa-strip");
    var quick = [
      ["اشرح المقطع", "اشرح المقطع"],
      ["اسألني عنه", "اسألني عنه"],
      ["الامتحان", "إيه المتوقع ييجي منه في الامتحان؟"],
      ["المزيد", null]
    ];
    var more = el("div", "sa-more");
    quick.forEach(function (q) {
      var b = el("button", q[1] ? "sa-sq" : "sa-sq sa-sq-more", q[0]);
      b.type = "button";
      if (q[1]) {
        b.addEventListener("click", function () { ask(q[1], outRef, inputRef); }, false);
      } else {
        b.addEventListener("click", function () {
          var open = more.classList.toggle("on");
          b.textContent = open ? "أقل" : "المزيد";
        }, false);
      }
      strip.appendChild(b);
    });
    sheet.appendChild(strip);
    /* one bar, the way WhatsApp does it: mic inside on the left, the words in the
       middle, the plus on the right, and the plus turns into send once he types */
    var row = el("div", "sa-row");
    var input = el("input", "sa-in");
    input.type = "text";
    input.setAttribute("placeholder", "السؤال الحر متوقف دلوقتي — استخدم الأزرار فوق");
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
    more.appendChild(row);
    var out = el("div", "sa-out");
    outRef = out; inputRef = input;
    sheet.appendChild(out);
    go.addEventListener("click", function () { ask(input.value.trim(), out, input); }, false);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); ask(input.value.trim(), out, input); }
    }, false);
    /* the outside services stay outside: the question leaves with him, nothing is embedded */
    var hand = el("div", "sa-hand");
    hand.appendChild(el("div", "sa-sub", "كمّل مع مساعد برة الموقع"));
    var hb = el("div", "sa-hand-btns");
    hb.appendChild(handoff("ChatGPT", function (q) { return q ? "https://chatgpt.com/?q=" + encodeURIComponent(q) : "https://chatgpt.com/"; }));
    hb.appendChild(handoff("Gemini", function () { return "https://gemini.google.com/app"; }));
    hand.appendChild(hb);
    more.appendChild(hand);

    var foot = el("div", "sa-foot");
    var jump = el("button", "sa-jump", "روح للصفحة اللي أنا فيها");
    jump.type = "button";
    if (!document.querySelector('[data-tab="book"]')) jump.style.display = "none";
    jump.addEventListener("click", function () { goToPage(); }, false);
    if (document.getElementById("pbkOpen")) {
      var origBtn = el("button", "voc-open", "الكتاب الأصلي");
      origBtn.type = "button";
      origBtn.style.width = "100%";
      origBtn.style.marginTop = "8px";
      origBtn.addEventListener("click", function () {
        shut();
        var b = document.getElementById("pbkOpen");
        if (b) { try { b.click(); } catch (e) {} }
      }, false);
      more.appendChild(origBtn);
    }
    if (subject) {
      var capBtn = el("button", "voc-open", "ضيف كلمة من الصفحة");
      capBtn.type = "button";
      capBtn.style.width = "100%";
      capBtn.style.marginTop = "8px";
      capBtn.addEventListener("click", function () {
        shut();
        if (window.saCapture) window.saCapture();
      }, false);
      more.appendChild(capBtn);
    }
    var lockBtn = el("button", "voc-open", lockOn() ? "قفل التقليب: شغال" : "اقفل تقليب الصفحات");
    lockBtn.type = "button";
    lockBtn.style.width = "100%";
    lockBtn.style.marginTop = "8px";
    lockBtn.addEventListener("click", function () {
      var on = !lockOn();
      lockSet(on);
      lockBtn.textContent = on ? "قفل التقليب: شغال" : "اقفل تقليب الصفحات";
      vToast(on ? "التقليب مقفول. القراءة والتمرير شغالين." : "التقليب رجع عادي.");
    }, false);
    more.appendChild(lockBtn);

    var vocabBtn = el("button", "voc-open", "المفردات");
    vocabBtn.type = "button";
    vocabBtn.style.width = "100%";
    vocabBtn.style.marginTop = "8px";
    vocabBtn.addEventListener("click", function () { openVocab(); }, false);
    more.appendChild(vocabBtn);

    more.appendChild(jump);

    var close = el("button", "sa-close", "✕");
    close.type = "button";
    close.setAttribute("aria-label", "اقفل المساعد");
    close.addEventListener("click", function () { shut(); }, false);
    foot.appendChild(close);
    sheet.appendChild(more);
    sheet.appendChild(foot);

    var back = el("div", "sa-back");
    back.addEventListener("click", function () { shut(); }, false);
    document.body.appendChild(back);
    document.body.appendChild(sheet);

    var fab = el("button", "sa-fab", "");
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4l1.7 4.2L17 10l-4.3 1.8L11 16l-1.7-4.2L5 10l4.3-1.8z"/><path d="M18 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>';
    /* he drags it up or down and it stays where he leaves it; it never leaves the edge */
    var FKEY = "salah-fab-y";
    function fabApply(pct) {
      var p = Math.max(8, Math.min(92, pct));
      fab.style.top = p + "%";
      fab.style.transform = "translateY(-50%)";
      return p;
    }
    try {
      var saved = parseFloat(localStorage.getItem(FKEY));
      if (!isNaN(saved)) fabApply(saved);
    } catch (e) {}
    var dragging = false, moved = false, startY = 0, startPct = 52;
    fab.addEventListener("pointerdown", function (e) {
      dragging = true; moved = false;
      startY = e.clientY;
      startPct = parseFloat(fab.style.top) || 52;
      try { fab.setPointerCapture(e.pointerId); } catch (err) {}
    }, false);
    fab.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dy = e.clientY - startY;
      if (!moved && Math.abs(dy) < 6) return;
      moved = true;
      fab.classList.add("dragging");
      e.preventDefault();
      var pct = startPct + (dy / window.innerHeight) * 100;
      fabApply(pct);
      if (sheet.classList.contains("on")) sheet.style.top = fab.style.top;
    }, false);
    function fabEnd(e) {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove("dragging");
      try { fab.releasePointerCapture(e.pointerId); } catch (err) {}
      if (moved) {
        try { localStorage.setItem(FKEY, String(parseFloat(fab.style.top) || 52)); } catch (err) {}
      }
    }
    fab.addEventListener("pointerup", fabEnd, false);
    fab.addEventListener("pointercancel", fabEnd, false);
    fab.addEventListener("click", function (e) {
      if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); }
    }, true);
    fab.type = "button";
    fab.setAttribute("aria-label", "افتح المساعد");
    fab.title = "المساعد";
    fab.addEventListener("click", function () {
      sheet.style.top = fab.style.top || "52%";
      sheet.classList.add("on");
      back.classList.add("on");
      fab.classList.add("on");
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 260);
    }, false);
    document.body.appendChild(fab);
    return sheet;
  }

  function shut() {
    var s = document.getElementById("saSheet");
    var b = document.querySelector(".sa-back");
    var f = document.querySelector(".sa-fab");
    if (s) s.classList.remove("on");
    if (b) b.classList.remove("on");
    if (f) f.classList.remove("on");
    var w = document.querySelector(".ai-shortcut-wrapper");
    if (w) w.classList.remove("sa-hidden");
  }

  function goToPage() {
    shut();
    var tab = document.querySelector('[data-tab="book"]');
    var book = document.getElementById("p-book");
    if (tab && book && !book.classList.contains("on")) { try { tab.click(); } catch (e) {} }
    setTimeout(function () {
      var n = (window.S && typeof window.S.page === "number") ? window.S.page : 0;
      var target = document.getElementById("bk-page-" + n) || document.querySelector(".bk-page.pdfp");
      if (target && target.scrollIntoView) {
        try { target.scrollIntoView({ block: "center" }); } catch (e) { target.scrollIntoView(); }
      }
    }, 320);
  }

  function handoff(name, makeUrl) {
    var b = el("button", "sa-hand-btn", name);
    b.type = "button";
    b.addEventListener("click", function () {
      var q = (inputRef && inputRef.value.trim()) || "";
      try { if (q && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(q); } catch (e) {}
      var url = makeUrl(q);
      try { window.open(url, "_blank", "noopener"); } catch (e) {}
      say(outRef, q ? "السؤال اتنسخ. كمّل بيه في " + name + " في التاب الجديد." : "فتحت " + name + " في تاب جديد.");
    }, false);
    return b;
  }

  /* ===== vocabulary: groups per subject, local only, no network at all ===== */
  var VKEY = "salah-vocab-v1";
  var VGROUPS = [
    { id: "drama", name: "الدراما" },
    { id: "criticism", name: "النقد" },
    { id: "phonetics", name: "الصوتيات" },
    { id: "essay", name: "المقال" },
    { id: "listening", name: "الاستماع" },
    { id: "skills", name: "المهارات" },
    { id: "translation", name: "الترجمة" }
  ];
  /* أي مجموعة كلمات في المخزن مش في اللستة فوق لازم تظهر برضه */
  function vGroupsFor(words) {
    var out = VGROUPS.slice();
    var have = {};
    out.forEach(function (g) { have[g.id] = 1; });
    (words || []).forEach(function (w) {
      var g = w && w.group;
      if (g && !have[g]) { have[g] = 1; out.push({ id: g, name: g }); }
    });
    return out;
  }
  /* سلم المراجعة: 1 · 2 · 3 · 7 · 14 · 30 · 90 يومًا.
     صح = درجة لفوق (بحد أقصى 90)، غلط = رجوع لدرجة 1 (ولو هي في 1 تفضل 1
     والمراجعة بكره مش النهاردة عشان ما تعلقش في نفس الجلسة). */
  var VINTERVAL = [1, 2, 3, 7, 14, 30, 90];
  var VLADDER_MAX = VINTERVAL.length;   /* 7 درجات */

  function vClampBox(n) {
    n = parseInt(n, 10) || 1;
    if (n < 1) n = 1;
    if (n > VLADDER_MAX) n = VLADDER_MAX;
    return n;
  }

  function vLoad() {
    var raw = null;
    try { raw = localStorage.getItem(VKEY); } catch (e) { raw = null; }
    if (!raw) return { words: [] };
    try {
      var d = JSON.parse(raw);
      if (!d || !d.words) return { words: [] };
      /* الكود القديم كان بيزوّد درجة كل كلمة +1 مع كل فتحة للصفحة، فالدرجة
         كانت بتطلع لوحدها من غير إجابة. مرة واحدة بس: بنرجّع الدرجة لآخر
         حاجة اتعملت فعلاً في hist، والكلمة اللي معندهاش تاريخ درجتها 1. */
      if (!d.mig || d.mig < 2) {
        d.words.forEach(function (w) {
          var h = (w.hist && w.hist.length) ? w.hist[w.hist.length - 1] : null;
          w.box = vClampBox(h && h.to ? h.to : 1);
        });
        d.mig = 2;
        vSave(d);
      }
      d.words.forEach(function (w) { w.box = vClampBox(w.box); });
      return d;
    } catch (e) { return { words: [] }; }
  }
  function vSave(d) {
    try { localStorage.setItem(VKEY, JSON.stringify(d)); } catch (e) {}
  }
  function vDay(ts) { return Math.floor(ts / 86400000); }
  function vState(w) {
    if (vClampBox(w.box) >= VLADDER_MAX) return "learned";
    if (!w.correct && !w.wrong) return "new";
    return "learning";
  }
  /* شارة الدرجة: «7 أيام» / «متقنة» / «متعثرة» */
  function vBadge(w) {
    if (!w.correct && !w.wrong) return "جديدة";
    var box = vClampBox(w.box);
    if (box >= VLADDER_MAX) return "متقنة";
    if (box === 1 && w.wrong) return "متعثرة";
    var d = VINTERVAL[box - 1];
    return d === 1 ? "1 يوم" : d + " أيام";
  }
  function vNext(w) { return (w.next || 0); }
  function vDue(w) { return vNext(w) <= vDay(Date.now()); }
  function vLabel(st) { return st === "learned" ? "متعلمة" : (st === "learning" ? "قيد التعلم" : "جديدة"); }

  function vStamp(w, ok) {
    var from = vClampBox(w.box);
    var to;
    if (ok) {
      w.correct = (w.correct || 0) + 1;
      to = Math.min(VLADDER_MAX, from + 1);
    } else {
      w.wrong = (w.wrong || 0) + 1;
      to = 1;                       /* الغلط بيرجّع لدرجة 1 */
    }
    w.box = to;
    /* الموعد من وقت الإجابة + فاصل الدرجة الجديدة */
    var days = VINTERVAL[to - 1];
    if (!ok && to === 1) days = 1;  /* غلط في الدرجة 1: بكره، مش النهاردة */
    w.last = Date.now();
    w.next = vDay(w.last) + days;
    w.hist = (w.hist || []).concat([{ from: from, to: to, event: ok ? "correct" : "wrong", at: w.last }]);
    if (w.hist.length > 200) w.hist = w.hist.slice(-200);
    return w;
  }

  var vocEl = null, vocQuery = "", vocSort = "az";
  var vocShown = {};   /* كم كلمة معروضة في كل جروب */

  function openVocab() {
    shut();
    if (!vocEl) {
      vocEl = el("div", "voc");
      vocEl.id = "vocScreen";
      var h = el("div", "voc-h");
      var title = el("h2", null, "المفردات");
      h.appendChild(title);
      var impBtn = el("button", "voc-x", "⤓");
      impBtn.type = "button";
      impBtn.setAttribute("aria-label", "استيراد كلمات");
      impBtn.title = "استيراد كلمات";
      impBtn.addEventListener("click", function () {
        var box = vocEl.querySelector(".voc-import");
        if (!box) {
          box = el("div", "voc-import");
          vocEl.querySelector(".voc-body").insertBefore(box, vocEl.querySelector(".voc-body").firstChild);
          vImportUI(box);
        } else if (box.style.display === "none") { box.style.display = ""; }
        else { box.style.display = "none"; }
      }, false);
      h.appendChild(impBtn);
      var x = el("button", "voc-x", "✕");
      x.type = "button";
      x.setAttribute("aria-label", "اقفل المفردات");
      x.addEventListener("click", function () { vocEl.classList.remove("on"); }, false);
      h.appendChild(x);
      vocEl.appendChild(h);
      var body = el("div", "voc-body");
      vocEl.appendChild(body);
      document.body.appendChild(vocEl);
    }
    vocEl.classList.add("on");
    vPaint();
    vSeed().then(function () { if (vocEl.classList.contains("on")) vPaint(); });
  }

  /* ===== import: paste, CSV, or xlsx. The xlsx engine is fetched once, when he picks a file ===== */
  var XLSX_URL = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
  var xlsxP = null;
  function vXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (xlsxP) return xlsxP;
    xlsxP = new Promise(function (res, rej) {
      var sc = document.createElement("script");
      sc.src = XLSX_URL;
      sc.onload = function () { window.XLSX ? res(window.XLSX) : rej(new Error("no engine")); };
      sc.onerror = function () { xlsxP = null; rej(new Error("engine failed")); };
      document.head.appendChild(sc);
    });
    return xlsxP;
  }

  function vSplit(line) {
    if (line.indexOf("\t") >= 0) return line.split("\t");
    var out = [], cur = "", q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line.charAt(i);
      if (c === '"') { if (q && line.charAt(i + 1) === '"') { cur += '"'; i++; } else { q = !q; } }
      else if ((c === "," || c === ";" || c === "|") && !q) { out.push(cur); cur = ""; }
      else cur += c;
    }
    out.push(cur);
    return out;
  }

  function vNorm(rows) {
    var d = vLoad();
    var seen = {};
    var list = [];
    rows.forEach(function (r) {
      if (!r) return;
      var en = (r[0] || "").toString().trim();
      var ar = (r[1] || "").toString().trim();
      var ex = (r[2] || "").toString().trim();
      var gname = (r[3] || "").toString().trim();
      if (!en && !ar) return;
      if (/^(word|english|كلمة)$/i.test(en)) return;
      var gid = subject || "drama";
      if (gname) {
        var found = null;
        VGROUPS.forEach(function (g) { if (g.name === gname || g.id === gname.toLowerCase()) found = g.id; });
        if (found) gid = found;
        else gid = gname.toLowerCase().replace(/\s+/g, "-");
      }
      var st = "ok";
      if (!en || !ar) st = "missing";
      var key = gid + "|" + en.toLowerCase();
      if (st === "ok" && (seen[key] || d.words.some(function (w) { return w.group === gid && w.en.toLowerCase() === en.toLowerCase(); }))) st = "dup";
      if (st === "ok") seen[key] = 1;
      list.push({ en: en, ar: ar, ex: ex, group: gid, status: st });
    });
    return list;
  }

  function vCommit(list) {
    var d = vLoad();
    var added = 0;
    list.forEach(function (r) {
      if (r.status !== "ok") return;
      d.words.push({
        id: "w" + Date.now() + Math.floor(Math.random() * 10000) + added,
        en: r.en, ar: r.ar, ex: r.ex || "", group: r.group,
        box: 1, correct: 0, wrong: 0, last: 0, next: 0
      });
      added++;
    });
    vSave(d);
    return added;
  }

  var vPending = null;

  function vImportUI(box) {
    box.textContent = "";
    var ta = el("textarea", "voc-ta");
    ta.placeholder = "الصق الكلمات هنا، كل كلمة في سطر: الكلمة، المعنى، مثال، المجموعة";
    ta.rows = 4;
    box.appendChild(ta);

    var row = el("div", "voc-add");
    var file = document.createElement("input");
    file.type = "file";
    file.accept = ".csv,.txt,.tsv,.xlsx";
    file.className = "voc-file";
    row.appendChild(file);
    var parseBtn = el("button", "voc-save", "استورد");
    parseBtn.type = "button";
    row.appendChild(parseBtn);
    box.appendChild(row);

    var out = el("div", "voc-preview");
    box.appendChild(out);

    function show(list) {
      vPending = list;
      out.textContent = "";
      if (!list.length) { out.appendChild(el("div", "voc-empty", "مفيش صفوف مفهومة.")); return; }
      var ok = 0, dup = 0, miss = 0;
      list.forEach(function (r) { if (r.status === "ok") ok++; else if (r.status === "dup") dup++; else miss++; });
      out.appendChild(el("div", "voc-meta", ok + " صالحة · " + dup + " مكررة · " + miss + " ناقصة الترجمة"));
      list.slice(0, 12).forEach(function (r) {
        var line = el("div", "voc-row");
        line.appendChild(el("span", "voc-en", r.en || "—"));
        line.appendChild(el("span", "voc-ar", r.ar || "—"));
        line.appendChild(el("span", "voc-st" + (r.status === "ok" ? "" : " learning"), r.status === "ok" ? r.group : (r.status === "dup" ? "مكررة" : "ناقصة")));
        out.appendChild(line);
      });
      var go = el("button", "voc-save", "أكد الاستيراد");
      go.type = "button";
      go.style.marginTop = "10px";
      go.addEventListener("click", function () {
        var n = vCommit(vPending);
        vPaint();
        var body = vocEl.querySelector(".voc-body");
        var msg = el("div", "voc-empty", "اتضاف " + n + " كلمة لقايمتك.");
        if (body) body.insertBefore(msg, body.firstChild);
      }, false);
      out.appendChild(go);
    }

    parseBtn.addEventListener("click", function () {
      var text = ta.value.trim();
      if (!text) { out.textContent = ""; out.appendChild(el("div", "voc-empty", "الصق كلمات الأول، أو اختار ملف.")); return; }
      var rows = text.split(/\r?\n/).map(vSplit);
      show(vNorm(rows));
    }, false);

    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (!f) return;
      out.textContent = "";
      out.appendChild(el("div", "voc-empty", "بقرأ الملف…"));
      if (/\.xlsx$/i.test(f.name)) {
        /* the engine comes down once, here, and stays for the session */
        vXlsx().then(function (X) {
          var fr = new FileReader();
          fr.onload = function () {
            try {
              var wb = X.read(new Uint8Array(fr.result), { type: "array" });
              var ws = wb.Sheets[wb.SheetNames[0]];
              var rows = X.utils.sheet_to_json(ws, { header: 1, blankrows: false });
              show(vNorm(rows));
            } catch (e) {
              out.textContent = "";
              out.appendChild(el("div", "voc-empty", "الملف مش مقروء. جرّب تحفظه CSV."));
            }
          };
          fr.readAsArrayBuffer(f);
        })["catch"](function () {
          out.textContent = "";
          out.appendChild(el("div", "voc-empty", "محرك الإكسل محتاج نت أول مرة. حوّل الملف CSV أو الصق الكلمات."));
        });
        return;
      }
      var rd = new FileReader();
      rd.onload = function () {
        var rows = String(rd.result || "").split(/\r?\n/).map(vSplit);
        show(vNorm(rows));
      };
      rd.readAsText(f, "utf-8");
    }, false);
  }

  /* ===== seed each subject's group from its own file, once, only if that group is still empty =====
     السبعة بيتطلبوا مع بعض مش واحد ورا التاني: كل ملف لوحده بياخد ~1.5 ثانية
     انتظار، فسبعة ورا بعض = 12.5 ثانية قبل ما المكتبة تبقى كاملة. بالتوازي
     نفس الميجابايتات بس 2.6 ثانية. الحفظ بيحصل مرة واحدة في الآخر عشان
     مايحصلش تعارض بين كتابتين في نفس الوقت. */
  function vSeedFetch(id) {
    var flag = "salah-vocab-seeded-" + id;
    try { if (localStorage.getItem(flag) === "1") return Promise.resolve(null); } catch (e) {}
    var d = vLoad();
    if (d.words.some(function (w) { return w.group === id; })) {
      try { localStorage.setItem(flag, "1"); } catch (e) {}
      return Promise.resolve(null);
    }
    return fetch("../books/pages/" + id + "/words.json", { cache: "force-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return (j && j.words && j.words.length) ? { id: id, words: j.words } : null; })
      .catch(function () { return null; });
  }
  /* المكتبة بتعرض السبعة كلهم، فبنملا كل مجموعة من ملف مادتها في مرة واحدة */
  function vSeed() {
    if (!subject) return Promise.resolve();
    var ids = [subject].concat(VGROUPS.map(function (g) { return g.id; }).filter(function (id) { return id !== subject; }));
    return Promise.all(ids.map(vSeedFetch)).then(function (list) {
      var dd = vLoad();
      var have = {};
      dd.words.forEach(function (w) { have[(w.group || "") + "|" + String(w.en).toLowerCase()] = 1; });
      var added = 0;
      list.forEach(function (item) {
        if (!item) return;
        item.words.forEach(function (w) {
          if (!w || !w.en) return;
          var key = item.id + "|" + String(w.en).toLowerCase();
          if (have[key]) return;
          dd.words.push({
            id: "w" + Date.now() + Math.floor(Math.random() * 100000) + added,
            en: w.en, ar: w.ar || "", ex: w.ex || "", group: item.id,
            page: (typeof w.page === "number") ? w.page : null,
            box: 1, correct: 0, wrong: 0, last: 0, next: 0
          });
          have[key] = 1; added++;
        });
        try { localStorage.setItem("salah-vocab-seeded-" + item.id, "1"); } catch (e) {}
      });
      if (added) vSave(dd);
      if (vocEl && vocEl.classList.contains("on")) vPaint();
    });
  }

  /* ---------- شيت التعديل (إضافة/تعديل/حذف) ---------- */
  function openEdit(w) {
    var isNew = !w;
    var shade = el("div", "voc-shade");
    var sheet = el("div", "voc-sheet");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.appendChild(el("div", "voc-grab"));
    sheet.appendChild(el("h3", null, isNew ? "كلمة جديدة" : "تعديل الكلمة"));

    function field(labelText, tag, value) {
      sheet.appendChild(el("label", "voc-lab", labelText));
      var inp = document.createElement(tag);
      inp.className = "voc-fld";
      if (tag === "input") { inp.type = "text"; inp.value = value || ""; }
      sheet.appendChild(inp);
      return inp;
    }
    var en = field("الكلمة بالإنجليزي", "input", w ? w.en : "");
    var ar = field("المعنى بالعربي", "input", w ? w.ar : "");
    sheet.appendChild(el("label", "voc-lab", "المجموعة"));
    var gsel = document.createElement("select");
    gsel.className = "voc-fld";
    VGROUPS.forEach(function (g) {
      var op = document.createElement("option");
      op.value = g.id; op.textContent = g.name;
      if ((w ? w.group : subject) === g.id) op.selected = true;
      gsel.appendChild(op);
    });
    sheet.appendChild(gsel);

    var dirty = false;
    [en, ar].forEach(function (i) { i.addEventListener("input", function () { dirty = true; }, false); });
    gsel.addEventListener("change", function () { dirty = true; }, false);

    function close(force) {
      if (!force && dirty) {
        if (!window.confirm("فيه تعديل مش محفوظ. تسيبه وتخرج؟")) return;
      }
      document.removeEventListener("keydown", onKey, false);
      if (shade.parentNode) shade.parentNode.removeChild(shade);
      if (sheet.parentNode) sheet.parentNode.removeChild(sheet);
      document.body.classList.remove("voc-sheet-open");
    }
    function onKey(e) { if (e.key === "Escape") { e.preventDefault(); close(false); } }
    document.addEventListener("keydown", onKey, false);
    shade.addEventListener("click", function () { close(false); }, false);

    var save = el("button", "voc-save-b", isNew ? "أضف الكلمة" : "احفظ التعديل");
    save.type = "button";
    save.addEventListener("click", function () {
      var e1 = en.value.trim(), a1 = ar.value.trim();
      if (!e1 || !a1) {
        var miss = !e1 ? en : ar;
        miss.setAttribute("aria-invalid", "true");
        miss.focus();
        return;
      }
      var dd = vLoad();
      if (isNew) {
        var hit = null;
        dd.words.forEach(function (z) { if (z.en.toLowerCase() === e1.toLowerCase() && z.group === gsel.value) hit = z; });
        if (hit) { hit.ar = hit.ar.indexOf(a1) < 0 ? hit.ar + " / " + a1 : hit.ar; }
        else {
          dd.words.push({ id: "w" + Date.now() + Math.floor(Math.random() * 1000), en: e1, ar: a1, group: gsel.value, box: 1, correct: 0, wrong: 0, last: 0, next: 0, hist: [] });
        }
      } else {
        dd.words.forEach(function (z) {
          if (z.id === w.id) { z.en = e1; z.ar = a1; z.group = gsel.value; }
        });
      }
      vSave(dd);
      dirty = false;
      close(true);
      vPaint();
    }, false);
    sheet.appendChild(save);

    if (!isNew) {
      var del = el("button", "voc-del-b", "احذف الكلمة");
      del.type = "button";
      del.addEventListener("click", function () {
        if (!window.confirm("تحذف «" + w.en + "»؟ مش هينفع ترجعها.")) return;
        var dd = vLoad();
        dd.words = dd.words.filter(function (z) { return z.id !== w.id; });
        vSave(dd);
        dirty = false;
        close(true);
        vPaint();
      }, false);
      sheet.appendChild(del);
    }

    var cancel = el("button", "voc-cancel-b", "إلغاء");
    cancel.type = "button";
    cancel.addEventListener("click", function () { close(false); }, false);
    sheet.appendChild(cancel);

    document.body.appendChild(shade);
    document.body.appendChild(sheet);
    document.body.classList.add("voc-sheet-open");
    setTimeout(function () { try { en.focus(); } catch (e) {} }, 60);
  }

  function vPaint() {
    var body = vocEl.querySelector(".voc-body");
    var d = vLoad();
    body.textContent = "";

    var tools = el("div", "voc-tools");
    var search = el("input", "voc-search");
    search.type = "search";
    search.placeholder = "دوّر في الكلمات أو المعاني…";
    search.value = vocQuery;
    search.addEventListener("input", function () { vocQuery = search.value.trim(); vPaint(); }, false);
    tools.appendChild(search);
    var sort = el("select", "voc-sort");
    [["az", "أ-ي"], ["new", "الجديد الأول"], ["due", "المستحق الأول"]].forEach(function (o) {
      var op = document.createElement("option");
      op.value = o[0]; op.textContent = o[1];
      if (vocSort === o[0]) op.selected = true;
      sort.appendChild(op);
    });
    sort.addEventListener("change", function () { vocSort = sort.value; vPaint(); }, false);
    tools.appendChild(sort);
    body.appendChild(tools);

    var add = el("div", "voc-add");
    var en = el("input", "voc-in"); en.type = "text"; en.placeholder = "الكلمة بالإنجليزي";
    var ar = el("input", "voc-in"); ar.type = "text"; ar.placeholder = "المعنى بالعربي";
    var gsel = el("select", "voc-sort");
    VGROUPS.forEach(function (g) {
      var op = document.createElement("option");
      op.value = g.id; op.textContent = g.name;
      if (subject === g.id) op.selected = true;
      gsel.appendChild(op);
    });
    var save = el("button", "voc-save", "ضيف");
    save.type = "button";
    save.addEventListener("click", function () {
      var e1 = en.value.trim(), a1 = ar.value.trim();
      if (!e1 || !a1) { return; }
      var dd = vLoad();
      var hit = null;
      dd.words.forEach(function (w) { if (w.en.toLowerCase() === e1.toLowerCase() && w.group === gsel.value) hit = w; });
      if (hit) { hit.ar = hit.ar.indexOf(a1) < 0 ? hit.ar + " / " + a1 : hit.ar; }
      else {
        dd.words.push({ id: "w" + Date.now() + Math.floor(Math.random() * 1000), en: e1, ar: a1, group: gsel.value, box: 0, correct: 0, wrong: 0, last: 0, next: 0 });
      }
      vSave(dd);
      en.value = ""; ar.value = "";
      vPaint();
    }, false);
    add.appendChild(en); add.appendChild(ar); add.appendChild(gsel); add.appendChild(save);
    body.appendChild(add);

    var q = vocQuery.toLowerCase();
    var words = d.words.filter(function (w) {
      if (!q) return true;
      return (w.en + " " + w.ar).toLowerCase().indexOf(q) >= 0;
    });

    vGroupsFor(d.words).forEach(function (g) {
      var all = d.words.filter(function (w) { return w.group === g.id; });
      var nw = 0, lg = 0, ln = 0, due = 0;
      all.forEach(function (w) {
        var st = vState(w);
        if (st === "new") nw++; else if (st === "learning") ln++; else lg++;
        if (vDue(w)) due++;
      });
      var card = el("div", "voc-g");
      var top = el("div", "voc-g-top");
      top.appendChild(el("div", "voc-g-name", g.name));
      top.appendChild(el("div", "voc-g-count", all.length + " كلمة"));
      card.appendChild(top);
      var pct = all.length ? Math.round((lg / all.length) * 100) : 0;
      var bar = el("div", "voc-bar");
      var fill = el("i");
      fill.style.width = pct + "%";
      bar.appendChild(fill);
      card.appendChild(bar);
      var meta = el("div", "voc-meta");
      meta.appendChild(el("span", null, lg + " متعلمة"));
      meta.appendChild(el("span", null, ln + " بتتعلم"));
      meta.appendChild(el("span", null, nw + " جديدة"));
      if (due) meta.appendChild(el("span", null, due + " مستحقة"));
      card.appendChild(meta);

      var mine = words.filter(function (w) { return w.group === g.id; });
      if (vocSort === "az") mine.sort(function (a, b) { return a.en.localeCompare(b.en); });
      else if (vocSort === "new") mine.sort(function (a, b) { return (b.last || 0) - (a.last || 0); });
      else mine.sort(function (a, b) { return vNext(a) - vNext(b); });

      var list = el("div");
      var lim = vocShown[g.id] || 40;
      mine.slice(0, lim).forEach(function (w) {
        var st = vState(w);
        var row = el("div", "voc-row");
        row.setAttribute("role", "button");
        row.setAttribute("tabindex", "0");
        row.title = "دوس للتعديل";
        row.addEventListener("click", function () { openEdit(w); }, false);
        row.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openEdit(w); }
        }, false);
        row.appendChild(el("span", "voc-en", w.en));
        row.appendChild(el("span", "voc-ar", w.ar));
        var right = el("span", "voc-side");
        var badge = el("span", "voc-st " + st, vBadge(w));
        right.appendChild(badge);
        var rel = vNext(w) - vDay(Date.now());
        right.appendChild(el("span", "voc-rel", rel <= 0 ? "النهاردة" : rel === 1 ? "بكرة" : "بعد " + rel + " يوم"));
        row.appendChild(right);
        var ok = el("button", "voc-open", "عارفها");
        ok.type = "button";
        ok.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var dd = vLoad();
          dd.words.forEach(function (z) { if (z.id === w.id) vStamp(z, true); });
          vSave(dd); vPaint();
        }, false);
        row.appendChild(ok);
        var no = el("button", "voc-open", "مش فاكرها");
        no.type = "button";
        no.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var dd = vLoad();
          dd.words.forEach(function (z) { if (z.id === w.id) vStamp(z, false); });
          vSave(dd); vPaint();
        }, false);
        row.appendChild(no);
        var del = el("button", "voc-del", "✕");
        del.type = "button";
        del.setAttribute("aria-label", "احذف الكلمة");
        del.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (!window.confirm("تحذف «" + w.en + "»؟ مش هينفع ترجعها.")) return;
          var dd = vLoad();
          dd.words = dd.words.filter(function (z) { return z.id !== w.id; });
          vSave(dd); vPaint();
        }, false);
        row.appendChild(del);
        list.appendChild(row);
      });
      if (!mine.length) list.appendChild(el("div", "voc-empty", "مفيش كلمات هنا لسه."));
      if (mine.length > lim) {
        var more = el("button", "voc-open", "عرض المزيد (" + (mine.length - lim) + " فاضل)");
        more.type = "button";
        more.style.width = "100%";
        more.addEventListener("click", function () { vocShown[g.id] = lim + 40; vPaint(); }, false);
        list.appendChild(more);
      }
      card.appendChild(list);
      body.appendChild(card);
    });

    if (!d.words.length) {
      var emp = el("div", "voc-empty-state");
      var eic = el("span", "voc-empty-ic");
      eic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10.5 5 8.6 4.3 6 4.3H3.5v13.4H6c2.6 0 4.5.7 6 2.2 1.5-1.5 3.4-2.2 6-2.2h2.5V4.3H18c-2.6 0-4.5.7-6 2.2z"/><path d="M12 6.5v13.4"/></svg>';
      emp.appendChild(eic);
      emp.appendChild(el("h3", "voc-empty-t", "لسه مفيش كلمات"));
      emp.appendChild(el("p", "voc-empty-p", "ضيف أول كلمة وهنبدأ نراجعها بعد يوم"));
      var first = el("button", "voc-empty-b", "+ إضافة أول كلمة");
      first.type = "button";
      first.addEventListener("click", function () { openEdit(null); }, false);
      emp.appendChild(first);
      body.appendChild(emp);
    }
  }

  /* ===== capture while reading: no form over the text, no network ===== */
  function vAddWord(word, ctx, page) {
    var d = vLoad();
    var g = subject || "drama";
    var exists = d.words.some(function (w) { return w.group === g && w.en.toLowerCase() === word.toLowerCase(); });
    if (exists) return "already";
    d.words.push({
      id: "w" + Date.now() + Math.floor(Math.random() * 1000),
      en: word, ar: "", ex: ctx || "", group: g, page: page || null,
      box: 1, correct: 0, wrong: 0, last: 0, next: 0
    });
    vSave(d);
    return "ok";
  }

  function vToast(msg) {
    var t = document.getElementById("saToast");
    if (!t) {
      t = el("div", "sa-toast");
      t.id = "saToast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove("on"); }, 1800);
  }

  function vSentence(node) {
    var host = node && node.parentElement;
    for (var i = 0; i < 4 && host && host.textContent.length < 12; i++) host = host.parentElement;
    var t = host ? (host.textContent || "").replace(/\s+/g, " ").trim() : "";
    if (!t) return "";
    var sel = String(window.getSelection ? window.getSelection().toString() : "");
    var at = sel ? t.indexOf(sel.replace(/\s+/g, " ").trim()) : -1;
    if (at < 0) return t.slice(0, 200);
    var start = Math.max(0, t.lastIndexOf(".", at) + 1);
    var end = t.indexOf(".", at + sel.length);
    if (end < 0) end = Math.min(t.length, at + 220);
    return t.slice(start, end + 1).trim().slice(0, 240);
  }

  function vCaptureSetup() {
    var chip = el("button", "sa-capture", "أضف للكلمات");
    chip.type = "button";
    chip.style.display = "none";
    document.body.appendChild(chip);
    var lastText = "";
    function hide() { chip.style.display = "none"; }
    document.addEventListener("selectionchange", function () {
      var sel = window.getSelection();
      var txt = sel ? String(sel).trim() : "";
      if (!txt || txt.length < 2 || txt.length > 80) { hide(); return; }
      var anchor = sel.anchorNode;
      if (!anchor || !anchor.parentElement) { hide(); return; }
      if (anchor.parentElement.closest(".sa-sheet,.voc,.sa-fab,#saToast")) { hide(); return; }
      var r = sel.getRangeAt(0).getBoundingClientRect();
      if (!r || (!r.width && !r.height)) { hide(); return; }
      lastText = txt;
      chip.style.display = "block";
      chip.style.top = Math.max(8, r.top - 44) + "px";
      chip.style.left = Math.min(window.innerWidth - 140, Math.max(8, r.left)) + "px";
    }, false);
    chip.addEventListener("click", function (e) {
      e.preventDefault();
      var sel = window.getSelection();
      var node = sel && sel.anchorNode;
      var ctx = node ? vSentence(node) : "";
      var res = vAddWord(lastText, ctx, (window.S && window.S.page != null) ? window.S.page + 1 : null);
      vToast(res === "ok" ? "اتضافت: " + lastText : "الكلمة دي موجودة عندك أصلاً");
      try { sel.removeAllRanges(); } catch (err) {}
      hide();
    }, false);
    /* image pages: a single capture row in the chrome, never over the page */
    var row = el("div", "sa-caprow");
    row.id = "saCapRow";
    var inp = el("input", "sa-capin");
    inp.type = "text";
    inp.placeholder = "اكتب الكلمة اللي وقفت عندها";
    var ok = el("button", "sa-capok", "أضف");
    ok.type = "button";
    row.appendChild(inp); row.appendChild(ok);
    document.body.appendChild(row);
    ok.addEventListener("click", function () {
      var w = inp.value.trim();
      if (!w) return;
      var res = vAddWord(w, "", (window.S && window.S.page != null) ? window.S.page + 1 : null);
      vToast(res === "ok" ? "اتضافت: " + w + " (من غير جملة، الصفحة صورة)" : "الكلمة دي موجودة عندك أصلاً");
      inp.value = "";
      row.classList.remove("on");
    }, false);
    window.saCapture = function () { row.classList.add("on"); inp.focus(); };
  }

  /* ===== swipe lock: stops the page turning by accident, keeps scrolling ===== */
  var LKEY = "salah-swipe-lock";
  function lockOn() { try { return localStorage.getItem(LKEY) === "1"; } catch (e) { return false; } }
  function lockPaint() {
    var f = document.querySelector(".ai-fab, .sa-fab");
    if (!f) return;
    var dot = f.querySelector(".sa-lockdot");
    if (lockOn()) {
      if (!dot) { dot = el("i", "sa-lockdot"); f.appendChild(dot); }
    } else if (dot) { dot.remove(); }
  }
  function lockSet(on) {
    try { localStorage.setItem(LKEY, on ? "1" : "0"); } catch (e) {}
    lockPaint();
  }
  var lockBound = false;
  function lockBind() {
    if (lockBound) return;
    lockBound = true;
    var host = document.getElementById("p-book") || document.body;
    var sx = 0, sy = 0, active = false;
    host.addEventListener("touchstart", function (e) {
      if (!lockOn() || !e.touches || e.touches.length !== 1) { active = false; return; }
      active = true;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, true);
    host.addEventListener("touchmove", function (e) {
      if (!active || !lockOn() || !e.touches || e.touches.length !== 1) return;
      var dx = Math.abs(e.touches[0].clientX - sx);
      var dy = Math.abs(e.touches[0].clientY - sy);
      /* a sideways swipe is what turns the page; a vertical one keeps scrolling */
      if (dx > 10 && dx > dy) { e.stopPropagation(); }
    }, true);
    host.addEventListener("touchend", function () { active = false; }, true);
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

  /* ===== the fixed button answers come from the page's own study.json: no network ===== */
  var STUDY = null, STUDY_P = null;
  function studyLoad() {
    if (STUDY) return Promise.resolve(STUDY);
    if (STUDY_P) return STUDY_P;
    if (!subject) return Promise.resolve(null);
    STUDY_P = fetch("../books/pages/" + subject + "/study.json", { cache: "force-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { STUDY = j; return j; })
      .catch(function () { STUDY_P = null; return null; });
    return STUDY_P;
  }
  function curPage() {
    try {
      if (typeof window.visiblePage === "function") return window.visiblePage();
      if (window.S && typeof window.S.page === "number") return window.S.page;
    } catch (e) {}
    return null;
  }
  function localAnswer(label, page) {
    if (!STUDY || page == null) return null;
    var rec = STUDY[String(page)];
    if (!rec) return null;
    var pod = rec.podcast || {}, qs = (rec.questions && rec.questions.questions) || [];
    var turns = pod.turns || [];
    function said(n) {
      return turns.slice(0, n).map(function (t) { return (t.s === "A" ? "• " : "؟ ") + t.t; }).join("\n");
    }
    function quiz(withAnswer) {
      if (!qs.length) return null;
      return qs.slice(0, 4).map(function (q, i) {
        var o = q.o || [];
        var a = (typeof q.c === "number" && o[q.c]) ? o[q.c] : ((typeof q.a === "number" && o[q.a]) ? o[q.a] : (q.answer || null));
        return (i + 1) + ") " + q.q + (withAnswer && a ? "\n   الإجابة: " + a + (q.why ? "\n   ليه: " + q.why : "") : "");
      }).join("\n");
    }
    if (/اشرح المقطع|ترجم بأسلوب أبسط/.test(label)) {
      if (!turns.length) return null;
      return (pod.title ? pod.title + "\n" : "") + said(10);
    }
    if (/اسألني عنه/.test(label)) return quiz(false);
    if (/المتوقع.*الامتحان/.test(label)) return quiz(true);
    if (/اديني مثال/.test(label)) {
      var hit = qs.filter(function (q) {
        return (q.o || []).some(function (x) { return /مثال|example|e\.g\./i.test(String(x)); });
      })[0];
      return hit ? "مثال من الكتاب:\n" + hit.q + "\n" + (hit.o || []).join("\n") : null;
    }
    if (/اربطه بما قبله/.test(label)) {
      var prev = STUDY[String(page - 1)];
      if (!prev || !prev.podcast || !(prev.podcast.turns || []).length) return null;
      var pt = prev.podcast;
      return "الصفحة اللي قبلها: " + (pt.title || "") + "\n" +
        (pt.turns || []).slice(0, 4).map(function (t) { return (t.s === "A" ? "• " : "؟ ") + t.t; }).join("\n");
    }
    return null;
  }
  var FIXED = /^(اشرح المقطع|ترجم بأسلوب أبسط|اديني مثالًا|اسألني عنه|اربطه بما قبله|إيه المتوقع ييجي منه في الامتحان\؟|ليه إجابتي غلط\؟|إيه الفكرة اللي أنا ملخبط فيها\؟|اعمل لي سؤالًا مشابهًا|رجعني للصفحة اللي فيها الإجابة|اشرح الفرق بين اختياري والإجابة الصحيحة)$/;

  function ask(q, out, input) {
    if (!q || q.length < 2) { say(out, "اختار سؤال من اللي فوق."); return; }
    var label = String(q).trim();
    if (FIXED.test(label)) {
      var page = curPage();
      say(out, "بجهّز الإجابة من صفحتك…");
      studyLoad().then(function () {
        var a = localAnswer(label, page);
        if (a) { say(out, a); return; }
        say(out, "الإجابة دي مش موجودة لصفحتك في الملف المحلي. جرّب سؤال تاني من اللي فوق.");
      });
      return;
    }
    if (!navigator.onLine) { say(out, "السؤال الحر محتاج نت. الأزرار فوق شغالة من غير نت."); return; }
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
    var main = document.querySelector("main");
    if (subject === "drama" || subject === "criticism") {
      ctxHost = document.getElementById("p-book") || document.getElementById("p-home") || main;
    } else {
      ctxHost = main;
    }
    build();
    if (subject) { vCaptureSetup(); lockBind(); lockPaint(); }
  }

  /* المكتبة تفضل شغالة حتى لما بنشيل أدوات المساعد من صفحة الكتاب،
     فدروج الحاجات بينده عليها من هنا */
  window.StudyAssistant = {
    vocab: openVocab,
    lock: function (on) { lockSet(!!on); lockPaint(); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
