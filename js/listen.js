// Sally Music Classes — listen (TTS) under each written section/lesson.
// Uses the device's built-in speech synthesis (no recordings, no uploads):
// Arabic / English / Hebrew follow the site language. Play / pause / stop.
(function () {
  if (!("speechSynthesis" in window)) return;
  var LABELS = {
    ar: { listen: "استمع", pause: "إيقاف مؤقت", resume: "متابعة", stop: "إيقاف", speed: "السرعة" },
    en: { listen: "Listen", pause: "Pause", resume: "Resume", stop: "Stop", speed: "Speed" },
    he: { listen: "האזנה", pause: "השהיה", resume: "המשך", stop: "עצירה", speed: "מהירות" }
  };
  var LANGS = { ar: "ar-SA", en: "en-US", he: "he-IL" };
  function lang() {
    return ["en", "he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar";
  }
  function cleanText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll(".listen-bar,script,style,button,input,select,textarea,.harmony-choices").forEach(function (n) { n.remove(); });
    return (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim().slice(0, 6000);
  }
  var current = null;
  var rate = 1.2; // Sally: default a little faster, user can change it
  function stopAll() { speechSynthesis.cancel(); current = null; refresh(); }
  function refresh() {
    document.querySelectorAll(".listen-bar").forEach(function (bar) {
      var active = current && current.bar === bar;
      bar.querySelector("[data-listen-play]").textContent = "🔊 " + LABELS[lang()].listen;
      var p = bar.querySelector("[data-listen-pause]");
      p.textContent = (active && speechSynthesis.paused ? "▶ " + LABELS[lang()].resume : "⏸ " + LABELS[lang()].pause);
      p.disabled = !active;
      bar.querySelector("[data-listen-stop]").disabled = !active;
      bar.querySelector("[data-listen-stop]").textContent = "⏹ " + LABELS[lang()].stop;
      var sel = bar.querySelector("[data-listen-speed]");
      if (sel) { sel.value = String(rate); sel.setAttribute("aria-label", LABELS[lang()].speed); }
      var lab = bar.querySelector("[data-listen-speed-label]");
      if (lab) lab.textContent = LABELS[lang()].speed;
    });
  }
  function speak(bar, text) {
    stopAll();
    if (!text) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = LANGS[lang()]; u.rate = rate;
    var voice = speechSynthesis.getVoices().find(function (v) { return v.lang && v.lang.toLowerCase().startsWith(lang()); });
    if (voice) u.voice = voice;
    u.onend = u.onerror = function () { if (current && current.bar === bar) { current = null; refresh(); } };
    current = { bar: bar, utterance: u };
    speechSynthesis.speak(u); refresh();
  }
  var targets = document.querySelectorAll("main section, main article.lesson, main .knowledge-card");
  var seen = new Set();
  targets.forEach(function (el) {
    if (seen.has(el) || el.querySelector(":scope > .listen-bar")) return;
    // skip tiny/empty blocks and nested duplicates handled by closest check
    if (cleanText(el).length < 80) return;
    seen.add(el);
    var bar = document.createElement("div");
    bar.className = "listen-bar";
    bar.innerHTML = '<button type="button" class="btn btn-ghost listen-btn" data-listen-play></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-pause disabled></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-stop disabled></button>' +
      '<label class="listen-speed"><span data-listen-speed-label></span> ' +
      '<select data-listen-speed><option value="0.75">0.75×</option><option value="1">1×</option>' +
      '<option value="1.2" selected>1.2×</option><option value="1.5">1.5×</option></select></label>';
    var head = el.querySelector(":scope > .section-head, :scope > h2, :scope > h3");
    if (head && head.parentNode === el) head.after(bar); else el.prepend(bar);
    bar.querySelector("[data-listen-play]").addEventListener("click", function () { speak(bar, cleanText(el)); });
    bar.querySelector("[data-listen-pause]").addEventListener("click", function () {
      if (speechSynthesis.paused) speechSynthesis.resume(); else speechSynthesis.pause(); refresh();
    });
    bar.querySelector("[data-listen-stop]").addEventListener("click", stopAll);
    bar.querySelector("[data-listen-speed]").addEventListener("change", function (e) {
      rate = parseFloat(e.target.value) || 1.2; refresh();
      if (current && current.bar === bar) speak(bar, cleanText(el));
    });
  });
  new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  refresh();
})();
