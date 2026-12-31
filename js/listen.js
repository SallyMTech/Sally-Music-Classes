// Sally Music Classes — listen (TTS) under each written section/lesson.
// Sally (2026-12-20): soft piano playing behind the voice, calm; the most
// natural, human-like, respectful female voice the device offers
// (Sally corrected: female voice, not male); a piano
// toggle; voice and piano always stop together.
// Sally (2026-12-23): «بدي يحكي حسب شو مكتوب الصوت» — the voice must read
// the exact written text of the section that was tapped, in the language
// currently shown. The old embedded recordings were short summaries of the
// main sections, so they are no longer played at all. Speech is generated
// from the visible text at click time (dynamic text included), with a
// confidently female device voice only; there is NEVER a male-voice or
// summary fallback — if no female voice is available, a message says so.
// The piano bed is an original, gentle synthesized arpeggio (Web Audio),
// kept very quiet under the voice (ducking) and started only on a click.
// Sally (2026-12-23): «بالعربي مش عم يشتغل» — Arabic narration did not
// work on her iPhone while English/Hebrew did. Root cause: iOS ships a
// male Arabic voice (Maged) by default; the female Arabic voice (Laila,
// Arabic-World ar-001, also Mariam) only appears in Safari after it is
// downloaded in iPhone Settings, and cloud voices can also arrive late.
// So Arabic gets: wider female-name detection (incl. Arabic-script names
// and siri_female identifiers), a longer wait for late voices, shorter
// chunks (long Arabic utterances stall on iOS), a no-start watchdog with
// one retry, no cancel() when idle (cancel-then-speak drops speech on
// iOS), and — if the device truly has no female Arabic voice — a plain
// message telling Sally exactly where to download «ليلى». Never male.
// Sally screenshot (2026-12-23 21:52): the no-female-voice message on her phone on the Programs section. Asking every visitor to download a
// phone voice is not a fix, so Arabic no longer depends on the device
// at all: every listen section has an embedded female recording that
// reads its exact written Arabic text (assets/audio/narration-ar/,
// matched by a hash of the exact text, with the section's own recording
// as fallback when dynamic bits like slot times have changed).
// English/Hebrew keep the confidently-female device voice, which works
// there; Arabic never uses a device voice, male or female.
(function () {
  // Embedded Arabic recordings must work even where the device has no
  // speech synthesis at all, so never bail out here.
  var synth = window.speechSynthesis || {
    getVoices: function () { return []; }, speaking: false, pending: false,
    paused: false, cancel: function () {}, pause: function () {},
    resume: function () {}, speak: function () {}
  };
  var LABELS = {
    ar: { listen: "استمع", pause: "إيقاف مؤقت", resume: "متابعة", stop: "إيقاف", speed: "السرعة", piano: "بيانو هادئ", preparing: "لحظة من فضلكم… نجهّز الصوت", noVoice: "تعذّر تحميل الصوت حاليًا. يرجى المحاولة مرة أخرى" },
    en: { listen: "Listen", pause: "Pause", resume: "Resume", stop: "Stop", speed: "Speed", piano: "Soft piano", preparing: "One moment… preparing the voice", noVoice: "A female voice is not available on this device for this section yet" },
    he: { listen: "האזנה", pause: "השהיה", resume: "המשך", stop: "עצירה", speed: "מהירות", piano: "פסנתר רך", preparing: "רגע… מכינים את הקול", noVoice: "קול נשי אינו זמין במכשיר זה לחלק זה עדיין" }
  };
  var LANGS = { ar: "ar-SA", en: "en-US", he: "he-IL" };
  function lang() {
    return ["en", "he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar";
  }
  // Exact written text of this element, as currently shown: every visible
  // heading/paragraph/list/table/details word in order, in the active
  // language. Controls (buttons/inputs/selects), the listen bar itself,
  // hidden content and closed <details> bodies are not prose and are
  // skipped; no summary, no truncation, no added words (block boundaries
  // only become pauses).
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, BUTTON: 1, INPUT: 1, SELECT: 1,
    TEXTAREA: 1, SVG: 1, IMG: 1, TEMPLATE: 1, NOSCRIPT: 1, IFRAME: 1 };
  var BLOCK_TAGS = { H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, P: 1,
    LI: 1, TR: 1, TD: 1, TH: 1, DT: 1, DD: 1, SUMMARY: 1, FIGCAPTION: 1,
    BLOCKQUOTE: 1, DIV: 1, SECTION: 1, ARTICLE: 1, DETAILS: 1 };
  function collectText(node, parts) {
    if (node.nodeType === 3) { parts.push(node.nodeValue); return; }
    if (node.nodeType !== 1) return;
    var tag = (node.tagName || "").toUpperCase(); // SVG tagName is lowercase in browsers
    if (SKIP_TAGS[tag]) return;
    if (node.classList && (node.classList.contains("listen-bar") ||
        node.classList.contains("continue-hub") ||
        node.classList.contains("section-game-ui") ||
        node.classList.contains("section-game-added") ||
        node.classList.contains("harmony-choices") ||
        // Dynamic state is not the written lesson text: the random
        // path-game question/XP, answer feedback and notation step
        // status change after load, so including them would make the
        // exact-text recording stale (or read a question not shown).
        node.classList.contains("harmony-feedback") ||
        node.classList.contains("notation-status") ||
        node.classList.contains("example-notation-wrap") ||
        node.classList.contains("notation-figure"))) return;
    // Dynamic registration state (chosen month, live slots, status,
    // form messages, opened agreement) is not the section's written
    // text; excluding it keeps the exact recording exact.
    if (["paymentSummary","slots","statusBox","formMsg","agreementViewer",
         "setupWarn","fallbackActions"].includes(node.id)) return;
    if (node.id === "harmony-path-game") return;
    var inSectionGame = node.classList && node.classList.contains("section-game");
    if (!inSectionGame && (node.hidden || node.getAttribute("aria-hidden") === "true")) return;
    var style = window.getComputedStyle ? getComputedStyle(node) : null;
    if (!inSectionGame && style && (style.display === "none" || style.visibility === "hidden")) return;
    if (tag === "BR") { parts.push("\n"); return; }
    var block = BLOCK_TAGS[tag];
    if (block) parts.push("\n");
    if (tag === "DETAILS" && !node.open) {
      // Closed details: only its visible summary is written on screen.
      var summary = node.querySelector(":scope > summary");
      if (summary) collectText(summary, parts);
    } else {
      node.childNodes.forEach(function (child) { collectText(child, parts); });
    }
    if (block) parts.push("\n");
  }
  function cleanText(el) {
    var parts = [];
    collectText(el, parts);
    return parts.join(" ")
      .replace(/[ \t\u00a0]+/g, " ")
      .replace(/ *\n+ */g, "\n")
      .split("\n").map(function (line) { return line.trim(); })
      .filter(Boolean)
      .map(function (line) {
        return /[.!?؟۔:؛;،,]$/.test(line) ? line : line + ".";
      })
      .join(" ")
      .trim();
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
    "tarik", "majed", "hossam", "hamdi", "naif", "saeed", "khalid",
    // Hebrew male voices
    "asaf", "avri", "uri", "daniel hebrew", "yossi", "moshe",
    // English male voices
    "david", "guy", "christopher", "eric", "ryan", "brian", "matthew",
    "daniel", "george", "arthur", "thomas", "james", "william", "andrew",
    "aaron", "fred", "alex", "tom", "oliver", "liam", "noah", "ethan",
    "male", "man", "grandpa", "eddy", "reed", "rocko", "bruce", "albert"
  ];
  var FEMALE_NAMES = [
    "zira", "samantha", "victoria", "karen", "moira", "tessa", "fiona",
    "veena", "aria", "jenny", "michelle", "ana", "emma", "joanna", "salli",
    "kendra", "kimberly", "amy", "nicole", "catherine", "susan", "linda",
    "heera", "kalpana", "swara", "mariam", "layla", "amira", "salma",
    "hoda", "rania", "fatima", "zeina", "aisha", "noura", "carmit", "hila",
    "female", "woman", "sana", "dina", "reem", "rana", "lama", "nour",
    "tamar", "noa", "shira", "yael", "libby", "sonia", "natasha", "clara",
    // Apple Arabic female voice is "Laila" (not "Layla") — missing it made
    // iPhones look as if they had no Arabic female voice at all.
    "laila", "zariyah", "mouna", "amina", "sanaa", "nora", "huda",
    "ava", "allison", "serena", "kathy", "nicky", "martha", "grandma",
    "sandy", "shelley", "flo", "galit", "michal", "ronit", "osnat",
    // More female Arabic voices (Apple Arabic-World / Microsoft neural),
    // incl. Arabic-script names as some devices report them localized.
    "maryam", "amal", "iman", "farah", "asmaa", "hana", "noorah",
    "amany", "aysha", "ghizlane", "abrar", "layan", "loubna", "zeena",
    // Chrome's default English voice is female but carries no woman's
    // name; without this exact known name English narration refused
    // on ordinary Chrome. Unnamed voices of unknown gender stay out.
    "google us english",
    "ليلى", "مريم", "أميرة", "سلمى", "هدى", "رانيا", "فاطمة", "زينة",
    "عائشة", "نورة", "أمل", "إيمان", "فرح", "أسماء"
  ];
  // Female Arabic names strong enough to accept a voice whose lang tag
  // is missing/odd (Safari sometimes reports ar-001 or no lang at all).
  var AR_FEMALE_NAMES = ["laila", "layla", "mariam", "maryam", "amira",
    "salma", "hoda", "huda", "rania", "fatima", "zeina", "zeena", "aisha",
    "aysha", "noura", "noorah", "zariyah", "mouna", "amina", "sana",
    "sanaa", "dina", "reem", "rana", "lama", "nour", "amal", "iman",
    "farah", "asmaa", "hana", "amany", "ليلى", "مريم"];
  function nameOf(v) {
    return ((v.name || "") + " " + (v.voiceURI || "")).toLowerCase()
      .replace(/[_-]+/g, " ");
  }
  function hasName(name, list) {
    return list.some(function (n) {
      return new RegExp("(^|[^a-z])" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z]|$)").test(name);
    });
  }
  function pickVoice() {
    var L = lang();
    var voices = synth.getVoices().filter(function (v) {
      var vl = (v.lang || "").toLowerCase().replace(/_/g, "-");
      if (vl.startsWith(L)) return true; // ar-SA, ar-001, he-IL, en-US…
      // Safari can report a downloaded female Arabic voice with a
      // missing/odd lang tag; accept it by its known female name only.
      return L === "ar" && !vl && hasName(nameOf(v), AR_FEMALE_NAMES);
    });
    if (!voices.length) return null;
    function score(v) {
      var name = nameOf(v);
      var s = 0;
      if (hasName(name, FEMALE_NAMES)) s += 100;
      if (hasName(name, MALE_NAMES)) s -= 100;
      // Natural / neural engines sound closest to a real person.
      if (/natural|neural|premium|enhanced|wavenet|studio/.test(name)) s += 40;
      if (v.localService) s += 5;
      if ((v.lang || "").toLowerCase().replace(/_/g, "-") === LANGS[L].toLowerCase()) s += 10;
      if (L === "ar" && hasName(name, AR_FEMALE_NAMES)) s += 20;
      return s;
    }
    var female = voices.filter(function (v) {
      var name = nameOf(v);
      return hasName(name, FEMALE_NAMES) && !hasName(name, MALE_NAMES);
    });
    if (!female.length) return null; // no male fallback, ever
    return female.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  }
  // iOS Safari: getVoices() is often empty on first call. Wait briefly for
  // voiceschanged before deciding no female voice exists.
  function pickVoiceAsync() {
    return new Promise(function (resolve) {
      var v = pickVoice();
      if (v) return resolve(v);
      // Voices (especially a downloaded/cloud female Arabic voice) can
      // arrive seconds late on iOS; wait up to ~3s, and wake instantly
      // on voiceschanged, instead of giving up on the first list.
      var done = false;
      function finish(val) {
        if (done) return; done = true;
        clearInterval(timer);
        if (synth.removeEventListener)
          synth.removeEventListener("voiceschanged", onChange);
        resolve(val);
      }
      function onChange() { var nv = pickVoice(); if (nv) finish(nv); }
      if (synth.addEventListener)
        synth.addEventListener("voiceschanged", onChange);
      var tries = 0;
      var timer = setInterval(function () {
        v = pickVoice();
        tries += 1;
        if (v || tries >= 30) finish(v);
      }, 100);
    });
  }
  // Voices often load asynchronously; refresh labels once they arrive.
  if (synth.addEventListener) synth.addEventListener("voiceschanged", refresh);

  // --- Soft piano bed ------------------------------------------------------
  // Original calm progression (Cmaj9 – Am7 – Fmaj7 – G6), slow arpeggios,
  // synthesized with a warm piano-like decay. Master level is deliberately
  // low so it sits behind the voice (ducking), never over it.
  var PIANO_LEVEL = 0.03; // very quiet under speech
  var CHORDS = [
    [48, 55, 59, 62, 64], // Cmaj9
    [45, 52, 55, 59, 60], // Am7
    [41, 48, 52, 57, 59], // Fmaj7
    [43, 50, 55, 59, 64]  // G6
  ];
  var pianoOn = true; try { pianoOn = localStorage.getItem("sally-listen-piano") !== "0"; } catch (e) {} // Sally's default: piano behind the voice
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
    if (actx.state === "suspended") actx.resume();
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

  // --- Speech --------------------------------------------------------------
  var current = null; // { bar, token, mode: "embedded" | "device" }
  var audioEl = null, audioUrl = null; // embedded Arabic recording
  var generation = 0; // invalidates callbacks from stopped speech
  var rate = 1.2; try { rate = parseFloat(localStorage.getItem("sally-listen-rate")) || 1.2; } catch (e) {} // Sally: default a little faster, user can change it (remembered)

  document.addEventListener("sally-audio-start", function (e) {
    if (e.detail !== "narration" && current) stopAll();
  });
  window.SallyListen = { stop: function () { if (current) stopAll(); } };
  function stopAll() {
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration");
    generation += 1;
    // cancel() immediately before speak() can silently drop the new
    // utterance on iOS; only cancel when something is actually queued.
    if (synth.speaking || synth.pending ||
        synth.paused) synth.cancel();
    if (audioEl) { audioEl.pause(); audioEl.removeAttribute("src"); audioEl = null; }
    if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
    stopPiano(); // piano stops in sync with the voice, always
    current = null;
    refresh();
  }
  function isPaused() {
    return current && current.mode === "embedded"
      ? !!(audioEl && audioEl.paused) : !!synth.paused;
  }
  function refresh() {
    document.querySelectorAll(".listen-bar").forEach(function (bar) {
      var active = current && current.bar === bar;
      var titleEl2 = bar.parentElement &&
        bar.parentElement.querySelector(":scope > .section-head h2, :scope > h2, :scope > h3, h2, h3");
      var title = titleEl2 ? titleEl2.textContent.trim().slice(0, 80) : (bar.dataset.listenTitle || "");
      var suffix = title ? ": " + title : "";
      bar.querySelector("[data-listen-play]").textContent = "🔊 " + LABELS[lang()].listen;
      bar.querySelector("[data-listen-play]").setAttribute("aria-label", LABELS[lang()].listen + suffix);
      bar.querySelector("[data-listen-stop]").setAttribute("aria-label", LABELS[lang()].stop + suffix);
      var p = bar.querySelector("[data-listen-pause]");
      p.textContent = (active && isPaused() ? "▶ " + LABELS[lang()].resume : "⏸ " + LABELS[lang()].pause);
      p.setAttribute("aria-label", p.textContent.replace(/^[▶⏸] /, "") + suffix);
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
    // Sentence/clause-sized chunks with natural pauses sound far more human
    // than one long utterance, and avoid device cut-offs on long sections.
    // Chunking only splits the exact text; it never drops or adds words.
    // Arabic chunks are shorter: long Arabic utterances stall on iOS.
    var MAX = lang() === "ar" ? 140 : 220;
    // Protect decimal points (450.5, 1.2×) so a number is never read
    // as two sentences; restored in every chunk below.
    var guarded = text.replace(/(\d)\.(\d)/g, "$1\u0001$2");
    var parts = guarded.match(/[^.!?؟۔\n]+[.!?؟۔]?/g) || [guarded];
    var chunks = [], buf = "";
    function pushBuf() { if (buf) { chunks.push(buf); buf = ""; } }
    parts.forEach(function (part) {
      var s = part.trim();
      if (!s) return;
      while (s.length > MAX) {
        var cut = Math.max(s.lastIndexOf("،", MAX), s.lastIndexOf(",", MAX),
          s.lastIndexOf("؛", MAX), s.lastIndexOf(";", MAX),
          s.lastIndexOf(":", MAX), s.lastIndexOf(" ", MAX));
        // Never split a word in two: exact reading means every word
        // is spoken whole. With no boundary at all, keep the whole
        // long word as one chunk instead of cutting it at MAX.
        if (cut < 60) cut = s.lastIndexOf(" ", MAX);
        if (cut < 1) break;
        var head = s.slice(0, cut + 1).trim();
        if ((buf + " " + head).length > MAX + 20 && buf) pushBuf();
        buf = buf ? buf + " " + head : head;
        pushBuf();
        s = s.slice(cut + 1).trim();
      }
      if ((buf + " " + s).length > MAX && buf) pushBuf();
      buf = buf ? buf + " " + s : s;
    });
    pushBuf();
    return chunks.map(function (c) { return c.replace(/\u0001/g, "."); });
  }

  // --- Embedded female Arabic recordings -----------------------------------
  // One recording per listen section, reading its exact written Arabic
  // text, generated ahead of time so no visitor's phone voice matters.
  // Matched by a hash of the exact text at click time on every page:
  // never read outdated wording. If the visible text has changed (or a
  // closed answer was opened), say the recording is being updated
  // instead of playing words that are no longer on screen. Audio files
  // are base64 text assets, like the
  // Bach recording, because binary files cannot travel in a snapshot.
  var manifestPromise = null;
  function pageName() {
    var name = location.pathname.split("/").pop();
    return name && /\.html$/.test(name) ? name : "index.html";
  }
  function textHash(text) { // FNV-1a over UTF-8, same as the generator
    var bytes = new TextEncoder().encode(text), h = 0x811c9dc5;
    for (var i = 0; i < bytes.length; i++) {
      h ^= bytes[i]; h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function loadManifest() {
    if (!manifestPromise) {
      manifestPromise = fetch("assets/audio/narration-ar/manifest.json")
        .then(function (r) { if (!r.ok) throw new Error("manifest"); return r.json(); })
        .catch(function (e) { manifestPromise = null; throw e; });
    }
    return manifestPromise;
  }
  function findEmbeddedEntry(entries, hash, length, index, exactOnly) {
    var lengths = Array.isArray(length) ? length : [length];
    var entry = entries.find(function (e) {
      return e.h === hash && lengths.indexOf(e.n) >= 0;
    });
    return entry || (exactOnly ? null : entries[index]) || null;
  }
  function speakEmbedded(bar, text, token) {
    var st = bar.querySelector("[data-listen-status]");
    if (st) st.textContent = LABELS.ar.preparing;
    function fail(error) {
      if (!current || current.token !== token) return;
      current = null; stopPiano(0.6);
      if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration");
      if (st) st.textContent = error && error.message === "narration-needs-update"
        ? "التسجيل الصوتي لهذا الجزء قيد التحديث، لأن النص على الشاشة تغيّر بعد فتح جزء منه. لن نشغّل تسجيلًا لا يطابق النص تمامًا. يرجى إغلاق الجزء المفتوح والمحاولة مرة أخرى، أو قراءة النص المكتوب الآن."
        : LABELS.ar.noVoice;
      refresh();
    }
    loadManifest().then(function (manifest) {
      var entries = manifest[pageName()] || [];
      var hash = textHash(text);
      // Exact match is mandatory everywhere (Sally: read exactly what
      // is written). The length may be stored in code points while
      // text.length counts UTF-16 units, so accept either for the
      // same exact hash.
      var exactOnly = true;
      var entry = findEmbeddedEntry(entries, hash,
        [text.length, [...text].length],
        Number(bar.getAttribute("data-narration-index")), exactOnly);
      if (!entry && exactOnly) throw new Error("narration-needs-update");
      if (!entry) throw new Error("no recording for section");
      var base = "assets/audio/narration-ar/" + entry.f + ".mp3.b64";
      if (!entry.parts) {
        return fetch(base).then(function (r) {
          if (!r.ok) throw new Error("audio fetch");
          return r.text();
        });
      }
      // Large section recordings ship in parts; fetch them in
      // parallel (order preserved) instead of one after another.
      var partNums = [];
      for (var p = 1; p <= entry.parts; p++) partNums.push(p);
      return Promise.all(partNums.map(function (part) {
        return fetch(base + ".p" + part).then(function (r) {
          if (!r.ok) throw new Error("audio fetch");
          return r.text();
        }).then(function (t) { return t.trim(); });
      })).then(function (parts) { return parts.join(""); });
    }).then(function (b64) {
      if (!current || current.token !== token) return;
      var bin = atob(b64.replace(/\s/g, ""));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      audioUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      audioEl = new Audio(audioUrl);
      audioEl.playbackRate = rate;
      if ("preservesPitch" in audioEl) audioEl.preservesPitch = true;
      audioEl.onended = function () {
        if (!current || current.token !== token) return;
        current = null;
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration");
        stopPiano(1.4);
        if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
        audioEl = null;
        refresh();
      };
      audioEl.onerror = fail;
      if (current.loadingPaused) { if (st) st.textContent = LABELS.ar.preparing; refresh(); return; }
      if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("narration");
      var played = audioEl.play();
      if (played && played.catch) played.catch(fail);
      if (st) st.textContent = "";
      refresh();
    }).catch(fail);
  }
  function speak(bar, text, el) {
    document.dispatchEvent(new CustomEvent("sally-audio-start", { detail: "narration" }));
    stopAll();
    // Read the text as it stands at click time (language/dynamic content).
    if (el) text = cleanText(el);
    if (!text) return;
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("narration");
    var token = ++generation;
    current = { bar: bar, token: token,
      mode: lang() === "ar" ? "embedded" : "device" };
    var st = bar.querySelector("[data-listen-status]");
    if (st) st.textContent = "";
    startPiano(); // soft piano fades in behind the voice
    refresh();
    if (current.mode === "embedded") { speakEmbedded(bar, text, token); return; }
    var immediateVoice = pickVoice();
    var begin = function (voice) {
      if (!current || current.token !== token) return;
      if (!voice) { // never a male voice, never a summary recording
        current = null; stopPiano(0.6);
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration");
        if (st) st.textContent = LABELS[lang()].noVoice;
        refresh(); return;
      }
      var chunks = sentences(text);
      var idx = 0;
      (function next() {
        if (!current || current.token !== token) return;
        if (idx >= chunks.length) {
          current = null;
          if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration");
          stopPiano(1.4); // gentle fade as the reading ends
          refresh(); return;
        }
        var chunkText = chunks[idx];
        idx += 1;
        var retried = false, started = false;
        (function utter() {
          var u = new SpeechSynthesisUtterance(chunkText);
          u.lang = voice.lang || LANGS[lang()];
          u.rate = rate;
          u.pitch = 0.95; // calm, warm, respectful delivery
          u.volume = 1;
          u.voice = voice;
          u.onstart = function () { started = true; if (st) st.textContent = ""; };
          u.onend = next;
          u.onerror = function (e) {
            if (!current || current.token !== token) return;
            next(); // never freeze narration/piano/hold on an error
          };
          synth.speak(u);
          // Watchdog: iOS can silently drop an utterance (no start, no
          // end, piano playing alone). Retry the same chunk once.
          setTimeout(function () {
            if (!current || current.token !== token || started || retried) return;
            if (synth.speaking || synth.pending) return;
            retried = true;
            utter();
          }, 1400);
        })();
      })();
    };
    if (immediateVoice) begin(immediateVoice);
    else {
      if (st) st.textContent = LABELS[lang()].preparing;
      pickVoiceAsync().then(function (voice) {
        if (current && current.token === token && current.loadingPaused) {
          current.pendingBegin = function () { begin(voice); };
          return;
        }
        begin(voice);
      });
    }
  }

  // Pre-warm the voice list early and on every tap, so a downloaded
  // female Arabic voice is already known when «استمع» is pressed.
  try { synth.getVoices(); } catch (e) {}
  document.addEventListener("pointerdown", function () {
    try { synth.getVoices(); } catch (e) {}
  }, { capture: true });
  // Admin holds student details: no read-aloud bars there.
  if (/admin\.html$/.test(location.pathname)) return;
  var targets = document.querySelectorAll("main section, main article.lesson, main .knowledge-card");
  var seen = new Set();
  targets.forEach(function (el, targetIndex) {
    if (seen.has(el) || el.querySelector(":scope > .listen-bar")) return;
    if ((el.textContent || "").trim().length < 80) return;
    seen.add(el);
    var bar = document.createElement("div");
    bar.className = "listen-bar";
    bar.setAttribute("data-narration-index", String(targetIndex));
    var titleEl = el.querySelector(":scope > .section-head h2, :scope > h2, :scope > h3, h2, h3");
    bar.dataset.listenTitle = titleEl ? titleEl.textContent.trim().slice(0, 80) : "";
    bar.innerHTML = '<button type="button" class="btn btn-ghost listen-btn" data-listen-play></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-pause disabled></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-stop disabled></button>' +
      '<button type="button" class="btn btn-ghost listen-btn" data-listen-piano aria-pressed="true"></button>' +
      '<label class="listen-speed"><span data-listen-speed-label></span> ' +
      '<select data-listen-speed><option value="0.75">0.75×</option><option value="1">1×</option>' +
      '<option value="1.2" selected>1.2×</option><option value="1.5">1.5×</option></select></label>' +
      '<span class="listen-status" data-listen-status aria-live="polite"></span>';
    var head = el.querySelector(":scope > .section-head, :scope > h2, :scope > h3");
    if (head && head.parentNode === el) head.after(bar); else el.prepend(bar);
    bar.querySelector("[data-listen-play]").addEventListener("click", function () { speak(bar, cleanText(el), el); });
    bar.querySelector("[data-listen-pause]").addEventListener("click", function () {
      if (current && current.bar === bar && !audioEl && !synth.speaking && !synth.pending) {
        current.loadingPaused = !current.loadingPaused;
        if (current.loadingPaused) { pausePiano(); if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration"); }
        else if (current.pendingBegin) { var begin = current.pendingBegin; current.pendingBegin = null; if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("narration"); begin(); }
        else if (current.mode === "embedded") {
          if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("narration");
          if (pianoOn && !pianoPlaying) startPiano(); else resumePiano();
          if (audioEl && audioEl.paused) audioEl.play();
        }
        refresh(); return;
      }
      if (current && current.mode === "embedded" && audioEl) {
        if (audioEl.paused) {
          if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("narration");
          audioEl.play();
          if (pianoOn && !pianoPlaying) startPiano(); else resumePiano();
        } else { audioEl.pause(); pausePiano();
          if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration"); }
        refresh(); return;
      }
      if (synth.paused) {
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("narration");
        synth.resume();
        if (pianoOn && !pianoPlaying) startPiano(); else resumePiano();
      }
      else { synth.pause(); pausePiano();
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("narration"); }
      refresh();
    });
    bar.querySelector("[data-listen-stop]").addEventListener("click", stopAll);
    bar.querySelector("[data-listen-piano]").addEventListener("click", function () {
      pianoOn = !pianoOn; try { localStorage.setItem("sally-listen-piano", pianoOn ? "1" : "0"); } catch (e) {} // one shared toggle state across every listen bar
      if (!pianoOn) stopPiano(0.4);
      else if (current && !isPaused()) startPiano();
      refresh();
    });
    bar.querySelector("[data-listen-speed]").addEventListener("change", function (e) {
      rate = parseFloat(e.target.value) || 1.2; try { localStorage.setItem("sally-listen-rate", String(rate)); } catch (e) {} refresh();
      if (current && current.bar === bar && current.mode === "embedded" && audioEl)
        audioEl.playbackRate = rate; // recording: speed without restarting
      // Paused narration stays paused: changing speed must not
      // restart the reading from the beginning on its own.
      else if (current && current.bar === bar && !isPaused() && !current.loadingPaused)
        speak(bar, cleanText(el), el);
    });
  });
  // Language switch stops narration + piano together (text is re-rendered).
  new MutationObserver(function () { if (current) stopAll(); else refresh(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && current && !isPaused()) {
      if (current.mode === "embedded" && audioEl) audioEl.pause(); else synth.pause();
      pausePiano();
      // Keep the Bach hold while hidden-paused, or the background
      // recording would start playing in the hidden tab.
      refresh();
    }
  });
  refresh();
})();
