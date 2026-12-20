// Sally Music Classes — harmony page: audible worked examples (Web Audio,
// synthesized tones only, after a user gesture) and explained practice.
// Explanations stay visible before practice and after answering.
(function () {
  var ctx = null;
  function audio() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(midi, start, dur) {
    var ac = audio(), o = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle";
    o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.16, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(ac.destination);
    o.start(start); o.stop(start + dur + 0.05);
  }
  // data-play="48,52,55;55,59,62" — chord groups separated by ";"
  document.querySelectorAll("[data-play]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var t = audio().currentTime + 0.05;
      btn.getAttribute("data-play").split(";").forEach(function (group, i) {
        group.split(",").forEach(function (n) { tone(Number(n), t + i * 0.95, 0.9); });
      });
    });
  });
  // Practice: each .harmony-q has choice buttons; feedback explains why,
  // right or wrong, in the current language. No score penalty, retry free.
  document.querySelectorAll(".harmony-q").forEach(function (q) {
    var answer = Number(q.getAttribute("data-answer"));
    var fb = q.querySelector(".harmony-feedback");
    q.querySelectorAll("[data-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var lang = ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar";
        var right = Number(btn.getAttribute("data-choice")) === answer;
        q.querySelectorAll("[data-choice]").forEach(function (b) {
          b.classList.toggle("choice-right", Number(b.getAttribute("data-choice")) === answer);
        });
        fb.textContent = (right
          ? (lang === "he" ? "נכון. " : lang === "en" ? "Correct. " : "صحيح. ")
          : (lang === "he" ? "לא בדיוק — הנה ההסבר. " : lang === "en" ? "Not quite — here is why. " : "ليس تمامًا — إليكم السبب. "))
          + (fb.getAttribute("data-why-" + lang) || fb.getAttribute("data-why-ar"));
        fb.classList.remove("hidden");
      });
    });
  });
})();
