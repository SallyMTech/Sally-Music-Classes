import test from "node:test";
import assert from "node:assert/strict";
import {CLEFS,LEVELS,PITCHES,BASS_PITCHES,QUESTIONS_PER_LEVEL,STAGES_PER_RANGE,TOTAL_STAGES,rangeOfStage,levelsFor,CHEST_REWARD,chestCount,newAdventure,tileAt,questionFor,shuffledQuestionOrder,move,answer,continueAdventure,staffPosition,pitchFrequency} from "../js/treasure-logic.mjs";
// deterministic rng so shuffled orders are reproducible in tests
const seeded=seed=>()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const rng=seeded(42);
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
// Sally's progression: five stages per range, fifteen stages in all:
// stages 1-5 Do-Sol, 6-10 Sol-Fa, 11-15 ledger lines.
const candidates={
 treble:[["C4","D4","E4","F4","G4"],["G4","A4","B4","C5","D5","E5","F5"],["A3","B3","C4","G5","A5","B5","C6"]],
 bass:[["F3","G3","A3","B3","C4"],["G3","F3","E3","D3","C3","B2","A2","G2","F2"],["C2","D2","E2","F2","C4","D4","E4"]]
};
const LETTERS="CDEFGAB";
const isStep=(a,b)=>{const d=Math.abs(LETTERS.indexOf(a[0])-LETTERS.indexOf(b[0]));return d===1||d===6;};
function assertShuffledFive(order,clef,stage){
 const expected=clef==="mixed"?candidates.treble[rangeOfStage(stage)].length:candidates[clef][rangeOfStage(stage)].length;
 assert.equal(order.length,expected,"full note set of the range");
 assert.equal(new Set(order.map(q=>q.id)).size,expected,"no repeated note");
 if(clef!=="mixed")assert.deepEqual([...order.map(q=>q.id)].sort(),[...candidates[clef][rangeOfStage(stage)]].sort(),"every note of the range appears");
 for(let i=1;i<order.length;i++)assert(!isStep(order[i-1].id,order[i].id),"no scale-step neighbours: "+order.map(q=>q.id));
 for(const q of order){
  const source=clef==="mixed"?q.clef:clef;
  assert(candidates[source][rangeOfStage(stage)].includes(q.id),q.id+" in range of stage "+(stage+1));
 }
}
test("fifteen stages: five per section, each the full shuffled note set, never sequential",()=>{
 assert.equal(LEVELS,levelsFor("treble"));assert.equal(QUESTIONS_PER_LEVEL,5);
 assert.equal(STAGES_PER_RANGE,5);assert.equal(TOTAL_STAGES,15);
 for(const clef of CLEFS){assert.equal(levelsFor(clef).length,15);
  for(let stage=0;stage<15;stage++){assert.equal(levelsFor(clef)[stage].range,Math.floor(stage/5));assert.equal(levelsFor(clef)[stage].stageInRange,stage%5);}} 
 for(const clef of CLEFS)for(let stage=0;stage<15;stage++){
  assert.equal(chestCount(stage,clef),clef==="mixed"?candidates.treble[rangeOfStage(stage)].length:candidates[clef][rangeOfStage(stage)].length);
  const level=levelsFor(clef)[stage];
  assert.equal(level.grid.length,5);assert(level.grid.every(r=>r.length===7));
  assert.equal(coords(stage,"S",clef).length,1);assert.equal(coords(stage,"E",clef).length,1);
  if(clef!=="mixed")assert.deepEqual(level.targets,candidates[clef][rangeOfStage(stage)]);
  const orders=new Set();
  for(let seed=1;seed<=60;seed++){
   const order=shuffledQuestionOrder(stage,clef,seeded(seed*97+stage));
   assertShuffledFive(order,clef,stage);
   orders.add(order.map(q=>q.clef+q.id).join(","));
   if(clef==="mixed")for(let i=1;i<order.length;i++)assert.notEqual(order[i].clef,order[i-1].clef,"clefs alternate");
  }
  assert(orders.size>10,"order really varies between games");
 }
});
for(const clef of CLEFS)for(const character of ["girl","boy"])test(character+" completes "+clef+": all fifteen stages, full shuffled set each",()=>{
 let state=newAdventure(character,0,0,clef,seeded(7));
 for(let stage=0;stage<15;stage++){
  assert.equal(state.stage,stage);assertShuffledFive(state.questionOrder,clef,stage);
  const sequence=[];
  while(state.solved.length<chestCount(stage,clef)){
   const pending=coords(stage,"T",clef).filter(([x,y])=>!state.solved.includes(x+","+y));
   const available=pending.filter(to=>{try{route(state,to);return true;}catch{return false;}});
   assert.equal(available.length,1,"exactly next chest is reachable until answered");
   state=go(state,available[0]);assert.equal(state.phase,"question");
   const q=state.question,before=state.coins,wrong=q.choices.filter(x=>x!==q.pitch.letter);
   assert.equal(q.number,sequence.length+1);assert.equal(q.totalQuestions,state.questionOrder.length);
   assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
   assert(q.choices.every(c=>levelsFor(q.clef)[stage].pool.includes(c)));
   sequence.push(q.pitch.id);assert.equal(move(state,1,0),state);
   state=answer(state,wrong[0]);assert.equal(state.coins,before);assert.equal(state.question.attempts,1);
   state=answer(state,q.pitch.letter);assert.equal(state.phase,"solved");assert.equal(state.coins,before+CHEST_REWARD);
   state=continueAdventure(state,rng);assert.equal(state.phase,"walk");
  }
  assert.equal(sequence.length,state.questionOrder.length);
  assert.deepEqual(sequence,state.questionOrder.map(q=>q.id));
  state=go(state,coords(stage,"E",clef)[0]);assert.equal(state.phase,stage===14?"finished":"stageWon");
  if(stage<14){const coins=state.coins;state=continueAdventure(state,seeded(11+stage));assert.equal(state.coins,coins);assert.equal(state.stage,stage+1);}
 }
});
test("coins cannot be collected twice; wall, gate and incorrect movement are guarded",()=>{
 let s=newAdventure("girl",0,0,"treble",seeded(3));s=move(s,1,0,rng);assert.equal(s.coins,1);s=move(s,-1,0,rng);s=move(s,1,0,rng);assert.equal(s.coins,1);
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
test("all MIDI frequencies are correct",()=>{
 const natural={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 for(const notes of [PITCHES,BASS_PITCHES])for(const p of notes){
  assert.equal(p.midi,(Number(p.id.slice(1))+1)*12+natural[p.letter]);assert(pitchFrequency(p)>0);
 }
 assert.equal(pitchFrequency(pitch("treble","A4")),440);
 assert(Math.abs(pitchFrequency(pitch("treble","C4"))-261.625565)<.001);
 assert(Math.abs(pitchFrequency(pitch("bass","G2"))-97.998859)<.001);
});
test("invalid character/clef rejected and treble is backward-compatible default",()=>{
 assert.throws(()=>newAdventure("other"));assert.throws(()=>newAdventure("girl",0,0,"other"));
 assert.equal(newAdventure("girl").clef,"treble");
 const q=questionFor(0,3,0,seeded(5));assert(candidates.treble[0].includes(q.pitch.id));assert.equal(q.totalQuestions,5);
});
