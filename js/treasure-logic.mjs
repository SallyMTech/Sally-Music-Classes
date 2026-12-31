// Original Melody Treasure educational game. Pure logic; no network, storage or accounts.
export const PITCHES=Object.freeze([
 {id:"C4",letter:"C",midi:60,step:0},{id:"D4",letter:"D",midi:62,step:1},
 {id:"E4",letter:"E",midi:64,step:2},{id:"F4",letter:"F",midi:65,step:3},
 {id:"G4",letter:"G",midi:67,step:4},{id:"A4",letter:"A",midi:69,step:5},
 {id:"B4",letter:"B",midi:71,step:6},{id:"C5",letter:"C",midi:72,step:7},
 {id:"D5",letter:"D",midi:74,step:8},{id:"E5",letter:"E",midi:76,step:9},
 {id:"F5",letter:"F",midi:77,step:10},{id:"G5",letter:"G",midi:79,step:11}
]);
export const LEVELS=Object.freeze([
 {id:"garden",grid:["SooT..#","##.##.#","o..oT.o",".##.##.","ooT...E"],targets:["C4","E4","G4"],pool:["C","D","E","G"]},
 {id:"lagoon",grid:["S.o.oT.",".##.##.",".o.To..",".##.##.","To...oE"],targets:["D4","F4","A4"],pool:["C","D","E","F","G","A","B"]},
 {id:"observatory",grid:["So..oT.","#.#.##.","o.T.o..",".##.##.","o.T...E"],targets:["B4","D5","F5"],pool:["C","D","E","F","G","A","B"]}
]);
const key=(x,y)=>x+","+y;
const cells=(stage,ch)=>LEVELS[stage].grid.flatMap((row,y)=>[...row].map((c,x)=>({c,x,y})).filter(t=>t.c===ch));
export const chestCount=stage=>cells(stage,"T").length;
export const tileAt=(stage,x,y)=>LEVELS[stage]?.grid[y]?.[x]??"#";
export function newAdventure(character,stage=0,coins=0){
 if(!["girl","boy"].includes(character)||!LEVELS[stage])throw Error("invalid adventure");
 const [start]=cells(stage,"S");
 return {character,stage,x:start.x,y:start.y,coins,collected:[],solved:[],question:null,phase:"walk",event:"start"};
}
function shuffle(list,rng){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function questionFor(stage,x,y,rng=Math.random){
 const level=LEVELS[stage],index=cells(stage,"T").findIndex(c=>c.x===x&&c.y===y);
 if(index<0)throw Error("not a chest");
 const pitch=PITCHES.find(p=>p.id===level.targets[index]);
 if(!pitch)throw Error("unknown pitch");
 const wrong=shuffle(level.pool.filter(n=>n!==pitch.letter),rng).slice(0,3);
 return {id:key(x,y),pitch,choices:shuffle([pitch.letter,...wrong],rng),wrong:[],attempts:0,lastWrong:null};
}
export function move(state,dx,dy,rng=Math.random){
 if(state.phase!=="walk"||![[1,0],[-1,0],[0,1],[0,-1]].some(a=>a[0]===dx&&a[1]===dy))return state;
 const x=state.x+dx,y=state.y+dy,tile=tileAt(state.stage,x,y),id=key(x,y);
 if(tile==="#")return {...state,event:"wall"};
 if(tile==="E"&&state.solved.length<chestCount(state.stage))return {...state,event:"locked"};
 let next={...state,x,y,event:"move"};
 if(tile==="o"&&!state.collected.includes(id))next={...next,collected:[...state.collected,id],coins:state.coins+1,event:"coin"};
 if(tile==="T"&&!state.solved.includes(id))next={...next,question:questionFor(state.stage,x,y,rng),phase:"question",event:"chest"};
 if(tile==="E")next={...next,phase:state.stage===LEVELS.length-1?"finished":"stageWon",event:"exit"};
 return next;
}
export const CHEST_REWARD=5; // fixed reward for learning; never monetary or random
export function answer(state,letter){
 if(state.phase!=="question"||!state.question||!state.question.choices.includes(letter)||state.question.wrong.includes(letter))return state;
 const q=state.question;
 if(letter===q.pitch.letter)return {...state,phase:"solved",solved:[...state.solved,q.id],coins:state.coins+CHEST_REWARD,event:"correct"};
 return {...state,question:{...q,wrong:[...q.wrong,letter],attempts:q.attempts+1,lastWrong:letter},event:"wrong"};
}
export function continueAdventure(state){
 if(state.phase==="solved")return {...state,question:null,phase:"walk",event:"continue"};
 if(state.phase==="stageWon")return newAdventure(state.character,state.stage+1,state.coins);
 return state;
}
// Bottom E4 staff line is 110px. Adjacent diatonic notes are half the 20px line spacing.
export function staffPosition(pitch){return {y:130-pitch.step*10,ledger:pitch.step===0,stemUp:pitch.step<6};}
export function pitchFrequency(pitch){return 440*2**((pitch.midi-69)/12);}
