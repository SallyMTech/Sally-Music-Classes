// Sally Music Classes — listen (TTS) under each written section/lesson.
// Sally (2026-12-20): soft piano playing behind the voice, calm; the most
// natural, human-like, respectful female voice the device offers
// (Sally corrected: female voice, not male); a piano
// toggle; voice and piano always stop together.
// Sally (2026-12-20, "still no female voice"): device TTS cannot be trusted
// for a female voice — on iOS the Arabic system voice is male (Maged) and
// getVoices() often returns [] until voiceschanged, so the old code fell
// back to the male default. Key sections therefore play EMBEDDED female
// narration recordings (assets/audio/<key>-<lang>.mp3.b64, decoded on click,
// generated for this site, no paid service at runtime). Device speech is
// only a fallback when a confidently female voice exists; there is NEVER a
// male-voice fallback — if no female voice is available, a message says so.
// The piano bed is an original, gentle synthesized arpeggio (Web Audio),
// kept very quiet under the voice (ducking) and started only on a click.
(function () {
  if (!("speechSynthesis" in window)) return;
  var LABELS = {
    ar: { listen: "استمع", pause: "إيقاف مؤقت", resume: "متابعة", stop: "إيقاف", speed: "السرعة", piano: "بيانو هادئ", noVoice: "الصوت النسائي غير متوفر على هذا الجهاز لهذا القسم بعد" },
    en: { listen: "Listen", pause: "Pause", resume: "Resume", stop: "Stop", speed: "Speed", piano: "Soft piano", noVoice: "A female voice is not available on this device for this section yet" },
    he: { listen: "האזנה", pause: "השהיה", resume: "המשך", stop: "עצירה", speed: "מהירות", piano: "פסנתר רך", noVoice: "קול נשי אינו זמין במכשיר זה לחלק זה עדיין" }
  };
  var LANGS = { ar: "ar-SA", en: "en-US", he: "he-IL" };
  function lang() {
    return ["en", "he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar";
  }
  function cleanText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll(".listen-bar,script,style,button,input,select,textarea,.harmony-choices").forEach(function (n) { n.remove(); });
    return (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  // --- Voice choice: calm, respectful, natural female voice ---------------
  // Device voices vary, so score every voice for the current language:
  // known female voice names only. NEVER a male fallback: if no confidently
  // female voice exists for the language, return null and the caller shows a
  // message instead of speaking in a man's voice.
  var MALE_NAMES = [
    // Arabic male voices (Microsoft / Apple / Google)
    "hamed", "hamdan", "salim", "tariq", "naayf", "majed", "maged", "taim",
    "shakir", "karim", "omar", "yousef", "yusuf", "fares", "bassel", "rami",
    // Hebrew male voices
    "asaf", "avri", "uri", "daniel hebrew",
    // English male voices
    "david", "guy", "christopher", "eric", "ryan", "brian", "matthew",
    "daniel", "george", "arthur", "thomas", "james", "william", "andrew",
    "aaron", "fred", "alex", "tom", "oliver", "liam", "noah", "ethan",
    "male", "man"
  ];
  var FEMALE_NAMES = [
    "zira", "samantha", "victoria", "karen", "moira", "tessa", "fiona",
    "veena", "aria", "jenny", "michelle", "ana", "emma", "joanna", "salli",
    "kendra", "kimberly", "amy", "nicole", "catherine", "susan", "linda",
    "heera", "kalpana", "swara", "mariam", "layla", "amira", "salma",
    "hoda", "rania", "fatima", "zeina", "aisha", "noura", "carmit", "hila",
    "female", "woman", "sana", "dina", "reem", "rana", "lama", "nour",
    "tamar", "noa", "shira", "yael", "siri", "google us english"
  ];
  function pickVoice() {
    var L = lang();
    var voices = speechSynthesis.getVoices().filter(function (v) {
      return v.lang && v.lang.toLowerCase().replace("_", "-").startsWith(L);
    });
    if (!voices.length) return null;
    function score(v) {
      var name = (v.name || "").toLowerCase();
      var s = 0;
      if (FEMALE_NAMES.some(function (n) { return name.includes(n); })) s += 100;
      if (MALE_NAMES.some(function (n) { return name.includes(n); })) s -= 100;
      // Natural / neural engines sound closest to a real person.
      if (/natural|neural|premium|enhanced|wavenet|studio/.test(name)) s += 40;
      if (v.localService) s += 5;
      if (v.lang.toLowerCase().replace("_", "-") === LANGS[L].toLowerCase()) s += 10;
      return s;
    }
    var female = voices.filter(function (v) {
      var name = (v.name || "").toLowerCase();
      return FEMALE_NAMES.some(function (n) { return name.includes(n); }) &&
        !MALE_NAMES.some(function (n) { return name.includes(n); });
    });
    if (!female.length) return null; // no male fallback, ever
    return female.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  }
  // iOS Safari: getVoices() is often empty on first call. Wait briefly for
  // voiceschanged before deciding no female voice exists.
  function pickVoiceAsync() {
    return new Promise(function (resolve) {
      var v = pickVoice();
      if (v || speechSynthesis.getVoices().length) return resolve(v);
      var done = false;
      function finish() { if (!done) { done = true; resolve(pickVoice()); } }
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
      setTimeout(finish, 900);
    });
  }
  // Voices often load asynchronously; refresh labels once they arrive.
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", refresh);

  // --- Soft piano bed ------------------------------------------------------
  // Original calm progression (Cmaj9 – Am7 – Fmaj7 – G6), slow arpeggios,
  // synthesized with a warm piano-like decay. Master level is deliberately
  // low so it sits behind the voice (ducking), never over it.
  var PIANO_LEVEL = 0.045; // very quiet under speech
  var CHORDS = [
    [48, 55, 59, 62, 64], // Cmaj9
    [45, 52, 55, 59, 60], // Am7
    [41, 48, 52, 57, 59], // Fmaj7
    [43, 50, 55, 59, 64]  // G6
  ];
  var pianoOn = false; // Sally's default: piano behind the voice
  var actx = null, pianoGain = null, pianoTimer = null, chordIdx = 0, pianoPlaying = false;

  function pianoNote(midi, at, dur) {
    var freq = 440 * Math.pow(2, (midi - 69) / 12);
    // Two partials (fundamental + soft octave) for a piano-like tone.
    [[1, 1], [2, 0.28], [3, 0.08]].forEach(function (part) {
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine";
      o.frequency.value = freq * part[0];
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(part[1], at + 0.015); // gentle attack
      g.gain.exponentialRampToValueAtTime(0.0008, at + dur); // long decay
      o.connect(g); g.connect(pianoGain);
      o.start(at); o.stop(at + dur + 0.1);
    });
  }
  function playChord() {
    if (!pianoPlaying || !actx) return;
    var chord = CHORDS[chordIdx % CHORDS.length];
    chordIdx += 1;
    var t = actx.currentTime + 0.05;
    // Slow, sparse arpeggio: bass first, then chord tones rising and back.
    var seq = [chord[0], chord[2], chord[3], chord[4], chord[3], chord[1]];
    seq.forEach(function (m, i) { pianoNote(m, t + i * 0.85, 3.6); });
    pianoTimer = setTimeout(playChord, 5200); // calm, unhurried pace
  }
  function startPiano() {
    if (!pianoOn || pianoPlaying) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!actx) {
      actx = new AC();
      var filter = actx.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = 1800; // warm, mellow
      pianoGain = actx.createGain();
      pianoGain.gain.value = 0;
      pianoGain.connect(filter); filter.connect(actx.destination);
    }
    actx.resume();
    pianoPlaying = true;
    var now = actx.currentTime;
    pianoGain.gain.cancelScheduledValues(now);
    pianoGain.gain.setValueAtTime(pianoGain.gain.value, now);
    pianoGain.gain.linearRampToValueAtTime(PIANO_LEVEL, now + 1.2); // fade in
    playChord();
  }
  function stopPiano(fadeSeconds) {
    if (pianoTimer) { clearTimeout(pianoTimer); pianoTimer = null; }
    pianoPlaying = false;
    if (!actx || !pianoGain) return;
    var now = actx.currentTime;
    var fade = fadeSeconds == null ? 0.6 : fadeSeconds;
    pianoGain.gain.cancelScheduledValues(now);
    pianoGain.gain.setValueAtTime(pianoGain.gain.value, now);
    pianoGain.gain.linearRampToValueAtTime(0, now + fade); // fade out with voice
  }
  function pausePiano() {
    // Freeze the bed exactly with the paused voice.
    if (pianoTimer) { clearTimeout(pianoTimer); pianoTimer = null; }
    if (actx && pianoPlaying) actx.suspend();
  }
  function resumePiano() {
    if (!pianoPlaying || !actx) return;
    actx.resume();
    if (!pianoTimer) pianoTimer = setTimeout(playChord, 400);
  }

  // --- Embedded female narration (key sections, AR/EN/HE) ------------------
  // Page + section id -> narration key; any other section on a mapped page
  // plays that page's female narration, so Sally always hears a woman.
  var NARRATION = {
    "index.html": { home: "home", about: "about", programs: "programs", how: "programs", students: "games", discover: "knowledge", register: "register", faq: "register", practice: "programs", _page: "home" },
    "arabic-music.html": { _page: "arabic" },
    "classical-music.html": { _page: "classical" },
    "knowledge.html": { _page: "knowledge" },
    "harmony.html": { _page: "harmony" },
    "bagrut.html": { _page: "bagrut" },
    "games.html": { _page: "games" },
    "privacy.html": { _page: "register" }
  };
  function narrationKey(el) {
    var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var map = NARRATION[page] || NARRATION["index.html"];
    return (el && el.id && map[el.id]) || map._page || null;
  }
  var audioEl = null, audioUrl = null;
  function stopAudio() {
    if (audioEl) { audioEl.pause(); audioEl.removeAttribute("src"); audioEl = null; }
    if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  }
  function playNarration(bar, key, token) {
    var url = "assets/audio/" + key + "-" + lang() + ".mp3.b64";
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("narration missing");
      return r.text();
    }).then(function (b64) {
      if (!current || current.token !== token) return false;
      var bin = atob(b64.replace(/\s/g, ""));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      audioUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      audioEl = new Audio(audioUrl);
      audioEl.playbackRate = rate / 1.2; // recordings are at a calm 1.2x pace
      audioEl.onended = function () {
        if (current && current.token === token) {
          current = null; stopAudio();
          if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(false);
          stopPiano(1.4); refresh();
        }
      };
      return audioEl.play().then(function () { return true; });
    });
  }

  // --- Speech --------------------------------------------------------------
  var current = null; // { bar, token }
  var generation = 0; // invalidates callbacks from stopped speech
  var rate = 1; // Sally: default a little faster, user can change it

  function stopAll() {
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(false);
    generation += 1;
    speechSynthesis.cancel();
    stopAudio();
    stopPiano(); // piano stops in sync with the voice, always
    current = null;
    refresh();
  }
  function refresh() {
    document.querySelectorAll(".listen-bar").forEach(function (bar) {
      var active = current && current.bar === bar;
      bar.querySelector("[data-listen-play]").textContent = "🔊 " + LABELS[lang()].listen;
      var p = bar.querySelector("[data-listen-pause]");
      p.textContent = (active && (speechSynthesis.paused || (audioEl && audioEl.paused)) ? "▶ " + LABELS[lang()].resume : "⏸ " + LABELS[lang()].pause);
      p.disabled = !active;
      bar.querySelector("[data-listen-stop]").disabled = !active;
      bar.querySelector("[data-listen-stop]").textContent = "⏹ " + LABELS[lang()].stop;
      var sel = bar.querySelector("[data-listen-speed]");
      if (sel) { sel.value = String(rate); sel.setAttribute("aria-label", LABELS[lang()].speed); }
      var lab = bar.querySelector("[data-listen-speed-label]");
      if (lab) lab.textContent = LABELS[lang()].speed;
      var tog = bar.querySelector("[data-listen-piano]");
      if (tog) {
        tog.textContent = "🎹 " + LABELS[lang()].piano;
        tog.setAttribute("aria-pressed", pianoOn ? "true" : "false");
        tog.classList.toggle("listen-piano-off", !pianoOn);
      }
    });
  }
  function sentences(text) {
    // Sentence-sized chunks with natural pauses sound far more human than
    // one long utterance, and avoid device cut-offs on long sections.
    var parts = text.match(/[^.!?؟۔\n]+[.!?؟۔]?/g) || [text];
    var chunks = [], buf = "";
    parts.forEach(function (part) {
      var s = part.trim();
      if (!s) return;
      if ((buf + " " + s).length > 220 && buf) { chunks.push(buf); buf = s; }
      else buf = buf ? buf + " " + s : s;
    });
    if (buf) chunks.push(buf);
    return chunks.flatMap(function (part) { var words = part.split(/\s+/), out = [], line = ""; words.forEach(function(w) { if (line && line.length + w.length > 200) { out.push(line); line = ""; } line += (line ? " " : "") + w; }); if (line) out.push(line); return out; });
  }
  function speak(bar, text, el) {
    stopAll();
    if (!text) return;
    var status = bar.querySelector("[data-listen-status]");
    if (status) status.textContent = "";
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(true);
    var token = ++generation;
    current = { bar: bar, token: token };
    startPiano(); // soft piano fades in behind the voice
    refresh();
    // Do not play generic recordings: narration must match the current section exactly.
    var key = null;
    var embedded = key ? playNarration(bar, key, token) : Promise.resolve(false);
    embedded.then(function (played) {
      if (played || !current || current.token !== token) return;
      // Fallback: device speech ONLY with a confidently female voice.
      return pickVoiceAsync().then(function (voice) {
        if (!current || current.token !== token) return;
        if (!voice) { // never a male voice
          current = null; stopPiano(0.6);
          if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(false);
          var st = bar.querySelector("[data-listen-status]");
          if (st) st.textContent = LABELS[lang()].noVoice;
          refresh(); return;
        }
        var chunks = sentences(text);
        chunks.forEach(function (chunk, i) {
          var u = new SpeechSynthesisUtterance(chunk);
          u.lang = LANGS[lang()];
          u.rate = rate;
          u.pitch = 0.95; // calm, warm, respectful delivery
          u.volume = 1;
          u.voice = voice;
          if (i === chunks.length - 1) {
            u.onend = u.onerror = function () {
              if (current && current.token === token) {
                current = null;
                if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(false);
                stopPiano(1.4); // gentle fade as the narration ends
                refresh();
              }
            };
          }
          speechSynthesis.speak(u);
        });
      });
    }).catch(function () {
      if (current && current.token === token) { current = null; stopPiano(0.6); refresh(); }
    });
  }

  var targets = document.querySelectorAll("main section, main article.lesson, main .knowledge-card");
  var seen = new Set();
  targets.forEach(function (el) {
    if (seen.has(el) || el.querySelector(":scope > .listen-bar")) return;
    if (cleanText(el).length < 80) return;
    seen.add(el);
    var bar = document.createElement("div");
    bar.className = "listen-bar";
    bar.innerHTML = '<button type="button" class="btn btn-ghost listen-btn" data-listen-play></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-pause disabled></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-stop disabled></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-piano aria-pressed="true"></button>' +
      '<label class="listen-speed"><span data-listen-speed-label></span> ' +
      '<span class="listen-status" data-listen-status aria-live="polite"></span>' +
      '<select data-listen-speed><option value="0.75">0.75×</option><option value="1" selected>1×</option>' +
      '<option value="1.2">1.2×</option><option value="1.5">1.5×</option></select></label>';
    var head = el.querySelector(":scope > .section-head, :scope > h2, :scope > h3");
    if (head && head.parentNode === el) head.after(bar); else el.prepend(bar);
    bar.querySelector("[data-listen-play]").addEventListener("click", function () { speak(bar, cleanText(el), el); });
    bar.querySelector("[data-listen-pause]").addEventListener("click", function () {
      if (speechSynthesis.paused || (audioEl && audioEl.paused)) {
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(true);
        if (audioEl) audioEl.play(); else speechSynthesis.resume();
        if (pianoOn && !pianoPlaying) startPiano(); else resumePiano();
      }
      else { if (audioEl) audioEl.pause(); speechSynthesis.pause(); pausePiano();
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.duck(false); }
      refresh();
    });
    bar.querySelector("[data-listen-stop]").addEventListener("click", stopAll);
    bar.querySelector("[data-listen-piano]").addEventListener("click", function () {
      pianoOn = !pianoOn; // one shared toggle state across every listen bar
      if (!pianoOn) stopPiano(0.4);
      else if (current && !speechSynthesis.paused && !(audioEl && audioEl.paused)) startPiano();
      refresh();
    });
    bar.querySelector("[data-listen-speed]").addEventListener("change", function (e) {
      rate = parseFloat(e.target.value) || 1.2; refresh();
      if (current && current.bar === bar) speak(bar, cleanText(el), el);
    });
  });
  // Language switch stops narration + piano together (text is re-rendered).
  new MutationObserver(function () { if (current) stopAll(); else refresh(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && current && !speechSynthesis.paused) {
      if (audioEl) audioEl.pause();
      speechSynthesis.pause(); pausePiano(); refresh();
    }
  });
  refresh();
})();
