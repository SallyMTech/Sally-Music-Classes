// Student practice tools: metronome + practice timer (guest, on-device only).
(function () {
  var root = document.getElementById("practiceTools");
  if (!root) return;
  var lang = function () { return ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
  // Tap-tempo + meter/accent controls are JS-injected inside a
  // .continue-hub container: listen.js skips that class, so these
  // dynamic controls never become part of a section's written text
  // and the exact-text Arabic narration is unchanged.
  root.innerHTML =
    '<div class="practice-grid">' +
    '<div class="knowledge-card"><h3 data-pt="metroTitle"></h3>' +
    '<p class="practice-bpm"><output id="ptBpmOut">72</output> BPM</p>' +
    '<input id="ptBpm" type="range" min="40" max="160" value="72" aria-label="BPM">' +
    '<div class="row"><button type="button" class="btn btn-primary" id="ptMetroBtn"></button>' +
    '<span class="pt-beat" id="ptBeat" aria-hidden="true">●</span></div>' +
    '<div class="continue-hub" style="margin:.6rem 0 0;text-align:start">' +
    '<div class="row" style="flex-wrap:wrap;align-items:center">' +
    '<button type="button" class="btn btn-ghost" id="ptTapBtn" style="min-height:44px"></button>' +
    '<span class="small" id="ptTapStatus" aria-live="polite"></span></div>' +
    '<div class="row" style="flex-wrap:wrap;align-items:center;margin-top:.5rem">' +
    '<label for="ptMeter"><span data-pt="meterLabel"></span> ' +
    '<select id="ptMeter" style="min-height:44px">' +
    '<option value="0" selected></option><option value="2">2/4</option>' +
    '<option value="3">3/4</option><option value="4">4/4</option>' +
    '<option value="6">6/8</option></select></label>' +
    '<span class="small" id="ptBeatCount" aria-hidden="true" dir="ltr"></span></div>' +
    '</div>' +
    '<p class="small" data-pt="metroHint"></p></div>' +
    '<div class="knowledge-card"><h3 data-pt="timerTitle"></h3>' +
    '<p class="practice-clock" id="ptClock" role="timer">00:00</p>' +
    '<div class="row"><button type="button" class="btn btn-primary" id="ptTimerBtn"></button>' +
    '<button type="button" class="btn btn-ghost" id="ptTimerReset"></button></div>' +
    '<p class="small" data-pt="timerHint"></p></div></div>';
  var T = {
    ar: { metroTitle: "المترونوم (Metronome)", metroHint: "ابدأوا ببطء، وزيدوا السرعة (Tempo) فقط عندما يصبح العزف نظيفًا.",
      timerTitle: "مؤقّت التمرين", timerHint: "تمرين قصير مركّز كل يوم أفضل من تمرين طويل متقطّع.",
      start: "ابدأ", stop: "أوقف", reset: "تصفير",
      tap: "انقروا مع النبضة (Tap Tempo)", tapAgain: "انقروا مرة أخرى مع النبضة (Beat)…",
      tapSet: "السرعة (Tempo) الآن", bpmLabel: "السرعة (Tempo) — نبضة (Beat) في الدقيقة BPM",
      meterLabel: "الوحدة الزمنية (Time Signature)", noAccent: "بدون نبرة (No Accent)" },
    en: { metroTitle: "Metronome", metroHint: "Start slowly; raise the tempo only when playing is clean.",
      timerTitle: "Practice timer", timerHint: "Short focused practice daily beats long irregular sessions.",
      start: "Start", stop: "Stop", reset: "Reset",
      tap: "Tap tempo", tapAgain: "Tap again on the beat…",
      tapSet: "Tempo set to", bpmLabel: "Tempo — beats per minute (BPM)",
      meterLabel: "Time signature", noAccent: "No accent" },
    he: { metroTitle: "מטרונום (Metronome)", metroHint: "התחילו לאט; הגבירו את הקצב (Tempo) רק כשהנגינה נקייה.",
      timerTitle: "טיימר אימון", timerHint: "אימון קצר וממוקד בכל יום עדיף מאימון ארוך ולא סדיר.",
      start: "התחלה", stop: "עצירה", reset: "איפוס",
      tap: "הקישו עם הפעמה (Tap Tempo)", tapAgain: "הקישו שוב עם הפעמה (Beat)…",
      tapSet: "הקצב (Tempo) עכשיו", bpmLabel: "הקצב (Tempo) — פעמות (Beat) בדקה BPM",
      meterLabel: "משקל (Time Signature)", noAccent: "ללא הדגשה (No Accent)" }
  };
  var metroOn = false, metroTimer = null, ctx = null;
  var timerOn = false, seconds = 0, timerInt = null;
  var taps = [], tapState = null; // null | "again" | bpm number
  var currentBeat = 0; // 1-based beat in the bar, 0 = not playing
  var bpm = root.querySelector("#ptBpm"), bpmOut = root.querySelector("#ptBpmOut");
  var metroBtn = root.querySelector("#ptMetroBtn"), beat = root.querySelector("#ptBeat");
  var tapBtn = root.querySelector("#ptTapBtn"), tapStatus = root.querySelector("#ptTapStatus");
  var meter = root.querySelector("#ptMeter"), beatCount = root.querySelector("#ptBeatCount");
  var clock = root.querySelector("#ptClock");
  var timerBtn = root.querySelector("#ptTimerBtn"), resetBtn = root.querySelector("#ptTimerReset");
  function beatsPerBar() { return Number(meter.value) || 0; }
  function render() {
    var t = T[lang()];
    root.querySelectorAll("[data-pt]").forEach(function (el) {
      el.textContent = t[el.getAttribute("data-pt")];
    });
    metroBtn.textContent = metroOn ? t.stop : t.start;
    timerBtn.textContent = timerOn ? t.stop : t.start;
    resetBtn.textContent = t.reset;
    tapBtn.textContent = t.tap;
    meter.querySelector('option[value="0"]').textContent = t.noAccent;
    bpm.setAttribute("aria-label", t.bpmLabel);
    tapStatus.textContent = tapState === "again" ? t.tapAgain
      : typeof tapState === "number" ? t.tapSet + " " + tapState + " BPM" : "";
    var bar = beatsPerBar();
    beatCount.textContent = metroOn && bar && currentBeat
      ? currentBeat + " / " + bar : "";
    bpmOut.textContent = bpm.value;
    var m = String(Math.floor(seconds / 60)).padStart(2, "0");
    var s = String(seconds % 60).padStart(2, "0");
    clock.textContent = m + ":" + s;
  }
  function click(accent) {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    // Accent (first beat of the bar) is higher and a little louder.
    o.frequency.value = accent ? 2093 : 1568;
    g.gain.setValueAtTime(accent ? 0.18 : 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.09);
    beat.classList.toggle("on");
    beat.style.transform = accent ? "scale(1.6)" : "";
    beat.style.display = "inline-block";
  }
  function metroLoop() {
    if (!metroOn) return;
    var bar = beatsPerBar();
    currentBeat = bar ? (currentBeat % bar) + 1 : 0;
    click(bar > 0 && currentBeat === 1);
    render();
    metroTimer = setTimeout(metroLoop, 60000 / Number(bpm.value));
  }
  function stopMetro() {
    metroOn = false; clearTimeout(metroTimer); currentBeat = 0;
    beat.style.transform = "";
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("metronome");
  }
  metroBtn.addEventListener("click", function () {
    if (metroOn) { stopMetro(); render(); return; }
    metroOn = true; currentBeat = 0;
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("metronome");
    document.dispatchEvent(new CustomEvent("sally-audio-start", { detail: "metronome" }));
    metroLoop();
  });
  bpm.addEventListener("input", render);
  tapBtn.addEventListener("click", function () {
    var now = performance.now();
    // A pause of over 2 seconds starts a fresh tap sequence.
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 9) taps.shift(); // average the last 8 intervals
    if (taps.length < 2) { tapState = "again"; render(); return; }
    var span = taps[taps.length - 1] - taps[0];
    var tapped = Math.round(60000 / (span / (taps.length - 1)));
    tapped = Math.min(160, Math.max(40, tapped)); // slider range
    bpm.value = String(tapped);
    tapState = tapped;
    render(); // a running metronome picks the new tempo up next beat
  });
  meter.addEventListener("change", function () {
    currentBeat = 0; // next click starts a fresh bar (accented)
    render();
  });
  timerBtn.addEventListener("click", function () {
    timerOn = !timerOn;
    if (timerOn) timerInt = setInterval(function () { seconds++; render(); }, 1000);
    else clearInterval(timerInt);
    render();
  });
  resetBtn.addEventListener("click", function () { seconds = 0; timerOn = false; clearInterval(timerInt); render(); });
  document.addEventListener("sally-audio-start", function (e) {
    if (e.detail !== "metronome" && metroOn) { stopMetro(); render(); }
  });
  document.addEventListener("sally-lang", render);
  render();
})();
