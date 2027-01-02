// Original, bundled feedback: each short clip already includes the effect and the
// matching localized spoken cue, so the whole sequence needs one user gesture.
// No external runtime audio service, audio delays, or separate autoplay calls.
const LANGUAGES=Object.freeze(["ar","en","he"]);
const KINDS=Object.freeze(["correct","retry"]);
const EFFECTS=Object.freeze(["start","coin","chest","complete"]);
// Only successful movement transitions make sound; ordinary steps and blocked
// walls/gates are intentionally silent, including repeated taps/held arrow keys.
export function movementEffect(previous,next){
 if(!previous||!next||previous===next||previous.phase!=="walk")return null;
 if(previous.x===next.x&&previous.y===next.y)return null;
 if(next.event==="coin"&&next.coins===previous.coins+1)return "coin";
 if(next.event==="chest"&&next.phase==="question"&&next.question)return "chest";
 if(next.event==="exit"&&(next.phase==="stageWon"||next.phase==="finished"))return "complete";
 return null;
}
const clipURL=(locale,kind)=>new URL("../assets/audio/feedback-"+locale+"-"+kind+"-mixed.mp3",import.meta.url).href;
export function createFeedbackVoice({createAudio=src=>new Audio(src)}={}){
 let enabled=true,language="ar",active=null;
 const cache=new Map();
 function rewind(clip){
  if(!clip)return;
  try{clip.pause();}catch{}
  try{clip.currentTime=0;}catch{}
 }
 function get(kind,effect=false){
  if(!(effect?EFFECTS:KINDS).includes(kind))return null;
  const key=effect?"effect-"+kind:language+"-"+kind;
  if(!cache.has(key)){
   try{
    const url=effect?new URL("../assets/audio/game-sfx-"+kind+".mp3",import.meta.url).href:clipURL(language,kind);
    const clip=createAudio(url);
    clip.preload="auto";clip.volume=effect ? .60 : .82;clip.loop=false;
    // A late play/playing event from a superseded cue is silenced too.
    const enforceActive=()=>{if(active!==clip||!enabled)rewind(clip);};
    clip.addEventListener?.("play",enforceActive);
    clip.addEventListener?.("playing",enforceActive);
    cache.set(key,clip);
   }catch{return null;}
  }
  return cache.get(key);
 }
 function stop(){const clip=active;active=null;rewind(clip);}
 function setEnabled(value){enabled=!!value;if(!enabled)stop();}
 function setLanguage(value){
  if(!LANGUAGES.includes(value)||value===language)return;
  stop();language=value;
 }
 function prepare(){if(enabled){get("correct");get("retry");for(const effect of EFFECTS)get(effect,true);}}
 function playClip(kind,effect=false){
  if(!enabled||!(effect?EFFECTS:KINDS).includes(kind))return false;
  stop();const clip=get(kind,effect);if(!clip)return false;
  rewind(clip);active=clip;
  try{
   // Must stay synchronous in the answer handler (including mobile Safari).
   // The effect and voice are encoded together, so no second play is needed.
   const playing=clip.play();
   if(playing?.catch)playing.catch(()=>{}); // no audio error may interrupt learning
   return true;
  }catch{stop();return false;}
 }
 function play(kind){return playClip(kind);}
 function playEffect(kind){return playClip(kind,true);}
 return {setEnabled,setLanguage,prepare,play,playEffect,stop};
}
