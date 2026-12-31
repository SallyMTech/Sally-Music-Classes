import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { classifyCadence, checkVoicing, HARMONY_QUESTIONS } from "../js/harmony-logic.mjs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("harmony.html");

function noteMidi(label) {
  const m = label.trim().match(/^([A-G])([♯#♭b]?)([0-9])$/u);
  assert.ok(m, "Invalid explicit note/octave: " + label);
  const semitones = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const accidental = /[♯#]/u.test(m[2]) ? 1 : /[♭b]/u.test(m[2]) ? -1 : 0;
  return (Number(m[3])+1)*12 + semitones[m[1]] + accidental;
}
const groups = raw => raw.split(";").map(g => g.split(",").map(Number));

test("every SATB worked-example table matches all audible note octaves in voice order", () => {
  const tables = [...html.matchAll(/<table[^>]*data-example="([^"]+)"[^>]*>([\s\S]*?)<\/table>\s*<p><button[^>]*data-play="([^"]+)"/g)];
  assert.ok(tables.length >= 16, "worked examples should not disappear");
  for (const [, id, table, raw] of tables) {
    const rows = [...table.matchAll(/<tr><th scope="row"[^>]*>.*?<\/th>(.*?)<\/tr>/g)]
      .map(row => [...row[1].matchAll(/<td>(.*?)<\/td>/g)].map(cell => noteMidi(cell[1])));
    const played = groups(raw);
    assert.equal(rows.length, 4, id + " should have four voices");
    assert.ok(rows.every(row => row.length === played.length), id + " column count");
    for (let i=0; i<played.length; i++) assert.deepEqual(played[i], rows.map(row => row[i]), id + " column " + i);
  }
});

test("check every static audible SATB example for ranges, spacing and unintended parallels", () => {
  const intentionalFaults = new Set([
    "69,65,60,53;71,67,62,55", // demo of faulty IV–V
    "67,64,60,48;69,65,62,50", // demo of faulty I–ii
    "72,64,60,48;77,69,65,53", // demo of faulty I–IV
    "72,64,55,48;74,65,57,50", // practice: identify the fault
    "79,64,60,48", // section game: identify the spacing fault
  ]);
  const played = [...html.matchAll(/<button[^>]*data-play="([^"]*)"[^>]*>/g)];
  assert.ok(played.length >= 53, "examples should not disappear");
  for (const [, raw] of played) {
    const notes = groups(raw);
    for(const chord of notes) assert.ok(chord.length && chord.every(n => Number.isInteger(n) && n >= 21 && n <= 108), raw);
    if (!notes.every(g => g.length === 4 && g[0] >= g[3])) continue; // piano-mode example
    let faults = notes.flatMap((g,i) => checkVoicing(g,i ? notes[i-1] : null));
    if (intentionalFaults.has(raw))
      assert.ok(faults.some(f => f.startsWith("parallel-") || f === "spacing"), raw);
    else assert.deepEqual(faults, [], raw);
  }
});

test("Unicode figured-bass text used in lessons classifies the same as ASCII", () => {
  assert.equal(classifyCadence("V⁷", "I"), "authentic");
  assert.equal(classifyCadence("V⁶⁄₅", "i"), "authentic");
  assert.equal(classifyCadence("IV", "I⁶"), "plagal");
  assert.equal(classifyCadence("V/V", "V"), "half");
});

test("lesson corrections retain distinctions and avoid absolute exceptions", () => {
  for (const phrase of ["Quality depends on the third, fifth and seventh",
                        "D flat to B, a diminished third, is permitted",
                        "not a rule for every sequence",
                        "A stationary common tone is not parallel motion",
                        "C major in first inversion (C/E)"]) assert.ok(html.includes(phrase), phrase);
  for (const phrase of ["Quality depends on both the third and the seventh",
                        "Complete seventh chords in a row force bad resolutions",
                        "creating hidden parallels"]) assert.ok(!html.includes(phrase), phrase);
  const q = HARMONY_QUESTIONS.find(q => q.id === "func-2");
  assert.match(q.mistakes[1].en, /four distinct pitch classes/);
  assert.match(q.mistakes[1].en, /triad in four voices/);
});

test("mobile score keeps engraving scale and playback highlights scroll within the score", () => {
  const js = read("js/harmony.js");
  assert.ok(!js.includes("min-width:")); // phone: score fits width, no forced 560px scroll
  assert.ok(js.includes("scroller.scrollLeft"));
  assert.ok(js.includes("highlightColumn(figure, i)"));
});

test("quiz answer keys and explicit SATB octaves remain consistent", () => {
  const staticQuestions = [...html.matchAll(/<div class="harmony-q" data-answer="(\d+)"[^>]*>([\s\S]*?)<p class="harmony-feedback[^>]*data-why-en="([^"]+)"/g)];
  assert.ok(staticQuestions.length >= 40);
  for (const [, answer, block, reason] of staticQuestions) {
    const choices = [...block.matchAll(/data-choice="(\d+)"/g)].map(x => Number(x[1]));
    assert.ok(choices.includes(Number(answer)) && reason.trim().length > 0);
  }
  const satb = HARMONY_QUESTIONS.find(x => x.id === "satb-1");
  assert.equal(satb.choices[satb.answer].en, "G4 – E4 – C4 – C3");
  assert.deepEqual(satb.choices[satb.answer].en.split(" – ").map(noteMidi), satb.notes[0]);
  assert.equal((html.match(/data-en="G4 – E4 – C4 – C3"/g) || []).length, 2);
});

test("Harmony Arabic narration must match the current text before playing", () => {
  const listener = read("js/listen.js");
  const helperStart = listener.indexOf("  function findEmbeddedEntry(");
  const helperEnd = listener.indexOf("  function speakEmbedded(", helperStart);
  assert.ok(helperStart >= 0 && helperEnd > helperStart);
  const select = runInNewContext(listener.slice(helperStart, helperEnd) + "\nfindEmbeddedEntry;");
  const entries = [{ h: "old", n: 10, f: "old-audio" }, { h: "new", n: 20, f: "updated-audio" }];
  assert.equal(select(entries, "new", 20, 0, true).f, "updated-audio");
  assert.equal(select(entries, "new", 21, 0, true), null);
  assert.equal(select(entries, "mismatch", 10, 0, true), null);
  assert.equal(select(entries, "mismatch", 10, 0, false).f, "old-audio");
  assert.ok(listener.includes("var exactOnly = true;")); // exact on every page since 2026-12-31
  assert.ok(listener.includes('throw new Error("narration-needs-update")'));
  assert.ok(listener.includes("التسجيل الصوتي لهذا الجزء قيد التحديث."));
});
