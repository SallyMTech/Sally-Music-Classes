// Original synthetic Arabic cartoon voice; bundled clips, no external audio service.
// The caller invokes play during a real answer-button click, including on iOS.
const clips=Object.freeze({
 correct:new URL("../assets/audio/feedback-ar-correct.mp3",import.meta.url).href,
 retry:new URL("../assets/audio/feedback-ar-retry.mp3",import.meta.url).href
});
export function createFeedbackVoice({createAudio=src=>new Audio(src)}={}){
 let enabled=true,active=null;
 const cache=new Map();
 function get(kind){
  if(!Object.hasOwn(clips,kind))return null;
  if(!cache.has(kind)){
   try{
    const clip=createAudio(clips[kind]);
    clip.preload="auto";clip.volume=.8;
    cache.set(kind,clip);
   }catch{return null;}
  }
  return cache.get(kind);
 }
 function rewind(clip){
  if(!clip)return;
  try{clip.pause();}catch{}
  try{clip.currentTime=0;}catch{}
 }
 function stop(){rewind(active);active=null;}
 function setEnabled(value){enabled=!!value;if(!enabled)stop();}
 function prepare(){if(enabled){get("correct");get("retry");}}
 function play(kind){
  if(!enabled||!Object.hasOwn(clips,kind))return false;
  stop();const clip=get(kind);if(!clip)return false;
  rewind(clip);active=clip;
  try{
   const playing=clip.play();
   if(playing?.catch)playing.catch(()=>{}); // blocking playback must never block learning
   return true;
  }catch{stop();return false;}
 }
 return {setEnabled,prepare,play,stop};
}

