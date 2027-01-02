import test from "node:test";
import assert from "node:assert/strict";
import {CLEFS,LEVELS,PITCHES,BASS_PITCHES,QUESTIONS_PER_LEVEL,GAME_COUNT,STAGES_PER_GAME,TOTAL_STAGES,gameOfStage,firstStageOfGame,lastStageOfGame,levelsFor,CHEST_REWARD,chestCount,newAdventure,tileAt,questionFor,shuffledQuestionOrder,move,answer,continueAdventure,staffPosition,pitchFrequency} from "../js/treasure-logic.mjs";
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
// Sally's correction: five separate games, each with its own stages:
// Do-Sol, Do-La bridge, Sol-Fa, ledger introduction, hard ledger lines.
const candidates={
 treble:[["C4","D4","E4","F4","G4"],["C4","D4","E4","F4","G4","A4"],["G4","A4","B4","C5","D5","E5","F5"],["A3","B3","C4","G5","A5"],["F3","G3","A3","B3","C4","G5","A5","B5","C6","D6","E6"]],
 bass:[["F3","G3","A3","B3","C4"],["D3","E3","F3","G3","A3","B3","C4"],["G3","F3","E3","D3","C3","B2","A2","G2","F2"],["C2","D2","E2","C4","E4"],["A1","B1","C2","D2","E2","F2","C4","D4","E4","F4","G4"]]
};
const LETTERS="CDEFGAB";
const pitchStep=id=>Number(id.slice(1))*7+LETTERS.indexOf(id[0]);
const isStep=(a,b)=>Math.abs(pitchStep(a)-pitchStep(b))===1;
function assertShuffledFive(order,clef,stage){
 const expected=clef==="mixed"?candidates.treble[gameOfStage(stage)].length+candidates.bass[gameOfStage(stage)].length:candidates[clef][gameOfStage(stage)].length;
 assert.equal(order.length,expected,"full note set of the range");
 assert.equal(new Set(order.map(q=>q.clef+":"+q.id)).size,expected,"no repeated note");
 if(clef==="mixed"){for(const c of ["treble","bass"])assert.deepEqual(order.filter(q=>q.clef===c).map(q=>q.id).sort(),[...candidates[c][gameOfStage(stage)]].sort(),"full mixed range for "+c);}
 if(clef!=="mixed")assert.deepEqual([...order.map(q=>q.id)].sort(),[...candidates[clef][gameOfStage(stage)]].sort(),"every note of the range appears");
 for(let i=1;i<order.length;i++)assert(!isStep(order[i-1].id,order[i].id),"no scale-step neighbours: "+order.map(q=>q.id));
 for(const q of order){
  const source=clef==="mixed"?q.clef:clef;
  assert(candidates[source][gameOfStage(stage)].includes(q.id),q.id+" in range of stage "+(stage+1));
 }
}
test("five separate games, each with three stages and the full shuffled note set, never sequential",()=>{
 assert.equal(LEVELS,levelsFor("treble"));assert.equal(QUESTIONS_PER_LEVEL,5);
 assert.equal(GAME_COUNT,5);assert.equal(STAGES_PER_GAME,3);assert.equal(TOTAL_STAGES,15);
 assert.equal(new Set(levelsFor("treble").map(l=>l.id)).size,5,"five distinct games");
 for(const clef of CLEFS){assert.equal(levelsFor(clef).length,15);
  for(let stage=0;stage<15;stage++){assert.equal(levelsFor(clef)[stage].game,Math.floor(stage/3));assert.equal(levelsFor(clef)[stage].stageInGame,stage%3);}} 
 for(const clef of CLEFS)for(let stage=0;stage<15;stage++){
  assert.equal(chestCount(stage,clef),clef==="mixed"?candidates.treble[gameOfStage(stage)].length+candidates.bass[gameOfStage(stage)].length:candidates[clef][gameOfStage(stage)].length);
  const level=levelsFor(clef)[stage];
  assert([5,7].includes(level.grid.length));assert(level.grid.every(r=>r.length===7));
  assert(coords(stage,"o",clef).length>=1,"every stage has collectible path coins");assert.equal(coords(stage,"S",clef).length,1);assert.equal(coords(stage,"E",clef).length,1);
  if(clef!=="mixed")assert.deepEqual(level.targets,candidates[clef][gameOfStage(stage)]);
  const orders=new Set();
  for(let seed=1;seed<=60;seed++){
   const order=shuffledQuestionOrder(stage,clef,seeded(seed*97+stage));
   assertShuffledFive(order,clef,stage);
   orders.add(order.map(q=>q.clef+q.id).join(","));
   if(clef==="mixed"){const same=order.slice(1).filter((q,i)=>q.clef===order[i].clef).length;assert(same<=Math.max(0,Math.abs(candidates.treble[gameOfStage(stage)].length-candidates.bass[gameOfStage(stage)].length)-1),"alternate whenever possible");assert(order.slice(1).every((q,i)=>q.id!==order[i].id),"no adjacent identical pitch");}
  }
  assert(orders.size>10,"order really varies between games");
 }
});
for(const clef of CLEFS)for(const character of ["girl","boy"])for(let game=0;game<GAME_COUNT;game++)test(character+" completes "+clef+" game "+(game+1)+" separately: its three stages, full shuffled set each",()=>{
 let state=newAdventure(character,firstStageOfGame(game),0,clef,seeded(7+game));
 assert.equal(state.game,game);
 for(let stage=firstStageOfGame(game);stage<=lastStageOfGame(game);stage++){
  assert.equal(state.stage,stage);assertShuffledFive(state.questionOrder,clef,stage);
  const sequence=[],startCoins=state.coins;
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
  state=go(state,coords(stage,"E",clef)[0]);assert.equal(state.coins,startCoins+state.collected.length+chestCount(stage,clef)*CHEST_REWARD,"coins awarded exactly once");assert.equal(state.collected.length,coords(stage,"o",clef).length,"all path coins collected");assert.equal(state.phase,stage===lastStageOfGame(game)?"finished":"stageWon");
  if(stage<lastStageOfGame(game)){const coins=state.coins;state=continueAdventure(state,seeded(11+stage));assert.equal(state.coins,coins);assert.equal(state.stage,stage+1);assert.equal(state.game,game);assert.notEqual(sequence.at(-1),state.questionOrder[0].id);assert(!isStep(sequence.at(-1),state.questionOrder[0].id));}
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
  const ys=[206,196,186,176,166,146,126,106,86,76,66,56,46];
  const ledgers=[[186,206],[186],[186],[],[],[],[],[],[],[],[66],[66],[66,46]];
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

test("all natural notes from the third ledger line below to the third ledger line above are covered in the five games",()=>{
 for(const clef of ["treble","bass"]){
  const bank=clef==="treble"?PITCHES:BASS_PITCHES;
  const all=new Set(candidates[clef].flat());assert.equal(all.size,21);assert.deepEqual([...all].sort(),bank.map(p=>p.id).sort());
  for(const p of bank){const pos=staffPosition(p);assert(pos.y>=26&&pos.y<=226);assert(pos.ledgerLines.length<=3);}
  const hard=levelsFor(clef)[lastStageOfGame(4)].targets;
  for(const p of [bank[0],bank[1],bank.at(-2),bank.at(-1)])assert(hard.includes(p.id));
  assert.deepEqual(staffPosition(bank[0]).ledgerLines,[186,206,226]);assert.deepEqual(staffPosition(bank.at(-1)).ledgerLines,[66,46,26]);
 }
});
