// Live-browser student check 2026-12-31, phone defects:
// (a) opening a game landed with answers below the fold;
// (b) PD/classical examples rendered the score twice (one per
//     listen button), highlight only on the upper copy;
// (c) Scale Explorer Level/Mode dropdowns wrapped/truncated;
// (d) games footer back-link cut off at the RTL edge.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const games = read("js/games.js");
const harmony = read("js/harmony.js");
const css = read("css/games.css");
const harmonyHtml = read("harmony.html");

test("opening a game lands on question + answers, not card top", () => {
  assert.match(games, /function landOnQuestion\(promptEl,choicesEl\)/);
  assert.match(games, /landOnQuestion\(\$\("prompt"\),\$\("choices"\)\)/);
  assert.match(games, /landOnQuestion\(\$\("chordTurn"\),\$\("chordChoices"\)\)/);
  assert.doesNotMatch(games, /\$\("gameCard"\)\.scrollIntoView/);
  assert.doesNotMatch(games, /\$\("chordCard"\)\.scrollIntoView/);
});

test("slow listen button shares the single score, no duplicate", () => {
  assert.match(harmony, /if \(btn\.hasAttribute\("data-notation-slow"\)\) return;/);
  // slow button still finds the one figure to highlight
  assert.match(harmony, /btn\.parentElement\.querySelector\("\.example-notation-wrap,\.notation-figure"\)/);
  // every slow button is paired with a normal button in its block
  const slow = (harmonyHtml.match(/data-notation-slow/g) || []).length;
  const play = (harmonyHtml.match(/data-notation-play/g) || []).length;
  assert.ok(slow > 0 && play >= slow * 2 - 3, `${play} play vs ${slow} slow`);
});

test("Level/Mode dropdowns get full-width phone rows, no truncation", () => {
  assert.match(css, /#gameCard \.row\{flex-wrap:wrap\}/);
  assert.match(css, /#difficulty\{flex:1 1 100%;width:100%\}/);
  assert.match(css, /#scaleMode\{flex:1 1 100%;width:100%\}/);
  assert.match(css, /#difficulty,#scaleMode\{min-width:0;max-width:100%\}/);
});

test("games footer back-link wraps inside the page (RTL safe)", () => {
  assert.match(css, /#bookingLink\{display:inline-block;max-width:100%;overflow-wrap:break-word;/);
  assert.match(css, /padding-inline:1rem/);
});
