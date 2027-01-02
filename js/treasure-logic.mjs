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
const MAP_FIVE_B=["S.T.oT.","######.","ToT.oT.",".######","oo....E"];
export const QUESTIONS_PER_LEVEL=5;
// Sally's progression, five shuffled questions in every level:
// level 1 Do-Sol, level 2 Sol-Fa, level 3 hard ledger-line notes.
// targets lists the candidate notes for the level; five are drawn without
// repetition and shuffled so no two neighbouring questions are scale steps.
const LEVELS_BY_CLEF=Object.freeze({
 treble:Object.freeze([
  {id:"garden",grid:MAP_FIVE,targets:["C4","D4","E4","F4","G4"],pool:["C","D","E","F","G"]},
  {id:"lagoon",grid:MAP_FIVE,targets:["G4","A4","B4","C5","D5","E5","F5"],pool:["G","A","B","C","D","E","F"]},
  {id:"observatory",grid:MAP_FIVE_B,targets:["A3","B3","C4","G5","A5","B5","C6"],pool:["C","D","E","F","G","A","B"]}
 ]),
 bass:Object.freeze([
  {id:"garden",grid:MAP_FIVE,targets:["F3","G3","A3","B3","C4"],pool:["F","G","A","B","C"]},
  {id:"lagoon",grid:MAP_FIVE,targets:["G3","F3","E3","D3","C3","B2","A2","G2","F2"],pool:["G","F","E","D","C","B","A"]},
  {id:"observatory",grid:MAP_FIVE_B,targets:["C2","D2","E2","F2","C4","D4","E4"],pool:["C","D","E","F","G","A","B"]}
 ])
});
// Mixed mode: five questions alternating actual clefs, drawn from the same
// level ranges in each clef.
const MIXED_LEVELS=Object.freeze(LEVELS_BY_CLEF.treble.map((treble,stage)=>(
 {id:treble.id,grid:treble.grid,targets:[],pool:[]}
)));
export const LEVELS=LEVELS_BY_CLEF.treble;
export const levelsFor=(clef="treble")=>clef==="mixed"?MIXED_LEVELS:LEVELS_BY_CLEF[clef];
const key=(x,y)=>x+","+y;
const cells=(stage,ch,clef="treble")=>levelsFor(clef)[stage].grid.flatMap((row,y)=>[...row].map((c,x)=>({c,x,y})).filter(t=>t.c===ch));
// The corridor winds right on rows 0,4 and left on rows 2,6.
const orderedChests=(stage,clef)=>cells(stage,"T",clef)
 .sort((a,b)=>a.y-b.y||(a.y%4===2?b.x-a.x:a.x-b.x));
export const chestCount=(stage,clef="treble")=>cells(stage,"T",clef).length;
export const tileAt=(stage,x,y,clef="treble")=>levelsFor(clef)?.[stage]?.grid[y]?.[x]??"#";
export function newAdventure(character,stage=0,coins=0,clef="treble",rng=Math.random){
 if(!["girl","boy"].includes(character)||!levelsFor(clef)?.[stage])throw Error("invalid adventure");
 const [start]=cells(stage,"S",clef);
 return {character,clef,stage,x:start.x,y:start.y,coins,collected:[],solved:[],question:null,phase:"walk",event:"start",questionOrder:shuffledQuestionOrder(stage,clef,rng)};
}
function shuffle(list,rng){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[a[i],a[j]]=[a[j],a[i]];}return a;
}
const LETTER_ORDER="CDEFGAB";
const isScaleStep=(a,b)=>{const d=Math.abs(LETTER_ORDER.indexOf(a[0])-LETTER_ORDER.indexOf(b[0]));return d===1||d===6;};
// Draw QUESTIONS_PER_LEVEL distinct notes, shuffled, with no scale-step
// neighbours (never Do then Re then Mi in a predictable run).
function drawShuffled(candidates,rng){
 for(let attempt=0;attempt<300;attempt++){
  const drawn=shuffle(candidates,rng).slice(0,QUESTIONS_PER_LEVEL);
  if(drawn.every((id,i)=>i===0||!isScaleStep(drawn[i-1],id)))return drawn;
 }
 const sorted=[...candidates];
 return [0,2,4,1,3].map(i=>sorted[i%sorted.length]);
}
export function shuffledQuestionOrder(stage,clef="treble",rng=Math.random){
 if(clef!=="mixed")return drawShuffled(levelsFor(clef)[stage].targets,rng).map(id=>({clef,id}));
 for(let attempt=0;attempt<300;attempt++){
  const first=rng()<.5?"treble":"bass",second=first==="treble"?"bass":"treble";
  const drawn={treble:drawShuffled(levelsFor("treble")[stage].targets,rng),bass:drawShuffled(levelsFor("bass")[stage].targets,rng)};
  const order=[];let ti=0,bi=0;
  for(let i=0;i<QUESTIONS_PER_LEVEL;i++){const c=i%2===0?first:second;order.push({clef:c,id:c==="treble"?drawn.treble[ti++]:drawn.bass[bi++]});}
  if(new Set(order.map(q=>q.id)).size===QUESTIONS_PER_LEVEL&&order.every((q,i)=>i===0||!isScaleStep(order[i-1].id,q.id)))return order;
 }
 return shuffledQuestionOrder(stage,"treble",rng).map((q,i)=>i%2?{clef:"bass",id:levelsFor("bass")[stage].targets[i]}:q);
}
export function questionFor(stage,x,y,rng=Math.random,clef="treble",part=0,order=null){
 const index=orderedChests(stage,clef).findIndex(c=>c.x===x&&c.y===y);
 if(index<0)throw Error("not a chest");
 const target=(order||shuffledQuestionOrder(stage,clef,rng))[index];
 if(!target)throw Error("unknown question");
 const pitch=(target.clef==="bass"?BASS_PITCHES:PITCHES).find(p=>p.id===target.id);
 if(!pitch)throw Error("unknown pitch");
 const pool=levelsFor(target.clef)[stage].pool,wrong=shuffle(pool.filter(n=>n!==pitch.letter),rng).slice(0,3);
 return {id:key(x,y),clef:target.clef,part:0,total:1,number:index+1,totalQuestions:QUESTIONS_PER_LEVEL,pitch,choices:shuffle([pitch.letter,...wrong],rng),wrong:[],attempts:0,lastWrong:null};
}
export function move(state,dx,dy,rng=Math.random){
 if(state.phase!=="walk"||![[1,0],[-1,0],[0,1],[0,-1]].some(a=>a[0]===dx&&a[1]===dy))return state;
 const x=state.x+dx,y=state.y+dy,tile=tileAt(state.stage,x,y,state.clef),id=key(x,y);
 if(tile==="#")return {...state,event:"wall"};
 if(tile==="E"&&state.solved.length<chestCount(state.stage,state.clef))return {...state,event:"locked"};
 let next={...state,x,y,event:"move"};
 if(tile==="o"&&!state.collected.includes(id))next={...next,collected:[...state.collected,id],coins:state.coins+1,event:"coin"};
 if(tile==="T"&&!state.solved.includes(id))next={...next,question:questionFor(state.stage,x,y,rng,state.clef,0,state.questionOrder),phase:"question",event:"chest"};
 if(tile==="E")next={...next,phase:state.stage===levelsFor(state.clef).length-1?"finished":"stageWon",event:"exit"};
 return next;
}
export const CHEST_REWARD=5; // fixed reward for learning; never monetary or random
export function answer(state,letter){
 if(state.phase!=="question"||!state.question||!state.question.choices.includes(letter)||state.question.wrong.includes(letter))return state;
 const q=state.question;
 if(letter===q.pitch.letter){
  return {...state,phase:"solved",solved:[...state.solved,q.id],coins:state.coins+CHEST_REWARD,event:"correct"};
 }
 return {...state,question:{...q,wrong:[...q.wrong,letter],attempts:q.attempts+1,lastWrong:letter},event:"wrong"};
}
export function continueAdventure(state,rng=Math.random){
 if(state.phase==="solved"){
  return {...state,question:null,phase:"walk",event:"continue"};
 }
 if(state.phase==="stageWon")return newAdventure(state.character,state.stage+1,state.coins,state.clef,rng);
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

