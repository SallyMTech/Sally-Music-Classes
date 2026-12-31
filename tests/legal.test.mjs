import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('legal: no uncertain images, credits complete',()=>{const s=read('arabic-music.html');
 for(const bad of ['Fairuz_1971','Zaki_Nassif.png','Sabah_Fakhri.png','Attar-Aram','SabahTheLegend','Novalib2','see file page for licence'])assert.ok(!s.includes(bad),bad);
 for(const ok of ['Fairuz_1946','Sargon Boulos','CC0','Wajdi Shaya','CC BY-SA 4.0','no verified licensed portrait'])assert.ok(s.includes(ok),ok);
 assert.ok(read('classical-music.html').includes('Charles Reutlinger'));});
test('legal: privacy/accessibility page and honest agreement copy',()=>{const p=read('privacy.html'),i=read('index.html');
 for(const ok of ['sallyghcontact@gmail.com','90','Bit','Registration details are private','only Sally can see them'])assert.ok(p.includes(ok),ok);
 assert.ok(!i.includes('cannot be downloaded'));assert.ok(!i.includes('ولا يمكن تنزيلها'));
 assert.ok(i.includes('يناير–يونيو 2027'));assert.ok(i.includes('privacy.html')||i.includes('الخصوصية'));});
test('legal: pinned supabase, synthesized PD music only',()=>{assert.ok(read('js/supabase-client.js').includes('@supabase/supabase-js@2.120.1'));
 assert.ok(!read('index.html').includes('Roblox'));});
test('listen TTS + harmony modal, no large piano picture',()=>{const l=read('js/listen.js');
 for(const ok of ['speechSynthesis','ar-SA','en-US','he-IL','data-listen-pause','data-listen-stop'])assert.ok(l.includes(ok),ok);
 for(const p of ['index.html','harmony.html','arabic-music.html','privacy.html'])assert.ok(read(p).includes('js/listen.js'),p);
 const h=read('js/harmony.js');assert.ok(h.includes('harmony-modal'));assert.ok(h.includes('panel.scrollIntoView')); // tap fix: game scrolls into view
 const i=read('index.html'),css=read('css/styles.css');for(const bad of ['Konzerthaus','Jorge Royan','piano-band','Grand%20piano'])assert.ok(!i.includes(bad),bad);assert.ok(!css.includes('piano-band'));});
test('UX QA: skip links, viewport, alt, touch targets',()=>{for(const p of ['index.html','admin.html','games.html','harmony.html','privacy.html']){const s=read(p);assert.ok(s.includes('class="skip"'),p);assert.ok(s.includes('viewport'),p);assert.ok(!/<img(?![^>]*alt=)/.test(s),p)}assert.ok(read('css/styles.css').includes('min-height:44px'))});

test('simple classic design, less clutter',()=>{const css=read('css/styles.css'),i=read('index.html');assert.ok(css.includes('Simple classic design'));assert.ok(css.includes('.hero-notes{display:none}'));const nav=i.match(/<nav class="mainnav"[\s\S]*?<\/nav>/)[0];const hrefs=[...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(hrefs).size,hrefs.length)});

test('minimalist classic design, pretty and calm',()=>{const css=read('css/styles.css'),g=read('css/games.css');
 assert.ok(css.includes('Minimalist classic design'));assert.ok(css.includes('.piano-keys{display:none}'));
 assert.ok(css.includes('--shadow:none'));assert.ok(css.includes('max-width:880px'));
 assert.ok(g.includes('Minimalist classic games'));
 for(const p of ['index.html','games.html','harmony.html']){const s=read(p);assert.ok(s.includes('data-he'),p)}});

test('TTS default speed 1.2x with speed control',()=>{const l=read('js/listen.js');assert.ok(l.includes('var rate = 1.2'));assert.ok(l.includes('u.rate = rate'));assert.ok(l.includes('data-listen-speed'));assert.ok(l.includes('<option value="1.2" selected>'));assert.ok(!l.includes('u.rate = 0.95'))});

test('headings in side לשונית on every public page, minimalist kept (Sally 2026-12-21)',()=>{
 const pages=['index.html','arabic-music.html','classical-music.html','knowledge.html','harmony.html','bagrut.html','games.html','privacy.html'];
 const titles=['الرئيسية','عن سالي','البرامج','التسجيل','منطقة الطلاب','الموسيقى العربية (Arabic Music)','الموسيقى الكلاسيكية (Classical Music)','تعليم البيانو (Piano Education)','موسوعة الموسيقى (Music Knowledge)','الهارموني وقيادة الأصوات (Harmony and Voice Leading)','تحضير البجروت (Bagrut Prep)','عالم سالي الموسيقي (Sally Music World)','المتجر'];
 for(const p of pages){const s=read(p);const nav=s.match(/<nav class="mainnav"[\s\S]*?<\/nav>/)[0];
  const labels=[...nav.matchAll(/data-ar="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(labels,titles,p);
  assert.ok(s.indexOf('class="mainnav"')<s.indexOf('<main'),p+' nav in static HTML, moved to drawer by site.js');}
 const css=read('css/styles.css');
 assert.ok(css.includes('top items in the side לשונית'));
 assert.ok(css.includes('.topbar-minimal{flex-wrap:wrap'));
 assert.ok(read('js/site.js').includes('drawer.appendChild(nav)'));
 assert.ok(css.includes('Minimalist classic design'));});
test('listen: soft piano behind calm female voice, toggle, stop sync',()=>{const l=read('js/listen.js');
 for(const ok of ['data-listen-piano','aria-pressed','PIANO_LEVEL = 0.03','startPiano','stopPiano','pausePiano','resumePiano','pickVoice','MALE_NAMES','FEMALE_NAMES','u.pitch = 0.95','sentences(text)','SallyBackgroundMusic'])assert.ok(l.includes(ok),ok);
 // stop / end / language change all stop piano with the voice
 assert.ok(l.includes('synth.cancel();'));
 assert.ok(l.includes('audioEl.pause()'),'embedded Arabic stops with piano');
 assert.ok(l.includes('stopPiano(1.4)'));
 assert.ok(l.includes('hasName(name, FEMALE_NAMES) && !hasName(name, MALE_NAMES)'),'female-only voice filter');
 assert.ok(read('css/styles.css').includes('listen-piano-off'))});
test('listen: exact written text, female only, embedded Arabic, no summaries (Sally 2026-12-23)',()=>{
 const l=read('js/listen.js');
 for(const ok of ['exact written text','collectText','cleanText(el)','pickVoiceAsync','voiceschanged','no male fallback','data-listen-status','"laila"','never a summary recording','admin\\.html'])assert.ok(l.includes(ok),ok);
 // Old summary recordings must never be played instead of the written text.
 for(const bad of ['playNarration','NARRATION','-ar.mp3.b64','-en.mp3.b64','-he.mp3.b64','.slice(0, 6000)'])assert.ok(!l.includes(bad),bad);
 assert.ok(l.includes('assets/audio/narration-ar/'),'embedded exact-text Arabic');
 // Every public written page loads the exact-text reader.
 for(const p of ['index.html','arabic-music.html','classical-music.html','knowledge.html','harmony.html','bagrut.html','games.html','piano-education.html','privacy.html','shop.html'])
  assert.ok(read(p).includes('js/listen.js'),p);
});
