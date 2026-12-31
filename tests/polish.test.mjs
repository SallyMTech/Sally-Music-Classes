import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const pages = ["index.html","games.html","arabic-music.html","classical-music.html",
  "knowledge.html","bagrut.html","admin.html"];

test("exact copyright footer on every page", () => {
  for (const p of pages) {
    const s = read(p);
    assert.ok(s.includes("© 2027 Sally Gharzuzi"), p); assert.ok(s.includes("privacy.html"), p);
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

test("background music: real CC0 Bach recording with circular player", () => {
  const s = read("js/background-music.js");
  for (const ok of ["BWV 846", "Kimiko Ishizaka", "CC0", "bach-prelude.mp3.b64",
    "bg-music-mute", "setMuted", "🔇 Mute", "🔇 كتم", "השתקה",
    "firstInteraction", "pointerdown", "touchstart", "keydown",
    "sally-bg-music", "sally-bg-music-muted", "function hold", "function release", "function holdFor", "setEnabled",
    "Classical piano in the background — Bach first, starts on first tap",
    "موسيقى بيانو (Piano) كلاسيكية في الخلفية — نبدأ بباخ"])
    assert.ok(s.includes(ok), ok);
  assert.ok(!/autoplay\s*=/.test(s), "no autoplay attribute");
  assert.ok(!s.includes("createOscillator"), "synthesized playlist removed");
  const listen = read("js/listen.js");
  assert.ok(listen.includes('hold("narration")'));
  assert.ok(listen.includes('release("narration")'));
  assert.ok(!listen.includes("SallyBackgroundMusic.stop()"));
  for (const p of pages.filter((x) => x !== "admin.html"))
    assert.ok(read(p).includes("background-music.js"), p);
  for (const p of ["shop.html", "privacy.html"])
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
  assert.ok(s.includes("لا توجد دفعات بعد"));
});

test("editorial hero copy per ChatGPT note", () => {
  const s = read("index.html");
  assert.ok(s.includes("تعلّم الموسيقى بأسلوب يجمع بين المعرفة والإبداع"));
  assert.ok(s.includes("Discover music through learning and creativity"));
});
