import test from "node:test";
import assert from "node:assert/strict";
import {CLEFS,LEVELS,PITCHES,BASS_PITCHES,levelsFor,CHEST_REWARD,chestCount,newAdventure,tileAt,questionFor,move,answer,continueAdventure,staffPosition,pitchFrequency} from "../js/treasure-logic.mjs";
const rng=()=>.42;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const coords=(stage,symbol,clef="treble")=>levelsFor(clef)[stage].grid.flatMap((row,y)=>[...row].flatMap((tile,x)=>tile===symbol?[[x,y]]:[]));
function route(state,to){
 const queue=[[state.x,state.y,[]]],seen=new Set([state.x+","+state.y]);const {stage,clef}=state;
 for(let i=0;i<queue.length;i++){const [x,y,path]=queue[i];if(x===to[0]&&y===to[1])return path;
  for(const [dx,dy] of dirs){const nx=x+dx,ny=y+dy,k=nx+","+ny,tile=tileAt(stage,nx,ny,clef);
   if(seen.has(k)||tile==="#"||(tile==="E"&&state.solved.length<chestCount(stage,clef)))continue;
   if(tile==="T"&&!state.solved.includes(k)&&!(nx===to[0]&&ny===to[1]))continue;
   seen.add(k);queue.push([nx,ny,[...path,[dx,dy]]]);}}
 throw new Error("unreachable "+to+" in "+stage);
}
function go(s,to){for(const [dx,dy] of route(s,to))s=move(s,dx,dy,rng);return s;}
const expected={
 treble:[["C4","D4","E4","F4","G4"],["G4","A4","B4","C5"],["D5","E5","F5","G5","C4","B3","A3","A5","B5","C6"]],
 bass:[["C4","B3","A3","G3"],["G3","F3","E3","D3","C3"],["C3","B2","A2","G2","C4","D4","E4","F2","E2","D2","C2"]]
};
test("both clefs have three seven-column maps, every target chest exactly once and four in-range unique answers",()=>{
 assert.equal(LEVELS,levelsFor("treble"));
 for(const clef of ["treble","bass"]){
  for(const [i,l] of levelsFor(clef).entries()){
   assert.equal(l.grid.length,i===2?7:5);assert(l.grid.every(r=>r.length===7));
   assert.equal(coords(i,"S",clef).length,1);assert.equal(coords(i,"E",clef).length,1);assert.equal(chestCount(i,clef),expected[clef][i].length);
   assert.deepEqual(l.targets,expected[clef][i]);const encountered=[];
   for(const [x,y] of coords(i,"T",clef)){
    const q=questionFor(i,x,y,rng,clef);assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
    assert(q.choices.includes(q.pitch.letter));assert(q.choices.every(c=>l.pool.includes(c)));encountered.push(q.pitch.id);
   }
   assert.deepEqual(encountered.sort(),[...expected[clef][i]].sort());
  }
 }
});
for(const clef of ["treble","bass"])for(const character of ["girl","boy"])test(character+" can complete "+clef+" all three levels with forced target ordering",()=>{
 let state=newAdventure(character,0,0,clef);
 for(let stage=0;stage<levelsFor(clef).length;stage++){
  assert.equal(state.character,character);assert.equal(state.clef,clef);assert.equal(state.stage,stage);
  const sequence=[];
  while(state.solved.length<chestCount(stage,clef)){
   const pending=coords(stage,"T",clef).filter(([x,y])=>!state.solved.includes(x+","+y));
   const available=pending.filter(to=>{try{route(state,to);return true;}catch{return false;}});
   assert.equal(available.length,1,"exactly next target is reachable until answered");
   state=go(state,available[0]);assert.equal(state.phase,"question");
   const q=state.question,before=state.coins,wrong=q.choices.filter(x=>x!==q.pitch.letter);
   sequence.push(q.pitch.id);assert.equal(move(state,1,0),state);
   state=answer(state,wrong[0]);assert.equal(state.coins,before);assert.equal(state.question.attempts,1);
   assert.equal(answer(state,wrong[0]),state);
   state=answer(state,wrong[1]);assert.equal(state.question.attempts,2);assert.equal(state.phase,"question");
   state=answer(state,q.pitch.letter);assert.equal(state.phase,"solved");assert.equal(state.coins,before+CHEST_REWARD);
   assert.equal(answer(state,q.pitch.letter),state);state=continueAdventure(state);assert.equal(state.phase,"walk");
  }
  assert.deepEqual(sequence,expected[clef][stage]);
  state=go(state,coords(stage,"E",clef)[0]);assert.equal(state.phase,stage===2?"finished":"stageWon");
  if(stage<2){const coins=state.coins;state=continueAdventure(state);assert.equal(state.coins,coins);}
 }
 assert(state.coins>=expected[clef].flat().length*CHEST_REWARD);
});
test("coins cannot be collected twice; wall, gate and incorrect movement are guarded",()=>{
 let s=newAdventure("girl");s=move(s,1,0,rng);assert.equal(s.coins,1);s=move(s,-1,0,rng);s=move(s,1,0,rng);assert.equal(s.coins,1);
 assert.equal(move(s,1,1),s);assert.equal(move(s,0,1).event,"wall");
 const [ex,ey]=coords(0,"E")[0];s={...s,x:ex-1,y:ey};assert.equal(move(s,1,0).event,"locked");
});
const pitch=(mode,id)=>(mode==="bass"?BASS_PITCHES:PITCHES).find(p=>p.id===id);
test("both clefs use accurate 5-line staff geometry and every required intervening ledger",()=>{
 for(const [mode,ids] of Object.entries({treble:["A3","B3","C4","D4","E4","G4","B4","D5","F5","G5","A5","B5","C6"],bass:["C2","D2","E2","F2","G2","B2","D3","F3","A3","B3","C4","D4","E4"]})){
  const ys=[186,176,166,156,146,126,106,86,66,56,46,36,26];
  const ledgers=[[166,186],[166],[166],[],[],[],[],[],[],[],[46],[46],[46,26]];
  ids.forEach((id,i)=>{const pos=staffPosition(pitch(mode,id));assert.equal(pos.y,ys[i],id);assert.deepEqual(pos.ledgerLines,ledgers[i],id);assert.equal(pos.ledger,ledgers[i].length>0);assert.equal(pos.stemUp,i<6,id);});
 }
});
test("both clefs cover all diatonic notes in and around the staff, and all MIDI frequencies are correct",()=>{
 const natural={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 for(const [mode,notes] of Object.entries({treble:PITCHES,bass:BASS_PITCHES})){
  const targets=new Set(expected[mode].flat());
  assert.equal(targets.size,notes.length);assert(notes.every(p=>targets.has(p.id)));
  for(const p of notes){assert.equal(p.midi,(Number(p.id.slice(1))+1)*12+natural[p.letter]);assert(pitchFrequency(p)>0);}
 }
 assert.equal(pitchFrequency(pitch("treble","A4")),440);assert(Math.abs(pitchFrequency(pitch("treble","C4"))-261.625565)<.001);
 assert(Math.abs(pitchFrequency(pitch("bass","G2"))-97.998859)<.001);
 assert(Math.abs(pitchFrequency(pitch("bass","C2"))-65.406391)<.001);
});
test("invalid character/clef rejected and treble is backward-compatible default",()=>{
 assert.throws(()=>newAdventure("other"));assert.throws(()=>newAdventure("girl",0,0,"other"));
 assert.equal(newAdventure("girl").clef,"treble");assert.equal(questionFor(0,3,0,rng).pitch.id,"C4");
});

test("mixed mode independently alternates clefs and covers both full curricula at each level",()=>{
 assert(CLEFS.includes("mixed"));
 for(const character of ["girl","boy"]){
  let state=newAdventure(character,0,0,"mixed");
  for(const [stage,level] of levelsFor("mixed").entries()){
   assert.equal(state.clef,"mixed");assert.equal(state.stage,stage);assert.equal(level.grid.length,stage===2?7:5);
   assert(level.grid.every(r=>r.length===7));
   assert.equal(chestCount(stage,"mixed"),Math.max(expected.treble[stage].length,expected.bass[stage].length));
   const sequence=[],actual={treble:[],bass:[]};
   while(state.solved.length<chestCount(stage,"mixed")){
    const pending=coords(stage,"T","mixed").filter(([x,y])=>!state.solved.includes(x+","+y));
    const available=pending.filter(to=>{try{route(state,to);return true;}catch{return false;}});
    assert.equal(available.length,1);
    state=go(state,available[0]);assert.equal(state.phase,"question");
    const solvedBefore=state.solved.length,coinBefore=state.coins;
    let parts=0,total=state.question.total;
    while(state.phase==="question"){
     const q=state.question;assert.equal(q.part,parts);assert.equal(q.total,total);
     assert(["treble","bass"].includes(q.clef));assert.equal(q.pitch.id,pitch(q.clef,q.pitch.id).id);
     assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
     assert(q.choices.every(c=>levelsFor(q.clef)[stage].pool.includes(c)));
     sequence.push(q.clef);actual[q.clef].push(q.pitch.id);parts++;
     const wrong=q.choices.find(c=>c!==q.pitch.letter),before=state.coins;
     state=answer(state,wrong);assert.equal(state.coins,before);assert.equal(state.question.attempts,1);
     assert.equal(move(state,1,0),state);
     state=answer(state,q.pitch.letter);assert.equal(state.phase,"solved");
     assert.equal(state.coins,before+CHEST_REWARD);
     assert.equal(state.solved.length,solvedBefore+(parts===total?1:0));
     assert.equal(answer(state,q.pitch.letter),state);
     state=continueAdventure(state,rng);
     if(parts<total){assert.equal(state.phase,"question");assert.equal(state.question.attempts,0);}
    }
    assert.equal(state.phase,"walk");assert.equal(parts,total);assert.equal(state.coins,coinBefore+total*CHEST_REWARD);
    assert.equal(state.solved.length,solvedBefore+1);
   }
   assert.deepEqual(actual.treble,expected.treble[stage]);
   assert.deepEqual(actual.bass,expected.bass[stage]);
   assert.equal(sequence.length,expected.treble[stage].length+expected.bass[stage].length);
   for(let i=1;i<sequence.length;i++)assert.notEqual(sequence[i],sequence[i-1]);
   state=go(state,coords(stage,"E","mixed")[0]);assert.equal(state.phase,stage===2?"finished":"stageWon");
   if(stage<2)state=continueAdventure(state);
  }
 }
});
