import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makeNoteQuestion} from "../js/games-logic.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const rng=seed=>()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};

test("session mode: 5 questions, all quiz games, runner excluded",()=>{
 const js=read("js/games.js");
 assert.match(js,/const SESSION_TOTAL=5;/);
 // every non-runner island is dispatched through newQuestion/finish
 for(const g of ["note_detective","scale_explorer","composer_detective",
  "music_logic","interval_lab","rhythm_quest","piano_adventure","melodic_memory"])
  assert.ok(js.includes(`"${g}"`),g);
 assert.match(js,/id==="note_runner"\)\{currentGame=id;session=null;/);
 assert.match(js,/startSession\(\);newQuestion\(\);/);
 assert.match(js,/session\.answered>=SESSION_TOTAL\)session\.done=true/);
 assert.match(js,/id="sessionAgainBtn"/);
 assert.match(js,/role="progressbar"/);
 // session state is in-memory only: guest progress shape/key untouched
 assert.match(js,/const LS_KEY="sally-music-world-guest-v1";/);
 const slice=js.slice(js.indexOf("const SESSION_TOTAL"),js.indexOf("function startGame"));
 assert.doesNotMatch(slice,/localStorage|bitpay|loot|chat/i);
});

test("session UI is trilingual, English beside musical terms, virtual only",()=>{
 const js=read("js/games.js");
 for(const key of ["session:","sessionTitle:","sessionSummary:","sessionMsg:","playAgain:"])
  assert.equal(js.split(key).length-1,3,key); // ar + en + he
 for(const term of ["(Session)","(Virtual Coins)","(Music Stars)","(Musical Ear)"])
  assert.ok(js.split(term).length-1>=2,term); // Arabic + Hebrew glosses
 assert.match(js,/Play another session/);
 assert.match(js,/Virtual Coins/); // summary coins labelled virtual, never real
});

test("dynamic session UI is excluded from Listen exact-text narration",()=>{
 const js=read("js/games.js"),listen=read("js/listen.js");
 // listen.js collectText skips .harmony-feedback (dynamic feedback),
 // buttons and hidden nodes; the injected session bar carries that class
 assert.match(listen,/classList\.contains\("harmony-feedback"\)/);
 assert.match(listen,/BUTTON: 1/);
 assert.match(js,/sessionBar\.className="harmony-feedback games-session hidden"/);
 assert.match(js,/\$\("prompt"\)\.before\(sessionBar\)/); // JS-injected, no HTML change
});

test("audit fixes: one finish per question, rhythm/daily leaks closed",()=>{
 const js=read("js/games.js");
 assert.match(js,/if\(answered\|\|!currentGame\|\|!question\)return;/);
 assert.match(js,/stopPrompt\(\);answered=true/); // pinned by qa-2026-12-24
 assert.match(js,/function startRhythmTaps\(\)\{\n if\(answered\|\|rhythmRunning\)return;/); // aria-disabled start, no focus drop (2026-12-31)
 assert.match(js,/id="rhythmStartBtn" \$\{answered\?"disabled":""\}/);
 assert.match(js,/clearTimeout\(rhythmTimer\); \/\/ a pending rhythm score/);
 assert.match(js,/pendingDaily=null;startGame\(b\.dataset\.island\)/);
 assert.match(js,/\$\("hintBtn"\)\.classList\.add\("hidden"\);/);
});

// --- Behavioural run of js/games.js against a minimal DOM stub ---
const registry=new Set(),ids=new Map(),handlers={};
class El{
 constructor(tag="div"){this.tagName=tag.toUpperCase();this._parsed=[];
  this._innerHTML="";this.textContent="";this.value="";this.disabled=false;
  this.style={};this.dataset={};this.attrs={};this.options=[];this._id="";
  const s=this._classes=new Set();
  this.classList={add:(...c)=>c.forEach(x=>s.add(x)),
   remove:(...c)=>c.forEach(x=>s.delete(x)),contains:c=>s.has(c),
   toggle:(c,f)=>{const on=f===undefined?!s.has(c):!!f;on?s.add(c):s.delete(c);return on;}};}
 set id(v){this._id=v;if(v)ids.set(v,this);} get id(){return this._id;}
 set className(v){this._classes.clear();v.split(/\s+/).filter(Boolean).forEach(c=>this._classes.add(c));}
 get className(){return [...this._classes].join(" ");}
 set innerHTML(v){for(const el of this._parsed){registry.delete(el);
   if(el.id&&ids.get(el.id)===el)ids.delete(el.id);}
  this._parsed=[];this._innerHTML=v;
  for(const m of v.matchAll(/<(\w+)([^>]*)>/g)){
   const el=new El(m[1]),a=m[2];
   const id=a.match(/ id="([^"]*)"/);if(id)el.id=id[1];
   const cls=a.match(/ class="([^"]*)"/);if(cls)el.className=cls[1];
   for(const d of a.matchAll(/ data-([\w-]+)="([^"]*)"/g))
    el.dataset[d[1].replace(/-(\w)/g,(_,c)=>c.toUpperCase())]=d[2];
   if(el.id||Object.keys(el.dataset).length||el._classes.size){
    registry.add(el);this._parsed.push(el);}}}
 get innerHTML(){return this._innerHTML;}
 querySelectorAll(sel){return query(sel,this._parsed);}
 before(){} focus(){} scrollIntoView(){}
 setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return this.attrs[k]??null;}
 addEventListener(k,f){(this._l??={})[k]=f;}
}
function query(sel,pool){
 const parts=sel.split(",").map(s=>s.trim());
 return [...pool].filter(el=>parts.some(p=>{
  if(p.startsWith("."))return el._classes.has(p.slice(1));
  const d=p.match(/^\[data-([\w-]+)\]$/);
  if(d)return d[1].replace(/-(\w)/g,(_,c)=>c.toUpperCase()) in el.dataset;
  return el.tagName===p.toUpperCase();}));}
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,
 setItem:(k,v)=>store.set(k,String(v))};
globalThis.document={documentElement:{lang:"ar",dir:"rtl"},
 getElementById:id=>ids.get(id)??(()=>{const el=new El();el.id=id;return el;})(),
 createElement:tag=>new El(tag),
 querySelectorAll:sel=>query(sel,registry),
 addEventListener:(k,f)=>{handlers[k]=f;},
 dispatchEvent:()=>true};
const node=()=>({connect:()=>node()});
class FakeAudio{constructor(){this.currentTime=0;this.state="running";this.destination={};}
 resume(){}
 createGain(){return {gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},
  exponentialRampToValueAtTime(){}},connect:()=>node()};}
 createOscillator(){return {type:"",frequency:{value:0},connect:()=>node(),
  start(){},stop(){},disconnect(){}};}
 createDynamicsCompressor(){return {threshold:{value:0},ratio:{value:0},connect:()=>node()};}}
globalThis.window={AudioContext:FakeAudio};

test("session flow: progress, summary, play again, guest progress preserved",async()=>{
 await import("../js/games.js");
 const $=id=>document.getElementById(id);
 $("difficulty").value="beginner";$("scaleMode").value="recognize";
 const island=document.querySelectorAll("[data-island]")
  .find(b=>b.dataset.island==="note_detective");
 assert.ok(island,"note detective island rendered");
 let lastTarget=null;
 const answerCorrectly=seed=>{
  $("playBtn").onclick(); // listen gate: hear before answering
  Math.random=rng(seed);
  const target=makeNoteQuestion("beginner",rng(seed),lastTarget).target;lastTarget=target;
  const btn=document.querySelectorAll("[data-answer]")
   .find(b=>b.dataset.answer===target);
  assert.ok(btn,"choice for target "+target);btn.onclick();};
 const realRandom=Math.random;
 try{
  Math.random=rng(100);island.onclick(); // Q1, seeded like the replica
  assert.match($("sessionBar").innerHTML,/السؤال 1 من 5/);
  answerCorrectly(100);
  for(let q=2;q<=5;q++){
   Math.random=rng(99+q);$("nextBtn").onclick();
   assert.match($("sessionBar").innerHTML,new RegExp(`السؤال ${q} من 5`));
   answerCorrectly(99+q);
   if(q===2)assert.match($("sessionBar").innerHTML,/aria-valuenow="2"/);}
  // end summary: 5/5, beginner coins 5x5 + 10 combo bonus, 50 XP, virtual
  const bar=$("sessionBar").innerHTML;
  assert.match(bar,/انتهت الجولة \(Session\)/);
  assert.match(bar,/أجبتم عن 5 من 5/);
  assert.match(bar,/\+35 عملة افتراضية \(Virtual Coins\)/);
  assert.match(bar,/\+50 نقطة خبرة \(XP\)/);
  assert.match(bar,/★★★/);
  assert.ok($("nextBtn").classList.contains("hidden"),"next hidden at summary");
  let guest=JSON.parse(store.get("sally-music-world-guest-v1"));
  assert.equal(guest.answered,5);assert.equal(guest.correct,5);
  assert.equal(guest.coins,35);assert.equal(guest.xp,50);
  // play again: fresh session, guest progress keeps accumulating
  Math.random=rng(200);$("sessionAgainBtn").onclick();
  assert.match($("sessionBar").innerHTML,/السؤال 1 من 5/);
  answerCorrectly(200);
  guest=JSON.parse(store.get("sally-music-world-guest-v1"));
  assert.equal(guest.answered,6);assert.equal(guest.coins,40);assert.equal(guest.xp,60);
  // language switch re-renders the same session progress trilingually
  handlers["sally-lang"]({detail:{lang:"en"}});
  assert.match($("sessionBar").innerHTML,/Session: question 1 of 5 · correct: 1/);
  handlers["sally-lang"]({detail:{lang:"he"}});
  assert.match($("sessionBar").innerHTML,/הסבב \(Session\): שאלה 1 מתוך 5/);
 }finally{Math.random=realRandom;}
});
