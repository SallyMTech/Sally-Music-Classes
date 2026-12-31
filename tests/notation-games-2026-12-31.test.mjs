import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { makeChordQuestion, makeNoteQuestion, ISLANDS } from '../js/games-logic.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const rng=s=>()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};
test('notation engraving: Gould fixes present',()=>{
 const js=read('js/harmony.js'),css=read('css/styles.css'),html=read('harmony.html');
 assert.match(js,/FLAT_SPELL/); // flat keys spell B♭/E♭
 assert.match(js,/durQuarters = durBeats \* 4 \/ \(cd\.den/); // denominator-aware values
 assert.match(js,/notation-flag/); // eighth columns flagged
 assert.match(js,/Ties sit opposite the stem/);
 assert.match(js,/enharmonic respelling is not a tie/);
 assert.match(js,/Gould accidental order/);
 assert.match(js,/notation-brace/);
 assert.match(js,/notation-final-bar/);
 assert.match(css,/\.classical-example\{position:relative;border:3px double/); // museum frame
 assert.equal((html.match(/classical-example/g)||[]).length>=39,true);
});
test('guess the chord: easy to hard, choices valid',()=>{
 assert.equal(ISLANDS.at(-1).id,'guess_chord');
 for(let lv=1;lv<=5;lv++){const q=makeChordQuestion(lv,rng(40+lv));
  assert.equal(q.level,lv);assert.equal(q.choices.length,4);
  assert.ok(q.choices.some(c=>c.id===q.answerId));
  assert.ok(q.notes.length>=3);assert.ok(q.why.en.length>10);}
 const easy=makeChordQuestion(1,rng(7));
 assert.ok(['major','minor'].includes(easy.quality));assert.equal(easy.inversion,0);
 const html=read('games.html'),js=read('js/games.js');
 assert.ok(html.includes('id="chordCard"'));assert.match(js,/Two players together|لاعبان معًا/);
 assert.match(js,/listen gate|listened/);
});
test('note detective: beginner pool, no reference target, anti-repeat',()=>{
 for(let i=0;i<40;i++){const q=makeNoteQuestion('beginner',rng(i+3),'E');
  assert.notEqual(q.target,'C');assert.notEqual(q.target,'E');
  assert.ok(['D','E','G'].includes(q.target));}
});
