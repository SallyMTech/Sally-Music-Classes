import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("harmony.html");
const js = read("js/harmony.js");
const listen = read("js/listen.js");
const css = read("css/styles.css");

// Sally, 2026-12-31: «بدي بعد كل قسم كباس واحد اكمل الاسئلة ويطب لعبة
// عن القسم نتاكد اذا الشخص فهم» — after every Harmony section, ONE
// «أكمل الأسئلة» button opens that section's own game, so she can be
// sure whoever read the section understood it.
const SECTIONS = [
  "lesson-intervals", "lesson-triads", "lesson-satb", "lesson-voiceleading",
  "lesson-cadences", "lesson-figured", "notation-lab", "major-minor-third",
  "major-minor-voice-leading", "major-minor-cadences", "worked-progression",
  "worked-v7", "worked-cadences", "worked-parallels", "lesson-nonchord",
  "lesson-sevenths", "lesson-secondary", "lesson-modulation", "lesson-mixture",
  "lesson-neapolitan", "lesson-augmented-sixth", "lesson-sequences",
  "lesson-phrase", "lesson-enharmonic", "lesson-large-form",
  "lesson-key-scales-modes", "lesson-rhythm-meter", "lesson-counterpoint",
  "lesson-tonic-dominant-elaboration", "lesson-submediant-areas",
  "lesson-predominant-sevenths", "lesson-inversion-techniques",
  "lesson-figuration", "lesson-leading-tone-sevenths",
  "lesson-added-dissonance", "lesson-other-chromatic",
  "lesson-chromatic-large", "lesson-keyboard-reduction", "youtube-examples",
];

function sectionBody(id) {
  if (id === "youtube-examples") {
    const start = html.indexOf('id="youtube-examples"');
    return html.slice(start, html.indexOf('id="harmony-games"', start));
  }
  const m = html.match(new RegExp(
    `<article class="lesson[^"]*" id="${id}">([\\s\\S]*?)</article>`));
  assert.ok(m, id + " article");
  return m[1];
}

test("every Harmony section ends with exactly one «أكمل الأسئلة» button", () => {
  assert.equal(SECTIONS.length, 39);
  assert.equal((html.match(/data-section-game="/g) || []).length, 39);
  for (const id of SECTIONS) {
    const body = sectionBody(id);
    const buttons = [...body.matchAll(/<button[^>]*data-section-game="([^"]+)"[^>]*>/g)];
    assert.equal(buttons.length, 1, id + " has exactly one game button");
    assert.equal(buttons[0][1], id, id + " button opens its own section");
    assert.ok(buttons[0][0].includes('class="section-game-btn"'), id);
    assert.ok(buttons[0][0].includes('data-ar="🎮 أكمل الأسئلة"'), id + " Arabic label");
    assert.ok(buttons[0][0].includes('data-en="🎮 Complete the questions"'), id + " English label");
    assert.ok(buttons[0][0].includes('data-he="🎮 השלימו את השאלות"'), id + " Hebrew label");
    assert.ok(buttons[0][0].includes('aria-expanded="false"'), id);
    // The button sits after the section's questions (end of section,
    // before any next-lesson link that follows it).
    const lastQ = body.lastIndexOf('class="harmony-q');
    assert.ok(buttons[0].index > lastQ, id + " button after questions");
  }
});

test("every Harmony section game has 3 trilingual explained questions", () => {
  let total = 0;
  let added = 0;
  let addedPlay = 0;
  for (const id of SECTIONS) {
    const body = sectionBody(id);
    const chunks = body.split(/<div class="harmony-q/).slice(1);
    assert.equal(chunks.length, 3, id + " has a 3-question game");
    for (const chunk of chunks) {
      total++;
      const answer = chunk.match(/^\s*(?:section-game-added")?\s*data-answer="(\d+)"/) ||
        chunk.match(/data-answer="(\d+)"/);
      assert.ok(answer && [0, 1, 2].includes(Number(answer[1])), id + " answer key");
      // Prompt, 3 choices and feedback explanation, all trilingual.
      assert.match(chunk, /<p data-ar="[^"]+" data-en="[^"]+" data-he="[^"]+">/, id + " prompt");
      const choices = [...chunk.matchAll(
        /data-choice="(\d+)"[^>]*data-ar="[^"]+" data-en="[^"]+" data-he="[^"]+"/g)];
      assert.deepEqual(choices.map((c) => Number(c[1])).sort(), [0, 1, 2],
        id + " three trilingual choices");
      assert.match(chunk,
        /harmony-feedback hidden" aria-live="polite" data-why-ar="[^"]+" data-why-en="[^"]+" data-why-he="[^"]+"/,
        id + " explained feedback");
      if (chunk.startsWith(' section-game-added"')) {
        added++;
        const play = chunk.match(/data-play="([0-9,;]+)"/);
        if (play) {
          addedPlay++;
          for (const group of play[1].split(";"))
            for (const n of group.split(","))
              assert.ok(Number(n) >= 21 && Number(n) <= 108, id + " MIDI " + n);
          const key = chunk.match(/data-key="([^"]+)"/);
          if (key) assert.match(key[1], /^[A-G][#b](,[A-G][#b])*$/, id + " key signature");
          const time = chunk.match(/data-time="([^"]+)"/);
          if (time) assert.match(time[1], /^\d+\/\d+$/, id + " time signature");
          const spell = chunk.match(/data-spell="([^"]+)"/);
          if (spell) assert.match(spell[1], /^(\d+:[A-G][#bn])([;,]\d+:[A-G][#bn])*$/,
            id + " spelling");
        }
      }
    }
  }
  assert.equal(total, 117); // 39 sections x 3 questions
  assert.equal(added, 49); // new questions added 2026-12-31
  assert.equal(addedPlay, 39); // most new questions show notation + audio
});

test("section-game behaviour: progress, stars, retry, review, saved best", () => {
  for (const id of SECTIONS) assert.ok(js.includes(`"${id}"`), id + " in game list");
  assert.match(js, /sally-harmony-section-games/); // guest/local progress only
  assert.match(js, /section-game-progress/);
  assert.match(js, /firstRight/); // first-try score
  assert.match(js, /⭐⭐⭐/); // stars summary
  assert.match(js, /data-section-game-reset/); // play again
  assert.match(js, /wrongStreak >= 2/); // gentle review after 2 wrong
  assert.match(js, /aria-controls/);
  assert.match(js, /panel\.hidden = !open/); // opens in place
  // Worked-example guided/independent headings move into the game.
  assert.match(js, /h4\[data-stage="guided"\]/);
  // Modal clone button toggles its own cloned panel.
  assert.match(js, /openBtn\.closest\("\.harmony-modal"\)/);
  // Answers lock once correct and wrong answers explain without
  // revealing the correct choice.
  assert.match(js, /answeredRight === "1"\) return/);
  assert.match(css, /\.section-game-btn\{/);
  assert.match(css, /\.section-game\[hidden\]\{display:none\}/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.section-game-progress/);
});

test("section games keep narration exact and Sally's naming rules", () => {
  // New game prompts/UI are dynamic game text: Listen skips them, so
  // the embedded female Arabic recording still reads the lesson's
  // exact written text (never a summary, never a male voice).
  assert.match(listen, /section-game-ui/);
  assert.match(listen, /section-game-added/);
  assert.match(listen, /inSectionGame/);
  // Deleted phrases never return; YouTube label stays Sally's wording.
  for (const bad of ["بيت الموسيقى", "الموسيقى تُعلَّم بابتسامة", "بالقلب أولًا",
                     "university explanation", "شرح جامعي"])
    assert.ok(!html.includes(bad), bad);
  assert.ok(html.includes("YouTube Referral"));
  assert.ok(html.includes("Key Signature") && html.includes("Time Signature"));
  // Standalone Key/Time Signature games are still there.
  assert.ok(html.includes('id="game-key-signature"'));
  assert.ok(html.includes('id="game-time-signature"'));
});
