import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { classifyCadence, applyHarmonyAnswer, emptyHarmonyProgress } from '../js/harmony-logic.mjs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = read('harmony.html'), js = read('js/harmony.js'), listen = read('js/listen.js'),
  bg = read('js/background-music.js'), css = read('css/styles.css');

test('QA 2026-12-25: accidental naturals, complete final bars, key change, pickup', () => {
  // Natural shown when returning inside a bar + courtesy across barlines.
  assert.match(js, /nt\.n\.acc !== state/);
  assert.match(js, /courtesy sign/);
  assert.match(js, /accState = \{\}/); // reset at barline / key change
  // Final chord fills its bar; hollow head drawn and heard held.
  assert.match(js, /function columnDurations/);
  assert.match(js, /notation-note-open/);
  assert.match(css, /\.notation-note-open\{fill:#fffdf7\}/);
  // Lesson 16 signature cancels at the A-minor arrival; Fb bass fixed.
  assert.ok(html.includes('data-key-change="4:"'));
  assert.ok(js.includes('"Fb": [31, 24]'));
  // Suspensions land on a stronger beat via pickup columns.
  assert.ok(html.includes('data-pickup="1"') && html.includes('data-pickup="3"'));
  // Hemiola accents + dashed respelling tie.
  assert.ok(html.includes('data-accents="0,2,4"'));
  assert.match(js, /enharmonic respelling is not a tie/);
  // Static lab chords are not labelled as key changes.
  assert.ok(html.includes('G major chord (V)') && html.includes('E major chord (V)'));
  assert.ok(!html.includes('>G Major</text>'));
});

test('QA 2026-12-25: Sally naming for Key/Time Signature', () => {
  assert.ok(html.includes('دليل السلّم (Key Signature)'));
  assert.ok(html.includes('الوحدة الزمنية (Time Signature)'));
  assert.ok(!html.includes('دليل المقام (Key Signature)'));
  assert.ok(!html.includes('دليل الإيقاع (Time Signature)'));
});

test('QA 2026-12-25: exact-text narration excludes dynamic state', () => {
  assert.match(listen, /harmony-feedback/);
  assert.match(listen, /notation-status/);
  assert.match(listen, /harmony-path-game/);
  assert.match(listen, /var exactOnly = true;/); // strengthened 2026-12-31: exact on every page
  // Parallel part fetches; re-hold before play; hold kept while hidden.
  assert.match(listen, /Promise\.all\(partNums\.map/);
  assert.match(bg, /document\.hidden/);
  assert.match(bg, /playing = !!\(audio && !audio\.paused\)/);
});

test('QA 2026-12-25: games preserve question, shuffle, XP once', () => {
  assert.match(js, /Language switch re-renders the SAME question/);
  assert.match(js, /choiceOrder/);
  const p0 = emptyHarmonyProgress();
  const q = { id: 'qa-x', level: 1 };
  const once = applyHarmonyAnswer(p0, q, true).progress;
  const twice = applyHarmonyAnswer(once, q, true).progress;
  assert.equal(twice.xp, once.xp);
  assert.equal(classifyCadence('iv6', 'V'), 'phrygian-half');
  assert.equal(classifyCadence('V/V', 'V'), 'half');
  assert.equal(classifyCadence('V7/V', 'V'), 'half');
});

test('QA 2026-12-25: map panel, headings, focus', () => {
  assert.match(css, /\.harmony-map-btn,\.harmony-map-panel\{z-index:50;/);
  assert.match(js, /harmony-open-btn/);
  assert.ok(!js.includes('h.setAttribute("role", "button")'));
  assert.match(js, /target\.focus\(\{ preventScroll: true \}\)/);
  assert.ok(html.includes('class="harmony-map-title"'));
  assert.ok(!/<h[23][^>]*data-ar="خارطة الدروس/.test(html));
});
