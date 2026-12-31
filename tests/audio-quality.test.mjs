import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

// Sally rejected synthesized background quality (2026-12-22); 2026-12-23
// the quality hold ends with a real licensed recording instead.
test("background music: real CC0 Bach recording, credited, audio-focus holds", () => {
  const s = read("js/background-music.js");
  for (const ok of ["BWV 846", "Kimiko Ishizaka", "CC0", "bach-prelude.mp3.b64",
    "commons.wikimedia.org", "bg-music-fab", "function hold", "function release",
    "function holdFor", "holds.size", "firstInteraction", "sally-bg-music"])
    assert.ok(s.includes(ok), ok);
  assert.ok(!s.includes("Quality hold"), "hold lifted by licensed recording");
  assert.ok(!s.includes("createOscillator"), "no synthesized background");
  const buf = Buffer.from(read("assets/audio/bach-prelude.mp3.b64"), "base64");
  assert.ok(buf.length > 2000000, "recording size " + buf.length);
  assert.ok(buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33 || buf[0] === 0xff, "mp3 header");
  // Listen reads the exact written text; summary recordings are not played.
  const l = read("js/listen.js");
  assert.ok(l.includes("exact written text"));
  assert.ok(!l.includes("playNarration"));
  assert.ok(!l.includes("NARRATION"));
  // Every other sound pauses the background recording outright and
  // releases it afterwards: narration, harmony, games, metronome.
  assert.ok(l.includes('hold("narration")') && l.includes('release("narration")'));
  assert.ok(l.includes("begin(immediateVoice)"), "iOS: speak inside the tap");
  const h = read("js/harmony.js");
  assert.ok(h.includes('hold("harmony")') && h.includes('release("harmony")'));
  const g = read("js/games.js");
  assert.ok(g.includes("holdFor") && g.includes("createDynamicsCompressor"));
  const pt = read("js/practice-tools.js");
  assert.ok(pt.includes('hold("metronome")') && pt.includes('release("metronome")'));
  for (const src of [l, h, g, pt]) assert.ok(!src.includes(".duck("), "no ducking left");
});

// Sally 2026-12-23: «بالعربي مش عم يشتغل», then her screenshot showed
// «الصوت النسائي غير متوفر على هذا الجهاز» on Programs. Arabic must
// not depend on the visitor's phone voice at all: every listen section
// has an embedded female recording reading its exact written Arabic
// text, matched by hash with the section recording as fallback.
test("Arabic narration: embedded female exact-text recordings, no device voice", () => {
  const l = read("js/listen.js");
  for (const ok of ["speakEmbedded", "assets/audio/narration-ar/manifest.json",
    ".mp3.b64", "textHash", "data-narration-index",
    'mode: lang() === "ar" ? "embedded" : "device"',
    "تعذّر تحميل الصوت"])
    assert.ok(l.includes(ok), ok);
  assert.ok(!l.includes("Read & Speak"), "no download-a-voice instruction");
  assert.ok(!l.includes("الصوت النسائي غير متوفر"), "no unavailable-voice message");
  const manifest = JSON.parse(read("assets/audio/narration-ar/manifest.json"));
  let count = 0;
  for (const [page, entries] of Object.entries(manifest)) {
    assert.ok(entries.length >= 1, page);
    for (const e of entries) {
      count += 1;
      assert.match(e.h, /^[0-9a-f]{8}$/);
      assert.ok(e.n > 0, e.f);
      const b64 = e.parts
        ? Array.from({ length: e.parts }, (_, i) =>
            read("assets/audio/narration-ar/" + e.f + ".mp3.b64.p" + (i + 1)).trim()
          ).join("")
        : read("assets/audio/narration-ar/" + e.f + ".mp3.b64");
      const buf = Buffer.from(b64, "base64");
      assert.ok(buf.length > 5000, e.f + " size " + buf.length);
      assert.ok(buf[0] === 0xff || buf.toString("latin1", 0, 3) === "ID3",
        e.f + " mp3 header");
    }
  }
  // 121 = 119 + games welcome + Guess the Chord card (2026-12-31).
  assert.equal(count, 121, "one recording per listen section");
  // Programs section from Sally's screenshot is index 2 on the homepage.
  assert.equal(manifest["index.html"][2].f, "index-lang2");
});
