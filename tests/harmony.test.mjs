import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  romanInMajor, triad, figuredBass, classifyCadence, findParallels,
  checkVoicing, COVERAGE, HARMONY_QUESTIONS,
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
  assert.equal(figuredBass(0), ""); assert.equal(figuredBass(1), "6");
  assert.equal(figuredBass(2), "6/4");
});

test("cadence classification", () => {
  assert.equal(classifyCadence("V", "I"), "authentic");
  assert.equal(classifyCadence("IV", "I"), "plagal");
  assert.equal(classifyCadence("V", "vi"), "deceptive");
  assert.equal(classifyCadence("I", "V"), "half");
  assert.equal(classifyCadence("I", "IV"), "other");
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
});

test("coverage matrix is honest: only foundational lessons available", () => {
  const available = COVERAGE.filter((c) => c.status === "available");
  assert.equal(available.length, 6);
  assert.ok(available.every((c) => c.level === "foundational"));
  for (const id of ["phrase-structure","nonchord-tones","diatonic-sevenths",
    "secondary-dominants","tonicization-modulation","sequences",
    "mixture-neapolitan-aug6","enharmonic-reinterpretation","large-form-analysis"])
    assert.equal(COVERAGE.find((c) => c.id === id)?.status, "planned", id);
  // Every prerequisite except the entry point is itself in the matrix.
  const ids = new Set(COVERAGE.map((c) => c.id));
  for (const c of COVERAGE)
    assert.ok(c.prereq === "staff-notes" || ids.has(c.prereq), c.id);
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
  assert.match(html, /© 2026 Sally Gharzuzi\. جميع الحقوق محفوظة\./);
  assert.match(html, /© 2026 Sally Gharzuzi\. All rights reserved\./);
  assert.match(html, /property="og:title"/);
  assert.match(html, /background-music\.js/);
  for (const id of ["lesson-intervals","lesson-triads","lesson-satb",
    "lesson-voiceleading","lesson-cadences","lesson-figured",
    "game-cadence","game-roman","game-repair","game-satb","coverage"])
    assert.ok(html.includes(`id="${id}"`), id);
  // Explanation visible before practice, mastery checks, audible examples.
  assert.ok((html.match(/harmony-q/g) || []).length >= 10);
  assert.ok((html.match(/data-check="harmony-/g) || []).length >= 6);
  assert.ok((html.match(/data-play=/g) || []).length >= 10);
  assert.ok((html.match(/data-why-ar=/g) || []).length >= 10);
  assert.match(html, /الشرح يبقى|الشرح ظاهر قبل التدريب/);
  assert.match(html, /الإتقان الحقيقي أهم من العملات|الإتقان يُقاس بالفهم/);
  // Coverage honesty + maqam/Bagrut distinctions.
  assert.match(html, /قيد الإعداد/);
  assert.match(html, /لا يُختزل إلى سلالم \(Scale\) غربية/);
  assert.match(html, /حوزير مفم/);
  // Original curriculum; textbook cited as reading only, never reproduced.
  assert.match(html, /Harmony and Voice Leading \(Aldwell \/ Schachter \/ Cadwallader\)/);
  assert.match(html, /قراءة اختيارية موصى بها فقط/);
  // No payment/booking interference on a learning page.
  assert.doesNotMatch(html, /bitpay\.co\.il|id="bitBtn"/);
});
