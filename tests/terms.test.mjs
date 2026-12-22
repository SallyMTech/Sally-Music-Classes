import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MUSICAL_TERMS } from "../js/musical-terms.mjs";
import { NOTES, ISLANDS, BADGES } from "../js/games-logic.mjs";
import { VOICE_RANGES } from "../js/harmony-logic.mjs";
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const PAGES = ["index.html","arabic-music.html","classical-music.html",
  "knowledge.html","bagrut.html","harmony.html","games.html","admin.html"];
const LETTER = /[\u0590-\u05FF\u0600-\u06FF]/;
const VARIANTS = { ar: [], he: [] };
for (const t of MUSICAL_TERMS) for (const l of ["ar","he"])
  for (const v of t[l]) VARIANTS[l].push({ v, en: t.en });
for (const l of ["ar","he"]) VARIANTS[l].sort((a,b)=>b.v.length-a.v.length);
const BY_FIRST = { ar: {}, he: {} };
for (const l of ["ar","he"]) for (const x of VARIANTS[l])
  (BY_FIRST[l][x.v[0]] ||= []).push(x);
const PREFIX = { ar: ["وال","بال","لل","و","ب","ل","ف"],
                 he: ["וה","וב","ול","ה","ב","ל","מ","ו"] };
// English beside the term: a parenthetical right after it that is the
// English term, or an English phrase containing it (e.g. Note Detective).
function hasEnglishBeside(rest, en) {
  const m = rest.match(/^\s*\(([^)]*)\)/);
  if (!m) { // English beside the whole phrase, e.g. سوناتا البيانو (Piano Sonata)
    const ahead = rest.slice(0, 40).match(/\(([^)]*)\)/);
    return /^\s*[—\/]/.test(rest) ||
      (!!ahead && ahead[1].toLowerCase().includes(en.toLowerCase())); }
  const inside = m[1].toLowerCase();
  return inside.includes(en.toLowerCase()) ||
    MUSICAL_TERMS.some(t => inside.includes(t.en.toLowerCase())) ||
    /^[A-Z][A-Za-z'’ /–-]+$/.test(m[1]);
}
function unannotated(value, lang, where) {
  const bad = []; let i = 0;
  while (i < value.length) {
    let matched = null;
    if (i === 0 || !LETTER.test(value[i-1]))
      for (const pre of ["", ...PREFIX[lang]])
        for (const { v, en } of (BY_FIRST[lang][value[i + pre.length]] || []))
          if (value.startsWith(pre + v, i)) {
            const end = i + pre.length + v.length;
            if (end < value.length && LETTER.test(value[end])) continue;
            if (!matched || pre.length + v.length > matched.len)
              matched = { text: pre + v, en, len: pre.length + v.length, end };
          }
    if (matched) {
      if (!hasEnglishBeside(value.slice(matched.end), matched.en))
        bad.push(`${where} [${lang}] ${matched.text} needs (${matched.en})`);
      i = matched.end;
    } else i++;
  }
  return bad;
}

test("Sally's refined rule: English only where it logically helps", () => {
  // 2026-12-21: «حسب المنطق وين مش لازم يكون مكتوب بالنجليزي قيمه» —
  // everyday words, page/brand names and same-sounding loanwords carry no
  // English parenthetical; genuine musical terms keep it at first
  // mentions (not on every repeat), and the glossary keeps it always.
  const EVERYDAY = ["Lesson","Practice","Piano","Singing","Song","Voice",
    "Instrument","Composer","Era","Piece","Technique","Performance","Games",
    "Listen","Objective","Hint","Mistake","Corrected","Arabic Music",
    "Classical Music","Music Encyclopedia","Piano Education",
    "Sally Music World","Bagrut","Recital","Ensemble","Notation","Melody",
    "Metronome","Jazz","Pop","Rock","Oud","Qanun","Nay","Violin","Ballet"];
  const bad = [];
  const check = (val, where) => {
    for (const m of val.matchAll(/\(([A-Za-z][^()]{0,60})\)/g)) {
      const inner = m[1].trim();
      // Glossary definition format: Arabic / Hebrew (English) — keep.
      const before = val.slice(Math.max(0, m.index - 60), m.index);
      if (before.includes(" / ") && /[\u0600-\u06FF]/.test(before) &&
          /[\u0590-\u05FF]/.test(before)) continue;
      if (EVERYDAY.includes(inner)) bad.push(`${where}: (${inner})`);
    }
  };
  for (const page of [...PAGES, "piano-education.html", "privacy.html"]) {
    const html = read(page);
    for (const m of html.matchAll(/data-(?:[a-z]+-)?(?:ar|he)(?:-[a-z]+)?="([^"]*)"/g))
      check(m[1], page);
    for (const m of html.matchAll(/>([^<]+)</g)) check(m[1], page + " text");
    // No term repeats endlessly: first mentions only (ar+he+visible+glossary).
    const counts = {};
    const arHe = [...html.matchAll(/data-(?:[a-z]+-)?(?:ar|he)(?:-[a-z]+)?="([^"]*)"/g)].map(m => m[1])
      .concat([...html.matchAll(/>([^<]+)</g)].map(m => m[1])).join(" ");
    for (const m of arHe.matchAll(/\(([A-Z][A-Za-z ]{2,30})\)/g))
      counts[m[1]] = (counts[m[1]] || 0) + 1;
    for (const [term, n] of Object.entries(counts))
      assert.ok(n <= 12 || /\b(Major|Minor)\b/.test(term), `${page}: (${term}) x${n} — repeats not cleaned`); // Sally 2026-12-22: Major/Minor beside كبير/صغير every time
  }
  for (const f of ["js/games-logic.mjs","js/harmony-logic.mjs","js/games.js",
                   "js/practice-tools.js","js/background-music.js",
                   "js/booking.js","js/admin.js","js/site.js"]) {
    for (const line of read(f).split("\n")) {
      if (line.trimStart().startsWith("//")) continue;
      for (const m of line.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g))
        if (/[\u0600-\u06FF\u0590-\u05FF]/.test(m[1])) check(m[1], f);
    }
  }
  assert.deepEqual([...new Set(bad)], []);
  // Helpful technical terms still carry English at first mention.
  assert.ok(read("harmony.html").includes("(Harmony)"));
  assert.ok(read("harmony.html").includes("(Voice Leading)"));
  assert.ok(read("arabic-music.html").includes("(Maqam)"));
  assert.ok(read("knowledge.html").includes("(Interval)"));
  // Canonical list holds only technical terms, no everyday words.
  for (const t of MUSICAL_TERMS) assert.ok(!EVERYDAY.includes(t.en), t.en);
});

test("glossary and game labels carry Arabic / Hebrew (English)", () => {
  const knowledge = read("knowledge.html");
  for (const th of ["مقام / מקאם (Maqam)", "طرب / טראב (Tarab)",
      "هارموني / הרמוניה (Harmony)", "مترونوم / מטרונום (Metronome)",
      "تحويل (Modulation) مقامي / מודולציה (Modulation)"])
    assert.ok(knowledge.includes(th), th);
  for (const n of NOTES) {
    assert.match(n.ar, /\([A-Z][a-z]+ \/ [A-G]\)/, n.id);
    assert.match(n.he, /\([A-Z][a-z]+ \/ [A-G]\)/, n.id);
  }
  for (const x of [...ISLANDS, ...BADGES])
    for (const l of ["ar","he"]) assert.ok(x[l].includes(`(${x.en})`), x.id + l);
  for (const v of Object.values(VOICE_RANGES))
    for (const l of ["ar","he"]) assert.ok(v[l].includes(`(${v.en})`), v.en + l);
});

test("slogan removed in all languages (Sally, 2026-12-22)", () => {
  for (const page of [...PAGES, "piano-education.html", "privacy.html", "404.html"]) {
    const html = read(page);
    assert.ok(!html.includes('class="slogan"'), page);
    assert.ok(!html.includes("الموسيقى تُعلَّم بابتسامة"), page);
    assert.ok(!html.includes("Music is taught with a smile"), page);
    assert.ok(!html.includes("מוזיקה מלמדים בחיוך"), page);
  }
});

test("heart-first phrase removed in all languages (Sally, 2026-12-22)", () => {
  for (const page of [...PAGES, "piano-education.html", "privacy.html", "404.html"]) {
    const html = read(page);
    assert.ok(!html.includes("بالقلب أول"), page);
    assert.ok(!html.includes("with the heart first"), page);
    assert.ok(!html.includes("קודם כול בלב"), page);
  }
});
