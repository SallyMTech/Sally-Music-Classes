import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {makeChordQuestion} from '../js/games-logic.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('search: exact Harmony lesson number AR/EN/HE, ArrowUp wrap, no hint',()=>{
 const s=read('js/site.js');
 assert.ok(s.includes('row._lessonNo = ++lessonNo'));
 assert.match(s,/lesson\|\(\?:ال\)\?درس\|שיעור/);
 assert.ok(s.includes('active < 0 ? results.length - 1 : active - 1'));
 assert.ok(!s.includes('site-search-hint'));
 assert.ok(s.includes('[٠-٩۰-۹]'));
 // 30 numbered lessons in index order
 const idx=[...s.matchAll(/"harmony\.html#lesson-/g)];assert.equal(idx.length,30);
});

test('service worker: cache only when every query key is lang or v',()=>{
 const sw=read('sw.js');
 assert.ok(sw.includes('sally-music-v15'));
 assert.ok(sw.includes('[...url.searchParams.keys()].every'));
 assert.ok(sw.includes('k === "lang" || k === "v"'));
 assert.ok(!sw.includes('/^[?&](lang|v)=/'));
 // simulate the guard
 const ok=q=>![...new URLSearchParams(q).keys()].every(k=>k==='lang'||k==='v')===false;
 assert.equal(ok('lang=en'),true);assert.equal(ok('lang=en&v=2'),true);
 assert.equal(ok('lang=en&token=secret'),false);assert.equal(ok('token=secret'),false);
});

test('shop minimal: heading + unavailable only, no long article, no duplicate rel',()=>{
 const s=read('shop.html');
 assert.ok(s.includes('المنتجات غير متوفرة حاليًا.'));
 assert.ok(!s.includes('shop-note'));assert.ok(!s.includes('gov.il'));
 assert.ok(!/rel="[^"]*" rel=/.test(s));
 const man=JSON.parse(read('assets/audio/narration-ar/manifest.json'));
 assert.equal(man['shop.html'].length,1);assert.equal(man['shop.html'][0].f,'shop-0');
});

test('harmony section games: feedback survives language, next link, close keeps place, aria follows',()=>{
 const s=read('js/harmony.js');
 assert.ok(s.includes('function renderFeedback(q)'));
 assert.ok(s.includes('fb-mistake')&&s.includes('fb-correct')&&s.includes('fb-why'));
 // language handler re-renders full feedback, not a shortened line
 const langBlock=s.slice(s.indexOf('Visible feedback follows'));
 assert.ok(langBlock.includes('renderFeedback(q)'));
 assert.ok(s.includes('section-game-next'));assert.ok(s.includes('SG.next[lang()]'));
 assert.ok(s.includes('keepPlace(openBtn'));
 assert.ok(s.includes('panel.setAttribute("aria-label", SG.title[lang()])'));
});

test('guess the chord: no screen-reader leak, localized inversions, review + next game',()=>{
 const g=read('js/games.js');
 assert.ok(g.includes('chordStaffSVG'));assert.ok(g.includes('ariaLabel||notes.map'));
 assert.ok(g.includes('chord.history'));assert.ok(g.includes('chordNextGame'));
 // deterministic level-3 questions carry localized inversion labels
 let found=false;
 for(let seed=0;seed<200&&!found;seed++){
  let x=seed+1;const rng=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648;};
  const q=makeChordQuestion(3,rng);
  if(q.inversion){found=true;
   assert.match(q.answer.ar,/الانقلاب (الأول|الثاني) \(/);
   assert.match(q.answer.he,/היפוך (ראשון|שני) \(/);
   assert.match(q.answer.en,/(1st|2nd) inversion/);}}
 assert.ok(found,'an inversion question was generated');
});

test('admin partial load + plain action errors, login flow untouched markers',()=>{
 const a=read('js/admin.js');
 assert.ok(a.includes('const settle='));
 assert.ok(a.includes('dashRefresh'));assert.ok(a.includes('function actionError'));
 for(const code of ['bit_not_configured','invalid_transition','registration_not_found','slot_unavailable'])
  assert.ok(a.includes(code),code);
 assert.ok(!a.includes('if(e1||e2||e3||e4||e5)'));
 assert.ok(a.includes('signInWithPassword')); // login flow still present, unchanged shape
});

test('drawer language updates ?lang=, lang attributes, aria-current',()=>{
 const s=read('js/site.js');
 assert.ok(s.includes('SallyLang.apply(btn.getAttribute("data-lang-btn"), true)'));
 assert.ok(s.includes('btn.setAttribute("lang", btn.getAttribute("data-lang-btn"))'));
 assert.ok(read('shop.html').includes('href="shop.html" aria-current="page"'));
 assert.ok(read('index.html').includes('href="#home" aria-current="page"'));
});

test('harmony intro: no false all-original claim, narration entry updated',()=>{
 const h=read('harmony.html');
 assert.ok(!h.includes('كل الدروس والتمارين والأمثلة المسموعة داخل الصفحة أصلية'));
 assert.ok(h.includes('مقتطفات قصيرة من مؤلفات ملحّنين في الملك العام'));
 assert.ok(h.includes('public-domain compositions'));
 assert.ok(h.includes('בנחלת הכלל'));
 const man=JSON.parse(read('assets/audio/narration-ar/manifest.json'));
 assert.equal(man['harmony.html'][0].n,548); // Sally deleted the hero lede 2027-01-01
 assert.equal(man['harmony.html'][1].n,19305);
});
