import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('Side tab 2026-12-31: headings + lesson map in one side לשונית, clean top', () => {
  const html = read('harmony.html'), css = read('css/styles.css'), js = read('js/harmony.js');
  assert.ok(html.includes('<body class="harmony-page"'));
  // Headings group inside the side panel, trilingual.
  assert.ok(html.includes('harmony-map-headings'));
  assert.ok(html.includes('data-ar="عناوين الصفحة" data-en="Page headings" data-he="כותרות העמוד"'));
  for (const id of ['lessons','major-minor-lab','worked-examples','advanced-lessons','book-topics','pathway','youtube-examples','harmony-games','coverage']) {
    assert.ok(html.includes(`href="#${id}"`), id);
    assert.ok(html.includes(`id="${id}"`), id);
  }
  // Lessons 1-30 still ordered in the panel.
  const panel = html.slice(html.indexOf('id="harmonyMapPanel"'), html.indexOf('<main'));
  const nums = [...panel.matchAll(/data-en="Lesson (\d+):/g)].map(m => Number(m[1]));
  assert.deepEqual(nums, Array.from({length:30},(_,i)=>i+1));
  // Labs in page order now.
  assert.ok(panel.indexOf('#major-minor-lab') < panel.indexOf('#notation-lab') ||
            panel.indexOf('href="#major-minor-lab" data-ar="الماجور') < panel.lastIndexOf('href="#notation-lab"'));
  // Pathway no longer stacks at the top before Lesson 1.
  assert.ok(html.indexOf('id="lesson-intervals"') < html.indexOf('id="pathway"'));
  assert.equal((html.match(/<h1/g) || []).length, 1);
  // Slim vertical side tab + full-height side panel, logical side only.
  assert.match(css, /\.harmony-map-btn\{inset-inline-start:0;bottom:auto;top:42%/);
  assert.match(css, /\.harmony-map-btn\{inset-inline-start:\.65rem;top:42%;width:56px/);
  assert.match(css, /border-radius:50%;writing-mode:horizontal-tb/);
  const mapBtn = html.match(/<button type="button" class="harmony-map-btn".*?<\/button>/)[0];
  assert.ok(mapBtn.includes('harmony-map-icon') && mapBtn.includes('aria-label="خارطة الدروس (Lesson Map)"'));
  assert.ok(!mapBtn.replace(/aria-label="[^"]*"/,'').replace(/data-[a-z-]+="[^"]*"/g,'').includes('خارطة'));
  assert.match(css, /\.harmony-map-panel\{inset-inline-start:0;bottom:0;top:0;width:min\(340px,86vw\)/);
  assert.match(css, /body\.harmony-page \.page-hero h1\{font-size:clamp\(1\.3rem/);
  assert.match(css, /\.harmony-map-head\{position:sticky/);
  assert.match(css, /a\[aria-current="true"\]::before\{background:var\(--gold\)/);
  // Open scrolls current lesson into view; music tap closes map; modal has no dead buttons.
  assert.match(js, /currentLink\.scrollIntoView\(\{ block: "center" \}\)/);
  assert.match(js, /closest\("\.bg-music-fab"\)/);
  assert.match(js, /"\.listen-bar, \.harmony-open-btn, \.lesson-nav"/);
  // Names and deleted phrases.
  assert.ok(html.includes('Games of Harmony and Music Theory'));
  assert.ok(!html.includes('ألعاب الهارموني'));
  for (const phrase of ['بيت الموسيقى','الموسيقى تُعلَّم بابتسامة','بالقلب أولًا']) assert.ok(!html.includes(phrase), phrase);
  assert.equal((html.match(/classical-example/g) || []).length, 39);
});


test('Folded-map circle matches Sally approved preview (2026-12-31)', () => {
  const html = read('harmony.html'), css = read('css/styles.css');
  const mapBtn = html.match(/<button type="button" class="harmony-map-btn".*?<\/button>/)[0];
  assert.ok(mapBtn.includes('<svg class="harmony-map-icon"'));
  assert.ok(mapBtn.includes('aria-hidden="true"'));
  assert.ok(!mapBtn.includes('🗺️'));
  for (const label of ['data-ar-aria="خارطة الدروس (Lesson Map)"','data-en-aria="Lesson map"','data-he-aria="מפת השיעורים (Lesson Map)"']) {
    assert.ok(mapBtn.includes(label), label);
  }
  assert.match(css, /\.harmony-map-btn\{width:64px;min-width:64px;max-width:64px;height:64px/);
  assert.match(css, /right:max\(1rem,env\(safe-area-inset-right,0px\)\)/);
  assert.match(css, /border:2px solid #c9a227;color:#fff6e3/);
  assert.match(css, /\.harmony-map-icon\{width:36px;height:36px/);
  assert.match(css, /body\.harmony-page \.bg-music\{inset-inline-start:auto;inset-inline-end:auto;\s+left:max\(1rem/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*\.harmony-map-btn\{transition:none\}/);
});
