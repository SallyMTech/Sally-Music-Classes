import test from "node:test";
import assert from "node:assert/strict";
import {LEVELS,PITCHES,CHEST_REWARD,chestCount,newAdventure,tileAt,questionFor,move,answer,continueAdventure,staffPosition,pitchFrequency} from "../js/treasure-logic.mjs";
const rng=()=>.42;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const coords=(stage,symbol)=>LEVELS[stage].grid.flatMap((row,y)=>[...row].flatMap((tile,x)=>tile===symbol?[[x,y]]:[]));
function route(state,to){
 const queue=[[state.x,state.y,[]]],seen=new Set([state.x+","+state.y]);
 for(let i=0;i<queue.length;i++){const [x,y,path]=queue[i];if(x===to[0]&&y===to[1])return path;
  for(const [dx,dy] of dirs){const nx=x+dx,ny=y+dy,k=nx+","+ny,tile=tileAt(state.stage,nx,ny);
   if(seen.has(k)||tile==="#"||(tile==="E"&&state.solved.length<chestCount(state.stage)))continue;
   // Don't accidentally open another chest on the way. Its own test will open it deliberately.
   if(tile==="T"&&!state.solved.includes(k)&&!(nx===to[0]&&ny===to[1]))continue;
   seen.add(k);queue.push([nx,ny,[...path,[dx,dy]]]);}}
 throw new Error("unreachable "+to+" in "+state.stage);
}
function go(s,to){for(const [dx,dy] of route(s,to))s=move(s,dx,dy,rng);return s;}
test("every stage has a consistent map and exactly four unique answers per chest",()=>{
 for(const [i,l] of LEVELS.entries()){
  assert.equal(l.grid.length,5);assert(l.grid.every(r=>r.length===7));assert.equal(coords(i,"S").length,1);assert.equal(coords(i,"E").length,1);assert.equal(chestCount(i),3);
  for(const [x,y] of coords(i,"T")){const q=questionFor(i,x,y,rng);assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert(q.choices.includes(q.pitch.letter));}
 }
});
for(const character of ["girl","boy"])test(character+" can complete all three levels with identical rules",()=>{
 let state=newAdventure(character);
 for(let stage=0;stage<LEVELS.length;stage++){
  assert.equal(state.character,character);assert.equal(state.stage,stage);
  // find any reachable unsolved chest; complete all before the gate.
  while(state.solved.length<chestCount(stage)){
   const pending=coords(stage,"T").filter(([x,y])=>!state.solved.includes(x+","+y));
   const available=pending.find(to=>{try{route(state,to);return true;}catch{return false;}});
   assert(available,"some chest is reachable");
   state=go(state,available);assert.equal(state.phase,"question");
   const q=state.question,before=state.coins,wrong=q.choices.filter(x=>x!==q.pitch.letter);
   assert.equal(move(state,1,0),state);
   state=answer(state,wrong[0]);assert.equal(state.coins,before);assert.equal(state.question.attempts,1);
   assert.equal(answer(state,wrong[0]),state);
   state=answer(state,wrong[1]);assert.equal(state.question.attempts,2);assert.equal(state.phase,"question");
   state=answer(state,q.pitch.letter);assert.equal(state.phase,"solved");assert.equal(state.coins,before+CHEST_REWARD);
   assert.equal(answer(state,q.pitch.letter),state);state=continueAdventure(state);assert.equal(state.phase,"walk");
  }
  state=go(state,coords(stage,"E")[0]);assert.equal(state.phase,stage===LEVELS.length-1?"finished":"stageWon");
  if(stage<LEVELS.length-1){const coins=state.coins;state=continueAdventure(state);assert.equal(state.coins,coins);}
 }
 assert(state.coins>=LEVELS.length*3*CHEST_REWARD);
});
test("coins cannot be collected twice; wall, gate and incorrect movement are guarded",()=>{
 let s=newAdventure("girl");s=move(s,1,0,rng);assert.equal(s.coins,1);s=move(s,-1,0,rng);s=move(s,1,0,rng);assert.equal(s.coins,1);
 assert.equal(move(s,1,1),s);assert.equal(move(s,0,1).event,"wall");
 const [ex,ey]=coords(0,"E")[0];s={...s,x:ex-1,y:ey};assert.equal(move(s,1,0).event,"locked");
});
test("notation follows true diatonic staff geometry and pitch frequencies",()=>{
 const e=PITCHES.find(p=>p.id==="E4"),c=PITCHES.find(p=>p.id==="C4"),g=PITCHES.find(p=>p.id==="G4"),a=PITCHES.find(p=>p.id==="A4"),f=PITCHES.find(p=>p.id==="F5");
 assert.deepEqual(staffPosition(c),{y:130,ledger:true,stemUp:true});assert.equal(staffPosition(e).y,110);assert.equal(staffPosition(g).y,90);
 assert.equal(staffPosition(f).y,30);assert.equal(pitchFrequency(a),440);assert(Math.abs(pitchFrequency(c)-261.625565)<.001);
 assert.equal(new Set(PITCHES.map(p=>p.id)).size,PITCHES.length);
});
test("invalid character selection rejected",()=>assert.throws(()=>newAdventure("other")));
