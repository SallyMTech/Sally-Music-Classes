import {test} from 'node:test';
import assert from 'node:assert/strict';
import {staffPitch,staffQuestion,ledgerPositions} from '../js/staff-reading.mjs';
test('all staff and ledger pitches',()=>{
 const expected={treble:'A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6',bass:'C2 D2 E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4'};
 for(const clef of Object.keys(expected))for(let p=-4;p<=12;p++){const n=staffPitch(clef,p);assert.equal(n.name+n.octave,expected[clef].split(' ')[p+4]);}
});
test('five distinct options and alternating clefs',()=>{for(let i=0;i<100;i++){const q=staffQuestion(i,2,()=>((i*37)%100)/100);assert.equal(q.clef,i%2?'bass':'treble');assert.equal(new Set(q.choices).size,5);assert.ok(q.choices.includes(q.pitch.name));}});
test('ledger positions',()=>{assert.deepEqual(ledgerPositions(-3),[-2]);assert.deepEqual(ledgerPositions(12),[10,12]);assert.deepEqual(ledgerPositions(8),[]);});
