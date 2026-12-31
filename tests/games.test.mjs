import test from "node:test";import assert from "node:assert/strict";
import {NOTES,noteFreq,DIFFICULTIES,makeNoteQuestion,makeScaleQuestion,
 scaleStepPattern,scaleFreqs,awardFor,applyAnswer,emptyGuestProgress,
 levelForXp,ISLANDS,RUNNER_STAGES,makeRunnerRun,stepRunner,applyRunnerRun,
 runnerStageUnlocked,runnerAward,COMPOSER_EXCERPTS,makeComposerQuestion,
 LOGIC_QUESTIONS,makeLogicQuestion,midiFreq,BADGES,SFX_CUES,SFX_NAMES} from "../js/games-logic.mjs";
import {readFileSync} from "node:fs";
const rng=seed=>()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};

test("notes دو ري مي فا صول لا سي with correct frequencies",()=>{
 assert.deepEqual(NOTES.map(n=>n.ar),["دو (Do / C)","ري (Re / D)","مي (Mi / E)","فا (Fa / F)","صول (Sol / G)","لا (La / A)","سي (Si / B)"]);
 assert.ok(Math.abs(noteFreq("A")-440)<0.01);
 assert.ok(Math.abs(noteFreq("C")-261.63)<0.1);
 assert.ok(noteFreq("B")>noteFreq("C"));});
test("note detective difficulty: choices + reference tone rules",()=>{
 const b=makeNoteQuestion("beginner",rng(7));
 assert.equal(b.choices.length,3);assert.equal(b.reference,"C");
 assert.ok(b.choices.includes(b.target));
 const m=makeNoteQuestion("medium",rng(7));
 assert.equal(m.choices.length,7);assert.equal(m.reference,"C");
 const a=makeNoteQuestion("advanced",rng(7));
 assert.equal(a.choices.length,7);assert.equal(a.reference,null); // absolute
 assert.throws(()=>makeNoteQuestion("impossible"),/invalid_difficulty/);});
test("scale explorer: major/minor patterns and questions",()=>{
 assert.deepEqual(scaleStepPattern("major"),["W","W","H","W","W","W","H"]);
 assert.deepEqual(scaleStepPattern("minor"),["W","H","W","W","H","W","W"]);
 const f=scaleFreqs("C","major");assert.equal(f.length,8);
 assert.ok(Math.abs(f[7]/f[0]-2)<0.001); // octave
 const q=makeScaleQuestion("recognize","beginner",rng(3));
 assert.deepEqual(q.choices,["major","minor"]);
 const qb=makeScaleQuestion("build","medium",rng(3));
 assert.equal(qb.steps,8);assert.ok(["major","minor"].includes(qb.answerKind));});
test("awards fixed by difficulty; wrong answer earns nothing",()=>{
 assert.deepEqual(awardFor({difficulty:"beginner"},true),{coins:5,xp:10});
 assert.deepEqual(awardFor({difficulty:"advanced"},true),{coins:20,xp:40});
 assert.deepEqual(awardFor({difficulty:"advanced"},false),{coins:0,xp:0});});
test("guest progress: XP/coins/badges, idempotent per question (no double pay)",()=>{
 let p=emptyGuestProgress();assert.equal(p.guest,true);
 const q=makeNoteQuestion("beginner",rng(11));
 const r1=applyAnswer(p,q,true);p=r1.progress;
 assert.equal(p.coins,5);assert.equal(p.xp,10);assert.equal(p.correct,1);
 assert.ok(r1.newBadges.includes("first_steps"));
 const r2=applyAnswer(p,q,true); // repeat/replay same question
 assert.equal(r2.duplicate,true);assert.equal(r2.progress.coins,5);
 assert.equal(r2.progress.xp,10);assert.equal(r2.progress.answered,1);
 const q2=makeScaleQuestion("recognize","medium",rng(5));
 const r3=applyAnswer(p,q2,false);
 assert.equal(r3.progress.coins,5);assert.equal(r3.progress.answered,2);
 assert.equal(levelForXp(0),1);assert.ok(levelForXp(400)>=3);});
test("world map: 10 playable islands, none locked",()=>{
 assert.deepEqual(ISLANDS.filter(i=>i.playable).map(i=>i.id),
  ["note_detective","scale_explorer","note_runner",
   "composer_detective","music_logic","rhythm_quest","interval_lab",
   "piano_adventure","melodic_memory","guess_chord"]);
 assert.equal(ISLANDS.filter(i=>!i.playable).length,0);});
test("note runner: lanes, collect notes, jump rests, hearts, finish",()=>{
 let run=makeRunnerRun(0,rng(4));
 run.entities=[{at:10,lane:0,kind:"note",note:"C",taken:false},
  {at:30,lane:0,kind:"rest",note:"C",taken:false},
  {at:50,lane:1,kind:"note",note:"E",taken:false}];
 let r=stepRunner(run,null,12);run=r.run;
 assert.equal(run.notes,1);assert.equal(r.events[0].type,"note");
 r=stepRunner(run,"jump",20);run=r.run; // airborne over the rest
 assert.equal(run.hearts,3);
 r=stepRunner(run,"right",25);run=r.run;
 assert.equal(run.lane,1);assert.equal(run.notes,2);
 // grounded hit loses a heart; three hits fail the run
 run.entities=[{at:run.distance+5,lane:1,kind:"rest",note:"C",taken:false}];
 run.airborne=0;r=stepRunner(run,null,10);run=r.run;
 assert.equal(run.hearts,2);
 run.hearts=1;run.entities=[{at:run.distance+5,lane:1,kind:"rest",note:"C",taken:false}];
 r=stepRunner(run,null,10);assert.equal(r.run.failed,true);
 assert.deepEqual(runnerAward(r.run),{coins:0,xp:0});});
test("note runner quest: stage unlocks, idempotent award, badges",()=>{
 let p=emptyGuestProgress();
 assert.equal(runnerStageUnlocked(p,0),true);
 assert.equal(runnerStageUnlocked(p,1),false);
 let run=makeRunnerRun(0,rng(9));run.distance=run.goal-1;run.notes=4;
 run=stepRunner(run,null,5).run;assert.equal(run.finished,true);
 const r1=applyRunnerRun(p,run);p=r1.progress;
 assert.ok(r1.award.coins>=15);assert.ok(p.coins===r1.award.coins);
 assert.ok(r1.newBadges.includes("note_runner"));
 assert.equal(runnerStageUnlocked(p,1),true);
 const r2=applyRunnerRun(p,run);assert.equal(r2.duplicate,true);
 assert.equal(r2.progress.coins,p.coins); // never pays twice
 assert.equal(RUNNER_STAGES.length,3);});
test("runner UI: canvas, swipe/keys, original branding only",()=>{
 const html=readFileSync(new URL("../games.html",import.meta.url),"utf8");
 const js=readFileSync(new URL("../js/games.js",import.meta.url),"utf8");
 assert.match(html,/id="runnerCanvas"/);assert.match(html,/عدّاء النغمات/);
 assert.match(js,/touchstart/);assert.match(js,/ArrowLeft/);
 assert.doesNotMatch(html+js,/runescape|temple run/i);});
test("games page: bilingual RTL, guest-local label, no static Bit/booking",()=>{
 const html=readFileSync(new URL("../games.html",import.meta.url),"utf8");
 const js=readFileSync(new URL("../js/games.js",import.meta.url),"utf8");
 assert.match(html,/dir="rtl"/);assert.match(html,/وضع الضيف/);
 assert.match(html,/محفوظ على هذا الجهاز فقط/);
 assert.doesNotMatch(html,/bitpay|create_registration/);
 assert.match(js,/AudioContext/); // synthesized, no recordings
 assert.doesNotMatch(js,/\.mp3|\.wav|new Audio\(/);
 assert.match(js,/localStorage/);});
test("server ledger migration: RLS + idempotent awards, amounts server-side",()=>{
 const sql=readFileSync(new URL(
  "../supabase/migrations/202612200004_game_progress.sql",import.meta.url),"utf8");
 assert.match(sql,/unique\(user_id,idempotency_key\)/);
 assert.match(sql,/enable row level security/);
 assert.match(sql,/award_game_answer/);
 assert.match(sql,/on conflict\(user_id,idempotency_key\) do nothing/);});

test("composer detective: public-domain excerpts, choices, hints, facts",()=>{
 assert.ok(COMPOSER_EXCERPTS.length>=8);
 for(const e of COMPOSER_EXCERPTS){
  assert.ok(e.notes.length>=8);assert.ok(e.hint.ar&&e.fact.en&&e.era.ar);
  for(const [midi,beats] of e.notes){
   assert.ok(midi>=55&&midi<=90);assert.ok(beats>0);}}
 assert.ok(Math.abs(midiFreq(69)-440)<0.01);
 const b=makeComposerQuestion("beginner",rng(21));
 assert.equal(b.game,"composer_detective");assert.equal(b.choices.length,3);
 assert.ok(b.choices.some(c=>c.id===b.target));assert.ok(b.hint);
 assert.ok(["composer","piece"].includes(b.ask));
 const a=makeComposerQuestion("advanced",rng(21));
 assert.equal(a.ask,"composer_piece");assert.equal(a.choices.length,4);
 assert.equal(a.hint,null); // advanced: no hint
 assert.ok(a.answer.ar.includes("—"));
 // award + badge + idempotency through applyAnswer
 let p=emptyGuestProgress();
 for(let i=0;i<5;i++){const q=makeComposerQuestion("medium",rng(30+i));
  p=applyAnswer(p,q,true).progress;}
 assert.equal(p.byGame.composer_detective,5);
 assert.ok(p.badges.includes("composer_detective"));});
test("music logic challenges: symbols/instruments/eras/next-note logic",()=>{
 const cats=new Set(LOGIC_QUESTIONS.map(q=>q.cat));
 for(const c of ["symbols","instruments","eras","logic"])assert.ok(cats.has(c));
 for(const q of LOGIC_QUESTIONS){
  assert.ok(q.ar&&q.en&&q.why.ar);assert.ok(q.choices[q.answer]);}
 const q=makeLogicQuestion("beginner",rng(41));
 assert.equal(q.game,"music_logic");
 assert.ok(q.choices.some(c=>c.id===q.answerId));
 assert.ok(q.prompt.ar&&q.why.en);
 // advanced generated next-note sequences are logically correct
 let sawSeq=false;
 for(let i=0;i<40&&!sawSeq;i++){
  const s=makeLogicQuestion("advanced",rng(100+i));
  if(s.cat==="next_note"){sawSeq=true;
   const ans=s.choices.find(c=>c.id===s.answerId);
   assert.ok(ans);assert.match(s.prompt.en,/Complete the sequence/);}}
 assert.ok(sawSeq);
 let p=emptyGuestProgress();
 for(let i=0;i<5;i++)p=applyAnswer(p,makeLogicQuestion("medium",rng(50+i)),true).progress;
 assert.ok(p.badges.includes("logic_star"));});
test("composer/logic UI: hint button, synthesized excerpts, no recordings",()=>{
 const html=readFileSync(new URL("../games.html",import.meta.url),"utf8");
 const js=readFileSync(new URL("../js/games.js",import.meta.url),"utf8");
 assert.match(html,/id="hintBtn"/);assert.match(html,/محقق الملحنين/);
 assert.match(js,/makeComposerQuestion/);assert.match(js,/makeLogicQuestion/);
 assert.match(js,/midiFreq/);
 assert.doesNotMatch(js,/\.mp3|\.wav|new Audio\(/);});

import {INTERVALS,makeIntervalQuestion,makeRhythmQuestion,scoreRhythmTaps,
 makePianoQuestion,pianoKeyMidi,makeMemoryQuestion,dailyChallenge,
 starsForMastery,levelProgress} from "../js/games-logic.mjs";
test("world expansion: ten islands all playable, new badges",()=>{
 assert.equal(ISLANDS.length,10);assert.ok(ISLANDS.every(i=>i.playable));
 for(const id of ["rhythm_star","interval_star","piano_star","memory_star","combo_5","explorer"])
  assert.ok(BADGES.some(b=>b.id===id),id);});
test("interval lab: choices unique, answer present, range sane",()=>{
 for(const d of ["beginner","medium","advanced"]){
  const q=makeIntervalQuestion(d,rng(7));
  assert.ok(q.choices.some(c=>c.id===q.answerId));
  assert.equal(new Set(q.choices.map(c=>c.id)).size,q.choices.length);
  assert.equal(Math.abs(q.targetMidi-q.rootMidi),q.semitones);}});
test("rhythm quest: perfect taps 3 stars, empty taps fail kindly",()=>{
 const q=makeRhythmQuestion("beginner",rng(3));
 const perfect=scoreRhythmTaps(q,q.offsetsMs);
 assert.equal(perfect.stars,3);assert.ok(perfect.passed);
 const none=scoreRhythmTaps(q,[]);assert.equal(none.stars,0);assert.ok(!none.passed);
 const sloppy=scoreRhythmTaps(q,q.offsetsMs.map(o=>o+120));
 assert.ok(sloppy.passed);});
test("piano adventure + memory: sequences valid, decoys differ",()=>{
 const p=makePianoQuestion("advanced",rng(5));
 assert.equal(p.sequence.length,7);
 assert.ok(p.sequence.every(k=>pianoKeyMidi(k)>=60&&pianoKeyMidi(k)<=72));
 const m=makeMemoryQuestion("medium",rng(9));
 assert.equal(m.options.length,3);
 assert.deepEqual(m.options[m.answerIndex],m.target);
 assert.equal(new Set(m.options.map(o=>o.join(","))).size,3);});
test("daily challenge deterministic; mastery stars; level progress",()=>{
 assert.deepEqual(dailyChallenge("2026-12-21"),dailyChallenge("2026-12-21"));
 assert.equal(starsForMastery(0),0);assert.equal(starsForMastery(3),1);
 assert.equal(starsForMastery(10),2);assert.equal(starsForMastery(25),3);
 const lp=levelProgress(150);assert.equal(lp.level,2);assert.ok(lp.ratio>0&&lp.ratio<1);});
test("combo: streak builds, bonus at five, wrong resets without penalty",()=>{
 let prog=emptyGuestProgress();
 for(let i=0;i<5;i++){const q=makeNoteQuestion("beginner",rng(i+1));
  const r=applyAnswer(prog,q,true);prog=r.progress;
  if(i===4)assert.equal(r.award.coins,15);} // 5 base + 10 combo
 assert.equal(prog.bestStreak,5);
 assert.ok(prog.badges.includes("combo_5"));
 const q=makeNoteQuestion("beginner",rng(99));
 prog=applyAnswer(prog,q,false).progress;
 assert.equal(prog.streak,0);assert.ok(prog.coins>0);});

test("SFX cues: original synthesized, gentle consistent gain, short envelopes",()=>{
 assert.deepEqual([...SFX_NAMES].sort(),
  ["checkpoint","coin","correct","gate","gentleWrong","jump","land","levelComplete"]);
 for(const cue of Object.values(SFX_CUES)){
  assert.ok(cue.gain>0&&cue.gain<=0.12,"no harsh/loud cue");
  assert.ok(cue.dur<=0.7&&cue.step<=0.14,"short envelope, no clutter");
  assert.ok(cue.notes.every(m=>m>=55&&m<=96));}
 // wrong feedback descends gently, never a low buzzer
 assert.ok(SFX_CUES.gentleWrong.notes[1]<SFX_CUES.gentleWrong.notes[0]);
 assert.ok(Math.min(...SFX_CUES.gentleWrong.notes)>=60);
 const js=readFileSync(new URL("../js/games.js",import.meta.url),"utf8");
 const html=readFileSync(new URL("../games.html",import.meta.url),"utf8");
 assert.match(html,/id="sfxVol"/);
 assert.match(js,/sally-game-audio-v1/); // separate persisted prefs
 assert.match(js,/earPromptUntil/);     // suppressed under ear prompts
 assert.doesNotMatch(js,/tone\(160/);   // old harsh hit buzz removed
});