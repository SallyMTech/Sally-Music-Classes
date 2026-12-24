// Sally Music Classes — harmony page: audible worked examples (Web Audio,
// synthesized tones only, after a user gesture) and explained practice.
// Explanations stay visible before practice and after answering.
import { HARMONY_LEVELS, emptyHarmonyProgress, applyHarmonyAnswer, nextHarmonyQuestion, explainHarmonyAnswer } from "./harmony-logic.mjs";
(function () {
  var ctx = null, master = null, active = [], playingBtn = null, playTimer = null, stepTimers = [];
  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // One gentle master chain: chords never stack into clipping, however
      // many notes sound together.
      master = ctx.createGain(); master.gain.value = 0.8;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 6;
      master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(midi, start, dur, level) {
    var ac = audio(), o = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle";
    o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(level, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(master);
    o.start(start); o.stop(start + dur + 0.05);
    active.push(o);
    o.onended = function () { active = active.filter(function (n) { return n !== o; }); };
  }
  function stopPlayback() {
    active.forEach(function (o) { try { o.stop(); } catch (e) {} });
    active = [];
    if (playTimer) { clearTimeout(playTimer); playTimer = null; }
    stepTimers.forEach(clearTimeout); stepTimers = [];
    document.querySelectorAll(".notation-column.is-current").forEach(function (n) { n.classList.remove("is-current"); });
    if (playingBtn) {
      playingBtn.classList.remove("is-playing");
      playingBtn.setAttribute("aria-pressed", "false");
      playingBtn = null;
    }
  }
  document.addEventListener("sally-audio-start", function (e) {
    if (e.detail !== "harmony" && playingBtn) { stopPlayback();
      if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony"); }
  });
  // Play chord groups; tapping the same button again stops, tapping another
  // example replaces it — examples never overlap or pile up.
  function playGroups(groups, btn, opts) {
    opts = opts || {};
    var stepMs = opts.stepMs || 950;
    var wasPlaying = playingBtn === btn;
    stopPlayback();
    if (wasPlaying) { if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony"); return; }
    document.dispatchEvent(new CustomEvent("sally-audio-start", { detail: "harmony" }));
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("harmony");
    var t = audio().currentTime + 0.05;
    groups.forEach(function (group, i) {
      var level = 0.16 / Math.sqrt(Math.max(1, group.length));
      group.forEach(function (n) { tone(n, t + i * stepMs / 1000, stepMs / 1000 * 0.94, level); });
      if (opts.onStep) stepTimers.push(setTimeout(function () { opts.onStep(i); }, 50 + i * stepMs));
    });
    playingBtn = btn;
    btn.classList.add("is-playing");
    btn.setAttribute("aria-pressed", "true");
    playTimer = setTimeout(function () { stopPlayback();
      if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony");
    }, groups.length * stepMs + 150);
  }
  function lang() {
    return ["en", "he"].includes(document.documentElement.lang)
      ? document.documentElement.lang : "ar";
  }
  // data-play="48,52,55;55,59,62" — chord groups separated by ";".
  // Delegated so playable examples also work inside the lesson modal clone.
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-play]");
    if (!btn) return;
    playGroups(btn.getAttribute("data-play").split(";").map(function (group) {
      return group.split(",").map(Number);
    }), btn);
  });
  // Real notation lab: highlight the exact staff column being heard and
  // explain that step in the current language.
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-notation-play]");
    if (!btn) return;
    var figure = btn.closest(".notation-figure");
    var groups = btn.getAttribute("data-notation-play").split(";").map(function (group) {
      return group.split(",").map(Number);
    });
    playGroups(groups, btn, {
      stepMs: btn.hasAttribute("data-notation-slow") ? 1700 : 1050,
      onStep: function (i) {
        if (!figure) return;
        figure.querySelectorAll(".notation-column").forEach(function (col) {
          col.classList.toggle("is-current", Number(col.getAttribute("data-step")) === i);
        });
        var step = figure.querySelectorAll("[data-notation-step]")[i];
        var status = figure.querySelector(".notation-status");
        if (step && status) status.textContent = step.getAttribute("data-" + lang()) || step.getAttribute("data-ar");
      }
    });
  });
  // Practice: each .harmony-q has choice buttons; feedback explains why in
  // the current language. A wrong answer is marked without revealing the
  // correct choice, and a retry button resets the question — no penalty.
  var RETRY = { ar: "حاولوا مجددًا", en: "Try again", he: "נסו שוב" };
  document.querySelectorAll(".harmony-q").forEach(function (q) {
    if (q.querySelector("[data-retry]")) return;
    var retry = document.createElement("button");
    retry.type = "button"; retry.className = "btn btn-ghost hidden";
    retry.setAttribute("data-retry", "");
    ["ar", "en", "he"].forEach(function (l) { retry.setAttribute("data-" + l, RETRY[l]); });
    retry.textContent = RETRY[lang()];
    q.append(retry);
  });
  document.addEventListener("click", function (e) {
    var retryBtn = e.target.closest("[data-retry]");
    if (retryBtn) {
      var rq = retryBtn.closest(".harmony-q");
      rq.querySelectorAll("[data-choice]").forEach(function (b) {
        b.classList.remove("choice-right", "choice-wrong");
        b.setAttribute("aria-pressed", "false");
      });
      var rfb = rq.querySelector(".harmony-feedback");
      rfb.textContent = ""; rfb.classList.add("hidden");
      retryBtn.classList.add("hidden");
      var first = rq.querySelector("[data-choice]");
      if (first) first.focus();
      return;
    }
    var btn = e.target.closest(".harmony-q [data-choice]");
    if (!btn) return;
    var q = btn.closest(".harmony-q");
    var answer = Number(q.getAttribute("data-answer"));
    var fb = q.querySelector(".harmony-feedback");
    var right = Number(btn.getAttribute("data-choice")) === answer;
    q.querySelectorAll("[data-choice]").forEach(function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      if (right) {
        b.classList.toggle("choice-right", Number(b.getAttribute("data-choice")) === answer);
        b.classList.remove("choice-wrong");
      } else if (b === btn) {
        b.classList.add("choice-wrong"); b.classList.remove("choice-right");
      }
    });
    fb.textContent = (right
      ? (lang() === "he" ? "נכון. " : lang() === "en" ? "Correct. " : "صحيح. ")
      : (lang() === "he" ? "לא בדיוק — הנה ההסבר, ואז נסו שוב. "
         : lang() === "en" ? "Not quite — here is why, then try again. "
         : "ليس تمامًا — إليكم السبب، ثم حاولوا مجددًا. "))
      + (fb.getAttribute("data-why-" + lang()) || fb.getAttribute("data-why-ar"));
    fb.classList.remove("hidden");
    var retry = q.querySelector("[data-retry]");
    if (retry) retry.classList.toggle("hidden", right);
  });

  // Click a lesson/game title: explanation opens immediately in a modal,
  // in place, with no page scrolling.
  var modalOpener = null;
  function openModal(source, opener) {
    closeModal();
    modalOpener = opener || document.activeElement;
    var lang = ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar";
    var wrap = document.createElement("div");
    wrap.className = "harmony-modal"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    var heading = source.querySelector("h3,h2");
    wrap.setAttribute("aria-label", heading ? heading.textContent.trim() : "Harmony");
    var card = document.createElement("div"); card.className = "harmony-modal-card";
    var close = document.createElement("button");
    close.type = "button"; close.className = "btn btn-ghost harmony-modal-close";
    close.textContent = lang === "he" ? "✕ סגירה" : lang === "en" ? "✕ Close" : "✕ إغلاق";
    close.addEventListener("click", closeModal);
    var body = source.cloneNode(true);
    body.removeAttribute("id");
    body.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
    body.querySelectorAll(".listen-bar").forEach(function (n) { n.remove(); });
    card.append(close, body); wrap.append(card);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeModal(); });
    wrap.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var focusable = Array.from(wrap.querySelectorAll("button,a[href],input,select,textarea,[tabindex]:not([tabindex='-1'])"))
        .filter(function (n) { return !n.disabled && n.offsetParent !== null; });
      if (!focusable.length) return;
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.body.append(wrap); close.focus();
  }
  function closeModal() { stopPlayback(); if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony"); document.querySelectorAll(".harmony-modal").forEach(function (n) { n.remove(); }); if (modalOpener && modalOpener.focus) modalOpener.focus(); modalOpener = null; }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  document.querySelectorAll(".lesson > h3, .harmony-game > h3, .lesson .lesson-meta").forEach(function (h) {
    h.setAttribute("tabindex", "0"); h.setAttribute("role", "button"); h.setAttribute("aria-haspopup", "dialog");
    h.addEventListener("click", function () { openModal(h.closest(".lesson, .harmony-game") || h.parentElement, h); });
    h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(h.closest(".lesson, .harmony-game") || h.parentElement, h); } });
  });

  // --- Harmony & Voice Leading progression path ---------------------------
  // Five gradually harder levels; difficulty adapts to answers (3 correct
  // in a row level up, 2 wrong step back for review) and every wrong answer
  // explains exactly what the mistake was. Guest progress in localStorage.
  var pathEl = document.getElementById("harmony-path-game");
  if (pathEl) {
    var KEY = "sally-harmony-progress";
    var progress;
    try { progress = Object.assign(emptyHarmonyProgress(), JSON.parse(localStorage.getItem(KEY) || "{}")); }
    catch (e) { progress = emptyHarmonyProgress(); }
    if (!Number.isFinite(progress.level) || progress.level < 1 || progress.level > HARMONY_LEVELS.length) progress.level = 1;
    if (!Number.isFinite(progress.unlocked) || progress.unlocked < progress.level || progress.unlocked > HARMONY_LEVELS.length) progress.unlocked = progress.level;
    if (!Number.isFinite(progress.xp) || progress.xp < 0) progress.xp = 0;
    if (!Array.isArray(progress.awarded)) progress.awarded = [];
    var current = null, answered = false;
    var L = function () { return ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
    var T = {
      level: { ar: "المستوى", en: "Level", he: "רמה" },
      hear: { ar: "اسمعوا", en: "Hear it", he: "האזינו" },
      next: { ar: "السؤال التالي ←", en: "Next question →", he: "השאלה הבאה ←" },
      correct: { ar: "صحيح! ", en: "Correct! ", he: "נכון! " },
      wrong: { ar: "ليس تمامًا — إليكم غلطكم بالضبط. ", en: "Not quite — here is exactly your mistake. ", he: "לא בדיוק — הנה הטעות המדויקת. " },
      up: { ar: "🎉 صعدتم مستوى! الصعوبة ترتفع بالتدريج.", en: "🎉 Level up! Difficulty rises gradually.", he: "🎉 עליתם רמה! הקושי עולה בהדרגה." },
      down: { ar: "نرجع مستوى للمراجعة بهدوء — الغلط يعلّم، لا يعاقب.", en: "Stepping back one level for gentle review — mistakes teach, never punish.", he: "חוזרים רמה אחת לחזרה רגועה — טעויות מלמדות, לא מענישות." },
      score: { ar: "نقاط", en: "XP", he: "נקודות" },
    };
    function save() { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) {} }
    function render() {
      var lang = L(), lvl = HARMONY_LEVELS[progress.level - 1];
      if (!current) { current = nextHarmonyQuestion(progress); answered = false; }
      var chips = HARMONY_LEVELS.map(function (l) {
        var state = l.level === progress.level ? " current" : l.level <= progress.unlocked ? " unlocked" : " locked";
        return '<button type="button" class="harmony-level-chip' + state + '" data-level="' + l.level + '"' +
          (l.level > progress.unlocked ? " disabled" : "") + '>' + (l.level > progress.unlocked ? "🔒 " : "") + l.level + "</button>";
      }).join("");
      pathEl.innerHTML =
        '<div class="harmony-level-chips" role="group" aria-label="' + T.level[lang] + '">' + chips + "</div>" +
        '<p class="lesson-meta">' + lvl.name[lang] + " · " + progress.xp + " " + T.score[lang] + "</p>" +
        "<p>" + lvl.focus[lang] + "</p>" +
        '<div class="harmony-q"><p>' + current.q[lang] + "</p>" +
        '<p><button type="button" class="btn btn-ghost" data-path-play>' + T.hear[lang] + "</button></p>" +
        '<div class="harmony-choices">' + current.choices.map(function (c, i) {
          return '<button type="button" data-path-choice="' + i + '">' + c[lang] + "</button>";
        }).join("") + "</div>" +
        '<p class="harmony-feedback hidden" aria-live="polite" data-why-ar=""></p>' +
        '<p><button type="button" class="btn btn-primary hidden" data-path-next>' + T.next[lang] + "</button></p></div>";
      pathEl.querySelectorAll("[data-level]").forEach(function (b) {
        b.addEventListener("click", function () {
          progress.level = Number(b.getAttribute("data-level")); current = null; save(); render();
        });
      });
      pathEl.querySelector("[data-path-play]").addEventListener("click", function (e) {
        playGroups(current.notes, e.currentTarget);
      });
      pathEl.querySelectorAll("[data-path-choice]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (answered) return; answered = true;
          var choice = Number(btn.getAttribute("data-path-choice"));
          var result = explainHarmonyAnswer(current, choice, lang);
          var applied = applyHarmonyAnswer(progress, current, result.correct);
          progress = applied.progress; save();
          pathEl.querySelectorAll("[data-path-choice]").forEach(function (b) {
            var i = Number(b.getAttribute("data-path-choice"));
            b.classList.toggle("choice-right", i === current.answer);
            b.classList.toggle("choice-wrong", i === choice && !result.correct);
          });
          var fb = pathEl.querySelector(".harmony-feedback");
          fb.textContent = (result.correct ? T.correct[lang] : T.wrong[lang]) + result.text +
            (applied.moved === "up" ? " " + T.up[lang] : applied.moved === "down" ? " " + T.down[lang] : "");
          fb.classList.remove("hidden");
          pathEl.querySelector("[data-path-next]").classList.remove("hidden");
        });
      });
      pathEl.querySelector("[data-path-next]").addEventListener("click", function () {
        current = null; render();
      });
    }
    render();
    new MutationObserver(function () { current = null; answered = false; render(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
})();
