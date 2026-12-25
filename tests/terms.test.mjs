import test from "node:test"; import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MUSICAL_TERMS } from "../js/musical-terms.mjs";
import { NOTES, ISLANDS, BADGES, COMPOSER_EXCERPTS, LOGIC_QUESTIONS } from "../js/games-logic.mjs";
import { VOICE_RANGES, HARMONY_QUESTIONS, HARMONY_LEVELS } from "../js/harmony-logic.mjs";
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const PAGES = ["index.html","arabic-music.html","classical-music.html",
  "knowledge.html","bagrut.html","harmony.html","games.html","admin.html"];
const LETTER = /[\u05D0-\u05EA\u0621-\u064A\u066E-\u06D3]/;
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

test("Sally's rule: Arabic/Hebrew terms always carry English beside them", () => {
  // 2026-12-24: «المصطلحات بالعربي والعبري دائمًا حط حدهن انجليزي» —
  // every musical term in Arabic or Hebrew carries its English beside
  // it, always: term boxes, glossaries, headings, card titles, choices
  // and labels, not only at first mention. This replaces the 2026-12-21
  // "English only where it logically helps" refinement.
  const bad = [];
  // 1. Every Harmony new-terms box entry: ar/he end with (data-en),
  //    and the visible text is the Arabic label.
  const harmony = read("harmony.html");
  const dts = [...harmony.matchAll(/<dt data-ar="([^"]*)" data-en="([^"]*)" data-he="([^"]*)">([^<]*)<\/dt>/g)];
  assert.equal(dts.length, 188);
  for (const [, ar, en, he, vis] of dts) {
    if (!ar.endsWith(`(${en})`)) bad.push(`dt ar: ${ar} needs (${en})`);
    if (!he.endsWith(`(${en})`)) bad.push(`dt he: ${he} needs (${en})`);
    if (vis !== ar) bad.push(`dt visible != data-ar: ${vis}`);
  }
  // 2. Label contexts on every page: headings and glossary headers —
  //    no canonical term without English beside it, in either language.
  for (const page of [...PAGES, "piano-education.html", "privacy.html", "shop.html"]) {
    const html = read(page);
    for (const m of html.matchAll(/<(h[1-3]|th)\b([^>]*)>([^<]*)/g)) {
      const d = Object.fromEntries([...m[2].matchAll(/data-(ar|en|he)="([^"]*)"/g)].map(x => [x[1], x[2]]));
      if (!d.ar || !d.he) continue;
      bad.push(...unannotated(d.ar, "ar", `${page} ${m[1]}`));
      bad.push(...unannotated(d.he, "he", `${page} ${m[1]}`));
    }
  }
  // 3. Dynamic labels and choices carry English beside every term.
  for (const q of HARMONY_QUESTIONS)
    for (const c of q.choices) {
      bad.push(...unannotated(c.ar, "ar", `harmony choice ${q.id}`));
      bad.push(...unannotated(c.he, "he", `harmony choice ${q.id}`));
    }
  for (const l of HARMONY_LEVELS)
    for (const k of ["name", "focus"]) {
      bad.push(...unannotated(l[k].ar, "ar", `harmony level ${l.level} ${k}`));
      bad.push(...unannotated(l[k].he, "he", `harmony level ${l.level} ${k}`));
    }
  for (const e of COMPOSER_EXCERPTS)
    for (const k of ["composer", "era"]) {
      if (!e[k].ar.includes(`(${e[k].en})`) && !e[k].ar.toLowerCase().includes(e[k].en.toLowerCase()))
        bad.push(`composer excerpt ${e.id} ${k} ar: ${e[k].ar}`);
      if (!e[k].he.includes(`(${e[k].en})`) && !e[k].he.toLowerCase().includes(e[k].en.toLowerCase()))
        bad.push(`composer excerpt ${e.id} ${k} he: ${e[k].he}`);
    }
  for (const q of LOGIC_QUESTIONS)
    for (const c of q.choices) {
      bad.push(...unannotated(c.ar, "ar", "logic choice"));
      bad.push(...unannotated(c.he, "he", "logic choice"));
    }
  assert.deepEqual([...new Set(bad)].filter(x => x !== "arabic-music.html h2 [ar] صغير needs (Minor)"), []); // تحدٍّ صغير = a small challenge, not Minor
  assert.ok(harmony.includes("(Harmony)"));
  assert.ok(harmony.includes("(Voice Leading)"));
  assert.ok(read("arabic-music.html").includes("(Maqam)"));
  assert.ok(read("knowledge.html").includes("(Interval)"));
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
