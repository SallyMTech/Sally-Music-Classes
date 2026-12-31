import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// Sally 2026-12-31: «تكتبش دو كبير دو صغير اكتب دو ماجور دو مينور وهيك»
// Arabic scale/chord quality is ماجور/مينور, never كبير/صغير. Interval
// names (ثالثة كبيرة/صغيرة) and generic size words stay as they are.
test("Arabic major/minor naming is ماجور/مينور site-wide", () => {
  const files = fs.readdirSync(root).filter((f) => f.endsWith(".html"))
    .concat(fs.readdirSync(path.join(root, "js")).map((f) => "js/" + f));
  const notes = "(?:دو|ري|مي|فا|صول|لا|سي)(?:\\s(?:دييز|بيمول))?";
  const banned = [
    new RegExp(notes + " (?:الكبير|الصغير|كبير|صغير)\\b"),
    /[A-G](?:♯|♭|#|b)? (?:الكبير|الصغير)\b/,
    /الكبير \(Major\)|الصغير \(Minor\)/,
    /(?:السلّم|السلم) (?:الكبير|الصغير)\b/,
    /(?:أكورد|كورد|وتر) (?:الكبير|الصغير|كبير|صغير)\b/,
  ];
  for (const f of files) {
    const t = read(f);
    for (const re of banned) assert.doesNotMatch(t, re, f + " " + re);
  }
  const h = read("harmony.html");
  assert.ok(h.includes("دو ماجور (C Major)"));
  assert.ok(h.includes("دو مينور (C Minor)"));
  assert.ok(h.includes("الماجور (Major) والمينور (Minor)"));
  // Interval quality names are unchanged.
  assert.ok(h.includes("ثالثة كبيرة (Major Third)"));
  assert.ok(h.includes("ثالثة صغيرة (Minor Third)"));
});

test("Lesson 1 explains inclusive counting and tendency goals in C major", () => {
  const h = read("harmony.html");
  for (const s of [
    "نعدّ أسماء النغمات شاملة الطرفين",
    "دو–مي ثالثة (Third) لأننا نعدّ: دو، ري، مي",
    "هل هي النغمة القائدة (Leading Tone) أو الدرجة الرابعة (Scale Degree 4)؟",
    "في سلم دو ماجور (C Major)",
    "سي ← دو",
    "فا ← مي",
    "القائدة تصعد لهدفها، والرابعة تنزل لهدفها",
  ]) assert.ok(h.includes(s), s);
});
