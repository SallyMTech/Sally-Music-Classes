// Original Melody Treasure educational game. Pure logic; no network, storage or accounts.
export const CLEFS=Object.freeze(["treble","bass","mixed"]);
const makePitches=(ids,midis)=>Object.freeze(ids.map((id,i)=>Object.freeze({id,letter:id[0],midi:midis[i],step:i-4})));
export const PITCHES=makePitches(
 ["F3","G3","A3","B3","C4","D4","E4","F4","G4","A4","B4","C5","D5","E5","F5","G5","A5","B5","C6","D6","E6"],
 [53,55,57,59,60,62,64,65,67,69,71,72,74,76,77,79,81,83,84,86,88]
);
export const BASS_PITCHES=makePitches(
 ["A1","B1","C2","D2","E2","F2","G2","A2","B2","C3","D3","E3","F3","G3","A3","B3","C4","D4","E4","F4","G4"],
 [33,35,36,38,40,41,43,45,47,48,50,52,53,55,57,59,60,62,64,65,67]
);
const MAP_FIVE=["SooT.oT","######.","ToT.oT.",".######","oo....E"];
const MAP_FIVE_B=["S.T.oT.","######.","ToT.oT.",".######","oo....E"];
const MAP_SEVEN=["SToToT.","######.","ToToTo.",".######",".Tooo.E"];
const MAP_SEVEN_B=["SoToToT","######.","oToToT.",".######",".oToo.E"];
const MAP_NINE=["STToTT.","######.","TToTTo.",".######",".TooooE"];
const MAP_NINE_B=["SoTToTT","######.","oTToTTo",".######",".ooTooE"];
const MAP_SIX=["SToToT.","######.","ToToT..",".######","oo....E"];
const MAP_SIX_B=["SoToToT","######.","oToToT.",".######","oo....E"];
const MAPS={5:[MAP_FIVE,MAP_FIVE_B],6:[MAP_SIX,MAP_SIX_B],7:[MAP_SEVEN,MAP_SEVEN_B],9:[MAP_NINE,MAP_NINE_B]};
// Long mixed or hard paths carry one chest for each clef-specific note.
function corridor(count,variant=0){
 const rows=count>17?7:5,path=[],grid=Array.from({length:rows},()=>Array(7).fill("#"));
 for(let y=0;y<rows;y++){
  if(y%2){path.push([y%4===1?6:0,y]);continue;}
  for(let i=0;i<7;i++)path.push([y%4===0?i:6-i,y]);
 }
 for(const [x,y] of path)grid[y][x]=".";
 const [sx,sy]=path[0], [ex,ey]=path.at(-1);grid[sy][sx]="S";grid[ey][ex]="E";
 const slots=path.slice(1,-1);
 for(let i=0;i<count;i++){
  const k=Math.floor((i+(variant?.75:.25))*slots.length/count);
  const [x,y]=slots[k];grid[y][x]="T";
 }
 let freeIndex=0;
 for(const [x,y] of slots)if(grid[y][x]==="."&&(freeIndex++%2===variant))grid[y][x]="o";
 return grid.map(row=>row.join(""));
}
export const QUESTIONS_PER_LEVEL=5;
export const GAME_COUNT=5;
export const STAGES_PER_GAME=3;
export const TOTAL_STAGES=GAME_COUNT*STAGES_PER_GAME;
// Sally's correction: FIVE separate games, and each game has its own
// stages. The progression is Do-Sol, a Do-La bridge, Sol-Fa, an
// introduction to ledger lines, then the full hard ledger-line game.
// Every stage passes through the FULL note set of its game, shuffled
// with no scale-step neighbours, so the order is never Do then Re then
// Mi, and it is different on every stage and every play.
const GAMES_BY_CLEF=Object.freeze({
 treble:Object.freeze([
  {id:"garden",targets:["C4","D4","E4","F4","G4"],pool:["C","D","E","F","G"]},
  {id:"bridge",targets:["C4","D4","E4","F4","G4","A4"],pool:["C","D","E","F","G","A"]},
  {id:"lagoon",targets:["G4","A4","B4","C5","D5","E5","F5"],pool:["G","A","B","C","D","E","F"]},
  {id:"gate",targets:["A3","B3","C4","G5","A5"],pool:["C","D","E","F","G","A","B"]},
  {id:"observatory",targets:["F3","G3","A3","B3","C4","G5","A5","B5","C6","D6","E6"],pool:["C","D","E","F","G","A","B"]}
 ]),
 bass:Object.freeze([
  {id:"garden",targets:["F3","G3","A3","B3","C4"],pool:["F","G","A","B","C"]},
  {id:"bridge",targets:["D3","E3","F3","G3","A3","B3","C4"],pool:["C","D","E","F","G","A","B"]},
  {id:"lagoon",targets:["G3","F3","E3","D3","C3","B2","A2","G2","F2"],pool:["G","F","E","D","C","B","A"]},
  {id:"gate",targets:["C2","D2","E2","C4","E4"],pool:["C","D","E","F","G","A","B"]},
  {id:"observatory",targets:["A1","B1","C2","D2","E2","F2","C4","D4","E4","F4","G4"],pool:["C","D","E","F","G","A","B"]}
 ])
});
export const gameOfStage=stage=>Math.floor(stage/STAGES_PER_GAME);
export const stageInGame=stage=>stage%STAGES_PER_GAME;
// Backwards-compatible names for older imports/tests.
export const rangeOfStage=gameOfStage;
export const STAGES_PER_RANGE=STAGES_PER_GAME;
export const RANGE_COUNT=GAME_COUNT;
// Alternate the two corridor maps inside a game so its stages do not
// all walk the identical path.
const expandGames=games=>Object.freeze(games.flatMap((game,gameIndex)=>
 Array.from({length:STAGES_PER_GAME},(_,i)=>Object.freeze({
  id:game.id,game:gameIndex,range:gameIndex,stageInGame:i,stageInRange:i,
  grid:MAPS[game.targets.length]?.[(gameIndex+i)%2]??corridor(game.targets.length,(gameIndex+i)%2),
  targets:game.targets,pool:game.pool
 }))));
const LEVELS_BY_CLEF=Object.freeze({treble:expandGames(GAMES_BY_CLEF.treble),bass:expandGames(GAMES_BY_CLEF.bass)});
// Mixed mode alternates actual clefs, drawn from the same game in each clef.
const MIXED_LEVELS=Object.freeze(LEVELS_BY_CLEF.treble.map(level=>(
 {id:level.id,game:level.game,range:level.range,stageInGame:level.stageInGame,stageInRange:level.stageInRange,grid:corridor(level.targets.length+LEVELS_BY_CLEF.bass[level.game*STAGES_PER_GAME+level.stageInGame].targets.length,(level.game+level.stageInGame)%2),targets:[],pool:[]}
)));
export const GAMES=GAMES_BY_CLEF.treble;
export const gamesFor=(clef="treble")=>clef==="mixed"?GAMES_BY_CLEF.treble:GAMES_BY_CLEF[clef];
export const LEVELS=LEVELS_BY_CLEF.treble;
export const levelsFor=(clef="treble")=>clef==="mixed"?MIXED_LEVELS:LEVELS_BY_CLEF[clef];
export const firstStageOfGame=game=>game*STAGES_PER_GAME;
export const lastStageOfGame=game=>firstStageOfGame(game)+STAGES_PER_GAME-1;
const key=(x,y)=>x+","+y;
const cells=(stage,ch,clef="treble")=>levelsFor(clef)[stage].grid.flatMap((row,y)=>[...row].map((c,x)=>({c,x,y})).filter(t=>t.c===ch));
// The corridor winds right on rows 0,4 and left on rows 2,6.
const orderedChests=(stage,clef)=>cells(stage,"T",clef)
 .sort((a,b)=>a.y-b.y||(a.y%4===2?b.x-a.x:a.x-b.x));
export const chestCount=(stage,clef="treble")=>cells(stage,"T",clef).length;
export const tileAt=(stage,x,y,clef="treble")=>levelsFor(clef)?.[stage]?.grid[y]?.[x]??"#";
export function newAdventure(character,stage=0,coins=0,clef="treble",rng=Math.random,previous=null){
 if(!["girl","boy"].includes(character)||!levelsFor(clef)?.[stage])throw Error("invalid adventure");
 const [start]=cells(stage,"S",clef);
 return {character,clef,game:gameOfStage(stage),stage,x:start.x,y:start.y,coins,collected:[],solved:[],question:null,phase:"walk",event:"start",questionOrder:shuffledQuestionOrder(stage,clef,rng,previous)};
}
function shuffle(list,rng){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[a[i],a[j]]=[a[j],a[i]];}return a;
}
const LETTER_ORDER="CDEFGAB";
const pitchStep=id=>Number(id.slice(1))*7+LETTER_ORDER.indexOf(id[0]);
const isScaleStep=(a,b)=>Math.abs(pitchStep(a)-pitchStep(b))===1;
// Shuffle the FULL note set of the range, with no scale-step neighbours
// (never Do then Re then Mi in a predictable run). Randomized backtracking
// so a valid order is always found, even for the nine-note bass range.
function drawShuffled(candidates,rng,count=candidates.length,previous=null){
 const pool=shuffle(candidates,rng).slice(0,count),used=new Array(pool.length).fill(false),order=[];
 const place=()=>{
  if(order.length===pool.length)return true;
  for(const i of shuffle(pool.map((_,j)=>j),rng)){
   const prior=order.at(-1)??previous;
   if(used[i]||(prior&&(prior===pool[i]||isScaleStep(prior,pool[i]))))continue;
   used[i]=true;order.push(pool[i]);
   if(place())return true;
   used[i]=false;order.pop();
  }
  return false;
 };
 if(place())return order;
 return pool;
}
export function shuffledQuestionOrder(stage,clef="treble",rng=Math.random,previous=null){
 if(clef!=="mixed")return drawShuffled(levelsFor(clef)[stage].targets,rng,levelsFor(clef)[stage].targets.length,previous).map(id=>({clef,id}));
 const pool={treble:[...levelsFor("treble")[stage].targets],bass:[...levelsFor("bass")[stage].targets]};
 const counts={treble:pool.treble.length,bass:pool.bass.length},schedule=[];
 let next=counts.treble===counts.bass?(rng()<.5?"treble":"bass"):counts.treble>counts.bass?"treble":"bass";
 while(counts.treble+counts.bass){if(!counts[next])next=next==="treble"?"bass":"treble";schedule.push(next);counts[next]--;next=next==="treble"?"bass":"treble";}
 const order=[];
 function place(i){
  if(i===schedule.length)return true;
  const c=schedule[i],last=order.at(-1)?.id??previous;
  for(const id of shuffle(pool[c],rng)){
   if(last&&(last===id||isScaleStep(last,id)))continue;
   pool[c].splice(pool[c].indexOf(id),1);order.push({clef:c,id});
   if(place(i+1))return true;
   order.pop();pool[c].push(id);
  }
  return false;
 }
 if(!place(0))throw Error("cannot shuffle mixed questions");
 return order;
}
export function questionFor(stage,x,y,rng=Math.random,clef="treble",part=0,order=null){
 const index=orderedChests(stage,clef).findIndex(c=>c.x===x&&c.y===y);
 if(index<0)throw Error("not a chest");
 const sequence=order||shuffledQuestionOrder(stage,clef,rng),target=sequence[index];
 if(!target)throw Error("unknown question");
 const pitch=(target.clef==="bass"?BASS_PITCHES:PITCHES).find(p=>p.id===target.id);
 if(!pitch)throw Error("unknown pitch");
 const pool=levelsFor(target.clef)[stage].pool,wrong=shuffle(pool.filter(n=>n!==pitch.letter),rng).slice(0,3);
 return {id:key(x,y),clef:target.clef,part:0,total:1,number:index+1,totalQuestions:sequence.length,pitch,choices:shuffle([pitch.letter,...wrong],rng),wrong:[],attempts:0,lastWrong:null};
}
export function move(state,dx,dy,rng=Math.random){
 if(state.phase!=="walk"||![[1,0],[-1,0],[0,1],[0,-1]].some(a=>a[0]===dx&&a[1]===dy))return state;
 const x=state.x+dx,y=state.y+dy,tile=tileAt(state.stage,x,y,state.clef),id=key(x,y);
 if(tile==="#")return {...state,event:"wall"};
 if(tile==="E"&&state.solved.length<chestCount(state.stage,state.clef))return {...state,event:"locked"};
 let next={...state,x,y,event:"move"};
 if(tile==="o"&&!state.collected.includes(id))next={...next,collected:[...state.collected,id],coins:state.coins+1,event:"coin"};
 if(tile==="T"&&!state.solved.includes(id))next={...next,question:questionFor(state.stage,x,y,rng,state.clef,0,state.questionOrder),phase:"question",event:"chest"};
 if(tile==="E")next={...next,phase:state.stage===lastStageOfGame(state.game)?"finished":"stageWon",event:"exit"};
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
 if(state.phase==="stageWon")return newAdventure(state.character,state.stage+1,state.coins,state.clef,rng,state.questionOrder.at(-1)?.id);
 return state;
}
// Bottom line (treble E4 / bass G2) is y=166; note steps are half the
// 20px line spacing. Include each intervening ledger line, even for spaces.
export function staffPosition(pitch){
 const yAt=step=>186-step*10,ledgerLines=[];
 if(pitch.step<=0)for(let step=0;step>=pitch.step;step-=2)ledgerLines.push(yAt(step));
 if(pitch.step>=12)for(let step=12;step<=pitch.step;step+=2)ledgerLines.push(yAt(step));
 return {y:yAt(pitch.step),ledger:ledgerLines.length>0,ledgerLines,stemUp:pitch.step<6};
}
export function pitchFrequency(pitch){return 440*2**((pitch.midi-69)/12);}

