import test from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("unified sessions: chord is 5 questions per player, runner ends with actions",()=>{
 const js=read("js/games.js"),html=read("games.html"),css=read("css/games.css");
 assert.match(js,/const SESSION_TOTAL=5;/);
 assert.match(js,/const CHORD_PER_PLAYER=5;/);
 assert.match(js,/chordTotal=\(\)=>chord\.duo\?CHORD_PER_PLAYER\*2:CHORD_PER_PLAYER/);
 assert.doesNotMatch(js,/chord\.round>=10|chord\.round<10|من 10|of 10|מתוך 10/);
 // how-to-play states the session length in all three languages
 for(const s of ["كل جولة خمسة أسئلة لكل لاعب","5 questions per player","5 שאלות לכל שחקן"])
  assert.ok(js.includes(s),s);
 // every island (incl. Note Runner) has a trilingual how-to on the map
 assert.match(js,/note_runner:\{ar:/);
 // end review shows the chosen wrong answer, then the correct one
 assert.match(js,/r\.chosen\|\|""\)\+" → "\+r\.label/);
 assert.match(js,/h\.chosen\[lang\]\|\|h\.chosen\.en/); // localized chosen answer
 // next-game buttons name the actual next game; runner can replay/go on/back
 assert.match(js,/nextIslandName\(currentGame\)/);
 assert.match(js,/nextIslandName\("guess_chord"\)/);
 assert.match(js,/nextIslandName\("note_runner"\)/);
 for(const id of ["chordAgain","chordMapBtn","chordNextGame",
  "runnerAgain","runnerNextStage","runnerNextGame","runnerMapBtn"])
  assert.ok(js.includes(`id="${id}"`),id);
 // switching solo/duo restarts a clean session instead of skewing turns
 assert.match(js,/function setChordDuo\(duo\)/);
 assert.match(html,/id="chordProgress" class="harmony-feedback/);
 assert.match(html,/id="chordHint" class="harmony-feedback/);
 assert.match(css,/#chordProgress/);
});

test("games accessibility: labels, pressed states, listen-first hint, motion",()=>{
 const js=read("js/games.js"),html=read("games.html"),css=read("css/games.css");
 assert.match(html,/data-en-aria="Number of players"/);
 assert.match(html,/id="chordChoices"[^>]*data-en-aria="Choices"/);
 assert.doesNotMatch(html,/aria-label="Players"/);
 assert.match(html,/data-color="burgundy" aria-pressed="true"/);
 assert.match(js,/b\.setAttribute\("aria-pressed",String\(b\.dataset\.color===/);
 assert.match(js,/listenHint\.className="harmony-feedback small hidden"/);
 assert.match(js,/needsListen\?t\(\)\.listenFirst:""/);
 assert.match(css,/\.swatch\[aria-pressed=true\]/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\s*button:active\{transform:none\}/);
 assert.match(css,/forced-colors:active/);
 // end-of-game focus lands on play-again for chord and runner too
 assert.match(js,/focusNoScroll\(\$\("chordAgain"\)\)/);
 assert.match(js,/focusNoScroll\(\$\("runnerAgain"\)\)/);
});

test("practice tools: steppers, pause/resume, pressed states, saved prefs",()=>{
 const js=read("js/practice-tools.js");
 for(const id of ["ptBpmDown","ptBpmUp"])assert.ok(js.includes(id),id);
 assert.match(js,/<output id="ptBpmOut" for="ptBpm">/);
 assert.match(js,/metroBtn\.setAttribute\("aria-pressed"/);
 assert.match(js,/timerBtn\.setAttribute\("aria-pressed"/);
 assert.match(js,/timerOn \? t\.pause : seconds > 0 \? t\.resume : t\.start/);
 for(const key of ["pause:","resume:","slower:","faster:","timerLabel:"])
  assert.equal(js.split(key).length-1,3,key); // ar + en + he
 assert.match(js,/sally-practice-tools-v1/); // on-device prefs only
 assert.match(js,/prefers-reduced-motion: reduce/);
 assert.match(js,/role="timer" dir="ltr"/);
});

// --- Behavioural run of the chord session against a minimal DOM stub ---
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
 before(){} focus(){} scrollIntoView(){} click(){if(this.onclick)this.onclick();}
 getBoundingClientRect(){return {top:200,bottom:300};}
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
globalThis.window={AudioContext:FakeAudio,innerHeight:800,scrollY:0,
 matchMedia:()=>({matches:true}),scrollTo(){},scrollBy(){}};

test("chord flow: solo session ends after 5, duo is 5 each",async()=>{
 await import("../js/games.js");
 const $=id=>document.getElementById(id);
 $("difficulty").value="beginner";$("scaleMode").value="recognize";
 const island=document.querySelectorAll("[data-island]")
  .find(b=>b.dataset.island==="guess_chord");
 assert.ok(island,"guess chord island rendered");
 island.onclick();
 assert.match($("chordTurn").textContent,/السؤال 1 من 5/);
 assert.match($("chordProgress").innerHTML,/aria-valuemax="5"/);
 assert.match($("chordHint").textContent,/استمعوا/); // listen-first hint
 for(let q=1;q<=5;q++){
  $("chordPlayBtn").onclick();
  const btn=document.querySelectorAll("[data-chord]")[0];
  assert.ok(btn,"chord choice q"+q);btn.textContent="اختيار";btn.onclick();
  if(q<5)$("chordNextBtn").onclick();}
 const summary=$("chordSummary").innerHTML;
 assert.match(summary,/مراجعة الجولة/);
 assert.ok($("chordAgain"),"play again at end");
 assert.ok($("chordMapBtn"),"back to map at end");
 assert.match(summary,/اللعبة التالية: محقق النغمات/); // wraps to first island
 let guest=JSON.parse(store.get("sally-music-world-guest-v1"));
 assert.equal(guest.answered,5);
 // duo restarts cleanly as 5 questions each (10 turns)
 $("chordDuoBtn").onclick();
 assert.match($("chordTurn").textContent,/السؤال 1 من 10/);
 assert.match($("chordProgress").innerHTML,/aria-valuemax="10"/);
 assert.equal($("chordDuoBtn").attrs["aria-pressed"],"true");
});
