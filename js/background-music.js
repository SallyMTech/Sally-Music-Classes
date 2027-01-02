// Background music: a real, licensed piano recording (not synthesis).
// J.S. Bach, Prelude in C major, BWV 846, performed by Kimiko Ishizaka,
// CC0 1.0 via Wikimedia Commons (credited in the player panel).
// Sally rejected the synthesized quality (2026-12-22 quality hold), so the
// synthesized playlist is gone; this recording replaces it. Browsers block
// sound before a gesture, so it starts on the first interaction unless the
// visitor turned it off (remembered). Circular bottom button opens the
// panel: play/pause, mute, volume, credit. Ducks under narration/games.
(function () {
  var SRC = "assets/audio/bach-prelude.mp3.b64";
  var CREDIT = {
    ar: "يوهان سيباستيان باخ — مقدمة في دو ماجور (C Major)، BWV 846 · عزف كيميكو إيشيزاكا · تسجيل حقيقي، CC0",
    en: "J.S. Bach — Prelude in C major, BWV 846 · performed by Kimiko Ishizaka · real recording, CC0",
    he: "יוהאן סבסטיאן באך — פרלוד בדו מז׳ור (C Major), BWV 846 · בביצוע קימיקו אישיזקה · הקלטה אמיתית, CC0"
  };
  var lang = function () { return ["en", "he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
  var enabled = true, muted = false, interacted = false;
  // Audio-focus holds: narration, harmony examples, games and the
  // metronome pause the Bach recording outright (ducking still let it
  // clash with the voice/examples) and it resumes by itself afterwards.
  var holds = new Set(), holdTimer = null;
  try {
    enabled = localStorage.getItem("sally-bg-music") !== "off";
    muted = localStorage.getItem("sally-bg-music-muted") === "on";
  } catch (e) {}
  var bar = document.createElement("div");
  bar.className = "bg-music";
  bar.innerHTML =
    '<div class="bg-music-panel" id="bgMusicPanel" role="region" hidden>' +
    '<button type="button" class="bg-music-btn" aria-pressed="false"></button>' +
    '<button type="button" class="bg-music-mute" aria-pressed="false"></button>' +
    '<label class="bg-music-vol"><span></span>' +
    '<input type="range" min="0" max="100" value="35" aria-label="Volume"></label>' +
    '<div class="bg-music-credit" role="status" aria-live="polite"></div></div>' +
    '<button type="button" class="bg-music-fab" aria-expanded="false" ' +
    'aria-controls="bgMusicPanel"><span aria-hidden="true">♪</span></button>';
  document.body.appendChild(bar);
  var fab = bar.querySelector(".bg-music-fab"), panel = bar.querySelector(".bg-music-panel"),
      btn = bar.querySelector(".bg-music-btn"), muteBtn = bar.querySelector(".bg-music-mute"),
      vol = bar.querySelector("input"), volLabel = bar.querySelector(".bg-music-vol span"),
      credit = bar.querySelector(".bg-music-credit");
  var audio = null, loading = null;
  function applyGain() {
    if (!audio) return;
    var base = vol.value / 100 * 0.9;
    audio.volume = muted ? 0 : base;
  }
  function labels() {
    var L = lang(), playing = !!(audio && !audio.paused), open = !panel.hidden;
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    fab.setAttribute("aria-label", open
      ? (L === "he" ? "סגירת נגן המוזיקה" : L === "en" ? "Close music player" : "إغلاق مشغّل الموسيقى")
      : (L === "he" ? "פתיחת נגן המוזיקה" : L === "en" ? "Open music player" : "فتح مشغّل الموسيقى"));
    panel.setAttribute("aria-label", L === "he" ? "נגן מוזיקת רקע" : L === "en" ? "Background music player" : "مشغّل الموسيقى الخلفية");
    btn.textContent = playing
      ? (L === "he" ? "⏸ השהיה" : L === "en" ? "⏸ Pause" : "⏸ إيقاف مؤقت")
      : (L === "he" ? "▶ ניגון" : L === "en" ? "▶ Play" : "▶ تشغيل");
    btn.setAttribute("aria-label", playing
      ? (L === "he" ? "⏸ השהיית מוזיקת הרקע" : L === "en" ? "⏸ Pause background music" : "⏸ إيقاف الموسيقى الخلفية")
      : (L === "he" ? "🎼 מוזיקה קלאסית ברקע — פסנתר — באך תחילה, יתחיל במגע הראשון" : L === "en" ? "🎼 Classical piano in the background — Bach first, starts on first tap" : "🎼 موسيقى بيانو (Piano) كلاسيكية في الخلفية — نبدأ بباخ، وتبدأ عند أول لمسة"));
    btn.setAttribute("aria-pressed", playing ? "true" : "false");
    muteBtn.textContent = muted
      ? (L === "he" ? "🔊 ביטול השתקה" : L === "en" ? "🔊 Unmute" : "🔊 إلغاء الكتم")
      : (L === "he" ? "🔇 השתקה" : L === "en" ? "🔇 Mute" : "🔇 كتم");
    muteBtn.setAttribute("aria-label", muteBtn.textContent);
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    volLabel.textContent = L === "he" ? "עוצמה" : L === "en" ? "Volume" : "الصوت";
    vol.setAttribute("aria-label", volLabel.textContent);
    credit.innerHTML = "";
    var span = document.createElement("span"); span.textContent = CREDIT[L];
    var a = document.createElement("a");
    a.href = "https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg";
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = L === "he" ? "המקור והרישיון" : L === "en" ? "Source and licence" : "المصدر والترخيص";
    credit.appendChild(span); credit.appendChild(document.createTextNode(" · ")); credit.appendChild(a);
  }
  function load() {
    if (audio) return Promise.resolve(audio);
    if (loading) return loading;
    loading = fetch(SRC).then(function (r) { if (!r.ok) throw new Error("bg"); return r.text(); })
      .then(function (b64) {
        var bin = atob(b64.replace(/\s/g, "")), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        audio = new Audio(URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" })));
        audio.loop = true; applyGain();
        audio.addEventListener("play", labels); audio.addEventListener("pause", labels);
        return audio;
      }).catch(function () { loading = null; return null; });
    return loading;
  }
  function start() {
    if (!enabled || holds.size || document.hidden) return;
    load().then(function (a) {
      if (a && enabled && !holds.size && !document.hidden) {
        applyGain(); a.play().catch(function () { labels(); });
      }
      labels();
    });
  }
  function stop() { if (audio) audio.pause(); labels(); }
  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem("sally-bg-music", on ? "on" : "off"); } catch (e) {}
    if (on) start(); else stop();
    labels();
  }
  function setMuted(on) {
    muted = !!on;
    try { localStorage.setItem("sally-bg-music-muted", muted ? "on" : "off"); } catch (e) {}
    applyGain(); labels();
  }
  function hold(name) {
    holds.add(name || "hold");
    if (audio && !audio.paused) audio.pause();
    labels();
  }
  function release(name) {
    holds.delete(name || "hold");
    if (!holds.size && enabled && interacted && !document.hidden) start();
    labels();
  }
  var timedSeq = 0;
  function holdFor(ms) {
    var name = "timed-" + (++timedSeq);
    hold(name);
    setTimeout(function () { release(name); }, ms);
  }
  function duck(on) { if (on) hold("duck"); else release("duck"); }
  function setPanelOpen(open, returnFocus) {
    panel.hidden = !open; bar.classList.toggle("bg-music-open", open); labels();
    if (open) btn.focus(); else if (returnFocus) fab.focus();
  }
  fab.addEventListener("click", function () { setPanelOpen(panel.hidden, true); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) setPanelOpen(false, true);
  });
  btn.addEventListener("click", function () {
    interacted = true;
    // QA 2026-12-31: enabled-but-paused (hold/autoplay block) reads
    // "Play" — tapping must resume, not switch music off for good.
    if (enabled && !(audio && !audio.paused)) { start(); labels(); return; }
    setEnabled(!enabled);
  });
  muteBtn.addEventListener("click", function () { setMuted(!muted); });
  vol.addEventListener("input", function () {
    if (muted && vol.value > 0) setMuted(false); else applyGain();
  });
  function firstInteraction(e) {
    if (e.target && e.target.closest && e.target.closest(".bg-music")) return;
    document.removeEventListener("pointerdown", firstInteraction, true);
    document.removeEventListener("touchstart", firstInteraction, true);
    interacted = true;
    if (!enabled) return;
    // First tap on an audio control: that sound goes first; the Bach
    // recording starts by itself when its hold is released.
    if (e.target && e.target.closest &&
        e.target.closest(".listen-bar, [data-ear-training], .game-island, #games, .harmony-choices, [data-play], [data-notation-play], [data-path-play], #ptMetroBtn, #soundBtn, input, select, textarea, label, #signaturePad, #regForm, .drawer, [data-drawer]")) return;
    start();
  }
  document.addEventListener("pointerdown", firstInteraction, true);
    document.addEventListener("touchstart", firstInteraction, true);
  document.addEventListener("sally-lang", labels);
  labels();
  window.SallyBackgroundMusic = { stop: stop, start: start, duck: duck, hold: hold, release: release, holdFor: holdFor,
    closePanel: function () { if (!panel.hidden) setPanelOpen(false, false); },
    setEnabled: setEnabled, setMuted: setMuted,
    current: function () { return { id: "bwv846", en: CREDIT.en }; } };
})();
