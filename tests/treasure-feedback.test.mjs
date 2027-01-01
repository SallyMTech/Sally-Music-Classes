import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createFeedbackVoice} from "../js/treasure-feedback.mjs";
function harness(){
 const clips=[];
 const voice=createFeedbackVoice({createAudio:src=>{
   const clip={src,paused:true,currentTime:3,plays:0,
     pause(){this.paused=true;},play(){this.paused=false;this.plays++;return Promise.resolve();}};
   clips.push(clip);return clip;
 }});
 return {clips,voice};
}
test("correct and retry play exactly their distinct bundled clips, no overlap",()=>{
 const {clips,voice}=harness();voice.prepare();assert.equal(clips.length,2);
 const [correct,retry]=clips;assert.match(correct.src,/feedback-ar-correct\.mp3$/);
 assert.match(retry.src,/feedback-ar-retry\.mp3$/);
 assert(voice.play("correct"));assert.equal(correct.plays,1);assert.equal(correct.currentTime,0);
 assert.equal(correct.paused,false);assert(voice.play("retry"));assert.equal(correct.paused,true);
 assert.equal(retry.paused,false);assert.equal(retry.plays,1);voice.stop();assert.equal(retry.paused,true);
});
test("mute or non-Arabic mode cancels feedback and skips unsupported cue",()=>{
 const {clips,voice}=harness();voice.setEnabled(false);voice.prepare();assert.equal(clips.length,0);
 assert.equal(voice.play("correct"),false);voice.setEnabled(true);voice.play("correct");
 assert.equal(clips[0].plays,1);voice.setEnabled(false);assert.equal(clips[0].paused,true);
 assert.equal(voice.play("correct"),false);assert.equal(clips[0].plays,1);
 voice.setEnabled(true);assert.equal(voice.play("unknown"),false);
 voice.play("retry");voice.stop();assert.equal(clips[1].paused,true);
});
test("unavailable or blocked native playback never interrupts answer logic",async()=>{
 assert.equal(createFeedbackVoice({createAudio:()=>{throw Error("unavailable");}}).play("correct"),false);
 const voice=createFeedbackVoice({createAudio:()=>({pause(){},play(){return Promise.reject(Error("blocked"));}})});
 assert.equal(voice.play("retry"),true);
 await new Promise(resolve=>setImmediate(resolve));voice.stop();
});
test("app only plays on accepted answer, and cancels voice when navigation or note listening starts",()=>{
 const source=fs.readFileSync(new URL("../js/treasure.js",import.meta.url),"utf8");
 assert.match(source,/state=answer\(state,b\.dataset\.answer\);if\(state===previous\)return;\s*stopTone\(\);voice\.play\(state\.phase==="solved"\?"correct":"retry"\);render\(\)/);
 assert.match(source,/voice\.setEnabled\(lang==="ar"&&!voiceMuted\)/);
 assert.match(source,/function restart\(\)\{stopTone\(\);voice\.stop\(\)/);
 assert.match(source,/voice\.stop\(\);stopTone\(\);const generation=toneGeneration/);
 assert.match(source,/pagehide.*voice\.stop/);assert.match(source,/visibilitychange.*voice\.stop/);
});

