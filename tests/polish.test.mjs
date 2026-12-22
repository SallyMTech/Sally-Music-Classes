import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const pages = ["index.html","games.html","arabic-music.html","classical-music.html",
  "knowledge.html","bagrut.html","admin.html"];

test("exact copyright footer on every page", () => {
  for (const p of pages) {
    const s = read(p);
    assert.ok(s.includes("© 2026–2027 Sally Gharzuzi"), p); assert.ok(s.includes("privacy.html"), p);
    assert.ok(s.includes("third-party material belongs to its owners"), p);
  }
});

test("SEO/social meta on every page", () => {
  for (const p of pages) {
    const s = read(p);
    assert.ok(s.includes('property="og:title"'), p);
    assert.ok(s.includes('name="theme-color"'), p);
    assert.ok(s.includes('name="description"') || p === "admin.html", p);
  }
});

test("Minuet in G attributed to Petzold, not Bach", async () => {
  const { COMPOSER_EXCERPTS } = await import("../js/games-logic.mjs").catch(() => ({}));
  const src = read("js/games-logic.mjs");
  assert.ok(src.includes("Christian Petzold"));
  assert.ok(src.includes("BWV Anh. 114"));
  assert.ok(!/minuet_g",composer:\{ar:"باخ"/.test(src));
});

test("background music: varied synthesized playlist with verified links", () => {
  const s = read("js/background-music.js");
  // Varied professional playlist, not only Bach: Debussy, Chopin, Schumann,
  // Satie, lyrical Beethoven, Mozart, Schubert and Bach — all public domain,
  // synthesized in-site (no recordings, no paid/unlicensed audio files).
  for (const id of ["BWV 846", "Clair de lune", "Op. 9 No. 2", "Träumerei",
    "Gymnopédie No. 1", "Adagio cantabile", "K.545", "D. 899", "WoO 59",
    "Debussy", "Chopin", "Schumann", "Satie", "Schubert"])
    assert.ok(s.includes(id), id);
  assert.ok((s.match(/imslp\.org\/wiki\//g) || []).length >= 9, "IMSLP link per piece");
  assert.ok(s.includes("استمع إلى المقطوعة كاملة"));
  assert.ok(s.includes("Listen to the full piece"));
  assert.ok(s.includes("האזינו ליצירה"));
  assert.ok(!/autoplay\s*=/.test(s), "no autoplay attribute");
  // Quality hold (Sally rejected synthesized quality, 2026-12-22, fac1191):
  // background playback disabled by default and start() is a no-op until
  // licensed, professionally reviewed recordings replace synthesis.
  assert.ok(s.includes("enabled = false; // Quality hold"));
  assert.ok(s.includes("Quality hold until licensed"));
  assert.ok(!/\.(mp3|wav|ogg|m4a)/.test(s), "no audio recordings");
  // Bach first, then a non-repeating shuffle; reshuffle avoids an immediate
  // repeat. Next/previous/mute controls with trilingual labels, cross-fades
  // and consistent loudness (per-piece gain + compressor).
  for (const ok of ["var order = [0].concat(shuffle(", "order[0] === last",
    "bg-music-next", "bg-music-prev", "bg-music-mute", "setMuted",
    "⏮ Previous", "Next ⏭", "🔇 Mute", "⏮ السابق", "التالي ⏭", "🔇 كتم",
    "⏮ הקודם", "הבא ⏭", "השתקה",
    "createDynamicsCompressor", "fadeOutTrack", "linearRampToValueAtTime(peak"])
    assert.ok(s.includes(ok), ok);
  // Armed on open, starts on first interaction (autoplay rules),
  // toggle/mute remembered, ducks during listen narration and ear exercises.
  for (const ok of ["firstInteraction","pointerdown","touchstart","keydown",
    "sally-bg-music","sally-bg-music-muted","function duck","ducked ? base * 0.12","setEnabled",
    "Classical piano in the background — Bach first, starts on first tap",
    "بيانو كلاسيكي في الخلفية — باخ أولًا"])
    assert.ok(s.includes(ok), ok);
  // Expressive shaping, not a robotic grid: phrase arc, timing breathing,
  // melody voicing and a fast-decaying hammer partial.
  for (const ok of ["Expressive shaping", "breathe", "arc", "1.15",
    "hammer transient"]) assert.ok(s.includes(ok), ok);
  const listen = read("js/listen.js");
  assert.ok(listen.includes("SallyBackgroundMusic.duck(true)"));
  assert.ok(listen.includes("SallyBackgroundMusic.duck(false)"));
  assert.ok(!listen.includes("SallyBackgroundMusic.stop()"));
  for (const p of pages.filter((x) => x !== "admin.html"))
    assert.ok(read(p).includes("background-music.js"), p);
});

test("practice tools wired into student area", () => {
  assert.ok(read("index.html").includes('id="practiceTools"'));
  const s = read("js/practice-tools.js");
  assert.ok(s.includes("Metronome") && s.includes("المترونوم"));
});

test("accessibility polish: 44px targets, focus, reduced motion", () => {
  const css = read("css/styles.css");
  assert.ok(css.includes("min-height:44px"));
  assert.ok(css.includes(":focus-visible"));
  assert.ok(css.includes("prefers-reduced-motion"));
});

test("security hardening migration 005", () => {
  const sql = read("supabase/migrations/202612200005_security_hardening.sql");
  assert.ok(sql.includes("drop policy if exists public_read_slots"));
  assert.ok(sql.includes("current_student_id"));
  assert.ok(sql.includes("revoke all on function public.admin_approve_registration(uuid) from public, anon"));
  assert.ok(sql.includes("one_live_registration_per_student_month"));
});

test("admin dashboard stats + empty states", () => {
  assert.ok(read("admin.html").includes('id="stats"'));
  const s = read("js/admin.js");
  assert.ok(s.includes("renderStats"));
  assert.ok(s.includes("لا دفعات بعد"));
});

test("editorial hero copy per ChatGPT note", () => {
  const s = read("index.html");
  assert.ok(s.includes("تعلّم الموسيقى بأسلوب يجمع بين المعرفة والإبداع"));
  assert.ok(s.includes("Discover music through learning and creativity"));
});
