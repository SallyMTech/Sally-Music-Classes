import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  romanInMajor, triad, figuredBass, classifyCadence, findParallels,
  checkVoicing, COVERAGE, WORKED_EXAMPLES, HARMONY_QUESTIONS, HARMONY_LEVELS, questionsForLevel,
  emptyHarmonyProgress, applyHarmonyAnswer, nextHarmonyQuestion, explainHarmonyAnswer,
} from "../js/harmony-logic.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("harmony.html");

test("roman numerals, triads, figured bass", () => {
  assert.deepEqual([1,2,3,4,5,6,7].map(romanInMajor),
    ["I","ii","iii","IV","V","vi","vii°"]);
  assert.equal(romanInMajor(8), null);
  assert.deepEqual(triad(0, "major"), [0, 4, 7]);       // C–E–G
  assert.deepEqual(triad(2, "minor"), [2, 5, 9]);       // D–F–A
  assert.deepEqual(triad(11, "diminished"), [11, 2, 5]); // B–D–F
  assert.deepEqual(triad(0, "augmented"), [0, 4, 8]);    // C–E–G# major third
  assert.equal(triad(0, "unknown"), null);               // no silent minor
  assert.deepEqual(triad(-1, "major"), [11, 3, 6]);      // root normalised
  assert.equal(figuredBass(0), ""); assert.equal(figuredBass(1), "6");
  assert.equal(figuredBass(2), "6/4");
});

test("cadence classification", () => {
  assert.equal(classifyCadence("V", "I"), "authentic");
  assert.equal(classifyCadence("IV", "I"), "plagal");
  assert.equal(classifyCadence("V", "vi"), "deceptive");
  assert.equal(classifyCadence("I", "V"), "half");
  assert.equal(classifyCadence("I", "IV"), "other");
  assert.equal(classifyCadence("V", "V"), "other");       // prolongation, no cadence
  assert.equal(classifyCadence("V", "V7"), "other");
  assert.equal(classifyCadence("V7", "I"), "authentic");
  assert.equal(classifyCadence("V", "i"), "authentic");
  assert.equal(classifyCadence("V6/5", "I"), "authentic");
  assert.equal(classifyCadence("iv", "i"), "plagal");
  assert.equal(classifyCadence("V", "VI"), "deceptive");
  assert.equal(classifyCadence("ii", "V"), "half");
});

test("parallels and SATB voicing checks", () => {
  // Every voice stepping up I -> ii creates parallel octaves/fifths.
  assert.ok(findParallels([72,64,55,48], [74,65,57,50]).length >= 1);
  // Keeping a common tone I -> V is clean.
  assert.deepEqual(checkVoicing([67,64,60,48]), []);
  assert.deepEqual(checkVoicing([67,62,59,43], [67,64,60,48]), []);
  assert.ok(checkVoicing([64,67,60,48]).includes("voice-crossing"));
  assert.ok(checkVoicing([79,60,55,48]).includes("spacing"));
  assert.ok(checkVoicing([84,64,60,48]).includes("range:soprano"));
  assert.ok(checkVoicing([74,65,57,50], [72,64,55,48])
    .some((p) => p.startsWith("parallel-")));
  // P5 -> P8 by similar motion is consecutive perfect intervals, a
  // distinct fault from parallel fifths/octaves (same kind twice).
  const cons = findParallels([57, 50], [55, 43]);
  assert.deepEqual(cons.map((p) => p.kind), ["consecutive-perfect"]);
  assert.deepEqual(findParallels([62, 50], [60, 48]).map((p) => p.kind), ["octave"]);
});

test("coverage matrix is complete: every roadmap topic available (Sally 2026-12-24: «شو قيد الإعداد كمله»)", () => {
  const available = COVERAGE.filter((c) => c.status === "available");
  assert.equal(available.length, 30);
  assert.equal(COVERAGE.filter((c) => c.status === "planned").length, 0);
  for (const id of ["nonchord-tones","diatonic-sevenths",
    "secondary-dominants","tonicization-modulation","sequences","modal-mixture","neapolitan","augmented-sixth"])
    assert.equal(COVERAGE.find((c) => c.id === id)?.status, "available", id);
  for (const id of ["phrase-structure","enharmonic-reinterpretation","large-form-analysis"])
    assert.equal(COVERAGE.find((c) => c.id === id)?.status, "available", id);
  // Every prerequisite except the entry point is itself in the matrix.
  assert.deepEqual(COVERAGE.map((c) => c.lesson), Array.from({length:30},(_,i)=>i+1));
  const ids = new Set(COVERAGE.map((c) => c.id));
  for (const c of COVERAGE)
    assert.ok(c.prereq === "staff-notes" || ids.has(c.prereq), c.id);
});


test("harmony map is ordered 1-30 with a side navigation button (Sally, 2026-12-25)", () => {
  assert.match(html, /id="harmonyMapBtn"[^>]*aria-controls="harmonyMapPanel"/);
  assert.match(html, /id="harmonyMapPanel"[^>]*hidden/);
  const panel = html.slice(html.indexOf('id="harmonyMapPanel"'), html.indexOf('<main id="main">'));
  const coverage = html.slice(html.indexOf('id="coverage"'));
  for (const part of [panel, coverage]) {
    const nums = [...part.matchAll(/<a href="#lesson-[^"]+" data-ar="[^"]*" data-en="Lesson (\d+):/g)].map((m) => Number(m[1]));
    assert.deepEqual(nums, Array.from({length:30},(_,i)=>i+1));
  }
  for (const c of COVERAGE) assert.ok(panel.includes(`href="${c.href}"`), c.href);
});

test("every game question has bilingual explanation and a valid answer", () => {
  assert.ok(HARMONY_QUESTIONS.length >= 6);
  for (const q of HARMONY_QUESTIONS) {
    assert.ok(q.q.ar && q.q.en && q.why.ar && q.why.en, q.id);
    assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.id);
    assert.ok(q.notes.flat().every((n) => n >= 36 && n <= 84), q.id);
  }
  for (const g of ["cadence-detective","roman-numeral","voice-leading-repair","four-voice-puzzle"])
    assert.ok(HARMONY_QUESTIONS.some((q) => q.game === g), g);
});

test("harmony page: bilingual lessons, explanation before practice, games", () => {
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /id="langToggle"/);
  assert.match(html, /© 2027 Sally Gharzuzi/);
  assert.match(html, /third-party material belongs to its owners/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /background-music\.js/);
  for (const id of ["lesson-intervals","lesson-triads","lesson-satb",
    "lesson-voiceleading","lesson-cadences","lesson-figured",
    "game-cadence","game-roman","game-repair","game-key-signature","game-time-signature","game-satb","coverage"])
    assert.ok(html.includes(`id="${id}"`), id);
  // Explanation visible before practice, mastery checks, audible examples.
  assert.ok((html.match(/harmony-q/g) || []).length >= 10);
  assert.ok((html.match(/data-check="harmony-/g) || []).length >= 6);
  assert.ok((html.match(/data-play=/g) || []).length >= 10);
  assert.ok((html.match(/data-why-ar=/g) || []).length >= 10);
  // Sally (2027-01-01) deleted both intro sentences in all languages.
  assert.doesNotMatch(html, /كيف تتحرك الأكوردات|الإتقان الحقيقي أهم من العملات|Real mastery matters more than coins|שליטה אמיתית חשובה יותר ממטבעות/);
  assert.doesNotMatch(html, /تحت كل درس: ما الفكرة|الشرح ظاهر قبل التدريب ويبقى ظاهرًا بعده|Under every lesson: what, why and how|מתחת לכל שיעור: מה, למה ואיך/);
  // Coverage honesty + maqam/Bagrut distinctions.
  assert.doesNotMatch(html, /قيد الإعداد|status-planned/);
  assert.match(html, /لا يُختزل إلى سلالم غربية/);
  assert.match(html, /أحدث تعميم رسمي لوزارة التربية/);
  // Original curriculum; textbook cited as reading only, never reproduced.
  assert.match(html, /Harmony and Voice Leading \(Aldwell \/ Schachter \/ Cadwallader\)/);
  assert.match(html, /قراءة اختيارية موصى بها فقط/);
  // No payment/booking interference on a learning page.
  assert.doesNotMatch(html, /bitpay\.co\.il|id="bitBtn"/);
});

test("harmony path: five gradual levels, every wrong choice explains the mistake", () => {
  assert.equal(HARMONY_LEVELS.length, 5);
  assert.deepEqual(HARMONY_LEVELS.map((l) => l.level), [1, 2, 3, 4, 5]);
  for (const l of HARMONY_LEVELS) {
    assert.ok(l.name.ar && l.name.en && l.name.he, l.id);
    assert.ok(questionsForLevel(l.level).length >= 2, l.id);
  }
  for (const q of HARMONY_QUESTIONS) {
    assert.ok(q.level >= 1 && q.level <= 5, q.id);
    assert.equal(q.mistakes.length, q.choices.length, q.id);
    q.choices.forEach((c, i) => {
      if (i === q.answer) assert.equal(q.mistakes[i], null, q.id);
      else for (const lang of ["ar", "en", "he"])
        assert.ok(q.mistakes[i][lang].length > 20, `${q.id} choice ${i} ${lang}`);
    });
    // Wrong-answer feedback names the mistake and the correct answer.
    const wrong = q.choices.findIndex((_, i) => i !== q.answer);
    for (const lang of ["ar", "en", "he"]) {
      const fb = explainHarmonyAnswer(q, wrong, lang);
      assert.equal(fb.correct, false);
      assert.ok(fb.text.includes(q.mistakes[wrong][lang]), `${q.id} ${lang}`);
      assert.ok(fb.text.includes(q.choices[q.answer][lang]), `${q.id} ${lang}`);
    }
    assert.equal(explainHarmonyAnswer(q, q.answer, "ar").correct, true);
  }
});

test("adaptive difficulty: streaks level up, mistakes step back, bounds held", () => {
  let p = emptyHarmonyProgress();
  const q1 = questionsForLevel(1)[0];
  for (let i = 0; i < 3; i++) p = applyHarmonyAnswer(p, q1, true).progress;
  assert.equal(p.level, 2); assert.equal(p.unlocked, 2); assert.ok(p.xp > 0);
  const q2 = questionsForLevel(2)[0];
  p = applyHarmonyAnswer(p, q2, false).progress;
  assert.equal(p.level, 2); // one mistake: stay, explain, retry
  const down = applyHarmonyAnswer(p, q2, false);
  assert.equal(down.moved, "down"); assert.equal(down.progress.level, 1);
  // Floor and ceiling.
  let low = emptyHarmonyProgress();
  low = applyHarmonyAnswer(low, q1, false).progress;
  low = applyHarmonyAnswer(low, q1, false).progress;
  assert.equal(low.level, 1);
  let high = { ...emptyHarmonyProgress(), level: 5, unlocked: 5 };
  const q5 = questionsForLevel(5)[0];
  for (let i = 0; i < 3; i++) high = applyHarmonyAnswer(high, q5, true).progress;
  assert.equal(high.level, 5);
  // Next question comes from the current level, unseen first.
  const fresh = nextHarmonyQuestion(emptyHarmonyProgress(), () => 0);
  assert.equal(fresh.level, 1);
  // Page wires the progression game in.
  assert.match(html, /id="game-harmony-path"/);
  assert.match(html, /id="harmony-path-game"/);
  assert.match(read("js/harmony.js"), /explainHarmonyAnswer/);
  assert.match(read("js/harmony.js"), /sally-harmony-progress/);
});

test("worked examples: verified SATB pitches, ranges, spacing, parallels", () => {
  assert.deepEqual(WORKED_EXAMPLES.map((t) => t.id),
    ["worked-progression", "worked-v7", "worked-cadences", "worked-parallels"]);
  // Chord-tone pitch classes relative to the tonic, by Roman numeral.
  const TONES = { I: [0, 4, 7], ii: [2, 5, 9], IV: [5, 9, 0],
                  V: [7, 11, 2], V7: [7, 11, 2, 5] };
  for (const topic of WORKED_EXAMPLES) {
    assert.ok(topic.examples.length >= 2, topic.id);
    for (const ex of [...topic.examples, ...topic.comparisons]) {
      assert.equal(ex.chords.length, ex.roman.length, ex.id);
      ex.chords.forEach((chord, i) => {
        assert.equal(chord.length, 4, `${ex.id} SATB`);
        // Every pitch belongs to the named chord in the named key.
        const allowed = TONES[ex.roman[i]].map((pc) => (pc + ex.tonicPc) % 12);
        for (const midi of chord)
          assert.ok(allowed.includes(midi % 12), `${ex.id} ${ex.roman[i]} midi ${midi}`);
        // Ranges, voice order and upper-voice spacing always hold, even
        // in the deliberately faulty comparisons.
        const problems = checkVoicing(chord, i ? ex.chords[i - 1] : null);
        assert.deepEqual(problems.filter((p) => !p.startsWith("parallel-")), [],
          `${ex.id} chord ${i}`);
        if (ex.kind === "correct" || ex.kind === "corrected")
          assert.deepEqual(problems, [], `${ex.id} chord ${i} clean`);
      });
      // Faulty parallel-motion examples/comparisons really flag parallels;
      // the V7/cadence mistakes are tendency/labelling errors, not parallels.
      const flagged = ex.chords.some((c, i) => i &&
        findParallels(ex.chords[i - 1], c).length > 0);
      if (["progression-mistake", "parallels-fifths", "parallels-octaves"].includes(ex.id))
        assert.ok(flagged, ex.id);
    }
  }
  // Tendency resolution is literal: V7 leading tone up, seventh down.
  const v7 = WORKED_EXAMPLES[1].examples[0].chords; // C major: F/B -> E/C
  assert.deepEqual([v7[0][0], v7[1][0], v7[0][1], v7[1][1]], [65, 64, 59, 60]);
  const v7bad = WORKED_EXAMPLES[1].comparisons[0].chords;
  assert.equal(v7bad[1][0], 67); // seventh wrongly rises F->G, third missing
  assert.ok(!v7bad[1].some((m) => m % 12 === 4));
});

test("worked-example lessons: sequence, notation, audio, feedback + retry", () => {
  const section = html.slice(html.indexOf('id="worked-examples"'),
                             html.indexOf('id="advanced-lessons"'));
  assert.ok(section.length > 0);
  // Trilingual throughout the new section.
  const count = (re) => (section.match(re) || []).length;
  assert.equal(count(/data-ar=/g), count(/data-en=/g));
  assert.equal(count(/data-ar=/g), count(/data-he=/g));
  assert.equal(count(/data-why-ar=/g), 20); // 4 worked examples x 5 section-game questions
  assert.equal(count(/data-why-ar=/g), count(/data-why-he=/g));
  for (const topic of WORKED_EXAMPLES) {
    const start = section.indexOf(`id="${topic.id}"`);
    assert.ok(start >= 0, topic.id);
    const rest = section.slice(start);
    const end = rest.indexOf('<article class="lesson worked-lesson"', 10);
    const art = end > 0 ? rest.slice(0, end) : rest;
    // Exact lesson sequence: objective -> explanation -> two examples ->
    // mistake vs corrected -> guided -> independent.
    const stages = [...art.matchAll(/data-stage="([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(stages, ["objective", "explanation", "example", "example",
      "mistake", "guided", "independent"], topic.id);
    // 5-question Games of Harmony and Music Theory per section.
    assert.equal((art.match(/class="harmony-q(?:\s|")/g) || []).length, 5, topic.id);
    assert.equal((art.match(/data-retry/g) || []).length, 5, topic.id);
    assert.equal((art.match(/harmony-feedback/g) || []).length, 5, topic.id);
    // Staff-like SATB notation: key + Roman numerals caption, voice labels.
    for (const label of ["Soprano (S)", "Alto (A)", "Tenor (T)", "Bass (B)", "𝄞", "𝄢"])
      assert.ok(art.includes(label), `${topic.id} ${label}`);
    assert.match(art, /Roman numerals:/);
    assert.match(art, /Key: (C|F|G) major/);
    // Every example/comparison is playable with exactly the verified MIDI.
    for (const ex of [...topic.examples, ...topic.comparisons]) {
      const play = ex.chords.map((c) => c.join(",")).join(";");
      assert.ok(art.includes(`data-example="${ex.id}"`), ex.id);
      assert.ok(art.includes(`data-play="${play}"`), ex.id);
    }
    // Step-by-step reasoning lists follow the examples.
    assert.ok((art.match(/<ol>/g) || []).length >= 2, topic.id);
    assert.ok((art.match(/<li data-ar=/g) || []).length >= 6, topic.id);
  }
  // Named starting topics are all present.
  for (const s of ["I–IV–V–I", "V7", "Perfect Authentic Cadence", "Half Cadence",
                   "Parallel Fifths", "Parallel Octaves"])
    assert.ok(section.includes(s), s);
  // Delegated audio/practice so modal clones work; wrong answers do not
  // reveal the correct choice and retry resets the question.
  const js = read("js/harmony.js");
  assert.match(js, /closest\("\[data-play\]"\)/);
  assert.match(js, /closest\("\.harmony-q \[data-choice\]"\)/);
  assert.match(js, /data-retry/);
  assert.match(js, /choice-wrong/);
});

test("major/minor lab: glosses, original images, music, expanded questions", () => {
  const section = html.slice(html.indexOf('id="major-minor-lab"'), html.indexOf('id="worked-examples"'));
  assert.ok(section.length > 5000);
  for (const s of ["الماجور (Major)", "المينور (Minor)", "C Major", "A Minor", "Relative Major/Minor", "Parallel Major/Minor", "Harmonic Minor", "Voice Leading"])
    assert.ok(section.includes(s), s);
  assert.ok((section.match(/<svg/g) || []).length >= 5);
  // Real notation lab: grand-staff images, audible examples, synced steps.
  const notation = section.slice(section.indexOf('id="notation-lab"'), section.indexOf('id="major-minor-third"'));
  assert.equal((notation.match(/class="harmony-figure notation-figure"/g) || []).length, 3);
  assert.equal((notation.match(/data-notation-play=/g) || []).length, 7); // + classical example
  assert.equal((notation.match(/data-notation-slow/g) || []).length, 3);
  assert.equal((notation.match(/notation-column/g) || []).length, 8);
  for (const s of ["𝄞", "𝄢", "C Major", "C Minor", "I–V–I", "i–V–i", "ما الذي نراه؟", "ما الذي نسمعه؟"])
    assert.ok(notation.includes(s), s);
  const harmonyJs = read("js/harmony.js");
  assert.match(harmonyJs, /data-notation-play/);
  assert.match(harmonyJs, /notation-column/);
  assert.match(harmonyJs, /onStep/);
  assert.match(read("css/styles.css"), /notation-column\.is-current/);
  assert.ok((section.match(/data-play=/g) || []).length >= 8);
  // Notation lab + 3 major/minor subsections, 5 game questions each.
  assert.equal((section.match(/class="harmony-q(?:\s|")/g) || []).length, 20);
  assert.equal((section.match(/data-why-ar=/g) || []).length, 20);
  assert.equal((section.match(/data-ar=/g) || []).length, (section.match(/data-en=/g) || []).length);
  assert.equal((section.match(/data-ar=/g) || []).length, (section.match(/data-he=/g) || []).length);
  assert.doesNotMatch(section, /دو الكبير(?!\s*\()/);
  assert.doesNotMatch(section, /لا الصغير(?!\s*(?:\(|الطبيعي|الهارموني))/);
  assert.match(read("css/styles.css"), /harmony-figure/);
});

test("harmony examples never overlap: stop toggle, master limiter", () => {
  const js = read("js/harmony.js");
  assert.match(js, /createDynamicsCompressor/);
  assert.match(js, /function stopPlayback/);
  assert.match(js, /wasPlaying/);
  assert.match(js, /aria-pressed/);
  assert.match(js, /playGroups\(current\.notes/);
  assert.match(read("css/styles.css"), /is-playing/);
});

test("advanced harmony lessons 7-17: trilingual, audible, explained practice", () => {
  const section = html.slice(html.indexOf('id="advanced-lessons"'),
                             html.indexOf('id="harmony-games"'));
  assert.ok(section.length > 10000);
  const count = (re) => (section.match(re) || []).length;
  assert.equal(count(/data-ar=/g), count(/data-en=/g));
  assert.equal(count(/data-ar=/g), count(/data-he=/g));
  // Lessons 7-30 (5 game questions each) + YouTube guided listening (5).
  assert.equal(count(/class="harmony-q(?:\s|")/g), 125);
  assert.equal(count(/data-why-ar=/g), 125);
  assert.equal(count(/data-play=/g), 115); // incl. section-game notation/audio examples
  assert.equal(count(/data-check="lesson-/g), 24);
  for (const id of ["lesson-nonchord","lesson-sevenths","lesson-secondary","lesson-modulation","lesson-mixture","lesson-neapolitan","lesson-augmented-sixth","lesson-sequences","lesson-phrase","lesson-enharmonic","lesson-large-form"])
    assert.ok(section.includes(`id="${id}"`), id);
  for (const term of ["Suspension","Seventh Chords","Secondary Dominants","Modulation","V/V","V/vi","Pivot Chord","Modal Mixture","Neapolitan","Augmented Sixth","Chromatic Sequences","N⁶","♭VI","Phrase Structure","Enharmonic Reinterpretation","Harmonic Analysis"])
    assert.ok(section.includes(term), term);
});

// Sally 2026-12-24: «اعمله بطريقة بتشرح بالتفصيل واي حدا بفوت بفهم» —
// every lesson carries a detailed plain-language walkthrough (simple
// idea, ordered steps, worked example, self-check) in all 3 languages.
test("every harmony lesson has a detailed step-by-step explanation", () => {
  const ids = ["lesson-intervals","lesson-triads","lesson-satb",
    "lesson-voiceleading","lesson-cadences","lesson-figured",
    "lesson-nonchord","lesson-sevenths","lesson-secondary",
    "lesson-modulation","lesson-mixture","lesson-neapolitan",
    "lesson-augmented-sixth","lesson-sequences","lesson-phrase",
    "lesson-enharmonic","lesson-large-form","lesson-key-scales-modes","lesson-rhythm-meter","lesson-counterpoint","lesson-tonic-dominant-elaboration","lesson-submediant-areas","lesson-predominant-sevenths","lesson-inversion-techniques","lesson-figuration","lesson-leading-tone-sevenths","lesson-added-dissonance","lesson-other-chromatic","lesson-chromatic-large","lesson-keyboard-reduction"];
  assert.equal((html.match(/class="lesson-detail"/g) || []).length, 30);
  for (const id of ids) {
    const start = html.indexOf(`id="${id}"`);
    assert.ok(start >= 0, id);
    const lesson = html.slice(start, html.indexOf("</article>", start));
    assert.ok(lesson.includes('class="lesson-detail"'), id + " detail");
    const dStart = lesson.indexOf('class="lesson-detail"');
    const detail = lesson.slice(dStart, lesson.indexOf("</div>", dStart));
    const count = (re) => (detail.match(re) || []).length;
    // heading + plain idea + 4 steps + example + self-check
    // + deeper-analysis heading + paragraph (ChatGPT PR #8, 2026-12-24)
    assert.equal(count(/data-ar=/g), 10, id + " ar elements");
    assert.equal(count(/data-ar=/g), count(/data-en=/g), id + " en parity");
    assert.equal(count(/data-ar=/g), count(/data-he=/g), id + " he parity");
    assert.ok(detail.includes("شرح مفصّل خطوة بخطوة"), id + " ar heading");
    assert.ok(detail.includes("Detailed step-by-step explanation"), id + " en heading");
    for (const banned of ["بيت الموسيقى","الموسيقى تُعلَّم بابتسامة","بالقلب أولًا"])
      assert.ok(!detail.includes(banned), id + " banned phrase");
  }
  assert.match(read("css/styles.css"), /\.lesson-detail\{/);
});

test("every harmony listening example carries notation (Sally 2026-12-24)", () => {
  const js = read("js/harmony.js");
  const css = read("css/styles.css");
  // Static examples: renderer attaches a grand-staff figure to each
  // data-play button, drawn from the exact pitches it plays, with the
  // heard column highlighted; the path game's listening question too.
  assert.match(js, /querySelectorAll\("\[data-play\],\[data-notation-play\]"\)/); // incl. classical/PD examples: score actually rendered (QA 2026-12-31)
  assert.match(js, /example-notation-wrap/);
  assert.match(js, /notationSVG\(groups, parseSpell/);
  assert.match(js, /notationSVG\(current\.notes/);
  assert.match(js, /highlightColumn\(wrap, i\)/);
  assert.match(css, /\.example-notation/);
  // Flat spellings where the lesson needs them (Eb/Ab/Db/Bb, not sharps).
  for (const spell of ["63:Eb", "56:Ab", "68:Ab", "63:Eb,73:Db,56:Ab",
      "70:Bb,46:Bb", "44:Ab"])
    assert.ok(html.includes(`data-spell="${spell}"`), spell);
  assert.ok((html.match(/data-play=/g) || []).length >= 50);
  // Notation lab figures remain.
  assert.equal((html.match(/data-notation-play=/g) || []).length, 106); // 6 lab + 39 classical + 30 PD real-music x2 (listen+slow), 2026-12-31
});

// Sally 2026-12-24 (14:00): «الصور واختيار النوتات مش صحيح… اتأكدوا من
// النوتات والأوكتاف الصح بالأمثلة وصوت الأمثلة يكون صح» — notation/octave
// audit: ties must read as joining the voice they join (never E→E♭ or
// A→G♯), noteheads are filled, key signatures are drawn where the text
// names them, tied voices sustain instead of re-striking, and the
// voice-leading arrows move in the direction the pitches move.
test("notation audit: ties, filled heads, key signatures, sustained ties", () => {
  const js = read("js/harmony.js");
  const css = read("css/styles.css");
  // Filled noteheads (stemmed notes are not hollow half notes).
  assert.match(css, /\.notation-note\{fill:#2b1b1b/);
  // Static lab ties: soprano G ties above the heads, alto E ties below
  // the alto heads — none at the neighbouring voice's pitch level.
  for (const arc of ["M263 108 Q360 100 457 108", "M223 108 Q300 101 377 108",
      "M403 108 Q480 101 557 108", "M223 143 Q300 149 377 143",
      "M403 143 Q480 149 557 143"])
    assert.ok(html.includes(arc), arc);
  for (const bad of ["M263 131 Q360 145 457 131", "M223 121 Q300 107 377 121"])
    assert.ok(!html.includes(bad), bad);
  // Generated ties flip away from a close neighbouring voice and flatten.
  assert.match(js, /Math\.abs\(nb\.d - nt\.d\) <= 2/);
  assert.match(js, /nx\.midi !== nt\.midi/);
  // Tied voices sustain in playback, not re-struck.
  assert.match(js, /groups\[i - 1\]\[v\] === n\) return; \/\/ tied: hold/);
  // Key signatures: F major one flat, G major one sharp, and every
  // C-minor example three flats (B♭ E♭ A♭, in that order) at the start
  // of both staves — not E♭/A♭ accidentals chord by chord.
  assert.ok(html.includes('data-key="Bb"'));
  assert.equal((html.match(/data-key="F#"/g) || []).length, 37); // incl. PD real-music examples (listen+slow), 2026-12-31
  assert.equal((html.match(/data-key="Bb,Eb,Ab"/g) || []).length, 19); // incl. PD examples x2
  // Fixed sign positions: treble line/space, bass one octave lower.
  for (const pos of ['"Bb": [34, 20]', '"Eb": [37, 23]', '"Ab": [33, 19]',
      '"Db": [36, 22]', '"Gb": [32, 18]', '"F#": [38, 24]', '"C#": [35, 21]',
      '"G#": [39, 25]'])
    assert.ok(js.includes(pos), pos);
  // A note matching the signature carries no sign; a cancelling
  // natural (B♮ in C minor) does.
  assert.match(js, /nt\.n\.acc !== state/);
  assert.match(js, /courtesy sign/);
  // Bass arrow rises A2→E3 (it used to dip down while the pitch rose).
  assert.ok(html.includes("M150 170 L320 153 L490 170"));
  assert.ok(!html.includes("M150 165 L320 178 L490 165"));
  // Keyboard legend separates the Major E from the Minor E♭.
  assert.ok(html.includes(">Minor</text>") && html.includes(">Major</text>"));
  // I–ii share no common tone: repair advice must not claim one.
  assert.ok(!html.includes("move the soprano against the bass or keep a common tone"));
  assert.ok(html.includes("I and ii share no common tone"));
  // Lesson 1 names the diminished fifth its own example plays (B–F).
  assert.ok(html.includes("a diminished fifth resolving to C–E"));
});

// Sally 2026-12-25: «انتبه لموضوع ال time signature والkeys» — every
// notation example shows a time signature at the start of the staff,
// after the clef and after the key signature (flats/sharps first, in
// their fixed order and count), top number over bottom number in both
// staves; barlines group the beats by that meter.
test("time signatures after clef and key signature, barlines by meter", () => {
  const js = read("js/harmony.js");
  const css = read("css/styles.css");
  assert.match(js, /function notationSVG\(groups, overrides, keySig, timeSig, opts\)/);
  assert.match(js, /btn\.getAttribute\("data-time"\)/);
  assert.match(js, /current\.time/);
  // Digits sit right of the key-signature signs: timeX grows with the
  // number of flats/sharps, and the first note starts after the digits.
  assert.match(js, /var timeX = 84 \+ keySigns\.length \* 13;/);
  assert.match(js, /var startX = timeX \+ 44;/);
  assert.match(js, /class="notation-time"/);
  assert.match(css, /\.notation-time\{font:700 19px Georgia,serif/);
  // Default meters and the lesson-19 explicit counts.
  assert.match(js, /count <= 2 \? "2\/4" : count === 3 \? "3\/4" : "4\/4"/);
  assert.ok(html.includes('data-time="4/4"'));
  assert.ok(html.includes('data-time="3/4"'));
  // Barlines only after a full bar of beats, not between every chord.
  assert.match(js, /inBar % beatsPerBar !== 0/);
  // Static notation-lab figures carry their time signature too
  // (2/4 comparison, 3/4 I–V–I and i–V–i; no sharps/flats there).
  assert.equal((html.match(/class="notation-time"/g) || []).length, 12);
  assert.ok(html.includes("time signature 2/4"));
  assert.equal((html.match(/time signature 3\/4/g) || []).length, 2);
});

// Sally 2026-12-24: legal YouTube music examples for Harmony. Only
// performances published by the rights-holding ensemble/label or an
// authorised channel, linked externally — never embedded, downloaded,
// clipped, or shown with copied thumbnails.
test("youtube examples: official external links only, no embeds", () => {
  const start = html.indexOf('id="youtube-examples"');
  const games = html.indexOf('id="harmony-games"');
  assert.ok(start > html.indexOf('id="advanced-lessons"') && start < games);
  const section = html.slice(start, games);
  const links = [...section.matchAll(/href="(https:\/\/www\.youtube\.com\/watch\?v=[^"]+)"/g)]
    .map((m) => m[1]);
  assert.deepEqual(links, [
    "https://www.youtube.com/watch?v=5RCEegJ6i_4", // Bach BWV 253, Netherlands Bach Society
    "https://www.youtube.com/watch?v=xCqWH9bKzQE", // Bach BWV 846, Netherlands Bach Society
    "https://www.youtube.com/watch?v=soIQ52hkMXw", // Pachelbel Canon, Voices of Music
    "https://www.youtube.com/watch?v=zzY-luryRLo", // Chopin Op.28 No.4, Deutsche Grammophon
    "https://www.youtube.com/watch?v=ndXSKjpjwEY", // Wagner Tristan, DG / Universal
    "https://www.youtube.com/watch?v=NoMrWiFL5mU", // Debussy Clair de lune, DG / Universal
    "https://www.youtube.com/watch?v=CSVyDfJST1M", // Liszt Liebestraum No.3, Sony Classical
    "https://www.youtube.com/watch?v=trg287NCS-Q", // Durham University, Bach chorales lesson
    "https://www.youtube.com/watch?v=LHtwQX_kCOE", // Mozart K.331/I theme, Pires, DG / Universal
    "https://www.youtube.com/watch?v=5O9XIvkC-rk", // Mozart K.545/I, Lang Lang, Deutsche Grammophon
  ]);
  // Every link opens externally and safely; nothing is embedded.
  assert.equal((section.match(/target="_blank" rel="noopener noreferrer"/g) || []).length, 10);
  assert.ok(!/<iframe|youtube-nocookie|autoplay/i.test(section));
  assert.ok(!/ytimg|img\.youtube/i.test(section));
  // Performer/label credit stays with each card, in all three languages.
  for (const credit of ["Netherlands Bach Society", "Voices of Music",
      "Deutsche Grammophon", "Sony Classical", "Universal Music Group", "Durham University"])
    assert.ok(section.includes(credit), credit);
  // Hero no longer claims the external performances are original.
  assert.ok(html.includes("روابط يوتيوب أداءات خارجية لأصحابها"));
  // Arabic narration: new section recording inserted at its target index.
  const manifest = JSON.parse(read("assets/audio/narration-ar/manifest.json"));
  assert.equal(manifest["harmony.html"].length, 55);
  assert.ok(manifest["harmony.html"][45].f.startsWith("harmony-"));
  assert.ok(manifest["harmony.html"][46].f.startsWith("harmony-"));
});

// Sally 2026-12-25: «شرح من يوتيوب على كل موضوع» — one extra YouTube
// explanation box at the end of every numbered Harmony lesson (1-30),
// external links only to the creators' own educational channels, with
// channel credit and a watch-focus line in all three languages. Never
// embedded, downloaded, clipped, or shown with copied thumbnails.
test("youtube explanation box in every harmony lesson 1-30", () => {
  const lessonIds = [
    "lesson-intervals","lesson-triads","lesson-satb","lesson-voiceleading",
    "lesson-cadences","lesson-figured","lesson-nonchord","lesson-sevenths",
    "lesson-secondary","lesson-modulation","lesson-mixture","lesson-neapolitan",
    "lesson-augmented-sixth","lesson-sequences","lesson-phrase","lesson-enharmonic",
    "lesson-large-form","lesson-key-scales-modes","lesson-rhythm-meter",
    "lesson-counterpoint","lesson-tonic-dominant-elaboration",
    "lesson-submediant-areas","lesson-predominant-sevenths",
    "lesson-inversion-techniques","lesson-figuration",
    "lesson-leading-tone-sevenths","lesson-added-dissonance",
    "lesson-other-chromatic","lesson-chromatic-large","lesson-keyboard-reduction",
  ];
  const approved = [
    "5GkwGqrX83w","gLgjDFVZf_E","HfLobE6oeE8","o6KU8tvzC8U","ZdL9eWrARRU",
    "vdxcftPl3ds","9E11qWJvzhs","XKD1TFW8jGE","tkyq5jKxmSI","Uv65arOQw3Q",
    "H1bUhqpjDwY","WZDtj3giC-Y","u8UZgfRezpM","ah5EyUP-GyM","_TTNr9oAtlg",
    "WpK6nNyx_Pw","oD60TqEZSZE","wEwrxK1-dQc","t4echOq29d0","LCd7n86C1Eo",
    "f1mRGHOf2eY","du-jxmX4sTQ","PU3icmB85tE","LBc7wr9D4k0","vncpMOO2Z9g",
    "CeqafmSj4fY","riaRgMowqWw","E_Ovm50GAn4","lrwOIFeUphc","nqvsqEVMd5g",
  ];
  assert.equal((html.match(/youtube-lesson/g) || []).length, 30);
  lessonIds.forEach((id, i) => {
    const start = html.indexOf(`id="${id}"`);
    assert.ok(start > 0, id);
    const body = html.slice(start, html.indexOf("</article>", start));
    assert.equal((body.match(/youtube-lesson/g) || []).length, 1, id);
    assert.ok(body.includes(`https://www.youtube.com/watch?v=${approved[i]}`), id);
    assert.ok(body.includes("مرجع يوتيوب (YouTube Referral)"), id);
    assert.ok(body.includes("YouTube Referral"), id);
    assert.ok(body.includes("הפניה ליוטיוב (YouTube Referral)"), id);
    assert.ok(body.includes('target="_blank" rel="noopener noreferrer"'), id);
    // Box closes the lesson: after the new-terms box, before next link.
    assert.ok(body.indexOf("youtube-lesson") > body.indexOf('class="lesson-terms"'), id);
  });
  // Sally 2026-12-25: label it "YouTube referral", not "university explanation".
  assert.ok(!/university explanation|شرح جامعي|הסבר אוניברסיטאי/i.test(html));
  // No embeds or copied thumbnails anywhere on the page.
  assert.ok(!/<iframe|youtube-nocookie|ytimg|img\.youtube/i.test(html));
});

// Sally 2026-12-24: «بعد كل درس اكتب المصطلحات الجديدة الي تعلمناها» —
// a trilingual "New terms we learned" box closes every harmony lesson
// article (numbered lessons, notation/major-minor labs, worked examples),
// after the mastery check and before any next-lesson link.
test("new terms box after every harmony lesson", () => {
  const articles = [...html.matchAll(/<article class="lesson[^"]*" id="([^"]+)">([\s\S]*?)<\/article>/g)]
    .filter(([, id]) => !id.startsWith("game-"));
  assert.equal(articles.length, 38);
  for (const [, id, body] of articles) {
    const boxes = body.match(/class="lesson-terms"/g) || [];
    assert.equal(boxes.length, 1, id);
    assert.ok(body.includes("المصطلحات الجديدة التي تعلّمناها"), id);
    assert.ok(body.includes("New terms we learned"), id);
    assert.ok(body.includes("המונחים החדשים שלמדנו"), id);
    // At least one term, each term/definition trilingual.
    const terms = [...body.matchAll(/<dt data-ar="([^"]+)" data-en="([^"]+)" data-he="([^"]+)">/g)];
    const defs = [...body.matchAll(/<dd data-ar="([^"]+)" data-en="([^"]+)" data-he="([^"]+)">/g)];
    assert.ok(terms.length >= 1 && terms.length === defs.length, id);
    // Box sits after the lesson body (mastery/detail) — i.e. in the last
    // part of the article, before any next-lesson link that follows it.
    const boxAt = body.indexOf('class="lesson-terms"');
    const nextLink = body.indexOf('class="small"><a href="#', boxAt);
    assert.ok(boxAt > body.length / 2, id);
    if (nextLink !== -1) assert.ok(nextLink > boxAt, id);
  }
});

// ChatGPT QA 2026-12-24 (Issue #6): repair-1 bass-soprano C3-C5 / D3-D5 is
// a compound octave (two octaves, 24 semitones), not one octave; the
// trilingual feedback must say so.
test("repair-1 feedback calls C3-C5 a compound octave", async () => {
  const { HARMONY_QUESTIONS } = await import("../js/harmony-logic.mjs");
  const q = HARMONY_QUESTIONS.find((x) => x.id === "repair-1");
  assert.equal(q.notes[0][0] - q.notes[0][3], 24);
  assert.equal(q.notes[1][0] - q.notes[1][3], 24);
  for (const lang of ["ar", "en", "he"]) {
    assert.match(q.why[lang], /Compound Octave|compound octave/);
    assert.match(q.mistakes[1][lang], /Compound Octave|compound octave/);
  }
  assert.doesNotMatch(q.why.en, /were an octave apart/);
});

// Sally 2026-12-25: «عنا العاب على الموضوع؟» — games on key signatures
// and time signatures: notation examples at the start of the staff,
// explained answers, English beside Arabic/Hebrew terms.
test("key/time signature games with notation examples", () => {
  for (const id of ["game-key-signature", "game-time-signature"]) {
    const start = html.indexOf(`id="${id}"`);
    assert.ok(start > html.indexOf('id="harmony-games"'), id);
    const article = html.slice(start, html.indexOf("</article>", start));
    assert.equal((article.match(/class="harmony-q"/g) || []).length, 3, id);
    assert.equal((article.match(/data-play=/g) || []).length, 3, id);
    assert.equal((article.match(/data-why-ar=/g) || []).length, 3, id);
    assert.match(article, /data-en=/);
    assert.match(article, /data-he=/);
  }
  const key = html.slice(html.indexOf('id="game-key-signature"'),
    html.indexOf('id="game-time-signature"'));
  assert.ok(key.includes('data-key="Bb"') && key.includes('data-key="F#"'));
  assert.ok(key.includes('data-key="Bb,Eb,Ab"'));
  assert.match(key, /دليل السلّم \(Key Signature\)/);
  const time = html.slice(html.indexOf('id="game-time-signature"'),
    html.indexOf('id="game-satb"'));
  assert.ok(time.includes('data-time="3/4"') && time.includes('data-time="4/4"'));
  assert.ok(time.includes('data-key="Bb"')); // order: clef, key, time
  assert.match(time, /الوحدة الزمنية \(Time Signature\)/);
});
