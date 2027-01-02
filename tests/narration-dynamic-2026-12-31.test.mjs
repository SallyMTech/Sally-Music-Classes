import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const listen = read('js/listen.js');

// Extract the real sentences() chunker and run it: dynamic EN/HE text
// must be read exactly — every word whole, decimals intact.
function chunker(lang) {
  const start = listen.indexOf('  function sentences(text) {');
  const end = listen.indexOf('\n  // --- Embedded', start);
  assert.ok(start > 0 && end > start, 'sentences() found');
  const src = listen.slice(start, end) + '\nsentences;';
  return vm.runInNewContext(src, { lang: () => lang });
}

test('dynamic narration chunking never splits a word or a decimal', () => {
  for (const lang of ['en', 'he', 'ar']) {
    const sentences = chunker(lang);
    const longWord = 'supercalifragilisticexpialidocious'.repeat(9);
    const text = `Price is 450.5 and speed 1.2 times. ${longWord} ` +
      'word '.repeat(80) + 'end.';
    const chunks = sentences(text);
    // Every word survives whole and in order; decimals restored.
    assert.equal(chunks.join(' ').replace(/\s+/g, ' '),
      text.replace(/\s+/g, ' '), lang);
    assert.ok(chunks.some(c => c.includes('450.5')), lang + ' decimal');
    assert.ok(!chunks.join(' ').includes('\u0001'), lang + ' guard restored');
  }
});

test('Arabic dynamic text: exact recording or honest refusal, never device/male', () => {
  // Arabic stays embedded-only (Sally 2026-12-23); a changed/opened
  // section refuses instead of reading words no longer on screen,
  // and the message says why and what to do.
  assert.ok(listen.includes('mode: lang() === "ar" ? "embedded" : "device"'));
  assert.ok(listen.includes('var exactOnly = true;'));
  assert.ok(listen.includes('يرجى إغلاق الجزء المفتوح والمحاولة مرة أخرى'));
  assert.ok(listen.includes('لا يطابق النص تمامًا'));
});

test('female voice: known unnamed Chrome English voice accepted, no male fallback', () => {
  assert.ok(listen.includes('"google us english"'));
  assert.ok(listen.includes('if (!female.length) return null; // no male fallback, ever'));
});

test('speed change while paused does not restart narration', () => {
  assert.ok(listen.includes('!isPaused() && !current.loadingPaused'));
});

test('notation SVG never pollutes the exact-text narration hash', () => {
  // SVG element tagName is lowercase ('svg') in browsers, so the
  // uppercase SKIP_TAGS lookup must normalise case; notation wraps
  // are skipped whole so clef/note labels are never read aloud or
  // make the embedded recording hash mismatch.
  assert.ok(listen.includes('(node.tagName || "").toUpperCase()'));
  assert.ok(listen.includes('node.classList.contains("example-notation-wrap")'));
  assert.ok(listen.includes('node.classList.contains("notation-figure")'));
});
