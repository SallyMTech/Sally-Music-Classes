// Sally Music World — Phase 1 pure game logic (testable, no DOM/audio).
// Original synthesized exercises only; no copyrighted recordings.
// Virtual coins/XP only: no real money, gambling, loot boxes, chat, or
// public child profiles. Guest progress is local-only and labeled as such;
// authenticated awards go through the server ledger (migration 004) with
// idempotency keys so a repeated answer can never pay out twice.

export const NOTES=[
 {id:"C",ar: "دو (Do / C)", en: "Do (C)", he: "דו (Do / C)",semitone:0},
 {id:"D",ar: "ري (Re / D)", en: "Re (D)", he: "רה (Re / D)",semitone:2},
 {id:"E",ar: "مي (Mi / E)", en: "Mi (E)", he: "מי (Mi / E)",semitone:4},
 {id:"F",ar: "فا (Fa / F)", en: "Fa (F)", he: "פה (Fa / F)",semitone:5},
 {id:"G",ar: "صول (Sol / G)", en: "Sol (G)", he: "סול (Sol / G)",semitone:7},
 {id:"A",ar: "لا (La / A)", en: "La (A)", he: "לה (La / A)",semitone:9},
 {id:"B",ar: "سي (Si / B)", en: "Si (B)", he: "סי (Si / B)",semitone:11}];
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
export const CHROMATIC_NOTES=[...NOTES,
 {id:"C#",ar:"دو دييز (Do♯ / C♯)",en:"Do♯ (C♯)",he:"דו דיאז (Do♯ / C♯)",semitone:1},
 {id:"Eb",ar:"مي بيمول (Mi♭ / E♭)",en:"Mi♭ (E♭)",he:"מי במול (Mi♭ / E♭)",semitone:3},
 {id:"F#",ar:"فا دييز (Fa♯ / F♯)",en:"Fa♯ (F♯)",he:"פה דיאז (Fa♯ / F♯)",semitone:6},
 {id:"Ab",ar:"لا بيمول (La♭ / A♭)",en:"La♭ (A♭)",he:"לה במול (La♭ / A♭)",semitone:8},
 {id:"Bb",ar:"سي بيمول (Si♭ / B♭)",en:"Si♭ (B♭)",he:"סי במול (Si♭ / B♭)",semitone:10}];
export function makeNoteQuestion(difficulty="beginner",rng=Math.random,avoid=null){
 const d=DIFFICULTIES[difficulty];if(!d)throw new Error("invalid_difficulty");
 const pool=difficulty==="beginner"?NOTES.filter(n=>["C","D","E","G"].includes(n.id))
  :difficulty==="advanced"?CHROMATIC_NOTES:NOTES;
 let target=pick(rng,pool);
 for(let i=0;i<8&&(target.id===avoid||(d.reference&&target.id===REFERENCE_NOTE));i++)target=pick(rng,pool);
 const others=shuffle(rng,pool.filter(n=>n.id!==target.id)).slice(0,d.choices-1);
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
export const SCALE_DEGREES_AR=["دو (Do)","ري (Re)","مي (Mi)","فا (Fa)","صول (Sol)","لا (La)","سي (Si)","دو (Do)"];
export const SCALE_DEGREES_EN=["Do","Re","Mi","Fa","Sol","La","Si","Do"];
export const SCALE_DEGREES_HE=["דו (Do)","רה (Re)","מי (Mi)","פה (Fa)","סול (Sol)","לה (La)","סי (Si)","דו (Do)"];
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
 {id:"first_steps",ar: "أول خطوات (First Steps)", en: "First Steps", he: "צעדים ראשונים (First Steps)",test:p=>p.correct>=1},
 {id:"note_star",ar: "نجم النغمات (Note Star)", en: "Note Star", he: "כוכב הצלילים (Note Star)",test:p=>p.byGame.note_detective>=10},
 {id:"scale_explorer",ar: "مستكشف السلالم (Scale Explorer)", en: "Scale Explorer", he: "חוקר הסולמות (Scale Explorer)",test:p=>p.byGame.scale_explorer>=10},
 {id:"coin_collector",ar: "جامع العملات (Coin Collector)", en: "Coin Collector", he: "אספן המטבעות (Coin Collector)",test:p=>p.coins>=100},
 {id:"level_3",ar: "المستوى الثالث (Level 3)", en: "Level 3", he: "רמה 3 (Level 3)",test:p=>levelForXp(p.xp)>=3},
 {id:"note_runner",ar: "عدّاء النغمات (Note Runner)", en: "Note Runner", he: "רץ הצלילים (Note Runner)",test:p=>(p.byGame.note_runner||0)>=1},
 {id:"quest_complete",ar: "بطل المغامرة (Quest Champion)", en: "Quest Champion", he: "אלוף ההרפתקה (Quest Champion)",test:p=>(p.runner?.completed||[]).length>=3},
 {id:"composer_detective",ar: "محقق الملحنين (Composer Detective)", en: "Composer Detective", he: "בלש המלחינים (Composer Detective)",test:p=>(p.byGame.composer_detective||0)>=5},
 {id:"logic_star",ar: "نجم المنطق الموسيقي (Music Logic Star)", en: "Music Logic Star", he: "כוכב ההיגיון המוזיקלי (Music Logic Star)",test:p=>(p.byGame.music_logic||0)>=5},
 {id:"rhythm_star",ar: "نجم الإيقاع (Rhythm Star)", en: "Rhythm Star", he: "כוכב הקצב (Rhythm Star)",test:p=>(p.byGame.rhythm_quest||0)>=5},
 {id:"interval_star",ar: "نجم المسافات (Interval Star)", en: "Interval Star", he: "כוכב המרווחים (Interval Star)",test:p=>(p.byGame.interval_lab||0)>=5},
 {id:"piano_star",ar: "نجم البيانو (Piano Star)", en: "Piano Star", he: "כוכב הפסנתר (Piano Star)",test:p=>(p.byGame.piano_adventure||0)>=5},
 {id:"memory_star",ar: "نجم الذاكرة اللحنية (Melodic Memory Star)", en: "Melodic Memory Star", he: "כוכב הזיכרון המלודי (Melodic Memory Star)",test:p=>(p.byGame.melodic_memory||0)>=5},
 {id:"combo_5",ar: "سلسلة خمسة (Five Combo)", en: "Five Combo", he: "רצף חמישה (Five Combo)",test:p=>(p.bestStreak||0)>=5},
 {id:"explorer",ar: "مستكشف الجزر (Island Explorer)", en: "Island Explorer", he: "חוקר האיים (Island Explorer)",test:p=>Object.values(p.byGame).filter(v=>v>0).length>=6}];

export function emptyGuestProgress(){
 return {guest:true,xp:0,coins:0,correct:0,answered:0,
  byGame:{note_detective:0,scale_explorer:0,note_runner:0,composer_detective:0,music_logic:0,rhythm_quest:0,interval_lab:0,piano_adventure:0,melodic_memory:0,guess_chord:0},badges:[],awardedIds:[],streak:0,bestStreak:0,dailyDone:[],runner:{completed:[],bestNotes:0},
  avatar:{color:"burgundy",accessory:"none"}};}
// Apply an answer to guest progress. Same question id twice = no double
// award (mirrors the server coin-ledger idempotency key).
export function applyAnswer(progress,question,correct){
 const p={...progress,byGame:{...progress.byGame},
  badges:[...progress.badges],awardedIds:[...progress.awardedIds]};
 if(p.awardedIds.includes(question.id))return {progress:p,award:{coins:0,xp:0},duplicate:true,newBadges:[]};
 p.awardedIds.push(question.id);if(p.awardedIds.length>500)p.awardedIds=p.awardedIds.slice(-500);p.answered++;
 const award=awardFor(question,correct);
 if(correct){p.correct++;p.byGame[question.game]=(p.byGame[question.game]||0)+1;
  p.streak=(p.streak||0)+1;p.bestStreak=Math.max(p.bestStreak||0,p.streak);
  if(p.streak%5===0)award.coins+=10; // combo bonus every 5 in a row
  p.coins+=award.coins;p.xp+=award.xp;}
 else p.streak=0;
 const newBadges=BADGES.filter(b=>!p.badges.includes(b.id)&&b.test(p)).map(b=>b.id);
 p.badges.push(...newBadges);
 return {progress:p,award,duplicate:false,newBadges};}

export const ISLANDS=[
 {id:"note_detective",ar: "محقق النغمات (Note Detective)", en: "Note Detective", he: "בלש הצלילים (Note Detective)",playable:true},
 {id:"scale_explorer",ar: "مستكشف السلالم (Scale Explorer)", en: "Scale Explorer", he: "חוקר הסולמות (Scale Explorer)",playable:true},
 {id:"note_runner",ar: "مغامرة عدّاء النغمات (Note Runner Adventure)", en: "Note Runner Adventure", he: "הרפתקת רץ הצלילים (Note Runner Adventure)",playable:true},
 {id:"composer_detective",ar: "محقق الملحنين (Composer Detective)", en: "Composer Detective", he: "בלש המלחינים (Composer Detective)",playable:true},
 {id:"music_logic",ar: "تحديات المنطق الموسيقي (Music Logic Challenges)", en: "Music Logic Challenges", he: "אתגרי היגיון מוזיקלי (Music Logic Challenges)",playable:true},
 {id:"rhythm_quest",ar: "مغامرة الإيقاع (Rhythm Quest)", en: "Rhythm Quest", he: "הרפתקת הקצב (Rhythm Quest)",playable:true},
 {id:"interval_lab",ar: "مختبر المسافات (Interval Lab)", en: "Interval Lab", he: "מעבדת המרווחים (Interval Lab)",playable:true},
 {id:"piano_adventure",ar: "مغامرة البيانو (Piano Adventure)", en: "Piano Adventure", he: "הרפתקת הפסנתר (Piano Adventure)",playable:true},
 {id:"melodic_memory",ar: "الذاكرة اللحنية (Melodic Memory)", en: "Melodic Memory", he: "זיכרון מלודי (Melodic Memory)",playable:true},
 {id:"guess_chord",ar: "احزروا الأكورد (Guess the Chord)", en: "Guess the Chord", he: "נחשו את האקורד (Guess the Chord)",playable:true}];

// --- Note Runner: original 3-lane musical adventure runner ---
// Inspired by the genre Sally asked for; entirely original name, art,
// characters and mechanics. No copied assets/branding. Collect notes to
// climb the scale, dodge "rest" obstacles, finish quest stages.
export const RUNNER_STAGES=[
 {id:"meadow",ar: "مرج النغمات (Melody Meadow)", en: "Melody Meadow", he: "אחו המנגינה (Melody Meadow)",goal:1800,speed:1,coins:15,xp:30},
 {id:"river",ar: "نهر الإيقاع (Rhythm River)", en: "Rhythm River", he: "נהר הקצב (Rhythm River)",goal:2400,speed:1.35,coins:25,xp:50},
 {id:"castle",ar: "قلعة السلم (Scale) الموسيقي (Scale Castle)", en: "Scale Castle", he: "טירת הסולם (Scale Castle)",goal:3000,speed:1.7,coins:40,xp:80}];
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
  else if(r.airborne>0||r.sliding>0){e.taken=true;events.push({type:r.airborne>0?"jumped_rest":"slid_under_rest"});}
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
 p.awardedIds.push(run.id);if(p.awardedIds.length>500)p.awardedIds=p.awardedIds.slice(-500);
 const award=runnerAward(run);
 if(run.finished){p.coins+=award.coins;p.xp+=award.xp;p.correct++;
  p.byGame.note_runner=(p.byGame.note_runner||0)+1;
  if(!p.runner.completed.includes(run.stage))p.runner.completed.push(run.stage);
  p.runner.bestNotes=Math.max(p.runner.bestNotes,run.notes);}
 const newBadges=BADGES.filter(b=>!p.badges.includes(b.id)&&b.test(p)).map(b=>b.id);
 p.badges.push(...newBadges);
 return {progress:p,award,duplicate:false,newBadges};}

// --- Composer Detective + logical music challenges (Sally, 2026-12-20) ---
// Short famous melodies by long-dead composers (public-domain works),
// rendered ONLY as original synthesized tones in the browser — no
// recordings, no sampled audio. Students guess composer / piece from
// choices, with hints and a fun fact after answering.
export const midiFreq=midi=>440*Math.pow(2,(midi-69)/12);
export const COMPOSER_EXCERPTS=[
 {id:"ode_to_joy",composer:{ar: "بيتهوفن (Beethoven)", en: "Beethoven", he: "בטהובן (Beethoven)"},
  piece:{ar: "نشيد الفرح (السمفونية التاسعة / Ode to Joy)", en: "Ode to Joy (Symphony No. 9)", he: "אודה לשמחה (הסימפוניה התשיעית / Ode to Joy)"},
  era:{ar: "العصر الكلاسيكي/الرومانسي المبكر (Classical / Early Romantic)", en: "Classical / early Romantic", he: "התקופה הקלאסית / הרומנטית המוקדמת (Classical / Early Romantic)"},
  hint:{ar: "ملحن ألماني فقد سمعه تدريجيًا وكتبها في آخر سمفونياته.", en: "A German composer who gradually lost his hearing; from his last symphony.", he: "מלחין גרמני שאיבד בהדרגה את שמיעתו; מתוך הסימפוניה (Symphony) האחרונה שלו."},
  fact:{ar: "بيتهوفن كتب السمفونية (Symphony) التاسعة وهو شبه أصم تمامًا!", en: "Beethoven wrote the Ninth Symphony while almost completely deaf!", he: "בטהובן כתב את הסימפוניה (Symphony) התשיעית כשהיה חירש כמעט לחלוטין!"},
  notes:[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],
         [60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2]]},
 {id:"fur_elise",composer:{ar: "بيتهوفن (Beethoven)", en: "Beethoven", he: "בטהובן (Beethoven)"},
  piece:{ar: "من أجل إليز (Für Elise)", en: "Für Elise", he: "לאליזה (Für Elise)"},
  era:{ar: "العصر الكلاسيكي/الرومانسي المبكر (Classical / Early Romantic)", en: "Classical / early Romantic", he: "התקופה הקלאסית / הרומנטית המוקדמת (Classical / Early Romantic)"},
  hint:{ar: "تبدأ بتناوب نغمتين متقاربتين جدًا على البيانو.", en: "It opens with two very close notes alternating on the piano.", he: "היצירה נפתחת בשני צלילים (Note) קרובים מאוד המתחלפים בפסנתר."},
  fact:{ar: "نُشرت «من أجل إليز» بعد وفاة بيتهوفن بأكثر من أربعين سنة.", en: "Für Elise was published more than 40 years after Beethoven died.", he: "״לאליזה״ פורסמה יותר מארבעים שנה לאחר מותו של בטהובן."},
  notes:[[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],
         [69,1],[60,.5],[64,.5],[69,.5],[71,1],[64,.5],[68,.5],[71,.5],[72,1]]},
 {id:"eine_kleine",composer:{ar: "موتسارت (Mozart)", en: "Mozart", he: "מוצרט (Mozart)"},
  piece:{ar: "موسيقى ليلية صغيرة (Eine kleine Nachtmusik)", en: "Eine kleine Nachtmusik", he: "מוזיקת לילה זעירה (Eine kleine Nachtmusik)"},
  era:{ar: "العصر الكلاسيكي (Classical Era)", en: "Classical era", he: "התקופה הקלאסית (Classical Era)"},
  hint:{ar: "طفل معجزة من النمسا كتب موسيقى مشرقة وخفيفة.", en: "A child prodigy from Austria who wrote bright, light music.", he: "ילד פלא מאוסטריה שכתב מוזיקה בהירה וקלילה."},
  fact:{ar: "موتسارت بدأ التأليف وهو بعمر خمس سنوات تقريبًا!", en: "Mozart started composing at about five years old!", he: "מוצרט התחיל להלחין בערך בגיל חמש!"},
  notes:[[79,1],[74,.5],[79,.5],[74,.5],[79,.5],[83,1],[86,2],
         [84,1],[83,.5],[81,.5],[79,.5],[76,.5],[78,1],[74,2]]},
 {id:"minuet_g",composer:{ar: "كريستيان بيتزولد (Christian Petzold)", en: "Christian Petzold", he: "כריסטיאן פצולד (Christian Petzold)"},
  piece:{ar: "مينويت في صول ماجور (Minuet in G major)", en: "Minuet in G major", he: "מינואט בסול מז'ור (Minuet in G major)"},
  era:{ar: "عصر الباروك (Baroque Era)", en: "Baroque era", he: "תקופת הבארוק (Baroque Era)"},
  hint:{ar: "قطعة مشهورة من دفتر آنا ماغدالينا باخ، لكن ملحّنها ليس باخ نفسه.", en: "A famous piece from Anna Magdalena Bach's notebook — but not by Bach himself.", he: "יצירה מפורסמת מתוך מחברת אנה מגדלנה באך — אך לא מאת באך עצמו."},
  fact:{ar: "مينويت في صول ماجور (Major) (BWV Anh. 114) من تأليف كريستيان بيتزولد، وحُفظت في دفتر آنا ماغدالينا باخ.", en: "Minuet in G major (BWV Anh. 114) was composed by Christian Petzold and preserved in Anna Magdalena Bach's notebook.", he: "המינואט בסול מז'ור (BWV Anh. 114) הולחן בידי כריסטיאן פצולד ונשמר במחברת אנה מגדלנה באך."},
  notes:[[74,1],[67,.5],[69,.5],[71,.5],[72,.5],[74,1],[67,1],[67,1],
         [76,1],[72,.5],[74,.5],[76,.5],[78,.5],[79,1],[67,1],[67,1]]},
 {id:"canon",composer:{ar: "باخيلبل (Pachelbel)", en: "Pachelbel", he: "פכלבל (Pachelbel)"},
  piece:{ar: "كانون في ري ماجور (Canon in D major)", en: "Canon in D major", he: "קנון ברה מז'ור (Canon in D major)"},
  era:{ar: "عصر الباروك (Baroque Era)", en: "Baroque era", he: "תקופת הבארוק (Baroque Era)"},
  hint:{ar: "لحن هادئ يمشي خطوة خطوة إلى الأسفل، يُعزف كثيرًا في الأعراس.", en: "A calm melody stepping downwards, often played at weddings.", he: "מנגינה רגועה היורדת בצעדים, המנוגנת לעיתים קרובות בחתונות."},
  fact:{ar: "في الكانون، تعزف الآلات اللحن نفسه لكن كل واحدة تبدأ بعد الأخرى.", en: "In a canon, instruments play the same melody, each starting after the last.", he: "בקנון, הכלים מנגנים את אותה מנגינה, וכל כלי מתחיל אחרי קודמו."},
  notes:[[78,2],[76,2],[74,2],[73,2],[71,2],[69,2],[71,2],[73,2]]},
 {id:"spring",composer:{ar: "فيفالدي (Vivaldi)", en: "Vivaldi", he: "ויוואלדי (Vivaldi)"},
  piece:{ar: "الربيع (الفصول الأربعة / Spring)", en: "Spring (The Four Seasons)", he: "האביב (ארבע העונות / Spring)"},
  era:{ar: "عصر الباروك (Baroque Era)", en: "Baroque era", he: "תקופת הבארוק (Baroque Era)"},
  hint:{ar: "ملحن إيطالي كتب موسيقى تصف الفصول والطيور والجداول.", en: "An Italian composer who painted seasons, birds and streams in music.", he: "מלחין איטלקי שצייר במוזיקה עונות, ציפורים ופלגי מים."},
  fact:{ar: "فيفالدي كان يُلقَّب بـ«الكاهن الأحمر» بسبب لون شعره.", en: "Vivaldi was nicknamed 'the Red Priest' because of his hair.", he: "ויוואלדי כונה ״הכומר האדום״ בגלל צבע שערו."},
  notes:[[76,1],[71,.5],[76,.5],[71,.5],[76,.5],[80,1],[83,1],
         [81,.5],[80,.5],[81,.5],[83,.5],[81,1],[80,2]]},
 {id:"brahms_lullaby",composer:{ar: "برامز (Brahms)", en: "Brahms", he: "ברהמס (Brahms)"},
  piece:{ar: "تهويدة برامز (Brahms' Lullaby)", en: "Brahms' Lullaby", he: "שיר הערש של ברהמס (Brahms' Lullaby)"},
  era:{ar: "العصر الرومانسي (Romantic Era)", en: "Romantic era", he: "התקופה הרומנטית (Romantic Era)"},
  hint:{ar: "لحن نوم هادئ يعرفه الأطفال في كل العالم.", en: "A gentle bedtime tune children all over the world know.", he: "מנגינת שינה עדינה שילדים בכל העולם מכירים."},
  fact:{ar: "كتب برامز هذه التهويدة هدية لصديق بمناسبة مولود جديد.", en: "Brahms wrote this lullaby as a gift for a friend's new baby.", he: "ברהמס כתב את שיר הערש הזה כמתנה לחבר לרגל הולדת תינוק."},
  notes:[[64,1],[67,1],[67,2],[64,1],[67,1],[67,2],
         [64,1],[67,1],[72,1],[71,1],[69,1],[69,1],[67,2]]},
 {id:"swan_lake",composer:{ar: "تشايكوفسكي (Tchaikovsky)", en: "Tchaikovsky", he: "צ'ייקובסקי (Tchaikovsky)"},
  piece:{ar: "بحيرة البجع (Swan Lake)", en: "Swan Lake", he: "אגם הברבורים (Swan Lake)"},
  era:{ar: "العصر الرومانسي (Romantic Era)", en: "Romantic era", he: "התקופה הרומנטית (Romantic Era)"},
  hint:{ar: "ملحن روسي كتب باليهات مشهورة عن البجع وكسارة البندق.", en: "A Russian composer of famous ballets about swans and a nutcracker.", he: "מלחין רוסי של בלטים מפורסמים על ברבורים ועל מפצח אגוזים."},
  fact:{ar: "تشايكوفسكي كتب أيضًا موسيقى باليه «كسارة البندق» لعيد الميلاد.", en: "Tchaikovsky also wrote the Christmas ballet The Nutcracker.", he: "צ'ייקובסקי כתב גם את מוזיקת הבלט ״מפצח האגוזים״ לחג המולד."},
  notes:[[71,1],[76,1.5],[74,.5],[72,1],[71,1],[69,1],[71,2],
         [71,1],[76,1.5],[74,.5],[72,1],[74,1],[76,2]]}];
export function makeComposerQuestion(difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 const target=pick(rng,COMPOSER_EXCERPTS);
 // beginner/medium: guess the composer; advanced: guess composer+piece.
 const ask=difficulty==="advanced"?"composer_piece":
           (rng()<0.5?"composer":"piece");
 const label=e=>ask==="composer"?e.composer:
   ask==="piece"?e.piece:{ar:`${e.composer.ar} — ${e.piece.ar}`,
                          en:`${e.composer.en} — ${e.piece.en}`,
                          he:`${e.composer.he} — ${e.piece.he}`};
 const pool=COMPOSER_EXCERPTS.filter(e=>label(e).en!==label(target).en);
 const count=difficulty==="beginner"?3:4;
 const others=shuffle(rng,pool).slice(0,count-1);
 const choices=shuffle(rng,[target,...others])
  .map(e=>({id:e.id,ar:label(e).ar,en:label(e).en,he:label(e).he}));
 return {id:`composer-${Date.now()}-${++qCounter}`,game:"composer_detective",
  difficulty,ask,target:target.id,choices,
  hint:difficulty==="advanced"?null:target.hint, // advanced: no hint
  fact:target.fact,era:target.era,notes:target.notes,
  answer:{ar:label(target).ar,en:label(target).en,he:label(target).he}};}

// Logical music challenges: symbols, instruments, eras, next-note logic.
export const LOGIC_QUESTIONS=[
 {cat:"symbols",ar: "ماذا يعني رمز ♩ في الموسيقى؟", en: "What does the symbol ♩ mean?", he: "מה פירוש הסמל ♩ במוזיקה?",
  choices:[{ar: "نغمة ربع (نوار / A quarter note)", en: "A quarter note", he: "תו רבע (A quarter note)"},{ar: "سكتة (A rest)", en: "A rest", he: "שתיקה (A rest)"},
           {ar: "مفتاح صول (Treble clef)", en: "Treble clef", he: "מפתח סול (Treble clef)"}],answer:0,
  why:{ar: "النغمة الربع تدوم نبضة واحدة في ميزان 4/4.", en: "A quarter note lasts one beat in 4/4 time.", he: "תו רבע נמשך פעימה אחת במשקל 4/4."}},
 {cat:"symbols",ar: "ماذا يعني رمز 𝄞؟", en: "What does the symbol 𝄞 mean?", he: "מה פירוש הסמל 𝄞?",
  choices:[{ar: "مفتاح فا (Bass clef)", en: "Bass clef", he: "מפתח פה (Bass clef)"},{ar: "مفتاح صول (Treble clef)", en: "Treble clef", he: "מפתח סול (Treble clef)"},
           {ar: "علامة تكرار (Repeat sign)", en: "Repeat sign", he: "סימן חזרה (Repeat sign)"}],answer:1,
  why:{ar: "مفتاح صول يدل على النغمات العالية، ويُستخدم لليد اليمنى غالبًا.", en: "The treble clef shows higher notes, usually for the right hand.", he: "מפתח סול מציין צלילים גבוהים, ובדרך כלל מיועד ליד ימין."}},
 {cat:"symbols",ar: "كم نبضة تدوم النغمة الكاملة 𝅝 في ميزان 4/4؟", en: "How many beats does a whole note 𝅝 last in 4/4?", he: "כמה פעימות נמשך תו שלם 𝅝 במשקל 4/4?",
  choices:[{ar: "نبضتان (2 Beats)", en: "2 beats", he: "שתי פעימות (2 Beats)"},{ar: "أربع نبضات (4 Beats)", en: "4 beats", he: "ארבע פעימות (4 Beats)"},
           {ar: "نبضة واحدة (1 Beat)", en: "1 beat", he: "פעימה אחת (1 Beat)"}],answer:1,
  why:{ar: "النغمة الكاملة تملأ مازورة 4/4 كاملة: أربع نبضات.", en: "A whole note fills a whole 4/4 bar: four beats.", he: "תו שלם ממלא תיבה שלמה במשקל 4/4: ארבע פעימות."}},
 {cat:"symbols",ar: "ماذا تعني علامة ♯ قبل النغمة؟", en: "What does a ♯ sign before a note mean?", he: "מה פירוש סימן ♯ לפני צליל?",
  choices:[{ar: "اخفضها نصف درجة (Lower It a Semitone)", en: "Lower it a semitone", he: "להנמיך אותו בחצי טון (Lower It a Semitone)"},
           {ar: "ارفعها نصف درجة (Raise it a semitone)", en: "Raise it a semitone", he: "להגביה אותו בחצי טון (Raise it a semitone)"},
           {ar: "اعزفها بسرعة (Play it faster)", en: "Play it faster", he: "לנגן אותו מהר יותר (Play it faster)"}],answer:1,
  why:{ar: "الدييز ♯ يرفع النغمة نصف درجة، مثل فا♯.", en: "A sharp ♯ raises the note by a semitone, like F♯.", he: "דיאז ♯ מגביה את הצליל בחצי טון, למשל פה♯."}},
 {cat:"instruments",ar: "إلى أي عائلة ينتمي الكمان؟", en: "Which family does the violin belong to?", he: "לאיזו משפחה שייך הכינור?",
  choices:[{ar: "النفخ الخشبي (Woodwind)", en: "Woodwind", he: "כלי נשיפה מעץ (Woodwind)"},{ar: "الوتريات (Strings)", en: "Strings", he: "כלי מיתר (Strings)"},
           {ar: "الإيقاع (Percussion)", en: "Percussion", he: "כלי הקשה (Percussion)"}],answer:1,
  why:{ar: "الكمان آلة وترية يُعزف عليها بالقوس.", en: "The violin is a string instrument played with a bow.", he: "הכינור הוא כלי מיתר שמנגנים בו בקשת."}},
 {cat:"instruments",ar: "أي آلة تُسمى «ملك الآلات»؟", en: "Which instrument is called the 'king of instruments'?", he: "איזה כלי נקרא ״מלך הכלים״?",
  choices:[{ar: "الأرغن (The organ)", en: "The organ", he: "העוגב (The organ)"},{ar: "الناي (The flute)", en: "The flute", he: "החליל (The flute)"},
           {ar: "الطبل (The drum)", en: "The drum", he: "התוף (The drum)"}],answer:0,
  why:{ar: "الأرغن ضخم وله أنابيب كثيرة وأصوات متنوعة جدًا.", en: "The organ is huge, with many pipes and a vast range of sounds.", he: "העוגב עצום, יש לו צינורות רבים ומגוון צלילים רחב מאוד."}},
 {cat:"instruments",ar: "كم عدد مفاتيح البيانو الحديث عادةً؟", en: "How many keys does a modern piano usually have?", he: "כמה קלידים יש בדרך כלל לפסנתר מודרני?",
  choices:[{ar: "52 مفتاحًا (52 Keys)", en: "52 keys", he: "52 קלידים (52 Keys)"},{ar: "88 مفتاحًا (88 Keys)", en: "88 keys", he: "88 קלידים (88 Keys)"},
           {ar: "100 مفتاح (100 Keys)", en: "100 keys", he: "100 קלידים (100 Keys)"}],answer:1,
  why:{ar: "البيانو الحديث له 88 مفتاحًا: 52 أبيض و36 أسود.", en: "A modern piano has 88 keys: 52 white and 36 black.", he: "לפְסנתר מודרני יש 88 קלידים: 52 לבנים ו־36 שחורים."}},
 {cat:"instruments",ar: "أي آلة نفخ تُصنع غالبًا من النحاس ولها صمامات؟", en: "Which brass wind instrument has valves?", he: "לאיזה כלי נשיפה ממתכת יש שסתומים?",
  choices:[{ar: "البوق (الترومبيت / The trumpet)", en: "The trumpet", he: "החצוצרה (The trumpet)"},
           {ar: "الكلارينيت (The clarinet)", en: "The clarinet", he: "הקלרינט (The clarinet)"},
           {ar: "الكمان (The violin)", en: "The violin", he: "הכינור (The violin)"}],answer:0,
  why:{ar: "الترومبيت آلة نحاسية، والصمامات تغيّر طول الأنبوب والنغمة.", en: "The trumpet is brass; its valves change the tube length and pitch.", he: "החצוצרה עשויה מתכת; השסתומים משנים את אורך הצינור ואת גובה הצליל."}},
 {cat:"eras",ar: "من هو ملحن عصر الباروك؟", en: "Who is a Baroque-era composer?", he: "מי הוא מלחין מתקופת הבארוק?",
  choices:[{ar: "باخ (Bach)", en: "Bach", he: "באך (Bach)"},{ar: "شوبان (Chopin)", en: "Chopin", he: "שופן (Chopin)"},
           {ar: "ديبوسي (Debussy)", en: "Debussy", he: "דביסי (Debussy)"}],answer:0,
  why:{ar: "باخ (1685–1750) من أعظم ملحني عصر الباروك.", en: "Bach (1685–1750) is a great Baroque composer.", he: "באך (1685–1750) הוא מלחין גדול מתקופת הבארוק."}},
 {cat:"eras",ar: "في أي عصر عاش موتسارت؟", en: "In which era did Mozart live?", he: "באיזו תקופה חי מוצרט?",
  choices:[{ar: "الباروك (Baroque)", en: "Baroque", he: "בארוק (Baroque)"},{ar: "الكلاسيكي (Classical)", en: "Classical", he: "התקופה הקלאסית (Classical)"},
           {ar: "الرومانسي (Romantic)", en: "Romantic", he: "התקופה הרומנטית (Romantic)"}],answer:1,
  why:{ar: "موتسارت (1756–1791) رمز العصر الكلاسيكي.", en: "Mozart (1756–1791) is a symbol of the Classical era.", he: "מוצרט (1756–1791) הוא סמל התקופה הקלאסית."}},
 {cat:"eras",ar: "شوبان مشهور بموسيقى أي آلة؟", en: "Chopin is famous for music for which instrument?", he: "שופן מפורסם במוזיקה לאיזה כלי?",
  choices:[{ar: "الكمان (Violin)", en: "Violin", he: "כינור (Violin)"},{ar: "البيانو (Piano)", en: "Piano", he: "פסנתר (Piano)"},
           {ar: "الناي (Flute)", en: "Flute", he: "חליל (Flute)"}],answer:1,
  why:{ar: "شوبان كتب معظم أعماله للبيانو وحده.", en: "Chopin wrote most of his works for solo piano.", he: "שופן כתב את רוב יצירותיו לפסנתר סולו."}},
 {cat:"logic",ar: "إذا كانت النغمة «دو» ثم «ري» ثم «مي»، فما النغمة التالية في السلم؟", en: "If the notes go Do, Re, Mi — what comes next in the scale?", he: "אם הצלילים הם דו, רה, מי — מה הצליל הבא בסולם?",
  choices:[{ar: "فا (Fa)", en: "Fa", he: "פה (Fa)"},{ar: "صول (Sol)", en: "Sol", he: "סול (Sol)"},{ar: "لا (La)", en: "La", he: "לה (La)"}],answer:0,
  why:{ar: "ترتيب السلم: دو ري مي فا صول لا سي دو.", en: "The scale goes Do Re Mi Fa Sol La Si Do.", he: "סדר הסולם: דו רה מי פה סול לה סי דו."}},
 {cat:"logic",ar: "نغمة «صول» أعلى أم أوطى من نغمة «دو» في نفس الأوكتاف؟", en: "Is Sol higher or lower than Do in the same octave?", he: "האם סול גבוה או נמוך מדו באותה אוקטבה?",
  choices:[{ar: "أعلى (Higher)", en: "Higher", he: "גבוה יותר (Higher)"},{ar: "أوطى (Lower)", en: "Lower", he: "נמוך יותר (Lower)"},
           {ar: "نفس الارتفاع (The Same)", en: "The same", he: "אותו גובה (The Same)"}],answer:0,
  why:{ar: "صول تأتي بعد دو في السلم، فهي أعلى منها.", en: "Sol comes after Do in the scale, so it is higher.", he: "סול בא אחרי דו בסולם, ולכן הוא גבוה ממנו."}},
 {cat:"logic",ar: "كم نغمة في السلم الموسيقي قبل أن يتكرر الاسم (أوكتاف)؟", en: "How many different note names before the name repeats (an octave)?", he: "כמה שמות צלילים שונים יש לפני שהשם חוזר (אוקטבה)?",
  choices:[{ar: "خمس (Five)", en: "Five", he: "חמישה (Five)"},{ar: "سبع (Seven)", en: "Seven", he: "שבעה (Seven)"},{ar: "اثنتا عشرة (Twelve)", en: "Twelve", he: "שנים־עשר (Twelve)"}],
  answer:1,
  why:{ar: "سبعة أسماء: دو ري مي فا صول لا سي، ثم دو من جديد.", en: "Seven names: Do Re Mi Fa Sol La Si, then Do again.", he: "שבעה שמות: דו רה מי פה סול לה סי, ואז שוב דו."}}];
export function makeLogicQuestion(difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 // advanced also gets generated next-note sequence logic
 if(difficulty==="advanced"&&rng()<0.4){
  const start=Math.floor(rng()*4); // sequence of 3 ascending scale notes
  const seq=[0,1,2].map(i=>NOTES[start+i]);
  const next=NOTES[start+3];
  const others=shuffle(rng,NOTES.filter(n=>n.id!==next.id)).slice(0,2);
  return {id:`logic-${Date.now()}-${++qCounter}`,game:"music_logic",
   difficulty,cat:"next_note",
   prompt:{ar:`أكملوا التسلسل: ${seq.map(n=>n.ar).join(" ← ")} ←؟`,
           en:`Complete the sequence: ${seq.map(n=>n.en).join(" → ")} → ?`,
           he:`השלימו את הרצף: ${seq.map(n=>n.he).join(" ← ")} ←?`},
   choices:shuffle(rng,[next,...others]).map(n=>({id:n.id,ar:n.ar,en:n.en,he:n.he})),
   answerId:next.id,
   why:{ar: "النغمات تصعد درجة درجة في السلم الموسيقي.", en: "The notes climb step by step up the scale.", he: "הצלילים עולים צעד אחר צעד בסולם המוזיקלי."}};}
 const q=pick(rng,LOGIC_QUESTIONS);
 const choices=q.choices.map((c,i)=>({id:String(i),ar:c.ar,en:c.en,he:c.he}));
 return {id:`logic-${Date.now()}-${++qCounter}`,game:"music_logic",
  difficulty,cat:q.cat,prompt:{ar:q.ar,en:q.en,he:q.he},
  choices:shuffle(rng,choices),answerId:String(q.answer),why:q.why};}

// --- World-class expansion (Sally, 2026-12-20): four new playable islands ---
// Rhythm Quest, Interval Lab, Piano Adventure, Melodic Memory + daily
// challenge + mastery stars. All original synthesized exercises, no
// recordings, no real money. English term beside every Arabic/Hebrew term.
export const INTERVALS=[
 {semitones:0,ar:"يونيسون (Unison)",en:"Unison",he:"אוניסון (Unison)"},
 {semitones:1,ar:"ثانية صغيرة (Minor Second)",en:"Minor Second",he:"סקונדה קטנה (Minor Second)"},
 {semitones:2,ar:"ثانية كبيرة (Major Second)",en:"Major Second",he:"סקונדה גדולה (Major Second)"},
 {semitones:3,ar:"ثالثة صغيرة (Minor Third)",en:"Minor Third",he:"טרצה קטנה (Minor Third)"},
 {semitones:4,ar:"ثالثة كبيرة (Major Third)",en:"Major Third",he:"טרצה גדולה (Major Third)"},
 {semitones:5,ar:"رابعة تامة (Perfect Fourth)",en:"Perfect Fourth",he:"קוורטה זכה (Perfect Fourth)"},
 {semitones:7,ar:"خامسة تامة (Perfect Fifth)",en:"Perfect Fifth",he:"קווינטה זכה (Perfect Fifth)"},
 {semitones:6,ar:"تريتون (Tritone)",en:"Tritone",he:"טריטון (Tritone)"},
 {semitones:8,ar:"سادسة صغيرة (Minor Sixth)",en:"Minor Sixth",he:"סקסטה קטנה (Minor Sixth)"},
 {semitones:9,ar:"سادسة كبيرة (Major Sixth)",en:"Major Sixth",he:"סקסטה גדולה (Major Sixth)"},
 {semitones:10,ar:"سابعة صغيرة (Minor Seventh)",en:"Minor Seventh",he:"ספטימה קטנה (Minor Seventh)"},
 {semitones:11,ar:"سابعة كبيرة (Major Seventh)",en:"Major Seventh",he:"ספטימה גדולה (Major Seventh)"},
 {semitones:12,ar:"أوكتاف (Octave)",en:"Octave",he:"אוקטבה (Octave)"}];
export function makeIntervalQuestion(difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 const pool=difficulty==="beginner"?INTERVALS.filter(i=>[4,7,12].includes(i.semitones)):INTERVALS;
 const target=pick(rng,pool);
 const count=difficulty==="beginner"?3:4;
 const others=shuffle(rng,INTERVALS.filter(i=>i.semitones!==target.semitones)).slice(0,count-1);
 const rootMidi=57+Math.floor(rng()*8); // A3..E4, comfortable range
 const down=difficulty==="advanced"&&rng()<0.5;
 return {id:`interval-${Date.now()}-${++qCounter}`,game:"interval_lab",difficulty,
  rootMidi,targetMidi:rootMidi+(down?-target.semitones:target.semitones),
  semitones:target.semitones,down,
  choices:shuffle(rng,[target,...others]).map(i=>({id:String(i.semitones),ar:i.ar,en:i.en,he:i.he})),
  answerId:String(target.semitones),
  why:{ar:`المسافة (Interval) هي ${target.ar} — ${target.semitones} أنصاف درجات.`,
       en:`The interval is a ${target.en} — ${target.semitones} semitones.`,
       he:`המרווח (Interval) הוא ${target.he} — ${target.semitones} חצאי טונים.`}};}

// Rhythm patterns: offsets in beats. Tap them back; timing is scored with
// a kind tolerance window (no punitive failure — stars show closeness).
export const RHYTHM_PATTERNS={
 beginner:[[0,1,2,3],[0,1,2,4],[0,2,3,4],[0,1,3,4]],
 medium:[[0,1,1.5,2,3],[0,.5,1,2,3],[0,1,2,2.5,3],[0,1.5,2,3,4]],
 advanced:[[0,.5,1,1.5,2.5,3],[0,1,1.5,2,2.5,4],[0,.75,1.5,2,3,3.5],[0,1,2,2.75,3.5,4]]};
export const RHYTHM_BPM={beginner:72,medium:84,advanced:96};
export function makeRhythmQuestion(difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 const beats=pick(rng,RHYTHM_PATTERNS[difficulty]);
 const bpm=RHYTHM_BPM[difficulty],beatMs=60000/bpm;
 return {id:`rhythm-${Date.now()}-${++qCounter}`,game:"rhythm_quest",difficulty,
  bpm,beats,offsetsMs:beats.map(b=>Math.round(b*beatMs)),
  durationMs:Math.round((beats[beats.length-1]+1)*beatMs)};}
export function scoreRhythmTaps(question,tapsMs){
 const tol=question.difficulty==="advanced"?180:240;
 let hits=0;const used=new Set();
 for(const off of question.offsetsMs){
  let best=-1,bestErr=1e9;
  tapsMs.forEach((tap,i)=>{if(used.has(i))return;
   const err=Math.abs(tap-off);if(err<bestErr){bestErr=err;best=i;}});
  if(best>=0&&bestErr<=tol){hits++;used.add(best);}}
 const extra=Math.max(0,tapsMs.length-hits);
 const ratio=question.offsetsMs.length?Math.max(0,(hits-extra*0.5)/question.offsetsMs.length):0;
 const stars=ratio>=0.9?3:ratio>=0.65?2:ratio>=0.4?1:0;
 return {hits,total:question.offsetsMs.length,ratio,stars,passed:stars>=2};}

// Piano Adventure: hear/see a short melody, play it back on the keyboard.
export const PIANO_KEYS=["C","D","E","F","G","A","B","C5"];
export function makePianoQuestion(difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 const len={beginner:3,medium:5,advanced:7}[difficulty];
 const pool=difficulty==="beginner"?PIANO_KEYS.slice(0,5):PIANO_KEYS;
 let last=-1;const sequence=[];
 for(let i=0;i<len;i++){let idx;do{idx=Math.floor(rng()*pool.length);}while(idx===last);
  last=idx;sequence.push(pool[idx]);}
 return {id:`piano-${Date.now()}-${++qCounter}`,game:"piano_adventure",difficulty,sequence};}
export function pianoKeyMidi(key){return key==="C5"?72:60+NOTES.find(n=>n.id===key).semitone;}

// Melodic Memory: hear a melody, pick which of three melodies matches.
export function makeMemoryQuestion(difficulty="beginner",rng=Math.random){
 if(!DIFFICULTIES[difficulty])throw new Error("invalid_difficulty");
 const len={beginner:3,medium:4,advanced:6}[difficulty];
 const melody=()=>Array.from({length:len},()=>NOTES[Math.floor(rng()*NOTES.length)].id);
 const target=melody();const seen=new Set([target.join(",")]);const decoys=[];
 while(decoys.length<2){const d=[...target];const i=Math.floor(rng()*len);
  let n=pick(rng,NOTES).id;if(n===d[i])n=n==="C"?"D":"C";d[i]=n;
  if(!seen.has(d.join(","))){seen.add(d.join(","));decoys.push(d);}}
 const options=shuffle(rng,[target,...decoys]);
 return {id:`memory-${Date.now()}-${++qCounter}`,game:"melodic_memory",difficulty,
  target,options,answerIndex:options.indexOf(target)};}

// Daily challenge: same for everyone that day, gentle (no punitive streaks).
export function dailyChallenge(dateStr){
 let h=0;for(const c of String(dateStr))h=(h*31+c.charCodeAt(0))>>>0;
 const games=["note_detective","scale_explorer","composer_detective","music_logic",
  "interval_lab","rhythm_quest","piano_adventure","melodic_memory"];
 return {date:dateStr,game:games[h%games.length],
  difficulty:["beginner","medium","medium","advanced"][h%4]};}
export function starsForMastery(correctInGame){
 return correctInGame>=25?3:correctInGame>=10?2:correctInGame>=3?1:0;}
export function levelProgress(xp){
 const level=levelForXp(xp),floor=Math.pow(level-1,2)*100,next=Math.pow(level,2)*100;
 return {level,into:xp-floor,span:next-floor,ratio:Math.min(1,(xp-floor)/(next-floor))};}

// --- Polished musical SFX (ChatGPT note 2026-12-21, Sally priority) ---
// Every cue is an ORIGINAL synthesized figure (no samples, no recordings,
// nothing to license): soft piano/celesta-like sine+triangle tones, short
// envelopes, consistent low gain, never a harsh buzzer. `notes` are MIDI,
// `step` seconds between notes, `dur` per-note seconds, `gain` peak 0..1.
export const SFX_CUES={
 jump:{notes:[67,72],step:.07,dur:.22,gain:.10},
 land:{notes:[60],step:0,dur:.18,gain:.08},
 coin:{notes:[88,91],step:.06,dur:.30,gain:.09},
 checkpoint:{notes:[72,76,79],step:.09,dur:.45,gain:.11},
 correct:{notes:[72,76,79,84],step:.09,dur:.55,gain:.12},
 gentleWrong:{notes:[64,62],step:.14,dur:.40,gain:.08},
 gate:{notes:[65,69,72],step:.11,dur:.60,gain:.11},
 levelComplete:{notes:[72,76,79,84,88],step:.11,dur:.70,gain:.12}};
export const SFX_NAMES=Object.keys(SFX_CUES);

// Guess the Chord (Sally 2026-12-31): social harmony game, easy first
// (major/minor triads, root position), then all triads, inversions,
// seventh chords, and finally chromatic harmony IN A KEY: a Neapolitan
// or augmented-sixth chord cannot be identified from an isolated
// sonority, so level 5 states the minor key, writes the key signature,
// and plays/draws the usual resolution chord after it.
//
// Spelling is enharmonically correct by construction: chord tones are
// stacked in thirds, so the letter of every tone is fixed by its place
// in the stack and the accidental follows from the pitch (D augmented
// is D–F♯–A♯, never D–F♯–B♭; F diminished is F–A♭–C♭, never F–A♭–B).
// The staff renderer draws exactly these spelled tones, so what the
// student sees, hears and is told in the feedback always agree.
export const CHORD_QUALITIES={
 major:{steps:[0,4,7],ar:"ماجور (Major)",en:"Major",he:"מז׳ורי (Major)",why:{ar:"الثالثة (Third) كبيرة: أربع أنصاف درجات (Semitones) فوق الأساس (Root).",en:"The third is major: four semitones above the root.",he:"הטרצה (Third) גדולה: ארבעה חצאי טונים (Semitones) מעל היסוד (Root)."}},
 minor:{steps:[0,3,7],ar:"مينور (Minor)",en:"Minor",he:"מינורי (Minor)",why:{ar:"الثالثة (Third) صغيرة: ثلاث أنصاف درجات (Semitones) فوق الأساس (Root).",en:"The third is minor: three semitones above the root.",he:"הטרצה (Third) קטנה: שלושה חצאי טונים (Semitones) מעל היסוד (Root)."}},
 diminished:{steps:[0,3,6],ar:"ناقص (Diminished)",en:"Diminished",he:"מוקטן (Diminished)",why:{ar:"الثالثة (Third) صغيرة والخامسة (Fifth) ناقصة: ست أنصاف درجات (Semitones).",en:"Minor third and diminished fifth: six semitones.",he:"טרצה (Third) קטנה וקווינטה (Fifth) מוקטנת: שישה חצאי טונים (Semitones)."}},
 augmented:{steps:[0,4,8],ar:"زائد (Augmented)",en:"Augmented",he:"מוגדל (Augmented)",why:{ar:"الثالثة (Third) كبيرة والخامسة (Fifth) زائدة: ثماني أنصاف درجات (Semitones).",en:"Major third and augmented fifth: eight semitones.",he:"טרצה (Third) גדולה וקווינטה (Fifth) מוגדלת: שמונה חצאי טונים (Semitones)."}},
 dom7:{steps:[0,4,7,10],ar:"سابع مسيطر (Dominant Seventh)",en:"Dominant Seventh",he:"ספטימה דומיננטית (Dominant Seventh)",why:{ar:"ثلاثية ماجور (Major Triad) مع سابعة صغيرة (Minor Seventh) تشدّ نحو التونيك (Tonic).",en:"Major triad with a minor seventh pulling to the tonic.",he:"שלישייה מז׳ורית (Major Triad) עם ספטימה קטנה (Minor Seventh) המושכת לטוניקה (Tonic)."}},
 maj7:{steps:[0,4,7,11],ar:"سابع ماجور (Major Seventh)",en:"Major Seventh",he:"ספטימה גדולה (Major Seventh)",why:{ar:"ثلاثية ماجور (Major Triad) مع سابعة كبيرة (Major Seventh) لامعة.",en:"Major triad with a bright major seventh.",he:"שלישייה מז׳ורית (Major Triad) עם ספטימה גדולה (Major Seventh) בהירה."}},
 min7:{steps:[0,3,7,10],ar:"سابع مينور (Minor Seventh)",en:"Minor Seventh",he:"ספטימה קטנה (Minor Seventh)",why:{ar:"ثلاثية مينور (Minor Triad) مع سابعة صغيرة (Minor Seventh) ناعمة.",en:"Minor triad with a soft minor seventh.",he:"שלישייה מינורית (Minor Triad) עם ספטימה קטנה (Minor Seventh) רכה."}},
 halfdim7:{steps:[0,3,6,10],ar:"نصف ناقص سابع (Half-Diminished Seventh)",en:"Half-Diminished Seventh",he:"חצי־מוקטן (Half-Diminished Seventh)",why:{ar:"ثلاثية ناقصة (Diminished Triad) مع سابعة صغيرة (Minor Seventh).",en:"Diminished triad with a minor seventh.",he:"שלישייה מוקטנת (Diminished Triad) עם ספטימה קטנה (Minor Seventh)."}}};
const LETTER_ORDER=["C","D","E","F","G","A","B"];
const LETTER_SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const ACC_SYMBOL={"-2":"𝄫","-1":"♭","0":"","1":"♯","2":"𝄪"};
// One spelled tone: the letter is given (by the stack of thirds or by
// the scale degree), the accidental is whatever the pitch requires.
export function spellTone(letter,midi){
 for(let octave=1;octave<=7;octave++){
  const acc=midi-(12*(octave+1)+LETTER_SEMI[letter]);
  if(Math.abs(acc)<=2)return{letter,accidental:acc,octave,midi,
   name:letter+ACC_SYMBOL[acc],
   diatonic:octave*7+LETTER_ORDER.indexOf(letter)};}
 throw new Error("unspellable_tone");}
export function spellChordNotes(rootLetter,rootMidi,steps){
 const start=LETTER_ORDER.indexOf(rootLetter);
 return steps.map((st,i)=>spellTone(
  LETTER_ORDER[(start+2*i)%7],rootMidi+st));}
function enharmonicName(tone){
 if(!tone.accidental)return null;
 const dir=tone.accidental>0?1:-1;
 const letter=LETTER_ORDER[(LETTER_ORDER.indexOf(tone.letter)+dir+7)%7];
 return spellTone(letter,tone.midi).name;}
// Feedback spelling line: the written notes, and — when a tone carries
// an accidental — why it is written that way and not enharmonically.
function spellingWhy(tones,byDegree=false){
 const list=tones.map(t=>t.name).join("–");
 const acc=[...tones].reverse().find(t=>t.accidental);
 if(!acc)return{
  ar:`الكتابة (Spelling): ${list}. حروف الأكورد (Chord) تتراكب بثالثات (Thirds).`,
  en:`Spelling: ${list}. Chord letters stack in thirds.`,
  he:`הכתיבה (Spelling): ${list}. אותיות האקורד (Chord) נערמות בטרצות (Thirds).`};
 const alt=enharmonicName(acc);
 if(byDegree)return{
  ar:`الكتابة (Spelling): ${list}. نكتب ${acc.name} وليس ${alt}، لأن الحرف يتبع درجة السلّم (Scale Degree).`,
  en:`Spelling: ${list}. Write ${acc.name}, not ${alt}: the letter follows its scale degree.`,
  he:`הכתיבה (Spelling): ${list}. כותבים ${acc.name} ולא ${alt}: האות עוקבת אחר דרגת הסולם (Scale Degree).`};
 return{
  ar:`الكتابة (Spelling): ${list}. نكتب ${acc.name} وليس ${alt}، لأن حروف الأكورد (Chord) تتراكب بثالثات (Thirds).`,
  en:`Spelling: ${list}. Write ${acc.name}, not ${alt}: chord letters stack in thirds.`,
  he:`הכתיבה (Spelling): ${list}. כותבים ${acc.name} ולא ${alt}: אותיות האקורד (Chord) נערמות בטרצות (Thirds).`};}
const CHORD_CONTEXT={
 1:{ar:"وضع الأساس (Root Position): النغمة الأوطى في مفتاح فا (Bass Clef) هي الأساس (Root). اسمعوا: الثالثة (Third) كبيرة (Major) أم صغيرة (Minor)؟",
    en:"Root position: the lowest note, in the bass clef, is the root. Listen: is the third major or minor?",
    he:"מצב יסוד (Root Position): הצליל הנמוך ביותר, במפתח פה (Bass Clef), הוא היסוד (Root). האזינו: הטרצה (Third) גדולה (Major) או קטנה (Minor)?"},
 2:{ar:"وضع الأساس (Root Position): النغمة الأوطى في مفتاح فا (Bass Clef) هي الأساس (Root). قارنوا الثالثة (Third) والخامسة (Fifth).",
    en:"Root position: the lowest note, in the bass clef, is the root. Compare the third and the fifth.",
    he:"מצב יסוד (Root Position): הצליל הנמוך ביותר, במפתח פה (Bass Clef), הוא היסוד (Root). השוו את הטרצה (Third) והקווינטה (Fifth)."},
 3:{ar:"انتبهوا للباس (Bass) في مفتاح فا (Bass Clef): هو الذي يخبرنا بالانقلاب (Inversion).",
    en:"Watch the bass, in the bass clef: it tells you the inversion.",
    he:"שימו לב לבס (Bass) במפתח פה (Bass Clef): הוא מספר על ההיפוך (Inversion)."},
 4:{ar:"أربعة أصوات: ثلاثية (Triad) وفوقها سابعة (Seventh). اسمعوا لون السابعة.",
    en:"Four notes: a triad with a seventh on top. Listen to the colour of the seventh.",
    he:"ארבעה צלילים: שלישייה (Triad) ומעליה ספטימה (Seventh). האזינו לצבע הספטימה."}};
// Level 5: chromatic harmony inside a stated minor key. Tones are
// scale degrees [degree, semitones from the tonic], bass first, so
// spelling follows the degree (♭2 is D♭ in C minor, #4 is F♯).
const CHORD_KEYS=[
 {tonic:"C",midi:60,flats:3,ar:"دو مينور (C Minor)",en:"C minor",he:"דו מינור (C Minor)"},
 {tonic:"D",midi:62,flats:1,ar:"ري مينور (D Minor)",en:"D minor",he:"רה מינור (D Minor)"},
 {tonic:"G",midi:55,flats:2,ar:"صول مينور (G Minor)",en:"G minor",he:"סול מינור (G Minor)"},
 {tonic:"A",midi:57,flats:0,ar:"لا مينور (A Minor)",en:"A minor",he:"לה מינור (A Minor)"}];
const RESOLVE_TO_V=[[5,-5],[7,-1],[2,2],[5,7]];
const RESOLVE_TO_I=[[1,-12],[1,0],[3,3],[5,7]];
const CHORD_FUNCTIONS={
 neapolitan:{roman:"N⁶",tones:[[4,-7],[6,-4],[2,1]],resolution:RESOLVE_TO_V,resolutionRoman:"V",
  label:{ar:"نابوليتان سادس (Neapolitan Sixth, N⁶)",en:"Neapolitan Sixth (N⁶)",he:"נפוליטני שישי (Neapolitan Sixth, N⁶)"},
  why:k=>({ar:`ثلاثية ماجور (Major Triad) مبنية على الدرجة الثانية المنخفضة (♭2) في ${k.ar}، بالانقلاب الأول (1st Inversion): الباس (Bass) هو الدرجة الرابعة. هي هارموني ما قبل المسيطر (Predominant) وتتحرك عادةً إلى المسيطر (Dominant, V) — الأكورد الثاني الذي سمعتموه — غالبًا عبر الكادنس السداسي الرباعي (Cadential 6/4). قارنوها مع ii°⁶: هناك الدرجة الثانية طبيعية، وهنا منخفضة.`,
   en:`A major triad built on lowered scale degree 2 (♭2) in ${k.en}, in first inversion with scale degree 4 in the bass. It is predominant harmony and normally moves to the dominant (V) — the second chord you heard — often through a cadential 6/4. Compare ii°⁶: there degree 2 is natural, here it is lowered.`,
   he:`שלישייה מז׳ורית (Major Triad) על הדרגה השנייה המונמכת (♭2) ב${k.he}, בהיפוך ראשון (1st Inversion): הבס (Bass) הוא הדרגה הרביעית. זו הרמוניה קדם־דומיננטית (Predominant) והיא עוברת בדרך כלל לדומיננטה (Dominant, V) — האקורד השני ששמעתם — לעיתים דרך קדנצה 6/4 (Cadential 6/4). השוו ל־ii°⁶: שם הדרגה השנייה טבעית, וכאן מונמכת.`})},
 supertonic:{roman:"ii°⁶",tones:[[4,-7],[6,-4],[2,2]],resolution:RESOLVE_TO_V,resolutionRoman:"V",
  label:{ar:"ثانية ناقصة (Supertonic Diminished, ii°⁶)",en:"Supertonic Diminished (ii°⁶)",he:"דרגה שנייה מוקטנת (Supertonic Diminished, ii°⁶)"},
  why:k=>({ar:`ثلاثية ناقصة (Diminished Triad) على الدرجة الثانية في ${k.ar}، بالانقلاب الأول (1st Inversion) والباس (Bass) هو الدرجة الرابعة. هارموني ما قبل المسيطر (Predominant) تتحرك إلى المسيطر (Dominant, V). الفرق عن النابوليتان (Neapolitan): الدرجة الثانية هنا طبيعية، لا منخفضة.`,
   en:`A diminished triad on scale degree 2 in ${k.en}, in first inversion with scale degree 4 in the bass. Predominant harmony moving to the dominant (V). The difference from the Neapolitan: degree 2 here is natural, not lowered.`,
   he:`שלישייה מוקטנת (Diminished Triad) על הדרגה השנייה ב${k.he}, בהיפוך ראשון (1st Inversion) והבס (Bass) הוא הדרגה הרביעית. הרמוניה קדם־דומיננטית (Predominant) העוברת לדומיננטה (Dominant, V). ההבדל מהנפוליטני (Neapolitan): הדרגה השנייה כאן טבעית, לא מונמכת.`})},
 german6:{roman:"Ger+6",tones:[[6,-4],[1,0],[3,3],[4,6]],resolution:RESOLVE_TO_V,resolutionRoman:"V",
  label:{ar:"سادسة زائدة ألمانية (German Augmented Sixth, Ger+6)",en:"German Augmented Sixth (Ger+6)",he:"סקסטה מוגדלת גרמנית (German Augmented Sixth, Ger+6)"},
  why:k=>({ar:`في ${k.ar}: الدرجات ♭6 و1 و♭3 و#4. المسافة بين الباس (Bass) ♭6 والصوت الأعلى #4 هي سادسة زائدة (Augmented Sixth) — عشر أنصاف درجات (Semitones) وستة حروف — وتنفتح للخارج بنصف درجة من كل جهة إلى أوكتاف (Octave) على الدرجة الخامسة، أي المسيطر (Dominant, V). وجود ♭3 هو ما يميّز الألمانية عن الفرنسية.`,
   en:`In ${k.en}: scale degrees ♭6, 1, ♭3 and #4. The interval from the bass ♭6 up to #4 is an augmented sixth — ten semitones spanning six letter names — and it expands outward by semitone on both sides to an octave on scale degree 5, the dominant (V). The ♭3 is what makes it German rather than French.`,
   he:`ב${k.he}: הדרגות ♭6, 1, ♭3 ו־#4. המרווח מהבס (Bass) ♭6 עד #4 הוא סקסטה מוגדלת (Augmented Sixth) — עשרה חצאי טונים (Semitones) על פני שש אותיות — והוא נפתח החוצה בחצי טון מכל צד לאוקטבה (Octave) על הדרגה החמישית, הדומיננטה (Dominant, V). ה־♭3 הוא מה שמבדיל את הגרמנית מהצרפתית.`})},
 french6:{roman:"Fr+6",tones:[[6,-4],[1,0],[2,2],[4,6]],resolution:RESOLVE_TO_V,resolutionRoman:"V",
  label:{ar:"سادسة زائدة فرنسية (French Augmented Sixth, Fr+6)",en:"French Augmented Sixth (Fr+6)",he:"סקסטה מוגדלת צרפתית (French Augmented Sixth, Fr+6)"},
  why:k=>({ar:`في ${k.ar}: الدرجات ♭6 و1 و#2 و#4. السادسة الزائدة (Augmented Sixth) بين ♭6 و#4 تنفتح للخارج إلى أوكتاف (Octave) على الدرجة الخامسة، المسيطر (Dominant, V). وجود #2 بدل ♭3 هو ما يميّز الفرنسية عن الألمانية.`,
   en:`In ${k.en}: scale degrees ♭6, 1, #2 and #4. The augmented sixth between ♭6 and #4 expands outward to an octave on scale degree 5, the dominant (V). The #2 instead of ♭3 is what makes it French rather than German.`,
   he:`ב${k.he}: הדרגות ♭6, 1, #2 ו־#4. הסקסטה המוגדלת (Augmented Sixth) בין ♭6 ל־#4 נפתחת החוצה לאוקטבה (Octave) על הדרגה החמישית, הדומיננטה (Dominant, V). ה־#2 במקום ♭3 הוא מה שמבדיל את הצרפתית מהגרמנית.`})},
 italian6:{roman:"It+6",tones:[[6,-4],[1,0],[4,6]],resolution:RESOLVE_TO_V,resolutionRoman:"V",
  label:{ar:"سادسة زائدة إيطالية (Italian Augmented Sixth, It+6)",en:"Italian Augmented Sixth (It+6)",he:"סקסטה מוגדלת איטלקית (Italian Augmented Sixth, It+6)"},
  why:k=>({ar:`في ${k.ar}: ثلاث درجات فقط — ♭6 و1 و#4 (في أربعة أصوات تُضاعَف الدرجة الأولى عادةً). السادسة الزائدة (Augmented Sixth) بين ♭6 و#4 تنفتح للخارج إلى أوكتاف (Octave) على الدرجة الخامسة، المسيطر (Dominant, V).`,
   en:`In ${k.en}: only three pitch classes — ♭6, 1 and #4 (in four voices the tonic is usually doubled). The augmented sixth between ♭6 and #4 expands outward to an octave on scale degree 5, the dominant (V).`,
   he:`ב${k.he}: שלוש דרגות בלבד — ♭6, 1 ו־#4 (בארבעה קולות מכפילים בדרך כלל את הטוניקה). הסקסטה המוגדלת (Augmented Sixth) בין ♭6 ל־#4 נפתחת החוצה לאוקטבה (Octave) על הדרגה החמישית, הדומיננטה (Dominant, V).`})},
 dom7:{roman:"V⁷",tones:[[5,-5],[7,-1],[2,2],[4,5]],resolution:RESOLVE_TO_I,resolutionRoman:"i",
  label:{ar:"مسيطر سابع (Dominant Seventh, V⁷)",en:"Dominant Seventh (V⁷)",he:"דומיננטה ספטימה (Dominant Seventh, V⁷)"},
  why:k=>({ar:`في ${k.ar}: الدرجات 5 و7 و2 و4. الدرجة السابعة هي النغمة القائدة (Leading Tone) وتصعد إلى التونيك (Tonic)، وسابعة الأكورد (Chord Seventh) وهي الدرجة الرابعة تنزل إلى ♭3 — لذلك يتحرك هذا الأكورد إلى التونيك (i)، لا إلى المسيطر.`,
   en:`In ${k.en}: scale degrees 5, 7, 2 and 4. Degree 7 is the leading tone and rises to the tonic, while the chord seventh, degree 4, falls to ♭3 — so this chord moves to the tonic (i), not to the dominant.`,
   he:`ב${k.he}: הדרגות 5, 7, 2 ו־4. הדרגה השביעית היא הצליל המוביל (Leading Tone) והיא עולה לטוניקה (Tonic), וספטימת האקורד (Chord Seventh), הדרגה הרביעית, יורדת ל־♭3 — לכן האקורד הזה עובר לטוניקה (i), לא לדומיננטה.`})}};
function degreeTones(key,spec){
 const start=LETTER_ORDER.indexOf(key.tonic);
 return spec.map(([degree,semi])=>spellTone(
  LETTER_ORDER[(start+degree-1)%7],key.midi+semi));}
function makeContextChordQuestion(rng,avoid){
 let fnId=pick(rng,Object.keys(CHORD_FUNCTIONS)),key=pick(rng,CHORD_KEYS);
 for(let i=0;i<8&&avoid===key.tonic+fnId;i++){
  fnId=pick(rng,Object.keys(CHORD_FUNCTIONS));key=pick(rng,CHORD_KEYS);}
 const fn=CHORD_FUNCTIONS[fnId];
 const spelledNotes=degreeTones(key,fn.tones);
 const resolutionNotes=degreeTones(key,fn.resolution);
 const others=shuffle(rng,Object.keys(CHORD_FUNCTIONS).filter(id=>id!==fnId)).slice(0,3);
 const choices=shuffle(rng,[fnId,...others].map(id=>({id,
  ar:CHORD_FUNCTIONS[id].label.ar,en:CHORD_FUNCTIONS[id].label.en,
  he:CHORD_FUNCTIONS[id].label.he})));
 const spell=spellingWhy(spelledNotes,true),base=fn.why(key);
 return{id:`chord-${Date.now()}-${++qCounter}`,game:"guess_chord",
  difficulty:"advanced",level:5,root:key.tonic,quality:fnId,inversion:0,
  notes:spelledNotes.map(t=>t.midi),spelledNotes,bass:spelledNotes[0].name,
  keyFlats:key.flats,roman:fn.roman,
  resolution:{notes:resolutionNotes.map(t=>t.midi),
   spelledNotes:resolutionNotes,roman:fn.resolutionRoman},
  context:{ar:`نحن في ${key.ar}. دليل السلّم (Key Signature) مكتوب في أول المدرج (Staff). اسمعوا الأكورد (Chord) والأكورد الذي يتحرك إليه عادةً، ثم احزروا وظيفته.`,
   en:`We are in ${key.en}. The key signature is written at the start of the staff. Hear the chord and the chord it normally moves to, then guess its function.`,
   he:`אנחנו ב${key.he}. סימן הסולם (Key Signature) כתוב בתחילת החמשה (Staff). האזינו לאקורד (Chord) ולאקורד שאליו הוא עובר בדרך כלל, ואז נחשו את תפקידו.`},
  choices,answerId:fnId,
  answer:{ar:fn.label.ar,en:fn.label.en,he:fn.label.he},
  why:{ar:`${base.ar} ${spell.ar}`,en:`${base.en} ${spell.en}`,he:`${base.he} ${spell.he}`}};}
const CHORD_ROOTS={1:["C","F","G"],2:["C","D","E","F","G","A"],3:["C","D","F","G","A"],4:["C","D","F","G"]};
const CHORD_POOL={1:["major","minor"],2:["major","minor","diminished","augmented"],
 3:["major","minor"],4:["dom7","maj7","min7","halfdim7"]};
export function makeChordQuestion(level=1,rng=Math.random,avoid=null){
 const lv=Math.min(5,Math.max(1,level));
 if(lv===5)return makeContextChordQuestion(rng,avoid);
 let quality=pick(rng,CHORD_POOL[lv]),rootId=pick(rng,CHORD_ROOTS[lv]);
 for(let i=0;i<8&&avoid===rootId+quality;i++){quality=pick(rng,CHORD_POOL[lv]);rootId=pick(rng,CHORD_ROOTS[lv]);}
 const root=NOTES.find(n=>n.id===rootId),q=CHORD_QUALITIES[quality];
 const inversion=lv===3?Math.floor(rng()*3):0;
 const rootTones=spellChordNotes(rootId,60+root.semitone,q.steps);
 let upper=inversion
  ?[...rootTones.slice(inversion),
    ...rootTones.slice(0,inversion).map(t=>spellTone(t.letter,t.midi+12))]
  :rootTones;
 if(upper[upper.length-1].midi>79)
  upper=upper.map(t=>spellTone(t.letter,t.midi-12));
 // Piano voicing: the bass note (root, or the inversion bass) sounds
 // an octave below in the bass clef; the chord itself sits in treble.
 const bassTone=spellTone(upper[0].letter,upper[0].midi-12);
 const spelledNotes=[bassTone,...upper];
 const INV={ar:["","الانقلاب الأول (1st Inversion)","الانقلاب الثاني (2nd Inversion)"],en:["","1st inversion","2nd inversion"],he:["","היפוך ראשון (1st Inversion)","היפוך שני (2nd Inversion)"]};
 const label=lang=>`${root[lang]||root.en} ${q[lang]||q.en}`+(inversion?` — ${INV[lang]?INV[lang][inversion]:INV.en[inversion]}`:"");
 const choicesSet=new Set([rootId+quality+inversion]);
 const choices=[{id:rootId+quality+inversion,ar:label("ar"),en:label("en"),he:label("he")}];
 while(choices.length<4){
  const cq=pick(rng,CHORD_POOL[lv]),cr=pick(rng,CHORD_ROOTS[lv]),ci=lv===3?Math.floor(rng()*3):0;
  const id=cr+cq+ci;if(choicesSet.has(id))continue;choicesSet.add(id);
  const r2=NOTES.find(n=>n.id===cr),q2=CHORD_QUALITIES[cq];
  const lab=lang=>`${r2[lang]||r2.en} ${q2[lang]||q2.en}`+(ci?` — ${INV[lang]?INV[lang][ci]:INV.en[ci]}`:"");
  choices.push({id,ar:lab("ar"),en:lab("en"),he:lab("he")});}
 const spell=spellingWhy(rootTones);
 const invWhy=inversion===1
  ?{ar:" الباس (Bass) هو الثالثة (Third)، لذلك هذا الانقلاب الأول (1st Inversion).",
    en:" The bass is the third, so this is first inversion.",
    he:" הבס (Bass) הוא הטרצה (Third), לכן זה היפוך ראשון (1st Inversion)."}
  :inversion===2
  ?{ar:" الباس (Bass) هو الخامسة (Fifth)، لذلك هذا الانقلاب الثاني (2nd Inversion).",
    en:" The bass is the fifth, so this is second inversion.",
    he:" הבס (Bass) הוא הקווינטה (Fifth), לכן זה היפוך שני (2nd Inversion)."}
  :{ar:"",en:"",he:""};
 return{id:`chord-${Date.now()}-${++qCounter}`,game:"guess_chord",
  difficulty:lv<=2?"beginner":"medium",level:lv,
  root:rootId,quality,inversion,
  notes:spelledNotes.map(t=>t.midi),spelledNotes,bass:bassTone.name,
  keyFlats:0,roman:null,resolution:null,context:CHORD_CONTEXT[lv],
  choices:shuffle(rng,choices),answerId:rootId+quality+inversion,
  answer:{ar:label("ar"),en:label("en"),he:label("he")},
  why:{ar:`${q.why.ar}${invWhy.ar} ${spell.ar}`,
       en:`${q.why.en}${invWhy.en} ${spell.en}`,
       he:`${q.why.he}${invWhy.he} ${spell.he}`}};}
