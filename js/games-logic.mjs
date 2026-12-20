// Sally Music World — Phase 1 pure game logic (testable, no DOM/audio).
// Original synthesized exercises only; no copyrighted recordings.
// Virtual coins/XP only: no real money, gambling, loot boxes, chat, or
// public child profiles. Guest progress is local-only and labeled as such;
// authenticated awards go through the server ledger (migration 004) with
// idempotency keys so a repeated answer can never pay out twice.

export const NOTES=[
 {id:"C",ar:"دو",en:"Do (C)",semitone:0},
 {id:"D",ar:"ري",en:"Re (D)",semitone:2},
 {id:"E",ar:"مي",en:"Mi (E)",semitone:4},
 {id:"F",ar:"فا",en:"Fa (F)",semitone:5},
 {id:"G",ar:"صول",en:"Sol (G)",semitone:7},
 {id:"A",ar:"لا",en:"La (A)",semitone:9},
 {id:"B",ar:"سي",en:"Si (B)",semitone:11}];
export const REFERENCE_NOTE="C"; // دو, played first except on advanced
export function noteFreq(id,octave=4){
 const n=NOTES.find(x=>x.id===id);if(!n)throw new Error("invalid_note");
 const midi=12*(octave+1)+n.semitone; // C4 = 60
 return 440*Math.pow(2,(midi-69)/12);}

export const DIFFICULTIES={
 beginner:{choices:3,reference:true,coins:5,xp:10},
 medium:{choices:7,reference:true,coins:10,xp:20},
 advanced:{choices:7,reference:false,coins:20,xp:40}}; // absolute pitch

const pick=(rng,arr)=>arr[Math.floor(rng()*arr.length)];
function shuffle(rng,arr){const a=[...arr];for(let i=a.length-1;i>0;i--){
 const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let qCounter=0;
export function makeNoteQuestion(difficulty="beginner",rng=Math.random){
 const d=DIFFICULTIES[difficulty];if(!d)throw new Error("invalid_difficulty");
 const target=pick(rng,NOTES);
 const others=shuffle(rng,NOTES.filter(n=>n.id!==target.id)).slice(0,d.choices-1);
 return {id:`note-${Date.now()}-${++qCounter}`,game:"note_detective",
  difficulty,target:target.id,reference:d.reference?REFERENCE_NOTE:null,
  choices:shuffle(rng,[target,...others]).map(n=>n.id)};}

// Scales: major (W-W-H-W-W-W-H) vs natural minor (W-H-W-W-H-W-W)
export const SCALE_PATTERNS={major:[0,2,4,5,7,9,11,12],minor:[0,2,3,5,7,8,10,12]};
export function scaleSemitones(rootId,kind){
 const root=NOTES.find(n=>n.id===rootId);if(!root||!SCALE_PATTERNS[kind])
  throw new Error("invalid_scale");
 return SCALE_PATTERNS[kind].map(s=>root.semitone+s);}
export function scaleFreqs(rootId,kind,octave=4){
 return scaleSemitones(rootId,kind).map(s=>{
  const midi=12*(octave+1)+s;return 440*Math.pow(2,(midi-69)/12);});}
// Scale degree names for build mode (solfege from the root, 8 steps).
export const SCALE_DEGREES_AR=["دو","ري","مي","فا","صول","لا","سي","دو"];
export const SCALE_DEGREES_EN=["Do","Re","Mi","Fa","Sol","La","Si","Do"];
export function makeScaleQuestion(mode="recognize",difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 const root=pick(rng,NOTES),kind=rng()<0.5?"major":"minor";
 if(mode==="recognize")return {id:`scale-${Date.now()}-${++qCounter}`,
  game:"scale_explorer",mode,difficulty,root:root.id,kind,
  choices:["major","minor"]};
 if(mode==="build")return {id:`scale-${Date.now()}-${++qCounter}`,
  game:"scale_explorer",mode,difficulty,root:root.id,kind,
  steps:SCALE_PATTERNS[kind].length,answerKind:kind};
 throw new Error("invalid_mode");}
// In build mode the player taps the scale kind's step pattern: whole/half.
// Returns the expected W/H sequence, e.g. major = W W H W W W H.
export function scaleStepPattern(kind){
 const p=SCALE_PATTERNS[kind];if(!p)throw new Error("invalid_scale");
 return p.slice(1).map((s,i)=>s-p[i]===2?"W":"H");}

// Awards: fixed by difficulty (server migration mirrors these amounts and
// never trusts a client-sent amount). Idempotent per question id.
export function awardFor(question,correct){
 if(!correct)return {coins:0,xp:0};
 const d=DIFFICULTIES[question.difficulty];if(!d)throw new Error("invalid_difficulty");
 return {coins:d.coins,xp:d.xp};}

export function levelForXp(xp){return Math.floor(Math.sqrt(Math.max(0,xp)/100))+1;}
export const BADGES=[
 {id:"first_steps",ar:"أول خطوات",en:"First Steps",test:p=>p.correct>=1},
 {id:"note_star",ar:"نجم النغمات",en:"Note Star",test:p=>p.byGame.note_detective>=10},
 {id:"scale_explorer",ar:"مستكشف السلالم",en:"Scale Explorer",test:p=>p.byGame.scale_explorer>=10},
 {id:"coin_collector",ar:"جامع العملات",en:"Coin Collector",test:p=>p.coins>=100},
 {id:"level_3",ar:"المستوى الثالث",en:"Level 3",test:p=>levelForXp(p.xp)>=3},
 {id:"note_runner",ar:"عدّاء النغمات",en:"Note Runner",test:p=>(p.byGame.note_runner||0)>=1},
 {id:"quest_complete",ar:"بطل المغامرة",en:"Quest Champion",test:p=>(p.runner?.completed||[]).length>=3}];

export function emptyGuestProgress(){
 return {guest:true,xp:0,coins:0,correct:0,answered:0,
  byGame:{note_detective:0,scale_explorer:0,note_runner:0},badges:[],awardedIds:[],runner:{completed:[],bestNotes:0},
  avatar:{color:"burgundy",accessory:"none"}};}
// Apply an answer to guest progress. Same question id twice = no double
// award (mirrors the server coin-ledger idempotency key).
export function applyAnswer(progress,question,correct){
 const p={...progress,byGame:{...progress.byGame},
  badges:[...progress.badges],awardedIds:[...progress.awardedIds]};
 if(p.awardedIds.includes(question.id))return {progress:p,award:{coins:0,xp:0},duplicate:true,newBadges:[]};
 p.awardedIds.push(question.id);p.answered++;
 const award=awardFor(question,correct);
 if(correct){p.correct++;p.byGame[question.game]=(p.byGame[question.game]||0)+1;
  p.coins+=award.coins;p.xp+=award.xp;}
 const newBadges=BADGES.filter(b=>!p.badges.includes(b.id)&&b.test(p)).map(b=>b.id);
 p.badges.push(...newBadges);
 return {progress:p,award,duplicate:false,newBadges};}

export const ISLANDS=[
 {id:"note_detective",ar:"محقق النغمات",en:"Note Detective",playable:true},
 {id:"scale_explorer",ar:"مستكشف السلالم",en:"Scale Explorer",playable:true},
 {id:"note_runner",ar:"مغامرة عدّاء النغمات",en:"Note Runner Adventure",playable:true},
 {id:"rhythm_quest",ar:"مغامرة الإيقاع",en:"Rhythm Quest",playable:false},
 {id:"interval_lab",ar:"مختبر المسافات",en:"Interval Lab",playable:false},
 {id:"piano_adventure",ar:"مغامرة البيانو",en:"Piano Adventure",playable:false}];

// --- Note Runner: original 3-lane musical adventure runner ---
// Inspired by the genre Sally asked for; entirely original name, art,
// characters and mechanics. No copied assets/branding. Collect notes to
// climb the scale, dodge "rest" obstacles, finish quest stages.
export const RUNNER_STAGES=[
 {id:"meadow",ar:"مرج النغمات",en:"Melody Meadow",goal:600,speed:1,coins:15,xp:30},
 {id:"river",ar:"نهر الإيقاع",en:"Rhythm River",goal:900,speed:1.35,coins:25,xp:50},
 {id:"castle",ar:"قلعة السلم الموسيقي",en:"Scale Castle",goal:1300,speed:1.7,coins:40,xp:80}];
export const RUNNER_LANES=[-1,0,1];
export function runnerStageUnlocked(progress,stageIndex){
 if(stageIndex===0)return true;
 return (progress?.runner?.completed||[]).includes(RUNNER_STAGES[stageIndex-1].id);}
export function makeRunnerRun(stageIndex=0,rng=Math.random){
 const stage=RUNNER_STAGES[stageIndex];if(!stage)throw new Error("invalid_stage");
 const entities=[];let at=120;
 while(at<stage.goal-40){
  const lane=RUNNER_LANES[Math.floor(rng()*3)];
  const kind=rng()<0.62?"note":"rest";
  entities.push({at,lane,kind,note:NOTES[Math.floor(rng()*NOTES.length)].id,taken:false});
  if(kind==="note"&&rng()<0.5) // a little trail of notes to chase
   entities.push({at:at+45,lane,kind:"note",note:NOTES[Math.floor(rng()*NOTES.length)].id,taken:false});
  at+=95+Math.floor(rng()*70);}
 return {id:`runner-${Date.now()}-${++qCounter}`,game:"note_runner",stage:stage.id,
  stageIndex,goal:stage.goal,speed:stage.speed,entities,
  lane:0,distance:0,hearts:3,notes:0,score:0,airborne:0,sliding:0,finished:false,failed:false};}
// Pure step: action in {left,right,jump,slide,null}; dt in distance units.
// Returns events (note collected / hit / finished) for sound + feedback.
export function stepRunner(run,action,dt=6){
 if(run.finished||run.failed)return {run,events:[]};
 const r={...run,entities:run.entities.map(e=>({...e}))};const events=[];
 if(action==="left")r.lane=Math.max(-1,r.lane-1);
 if(action==="right")r.lane=Math.min(1,r.lane+1);
 if(action==="jump"&&r.airborne<=0)r.airborne=26;
 if(action==="slide"&&r.airborne<=0)r.sliding=26;
 const prev=r.distance;r.distance+=dt*r.speed;r.score=Math.floor(r.distance/10)+r.notes*25;
 if(r.airborne>0)r.airborne-=dt;
 if(r.sliding>0)r.sliding-=dt;
 for(const e of r.entities){
  if(e.taken||e.at<=prev||e.at>r.distance)continue;
  if(e.lane!==r.lane)continue;
  if(e.kind==="note"){e.taken=true;r.notes++;events.push({type:"note",note:e.note,notes:r.notes});}
  else if(r.airborne>0){e.taken=true;events.push({type:"jumped_rest"});}
  else{e.taken=true;r.hearts--;events.push({type:"hit",hearts:r.hearts});
   if(r.hearts<=0){r.failed=true;events.push({type:"failed"});}}}
 if(!r.failed&&r.distance>=r.goal){r.finished=true;events.push({type:"finished",notes:r.notes});}
 return {run:r,events};}
export function runnerAward(run){
 if(!run.finished)return {coins:0,xp:0};
 const s=RUNNER_STAGES[run.stageIndex];
 return {coins:s.coins+run.notes,xp:s.xp+run.notes*2};}
// Idempotent per run id (mirrors server ledger); unlocks next quest stage.
export function applyRunnerRun(progress,run){
 const p={...progress,byGame:{...progress.byGame},badges:[...progress.badges],
  awardedIds:[...progress.awardedIds],
  runner:{completed:[...(progress.runner?.completed||[])],
          bestNotes:progress.runner?.bestNotes||0}};
 if(p.awardedIds.includes(run.id))
  return {progress:p,award:{coins:0,xp:0},duplicate:true,newBadges:[]};
 p.awardedIds.push(run.id);
 const award=runnerAward(run);
 if(run.finished){p.coins+=award.coins;p.xp+=award.xp;p.correct++;
  p.byGame.note_runner=(p.byGame.note_runner||0)+1;
  if(!p.runner.completed.includes(run.stage))p.runner.completed.push(run.stage);
  p.runner.bestNotes=Math.max(p.runner.bestNotes,run.notes);}
 const newBadges=BADGES.filter(b=>!p.badges.includes(b.id)&&b.test(p)).map(b=>b.id);
 p.badges.push(...newBadges);
 return {progress:p,award,duplicate:false,newBadges};}
