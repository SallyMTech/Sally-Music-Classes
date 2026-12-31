import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {validateSignedAgreement,isMinorBirthDate,canShowBit} from '../js/logic.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('QA 2026-12-23: minor derived from birth date, not checkbox',()=>{
 assert.equal(isMinorBirthDate('2015-05-01',new Date('2026-12-23')),true);
 assert.equal(isMinorBirthDate('2027-02-31'),null);
 const base={agreementOpened:true,typedAgreement:'אני מאשר/ת',signerName:'Test',signerId:'123456789',signerRelationship:'self',signatureDate:'2026-12-23',signaturePngBase64:'A'.repeat(500),signatureStrokes:2,agreementCheckbox:true,studentIsMinor:false,
  agreementFields:{studentFirstName:'A',studentLastName:'B',studentSchool:'S',studentClass:'5',studentBirthDate:'2015-05-01',studentId:'123456789',priorPianoYears:'1'}};
 const errs=validateSignedAgreement(base,new Date('2026-12-23T12:00:00'));
 assert.ok(errs.includes('minorNeedsParent'));assert.ok(errs.some(e=>e.startsWith('agreementField:parent')));
 assert.equal(canShowBit({status:'confirmed',bit_allowed:false}),false);});
test('QA 2026-12-23: no fake slots, no auto-tick, token scrub, referrer policy',()=>{
 const b=read('js/booking.js');
 assert.ok(!b.includes('SLOTS.slice(0,2)'));assert.ok(b.includes('Loading available times'));
 assert.ok(!b.includes('$("termsAgreed").checked=true'));
 assert.ok(b.includes('history.replaceState'));
 for(const f of ['index.html','admin.html','shop.html','privacy.html','404.html'])
  assert.ok(read(f).includes('name="referrer"'),f);});
test('QA 2026-12-23: audio/game fixes',()=>{
 assert.ok(read('js/background-music.js').includes('enabled && !holds.size'));
 assert.ok(!read('js/background-music.js').includes('addEventListener("keydown", firstInteraction'));
 assert.ok(read('js/games.js').includes('lsGet'));
 assert.ok(read('js/harmony.js').includes('current = nextHarmonyQuestion(progress); answered = false;'));});
test('QA focus 2026-12-23 late: harmony modal/path, contrast, shop aria',()=>{
 const h=read('js/harmony.js');
 assert.ok(h.includes('Language switch re-renders the SAME question'));
 assert.ok(h.includes('aria-haspopup'));assert.ok(h.includes('modalOpener'));
 assert.ok(h.includes('removeAttribute("id")'));
 assert.ok(read('css/styles.css').includes('--gold-text:#7a521e'));
 assert.ok(read('shop.html').includes('data-ar-aria="التنقل الرئيسي"'));
 assert.ok(!read('shop.html').includes('data-ar-alt="التنقل الرئيسي"'));});
test('QA focus: listen hold/pause/manifest, booking catches, admin fields',()=>{
 const l=read('js/listen.js');
 assert.ok(l.includes('release("narration")'));assert.ok(!l.includes('release("listen")'));
 assert.ok(l.includes('loadingPaused'));assert.ok(l.includes('manifestPromise = null'));
 const b=read('js/booking.js');
 assert.ok(b.includes('catch(slotFail)')); // QA 2026-12-31: RPC error shows fallback too
 assert.ok((b.match(/catch\(e\)\{error/g)||[]).length>=2);
 const a=read('js/admin.js');
 assert.ok(a.includes('row.agreement_fields'));assert.ok(a.includes('Confirm Bit receipt'));});
test('QA focus: games prompt stop, daily, slide, labels',()=>{
 const g=read('js/games.js'),gl=read('js/games-logic.mjs');
 assert.ok(g.includes('function stopPrompt()'));assert.ok(g.includes('pendingDaily'));
 assert.ok(gl.includes('slid_under_rest'));
 assert.ok(!gl.includes('Ode to Joy / Symphony No. 9 / Ode to Joy'));
 assert.ok(!gl.includes('(Scale Degree) את'));});
