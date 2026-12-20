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

test("background music: synthesized public-domain pieces with verified links", () => {
  const s = read("js/background-music.js");
  for (const id of ["BWV 846", "K.545", "WoO 59"]) assert.ok(s.includes(id), id);
  assert.ok(s.includes("imslp.org"));
  assert.ok(s.includes("استمع إلى المقطوعة كاملة"));
  assert.ok(s.includes("Listen to the full piece"));
  assert.ok(!s.includes("autoplay"));
  // Bach armed on open, starts on first interaction (autoplay rules),
  // toggle remembered, ducks during listen/games.
  for (const ok of ["firstInteraction","pointerdown","touchstart","keydown",
    "sally-bg-music","function duck","ducked ? base * 0.12","setEnabled",
    "Bach in the background — starts on first tap","باخ (Bach) في الخلفية"])
    assert.ok(s.includes(ok), ok);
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
