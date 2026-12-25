// Sally Music Classes — harmony page: audible worked examples (Web Audio,
// synthesized tones only, after a user gesture) and explained practice.
// Explanations stay visible before practice and after answering.
import { HARMONY_LEVELS, emptyHarmonyProgress, applyHarmonyAnswer, nextHarmonyQuestion, explainHarmonyAnswer } from "./harmony-logic.mjs";
(function () {
  var ctx = null, master = null, active = [], playingBtn = null, playTimer = null, stepTimers = [], playToken = 0;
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
  function scheduleGroups(groups, btn, stepMs, opts) {
    var t = audio().currentTime + 0.05;
    // A voice that holds the same pitch into the next chord is tied in
    // the notation, so it is sustained in the sound too, not re-struck.
    groups.forEach(function (group, i) {
      var level = 0.16 / Math.sqrt(Math.max(1, group.length));
      group.forEach(function (n, v) {
        if (i > 0 && groups[i - 1][v] === n) return; // tied: hold
        var hold = 1;
        while (i + hold < groups.length && groups[i + hold][v] === n) hold++;
        tone(n, t + i * stepMs / 1000, (hold * stepMs - stepMs * 0.06) / 1000, level);
      });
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
  function spellNote(midi, overrides, col) {
    // Per-column spelling (data-spell="3:68:Ab;4:68:G#") wins over the
    // whole-example spelling, so an enharmonic respelling mid-example
    // (lesson 16) is drawn exactly as the text describes it.
    var o = overrides && (overrides[col + ":" + midi] || overrides[midi]);
    if (o) return { letter: o[0], acc: o.slice(1) === "b" ? "♭" : o.slice(1) === "#" ? "♯" : o.slice(1) === "n" ? "♮" : "",
      octave: Math.round((midi - ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[o[0]] +
        (o.slice(1) === "b" ? -1 : o.slice(1) === "#" ? 1 : 0))) / 12) - 1 };
    var s = SHARP_SPELL[((midi % 12) + 12) % 12];
    return { letter: s[0], acc: s[1], octave: Math.floor(midi / 12) - 1 };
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
  function notationSVG(groups, overrides, keySig, timeSig) {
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
    // Time signature (Sally, 2026-12-25): written at the start of the
    // staff, after the clef and after the key signature, before the
    // first note — top number over bottom number, in both staves.
    // data-time="3/4" where the lesson counts in three; otherwise a
    // two-chord example is one 2/4 bar, three chords one 3/4 bar, and
    // longer progressions are counted in 4/4 (each column one beat).
    var time = /^\d+\/\d+$/.test(timeSig || "") ? timeSig
      : groups.length === 2 ? "2/4" : groups.length === 3 ? "3/4" : "4/4";
    var beatsPerBar = Number(time.split("/")[0]);
    var timeX = 84 + keySigns.length * 13;
    var startX = timeX + 44;
    var width = startX + 18 + groups.length * colW;
    var height = 206;
    // One continuous diatonic geometry for both staves: middle C (d=28)
    // sits on its ledger line between the staves, so B3 and C4 are one
    // step apart on the page, exactly as they sound.
    function yFor(d) { return 217 - d * 4.5; }
    var out = ['<svg viewBox="0 0 ' + width + ' ' + height + '" style="width:' + width +
      'px;max-width:100%;min-width:' + Math.min(width, 560) + 'px" role="img" aria-label="Staff notation: ' +
      (keySigns.length ? "Key signature " + keySigns.map(function (k) {
        return k[0] + (k[1] === "b" ? "♭" : "♯"); }).join(" ") + ". " : "No sharps or flats. ") +
      "Time signature " + time + ". " +
      groups.map(function (g, gi) { return g.map(function (m) { var n = spellNote(m, overrides, gi);
        return n.letter + n.acc + n.octave; }).join(" "); }).join(" | ") + '">'];
    out.push('<rect x="4" y="4" width="' + (width - 8) + '" height="' + (height - 8) + '" rx="14" fill="#fffdf7"/>');
    groups.forEach(function (g, i) {
      var x = startX + i * colW;
      out.push('<rect class="notation-column" data-step="' + i + '" x="' + (x - colW / 2 + 4) +
        '" y="14" width="' + (colW - 8) + '" height="164" rx="12"/>');
    });
    [30, 32, 34, 36, 38, 18, 20, 22, 24, 26].forEach(function (d) {
      out.push('<line x1="34" x2="' + (width - 22) + '" y1="' + yFor(d) + '" y2="' + yFor(d) + '" class="notation-line"/>');
    });
    out.push('<line x1="34" x2="34" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-bar"/>');
    // Barlines group the beats by the time signature (every 4 beats
    // in 4/4, every 3 in 3/4), then a final double bar.
    for (var b = 0; b < groups.length - 1; b++) {
      if ((b + 1) % beatsPerBar !== 0) continue;
      var bx = startX + b * colW + colW / 2;
      out.push('<line x1="' + bx + '" x2="' + bx + '" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-line"/>');
    }
    out.push('<line x1="' + (width - 30) + '" x2="' + (width - 30) + '" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-line"/>');
    out.push('<line x1="' + (width - 24) + '" x2="' + (width - 24) + '" y1="' + yFor(38) + '" y2="' + yFor(18) + '" class="notation-bar"/>');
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
      "Gb": [32, 18], "Cb": [35, 21], "Fb": [31, 17],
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
    var placed = [];
    groups.forEach(function (group, i) {
      var x = startX + i * colW;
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
        if (byPitch[k].d - byPitch[k - 1].d <= 1 && byPitch[k].dx === byPitch[k - 1].dx) {
          byPitch[k].dx = byPitch[k - 1].dx === 0 ? 13 : 0;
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
      if (satb) {
        // One stem per voice: soprano/tenor up, alto/bass down.
        notes.forEach(function (nt) {
          var up = nt.voice % 2 === 0;
          var sx = nt.x + (up ? 6.5 : -6.5);
          var len = 32;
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
          var sx = x + (up || displaced ? 6.5 : -6.5);
          var ys = sub.map(function (n) { return n.y; });
          var y1 = up ? Math.max.apply(null, ys) : Math.min.apply(null, ys);
          var y2 = up ? Math.min.apply(null, ys) - 32 : Math.max.apply(null, ys) + 32;
          out.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + y1 + '" y2="' + y2 + '" class="notation-stem"/>');
        });
      }
      // accidentals, staggered when close together
      var accs = notes.filter(function (nt) {
        var prev = i > 0 ? placed[i - 1][nt.voice] : null;
        var respelled = prev && prev.midi === nt.midi &&
          (prev.n.letter !== nt.n.letter || prev.n.acc !== nt.n.acc);
        // No sign when the note already matches the key signature
        // (E♭ under three flats, or a natural with no signature);
        // a cancelling natural (B♮ against the signature's B♭) shows ♮.
        if (!respelled && nt.n.acc === (keyAcc[nt.n.letter] || "")) return false;
        if (prev && prev.midi === nt.midi && !respelled) return false;
        nt.showAcc = nt.n.acc || "♮";
        return true;
      })
        .sort(function (a, b2) { return a.y - b2.y; });
      var lastY = -99, level = 0;
      accs.forEach(function (nt) {
        level = (nt.y - lastY < 20) ? level + 1 : 0;
        lastY = nt.y;
        out.push('<text x="' + (nt.x - 20 - level * 13) + '" y="' + (nt.y + 6) +
          '" font-size="24" class="notation-accidental example-accidental">' + (nt.showAcc || nt.n.acc) + '</text>');
      });
      notes.forEach(function (nt) {
        out.push('<ellipse cx="' + nt.x + '" cy="' + nt.y + '" rx="6.6" ry="4.3" ' +
          'transform="rotate(-18 ' + nt.x + ' ' + nt.y + ')" class="notation-note"/>');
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
          if (!nx || nx.midi !== nt.midi || nx.n.letter !== nt.n.letter) return;
          var dir = satb ? (v % 2 === 0 ? -1 : 1) : (nt.treble ? -1 : 1);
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
            (nx.x - 8) + ' ' + y2 + '" fill="none" class="notation-stem"/>');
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
  // Attach a notation figure to every static listening example.
  document.querySelectorAll("[data-play]").forEach(function (btn) {
    if (btn.closest(".example-notation-wrap")) return;
    var groups = btn.getAttribute("data-play").split(";").map(function (group) {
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
    figure.innerHTML = '<div class="notation-scroll">' +
      notationSVG(groups, parseSpell(btn.getAttribute("data-spell")), btn.getAttribute("data-key"), btn.getAttribute("data-time")) + "</div>";
    btn.replaceWith(wrap);
    wrap.append(figure, btn);
  });
  // data-play="48,52,55;55,59,62" — chord groups separated by ";".
  // Delegated so playable examples also work inside the lesson modal clone.
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-play]");
    if (!btn) return;
    var wrap = btn.closest(".example-notation-wrap");
    playGroups(btn.getAttribute("data-play").split(";").map(function (group) {
      return group.split(",").map(Number);
    }), btn, { onStep: function (i) { highlightColumn(wrap, i); } });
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
        highlightColumn(figure, i);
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
      if (playingBtn) { stopPlayback();
        if (window.SallyBackgroundMusic) window.SallyBackgroundMusic.release("harmony"); }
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
        '<div class="example-notation-wrap"><figure class="harmony-figure example-notation" dir="ltr">' +
        '<div class="notation-scroll">' + notationSVG(current.notes, current.spell || {}, current.key, current.time) + "</div></figure>" +
        '<p><button type="button" class="btn btn-ghost" data-path-play>' + T.hear[lang] + "</button></p></div>" +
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
        var wrap = e.currentTarget.closest(".example-notation-wrap");
        playGroups(current.notes, e.currentTarget,
          { onStep: function (i) { highlightColumn(wrap, i); } });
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
  // Side lesson map: ordered topic-to-topic navigation (Sally, 2026-12-25).
  var mapBtn = document.getElementById("harmonyMapBtn");
  var mapPanel = document.getElementById("harmonyMapPanel");
  if (mapBtn && mapPanel) {
    var mapClose = mapPanel.querySelector(".harmony-map-close");
    function setMap(open, focus) {
      mapPanel.hidden = !open;
      mapBtn.setAttribute("aria-expanded", String(open));
      if (open && focus !== false && mapClose) mapClose.focus();
      if (!open && focus !== false) mapBtn.focus();
    }
    mapBtn.addEventListener("click", function () { setMap(mapPanel.hidden); });
    if (mapClose) mapClose.addEventListener("click", function () { setMap(false); });
    mapPanel.querySelectorAll("a[href^='#']").forEach(function (a) {
      a.addEventListener("click", function () { setMap(false, false); });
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
