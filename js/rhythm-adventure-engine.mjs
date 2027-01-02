// Original rhythm-learning exercises. One tick = one eighth note.
export const LEVELS = [
 {meter:"4/4",beat:2,ticks:8,bpm:72,patterns:[["q","q","h"],["h","q","q"],["w"]]},
 {meter:"4/4",beat:2,ticks:8,bpm:84,patterns:[["e","e","q","rq","q"],["q","re","e","h"],["q","e","e","q","rq"]]},
 {meter:"6/8",beat:3,ticks:6,bpm:64,patterns:[["dq","e","e","e"],["e","e","e","dq"],["e","re","e","q","e"]]}
];
export const DUR={e:1,q:2,h:4,w:8,dq:3,re:1,rq:2};
export function makeRound(level,index){
 const l=LEVELS[level];if(!l||!Number.isInteger(index)||!l.patterns[index])throw Error("invalid round");
 const pattern=l.patterns[index],tickMs=60000/l.bpm/l.beat;let pos=0;
 const events=pattern.map(kind=>{const event={kind,tick:pos,len:DUR[kind],rest:kind.startsWith("r")};pos+=event.len;return event;});
 if(pos!==l.ticks)throw Error("invalid measure");
 return {...l,events,tickMs,durationMs:pos*tickMs,expected:events.filter(x=>!x.rest).map(x=>x.tick*tickMs)};
}
export function score(expected,taps,tickMs){
 const tolerance=Math.min(210,tickMs*.39);
 const used=new Set();let hits=0;const matches=[];
 expected.forEach(target=>{
  let best=-1,delta=Infinity;
  taps.forEach((tap,i)=>{if(!used.has(i)&&Math.abs(tap-target)<delta){delta=Math.abs(tap-target);best=i;}});
  if(best>=0&&delta<=tolerance){used.add(best);hits++;matches.push(true);}else matches.push(false);
 });
 const extra=taps.length-hits,missed=expected.length-hits;
 return {hits,extra,missed,matches,passed:missed===0&&extra===0};
}
