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

// Sally 2026-12-23: «بالعربي مش عم يشتغل». iOS default Arabic voice is
// male (Maged); female Laila (ar-001) appears only after download and
// can arrive late. Arabic narration must detect her broadly, wait for
// late voices, use shorter chunks, retry a silently dropped utterance,
// never cancel-then-speak when idle, and tell Sally where to download
// «ليلى» instead of failing silently or using a male voice.
test("Arabic narration: female Laila detection, late voices, watchdog", () => {
  const l = read("js/listen.js");
  for (const ok of ["AR_FEMALE_NAMES", '"laila"', '"mariam"', '"ليلى"',
    "ar-001", "tries >= 30", "voiceschanged", "preparing",
    'lang() === "ar" ? 140 : 220', "Watchdog", "retried",
    "speechSynthesis.speaking || speechSynthesis.pending",
    "Read & Speak", "Laila", "Never male"])
    assert.ok(l.includes(ok), ok);
  assert.ok(!l.includes("tries >= 9"), "old short voice wait removed");
});
