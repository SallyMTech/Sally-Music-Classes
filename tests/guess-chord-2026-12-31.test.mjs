import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { makeChordQuestion, spellChordNotes } from '../js/games-logic.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const rngOf=seed=>{let x=seed+1;return()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648;};};
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const pitchOf=t=>12*(t.octave+1)+SEMI[t.letter]+t.accidental;

test('chord spelling is enharmonically correct (stacked thirds)',()=>{
 const cases=[
  ['D',62,[0,4,8],'D–F♯–A♯'],   // D augmented, never B♭
  ['E',64,[0,4,8],'E–G♯–B♯'],   // E augmented, never C
  ['F',65,[0,3,6],'F–A♭–C♭'],   // F diminished, never B
  ['C',60,[0,3,6],'C–E♭–G♭'],   // C diminished, never F♯
  ['G',67,[0,3,6],'G–B♭–D♭'],   // G diminished, never C♯
  ['A',69,[0,4,8],'A–C♯–E♯'],   // A augmented, never F
  ['C',60,[0,3,6,10],'C–E♭–G♭–B♭']]; // C half-diminished seventh
 for(const [root,midi,steps,want] of cases)
  assert.equal(spellChordNotes(root,midi,steps).map(t=>t.name).join('–'),want);
});

test('levels 1-4: spelled tones, bass, context and feedback agree',()=>{
 for(let lv=1;lv<=4;lv++)for(let s=0;s<120;s++){
  const q=makeChordQuestion(lv,rngOf(s*13+lv));
  assert.equal(q.choices.length,4);
  assert.equal(new Set(q.choices.map(c=>c.id)).size,4);
  assert.ok(q.choices.some(c=>c.id===q.answerId));
  assert.deepEqual(q.notes,q.spelledNotes.map(t=>t.midi));
  for(const t of q.spelledNotes)assert.equal(pitchOf(t),t.midi,t.name+t.octave);
  // Upper tones stack in thirds; the bass doubles the lowest upper tone.
  const upper=q.spelledNotes.slice(1);
  const rootIdx='CDEFGAB'.indexOf(q.root);
  const stack=new Set([0,2,4,6].map(i=>(rootIdx+i)%7));
  for(const t of upper)
   assert.ok(stack.has('CDEFGAB'.indexOf(t.letter)),'letter in thirds stack');
  assert.equal(q.bass,upper[0].name);
  assert.equal(q.spelledNotes[0].midi,upper[0].midi-12);
  assert.ok(upper[upper.length-1].midi<=79,'notation stays near the staff');
  for(const lang of ['ar','en','he']){
   assert.ok(q.context[lang].length>20,lang+' context');
   assert.ok(q.why[lang].includes('Spelling')||q.why[lang].includes('الكتابة')||q.why[lang].includes('הכתיבה'),lang+' spelling why');
   assert.ok(q.answer[lang].length>2,lang+' answer');}
  assert.equal(q.resolution,null);
 }
});

test('level 5: Neapolitan/augmented-sixth in a stated key, with resolution',()=>{
 const seen=new Set();
 for(let s=0;s<600;s++){
  const q=makeChordQuestion(5,rngOf(s*7+3));
  seen.add(q.root+q.quality);
  assert.equal(q.level,5);
  assert.ok(q.resolution&&q.resolution.spelledNotes.length>=3);
  assert.deepEqual(q.notes,q.spelledNotes.map(t=>t.midi));
  for(const t of [...q.spelledNotes,...q.resolution.spelledNotes])
   assert.equal(pitchOf(t),t.midi,t.name+t.octave);
  assert.equal(q.keyFlats,{C:3,D:1,G:2,A:0}[q.root],'key signature flats');
  assert.ok(q.context.en.includes(q.root+' minor'),'key stated');
  assert.ok(q.context.ar.includes('Key Signature')&&q.context.he.includes('Key Signature'));
  assert.equal(q.choices.length,4);
  for(const c of q.choices){
   assert.match(c.ar,/\([A-Za-z]/,'English beside Arabic term');
   assert.match(c.he,/\([A-Za-z]/,'English beside Hebrew term');}
  const bass=q.spelledNotes[0],top=q.spelledNotes[q.spelledNotes.length-1];
  if(q.quality.endsWith('6')&&q.quality!=='neapolitan'&&q.quality!=='supertonic'){
   // A real augmented sixth: 10 semitones, six letter names, ♭6 to #4.
   assert.equal(top.midi-bass.midi,10,q.quality+' augmented sixth semitones');
   assert.equal(top.diatonic-bass.diatonic,5,q.quality+' augmented sixth letters');
   assert.equal(q.resolution.roman,'V');}
  if(q.quality==='neapolitan'){
   assert.equal(top.accidental,-1,'♭2 on top');
   assert.equal(q.resolution.roman,'V');
   assert.match(q.why.en,/first inversion/);
   assert.match(q.why.en,/predominant/i);}
  if(q.quality==='dom7'){
   assert.equal(q.resolution.roman,'i');
   assert.match(q.why.en,/leading tone/i);}
  if(q.quality==='supertonic')assert.equal(top.accidental,0,'natural 2, not ♭2');
 }
 assert.equal(seen.size,24,'4 keys x 6 functions all reachable');
});

test('grand-staff renderer, context line and phone layout are wired',()=>{
 const js=read('js/games.js'),html=read('games.html'),css=read('css/games.css');
 assert.ok(js.includes('function chordStaffSVG'));
 assert.ok(js.includes('𝄢'),'bass clef drawn');
 assert.ok(js.includes('notation-brace'),'grand-staff brace');
 assert.ok(js.includes('keyAlt'),'key-signature accidental suppression');
 assert.ok(js.includes('Seconds (e.g. C–D'),'second displacement');
 assert.ok(js.includes('chord.q.resolution.notes.forEach'),'resolution is played');
 assert.ok(js.includes('renderChordFeedback'),'feedback re-renders per language');
 assert.ok(html.includes('id="chordContext"'));
 assert.match(css,/#chordChoices\{grid-template-columns:1fr 1fr/);
 assert.match(css,/#chordStaff svg\{width:100%;max-width:430px/);
 // No screen-reader leak before answering.
 assert.ok(js.includes('listen and guess'));
});
