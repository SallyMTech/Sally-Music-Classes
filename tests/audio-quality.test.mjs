import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

// Sally rejected synthesized background quality (2026-12-22); 2026-12-23
// the quality hold ends with a real licensed recording instead.
test("background music: real CC0 Bach recording, credited, ducking", () => {
  const s = read("js/background-music.js");
  for (const ok of ["BWV 846", "Kimiko Ishizaka", "CC0", "bach-prelude.mp3.b64",
    "commons.wikimedia.org", "bg-music-fab", "function duck",
    "ducked ? base * 0.12", "firstInteraction", "sally-bg-music"])
    assert.ok(s.includes(ok), ok);
  assert.ok(!s.includes("Quality hold"), "hold lifted by licensed recording");
  assert.ok(!s.includes("createOscillator"), "no synthesized background");
  const buf = Buffer.from(read("assets/audio/bach-prelude.mp3.b64"), "base64");
  assert.ok(buf.length > 2000000, "recording size " + buf.length);
  assert.ok(buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33 || buf[0] === 0xff, "mp3 header");
  // Listen: unmapped pages never play another page's narration.
  const l = read("js/listen.js");
  assert.ok(l.includes("var map = NARRATION[page]; if (!map) return null;"));
  assert.ok(!l.includes('"privacy.html": { _page: "register" }'));
  // Harmony examples duck the background and restore it.
  const h = read("js/harmony.js");
  assert.ok(h.includes("SallyBackgroundMusic.duck(true)"));
  assert.ok(h.includes("SallyBackgroundMusic.duck(false)"));
});
