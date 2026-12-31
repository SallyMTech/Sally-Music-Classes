// Task A audit 2026-12-31: sourced composer-example reductions must not
// teach parallel fifths/octaves created by the reduction itself. The one
// deliberate exception is the labelled Petzold training fault, whose
// repair (the second button in that block) must be clean.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync("harmony.html", "utf8");

function blocks() {
  const pd = [...html.matchAll(/<div class="pd-example section-game-added" data-pd-example="([^"]+)">([\s\S]*?)<\/div>\n/g)]
    .map((m) => [m[1], m[2]]);
  const classical = [...html.matchAll(/<div class="classical-example section-game-added" data-example-source="([^"]+)">([\s\S]*?)<\/div>/g)]
    .map((m) => [m[1], m[2]]);
  assert.equal(pd.length, 30);
  assert.equal(classical.length, 39);
  return [...pd, ...classical];
}

function parallels(play) {
  const groups = play.split(";").map((g) => g.split(",").map(Number));
  const found = [];
  for (let a = 0; a + 1 < groups.length; a++) {
    const A = groups[a], B = groups[a + 1];
    if (A.length !== B.length) continue; // entry/exit, not same voices
    for (let i = 0; i < A.length; i++) {
      for (let j = i + 1; j < A.length; j++) {
        const d1 = Math.abs(A[i] - A[j]) % 12;
        const d2 = Math.abs(B[i] - B[j]) % 12;
        const mi = B[i] - A[i], mj = B[j] - A[j];
        if (d1 === d2 && (d1 === 0 || d1 === 7) && mi && mj && (mi > 0) === (mj > 0)) {
          found.push(`column ${a}->${a + 1} voices ${i},${j}`);
        }
      }
    }
  }
  return found;
}

test("sourced reductions: no parallel fifths/octaves (labelled training fault excepted)", () => {
  for (const [label, body] of blocks()) {
    const buttons = [...body.matchAll(/data-notation-play="([^"]+)"[^>]*data-en="([^"]+)"/g)];
    assert.ok(buttons.length >= 1, label);
    for (const [, play, caption] of buttons) {
      if (/training fault/i.test(caption)) continue; // deliberate, labelled
      assert.deepEqual(parallels(play), [], `${label}: ${play}`);
    }
  }
});

test("per-column data-spell indices point at a note in that column", () => {
  for (const m of html.matchAll(/data-notation-play="([^"]+)"([^>]*)>/g)) {
    const spell = m[2].match(/data-spell="([^"]+)"/);
    if (!spell) continue;
    const groups = m[1].split(";").map((g) => g.split(","));
    for (const tok of spell[1].split(/[;,]/)) {
      const bits = tok.split(":");
      if (bits.length === 3) {
        assert.ok(groups[Number(bits[0])]?.includes(bits[1]),
          `${m[1]} spell ${tok}`);
      }
    }
  }
  // Beethoven Pathetique enharmonic respelling is shown in column 3 (index 2)
  assert.match(html, /data-spell="63:Eb;2:63:D#"/);
});

test("Mozart/Beethoven explanations: corrected bar ranges and voice leading", () => {
  // K.545: half cadence bars 11-12, second theme in G bars 13-14; no Gmaj7 column
  assert.match(html, /half cadence bars 11–12, second theme bars 13–14/);
  assert.doesNotMatch(html, /43,50,54,59/);
  // Eine kleine / Lacrimosa / Moonlight: final tonic column is the next bar
  assert.match(html, /Eine kleine Nachtmusik, K 525, Movement I\. bars 1–5/);
  assert.match(html, /Lacrimosa\. Bars 3-5/);
  assert.match(html, /\(Moonlight\), Movement I\. bars 3–5/);
  // K.283 cadential 6/4: C is the V7 seventh, not held from the 6/4
  assert.doesNotMatch(html, /C is held into V7/);
  assert.match(html, /cadential six-four resolves over the held bass D/);
  // Bagatelle Italian sixth is bar 3 beat 3, before the dominant
  assert.match(html, /In bar 3 of the G-minor Bagatelle, on beat 3/);
  // Invention: imitation offset in time, not octave doubling
  assert.doesNotMatch(html, /paired pitches moving mostly in octaves/);
  assert.match(html, /imitates the subject an octave lower/);
});
