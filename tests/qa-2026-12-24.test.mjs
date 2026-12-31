import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findParallels, WORKED_EXAMPLES } from "../js/harmony-logic.mjs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("QA 2026-12-24: worked example audio matches notation table", () => {
  const html = read("harmony.html");
  assert.ok(html.includes('data-play="67,64,60,48;69,65,60,53'));
  const ex = WORKED_EXAMPLES.flatMap((w) => w.examples).find((e) => e.id === "progression-c-major");
  assert.deepEqual(ex.chords[0], [67, 64, 60, 48]); // complete I, root doubled
});

test("QA 2026-12-24: parallels include P5 to P8 similar motion", () => {
  // A3-D3 is a perfect fifth (diff 7); G3-G2 octave, both voices move down
  assert.ok(findParallels([57, 50], [55, 43]).length > 0);
  assert.ok(findParallels([62, 50], [60, 48]).length > 0); // octaves
  assert.equal(findParallels([57, 50], [59, 43]).length, 0); // contrary motion
});

test("QA 2026-12-24: no wrong Major/Minor glosses, gold text contrast token", () => {
  for (const f of ["knowledge.html", "arabic-music.html", "classical-music.html", "harmony.html"]) {
    const h = read(f);
    assert.ok(!h.includes("قاموس صغير (Minor)"), f);
    assert.ok(!h.includes("تحدٍّ صغير (Minor)"), f);
    assert.ok(!h.includes("عمل كبير (Major)"), f);
    assert.ok(!h.includes("للشكل الكبير (Major)"), f);
  }
  const css = read("css/styles.css");
  assert.ok(css.includes(".eyebrow{letter-spacing:.22em;font-size:.78rem;color:var(--gold-text)"));
  assert.ok(css.includes("summary{min-height:44px"));
});

test("QA 2026-12-24: audio cross-stop and admin payment identity", () => {
  for (const f of ["js/listen.js", "js/harmony.js", "js/games.js", "js/practice-tools.js"])
    assert.ok(read(f).includes("sally-audio-start"), f);
  assert.ok(read("js/games.js").includes("stopPrompt();answered=true"));
  assert.ok(read("js/admin.js").includes("students(full_name),slots(starts_at)"));
  assert.ok(read("index.html").includes('id="phone" dir="ltr" type="tel"'));
});

test("Notation/octave audit 2026-12-24: A minor audio matches image octave", () => {
  const html = read("harmony.html");
  // Soprano A4/G#4, alto E4, tenor C4/B3, bass A2/E3 — as drawn.
  assert.equal((html.match(/69,64,60,45;68,64,59,52;69,64,60,45/g) || []).length, 3);
  assert.ok(!html.includes("57,52,48,45;56,52,47,40"));
  // No block-triad cadences with parallel fifths remain as models.
  for (const bad of ["55,59,62;48,52,55", "53,57,60;48,52,55",
                     "55,59,62;57,60,64", "52,56,59;45,48,52",
                     "64,60,60,48", "55,59,62,65;48,52,55,60"])
    assert.ok(!html.includes(`"${bad}"`) && !html.includes(`"${bad};`) && !html.includes(`;${bad}"`), bad);
  const js = read("js/harmony.js");
  assert.ok(js.includes("continuous diatonic")); // B3/C4 one step apart
  assert.ok(js.includes("satb")); // tenor stays in bass staff
});
