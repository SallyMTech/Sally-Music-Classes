import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createFeedbackVoice} from "../js/treasure-feedback.mjs";
function harness(){
 const clips=[];
 const voice=createFeedbackVoice({createAudio:src=>{
  const listeners={};
  const clip={src,paused:true,currentTime:3,plays:0,
   addEventListener(type,fn){listeners[type]=fn;},
   dispatch(type){listeners[type]?.();},
   pause(){this.paused=true;},
   play(){this.paused=false;this.plays++;this.dispatch("play");return Promise.resolve();}
  };
  clips.push(clip);return clip;
 }});
 return {clips,voice};
}
test("all languages and outcomes use their own premixed sound effect then spoken clip",()=>{
 const {clips,voice}=harness();
 for(const lang of ["ar","en","he"]){
  voice.setLanguage(lang);voice.prepare();
  for(const kind of ["correct","retry"]){
   assert(voice.play(kind));
   const current=clips.find(c=>c.src.endsWith("feedback-"+lang+"-"+kind+"-mixed.mp3"));
   assert(current);assert.equal(current.plays,1);assert.equal(current.currentTime,0);
   assert(!current.paused);assert(clips.filter(c=>c!==current).every(c=>c.paused));
  }
 }
 assert.equal(clips.length,6);voice.stop();assert(clips.every(c=>c.paused));
});
test("preparing clips never plays them and caching avoids extra media objects",()=>{
 const {clips,voice}=harness();voice.prepare();voice.prepare();assert.equal(clips.length,2);
 assert(clips.every(c=>c.plays===0));voice.play("correct");voice.play("retry");voice.play("retry");
 assert.equal(clips.length,2);assert.equal(clips[0].plays,1);assert.equal(clips[1].plays,2);
 assert(clips[0].paused);voice.stop();assert(clips[1].paused);
});
test("language switch, mute, and explicit stop cancel even a late playing event",()=>{
 const {clips,voice}=harness();voice.play("correct");const previous=clips[0];
 voice.setLanguage("en");assert(previous.paused);previous.paused=false;previous.dispatch("playing");assert(previous.paused);
 voice.play("retry");const current=clips[1];voice.setEnabled(false);assert(current.paused);
 current.paused=false;current.dispatch("play");assert(current.paused);
 voice.setEnabled(true);voice.play("retry");voice.stop();current.paused=false;current.dispatch("playing");assert(current.paused);
});
test("mute remains effective across languages; invalid cues and locales are not loaded",()=>{
 const {clips,voice}=harness();voice.setEnabled(false);voice.setLanguage("he");voice.prepare();
 assert.equal(voice.play("correct"),false);assert.equal(clips.length,0);
 voice.setEnabled(true);voice.setLanguage("invalid");assert.equal(voice.play("unknown"),false);
 assert(voice.play("correct"));assert(clips[0].src.endsWith("feedback-he-correct-mixed.mp3"));voice.setEnabled(false);assert(clips[0].paused);
});
test("unsupported browser or blocked playback never interrupts the game",async()=>{
 assert.equal(createFeedbackVoice({createAudio:()=>{throw Error("unavailable");}}).play("correct"),false);
 const syncFailure=createFeedbackVoice({createAudio:()=>({pause(){},play(){throw Error("blocked");}})});
 assert.equal(syncFailure.play("correct"),false);
 const asyncFailure=createFeedbackVoice({createAudio:()=>({pause(){},play(){return Promise.reject(Error("blocked"));}})});
 assert.equal(asyncFailure.play("retry"),true);
 await new Promise(resolve=>setImmediate(resolve));asyncFailure.stop();
});
test("app plays only on accepted answers; all languages expose mute; stopping note, navigation and visibility cancels voice",()=>{
 const source=fs.readFileSync(new URL("../js/treasure.js",import.meta.url),"utf8");
 const html=fs.readFileSync(new URL("../treasure.html",import.meta.url),"utf8");
 assert.match(source,/state=answer\(state,b\.dataset\.answer\);if\(state===previous\)return;\s*stopTone\(\);voice\.play\(state\.phase==="solved"\?"correct":"retry"\);render\(\)/);
 assert.match(source,/voice\.setLanguage\(lang\);voice\.setEnabled\(!voiceMuted\)/);
 assert.match(source,/feedbackSound\.hidden=false/);assert.match(html,/id="feedbackSound"[^>]*aria-pressed="true"/);
 assert.match(source,/const voice=createFeedbackVoice\(\)/);
 assert.match(source,/function restart\(\)\{stopTone\(\);voice\.stop\(\)/);
 assert.match(source,/voice\.stop\(\);stopTone\(\);const generation=toneGeneration/);
 assert.match(source,/pagehide.*voice\.stop/);assert.match(source,/visibilitychange.*voice\.stop/);
});
