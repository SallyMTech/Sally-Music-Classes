import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('Whole-site quality 2026-12-31: clean tops, speed, audio, findability', () => {
  const css = read('css/styles.css'), sw = read('sw.js'), site = read('js/site.js'),
        games = read('js/games.js'), harmony = read('js/harmony.js');
  assert.match(css, /\.page-hero h1\{font-size:clamp\(1\.3rem/);
  assert.match(css, /article\.lesson\{content-visibility:auto/);
  assert.match(css, /\.image-credits a\{display:inline-flex;align-items:center;min-height:44px\}/);
  assert.match(sw, /var PAGES = \["\.\/", "index\.html"\];/);
  assert.match(sw, /searchParams\.keys\(\)/);
  assert.ok(site.includes('students.insertBefore(hub'));
  assert.ok(site.includes('Numbers follow the Harmony lesson order'));
  assert.ok(games.includes('function startGameAudio()'));
  assert.ok(harmony.includes('hold("external-video")'));
  for (const f of ['arabic-music.html','classical-music.html','shop.html','index.html']) {
    const html = read(f);
    assert.ok(!/<a href="https:\/\/(commons\.wikimedia|www\.gov\.il|www\.instagram\.com)[^"]*"(?![^>]*target=)/.test(html), f);
  }
});
