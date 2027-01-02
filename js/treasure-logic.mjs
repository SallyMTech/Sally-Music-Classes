// Original Melody Treasure educational game. Pure logic; no network, storage or accounts.
export const CLEFS=Object.freeze(["treble","bass","mixed"]);
const makePitches=(ids,midis)=>Object.freeze(ids.map((id,i)=>Object.freeze({id,letter:id[0],midi:midis[i],step:i-2})));
export const PITCHES=makePitches(
 ["A3","B3","C4","D4","E4","F4","G4","A4","B4","C5","D5","E5","F5","G5","A5","B5","C6"],
 [57,59,60,62,64,65,67,69,71,72,74,76,77,79,81,83,84]
);
export const BASS_PITCHES=makePitches(
 ["C2","D2","E2","F2","G2","A2","B2","C3","D3","E3","F3","G3","A3","B3","C4","D4","E4"],
 [36,38,40,41,43,45,47,48,50,52,53,55,57,59,60,62,64]
);
const MAP_FIVE=["SooT.oT","######.","ToT.oT.",".######","oo....E"];
const MAP_FOUR=["S.oT.oT","######.","oT.oT..",".######","o.....E"];
const MAP_HARD=["S.T.oTT","######.","oT.oT.T",".######","T.oT.oT","######.","E....T."];
const MAP_HARD_BASS=["S.T.oTT","######.","oT.oT.T",".######","T.oT.oT","######.","E..T.T."];
// Every stage is a snake corridor: children encounter each target in pedagogical
// order; only choice ordering is random, not the pitches covered.
const LEVELS_BY_CLEF=Object.freeze({
 treble:Object.freeze([
  {id:"garden",grid:MAP_FIVE,targets:["C4","D4","E4","F4","G4"],pool:["C","D","E","F","G"]},
  {id:"lagoon",grid:MAP_FOUR,targets:["G4","A4","B4","C5"],pool:["G","A","B","C"]},
  {id:"observatory",grid:MAP_HARD,targets:["D5","E5","F5","G5","C4","B3","A3","A5","B5","C6"],pool:["C","D","E","F","G","A","B"]}
 ]),
 bass:Object.freeze([
  {id:"garden",grid:MAP_FOUR,targets:["C4","B3","A3","G3"],pool:["C","B","A","G"]},
  {id:"lagoon",grid:MAP_FIVE,targets:["G3","F3","E3","D3","C3"],pool:["G","F","E","D","C"]},
  {id:"observatory",grid:MAP_HARD_BASS,targets:["C3","B2","A2","G2","C4","D4","E4","F2","E2","D2","C2"],pool:["C","D","E","F","G","A","B"]}
 ])
});
// Mixed mode alternates actual clefs, starting with whichever stage has one
// extra target. Two notes per chest keeps the mobile grid the same size.
const MIXED_LEVELS=Object.freeze(LEVELS_BY_CLEF.treble.map((treble,stage)=>{
 const bass=LEVELS_BY_CLEF.bass[stage],first=treble.targets.length>=bass.targets.length?"treble":"bass",second=first==="treble"?"bass":"treble";
 const source={treble,bass},targets=[];
 for(let i=0;i<Math.max(treble.targets.length,bass.targets.length);i++){
  targets.push([first,second].filter(clef=>source[clef].targets[i]).map(clef=>({clef,id:source[clef].targets[i]})));
 }
 return {id:treble.id,grid:source[first].grid,targets,pool:[]};
}));
export const LEVELS=LEVELS_BY_CLEF.treble;
export const levelsFor=(clef="treble")=>clef==="mixed"?MIXED_LEVELS:LEVELS_BY_CLEF[clef];
const key=(x,y)=>x+","+y;
const cells=(stage,ch,clef="treble")=>levelsFor(clef)[stage].grid.flatMap((row,y)=>[...row].map((c,x)=>({c,x,y})).filter(t=>t.c===ch));
// The corridor winds right on rows 0,4 and left on rows 2,6.
const orderedChests=(stage,clef)=>cells(stage,"T",clef)
 .sort((a,b)=>a.y-b.y||(a.y%4===2?b.x-a.x:a.x-b.x));
export const chestCount=(stage,clef="treble")=>cells(stage,"T",clef).length;
export const tileAt=(stage,x,y,clef="treble")=>levelsFor(clef)?.[stage]?.grid[y]?.[x]??"#";
export function newAdventure(character,stage=0,coins=0,clef="treble"){
 if(!["girl","boy"].includes(character)||!levelsFor(clef)?.[stage])throw Error("invalid adventure");
 const [start]=cells(stage,"S",clef);
 return {character,clef,stage,x:start.x,y:start.y,coins,collected:[],solved:[],question:null,phase:"walk",event:"start"};
}
function shuffle(list,rng){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function questionFor(stage,x,y,rng=Math.random,clef="treble",part=0){
 const level=levelsFor(clef)[stage],index=orderedChests(stage,clef).findIndex(c=>c.x===x&&c.y===y);
 if(index<0)throw Error("not a chest");
 const group=clef==="mixed"?level.targets[index]:[{clef,id:level.targets[index]}];
 const target=group[part];if(!target)throw Error("unknown question part");
 const pitch=(target.clef==="bass"?BASS_PITCHES:PITCHES).find(p=>p.id===target.id);
 if(!pitch)throw Error("unknown pitch");
 const pool=levelsFor(target.clef)[stage].pool,wrong=shuffle(pool.filter(n=>n!==pitch.letter),rng).slice(0,3);
 return {id:key(x,y),clef:target.clef,part,total:group.length,pitch,choices:shuffle([pitch.letter,...wrong],rng),wrong:[],attempts:0,lastWrong:null};
}
export function move(state,dx,dy,rng=Math.random){
 if(state.phase!=="walk"||![[1,0],[-1,0],[0,1],[0,-1]].some(a=>a[0]===dx&&a[1]===dy))return state;
 const x=state.x+dx,y=state.y+dy,tile=tileAt(state.stage,x,y,state.clef),id=key(x,y);
 if(tile==="#")return {...state,event:"wall"};
 if(tile==="E"&&state.solved.length<chestCount(state.stage,state.clef))return {...state,event:"locked"};
 let next={...state,x,y,event:"move"};
 if(tile==="o"&&!state.collected.includes(id))next={...next,collected:[...state.collected,id],coins:state.coins+1,event:"coin"};
 if(tile==="T"&&!state.solved.includes(id))next={...next,question:questionFor(state.stage,x,y,rng,state.clef),phase:"question",event:"chest"};
 if(tile==="E")next={...next,phase:state.stage===levelsFor(state.clef).length-1?"finished":"stageWon",event:"exit"};
 return next;
}
export const CHEST_REWARD=5; // fixed reward for learning; never monetary or random
export function answer(state,letter){
 if(state.phase!=="question"||!state.question||!state.question.choices.includes(letter)||state.question.wrong.includes(letter))return state;
 const q=state.question;
 if(letter===q.pitch.letter){
  const complete=q.part+1===q.total;
  return {...state,phase:"solved",solved:complete?[...state.solved,q.id]:state.solved,coins:state.coins+CHEST_REWARD,event:complete?"correct":"correctPart"};
 }
 return {...state,question:{...q,wrong:[...q.wrong,letter],attempts:q.attempts+1,lastWrong:letter},event:"wrong"};
}
export function continueAdventure(state,rng=Math.random){
 if(state.phase==="solved"){
  const q=state.question;
  if(q.part+1<q.total)return {...state,question:questionFor(state.stage,state.x,state.y,rng,state.clef,q.part+1),phase:"question",event:"chestPart"};
  return {...state,question:null,phase:"walk",event:"continue"};
 }
 if(state.phase==="stageWon")return newAdventure(state.character,state.stage+1,state.coins,state.clef);
 return state;
}
// Bottom line (treble E4 / bass G2) is y=146; note steps are half the
// 20px line spacing. Include each intervening ledger line, even for spaces.
export function staffPosition(pitch){
 const yAt=step=>166-step*10,ledgerLines=[];
 if(pitch.step<=0)for(let step=0;step>=pitch.step;step-=2)ledgerLines.push(yAt(step));
 if(pitch.step>=12)for(let step=12;step<=pitch.step;step+=2)ledgerLines.push(yAt(step));
 return {y:yAt(pitch.step),ledger:ledgerLines.length>0,ledgerLines,stemUp:pitch.step<6};
}
export function pitchFrequency(pitch){return 440*2**((pitch.midi-69)/12);}

