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

test("Sally's rule, no exceptions: every musical term has English beside it", () => {
  const bad = [];
  for (const page of PAGES) {
    const html = read(page);
    for (const m of html.matchAll(/data-(?:[a-z]+-)?(ar|he)(?:-[a-z]+)?="([^"]*)"/g)) {
      // Exact agreement §§14-16 field labels are verbatim legal text.
      if (["מספר שנות לימודי פסנתר קודמות *","יום השיעור: יום שישי"].includes(m[2])) continue;
      bad.push(...unannotated(m[2], m[1], page)); }
    for (const m of html.matchAll(/>([^<]+)</g)) {
      if (/^\s*(العربية|עברית)\s*$/.test(m[1])) continue;
      bad.push(...unannotated(m[1], "ar", page + " text"),
               ...unannotated(m[1], "he", page + " text"));
    }
  }
  for (const f of ["js/games-logic.mjs","js/harmony-logic.mjs","js/games.js",
                   "js/practice-tools.js","js/background-music.js",
                   "js/booking.js","js/admin.js","js/site.js"]) {
    const s = read(f);
    for (const m of s.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|`([^`\\]*(?:\\.[^`\\]*)*)`/g)) {
      const val = m[1] ?? m[2] ?? m[3];
      if (!/[\u0600-\u06FF\u0590-\u05FF]/.test(val)) continue;
      for (const seg of val.split(/\$\{[^}]*\}/))
        bad.push(...unannotated(seg, "ar", f), ...unannotated(seg, "he", f));
    }
  }
  assert.deepEqual([...new Set(bad)], []);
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

test("Sally's slogan is the hero and footer tagline, trilingual", () => {
  const index = read("index.html");
  assert.equal((index.match(/class="slogan"/g) || []).length, 2); // hero + footer
  for (const page of PAGES) {
    const html = read(page);
    assert.ok(html.includes('data-ar="الموسيقى تُعلَّم بابتسامة ♪"'), page);
    assert.ok(html.includes('data-en="Music is taught with a smile ♪"'), page);
    assert.ok(html.includes('data-he="מוזיקה מלמדים בחיוך ♪"'), page);
  }
  assert.match(read("css/styles.css"), /\.slogan\{/);
  assert.match(read("css/styles.css"), /footer \.slogan\{/);
});
