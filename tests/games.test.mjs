import test from "node:test";import assert from "node:assert/strict";
import {NOTES,noteFreq,DIFFICULTIES,makeNoteQuestion,makeScaleQuestion,
 scaleStepPattern,scaleFreqs,awardFor,applyAnswer,emptyGuestProgress,
 levelForXp,ISLANDS,RUNNER_STAGES,makeRunnerRun,stepRunner,applyRunnerRun,
 runnerStageUnlocked,runnerAward} from "../js/games-logic.mjs";
import {readFileSync} from "node:fs";
const rng=seed=>()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};

test("notes دو ري مي فا صول لا سي with correct frequencies",()=>{
 assert.deepEqual(NOTES.map(n=>n.ar),["دو","ري","مي","فا","صول","لا","سي"]);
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
test("world map: 3 playable islands incl. Note Runner, 3 locked",()=>{
 assert.deepEqual(ISLANDS.filter(i=>i.playable).map(i=>i.id),
  ["note_detective","scale_explorer","note_runner"]);
 assert.equal(ISLANDS.filter(i=>!i.playable).length,3);});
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
