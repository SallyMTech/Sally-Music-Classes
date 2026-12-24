// Student practice tools: metronome + practice timer (guest, on-device only).
(function () {
  var root = document.getElementById("practiceTools");
  if (!root) return;
  var lang = function () { return ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
  root.innerHTML =
    '<div class="practice-grid">' +
    '<div class="knowledge-card"><h3 data-pt="metroTitle"></h3>' +
    '<p class="practice-bpm"><output id="ptBpmOut">72</output> BPM</p>' +
    '<input id="ptBpm" type="range" min="40" max="160" value="72" aria-label="BPM">' +
    '<div class="row"><button type="button" class="btn btn-primary" id="ptMetroBtn"></button>' +
    '<span class="pt-beat" id="ptBeat" aria-hidden="true">●</span></div>' +
    '<p class="small" data-pt="metroHint"></p></div>' +
    '<div class="knowledge-card"><h3 data-pt="timerTitle"></h3>' +
    '<p class="practice-clock" id="ptClock" role="timer">00:00</p>' +
    '<div class="row"><button type="button" class="btn btn-primary" id="ptTimerBtn"></button>' +
    '<button type="button" class="btn btn-ghost" id="ptTimerReset"></button></div>' +
    '<p class="small" data-pt="timerHint"></p></div></div>';
  var T = {
    ar: { metroTitle: "المترونوم (Metronome)", metroHint: "ابدأوا ببطء، وزيدوا السرعة (Tempo) فقط عندما يصبح العزف نظيفًا.",
      timerTitle: "مؤقّت التمرين", timerHint: "تمرين قصير مركّز كل يوم أفضل من تمرين طويل متقطّع.",
      start: "ابدأ", stop: "أوقف", reset: "تصفير" },
    en: { metroTitle: "Metronome", metroHint: "Start slowly; raise the tempo only when playing is clean.",
      timerTitle: "Practice timer", timerHint: "Short focused practice daily beats long irregular sessions.",
      start: "Start", stop: "Stop", reset: "Reset" },
    he: { metroTitle: "מטרונום (Metronome)", metroHint: "התחילו לאט; הגבירו את הקצב (Tempo) רק כשהנגינה נקייה.",
      timerTitle: "טיימר אימון", timerHint: "אימון קצר וממוקד בכל יום עדיף מאימון ארוך ולא סדיר.",
      start: "התחלה", stop: "עצירה", reset: "איפוס" }
  };
  var metroOn = false, metroTimer = null, ctx = null;
  var timerOn = false, seconds = 0, timerInt = null;
  var bpm = root.querySelector("#ptBpm"), bpmOut = root.querySelector("#ptBpmOut");
  var metroBtn = root.querySelector("#ptMetroBtn"), beat = root.querySelector("#ptBeat");
  var clock = root.querySelector("#ptClock");
  var timerBtn = root.querySelector("#ptTimerBtn"), resetBtn = root.querySelector("#ptTimerReset");
  function render() {
    var t = T[lang()];
    root.querySelectorAll("[data-pt]").forEach(function (el) {
      el.textContent = t[el.getAttribute("data-pt")];
    });
    metroBtn.textContent = metroOn ? t.stop : t.start;
    timerBtn.textContent = timerOn ? t.stop : t.start;
    resetBtn.textContent = t.reset;
    bpmOut.textContent = bpm.value;
    var m = String(Math.floor(seconds / 60)).padStart(2, "0");
    var s = String(seconds % 60).padStart(2, "0");
    clock.textContent = m + ":" + s;
  }
  function click() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.value = 1568; g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.09);
    beat.classList.toggle("on");
  }
  function metroLoop() {
    if (!metroOn) return;
    click();
    metroTimer = setTimeout(metroLoop, 60000 / Number(bpm.value));
  }
  metroBtn.addEventListener("click", function () {
    metroOn = !metroOn;
    if (window.SallyBackgroundMusic) {
      if (metroOn) window.SallyBackgroundMusic.hold("metronome");
      else window.SallyBackgroundMusic.release("metronome");
    }
    if (metroOn) { document.dispatchEvent(new CustomEvent("sally-audio-start", { detail: "metronome" })); metroLoop(); } else clearTimeout(metroTimer);
    render();
  });
  bpm.addEventListener("input", render);
  timerBtn.addEventListener("click", function () {
    timerOn = !timerOn;
    if (timerOn) timerInt = setInterval(function () { seconds++; render(); }, 1000);
    else clearInterval(timerInt);
    render();
  });
  resetBtn.addEventListener("click", function () { seconds = 0; timerOn = false; clearInterval(timerInt); render(); });
  document.addEventListener("sally-audio-start", function (e) {
    if (e.detail !== "metronome" && metroOn) { metroOn = false; clearTimeout(metroTimer);
      if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("metronome"); render(); }
  });
  document.addEventListener("sally-lang", render);
  render();
})();
