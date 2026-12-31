import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");

// Sally, 2026-12-31: «ليش بس اكبس جواب بتختفي الصفحة وبقعد ادور وين
// كنت؟» — «بس اجاوب على اسئلة اللعبة» — «كلهن» (all games). Answering
// must keep the student in place: feedback in place, no scroll jump,
// next question reachable without hunting.
test("games.js pins the tapped answer across feedback re-render", () => {
  const js = read("js/games.js");
  assert.match(js, /function keepPlace\(el,fn\)/);
  assert.match(js, /keepPlace\(btn&&btn\.isConnected\?btn:\$\("gameCard"\),\(\)=>finishInPlace/);
  // Disabling the focused tapped button drops focus to <body> and iOS
  // jumps; choices lock with aria-disabled instead (answered guard).
  assert.doesNotMatch(js, /querySelectorAll\("\.choice,\.piano-key"\)\.forEach\(c=>c\.disabled=true\)/);
  assert.match(js, /c\.setAttribute\("aria-disabled","true"\)/);
  // Next question / play again / piano & build re-renders keep place.
  assert.match(js, /keepPlace\(\$\("prompt"\),newQuestion\)/);
  assert.match(js, /keepPlace\(\$\("extraPlay"\),renderQuestion\)/);
  assert.match(js, /keepPlace\(\$\("choices"\),renderQuestion\)/);
  assert.match(js, /keepPlace\(\$\("runnerCard"\),endRunInPlace\)/);
  // No focus() that scrolls the page away on answer paths.
  assert.doesNotMatch(js, /again\.focus\(\)|pad\.focus\(\)|b\.focus\(\)/);
  assert.match(js, /focusNoScroll\(again\)/);
  const css = read("css/games.css");
  assert.match(css, /#feedback\{min-height:/); // reserved feedback space
  assert.match(css, /\.choice\.locked/);
});

test("harmony.js pins the tapped choice in every harmony game", () => {
  const js = read("js/harmony.js");
  assert.match(js, /function keepPlace\(el, fn\)/);
  // Section/standalone harmony-q answers: capture before, restore after.
  assert.match(js, /var btnTop = btn\.getBoundingClientRect\(\)\.top;/);
  assert.match(js, /updateSectionGame\(q\.closest\("\.section-game"\)\);\s+var fixPlace/);
  // Retry/reset/path-next/level keep place and focus without scrolling.
  assert.match(js, /revealIfNeeded\(firstQ\)/); // reset lands on first question
  assert.match(js, /keepPlace\(pathEl, function \(\) \{ current = null; render\(\); \}\)/);
  assert.match(js, /focusNoScroll\(firstChoice\)/);
  assert.match(js, /revealIfNeeded\(retry/); // feedback/retry revealed, not hunted
  assert.match(js, /closest\("\.harmony-modal-card"\)/); // modal scrolls itself, not window
  assert.doesNotMatch(js, /if \(first\) first\.focus|if \(firstChoice\) firstChoice\.focus/); // modal focus-trap focus() is intentional
  const css = read("css/styles.css");
  assert.match(css, /\.harmony-q \.harmony-feedback\{min-height:/);
});

test("classical/real-music examples actually render their score", () => {
  const js = read("js/harmony.js");
  const html = read("harmony.html");
  // data-notation-play buttons promise "see the score"; the renderer
  // must attach the notation figure to them too (QA 2026-12-31),
  // while notation-lab buttons keep their own figure.
  assert.match(js, /querySelectorAll\("\[data-play\],\[data-notation-play\]"\)/);
  assert.match(js, /btn\.closest\("\.notation-figure"\)\) return;/);
  assert.ok((html.match(/classical-example/g) || []).length >= 39);
});
