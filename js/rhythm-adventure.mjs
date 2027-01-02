import {LEVELS,makeRound,score} from "./rhythm-adventure-engine.mjs";
const $=id=>document.getElementById(id);
const T={
ar:{back:"← عالم سالي الموسيقي",title:"مغامرة الإيقاع",intro:"استمعوا إلى الإيقاع، اقرأوا النغمات، واعزفوا بالنقر.",levels:["مبتدئ","متوسط","متقدم"],detail:["النوار والبلانش والروند","الكروش والسكتات","ميزان مركّب 6/8"],round:(i)=>"المرحلة "+i+" من 3",read:"اقرأوا الإيقاع",help4:"ميزان 4/4: أربع ضربات، وقيمة كل ضربة نوار.",help6:"ميزان 6/8: ضربتان رئيسيتان، كل ضربة تساوي ثلاث كروشات.",listen:"▶ اسمعوا المثال",begin:"ابدؤوا المحاولة",soundOn:"🔊 الصوت يعمل",soundOff:"🔇 الصوت مغلق",stop:"إيقاف",tap:"انقروا هنا",ready:"اسمعوا المثال أولًا أو ابدؤوا المحاولة.",count:"استعدّوا — العدّ قبل البداية",go:"ابدؤوا الآن! انقروا عند بدء كل نغمة، لا عند السكتة.",demo:"استمعوا وتابعوا العلامات.",retry:(m,e)=>"حاولوا مجددًا. نقرات ناقصة: "+m+"، نقرات زائدة أو خارج التوقيت: "+e+". عدّوا الضربات ولا تنقروا عند السكتة.",good:"أحسنتم! الإيقاع صحيح. أجيبوا الآن عن سؤال قيمة النغمة.",value:"كم كروشًا تساوي العلامة المظللة؟",right:"صحيح! حصلتم على عملة.",wrong:"حاولوا مجددًا: انظروا إلى عدد الوحدات أسفل العلامة.",next:"المرحلة التالية ←",done:"أتممتم المستوى! اختاروا المستوى التالي أو أعيدوا التدريب.",coin:"عملات تدريبية",foot:"العملات افتراضية لهذا التدريب فقط. لا حساب ولا شراء.",audioErr:"تعذر تشغيل الصوت. جرّبوا تفعيله أو اتبعوا المؤشر المرئي.",names:{q:"نوار",e:"كروش",h:"بلانش",w:"روند",dq:"نوار منقوط",re:"سكتة كروش",rq:"سكتة نوار"},unit:"كروش"},
en:{back:"← Sally Music World",title:"Rhythm Adventure",intro:"Listen to the rhythm, read the notes and play by tapping.",levels:["Beginner","Intermediate","Advanced"],detail:["Quarter, half & whole notes","Eighth notes and rests","Compound meter 6/8"],round:i=>"Stage "+i+" of 3",read:"Read the rhythm",help4:"4/4: four beats, one quarter note per beat.",help6:"6/8: two main beats, three eighth notes per beat.",listen:"▶ Hear example",begin:"Start attempt",soundOn:"🔊 Sound on",soundOff:"🔇 Muted",stop:"Stop",tap:"Tap here",ready:"Listen first or start an attempt.",count:"Get ready — count-in",go:"Go! Tap at each note onset, not on rests.",demo:"Listen and follow the highlighted symbols.",retry:(m,e)=>"Try again. Missed taps: "+m+"; extra or off-time taps: "+e+". Count the beats and don't tap on rests.",good:"Well done! Now answer the note-value question.",value:"How many eighth notes equal the highlighted symbol?",right:"Correct! You earned a coin.",wrong:"Try again: look at the number of units below the symbol.",next:"Next stage →",done:"Level complete! Select another level or practise again.",coin:"practice coins",foot:"Virtual practice coins only. No account or purchases.",audioErr:"Sound could not start. Try enabling it or follow the visual pulse.",names:{q:"Quarter note",e:"Eighth note",h:"Half note",w:"Whole note",dq:"Dotted quarter",re:"Eighth rest",rq:"Quarter rest"},unit:"eighths"},
he:{back:"← עולם המוזיקה של סאלי",title:"הרפתקת הקצב",intro:"האזינו לקצב, קראו את התווים ונגנו בהקשות.",levels:["מתחילים","בינוני","מתקדמים"],detail:["רבע, חצי ושלם","שמיניות והפסקות","משקל מורכב 6/8"],round:i=>"שלב "+i+" מתוך 3",read:"קראו את הקצב",help4:"משקל 4/4: ארבע פעמות, רבע בכל פעמה.",help6:"משקל 6/8: שתי פעמות עיקריות, שלוש שמיניות בכל פעמה.",listen:"▶ האזינו לדוגמה",begin:"התחילו ניסיון",soundOn:"🔊 הצליל פועל",soundOff:"🔇 מושתק",stop:"עצירה",tap:"הקישו כאן",ready:"האזינו לדוגמה או התחילו ניסיון.",count:"התכוננו — ספירה מקדימה",go:"התחילו! הקישו בתחילת כל תו, לא בהפסקות.",demo:"האזינו ועקבו אחרי הסימנים המודגשים.",retry:(m,e)=>"נסו שוב. הקשות חסרות: "+m+"; הקשות נוספות או מחוץ לתזמון: "+e+". ספרו פעמות ואל תקישו בהפסקות.",good:"כל הכבוד! ענו עכשיו על שאלת ערך התו.",value:"לכמה שמיניות שווה הסימן המודגש?",right:"נכון! זכיתם במטבע.",wrong:"נסו שוב: בדקו את מספר היחידות מתחת לסימן.",next:"לשלב הבא ←",done:"סיימתם את הרמה! בחרו רמה אחרת או תרגלו שוב.",coin:"מטבעות תרגול",foot:"מטבעות וירטואליים לתרגול בלבד. ללא חשבון או רכישות.",audioErr:"לא ניתן להפעיל צליל. נסו להפעילו או עקבו אחרי ההמחשה.",names:{q:"רבע",e:"שמינית",h:"חצי",w:"שלם",dq:"רבע מנוקד",re:"הפסקת שמינית",rq:"הפסקת רבע"},unit:"שמיניות"}
};
let lang="ar",level=0,index=0,round,coins=new Set(),phase="idle",generation=0,timers=[],nodes=[],ctx=null,taps=[],startAt=0,sound=true,quizTarget=null,result=null,quizCorrect=false;
const t=()=>T[lang];
function svg(kind){
 let shape="";
 if(kind==="re") shape='<circle cx="25" cy="20" r="4" fill="currentColor"/><path d="M25 20 Q42 24 42 13 L27 49" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
 else if(kind==="rq") shape='<path d="M28 6 L39 23 L25 35 L36 48 Q15 39 20 51 L31 59" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
 else{
 const open=kind==="h"||kind==="w";
 shape='<ellipse cx="22" cy="49" rx="'+(kind==="w"?14:10)+'" ry="7" transform="rotate(-15 22 49)" fill="'+(open?"none":"currentColor")+'" stroke="currentColor" stroke-width="3"/>';
 if(kind!=="w")shape+='<path d="M31 48 V8" fill="none" stroke="currentColor" stroke-width="3"/>';
 if(kind==="e")shape+='<path d="M31 8 Q50 23 39 37 Q44 22 31 20Z" fill="currentColor"/>';
 if(kind==="dq")shape+='<circle cx="39" cy="50" r="3" fill="currentColor"/>';
 }
 return '<svg viewBox="0 0 60 65" aria-hidden="true">'+shape+'</svg>';
}
function later(fn,ms,g=generation){timers.push(setTimeout(()=>{if(g===generation)fn();},Math.max(0,ms)));}
function clear(){generation++;timers.forEach(clearTimeout);timers=[];nodes.forEach(n=>{try{n.stop();}catch{}});nodes=[];phase="idle";$("tap").disabled=true;$("stop").disabled=true;$("begin").disabled=quizCorrect||quizTarget!==null;$("listen").disabled=false;highlight(-1);pulse(-1);}
function highlight(i){[...$("notation").children].forEach((el,k)=>el.classList.toggle("active",k===i));}
function pulse(i){[...$("pulse").children].forEach((el,k)=>el.classList.toggle("on",k===i));}
function render(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==="en"?"ltr":"rtl";
 document.title=t().title+" — Sally Music Classes";
 for(const id of ["back","title","intro","read","listen","begin","tap","stop","foot","next"])$(id).textContent=t()[id];
 $("coins").textContent="🪙 "+coins.size+" "+t().coin;
 $("sound").textContent=sound?t().soundOn:t().soundOff;$("sound").setAttribute("aria-pressed",String(sound));
 document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===lang)));
 document.querySelectorAll("[data-level]").forEach((b,i)=>{b.setAttribute("aria-pressed",String(i===level));b.replaceChildren(document.createTextNode(t().levels[i]));const s=document.createElement("small");s.textContent=t().detail[i];b.append(s);});
 $("round").textContent=t().round(index+1);$("meter").textContent=round.meter+" · "+round.bpm+" BPM";
 $("meterHelp").textContent=round.meter==="4/4"?t().help4:t().help6;
 $("notation").replaceChildren(...round.events.map(e=>{const el=document.createElement("div");el.className="token";el.dir=lang==="en"?"ltr":"rtl";el.innerHTML='<span class="symbol">'+svg(e.kind)+'</span>';const name=document.createElement("strong");name.textContent=t().names[e.kind];const small=document.createElement("small");small.textContent=e.len+" "+t().unit;el.append(name,small);return el;}));
 $("pulse").replaceChildren(...Array.from({length:round.ticks},()=>document.createElement("span")));
 $("valueTitle").textContent=t().value;
 $("status").textContent=t().ready;
 if(result){showResult();if(quizTarget!==null)showQuiz();}
 if(quizCorrect){$("valueFeedback").textContent=t().right;$("next").hidden=index===2;$("begin").disabled=true;if(index===2)$("status").textContent=t().done;}
}
function load(){clear();round=makeRound(level,index);result=null;quizTarget=null;quizCorrect=false;$("valueSection").hidden=true;$("next").hidden=true;$("feedback").className="feedback";$("feedback").textContent="";$("valueFeedback").textContent="";$("begin").disabled=false;render();}
async function unlockAudio(){if(!sound)return false;try{ctx??=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();return ctx.state==="running";}catch{return false;}}
function beep(at,accent=false,feedback=false){
 if(!sound||!ctx||ctx.state!=="running")return;
 const o=ctx.createOscillator(),g=ctx.createGain();o.type=feedback?"sine":"triangle";o.frequency.value=accent?800:470;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.16,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+.07);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.08);nodes.push(o);
}
async function run(mode){
 if(phase!=="idle"||(mode==="try"&&(quizCorrect||quizTarget!==null)))return;
 clear();const g=generation;phase="starting";$("begin").disabled=true;$("listen").disabled=true;$("stop").disabled=false;
 const audio=await unlockAudio();if(g!==generation)return;if(sound&&!audio)$("feedback").textContent=t().audioErr;
 const count=round.ticks*round.tickMs,lead=180,now=performance.now(),audioNow=audio?ctx.currentTime:0;
 startAt=now+lead+count;taps=[];phase=mode==="demo"?"demo":"count";$("status").textContent=t().count;
 for(let i=0;i<round.ticks;i++){
  const delay=lead+i*round.tickMs;if(i%round.beat===0&&audio)beep(audioNow+delay/1000,i===0);
  later(()=>pulse(i),delay,g);
 }
 later(()=>{phase=mode==="demo"?"demo":"playing";$("status").textContent=mode==="demo"?t().demo:t().go;$("tap").disabled=mode!=="try";if(mode==="try")$("tap").focus({preventScroll:true});},lead+count-75,g);
 for(let i=0;i<round.ticks;i++)later(()=>pulse(i),lead+count+i*round.tickMs,g);
 round.events.forEach((e,i)=>{
  const delay=lead+count+e.tick*round.tickMs;
  if(mode==="demo"&&!e.rest&&audio)beep(audioNow+delay/1000,e.tick===0);
  later(()=>highlight(i),delay,g);
 });
 later(()=>{const recorded=taps.slice();clear();if(mode==="try"){result=score(round.expected,recorded,round.tickMs);showResult();if(result.passed){$("begin").disabled=true;quizTarget=round.events.findIndex(e=>e.kind!=="e");if(quizTarget<0)quizTarget=0;showQuiz();if(sound&&ctx?.state==="running")beep(ctx.currentTime+.015,true,true);}}else{$("status").textContent=t().ready;if(quizTarget!==null)showQuiz();}},lead+count+round.durationMs+220,g);
}
function showResult(){const p=$("feedback");p.className="feedback "+(result.passed?"good":"retry");p.textContent=result.passed?t().good:t().retry(result.missed,result.extra);$("status").textContent=result.passed?t().good:t().ready;}
function showQuiz(){
 $("valueSection").hidden=false;highlight(quizTarget);const answer=round.events[quizTarget].len;
 $("values").replaceChildren(...[1,2,3,4,8].map(n=>{const b=document.createElement("button");b.textContent=n;b.disabled=quizCorrect;b.onclick=()=>{if(quizCorrect)return;if(n===answer){quizCorrect=true;coins.add(level+":"+index);$("coins").textContent="🪙 "+coins.size+" "+t().coin;$("valueFeedback").textContent=t().right;$("begin").disabled=true;[...$("values").children].forEach(x=>x.disabled=true);$("next").hidden=index===2;if(index===2)$("status").textContent=t().done;}else{$("valueFeedback").textContent=t().wrong;}};return b;}));
}
$("listen").onclick=()=>run("demo");$("begin").onclick=()=>run("try");$("stop").onclick=()=>{clear();$("status").textContent=t().ready;if(quizTarget!==null)showQuiz();};$("tap").onclick=()=>{if(phase==="playing"){taps.push(performance.now()-startAt);if(sound&&ctx?.state==="running")beep(ctx.currentTime+.005,false);}};
$("tap").addEventListener("keydown",e=>{if(e.repeat&&(e.key===" "||e.key==="Enter"))e.preventDefault();});
$("sound").onclick=()=>{clear();sound=!sound;render();};$("next").onclick=()=>{if(quizCorrect&&index<2){index++;load();}};
document.querySelectorAll("[data-level]").forEach(b=>b.onclick=()=>{level=Number(b.dataset.level);index=0;load();});document.querySelectorAll("[data-lang]").forEach(b=>b.onclick=()=>{clear();lang=b.dataset.lang;render();});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&phase!=="idle"){clear();$("status").textContent=t().ready;}});window.addEventListener("pagehide",clear);
load();
