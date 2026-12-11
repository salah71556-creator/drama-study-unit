/* study-assistant.js
   Shared contextual study assistant for the study site.
   Uses the existing study worker and its existing assistant API contract.
*/
(function () {
  "use strict";

  if (window.__studyAssistantLoaded) return;
  window.__studyAssistantLoaded = true;

  var WORKER = "https://study-ai.salah-study.workers.dev";
  var SUBJECTS = ["drama", "criticism", "phonetics"];

  var subject = (function () {
    var match = location.pathname.match(/\/(drama|criticism|phonetics)\//);
    return match ? match[1] : null;
  })();

  if (subject && SUBJECTS.indexOf(subject) === -1) subject = null;

  var mode = "maqrar";
  var panel = null;
  var input = null;
  var output = null;
  var chips = null;
  var lastQuestion = "";
  var lastContext = "";
  var lastWrongContext = "";
  var pageTexts = null;
  var pageTextsPromise = null;
  var busy = false;

  var LABELS = {
    book: [
      "اشرح المقطع",
      "ترجم بأسلوب أبسط",
      "اديني مثالًا",
      "اسألني عنه",
      "اربطه بما قبله",
      "إيه المتوقع ييجي منه في الامتحان؟"
    ],
    wrong: [
      "ليه إجابتي غلط؟",
      "إيه الفكرة اللي أنا ملخبط فيها؟",
      "اعمل لي سؤالًا مشابهًا",
      "رجعني للصفحة اللي فيها الإجابة",
      "اشرح الفرق بين اختياري والإجابة الصحيحة."
    ],
    summary: [
      "اشرح النقاط دي ببساطة",
      "وضّح المصطلحات المهمة",
      "اديني مثالًا على الفكرة",
      "اربط النقاط ببعض"
    ],
    definitions: [
      "اشرح التعريف ده ببساطة",
      "إيه الفرق بين المصطلحات؟",
      "اديني مثالًا يوضح المعنى"
    ],
    review: [
      "ساعدني أفتكر البطاقة دي",
      "وضّح لي الإجابة",
      "اربط المعلومة بمعلومة أعرفها"
    ],
    general: [
      "ساعدني أفهم المادة",
      "إيه أهم النقاط الظاهرة هنا؟",
      "اشرح لي الجزء اللي قدامي"
    ]
  };

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  function cleanText(value) {
    return String(value || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function visible(element) {
    if (!element) return false;
    var style = window.getComputedStyle(element);
    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      element.getClientRects().length > 0;
  }

  function activePanel() {
    var panels = document.querySelectorAll(".panel.on");
    for (var i = 0; i < panels.length; i++) {
      if (visible(panels[i])) return panels[i];
    }
    return null;
  }

  function activeSectionName() {
    var current = activePanel();
    if (current && current.id) return current.id.replace(/^p-/, "");

    if (subject === "phonetics") {
      var activeItem = document.querySelector(
        ".menu-item.active[data-sec], [data-sec].active"
      );
      if (activeItem) return activeItem.getAttribute("data-sec") || "phonetics";

      var bookOverlay = document.getElementById("pbkOv");
      if (bookOverlay && bookOverlay.classList.contains("on")) return "book";
    }

    return "home";
  }

  function currentPageIndex() {
    if (subject === "phonetics") {
      var scroll = document.getElementById("pbkScroll");
      if (scroll && scroll.children.length) {
        var top = scroll.scrollTop + 8;
        var best = 0;
        var distance = Infinity;

        for (var i = 0; i < scroll.children.length; i++) {
          var child = scroll.children[i];
          var nextDistance = Math.abs(child.offsetTop - top);
          if (nextDistance < distance) {
            distance = nextDistance;
            best = i;
          }
        }
        return best;
      }
    }

    try {
      if (typeof S !== "undefined" && S && typeof S.page === "number") {
        return Math.max(0, S.page);
      }
    } catch (error) {
      /* The subject page may keep its reader state private. */
    }

    return 0;
  }

  function loadPageTexts() {
    if (!subject) return Promise.resolve(null);
    if (pageTexts) return Promise.resolve(pageTexts);
    if (pageTextsPromise) return pageTextsPromise;

    pageTextsPromise = fetch("../books/pages/" + subject + "/text.json", {
      cache: "force-cache"
    }).then(function (response) {
      if (!response.ok) throw new Error("Unable to load page text");
      return response.json();
    }).then(function (data) {
      pageTexts = data;
      return data;
    }).catch(function (error) {
      pageTextsPromise = null;
      throw error;
    });

    return pageTextsPromise;
  }

  function visibleContentText() {
    var current = activePanel();
    var source = current || document.body;
    var text = cleanText(source.innerText || source.textContent || "");

    if (subject === "phonetics") {
      var scroll = document.getElementById("pbkScroll");
      if (scroll && scroll.classList.contains("on")) {
        text = cleanText(scroll.innerText || scroll.textContent || "") || text;
      }
    }

    return text;
  }

  function selectedText() {
    try {
      var selection = window.getSelection();
      if (selection && !selection.isCollapsed) {
        return cleanText(selection.toString());
      }
    } catch (error) {
      /* Selection is optional context. */
    }
    return "";
  }

  function findWrongAnswerContext() {
    var selectors = [
      ".wrong-pick",
      ".opt-wrong",
      ".wrong",
      ".incorrect",
      "[aria-invalid='true']"
    ];

    var wrong = document.querySelectorAll(selectors.join(","));
    for (var i = wrong.length - 1; i >= 0; i--) {
      var item = wrong[i];
      if (!visible(item)) continue;

      var card = item.closest(
        ".question-card, .q-card, .exam-question, .quiz-question, " +
        ".rule-item, .lab-card, .question, .q-item, .c"
      );

      if (!card) card = item.parentElement;
      if (!card) continue;

      var text = cleanText(card.innerText || card.textContent || "");
      if (text.length > 10) return text.slice(0, 5000);
    }

    return "";
  }

  function buildContext() {
    var section = activeSectionName();
    var selected = selectedText();
    var wrong = lastWrongContext || findWrongAnswerContext();

    if (wrong) {
      return "المادة: " + (subject || "مساعد المنصة") +
        "\nالقسم الحالي: " + section +
        "\nالسياق: إجابة خاطئة اختارها الطالب." +
        "\nمحتوى السؤال والاختيارات الظاهر:\n" + wrong +
        (selected ? "\nالنص المحدد:\n" + selected : "");
    }

    if (section === "book" && subject) {
      return loadPageTexts().then(function (pages) {
        var pageText = "";
        if (pages && typeof pages[currentPageIndex()] !== "undefined") {
          pageText = cleanText(pages[currentPageIndex()]);
        }

        if (pageText.length > 12000) pageText = pageText.slice(0, 12000);

        return "المادة: " + subject +
          "\nالقسم الحالي: الكتاب" +
          "\nرقم الصفحة: " + (currentPageIndex() + 1) +
          "\nنص الصفحة الحالية:\n" + pageText +
          (selected ? "\nالنص الذي حدده الطالب:\n" + selected : "");
      }).catch(function () {
        return "المادة: " + subject +
          "\nالقسم الحالي: الكتاب" +
          "\nالمحتوى الظاهر:\n" + visibleContentText() +
          (selected ? "\nالنص الذي حدده الطالب:\n" + selected : "");
      });
    }

    var content = visibleContentText();
    if (content.length > 10000) content = content.slice(0, 10000);

    return Promise.resolve(
      "المادة: " + (subject || "مساعد المنصة") +
      "\nالقسم الحالي: " + section +
      "\nالمحتوى الظاهر:\n" + content +
      (selected ? "\nالنص الذي حدده الطالب:\n" + selected : "")
    );
  }

  function promptCategory() {
    if (lastWrongContext || findWrongAnswerContext()) return "wrong";

    var section = activeSectionName();
    if (section === "book") return "book";
    if (section === "review") return "review";

    if (section === "summary") {
      var definitions = document.getElementById("sp-def");
      if (definitions && visible(definitions)) return "definitions";
      return "summary";
    }

    if (section === "questions") return "wrong";
    return "general";
  }

  function setOutput(message, isError) {
    if (!output) return;
    output.className = "study-ai-output" + (isError ? " is-error" : "");
    output.textContent = message;
    output.hidden = false;
  }

  function renderChips() {
    if (!chips) return;

    var category = promptCategory();
    var prompts = LABELS[category] || LABELS.general;
    var html = "";

    if (selectedText()) {
      html += '<button type="button" class="study-ai-chip" data-prompt="اشرح الجزء المحدد">اشرح الجزء المحدد</button>';
    }

    prompts.forEach(function (prompt) {
      html += '<button type="button" class="study-ai-chip" data-prompt="' +
        escapeHTML(prompt) + '">' + escapeHTML(prompt) + "</button>";
    });

    chips.innerHTML = html;
  }

  function createInterface() {
    if (panel) return;

    var style = document.createElement("style");
    style.id = "study-ai-style";
    style.textContent =
      "#studyAiLauncher{position:fixed;right:12px;bottom:78px;z-index:950;" +
      "min-height:44px;padding:0 15px;border:1px solid rgba(223,184,76,.55);" +
      "border-radius:999px;background:#1e3557;color:#dfb84c;" +
      "font:800 13px system-ui,-apple-system,'Segoe UI',sans-serif;" +
      "box-shadow:0 3px 12px rgba(19,34,56,.25);cursor:pointer}" +
      "#studyAiPanel{position:fixed;right:12px;bottom:132px;z-index:5000;" +
      "width:calc(100vw - 24px);max-width:520px;max-height:68vh;" +
      "display:none;flex-direction:column;overflow:hidden;border-radius:16px;" +
      "border:1px solid #d8cdb8;background:#fffdf9;color:#1c2430;" +
      "box-shadow:0 8px 28px rgba(0,0,0,.25);direction:rtl;" +
      "font-family:system-ui,-apple-system,'Segoe UI',sans-serif}" +
      "#studyAiPanel.is-open{display:flex}" +
      ".study-ai-head{display:flex;align-items:center;gap:10px;padding:11px 13px;" +
      "background:#132238;color:#dfb84c;font-size:14px;font-weight:800}" +
      ".study-ai-head strong{flex:1}" +
      ".study-ai-close{width:34px;height:32px;border:1px solid #60718a;" +
      "border-radius:9px;background:#1e3557;color:#fff;font-size:17px}" +
      ".study-ai-modes{display:flex;gap:6px;flex-wrap:wrap;padding:9px 10px 2px}" +
      ".study-ai-mode{border:1px solid #c9c1b2;border-radius:999px;" +
      "padding:6px 10px;background:#fff;color:#1e3557;font-size:11px;font-weight:800}" +
      ".study-ai-mode.is-active{background:#1e3557;color:#dfb84c;border-color:#1e3557}" +
      ".study-ai-chips{display:flex;gap:6px;flex-wrap:wrap;padding:7px 10px;" +
      "max-height:116px;overflow:auto}" +
      ".study-ai-chip{border:1px solid #ded5c5;border-radius:999px;padding:6px 9px;" +
      "background:#f7f3ea;color:#26364d;font-size:11px;font-weight:700}" +
      ".study-ai-form{display:flex;gap:7px;padding:8px 10px 10px}" +
      ".study-ai-input{flex:1;min-width:0;min-height:42px;padding:9px 11px;" +
      "border:1px solid #d8cdb8;border-radius:11px;background:#fff;color:#1c2430;" +
      "font:14px system-ui,sans-serif;direction:rtl}" +
      ".study-ai-send{min-width:62px;border:0;border-radius:11px;padding:0 12px;" +
      "background:#1e3557;color:#dfb84c;font-weight:800}" +
      ".study-ai-output{display:none;overflow:auto;white-space:pre-wrap;" +
      "max-height:30vh;margin:0 10px 10px;padding:11px 12px;" +
      "border:1px solid #e6ddcb;border-radius:11px;background:#fff;" +
      "color:#1c2430;font-size:13px;line-height:1.85}" +
      ".study-ai-output:not([hidden]){display:block}" +
      ".study-ai-output.is-error{color:#8c332b;background:#fff8f6}" +
      "@media(max-width:380px){#studyAiLauncher{right:9px;bottom:74px}" +
      "#studyAiPanel{right:8px;bottom:126px;width:calc(100vw - 16px)}}" +
      "body.dk #studyAiPanel{background:#151f2e;color:#eae4d7;border-color:#34445a}" +
      "body.dk .study-ai-input,body.dk .study-ai-output{background:#0f1622;" +
      "color:#eae4d7;border-color:#34445a}" +
      "body.dark-mode #studyAiPanel{background:#152030;color:#ebe5d8;border-color:#34445a}" +
      "body.dark-mode .study-ai-input,body.dark-mode .study-ai-output{" +
      "background:#101824;color:#ebe5d8;border-color:#34445a}";

    document.head.appendChild(style);

    var launcher = document.createElement("button");
    launcher.type = "button";
    launcher.id = "studyAiLauncher";
    launcher.textContent = "مساعد المذاكرة";
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "studyAiPanel");

    panel = document.createElement("section");
    panel.id = "studyAiPanel";
    panel.setAttribute("aria-label", "مساعد المذاكرة");
    panel.innerHTML =
      '<div class="study-ai-head">' +
        '<strong>مساعد المذاكرة</strong>' +
        '<button type="button" class="study-ai-close" aria-label="إغلاق">×</button>' +
      "</div>" +
      '<div class="study-ai-modes" role="group" aria-label="نوع المساعدة">' +
        '<button type="button" class="study-ai-mode is-active" data-mode="maqrar">من المقرر</button>' +
        '<button type="button" class="study-ai-mode" data-mode="teacher">مدرّس عام</button>' +
        '<button type="button" class="study-ai-mode" data-mode="platform">مساعد المنصة</button>' +
      "</div>" +
      '<div class="study-ai-chips"></div>' +
      '<form class="study-ai-form">' +
        '<input class="study-ai-input" type="text" maxlength="500" ' +
          'placeholder="اكتب سؤالك هنا…" autocomplete="off">' +
        '<button class="study-ai-send" type="submit">اسأل</button>' +
      "</form>" +
      '<div class="study-ai-output" hidden aria-live="polite"></div>';

    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    input = panel.querySelector(".study-ai-input");
    output = panel.querySelector(".study-ai-output");
    chips = panel.querySelector(".study-ai-chips");

    launcher.addEventListener("click", function () {
      var opening = !panel.classList.contains("is-open");
      panel.classList.toggle("is-open", opening);
      launcher.setAttribute("aria-expanded", opening ? "true" : "false");
      if (opening) {
        renderChips();
        input.focus();
      }
    });

    panel.querySelector(".study-ai-close").addEventListener("click", closePanel);

    panel.querySelectorAll(".study-ai-mode").forEach(function (button) {
      button.addEventListener("click", function () {
        mode = button.getAttribute("data-mode") || "maqrar";
        panel.querySelectorAll(".study-ai-mode").forEach(function (item) {
          item.classList.toggle("is-active", item === button);
        });
      });
    });

    chips.addEventListener("click", function (event) {
      var button = event.target.closest("[data-prompt]");
      if (!button) return;
      input.value = button.getAttribute("data-prompt") || "";
      input.focus();
    });

    panel.querySelector(".study-ai-form").addEventListener("submit", function (event) {
      event.preventDefault();
      ask();
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        ask();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && panel.classList.contains("is-open")) {
        closePanel();
      }
    });
  }

  function closePanel() {
    if (!panel) return;
    panel.classList.remove("is-open");
    var launcher = document.getElementById("studyAiLauncher");
    if (launcher) launcher.setAttribute("aria-expanded", "false");
  }

  function ask() {
    if (busy || !input || !output) return;

    var question = cleanText(input.value);
    if (question.length < 2) {
      setOutput("اكتب سؤالك الأول.", true);
      return;
    }

    if (!navigator.onLine) {
      setOutput("المساعد محتاج اتصال بالإنترنت. تقدر تكمّل القراءة والمذاكرة عادي.", true);
      return;
    }

    busy = true;
    lastQuestion = question;
    output.hidden = false;
    output.className = "study-ai-output";
    output.textContent = "بجهّز سياق الصفحة وبفكر…";

    buildContext().then(function (context) {
      lastContext = cleanText(context).slice(0, 12000);

      return fetch(WORKER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          mode: "assistant",
          m: mode,
          q: question,
          ctx: lastContext
        })
      });
    }).then(function (response) {
      return response.json().then(function (json) {
        return {
          status: response.status,
          json: json || {}
        };
      }).catch(function () {
        return {
          status: response.status,
          json: {}
        };
      });
    }).then(function (result) {
      var data = result.json || {};

      if (result.status === 200 && data.text) {
        setOutput(data.text, false);
        return;
      }

      var error = data.error;
      var message = "حصلت مشكلة، جرّب تاني.";

      if (
        error === "limit_hour" ||
        error === "limit_day" ||
        error === "limit_global" ||
        error === "gemini_quota"
      ) {
        message = "وصلنا للحد المسموح دلوقتي. جرّب بعد شوية.";
      } else if (error === "busy") {
        message = "المساعد مشغول دلوقتي، جرّب بعد دقيقة.";
      } else if (error === "too_short") {
        message = "اكتب سؤال أوضح شوية.";
      } else if (error === "origin") {
        message = "الخاصية دي شغالة من خلال موقع المذاكرة.";
      }

      setOutput(message, true);
    }).catch(function () {
      setOutput("مش قادر أوصل للمساعد دلوقتي. اتأكد من الاتصال وجرب تاني.", true);
    }).then(function () {
      busy = false;
    });
  }

  function refreshContextualPrompts() {
    if (panel && panel.classList.contains("is-open")) renderChips();
  }

  function watchWrongAnswers() {
    var observer = new MutationObserver(function () {
      var found = findWrongAnswerContext();
      if (found) lastWrongContext = found;
      refreshContextualPrompts();
    });

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "aria-invalid"]
    });

    document.addEventListener("click", function () {
      window.setTimeout(function () {
        var found = findWrongAnswerContext();
        if (found) lastWrongContext = found;
        refreshContextualPrompts();
      }, 80);
    }, true);
  }

  function watchNavigation() {
    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      if (
        target.closest("[data-tab]") ||
        target.closest("[data-sec]") ||
        target.closest("[data-sub]") ||
        target.closest(".menu-item")
      ) {
        lastWrongContext = "";
        window.setTimeout(refreshContextualPrompts, 120);
      }
    }, true);

    document.addEventListener("selectionchange", function () {
      refreshContextualPrompts();
    });
  }

  function start() {
    createInterface();
    watchWrongAnswers();
    watchNavigation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
