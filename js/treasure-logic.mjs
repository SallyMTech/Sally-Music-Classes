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
const MAP_SEVEN=["SToToT.","######.","ToToTo.",".######",".Tooo.E"];
const MAP_SEVEN_B=["SoToToT","######.","oToToT.",".######",".oToo.E"];
const MAP_NINE=["STToTT.","######.","TToTTo.",".######",".TooooE"];
const MAP_NINE_B=["SoTToTT","######.","oTToTTo",".######",".ooTooE"];
const MAPS={5:[MAP_FIVE,MAP_FIVE_B],7:[MAP_SEVEN,MAP_SEVEN_B],9:[MAP_NINE,MAP_NINE_B]};
export const QUESTIONS_PER_LEVEL=5;
export const STAGES_PER_RANGE=5;
export const RANGE_COUNT=3;
export const TOTAL_STAGES=STAGES_PER_RANGE*RANGE_COUNT;
// Sally's progression: FIVE stages (rounds) in each section, fifteen
// stages from the beginning of the game to its end. Stages 1-5 Do-Sol,
// stages 6-10 Sol-Fa, stages 11-15 hard ledger-line notes. Every stage
// passes through the FULL note set of its range, shuffled with no
// scale-step neighbours, so the order is never Do then Re then Mi, and
// it is different on every stage and every play.
const RANGES_BY_CLEF=Object.freeze({
 treble:Object.freeze([
  {id:"garden",targets:["C4","D4","E4","F4","G4"],pool:["C","D","E","F","G"]},
  {id:"lagoon",targets:["G4","A4","B4","C5","D5","E5","F5"],pool:["G","A","B","C","D","E","F"]},
  {id:"observatory",targets:["A3","B3","C4","G5","A5","B5","C6"],pool:["C","D","E","F","G","A","B"]}
 ]),
 bass:Object.freeze([
  {id:"garden",targets:["F3","G3","A3","B3","C4"],pool:["F","G","A","B","C"]},
  {id:"lagoon",targets:["G3","F3","E3","D3","C3","B2","A2","G2","F2"],pool:["G","F","E","D","C","B","A"]},
  {id:"observatory",targets:["C2","D2","E2","F2","C4","D4","E4"],pool:["C","D","E","F","G","A","B"]}
 ])
});
export const rangeOfStage=stage=>Math.floor(stage/STAGES_PER_RANGE);
export const stageInRange=stage=>stage%STAGES_PER_RANGE;
// Alternate the two corridor maps inside a range so the five stages of a
// range do not all walk the identical path.
const expandRanges=ranges=>Object.freeze(ranges.flatMap((range,rangeIndex)=>
 Array.from({length:STAGES_PER_RANGE},(_,i)=>Object.freeze({
  id:range.id,range:rangeIndex,stageInRange:i,
  grid:MAPS[range.targets.length][(rangeIndex+i)%2],
  targets:range.targets,pool:range.pool
 }))));
const LEVELS_BY_CLEF=Object.freeze({treble:expandRanges(RANGES_BY_CLEF.treble),bass:expandRanges(RANGES_BY_CLEF.bass)});
// Mixed mode: five questions alternating actual clefs, drawn from the same
// range in each clef, across the same fifteen stages.
const MIXED_LEVELS=Object.freeze(LEVELS_BY_CLEF.treble.map(level=>(
 {id:level.id,range:level.range,stageInRange:level.stageInRange,grid:level.grid,targets:[],pool:[]}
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
// Shuffle the FULL note set of the range, with no scale-step neighbours
// (never Do then Re then Mi in a predictable run). Randomized backtracking
// so a valid order is always found, even for the nine-note bass range.
function drawShuffled(candidates,rng,count=candidates.length){
 const pool=shuffle(candidates,rng).slice(0,count),used=new Array(pool.length).fill(false),order=[];
 const place=()=>{
  if(order.length===pool.length)return true;
  for(const i of shuffle(pool.map((_,j)=>j),rng)){
   if(used[i]||(order.length&&isScaleStep(order[order.length-1],pool[i])))continue;
   used[i]=true;order.push(pool[i]);
   if(place())return true;
   used[i]=false;order.pop();
  }
  return false;
 };
 if(place())return order;
 return pool;
}
export function shuffledQuestionOrder(stage,clef="treble",rng=Math.random){
 if(clef!=="mixed")return drawShuffled(levelsFor(clef)[stage].targets,rng).map(id=>({clef,id}));
 const count=levelsFor("treble")[stage].targets.length;
 for(let attempt=0;attempt<300;attempt++){
  const first=rng()<.5?"treble":"bass",second=first==="treble"?"bass":"treble";
  const drawn={treble:drawShuffled(levelsFor("treble")[stage].targets,rng),bass:drawShuffled(levelsFor("bass")[stage].targets,rng)};
  const order=[];let ti=0,bi=0;
  for(let i=0;i<count;i++){const c=i%2===0?first:second;order.push({clef:c,id:c==="treble"?drawn.treble[ti++]:drawn.bass[bi++]});}
  if(new Set(order.map(q=>q.id)).size===count&&order.every((q,i)=>i===0||!isScaleStep(order[i-1].id,q.id)))return order;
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
 return {id:key(x,y),clef:target.clef,part:0,total:1,number:index+1,totalQuestions:(order||[]).length||QUESTIONS_PER_LEVEL,pitch,choices:shuffle([pitch.letter,...wrong],rng),wrong:[],attempts:0,lastWrong:null};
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

