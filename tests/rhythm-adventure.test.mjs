import assert from "node:assert/strict";
import {LEVELS,DUR,makeRound,score} from "../js/rhythm-adventure-engine.mjs";
let n=0;function check(condition){assert.ok(condition);n++;}
for(let level=0;level<3;level++)for(let i=0;i<3;i++){
 const r=makeRound(level,i);
 check(r.events.reduce((sum,e)=>sum+e.len,0)===r.ticks);
 check(r.events.filter(e=>!e.rest).length===r.expected.length);
 check(score(r.expected,r.expected,r.tickMs).passed);
 check(!score(r.expected,[],r.tickMs).passed);
 check(!score(r.expected,[...r.expected,r.durationMs-40],r.tickMs).passed);
 check(score(r.expected,r.expected.map(t=>t+30),r.tickMs).passed);
 check(!score(r.expected,r.expected.map(t=>t+r.tickMs*.7),r.tickMs).passed);
 check(r.expected.every((t,i)=>i===0||t>r.expected[i-1]));
 check(r.expected.every(t=>t>=0&&t<r.durationMs));
}
assert.throws(()=>makeRound(9,0));assert.throws(()=>makeRound(0,9));
console.log(n+2+" checks passed");
