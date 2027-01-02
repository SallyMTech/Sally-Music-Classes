// Sally Music Classes — harmony page: audible worked examples (Web Audio,
// synthesized tones only, after a user gesture) and explained practice.
// Explanations stay visible before practice and after answering.
import { HARMONY_LEVELS, emptyHarmonyProgress, applyHarmonyAnswer, nextHarmonyQuestion, explainHarmonyAnswer } from "./harmony-logic.mjs";
(function () {
  var ctx = null, master = null, active = [], playingBtn = null, playTimer = null, stepTimers = [], playToken = 0;
  // Stay-in-place (Sally, 2026-12-31: answering made the page
  // "disappear" in ALL games). Feedback/score/summary mutations change
  // height around the tapped button and iOS Safari has no scroll
  // anchoring, so pin the tapped element's viewport top across them.
  function keepPlace(el, fn) {
    if (!el || !el.getBoundingClientRect || !el.isConnected) { fn(); return; }
    var top = el.getBoundingClientRect().top; fn();
    var fix = function () {
      if (!el.isConnected) return;
      var d = el.getBoundingClientRect().top - top;
      if (Math.abs(d) > 1) scrollInstant(el, d);
    };
    fix(); requestAnimationFrame(fix); setTimeout(fix, 80);
  }
  // Inside the lesson modal the scroll container is the modal card,
  // never the window behind it.
  function scrollInstant(el, d) {
    var card = el && el.closest ? el.closest(".harmony-modal-card") : null;
    if (card) { card.scrollTop += d; return; }
    var root = document.documentElement, old = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto"; window.scrollBy(0, d);
    root.style.scrollBehavior = old;
  }
  function revealIfNeeded(el) {
    if (!el || !el.isConnected) return;
    var card = el.closest ? el.closest(".harmony-modal-card") : null;
    var r = el.getBoundingClientRect();
    if (card) {
      var cr = card.getBoundingClientRect();
      if (r.bottom > cr.bottom - 16) card.scrollTop += r.bottom - (cr.bottom - 16);
      else if (r.top < cr.top + 16) card.scrollTop += r.top - (cr.top + 16);
      return;
    }
    if (r.bottom > window.innerHeight - 120)
      scrollInstant(el, r.bottom - (window.innerHeight - 120));
    else if (r.top < 140) scrollInstant(el, r.top - 140);
  }
  function focusNoScroll(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
  }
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
    var ac = audio();
    var freq = 440 * Math.pow(2, (midi - 69) / 12);
    // Piano-like envelope: quick attack, settle to a sustain plateau so a
    // tied/common tone stays clearly audible through the next chord, and
    // release only in the last moment. A quiet second harmonic keeps low
    // bass roots audible on a phone speaker.
    [[freq, level], [freq * 2, level * 0.16]].forEach(function (part) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle";
      o.frequency.value = part[0];
      var peak = part[1], sustain = peak * 0.55;
      var settle = start + Math.min(0.35, dur * 0.4);
      var release = start + Math.max(dur - 0.13, dur * 0.6);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(peak, start + 0.03);
      g.gain.exponentialRampToValueAtTime(sustain, settle);
      g.gain.setValueAtTime(sustain, release);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(master);
      o.start(start); o.stop(start + dur + 0.05);
      active.push(o);
      o.onended = function () { active = active.filter(function (n) { return n !== o; }); };
    });
  }
  function stopPlayback() {
    playToken++;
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
    if (e.detail !== "harmony") { stopPlayback();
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
    var ac = audio();
    // On iOS the context may still be suspended on first tap; schedule
    // only after resume() settles, or highlights would run ahead of sound.
    playingBtn = btn; btn.classList.add("is-playing"); btn.setAttribute("aria-pressed","true");
    var token = ++playToken;
    var begun = false;
    var begin = function () {
      if (begun || token !== playToken) return;
      begun = true;
      scheduleGroups(groups, btn, stepMs, opts);
    };
    if (ac.state === "suspended" && ac.resume) {
      ac.resume().then(begin, begin);
      setTimeout(begin, 350); // never leave a tap silent if resume stalls
    } else begin();
  }
  // Column durations in beats: every column is one beat except the
  // final chord, which fills the rest of its bar (half/dotted-half/
  // whole note) so no example ends with an incomplete bar now that a
  // time signature is shown. Notation and audio share this, so the
  // hollow final notehead is heard held for exactly as long as drawn.
  function columnDurations(count, timeSig, pickup) {
    var time = /^\d+\/\d+$/.test(timeSig || "") ? timeSig
      : count <= 2 ? "2/4" : count === 3 ? "3/4" : "4/4";
    var beats = Number(time.split("/")[0]);
    var durs = [];
    for (var i = 0; i < count; i++) durs.push(1);
    var afterPickup = count - (pickup || 0);
    if (afterPickup > 0) {
      var rem = afterPickup % beats;
      if (rem !== 0) durs[count - 1] = beats - rem + 1;
      else if (count === 1) durs[0] = beats;
    }
    return { time: time, beats: beats, den: Number(time.split("/")[1]) || 4, durs: durs };
  }
  function scheduleGroups(groups, btn, stepMs, opts) {
    opts = opts || {};
    var cd = columnDurations(groups.length, opts.time, opts.pickup || 0);
    var starts = [], acc = 0;
    cd.durs.forEach(function (d) { starts.push(acc); acc += d; });
    var t = audio().currentTime + 0.05;
    // A voice that holds the same pitch into the next chord is tied in
    // the notation, so it is sustained in the sound too, not re-struck.
    groups.forEach(function (group, i) {
      var level = 0.16 / Math.sqrt(Math.max(1, group.length));
      group.forEach(function (n, v) {
        if (i > 0 && groups[i - 1][v] === n) return; // tied: hold
        var holdBeats = cd.durs[i], hold = 1;
        while (i + hold < groups.length && groups[i + hold][v] === n) {
          holdBeats += cd.durs[i + hold]; hold++;
        }
        tone(n, t + starts[i] * stepMs / 1000,
          (holdBeats * stepMs - stepMs * 0.06) / 1000, level);
      });
      if (opts.onStep) stepTimers.push(setTimeout(function () { opts.onStep(i); }, 50 + starts[i] * stepMs));
    });
    playingBtn = btn;
    btn.classList.add("is-playing");
    btn.setAttribute("aria-pressed", "true");
    playTimer = setTimeout(function () { stopPlayback();
      if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony");
    }, acc * stepMs + 150);
  }
  function lang() {
    return ["en", "he"].includes(document.documentElement.lang)
      ? document.documentElement.lang : "ar";
  }

  // --- Notation for every listening example (Sally, 2026-12-24: all
  // examples with notation, including listening examples). The staff is
  // drawn from the exact pitches the button plays, so what is seen is
  // what is heard; the column being heard lights up in time. Spelling
  // defaults to sharps; data-spell="51:Eb,56:Ab" overrides enharmonics
  // where the lesson needs flats. SVG text is skipped by Listen, so the
  // Arabic exact-text recordings are unaffected.
  var SHARP_SPELL = [["C",""],["C","♯"],["D",""],["D","♯"],["E",""],["F",""],
    ["F","♯"],["G",""],["G","♯"],["A",""],["A","♯"],["B",""]];
  var LETTER_IDX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  var currentKeySigns = [];
  function spellNote(midi, overrides, col) {
    // Per-column spelling (data-spell="3:68:Ab;4:68:G#") wins over the
    // whole-example spelling, so an enharmonic respelling mid-example
    // (lesson 16) is drawn exactly as the text describes it.
    var o = overrides && (overrides[col + ":" + midi] || overrides[midi]);
    if (o) return { letter: o[0], acc: o.slice(1) === "b" ? "♭" : o.slice(1) === "#" ? "♯" : o.slice(1) === "n" ? "♮" : "",
      octave: Math.round((midi - ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[o[0]] +
        (o.slice(1) === "b" ? -1 : o.slice(1) === "#" ? 1 : 0))) / 12) - 1 };
    var pc = ((midi % 12) + 12) % 12;
    // Flat keys spell black keys as flats (B♭/E♭, never A♯/D♯ in a
    // flat key signature) — Gould, Behind Bars: spelling follows key.
    var FLAT_SPELL = [["C",""],["D","♭"],["D",""],["E","♭"],["E",""],["F",""],
      ["G","♭"],["G",""],["A","♭"],["A",""],["B","♭"],["B",""]];
    var useFlat = currentKeySigns.some(function (k) { return k[1] === "b"; });
    var s = useFlat ? FLAT_SPELL[pc] : SHARP_SPELL[pc];
    var oct = Math.floor(midi / 12) - 1;
    if (useFlat && s[1] === "♭" && s[0] === "C") oct += 1;
    return { letter: s[0], acc: s[1], octave: oct };
  }
  function parseSpell(attr) {
    var map = {};
    (attr || "").split(/[;,]/).forEach(function (part) {
      var bits = part.trim().split(":");
      if (bits.length === 2) map[Number(bits[0])] = bits[1];
      else if (bits.length === 3) map[Number(bits[0]) + ":" + Number(bits[1])] = bits[2];
    });
    return map;
  }
  function notationSVG(groups, overrides, keySig, timeSig, opts) {
    opts = opts || {};
    // SATB examples (4 voices written soprano-first) keep each voice on its
    // own staff: soprano/alto in treble, tenor/bass in bass, even when a
    // voice crosses middle C. Other examples use piano grand-staff split.
    var satb = groups.length > 0 && groups.every(function (g) {
      return g.length === 4 && g[0] >= g[3];
    });
    var colW = groups.length > 5 ? 74 : 94;
    // Key signature signs (data-key="Bb" or "Bb,Eb,Ab") sit right after
    // the clef, before the first note; extra signs push the notes right.
    var keySigns = (keySig || "").split(",").map(function (s) { return s.trim(); })
      .filter(Boolean);
    currentKeySigns = keySigns;
    // Time signature (Sally, 2026-12-25): written at the start of the
    // staff, after the clef and after the key signature, before the
    // first note — top number over bottom number, in both staves.
    // data-time="3/4" where the lesson counts in three; otherwise a
    // two-chord example is one 2/4 bar, three chords one 3/4 bar, and
    // longer progressions are counted in 4/4 (each column one beat).
    var cd = columnDurations(groups.length, timeSig, opts.pickup || 0);
    var time = cd.time;
    var beatsPerBar = cd.beats;
    var pickup = opts.pickup || 0;
    // Optional mid-example key change (lesson 16: C minor -> A minor):
    // cancelling naturals / new signs are drawn before that column and
    // later columns shift right to clear them.
    var keyChange = opts.keyChange || null; // {at, signs:[...]}
    var changeW = keyChange ? (keySigns.length + keyChange.signs.length) * 13 + 30 : 0;
    var timeX = 84 + keySigns.length * 13;
    var startX = timeX + 44;
    function colX(i) { return startX + i * colW + (keyChange && i >= keyChange.at ? changeW : 0); }
    var width = colX(groups.length - 1) + colW / 2 + 34;
    var height = 206;
    // One continuous diatonic geometry for both staves: middle C (d=28)
    // sits on its ledger line between the staves, so B3 and C4 are one
    // step apart on the page, exactly as they sound.
    function yFor(d) { return 217 - d * 4.5; }
    var NOTA = {
      ar: { staff: "نوتة على المدرج: ", key: "دليل السلّم (Key Signature) ", none: "بدون بيمول أو دييز. ",
        time: "الوحدة الزمنية (Time Signature) " },
      en: { staff: "Staff notation: ", key: "Key signature ", none: "No sharps or flats. ",
        time: "Time signature " },
      he: { staff: "תווים על החמשה: ", key: "סימן הסולם (Key Signature) ", none: "בלי במולים או דיאזים. ",
        time: "סימן המשקל (Time Signature) " }
    }[lang()];
    var out = ['<svg viewBox="0 0 ' + width + ' ' + height + '" style="width:' + width +
      'px;max-width:100%" role="img" lang="' + lang() + '" aria-label="' + NOTA.staff +
      (keySigns.length ? NOTA.key + keySigns.map(function (k) {
        return k[0] + (k[1] === "b" ? "♭" : "♯"); }).join(" ") + ". " : NOTA.none) +
      NOTA.time + time + ". " +
      groups.map(function (g, gi) { return g.map(function (m) { var n = spellNote(m, overrides, gi);
        return n.letter + n.acc + n.octave; }).join(" "); }).join(" | ") + '">'];
    out.push('<rect x="4" y="4" width="' + (width - 8) + '" height="' + (height - 8) + '" rx="14" fill="#fffdf7"/>');
    groups.forEach(function (g, i) {
      var x = colX(i);
      out.push('<rect class="notation-column" data-step="' + i + '" x="' + (x - colW / 2 + 4) +
        '" y="14" width="' + (colW - 8) + '" height="164" rx="12"/>');
    });
    [30, 32, 34, 36, 38, 18, 20, 22, 24, 26].forEach(function (d) {
      out.push('<line x1="34" x2="' + (width - 22) + '" y1="' + yFor(d) + '" y2="' + yFor(d) + '" class="notation-line"/>');
    });
    out.push('<line x1="34" x2="34" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-bar"/>');
    // Grand-staff brace (Gould: brace joins the two staves).
    out.push('<path d="M30 ' + yFor(38) + ' C18 ' + (yFor(38)+18) + ', 26 ' + (yFor(28)-8) + ', 14 ' + yFor(28) +
      ' C26 ' + (yFor(28)+8) + ', 18 ' + (yFor(18)-18) + ', 30 ' + yFor(18) +
      '" fill="none" class="notation-brace"/>');
    // Barlines group the beats by the time signature (every 4 beats
    // in 4/4, every 3 in 3/4), then a final double bar.
    for (var b = 0; b < groups.length - 1; b++) {
      var inBar = b + 1 - pickup;
      if (inBar < 0 || (inBar !== 0 && inBar % beatsPerBar !== 0)) continue;
      var bx = (colX(b) + colX(b + 1)) / 2;
      out.push('<line x1="' + bx + '" x2="' + bx + '" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-line"/>');
    }
    out.push('<line x1="' + (width - 31) + '" x2="' + (width - 31) + '" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-line"/>');
    out.push('<rect x="' + (width - 27) + '" y="' + yFor(38) + '" width="5" height="' + (yFor(18)-yFor(38)) + '" class="notation-final-bar"/>');
    out.push('<text x="40" y="84" font-size="44" class="notation-clef example-clef">𝄞</text>');
    out.push('<text x="42" y="130" font-size="40" class="notation-clef bass example-clef-bass">𝄢</text>');
    // Key signature (data-key="Bb", "F#" or "Bb,Eb,Ab"): signs are
    // written in the fixed order — flats B♭ E♭ A♭ D♭ G♭ C♭ F♭, sharps
    // F♯ C♯ G♯ D♯ A♯ E♯ B♯ — each on its own line/space in each staff
    // (treble position, then the same letter one octave lower in the
    // bass), right after the clef and before the first note. So F major
    // / D minor show one flat, G major / E minor one sharp, and C minor
    // / E♭ major three flats. Notes the signature alters then carry no
    // accidental of their own; a note that cancels it (B♮ in C minor)
    // carries a natural sign.
    var KEY_POS = {
      "Bb": [34, 20], "Eb": [37, 23], "Ab": [33, 19], "Db": [36, 22],
      "Gb": [32, 18], "Cb": [35, 21], "Fb": [31, 24],
      "F#": [38, 24], "C#": [35, 21], "G#": [39, 25], "D#": [36, 22],
      "A#": [33, 19], "E#": [37, 23], "B#": [34, 20]
    };
    var keyAcc = {};
    keySigns.forEach(function (sign, si) {
      if (!KEY_POS[sign]) return;
      keyAcc[sign[0]] = sign[1] === "b" ? "♭" : "♯";
      KEY_POS[sign].forEach(function (d) {
        out.push('<text x="' + (76 + si * 13) + '" y="' + (yFor(d) + 6) +
          '" font-size="24" class="notation-accidental example-accidental">' +
          keyAcc[sign[0]] + '</text>');
      });
    });
    // Time-signature digits: top number in the upper half of each
    // staff, bottom number in the lower half, right after the key
    // signature signs (or the clef when there are none).
    time.split("/").forEach(function (digit, di) {
      [34, 22].forEach(function (midD) {
        out.push('<text x="' + (timeX + 10) + '" y="' + yFor(midD - di * 4) +
          '" text-anchor="middle" class="notation-time">' + digit + '</text>');
      });
    });
    if (keyChange) {
      // Cancel the old signature with naturals, then write the new
      // signs, in both staves, just before the change column.
      var cx = colX(keyChange.at) - changeW + 6;
      var cancel = keySigns.filter(function (k) { return keyChange.signs.indexOf(k) < 0; });
      cancel.forEach(function (sign, si) {
        KEY_POS[sign].forEach(function (d) {
          out.push('<text x="' + (cx + si * 13) + '" y="' + (yFor(d) + 6) +
            '" font-size="24" class="notation-accidental example-accidental">♮</text>');
        });
      });
      keyChange.signs.forEach(function (sign, si) {
        if (!KEY_POS[sign] || keySigns.indexOf(sign) >= 0) return;
        KEY_POS[sign].forEach(function (d) {
          out.push('<text x="' + (cx + (cancel.length + si) * 13) + '" y="' + (yFor(d) + 6) +
            '" font-size="24" class="notation-accidental example-accidental">' +
            (sign[1] === "b" ? "♭" : "♯") + '</text>');
        });
      });
    }
    var placed = [];
    var accState = {}, accHistory = {}, currentBar = null;
    groups.forEach(function (group, i) {
      var x = colX(i);
      if (keyChange && i === keyChange.at) {
        keyAcc = {};
        keyChange.signs.forEach(function (sign) {
          keyAcc[sign[0]] = sign[1] === "b" ? "♭" : "♯";
        });
        accState = {};
      }
      var barIdx = i < pickup ? -1 : Math.floor((i - pickup) / beatsPerBar);
      if (barIdx !== currentBar) { currentBar = barIdx; accState = {}; }
      if (opts.accents && opts.accents.indexOf(i) >= 0)
        out.push('<text x="' + x + '" y="20" text-anchor="middle" font-size="17" class="notation-accidental">&gt;</text>');
      var notes = group.map(function (midi, v) {
        var n = spellNote(midi, overrides, i);
        var d = n.octave * 7 + LETTER_IDX[n.letter];
        var treble = satb ? v < 2 : midi >= 60;
        return { midi: midi, voice: v, n: n, d: d, treble: treble, x: x, y: yFor(d), dx: 0 };
      });
      placed.push(notes);
      // Displace noteheads a second apart (and same-staff unisons) to
      // opposite sides of the stem so both heads stay readable.
      var byPitch = notes.slice().sort(function (a, b2) { return a.d - b2.d; });
      for (var k = 1; k < byPitch.length; k++) {
        // Only displace seconds on the same staff; cross-staff heads
        // are already separated. Direction follows stem: up-stem
        // upper head right, down-stem lower head left.
        if (byPitch[k].treble !== byPitch[k - 1].treble) continue;
        if (byPitch[k].d - byPitch[k - 1].d <= 1 && byPitch[k].dx === byPitch[k - 1].dx) {
          var stemUp = satb ? byPitch[k].voice % 2 === 0 : byPitch[k].d < (byPitch[k].treble ? 34 : 22);
          if (stemUp) byPitch[k].dx = byPitch[k - 1].dx === 0 ? 14 : 0;
          else byPitch[k - 1].dx = byPitch[k].dx === 0 ? -14 : 0;
        }
      }
      notes.forEach(function (nt) { nt.x += nt.dx; });
      // ledger lines
      notes.forEach(function (nt) {
        var range = nt.treble ? [30, 38] : [18, 26];
        var d;
        for (d = range[0] - 2; d >= nt.d; d -= 2)
          out.push('<line x1="' + (nt.x - 11) + '" x2="' + (nt.x + 11) + '" y1="' + yFor(d) +
            '" y2="' + yFor(d) + '" class="notation-line"/>');
        for (d = range[1] + 2; d <= nt.d; d += 2)
          out.push('<line x1="' + (nt.x - 11) + '" x2="' + (nt.x + 11) + '" y1="' + yFor(d) +
            '" y2="' + yFor(d) + '" class="notation-line"/>');
      });
      var durBeats = cd.durs[i];
      var durQuarters = durBeats * 4 / (cd.den || 4);
      if (durQuarters >= 4) { /* whole note: no stem */ }
      else if (satb) {
        // One stem per voice: soprano/tenor up, alto/bass down.
        notes.forEach(function (nt) {
          var up = nt.voice % 2 === 0;
          var sx = nt.x + (up ? 6.5 : -6.5);
          // Inner voices (alto/tenor) shorter so stems do not plunge
          // into the opposite staff; outer voices a full octave.
          var len = (nt.voice === 1 || nt.voice === 2) ? 23 : 32;
          out.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + nt.y + '" y2="' +
            (up ? nt.y - len : nt.y + len) + '" class="notation-stem"/>');
        });
      } else {
        [true, false].forEach(function (treble) {
          var sub = notes.filter(function (nt) { return nt.treble === treble; });
          if (!sub.length) return;
          var mid = treble ? 34 : 22;
          var far = sub.reduce(function (a, nt) {
            return Math.abs(nt.d - mid) > Math.abs(a.d - mid) ? nt : a;
          }, sub[0]);
          var up = far.d < mid;
          var displaced = sub.some(function (n) { return n.dx > 0; });
          var sx = x + (up ? 6.5 : -6.5);
          var ys = sub.map(function (n) { return n.y; });
          var y1 = up ? Math.max.apply(null, ys) : Math.min.apply(null, ys);
          var y2 = up ? Math.min.apply(null, ys) - 32 : Math.max.apply(null, ys) + 32;
          // Cap stems at the opposite staff middle line.
          if (up) y2 = Math.max(y2, yFor(treble ? 40 : 28));
          else y2 = Math.min(y2, yFor(treble ? 28 : 16));
          out.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + y1 + '" y2="' + y2 + '" class="notation-stem"/>');
        });
      }
      // Accidentals: an accidental carries through its bar, so a
      // return to natural inside the bar MUST show a natural (the
      // staff otherwise reads the wrong pitch); after a barline the
      // sign is written again, and a courtesy natural reminds the
      // student after an earlier alteration in the example.
      var accs = notes.filter(function (nt) {
        var prev = i > 0 ? placed[i - 1][nt.voice] : null;
        var respelled = prev && prev.midi === nt.midi &&
          (prev.n.letter !== nt.n.letter || prev.n.acc !== nt.n.acc);
        var key = nt.n.letter + nt.n.octave;
        var def = keyAcc[nt.n.letter] || "";
        var state = key in accState ? accState[key] : def;
        if (prev && prev.midi === nt.midi && !respelled) return false; // tied: no fresh accidental
        if (respelled) { nt.showAcc = nt.n.acc || "♮"; return true; }
        if (nt.n.acc !== state) { nt.showAcc = nt.n.acc || "♮"; return true; }
        if (nt.n.acc === def && accHistory[key] && accHistory[key] !== def &&
            !(prev && prev.midi === nt.midi)) {
          nt.showAcc = "(" + (def || "♮") + ")"; return true; // courtesy sign
        }
        return false;
      })
        .sort(function (a, b2) { return a.y - b2.y; });
      notes.forEach(function (nt) {
        var key = nt.n.letter + nt.n.octave;
        accState[key] = nt.n.acc;
        if (nt.n.acc !== (keyAcc[nt.n.letter] || "")) accHistory[key] = nt.n.acc;
        else if (accHistory[key]) accHistory[key] = nt.n.acc;
      });
      // Gould accidental order: highest nearest, then lowest,
      // alternating inward; reuse a column when vertical room allows.
      var ordered = [], lo = 0, hi = accs.length - 1;
      while (lo <= hi) { ordered.push(accs[lo++]); if (lo <= hi) ordered.push(accs[hi--]); }
      var colYs = [];
      ordered.forEach(function (nt) {
        var level = 0;
        while (colYs[level] && colYs[level].some(function (y) { return Math.abs(y - nt.y) < 20; })) level++;
        (colYs[level] = colYs[level] || []).push(nt.y);
        out.push('<text x="' + (x - 20 - level * 13) + '" y="' + (nt.y + 6) +
          '" font-size="24" class="notation-accidental example-accidental">' + (nt.showAcc || nt.n.acc) + '</text>');
      });
      notes.forEach(function (nt) {
        out.push('<ellipse cx="' + nt.x + '" cy="' + nt.y + '" rx="6.6" ry="4.3" ' +
          'transform="rotate(-18 ' + nt.x + ' ' + nt.y + ')" class="notation-note' +
          (durQuarters >= 2 ? ' notation-note-open' : '') + '"/>');
        // Augmentation dot: dotted values (3, 1.5, 0.75 quarters);
        // on a line, dot sits in the space above (Gould).
        if ([3, 1.5, 0.75].indexOf(durQuarters) >= 0)
          out.push('<circle cx="' + (nt.x + 13) + '" cy="' + (nt.y - (nt.d % 2 === 0 ? 4.5 : 0)) + '" r="2.1" class="notation-dot"/>');
        // Flags for eighth/sixteenth columns (compound metres).
        if (durQuarters < 1) {
          var fUp = satb ? nt.voice % 2 === 0 : nt.d < (nt.treble ? 34 : 22);
          var fx = nt.x + (fUp ? 6.5 : -6.5), fy = nt.y + (fUp ? -32 : 32);
          out.push('<path d="M' + fx + ' ' + fy + ' q10 4 8 14 q-3 -8 -8 -9" class="notation-flag"/>');
          if (durQuarters < 0.5)
            out.push('<path d="M' + fx + ' ' + (fy + (fUp ? 9 : -9)) + ' q10 4 8 14 q-3 -8 -8 -9" class="notation-flag"/>');
        }
      });
      out.push('<text x="' + x + '" y="196" text-anchor="middle" font-size="12.5" class="notation-note-name">' +
        notes.map(function (nt) { return nt.n.letter + nt.n.acc + nt.n.octave; }).join(" ") + '</text>');
    });
    // Ties for a voice that holds the same pitch into the next chord
    // (common tones and suspensions are held, not re-struck).
    {
      for (var gi = 0; gi < placed.length - 1; gi++) {
        placed[gi].forEach(function (nt, v) {
          var nx = placed[gi + 1][v];
          if (!nx || nx.midi !== nt.midi) return;
          var respelled = nx.n.letter !== nt.n.letter || nx.n.acc !== nt.n.acc;
          if (respelled) return; // enharmonic respelling is not a tie
          // Ties sit opposite the stem (Gould): up-stem voices tie
          // below the notehead, down-stem voices above.
          var dir = satb ? (v % 2 === 0 ? 1 : -1)
            : (nt.d < (nt.treble ? 34 : 22) ? 1 : -1);
          // If the neighbouring voice on that side is within a third,
          // the arc would sit on that voice's pitch level and read as
          // its tie (E→E♭, A→G♯); flip to the free side instead.
          // SATB groups are soprano-first (descending); piano groups
          // ascend, so the neighbour on the arc side is v - dir there.
          var nb = placed[gi][satb ? v + dir : v - dir];
          if (nb && Math.abs(nb.d - nt.d) <= 2) dir = -dir;
          var y1 = nt.y + dir * 6.5, y2 = nx.y + dir * 6.5;
          var mx = (nt.x + nx.x) / 2, my = (y1 + y2) / 2 + dir * 3.5;
          out.push('<path d="M' + (nt.x + 8) + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' +
            (nx.x - 8) + ' ' + y2 + '" fill="none" class="notation-stem"' +
            '/>');
        });
      }
    }
    out.push('</svg>');
    return out.join("");
  }
  function highlightColumn(scope, i) {
    if (!scope) return;
    scope.querySelectorAll(".notation-column").forEach(function (col) {
      var current = Number(col.getAttribute("data-step")) === i;
      col.classList.toggle("is-current", current);
      if (!current) return;
      var scroller = col.closest(".notation-scroll");
      if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
      var bounds = scroller.getBoundingClientRect(), rect = col.getBoundingClientRect();
      // Scroll horizontally within the score only, never the whole page.
      if (rect.left < bounds.left) scroller.scrollLeft += rect.left - bounds.left - 14;
      else if (rect.right > bounds.right) scroller.scrollLeft += rect.right - bounds.right + 14;
    });
  }
  function notationOpts(btn) {
    var opts = {};
    var pickup = Number(btn.getAttribute("data-pickup"));
    if (pickup > 0) opts.pickup = pickup;
    var kc = btn.getAttribute("data-key-change");
    if (kc) {
      var bits = kc.split(":");
      opts.keyChange = { at: Number(bits[0]),
        signs: (bits[1] || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean) };
    }
    var acc = btn.getAttribute("data-accents");
    if (acc) opts.accents = acc.split(",").map(Number);
    return opts;
  }
  var SCROLL_LABEL = { ar: "نوتة المثال — مرّروا أفقيًا لرؤية كل الأكوردات",
    en: "Example notation — scroll sideways to see every chord",
    he: "תווי הדוגמה — גללו הצידה כדי לראות את כל האקורדים" };
  function scrollAttrs() {
    return 'tabindex="0" role="region" aria-label="' + SCROLL_LABEL[lang()] + '"';
  }
  // Attach a notation figure to every static listening example,
  // including classical/real-music examples (data-notation-play),
  // whose button promises "see the score" — they previously played
  // audio with no score rendered (QA 2026-12-31). Notation-lab
  // buttons already sit inside their own .notation-figure.
  document.querySelectorAll("[data-play],[data-notation-play]").forEach(function (btn) {
    if (btn.closest(".example-notation-wrap") || btn.closest(".notation-figure")) return;
    // The slow button shares the normal button's single score
    // (live check 2026-12-31: PD examples showed the score twice,
    // once per listen button, highlight only on the upper copy).
    if (btn.hasAttribute("data-notation-slow")) return;
    var groups = (btn.getAttribute("data-play") || btn.getAttribute("data-notation-play")).split(";").map(function (group) {
      return group.split(",").map(Number);
    });
    var parent = btn.parentElement;
    if (parent && parent.tagName === "P") { // div/figure cannot nest in p
      var div = document.createElement("div");
      div.className = parent.className;
      while (parent.firstChild) div.append(parent.firstChild);
      parent.replaceWith(div);
    }
    var wrap = document.createElement("div");
    wrap.className = "example-notation-wrap";
    var figure = document.createElement("figure");
    figure.className = "harmony-figure example-notation";
    figure.setAttribute("dir", "ltr");
    figure.innerHTML = '<div class="notation-scroll" ' + scrollAttrs() + '>' +
      notationSVG(groups, parseSpell(btn.getAttribute("data-spell")), btn.getAttribute("data-key"), btn.getAttribute("data-time"), notationOpts(btn)) + "</div>";
    btn.setAttribute("aria-pressed", "false");
    btn.replaceWith(wrap);
    wrap.append(figure, btn);
  });
  // Notation aria-labels follow the page language.
  document.addEventListener("sally-lang", function () {
    document.querySelectorAll(".example-notation-wrap").forEach(function (wrap) {
      var btn = wrap.querySelector("[data-play],[data-notation-play]");
      var scroller = wrap.querySelector(".notation-scroll");
      if (!btn || !scroller || wrap.closest(".harmony-modal")) return;
      var groups = (btn.getAttribute("data-play") || btn.getAttribute("data-notation-play")).split(";").map(function (g) {
        return g.split(",").map(Number);
      });
      scroller.setAttribute("aria-label", SCROLL_LABEL[lang()]);
      scroller.innerHTML = notationSVG(groups, parseSpell(btn.getAttribute("data-spell")),
        btn.getAttribute("data-key"), btn.getAttribute("data-time"), notationOpts(btn));
    });
    document.querySelectorAll(".notation-scroll").forEach(function (sc) {
      if (!sc.hasAttribute("tabindex")) sc.setAttribute("tabindex", "0");
      if (!sc.hasAttribute("role")) sc.setAttribute("role", "region");
      sc.setAttribute("aria-label", SCROLL_LABEL[lang()]);
    });
  });
  // data-play="48,52,55;55,59,62" — chord groups separated by ";".
  // Delegated so playable examples also work inside the lesson modal clone.
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-play]");
    if (!btn) return;
    var wrap = btn.closest(".example-notation-wrap");
    playGroups(btn.getAttribute("data-play").split(";").map(function (group) {
      return group.split(",").map(Number);
    }), btn, { time: btn.getAttribute("data-time"),
      pickup: Number(btn.getAttribute("data-pickup")) || 0,
      onStep: function (i) { highlightColumn(wrap, i); } });
  });
  // Real notation lab: highlight the exact staff column being heard and
  // explain that step in the current language.
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-notation-play]");
    if (!btn) return;
    var figure = btn.closest(".notation-figure") || btn.closest(".example-notation-wrap") ||
      (btn.parentElement && btn.parentElement.querySelector(".example-notation-wrap,.notation-figure")) ||
      (btn.closest(".pd-example,.classical-example") &&
        btn.closest(".pd-example,.classical-example").querySelector(".example-notation-wrap,.notation-figure"));
    var groups = btn.getAttribute("data-notation-play").split(";").map(function (group) {
      return group.split(",").map(Number);
    });
    btn.setAttribute("aria-pressed", "false");
    playGroups(groups, btn, {
      time: btn.getAttribute("data-time"),
      pickup: Number(btn.getAttribute("data-pickup")) || 0,
      stepMs: btn.hasAttribute("data-notation-slow") ? 1700 : 1050,
      onStep: function (i) {
        if (!figure) return;
        highlightColumn(figure, i);
        var step = figure.querySelectorAll("[data-notation-step]")[i];
        var status = figure.querySelector(".notation-status");
        if (step && status) status.textContent = step.getAttribute("data-" + lang()) || step.getAttribute("data-ar");
      }
    });
  });

  // --- One game per Harmony section (Sally, 2026-12-31) -----------------
  // Every learning section ends with ONE «أكمل الأسئلة» button. It opens
  // that section's own 3-question game in place: progress, first-try
  // score/stars, explained feedback, retry, summary and local best.
  var SECTION_GAME_IDS = [
    "lesson-intervals","lesson-triads","lesson-satb","lesson-voiceleading",
    "lesson-cadences","lesson-figured","notation-lab","major-minor-third",
    "major-minor-voice-leading","major-minor-cadences","worked-progression",
    "worked-v7","worked-cadences","worked-parallels","lesson-nonchord",
    "lesson-sevenths","lesson-secondary","lesson-modulation","lesson-mixture",
    "lesson-neapolitan","lesson-augmented-sixth","lesson-sequences",
    "lesson-phrase","lesson-enharmonic","lesson-large-form",
    "lesson-key-scales-modes","lesson-rhythm-meter","lesson-counterpoint",
    "lesson-tonic-dominant-elaboration","lesson-submediant-areas",
    "lesson-predominant-sevenths","lesson-inversion-techniques",
    "lesson-figuration","lesson-leading-tone-sevenths",
    "lesson-added-dissonance","lesson-other-chromatic",
    "lesson-chromatic-large","lesson-keyboard-reduction","youtube-examples"];
  var SG = {
    title:{ar:"🎮 Games of Harmony and Music Theory: هل فهمتم؟",en:"🎮 Games of Harmony and Music Theory: did you understand?",he:"🎮 Games of Harmony and Music Theory: הבנתם?"},
    intro:{ar:"خمسة أسئلة لطيفة عن هذا القسم فقط، من الأسهل إلى الأصعب. بعد كل محاولة يظهر شرح موضع الخطأ والإجابة الصحيحة وسببها، ويمكنكم إعادة المحاولة بكل راحة ودون فقدان النقاط.",
      en:"Five questions about this section only, easiest to hardest. A mistake shows the mistake, the correct solution and why, and you can retry with no penalty.",
      he:"חמש שאלות על החלק הזה בלבד, מהקל לקשה. טעות מציגה את הטעות, הפתרון הנכון ולמה, ואפשר לנסות שוב בלי עונש."},
    levels:[{ar:"السؤال 1 · تسخين",en:"Question 1 · Warm-up",he:"שאלה 1 · חימום"},
      {ar:"السؤال 2 · تطبيق",en:"Question 2 · Apply it",he:"שאלה 2 · יישום"},
      {ar:"السؤال 3 · تطبيق أكثر",en:"Question 3 · Apply more",he:"שאלה 3 · יישום נוסף"},
      {ar:"السؤال 4 · تحدّي",en:"Question 4 · Challenge",he:"שאלה 4 · אתגר"},
      {ar:"السؤال 5 · تحدّي أخير",en:"Question 5 · Final challenge",he:"שאלה 5 · אתגר אחרון"}],
    progress:{ar:"أُجيب صحيحًا",en:"answered correctly",he:"נענו נכון"},
    firstTry:{ar:"من أول محاولة",en:"first try",he:"בניסיון ראשון"},
    best:{ar:"أفضل نتيجة محفوظة",en:"saved best",he:"התוצאה הטובה ביותר"},
    reset:{ar:"البدء من جديد",en:"Play again",he:"שחקו שוב"},
    next:{ar:"القسم التالي",en:"Next section",he:"החלק הבא"},
    review:{ar:"يمكنكم مراجعة شرح القسم في الأعلى بهدوء، ثم المحاولة من جديد. فكل خطأ خطوة جميلة نحو الفهم.",
      en:"Review the section explanation above gently, then try again — mistakes teach, never punish.",
      he:"חזרו להסבר החלק למעלה בנחת ונסו שוב — טעויות מלמדות, לא מענישות."},
    done3:{ar:"ممتاز! فهمتم هذا القسم من أول محاولة. ⭐⭐⭐",
      en:"Excellent! You understood this section first try. ⭐⭐⭐",
      he:"מצוין! הבנתם את החלק הזה בניסיון ראשון. ⭐⭐⭐"},
    done2:{ar:"أحسنتم! فهمتم الفكرة، ومراجعة سريعة للسؤال الذي أخطأتم فيه تثبّتها. ⭐⭐",
      en:"Well done! You understood the idea; a quick review of the missed question will fix it. ⭐⭐",
      he:"כל הכבוד! הבנתם את הרעיון; חזרה קצרה על השאלה שפספסתם תחזק אותו. ⭐⭐"},
    done1:{ar:"وصلتم إلى النهاية، أحسنتم! يمكنكم مراجعة الشرح في الأعلى واللعب من جديد لرفع النجوم. ⭐",
      en:"You reached the end. Review the explanation above and play again to raise your stars. ⭐",
      he:"הגעתם לסוף. חזרו להסבר למעלה ושחקו שוב כדי להעלות את הכוכבים. ⭐"},
    done0:{ar:"هذه بداية جميلة. يمكنكم مراجعة شرح القسم خطوة بخطوة، ثم المحاولة من جديد بكل راحة.",
      en:"This is only a start. Review the section step by step, then play again.",
      he:"זו רק התחלה. חזרו על הסבר החלק צעד אחר צעד ושחקו שוב."}
  };
  function sectionGameStore() {
    try { return JSON.parse(localStorage.getItem("sally-harmony-section-games") || "{}"); }
    catch (e) { return {}; }
  }
  function saveSectionGame(id, firstTry, total) {
    if (!id) return;
    try {
      var all = sectionGameStore();
      var prev = all[id] || {};
      all[id] = { best: Math.max(prev.best || 0, firstTry), total: total,
        completed: true, at: new Date().toISOString() };
      localStorage.setItem("sally-harmony-section-games", JSON.stringify(all));
    } catch (e) {}
  }
  function updateSectionGame(panel) {
    if (!panel) return;
    panel.setAttribute("aria-label", SG.title[lang()]);
    var qs = Array.from(panel.querySelectorAll(":scope > .harmony-q"));
    var correct = qs.filter(function (q) { return q.dataset.answeredRight === "1"; }).length;
    var firstTry = qs.filter(function (q) { return q.dataset.firstRight === "1"; }).length;
    var wrongStreak = Number(panel.dataset.wrongStreak || 0);
    var head = panel.querySelector(".section-game-head");
    if (head) {
      head.querySelector(".section-game-title").textContent = SG.title[lang()];
      head.querySelector(".section-game-intro").textContent = SG.intro[lang()];
      var best = (sectionGameStore()[panel.dataset.sectionGame] || {}).best;
      head.querySelector(".section-game-score").textContent =
        correct + "/" + qs.length + " " + SG.progress[lang()] + " · " +
        firstTry + "/" + qs.length + " " + SG.firstTry[lang()] +
        (best != null ? " · " + SG.best[lang()] + " " + best + "/" + qs.length : "");
      head.querySelector(".section-game-progress > span").style.width =
        (qs.length ? (correct / qs.length) * 100 : 0) + "%";
    }
    qs.forEach(function (q, i) {
      var lab = q.querySelector(".section-game-level");
      if (lab) lab.textContent = SG.levels[Math.min(i, SG.levels.length - 1)][lang()];
    });
    var summary = panel.querySelector(".section-game-summary");
    if (summary) {
      var reset = summary.querySelector("[data-section-game-reset]");
      if (reset) reset.textContent = SG.reset[lang()];
      var nextLink = summary.querySelector(".section-game-next");
      if (nextLink) {
        var idx = SECTION_GAME_IDS.indexOf(panel.dataset.sectionGame);
        var nextId = idx >= 0 ? SECTION_GAME_IDS[idx + 1] : null;
        var nextEl = nextId && document.getElementById(nextId);
        var nextHead = nextEl && nextEl.querySelector("h2, h3");
        if (nextEl && correct === qs.length && qs.length) {
          nextLink.href = "#" + nextId;
          nextLink.textContent = SG.next[lang()] +
            (nextHead ? ": " + nextHead.textContent.trim() : "") + " ←";
          nextLink.classList.remove("hidden");
        } else nextLink.classList.add("hidden");
      }
      var text = summary.querySelector(".section-game-summary-text");
      if (correct === qs.length && qs.length) {
        text.textContent = firstTry >= qs.length ? SG.done3[lang()]
          : firstTry >= Math.ceil(qs.length * 0.6) ? SG.done2[lang()]
          : firstTry >= 1 ? SG.done1[lang()] : SG.done0[lang()];
        summary.classList.remove("hidden");
        saveSectionGame(panel.dataset.sectionGame, firstTry, qs.length);
      } else if (wrongStreak >= 2) {
        text.textContent = SG.review[lang()];
        summary.classList.remove("hidden");
      } else {
        summary.classList.add("hidden");
      }
    }
  }
  SECTION_GAME_IDS.forEach(function (id) {
    var section = document.getElementById(id);
    if (!section) return;
    var qs = Array.from(section.querySelectorAll(".harmony-q"))
      .filter(function (q) { return !q.closest("#harmony-path-game"); });
    if (!qs.length) return;
    var panel = document.createElement("div");
    panel.className = "section-game";
    panel.hidden = true;
    panel.dataset.sectionGame = id;
    panel.id = id + "-section-game";
    panel.setAttribute("aria-label", SG.title[lang()]);
    panel.innerHTML =
      '<div class="section-game-ui section-game-head"><div>' +
      '<h4 class="section-game-title" tabindex="-1"></h4>' +
      '<p class="section-game-intro"></p></div>' +
      '<p class="section-game-score" aria-live="polite"></p>' +
      '<div class="section-game-progress" aria-hidden="true"><span></span></div></div>';
    qs[0].before(panel);
    qs.forEach(function (q, i) {
      // Worked examples label their guided/independent questions with
      // an h4; move that heading into the game with its question so
      // it is not orphaned above the hidden panel (DOM order, and
      // therefore the exact-text narration order, is preserved).
      var prev = q.previousElementSibling;
      if (prev && prev.matches('h4[data-stage="guided"],h4[data-stage="independent"]'))
        panel.append(prev);
      var lab = document.createElement("p");
      lab.className = "section-game-ui section-game-level";
      lab.textContent = SG.levels[Math.min(i, SG.levels.length - 1)][lang()];
      q.prepend(lab);
      panel.append(q);
    });
    var summary = document.createElement("div");
    summary.className = "section-game-ui section-game-summary hidden";
    summary.setAttribute("aria-live", "polite");
    summary.innerHTML = '<p class="section-game-summary-text"></p>' +
      '<button type="button" class="btn btn-ghost" data-section-game-reset></button> ' +
      '<a class="btn btn-ghost section-game-next hidden" href="#"></a>';
    panel.append(summary);
    var btn = section.querySelector('button.section-game-btn[data-section-game="' + id + '"]');
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", panel.id);
    }
    updateSectionGame(panel);
  });
  function toggleSectionGame(openBtn) {
    var root = openBtn.closest(".harmony-modal-card") ||
      openBtn.closest("article, section") || document;
    var panel = root.querySelector(".section-game");
    if (!panel && openBtn.getAttribute("aria-controls"))
      panel = document.getElementById(openBtn.getAttribute("aria-controls"));
    if (!panel) return;
    var open = panel.hidden;
    if (!open) {
      // Closing collapses the panel above this button; pin the
      // button's place so the student does not lose their spot.
      keepPlace(openBtn, function () { panel.hidden = true; });
      openBtn.setAttribute("aria-expanded", "false");
      focusNoScroll(openBtn);
      return;
    }
    panel.hidden = false;
    openBtn.setAttribute("aria-expanded", "true");
    if (open) {
      updateSectionGame(panel);
      // The panel lives where the questions were, far above this
      // end-of-section button; on a phone the tap looked dead
      // because the game opened off-screen. Bring it to the tap.
      var reduce = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      var title = panel.querySelector(".section-game-title");
      if (title) {
        title.setAttribute("tabindex", "-1");
        try { title.focus({ preventScroll: true }); } catch (err) { title.focus(); }
      }
    }
  }
  document.addEventListener("click", function (e) {
    // The panel also has data-section-game. Only its explicit toggle button
    // may open or close it; choices, retry, reset and audio must stay inside.
    var openBtn = e.target.closest("button.section-game-btn[data-section-game]");
    if (openBtn) { toggleSectionGame(openBtn); return; }
    var resetBtn = e.target.closest("[data-section-game-reset]");
    if (!resetBtn) return;
    var panel = resetBtn.closest(".section-game");
    if (!panel) return;
    panel.dataset.wrongStreak = "0";
    panel.querySelectorAll(":scope > .harmony-q").forEach(function (q) {
      delete q.dataset.answeredChoice; delete q.dataset.answeredRight;
      delete q.dataset.firstRight; delete q.dataset.attempted;
      q.querySelectorAll("[data-choice]").forEach(function (b) {
        b.classList.remove("choice-right", "choice-wrong");
        b.setAttribute("aria-pressed", "false");
      });
      var fb = q.querySelector(".harmony-feedback");
      if (fb) { fb.innerHTML = ""; fb.classList.add("hidden"); }
      var retry = q.querySelector("[data-retry]");
      if (retry) retry.classList.add("hidden");
    });
    updateSectionGame(panel);
    // Whole collapse happened above; land on the first question.
    var resetFix = function () {
      var firstQ = panel.querySelector(":scope > .harmony-q");
      if (firstQ) revealIfNeeded(firstQ);
    };
    requestAnimationFrame(resetFix);
    var first = panel.querySelector("[data-choice]");
    if (first) focusNoScroll(first);
  });
  // Practice: each .harmony-q has choice buttons; feedback explains why in
  // the current language. A wrong answer is marked without revealing the
  // correct choice, and a retry button resets the question — no penalty.
  var RETRY = { ar: "المحاولة من جديد", en: "Try again", he: "נסו שוב" };
  document.querySelectorAll(".harmony-q").forEach(function (q) {
    // Shuffle choice order so the correct answer is not predictably
    // first (45/78 were authored first); data-choice travels with
    // each button, so the answer key is unchanged.
    var box = q.querySelector(".harmony-choices");
    if (box) {
      var btns = Array.from(box.querySelectorAll("[data-choice]"));
      for (var i = btns.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = btns[i]; btns[i] = btns[j]; btns[j] = tmp;
      }
      btns.forEach(function (b) { box.append(b); });
    }
    if (q.querySelector("[data-retry]")) return;
    var retry = document.createElement("button");
    retry.type = "button"; retry.className = "btn btn-ghost hidden";
    retry.setAttribute("data-retry", "");
    ["ar", "en", "he"].forEach(function (l) { retry.setAttribute("data-" + l, RETRY[l]); });
    retry.textContent = RETRY[lang()];
    q.append(retry);
  });
  // Full explained feedback (mistake / correct / why), re-rendered in
  // the new language on a switch so nothing is lost or left stale.
  function renderFeedback(q) {
    var fb = q.querySelector(".harmony-feedback");
    if (!fb || q.dataset.answeredChoice == null) return;
    var answer = Number(q.getAttribute("data-answer"));
    var right = q.dataset.answeredRight === "1";
    var FB = {
      ar: { ok: "إجابة صحيحة ✅", mistake: "موضع الخطأ", correct: "الإجابة الصحيحة", why: "سبب الإجابة" },
      en: { ok: "Correct ✅", mistake: "The mistake", correct: "Correct solution", why: "Why" },
      he: { ok: "נכון ✅", mistake: "הטעות", correct: "הפתרון הנכון", why: "למה" }
    }[lang()];
    var esc = function (t) {
      return String(t || "").replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    };
    var choiceText = function (b) {
      return b ? (b.getAttribute("data-" + lang()) || b.textContent.trim()) : "";
    };
    var btns = Array.from(q.querySelectorAll("[data-choice]"));
    var chosen = btns.find(function (b) {
      return b.getAttribute("data-choice") === q.dataset.answeredChoice; });
    var correctBtn = btns.find(function (b) {
      return Number(b.getAttribute("data-choice")) === answer; });
    var whyText = fb.getAttribute("data-why-" + lang()) || fb.getAttribute("data-why-ar");
    fb.innerHTML =
      (right
        ? '<span class="fb-line fb-ok"><strong>' + esc(FB.ok) + "</strong></span>"
        : '<span class="fb-line fb-mistake"><strong>' + esc(FB.mistake) + ":</strong> " +
          esc(choiceText(chosen)) + "</span>") +
      '<span class="fb-line fb-correct"><strong>' + esc(FB.correct) + ":</strong> " +
      esc(choiceText(correctBtn)) + "</span>" +
      '<span class="fb-line fb-why"><strong>' + esc(FB.why) + ":</strong> " +
      esc(whyText) + "</span>";
    fb.classList.remove("hidden");
  }
  document.addEventListener("click", function (e) {
    var retryBtn = e.target.closest("[data-retry]");
    if (retryBtn) {
      var rq = retryBtn.closest(".harmony-q");
      var rqTop = rq.getBoundingClientRect().top;
      delete rq.dataset.answeredChoice; delete rq.dataset.answeredRight;
      rq.querySelectorAll("[data-choice]").forEach(function (b) {
        b.classList.remove("choice-right", "choice-wrong");
        b.setAttribute("aria-pressed", "false");
      });
      var rfb = rq.querySelector(".harmony-feedback");
      rfb.innerHTML = ""; rfb.classList.add("hidden");
      retryBtn.classList.add("hidden");
      var rqFix = function () {
        var d = rq.getBoundingClientRect().top - rqTop;
        if (Math.abs(d) > 1) scrollInstant(rq, d);
      };
      rqFix(); requestAnimationFrame(rqFix);
      var first = rq.querySelector("[data-choice]");
      if (first) focusNoScroll(first);
      return;
    }
    var btn = e.target.closest(".harmony-q [data-choice]");
    if (!btn || btn.closest("#harmony-path-game")) return;
    var btnTop = btn.getBoundingClientRect().top;
    var q = btn.closest(".harmony-q");
    if (q.dataset.answeredRight === "1") return; // locked once correct
    var answer = Number(q.getAttribute("data-answer"));
    var fb = q.querySelector(".harmony-feedback");
    var right = Number(btn.getAttribute("data-choice")) === answer;
    if (!q.dataset.attempted) {
      q.dataset.attempted = "1";
      q.dataset.firstRight = right ? "1" : "0";
    }
    q.dataset.answeredChoice = btn.getAttribute("data-choice");
    q.dataset.answeredRight = right ? "1" : "0";
    var sgPanel = q.closest(".section-game");
    if (sgPanel) sgPanel.dataset.wrongStreak = right ? "0"
      : String(Number(sgPanel.dataset.wrongStreak || 0) + 1);
    q.querySelectorAll("[data-choice]").forEach(function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      b.classList.remove("choice-right", "choice-wrong");
      if (right && Number(b.getAttribute("data-choice")) === answer)
        b.classList.add("choice-right");
      else if (!right && b === btn) b.classList.add("choice-wrong");
    });
    renderFeedback(q);
    fb.classList.remove("hidden");
    var retry = q.querySelector("[data-retry]");
    if (retry) retry.classList.remove("hidden");
    updateSectionGame(q.closest(".section-game"));
    var fixPlace = function () {
      if (!btn.isConnected) return;
      var d = btn.getBoundingClientRect().top - btnTop;
      if (Math.abs(d) > 1) scrollInstant(btn, d);
    };
    fixPlace(); requestAnimationFrame(fixPlace);
    setTimeout(function () { fixPlace(); revealIfNeeded(retry && !retry.classList.contains("hidden") ? retry : fb); }, 80);
  });

  // Visible feedback follows a language switch, keeping the full
  // mistake / correct solution / why explanation in the new language.
  document.addEventListener("sally-lang", function () {
    document.querySelectorAll(".section-game").forEach(updateSectionGame);
    document.querySelectorAll(".harmony-q").forEach(function (q) {
      if (q.dataset.answeredChoice == null) return;
      var fb = q.querySelector(".harmony-feedback");
      if (!fb || fb.classList.contains("hidden")) return;
      renderFeedback(q);
    });
  });
  // Click a lesson/game title: explanation opens immediately in a modal,
  // in place, with no page scrolling.
  var modalOpener = null;
  function openModal(source, opener) {
    closeModal();
    if (window.SallyListen) window.SallyListen.stop();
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
    // The live path game and mastery checkbox cannot work in a clone
    // (listeners/state do not copy); remove them rather than show
    // dead controls. Headings keep heading semantics in the modal.
    var liveGame = body.querySelector("#harmony-path-game");
    if (liveGame) liveGame.remove();
    body.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      var lab = cb.closest("label"); if (lab) lab.remove(); else cb.remove();
    });
    body.querySelectorAll("[tabindex],[role='button']").forEach(function (n) {
      n.removeAttribute("tabindex");
      if (n.getAttribute("role") === "button") n.removeAttribute("role");
    });
    body.removeAttribute("id");
    body.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
    body.querySelectorAll("[aria-controls]").forEach(function (n) { n.removeAttribute("aria-controls"); });
    body.querySelectorAll(".listen-bar, .harmony-open-btn, .lesson-nav").forEach(function (n) { n.remove(); });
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
  var OPEN_LABEL = { ar: "افتحوا الشرح هنا", en: "Open the explanation here", he: "פתחו את ההסבר כאן" };
  document.querySelectorAll(".lesson > h3, .harmony-game > h3").forEach(function (h) {
    // Heading stays a heading for screen-reader navigation; a real
    // button beside it opens the modal (title click still works too).
    h.classList.add("harmony-openable");
    h.addEventListener("click", function () { openModal(h.closest(".lesson, .harmony-game") || h.parentElement, h); });
    var openBtn = document.createElement("button");
    openBtn.type = "button"; openBtn.className = "btn btn-ghost harmony-open-btn";
    openBtn.setAttribute("aria-haspopup", "dialog");
    ["ar", "en", "he"].forEach(function (l) { openBtn.setAttribute("data-" + l, OPEN_LABEL[l]); });
    openBtn.textContent = OPEN_LABEL[lang()];
    openBtn.addEventListener("click", function () {
      openModal(h.closest(".lesson, .harmony-game") || h.parentElement, openBtn);
    });
    h.after(openBtn);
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
    if (!Array.isArray(progress.seen)) progress.seen = [];
    if (!progress.mastered || typeof progress.mastered !== "object") progress.mastered = {};
    ["streak", "wrongStreak", "answered", "correct"].forEach(function (k) {
      if (!Number.isFinite(progress[k]) || progress[k] < 0) progress[k] = 0;
    });
    var current = null, answered = false, lastChoice = null, lastFeedback = null, choiceOrder = null;
    var L = function () { return ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
    var T = {
      level: { ar: "المستوى", en: "Level", he: "רמה" },
      hear: { ar: "استمعوا إلى المثال", en: "Hear it", he: "האזינו" },
      next: { ar: "السؤال التالي ←", en: "Next question →", he: "השאלה הבאה ←" },
      correct: { ar: "صحيح! ", en: "Correct! ", he: "נכון! " },
      wrong: { ar: "محاولة جميلة، وليست الإجابة تمامًا. إليكم موضع الخطأ بالضبط. ", en: "Not quite — here is exactly your mistake. ", he: "לא בדיוק — הנה הטעות המדויקת. " },
      up: { ar: "🎉 صعدتم مستوى! الصعوبة ترتفع بالتدريج.", en: "🎉 Level up! Difficulty rises gradually.", he: "🎉 עליתם רמה! הקושי עולה בהדרגה." },
      down: { ar: "نعود مستوى واحدًا للمراجعة بهدوء، فكل خطأ خطوة نحو الفهم.", en: "Stepping back one level for gentle review — mistakes teach, never punish.", he: "חוזרים רמה אחת לחזרה רגועה — טעויות מלמדות, לא מענישות." },
      score: { ar: "نقاط", en: "XP", he: "נקודות" },
    };
    function save() { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) {} }
    function render() {
      if (playingBtn) { stopPlayback();
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony"); }
      var lang = L(), lvl = HARMONY_LEVELS[progress.level - 1];
      if (!current) {
        current = nextHarmonyQuestion(progress); answered = false;
        lastChoice = null; lastFeedback = null;
        choiceOrder = current.choices.map(function (_, i) { return i; });
        for (var ci = choiceOrder.length - 1; ci > 0; ci--) {
          var cj = Math.floor(Math.random() * (ci + 1));
          var ct = choiceOrder[ci]; choiceOrder[ci] = choiceOrder[cj]; choiceOrder[cj] = ct;
        }
      }
      var chips = HARMONY_LEVELS.map(function (l) {
        var state = l.level === progress.level ? " current" : l.level <= progress.unlocked ? " unlocked" : " locked";
        var locked = l.level > progress.unlocked;
        return '<button type="button" class="harmony-level-chip' + state + '" data-level="' + l.level + '"' +
          (locked ? " disabled" : "") +
          (l.level === progress.level ? ' aria-current="true"' : "") +
          ' aria-label="' + T.level[L()] + " " + l.level +
          (locked ? (L() === "he" ? " (נעול)" : L() === "en" ? " (locked)" : " (مقفل)") : "") + '">' +
          (locked ? '<span aria-hidden="true">🔒</span> ' : "") + l.level + "</button>";
      }).join("");
      pathEl.innerHTML =
        '<div class="harmony-level-chips" role="group" aria-label="' + T.level[lang] + '">' + chips + "</div>" +
        '<p class="lesson-meta">' + lvl.name[lang] + " · " + progress.xp + " " + T.score[lang] + "</p>" +
        "<p>" + lvl.focus[lang] + "</p>" +
        '<div class="harmony-q"><p>' + current.q[lang] + "</p>" +
        '<div class="example-notation-wrap"><figure class="harmony-figure example-notation" dir="ltr">' +
        '<div class="notation-scroll" ' + scrollAttrs() + '>' + notationSVG(current.notes, current.spell || {}, current.key, current.time) + "</div></figure>" +
        '<p><button type="button" class="btn btn-ghost" data-path-play>' + T.hear[lang] + "</button></p></div>" +
        '<div class="harmony-choices">' + choiceOrder.map(function (i) {
          var cls = answered ? (i === current.answer ? ' class="choice-right"'
            : i === lastChoice ? ' class="choice-wrong"' : "") : "";
          return '<button type="button" data-path-choice="' + i + '"' + cls +
            ' aria-pressed="' + (answered && i === lastChoice ? "true" : "false") + '">' +
            current.choices[i][lang] + "</button>";
        }).join("") + "</div>" +
        '<p class="harmony-feedback' + (answered ? "" : " hidden") + '" aria-live="polite" data-why-ar="">' +
        (answered && lastFeedback ? lastFeedback[lang] : "") + "</p>" +
        '<p><button type="button" class="btn btn-primary' + (answered ? "" : " hidden") +
        '" data-path-next>' + T.next[lang] + "</button></p></div>";
      pathEl.querySelectorAll("[data-level]").forEach(function (b) {
        b.addEventListener("click", function () {
          progress.level = Number(b.getAttribute("data-level")); current = null; save();
          keepPlace(pathEl, render);
        });
      });
      pathEl.querySelector("[data-path-play]").addEventListener("click", function (e) {
        var wrap = e.currentTarget.closest(".example-notation-wrap");
        playGroups(current.notes, e.currentTarget,
          { onStep: function (i) { highlightColumn(wrap, i); } });
      });
      pathEl.querySelectorAll("[data-path-choice]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (answered) return; answered = true;
          var btnTop = btn.getBoundingClientRect().top;
          var fixPlace = function () {
            if (!btn.isConnected) return;
            var d = btn.getBoundingClientRect().top - btnTop;
            if (Math.abs(d) > 1) scrollInstant(btn, d);
          };
          requestAnimationFrame(fixPlace); setTimeout(fixPlace, 80);
          var choice = Number(btn.getAttribute("data-path-choice"));
          var result = explainHarmonyAnswer(current, choice, lang);
          var applied = applyHarmonyAnswer(progress, current, result.correct);
          progress = applied.progress; save();
          pathEl.querySelectorAll("[data-path-choice]").forEach(function (b) {
            var i = Number(b.getAttribute("data-path-choice"));
            b.classList.toggle("choice-right", i === current.answer);
            b.classList.toggle("choice-wrong", i === choice && !result.correct);
          });
          lastChoice = choice;
          lastFeedback = {};
          ["ar", "en", "he"].forEach(function (l) {
            lastFeedback[l] = (result.correct ? T.correct[l] : T.wrong[l]) +
              explainHarmonyAnswer(current, choice, l).text +
              (applied.moved === "up" ? " " + T.up[l] : applied.moved === "down" ? " " + T.down[l] : "");
          });
          var fb = pathEl.querySelector(".harmony-feedback");
          fb.textContent = lastFeedback[lang];
          fb.classList.remove("hidden");
          pathEl.querySelector("[data-path-next]").classList.remove("hidden");
          setTimeout(function () {
            revealIfNeeded(pathEl.querySelector("[data-path-next]"));
          }, 90);
        });
      });
      pathEl.querySelector("[data-path-next]").addEventListener("click", function () {
        keepPlace(pathEl, function () { current = null; render(); });
        var firstChoice = pathEl.querySelector("[data-path-choice]");
        if (firstChoice) focusNoScroll(firstChoice);
      });
    }
    render();
    // Language switch re-renders the SAME question and feedback in the
    // new language — never a reroll that loses progress or farms XP.
    new MutationObserver(function () { render(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  // External links (YouTube/LinkedIn) open a new tab: stop site
  // audio first so it does not play underneath the video.
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[target="_blank"]');
    if (!a) return;
    stopPlayback();
    if (window.SallyListen) window.SallyListen.stop();
    if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.hold("external-video");
  });
  // Coverage table: labelled keyboard-scrollable wrapper, table
  // semantics preserved.
  document.querySelectorAll("main table").forEach(function (table) {
    if (table.parentElement.classList.contains("table-scroll")) return;
    var wrap = document.createElement("div");
    wrap.className = "table-scroll";
    wrap.setAttribute("tabindex", "0");
    wrap.setAttribute("role", "region");
    var cap = table.querySelector("caption");
    wrap.setAttribute("aria-label", cap ? cap.textContent.trim() : "Table");
    table.parentElement.insertBefore(wrap, table);
    wrap.append(table);
  });
  // Side lesson map: ordered topic-to-topic navigation (Sally, 2026-12-25).
  var mapBtn = document.getElementById("harmonyMapBtn");
  var mapPanel = document.getElementById("harmonyMapPanel");
  if (mapBtn && mapPanel) {
    var mapClose = mapPanel.querySelector(".harmony-map-close");
    function setMap(open, focus) {
      mapPanel.hidden = !open;
      mapBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        var musicPanel = document.getElementById("bgMusicPanel");
        if (musicPanel && !musicPanel.hidden) {
          musicPanel.hidden = true;
          var fab = document.querySelector(".bg-music-fab");
          if (fab) fab.setAttribute("aria-expanded", "false");
        }
        var currentLink = mapPanel.querySelector('[aria-current="true"]');
        if (currentLink) currentLink.scrollIntoView({ block: "center" });
        if (focus !== false && mapClose) mapClose.focus();
      }
      if (!open && focus !== false) mapBtn.focus();
    }
    mapBtn.addEventListener("click", function () { setMap(mapPanel.hidden); });
    document.addEventListener("click", function (e) {
      if (!mapPanel.hidden && e.target.closest(".bg-music-fab")) setMap(false, false);
    });
    if (mapClose) mapClose.addEventListener("click", function () { setMap(false); });
    mapPanel.querySelectorAll("a[href^='#']").forEach(function (a) {
      a.addEventListener("click", function () {
        setMap(false, false);
        var target = document.getElementById(a.getAttribute("href").slice(1));
        if (target) {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          setTimeout(function () { target.focus({ preventScroll: true }); }, 60);
        }
      });
    });
    mapPanel.addEventListener("focusout", function (e) {
      if (!mapPanel.hidden && !mapPanel.contains(e.relatedTarget) &&
          e.relatedTarget !== mapBtn) setMap(false, false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mapPanel.hidden) setMap(false);
    });
    document.addEventListener("click", function (e) {
      if (!mapPanel.hidden && !mapPanel.contains(e.target) && !mapBtn.contains(e.target)) setMap(false, false);
    });
    if ("IntersectionObserver" in window) {
      var mapLinks = {};
      mapPanel.querySelectorAll("a[href^='#']").forEach(function (a) { mapLinks[a.getAttribute("href").slice(1)] = a; });
      var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || !mapLinks[entry.target.id]) return;
          Object.values(mapLinks).forEach(function (a) { a.removeAttribute("aria-current"); });
          mapLinks[entry.target.id].setAttribute("aria-current", "true");
        });
      }, { rootMargin: "-25% 0px -65% 0px" });
      Object.keys(mapLinks).forEach(function (id) { var el = document.getElementById(id); if (el) seen.observe(el); });
    }
  }

})();


// Historical public-domain score scans, separate from the audible teaching reductions.
(function () {
  "use strict";
  var scans = [
    {
      id: "lesson-sevenths",
      path: "assets/scores/bach-bwv846-autograph-1722.jpg.b64",
      mime: "image/jpeg",
      source: "https://commons.wikimedia.org/wiki/File:Bach-wtc1-prelude1-ms.jpg",
      caption: {
        ar: "النوتة الأصلية: الصفحة الأولى من مخطوطة باخ بخط يده (1722)، BWV 846. التسجيل التعليمي أعلاه اختزال هارموني وليس أداءً للنوتة الكاملة.",
        en: "Original score: first page of Bach’s autograph manuscript (1722), BWV 846. The playback above is a harmonic reduction, not a performance of the complete score.",
        he: "התווים המקוריים: העמוד הראשון של כתב היד של באך (1722), BWV 846. ההשמעה לעיל היא רדוקציה הרמונית, ולא ביצוע של התווים המלאים."
      }
    },
    {
      id: "lesson-triads",
      path: "assets/scores/mozart-k545-1878.png.b64",
      mime: "image/png",
      source: "https://imslp.org/wiki/Sonate_f%C3%BCr_Klavier_No.15_%28Mozart%2C_Wolfgang_Amadeus%29",
      caption: {
        ar: "النوتة التاريخية: موتسارت K.545، الصفحة الأولى من طبعة Breitkopf & Härtel (1878)، IMSLP #56442. التسجيل التعليمي أعلاه اختزال هارموني وليس أداءً للنوتة الكاملة.",
        en: "Historical score: Mozart K.545, first page of the Breitkopf & Härtel edition (1878), IMSLP #56442. The playback above is a harmonic reduction, not a performance of the complete score.",
        he: "תווים היסטוריים: מוצרט K.545, העמוד הראשון של מהדורת Breitkopf & Härtel (1878), IMSLP #56442. ההשמעה לעיל היא רדוקציה הרמונית, ולא ביצוע של התווים המלאים."
      }
    },
    {
      id: "lesson-neapolitan",
      source: "https://imslp.org/wiki/Piano_Sonata_No.8_%28Beethoven%29",
      caption: {
        ar: "النوتة التاريخية الكاملة: بيتهوفن، سوناتا الباتيتيك، إعادة طباعة الطبعة الأولى (1800)، IMSLP #50958. التسجيل أعلاه اختزال تعليمي.",
        en: "Complete historical score: Beethoven, Pathétique sonata, first-edition reprint (1800), IMSLP #50958. The playback above is a teaching reduction.",
        he: "התווים ההיסטוריים המלאים: בטהובן, סונטה פתטית, הדפסה חוזרת של המהדורה הראשונה (1800), IMSLP #50958. ההשמעה לעיל היא רדוקציה לימודית."
      }
    }
  ];
  var sourceText = {ar: "المصدر التاريخي والنوتة", en: "Historical score and source", he: "התווים ההיסטוריים והמקור"};
  var playText = {ar: "▶ استمعوا للاختزال الهارموني", en: "▶ Hear the harmonic reduction", he: "▶ האזינו לרדוקציה ההרמונית"};
  var localized = [];
  function localize(el, values, attr) {
    localized.push(function (lang) {
      if (attr) el.setAttribute(attr, values[lang]);
      else el.textContent = values[lang];
    });
    if (!attr) Object.keys(values).forEach(function (lang) { el.setAttribute("data-" + lang, values[lang]); });
  }
  function translate() {
    var lang = ["en", "he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar";
    localized.forEach(function (fn) { fn(lang); });
  }
  function init() {
    scans.forEach(function (score) {
      var block = document.querySelector('.pd-example[data-pd-example="' + score.id + '"]');
      if (!block || block.querySelector(".pd-score-scan")) return;
      var figure = document.createElement("figure");
      figure.className = "pd-score-scan section-game-added";
      figure.style.cssText = "margin:1rem 0 0;padding:0;max-width:100%;";
      if (score.path) {
        var img = document.createElement("img");
        img.style.cssText = "display:block;max-width:100%;width:min(100%,640px);height:auto;border-radius:4px;margin:0 auto .75rem;background:#fff;";
        img.decoding = "async";
        localize(img, score.caption, "alt");
        figure.appendChild(img);
        var fetchScore = function () {
          fetch(score.path).then(function (response) {
            if (!response.ok) throw new Error("Score unavailable");
            return response.text();
          }).then(function (data) {
            if (!/^[A-Za-z0-9+/=]+$/.test(data.trim())) throw new Error("Invalid image asset");
            img.src = "data:" + score.mime + ";base64," + data.trim();
          }).catch(function () { img.style.display = "none"; });
        };
        if ("IntersectionObserver" in window) {
          var observer = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
              observer.disconnect();
              fetchScore();
            }
          }, {rootMargin: "300px"});
          observer.observe(figure);
        } else fetchScore();
        img.addEventListener("error", function () { img.style.display = "none"; });
      }
      var caption = document.createElement("figcaption");
      var copy = document.createElement("p");
      localize(copy, score.caption);
      var link = document.createElement("a");
      link.href = score.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      localize(link, sourceText);
      caption.append(copy, link);
      figure.appendChild(caption);
      block.appendChild(figure);
      var play = block.querySelector("[data-notation-play]:not([data-notation-slow])");
      if (play) localize(play, playText);
    });
    translate();
    document.addEventListener("sally-lang", translate);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
