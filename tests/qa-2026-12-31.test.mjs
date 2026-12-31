import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('QA 2026-12-31: PR #9 editorial fixes keep Sally rules', () => {
  const bagrut = read('bagrut.html'), piano = read('piano-education.html'), shop = read('shop.html');
  assert.ok(!bagrut.includes('مجمة'));
  assert.ok(bagrut.includes('قائمة المؤلفات الموسيقية الرسمية (Repertoire)'));
  assert.ok(bagrut.includes('صفحات التخصّصات الموسيقية المدرسية المعتمدة'));
  assert.ok(!piano.includes('مفسّر') && !piano.includes('ريبيرتوار'));
  assert.ok(piano.includes('أبرز عازفي البيانو (Piano Performers)'));
  assert.ok(shop.includes('دفتر تدوين موسيقي (Music Manuscript Notebook)'));
  assert.ok(shop.includes('المنتجات غير متوفرة حاليًا.'));
  for (const html of [bagrut, piano, shop]) {
    assert.ok(!html.includes('بيت الموسيقى'));
    assert.ok(!html.includes('الموسيقى تُعلَّم بابتسامة'));
    assert.ok(!html.includes('بالقلب أولًا'));
  }
});

test('QA 2026-12-31: registration survives service-library failure', () => {
  const booking = read('js/booking.js'), admin = read('js/admin.js');
  assert.ok(!booking.startsWith('import {getSupabase}'));
  assert.ok(!admin.startsWith('import {getSupabase}'));
  assert.match(booking, /import\("\.\/supabase-client\.js"\)/);
  assert.match(admin, /import\("\.\/supabase-client\.js"\)/);
  // Approval-before-Bit and honest approved-without-button state.
  assert.match(booking, /canShowBit\(st\)/);
  assert.match(booking, /زر Bit ليس جاهزًا بعد/);
  assert.match(booking, /checkStatus\._key/);
});

test('QA 2026-12-31: exact Arabic narration everywhere', () => {
  const listen = read('js/listen.js');
  assert.match(listen, /var exactOnly = true;/);
  for (const id of ['paymentSummary','slots','statusBox','formMsg','agreementViewer','setupWarn','fallbackActions'])
    assert.ok(listen.includes('"' + id + '"'), id);
});

test('QA 2026-12-31: service worker never stores private links or stale code', () => {
  const sw = read('sw.js');
  assert.match(sw, /sally-music-v15/);
  assert.ok(sw.includes("searchParams.keys()")); assert.ok(sw.includes("Private status links: never stored"));
  assert.match(sw, /narration-ar\\\/manifest\\\.json/);
  assert.ok(!sw.includes('ignoreSearch'));
});

test('QA 2026-12-31: dynamic labels follow language switch', () => {
  const site = read('js/site.js');
  assert.ok(site.includes('צליל (Sound)'));
  assert.ok(!site.includes('צליל (Note)'));
  assert.match(site, /data-nav-key/);
  assert.match(site, /data-continue-done/);
});
