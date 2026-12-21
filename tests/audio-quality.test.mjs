import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

// Sally 2026-12-21: «الموسيقى مش كتير حلوة حطها بجودة احلى» — the
// background piano must sound rich, not like a bare electronic wave,
// while staying fully synthesized from public-domain compositions.
test("background piano: rich synthesized voice, generated room reverb", () => {
  const s = read("js/background-music.js");
  for (const ok of [
    "inharmonic partials",        // stiff-string partial stretching
    "detuned unison",              // two strings on the fundamental
    "velocity-dependent brightness",
    "hammer-noise transient",
    "two-stage decay",             // fast fall + long pedal ring
    "createStereoPanner",          // low notes left, high notes right
    "createConvolver",             // concert-room warmth
    "generated stereo impulse response",
    "createDynamicsCompressor",
  ]) assert.ok(s.includes(ok), ok);
  // Legal: no recordings or audio files, public-domain pieces only.
  assert.ok(!/\.(mp3|wav|ogg|m4a)/.test(s), "no audio recordings");
  assert.ok(s.includes("public-domain"));
  assert.ok(s.includes("BWV 846"), "Bach still opens the playlist");
});
