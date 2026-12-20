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
 {id:"quest_complete",ar:"بطل المغامرة",en:"Quest Champion",test:p=>(p.runner?.completed||[]).length>=3},
 {id:"composer_detective",ar:"محقق الملحنين",en:"Composer Detective",test:p=>(p.byGame.composer_detective||0)>=5},
 {id:"logic_star",ar:"نجم المنطق الموسيقي",en:"Music Logic Star",test:p=>(p.byGame.music_logic||0)>=5}];

export function emptyGuestProgress(){
 return {guest:true,xp:0,coins:0,correct:0,answered:0,
  byGame:{note_detective:0,scale_explorer:0,note_runner:0,composer_detective:0,music_logic:0},badges:[],awardedIds:[],runner:{completed:[],bestNotes:0},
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
 {id:"composer_detective",ar:"محقق الملحنين",en:"Composer Detective",playable:true},
 {id:"music_logic",ar:"تحديات المنطق الموسيقي",en:"Music Logic Challenges",playable:true},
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

// --- Composer Detective + logical music challenges (Sally, 2026-12-20) ---
// Short famous melodies by long-dead composers (public-domain works),
// rendered ONLY as original synthesized tones in the browser — no
// recordings, no sampled audio. Students guess composer / piece from
// choices, with hints and a fun fact after answering.
export const midiFreq=midi=>440*Math.pow(2,(midi-69)/12);
export const COMPOSER_EXCERPTS=[
 {id:"ode_to_joy",composer:{ar:"بيتهوفن",en:"Beethoven"},
  piece:{ar:"نشيد الفرح (السمفونية التاسعة)",en:"Ode to Joy (Symphony No. 9)"},
  era:{ar:"العصر الكلاسيكي/الرومانسي المبكر",en:"Classical / early Romantic"},
  hint:{ar:"ملحن ألماني فقد سمعه تدريجيًا وكتبها في آخر سمفونياته.",
        en:"A German composer who gradually lost his hearing; from his last symphony."},
  fact:{ar:"بيتهوفن كتب السمفونية التاسعة وهو شبه أصم تمامًا!",
        en:"Beethoven wrote the Ninth Symphony while almost completely deaf!"},
  notes:[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],
         [60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2]]},
 {id:"fur_elise",composer:{ar:"بيتهوفن",en:"Beethoven"},
  piece:{ar:"من أجل إليز",en:"Für Elise"},
  era:{ar:"العصر الكلاسيكي/الرومانسي المبكر",en:"Classical / early Romantic"},
  hint:{ar:"تبدأ بتناوب نغمتين متقاربتين جدًا على البيانو.",
        en:"It opens with two very close notes alternating on the piano."},
  fact:{ar:"نُشرت «من أجل إليز» بعد وفاة بيتهوفن بأكثر من أربعين سنة.",
        en:"Für Elise was published more than 40 years after Beethoven died."},
  notes:[[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],
         [69,1],[60,.5],[64,.5],[69,.5],[71,1],[64,.5],[68,.5],[71,.5],[72,1]]},
 {id:"eine_kleine",composer:{ar:"موتسارت",en:"Mozart"},
  piece:{ar:"موسيقى ليلية صغيرة",en:"Eine kleine Nachtmusik"},
  era:{ar:"العصر الكلاسيكي",en:"Classical era"},
  hint:{ar:"طفل معجزة من النمسا كتب موسيقى مشرقة وخفيفة.",
        en:"A child prodigy from Austria who wrote bright, light music."},
  fact:{ar:"موتسارت بدأ التأليف وهو بعمر خمس سنوات تقريبًا!",
        en:"Mozart started composing at about five years old!"},
  notes:[[79,1],[74,.5],[79,.5],[74,.5],[79,.5],[83,1],[86,2],
         [84,1],[83,.5],[81,.5],[79,.5],[76,.5],[78,1],[74,2]]},
 {id:"minuet_g",composer:{ar:"كريستيان بيتزولد",en:"Christian Petzold"},
  piece:{ar:"مينويت في صول الكبير",en:"Minuet in G major"},
  era:{ar:"عصر الباروك",en:"Baroque era"},
  hint:{ar:"قطعة مشهورة من دفتر آنا ماغدالينا باخ، لكن ملحّنها ليس باخ نفسه.",
        en:"A famous piece from Anna Magdalena Bach's notebook — but not by Bach himself."},
  fact:{ar:"مينويت في صول الكبير (BWV Anh. 114) من تأليف كريستيان بيتزولد، وحُفظت في دفتر آنا ماغدالينا باخ.",
        en:"Minuet in G major (BWV Anh. 114) was composed by Christian Petzold and preserved in Anna Magdalena Bach's notebook."},
  notes:[[74,1],[67,.5],[69,.5],[71,.5],[72,.5],[74,1],[67,1],[67,1],
         [76,1],[72,.5],[74,.5],[76,.5],[78,.5],[79,1],[67,1],[67,1]]},
 {id:"canon",composer:{ar:"باخيلبل",en:"Pachelbel"},
  piece:{ar:"كانون في ري الكبير",en:"Canon in D major"},
  era:{ar:"عصر الباروك",en:"Baroque era"},
  hint:{ar:"لحن هادئ يمشي خطوة خطوة إلى الأسفل، يُعزف كثيرًا في الأعراس.",
        en:"A calm melody stepping downwards, often played at weddings."},
  fact:{ar:"في الكانون، تعزف الآلات اللحن نفسه لكن كل واحدة تبدأ بعد الأخرى.",
        en:"In a canon, instruments play the same melody, each starting after the last."},
  notes:[[78,2],[76,2],[74,2],[73,2],[71,2],[69,2],[71,2],[73,2]]},
 {id:"spring",composer:{ar:"فيفالدي",en:"Vivaldi"},
  piece:{ar:"الربيع (الفصول الأربعة)",en:"Spring (The Four Seasons)"},
  era:{ar:"عصر الباروك",en:"Baroque era"},
  hint:{ar:"ملحن إيطالي كتب موسيقى تصف الفصول والطيور والجداول.",
        en:"An Italian composer who painted seasons, birds and streams in music."},
  fact:{ar:"فيفالدي كان يُلقَّب بـ«الكاهن الأحمر» بسبب لون شعره.",
        en:"Vivaldi was nicknamed 'the Red Priest' because of his hair."},
  notes:[[76,1],[71,.5],[76,.5],[71,.5],[76,.5],[80,1],[83,1],
         [81,.5],[80,.5],[81,.5],[83,.5],[81,1],[80,2]]},
 {id:"brahms_lullaby",composer:{ar:"برامز",en:"Brahms"},
  piece:{ar:"تهويدة برامز",en:"Brahms' Lullaby"},
  era:{ar:"العصر الرومانسي",en:"Romantic era"},
  hint:{ar:"لحن نوم هادئ يعرفه الأطفال في كل العالم.",
        en:"A gentle bedtime tune children all over the world know."},
  fact:{ar:"كتب برامز هذه التهويدة هدية لصديق بمناسبة مولود جديد.",
        en:"Brahms wrote this lullaby as a gift for a friend's new baby."},
  notes:[[64,1],[67,1],[67,2],[64,1],[67,1],[67,2],
         [64,1],[67,1],[72,1],[71,1],[69,1],[69,1],[67,2]]},
 {id:"swan_lake",composer:{ar:"تشايكوفسكي",en:"Tchaikovsky"},
  piece:{ar:"بحيرة البجع",en:"Swan Lake"},
  era:{ar:"العصر الرومانسي",en:"Romantic era"},
  hint:{ar:"ملحن روسي كتب باليهات مشهورة عن البجع وكسارة البندق.",
        en:"A Russian composer of famous ballets about swans and a nutcracker."},
  fact:{ar:"تشايكوفسكي كتب أيضًا موسيقى باليه «كسارة البندق» لعيد الميلاد.",
        en:"Tchaikovsky also wrote the Christmas ballet The Nutcracker."},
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
                          en:`${e.composer.en} — ${e.piece.en}`};
 const pool=COMPOSER_EXCERPTS.filter(e=>label(e).en!==label(target).en);
 const count=difficulty==="beginner"?3:4;
 const others=shuffle(rng,pool).slice(0,count-1);
 const choices=shuffle(rng,[target,...others])
  .map(e=>({id:e.id,ar:label(e).ar,en:label(e).en}));
 return {id:`composer-${Date.now()}-${++qCounter}`,game:"composer_detective",
  difficulty,ask,target:target.id,choices,
  hint:difficulty==="advanced"?null:target.hint, // advanced: no hint
  fact:target.fact,era:target.era,notes:target.notes,
  answer:{ar:label(target).ar,en:label(target).en}};}

// Logical music challenges: symbols, instruments, eras, next-note logic.
export const LOGIC_QUESTIONS=[
 {cat:"symbols",ar:"ماذا يعني رمز ♩ في الموسيقى؟",en:"What does the symbol ♩ mean?",
  choices:[{ar:"نغمة ربع (كروش)",en:"A quarter note"},{ar:"سكتة",en:"A rest"},
           {ar:"مفتاح صول",en:"Treble clef"}],answer:0,
  why:{ar:"النغمة الربع تدوم نبضة واحدة في ميزان 4/4.",
       en:"A quarter note lasts one beat in 4/4 time."}},
 {cat:"symbols",ar:"ماذا يعني رمز 𝄞؟",en:"What does the symbol 𝄞 mean?",
  choices:[{ar:"مفتاح فا",en:"Bass clef"},{ar:"مفتاح صول",en:"Treble clef"},
           {ar:"علامة تكرار",en:"Repeat sign"}],answer:1,
  why:{ar:"مفتاح صول يدل على النغمات العالية، ويُستخدم لليد اليمنى غالبًا.",
       en:"The treble clef shows higher notes, usually for the right hand."}},
 {cat:"symbols",ar:"كم نبضة تدوم النغمة الكاملة 𝅝 في ميزان 4/4؟",
  en:"How many beats does a whole note 𝅝 last in 4/4?",
  choices:[{ar:"نبضتان",en:"2 beats"},{ar:"أربع نبضات",en:"4 beats"},
           {ar:"نبضة واحدة",en:"1 beat"}],answer:1,
  why:{ar:"النغمة الكاملة تملأ مازورة 4/4 كاملة: أربع نبضات.",
       en:"A whole note fills a whole 4/4 bar: four beats."}},
 {cat:"symbols",ar:"ماذا تعني علامة ♯ قبل النغمة؟",
  en:"What does a ♯ sign before a note mean?",
  choices:[{ar:"اخفضها نصف درجة",en:"Lower it a semitone"},
           {ar:"ارفعها نصف درجة",en:"Raise it a semitone"},
           {ar:"اعزفها بسرعة",en:"Play it faster"}],answer:1,
  why:{ar:"الدييز ♯ يرفع النغمة نصف درجة، مثل فا♯.",
       en:"A sharp ♯ raises the note by a semitone, like F♯."}},
 {cat:"instruments",ar:"إلى أي عائلة ينتمي الكمان؟",
  en:"Which family does the violin belong to?",
  choices:[{ar:"النفخ الخشبي",en:"Woodwind"},{ar:"الوتريات",en:"Strings"},
           {ar:"الإيقاع",en:"Percussion"}],answer:1,
  why:{ar:"الكمان آلة وترية يُعزف عليها بالقوس.",
       en:"The violin is a string instrument played with a bow."}},
 {cat:"instruments",ar:"أي آلة تُسمى «ملك الآلات»؟",
  en:"Which instrument is called the 'king of instruments'?",
  choices:[{ar:"الأرغن",en:"The organ"},{ar:"الناي",en:"The flute"},
           {ar:"الطبل",en:"The drum"}],answer:0,
  why:{ar:"الأرغن ضخم وله أنابيب كثيرة وأصوات متنوعة جدًا.",
       en:"The organ is huge, with many pipes and a vast range of sounds."}},
 {cat:"instruments",ar:"كم عدد مفاتيح البيانو الحديث عادةً؟",
  en:"How many keys does a modern piano usually have?",
  choices:[{ar:"52 مفتاحًا",en:"52 keys"},{ar:"88 مفتاحًا",en:"88 keys"},
           {ar:"100 مفتاح",en:"100 keys"}],answer:1,
  why:{ar:"البيانو الحديث له 88 مفتاحًا: 52 أبيض و36 أسود.",
       en:"A modern piano has 88 keys: 52 white and 36 black."}},
 {cat:"instruments",ar:"أي آلة نفخ تُصنع غالبًا من النحاس ولها صمامات؟",
  en:"Which brass wind instrument has valves?",
  choices:[{ar:"البوق (الترومبيت)",en:"The trumpet"},
           {ar:"الكلارينيت",en:"The clarinet"},
           {ar:"الكمان",en:"The violin"}],answer:0,
  why:{ar:"الترومبيت آلة نحاسية، والصمامات تغيّر طول الأنبوب والنغمة.",
       en:"The trumpet is brass; its valves change the tube length and pitch."}},
 {cat:"eras",ar:"من هو ملحن عصر الباروك؟",
  en:"Who is a Baroque-era composer?",
  choices:[{ar:"باخ",en:"Bach"},{ar:"شوبان",en:"Chopin"},
           {ar:"ديبوسي",en:"Debussy"}],answer:0,
  why:{ar:"باخ (1685–1750) من أعظم ملحني عصر الباروك.",
       en:"Bach (1685–1750) is a great Baroque composer."}},
 {cat:"eras",ar:"في أي عصر عاش موتسارت؟",
  en:"In which era did Mozart live?",
  choices:[{ar:"الباروك",en:"Baroque"},{ar:"الكلاسيكي",en:"Classical"},
           {ar:"الرومانسي",en:"Romantic"}],answer:1,
  why:{ar:"موتسارت (1756–1791) رمز العصر الكلاسيكي.",
       en:"Mozart (1756–1791) is a symbol of the Classical era."}},
 {cat:"eras",ar:"شوبان مشهور بموسيقى أي آلة؟",
  en:"Chopin is famous for music for which instrument?",
  choices:[{ar:"الكمان",en:"Violin"},{ar:"البيانو",en:"Piano"},
           {ar:"الناي",en:"Flute"}],answer:1,
  why:{ar:"شوبان كتب معظم أعماله للبيانو وحده.",
       en:"Chopin wrote most of his works for solo piano."}},
 {cat:"logic",ar:"إذا كانت النغمة «دو» ثم «ري» ثم «مي»، فما النغمة التالية في السلم؟",
  en:"If the notes go Do, Re, Mi — what comes next in the scale?",
  choices:[{ar:"فا",en:"Fa"},{ar:"صول",en:"Sol"},{ar:"لا",en:"La"}],answer:0,
  why:{ar:"ترتيب السلم: دو ري مي فا صول لا سي دو.",
       en:"The scale goes Do Re Mi Fa Sol La Si Do."}},
 {cat:"logic",ar:"نغمة «صول» أعلى أم أوطى من نغمة «دو» في نفس الأوكتاف؟",
  en:"Is Sol higher or lower than Do in the same octave?",
  choices:[{ar:"أعلى",en:"Higher"},{ar:"أوطى",en:"Lower"},
           {ar:"نفس الارتفاع",en:"The same"}],answer:0,
  why:{ar:"صول تأتي بعد دو في السلم، فهي أعلى منها.",
       en:"Sol comes after Do in the scale, so it is higher."}},
 {cat:"logic",ar:"كم نغمة في السلم الموسيقي قبل أن يتكرر الاسم (أوكتاف)؟",
  en:"How many different note names before the name repeats (an octave)?",
  choices:[{ar:"خمس",en:"Five"},{ar:"سبع",en:"Seven"},{ar:"اثنتا عشرة",en:"Twelve"}],
  answer:1,
  why:{ar:"سبعة أسماء: دو ري مي فا صول لا سي، ثم دو من جديد.",
       en:"Seven names: Do Re Mi Fa Sol La Si, then Do again."}}];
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
   prompt:{ar:`أكملوا التسلسل: ${seq.map(n=>n.ar).join(" ← ")} ← ؟`,
           en:`Complete the sequence: ${seq.map(n=>n.en).join(" → ")} → ?`},
   choices:shuffle(rng,[next,...others]).map(n=>({id:n.id,ar:n.ar,en:n.en})),
   answerId:next.id,
   why:{ar:"النغمات تصعد درجة درجة في السلم الموسيقي.",
        en:"The notes climb step by step up the scale."}};}
 const q=pick(rng,LOGIC_QUESTIONS);
 const choices=q.choices.map((c,i)=>({id:String(i),ar:c.ar,en:c.en}));
 return {id:`logic-${Date.now()}-${++qCounter}`,game:"music_logic",
  difficulty,cat:q.cat,prompt:{ar:q.ar,en:q.en},
  choices:shuffle(rng,choices),answerId:String(q.answer),why:q.why};}
