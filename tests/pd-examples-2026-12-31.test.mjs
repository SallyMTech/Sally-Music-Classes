// Sally 2026-12-31: real-music examples in every Harmony lesson, taken
// from the verified public-domain original source, checked example by
// example; score drawn from exact pitches, listen + listen slowly, then
// our own trilingual explanation. Never copied from any textbook.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync("harmony.html", "utf8");
const blocks = [...html.matchAll(/<div class="pd-example section-game-added" data-pd-example="([^"]+)">([\s\S]*?)<\/div>\n/g)];

test("one real-music PD example in each of lessons 1-30", () => {
  assert.equal(blocks.length, 30);
  const lessons = [...html.matchAll(/<article class="lesson" id="(lesson-[^"]+)">/g)]
    .map((m) => m[1]);
  for (const id of lessons.slice(0, 30)) {
    assert.ok(blocks.some((b) => b[1] === id), `missing PD example in ${id}`);
  }
});

test("each PD example: score+listen+slow, trilingual, source credit", () => {
  for (const [, id, body] of blocks) {
    assert.equal((body.match(/data-notation-play=/g) || []).length, 2, id);
    assert.match(body, /data-notation-slow="1"/, id);
    assert.match(body, /<h4 data-ar="[^"]+" data-en="[^"]+" data-he="[^"]+">/, id);
    assert.match(body, /<p data-ar="[^"]+" data-en="[^"]+" data-he="[^"]+">/, id);
    assert.match(body, /class="pd-source">[^<]*(public domain|Original material)/i, id);
    assert.doesNotMatch(body, /بيت الموسيقى|الموسيقى تُعلَّم بابتسامة|بالقلب أولًا/, id);
  }
});

test("PD example pitches: no parallel fifths/octaves, spelling matches", () => {
  const pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const [, id, body] of blocks) {
    const groups = body.match(/data-notation-play="([^"]+)"/)[1]
      .split(";").map((g) => g.split(",").map(Number));
    for (let a = 0; a + 1 < groups.length; a++) {
      for (let i = 0; i < groups[a].length; i++) {
        for (let j = i + 1; j < groups[a].length; j++) {
          const d1 = Math.abs(groups[a][i] - groups[a][j]) % 12;
          const d2 = Math.abs(groups[a + 1][i] - groups[a + 1][j]) % 12;
          const mi = groups[a + 1][i] - groups[a][i];
          const mj = groups[a + 1][j] - groups[a][j];
          assert.ok(!(d1 === d2 && (d1 === 0 || d1 === 7) && mi && mj &&
            (mi > 0) === (mj > 0)), `${id}: parallel at column ${a}`);
        }
      }
    }
    const spell = body.match(/data-spell="([^"]+)"/);
    if (spell) {
      for (const tok of spell[1].split(",")) {
        const [gi, midi, name] = tok.split(":");
        assert.ok(groups[Number(gi)].includes(Number(midi)), `${id} ${tok}`);
        let v = pc[name[0]];
        for (const c of name.slice(1)) v += { "#": 1, b: -1, n: 0 }[c];
        assert.equal(((v % 12) + 12) % 12, Number(midi) % 12, `${id} ${tok}`);
      }
    }
  }
});
