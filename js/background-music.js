// Bach background music when the site opens — original synthesized
// performance of a public-domain composition (no recordings, no paid
// services). Browsers block sound before a gesture, so Bach is armed on load
// and starts on the visitor's first interaction (tap/click/key press).
// The toggle turns it off/on (remembered), and it ducks (drops very low)
// during listen narration and games so it never masks voice or game tones.
(function () {
  var PIECES = [
    { id: "bwv846", ar: "يوهان سيباستيان باخ (Bach) — مقدمة (Prelude) في دو الكبير (C Major)، BWV 846",
      en: "J.S. Bach — Prelude in C major, BWV 846", he: "יוהאן סבסטיאן באך (Bach) — פרלוד (Prelude) בדו מז׳ור (C Major), BWV 846",
      url: "https://imslp.org/wiki/Prelude_and_Fugue_in_C_major,_BWV_846_(Bach,_Johann_Sebastian)",
      // Broken-chord pattern of the opening bars (C, Dm7/C, G7/B, C, Am/C).
      chords: [[60,64,67,72,76],[60,62,69,74,77],[59,62,67,74,77],
               [60,64,67,72,76],[60,64,69,76,81],[60,62,66,69,74]] },
    { id: "k545", ar: "فولفغانغ أماديوس موتسارت (Mozart) — سوناتا البيانو (Piano Sonata) في دو الكبير (C Major)، K.545 (الحركة الأولى / 1st Movement)",
      en: "W.A. Mozart — Piano Sonata in C major, K.545 (1st movement)", he: "וולפגנג אמדאוס מוצרט (Mozart) — סונטה לפסנתר (Piano Sonata) בדו מז׳ור (C Major), K.545 (פרק ראשון / 1st Movement)",
      url: "https://imslp.org/wiki/Piano_Sonata_No.16,_K.545_(Mozart,_Wolfgang_Amadeus)",
      notes: [[72,1],[76,.5],[79,.5],[84,1],[79,.5],[84,.5],[83,1],[81,.5],[83,.5],[79,1],[72,2]] },
    { id: "woo59", ar: "لودفيغ فان بيتهوفن (Beethoven) — من أجل إليز (Für Elise)، WoO 59",
      en: "L. van Beethoven — Für Elise, WoO 59", he: "לודוויג ואן בטהובן (Beethoven) — לאליזה (Für Elise), WoO 59",
      url: "https://imslp.org/wiki/Fur_elise",
      notes: [[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],
              [69,1],[60,.5],[64,.5],[69,.5],[71,1],[64,.5],[68,.5],[71,.5],[72,1]] }
  ];
  var ctx = null, master = null, playing = false, timer = null, idx = 0; // Bach first
  var ducked = false, duckTimer = null;
  var enabled = true;
  try { enabled = localStorage.getItem("sally-bg-music") !== "off"; } catch (e) {}
  var lang = function () { return ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
  var bar = document.createElement("div");
  bar.className = "bg-music";
  bar.innerHTML =
    '<button type="button" class="bg-music-btn" aria-pressed="false"></button>' +
    '<label class="bg-music-vol"><span></span>' +
    '<input type="range" min="0" max="100" value="35" aria-label="Volume"></label>' +
    '<div class="bg-music-credit" role="status" aria-live="polite"></div>';
  document.body.appendChild(bar);
  var btn = bar.querySelector(".bg-music-btn");
  var vol = bar.querySelector("input");
  var volLabel = bar.querySelector(".bg-music-vol span");
  var credit = bar.querySelector(".bg-music-credit");
  function labels() {
    var L = lang();
    btn.textContent = playing
      ? (L === "he" ? "⏸ השהיית באך (Bach) ברקע" : L === "en" ? "⏸ Pause Bach background music" : "⏸ إيقاف باخ (Bach) في الخلفية")
      : enabled
        ? (L === "he" ? "🎼 באך (Bach) ברקע — יתחיל במגע הראשון" : L === "en" ? "🎼 Bach in the background — starts on first tap" : "🎼 باخ (Bach) في الخلفية — بيبدأ عند أول لمسة")
        : (L === "he" ? "🎼 ניגון מוזיקה קלאסית (Classical Music) ברקע" : L === "en" ? "🎼 Play classical background music" : "🎼 تشغيل موسيقى كلاسيكية (Classical Music) خلفية");
    volLabel.textContent = L === "he" ? "עוצמה" : L === "en" ? "Volume" : "الصوت (Voice)";
    vol.setAttribute("aria-label", volLabel.textContent);
    btn.setAttribute("aria-pressed", (playing || enabled) ? "true" : "false");
  }
  function tone(midi, at, dur) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.5, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g); g.connect(master);
    o.start(at); o.stop(at + dur + 0.05);
  }
  function playPiece(piece) {
    var t = ctx.currentTime + 0.1, step = 0.42;
    if (piece.chords) {
      piece.chords.forEach(function (ch) {
        ch.concat(ch.slice(1, -1).reverse()).forEach(function (m) {
          tone(m, t, step * 1.8); t += step / 2;
        });
      });
    } else {
      piece.notes.forEach(function (n) { tone(n[0], t, step * n[1] * 1.6); t += step * n[1]; });
    }
    var L = lang();
    credit.innerHTML = "";
    var span = document.createElement("span");
    span.textContent = (L === "he" ? "מתנגן כעת: " : L === "en" ? "Now playing: " : "يُعزف الآن: ") + (piece[lang()] || piece.en) +
      (L === "he" ? " · ביצוע (Performance) מקורי מסונתז באתר" : L === "en" ? " · original synthesized performance" : " · أداء أصلي مُركَّب داخل الموقع");
    var a = document.createElement("a");
    a.href = piece.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = L === "he" ? "האזינו ליצירה (Piece) המלאה" : L === "en" ? "Listen to the full piece" : "استمع إلى المقطوعة كاملة";
    credit.appendChild(span); credit.appendChild(document.createTextNode(" · "));
    credit.appendChild(a);
    timer = setTimeout(function () {
      if (!playing) return;
      idx = (idx + 1) % PIECES.length;
      playPiece(PIECES[idx]);
    }, Math.max(1000, (t - ctx.currentTime) * 1000 + 600));
  }
  function applyGain() {
    if (!master || !ctx) return;
    var base = vol.value / 100 * 0.35;
    var target = ducked ? base * 0.12 : base; // duck under voice/games
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(target, now + 0.4);
  }
  function start() {
    if (playing || !enabled) return;
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    }
    ctx.resume();
    playing = true; labels(); applyGain();
    playPiece(PIECES[idx]); // Bach (BWV 846) is first when the site opens
  }
  function stop() {
    playing = false;
    if (timer) clearTimeout(timer);
    if (ctx) ctx.suspend();
    labels();
  }
  function setEnabled(on) {
    enabled = on;
    try { localStorage.setItem("sally-bg-music", on ? "on" : "off"); } catch (e) {}
    if (on) start(); else stop();
    labels();
  }
  function duck(on) {
    ducked = !!on;
    if (duckTimer) { clearTimeout(duckTimer); duckTimer = null; }
    applyGain();
  }
  btn.addEventListener("click", function () { setEnabled(!(playing || enabled)); });
  vol.addEventListener("input", applyGain);
  // Browser rules: no sound before a user gesture, so Bach starts on the
  // first interaction anywhere on the page (except its own toggle/volume,
  // so tapping the toggle to turn it off does not start it first).
  function firstInteraction(e) {
    if (e.target && e.target.closest && e.target.closest(".bg-music")) return;
    document.removeEventListener("pointerdown", firstInteraction, true);
    document.removeEventListener("keydown", firstInteraction, true);
    document.removeEventListener("touchstart", firstInteraction, true);
    if (!enabled) return;
    // If the first tap is Listen or a game, start already ducked.
    if (e.target && e.target.closest &&
        e.target.closest(".listen-bar, [data-ear-training], .game-island, #games, .harmony-choices")) ducked = true;
    start();
  }
  document.addEventListener("pointerdown", firstInteraction, true);
  document.addEventListener("keydown", firstInteraction, true);
  document.addEventListener("touchstart", firstInteraction, true);
  // Duck during games so Bach never masks game tones; restore after a
  // quiet spell with no game interaction.
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-ear-training], .game-island, #games, .harmony-choices")) {
      duck(true);
      duckTimer = setTimeout(function () { duck(false); }, 10000);
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden && playing) ctx.suspend();
    else if (!document.hidden && playing) ctx.resume();
  });
  document.addEventListener("sally-lang", labels);
  labels();
  window.SallyBackgroundMusic = { pieces: PIECES, stop: stop, start: start, duck: duck, setEnabled: setEnabled };
})();
