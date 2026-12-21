import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NOTES, ISLANDS, BADGES, RUNNER_STAGES, COMPOSER_EXCERPTS,
  LOGIC_QUESTIONS, makeComposerQuestion, makeLogicQuestion } from "../js/games-logic.mjs";
import { HARMONY_QUESTIONS, VOICE_RANGES } from "../js/harmony-logic.mjs";
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const PAGES = ["index.html","arabic-music.html","classical-music.html",
  "knowledge.html","bagrut.html","harmony.html","games.html","admin.html"];
const count = (s, re) => (s.match(re) || []).length;

test("trilingual switcher on every page: AR RTL / EN LTR / HE RTL, persisted", () => {
  for (const f of PAGES) {
    const html = read(f);
    assert.match(html, /<html lang="ar" dir="rtl">/, f);
    assert.match(html, /id="langToggle" class="lang-switch"/, f);
    for (const l of ["ar","en","he"])
      assert.match(html, new RegExp(`data-lang-btn="${l}"`), f + " " + l);
    assert.match(html, /עברית/, f);
    assert.match(html, /data-title-he=/, f);
    assert.match(html, /data-desc-he=/, f);
  }
  const site = read("js/site.js");
  assert.match(site, /\["ar", "en", "he"\]/);
  assert.match(site, /lang === "en" \? "ltr" : "rtl"/);
  assert.match(site, /localStorage\.setItem\(KEY, lang\)/);
  assert.match(site, /data-lang-btn/);
  assert.match(read("css/styles.css"), /\.lang-switch/);
  assert.match(read("css/styles.css"), /html\[lang="he"\]/);
});

test("every translated static string has Arabic, English and Hebrew", () => {
  for (const f of PAGES) {
    const html = read(f);
    assert.equal(count(html, /data-ar=/g), count(html, /data-en=/g), f);
    assert.equal(count(html, /data-ar=/g), count(html, /data-he=/g), f);
    assert.equal(count(html, /data-ar-aria=/g), count(html, /data-he-aria=/g), f);
    assert.equal(count(html, /data-ar-alt=/g), count(html, /data-he-alt=/g), f);
    assert.ok(count(html, /data-he=/g) >= 14, f);
  }
  const harmony = read("harmony.html");
  assert.equal(count(harmony, /data-why-ar=/g), count(harmony, /data-why-he=/g));
  assert.ok(count(harmony, /data-why-he=/g) >= 10);
});

test("dynamic modules speak Hebrew: booking, practice, music, harmony, admin", () => {
  assert.match(read("js/booking.js"), /התשלום הנדרש/);
  assert.match(read("js/booking.js"), /he-IL/);
  assert.match(read("js/booking.js"), /אל תשלמו ב-Bit עדיין/);
  assert.match(read("js/practice-tools.js"), /מטרונום/);
  assert.match(read("js/background-music.js"), /מוזיקה קלאסית \(Classical Music\) ברקע/);
  assert.match(read("js/harmony.js"), /data-why-/);
  assert.match(read("js/admin.js"), /ממתין לאישורך/);
  assert.match(read("js/admin.js"), /sally-lang/);
});

test("games data is trilingual incl. generated questions", () => {
  for (const n of NOTES) assert.ok(n.ar && n.en && n.he, n.id);
  for (const i of ISLANDS) assert.ok(i.ar && i.en && i.he, i.id);
  for (const b of BADGES) assert.ok(b.ar && b.en && b.he, b.id);
  for (const s of RUNNER_STAGES) assert.ok(s.ar && s.en && s.he, s.id);
  for (const e of COMPOSER_EXCERPTS) {
    for (const k of ["composer","piece","era","hint","fact"])
      assert.ok(e[k].ar && e[k].en && e[k].he, e.id + " " + k);
  }
  for (const q of LOGIC_QUESTIONS) {
    assert.ok(q.ar && q.en && q.he && q.why.he, q.en);
    for (const c of q.choices) assert.ok(c.ar && c.en && c.he, q.en);
  }
  const cq = makeComposerQuestion("advanced", () => 0.1);
  assert.ok(cq.answer.he && cq.choices.every(c => c.he));
  const lq = makeLogicQuestion("advanced", () => 0.1);
  assert.ok(lq.prompt.he && lq.choices.every(c => c.he) && lq.why.he);
  const games = read("js/games.js");
  assert.match(games, /he:\{dir:"rtl",title:"עולם המוזיקה של סאלי \(Sally Music World\)"/);
  assert.match(games, /sally-lang/);
});

test("harmony questions and voices are trilingual", () => {
  for (const q of HARMONY_QUESTIONS) {
    assert.ok(q.q.he && q.why.he, q.id);
    for (const c of q.choices) assert.ok(c.he, q.id);
  }
  for (const v of Object.values(VOICE_RANGES)) assert.ok(v.he);
});

test("Sally Music World is branded and prominent in the unified site", () => {
  const index = read("index.html"), games = read("games.html");
  assert.match(index, /id="sally-music-world"/);
  assert.match(index, /music-world-feature/);
  assert.match(index, /music-world-hero-cta" href="games\.html"/);
  assert.match(index, /music-world-banner/);
  assert.match(index, /music-world-wordmark/);
  assert.match(index, /Sally Music World/);
  assert.match(index, /עולם המוזיקה של סאלי/);
  assert.match(games, /music-world-logo/);
  assert.match(games, /Sally Music Classes presents/);
  assert.match(games, /id="worldTitle" class="music-world-wordmark"/);
  for (const f of PAGES)
    assert.match(read(f), /Sally Music World|עולם המוזיקה של סאלי/, f);
});

test("agreement Jan-Jun 2027 only in copy: 6x450=2700, exact agreement only", () => {
  const index = read("index.html");
  assert.match(index, /يناير إلى نهاية يونيو 2027 فقط/);
  assert.match(index, /January to end of June 2027 only/);
  assert.match(index, /ינואר עד סוף יוני 2027 בלבד/);
  assert.doesNotMatch(index, /ملخص الفترة|period\/payment summary/);
  assert.doesNotMatch(index, /3,150|3150/);
});
