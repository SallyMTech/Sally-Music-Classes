// Original, bundled feedback: each short clip already includes the effect and the
// matching localized spoken cue, so the whole sequence needs one user gesture.
// No external runtime audio service, audio delays, or separate autoplay calls.
const LANGUAGES=Object.freeze(["ar","en","he"]);
const KINDS=Object.freeze(["correct","retry"]);
const clipURL=(locale,kind)=>new URL("../assets/audio/feedback-"+locale+"-"+kind+"-mixed.mp3",import.meta.url).href;
export function createFeedbackVoice({createAudio=src=>new Audio(src)}={}){
 let enabled=true,language="ar",active=null;
 const cache=new Map();
 function rewind(clip){
  if(!clip)return;
  try{clip.pause();}catch{}
  try{clip.currentTime=0;}catch{}
 }
 function get(kind){
  if(!KINDS.includes(kind))return null;
  const key=language+"-"+kind;
  if(!cache.has(key)){
   try{
    const clip=createAudio(clipURL(language,kind));
    clip.preload="auto";clip.volume=.82;clip.loop=false;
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
 function prepare(){if(enabled){get("correct");get("retry");}}
 function play(kind){
  if(!enabled||!KINDS.includes(kind))return false;
  stop();const clip=get(kind);if(!clip)return false;
  rewind(clip);active=clip;
  try{
   // Must stay synchronous in the answer handler (including mobile Safari).
   // The effect and voice are encoded together, so no second play is needed.
   const playing=clip.play();
   if(playing?.catch)playing.catch(()=>{}); // no audio error may interrupt learning
   return true;
  }catch{stop();return false;}
 }
 return {setEnabled,setLanguage,prepare,play,stop};
}
