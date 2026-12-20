import {NOTES,ISLANDS,BADGES,noteFreq,scaleFreqs,scaleStepPattern,
 makeNoteQuestion,makeScaleQuestion,applyAnswer,emptyGuestProgress,
 levelForXp} from "./games-logic.mjs";
const $=id=>document.getElementById(id);
const LS_KEY="sally-music-world-guest-v1";
let lang=localStorage.getItem("sally-music-world-lang")||"ar";
let progress=(()=>{try{return {...emptyGuestProgress(),
 ...JSON.parse(localStorage.getItem(LS_KEY)||"{}")};}catch{return emptyGuestProgress();}})();
const save=()=>{try{localStorage.setItem(LS_KEY,JSON.stringify(progress));}catch{}};
const T={
 ar:{dir:"rtl",title:"عالم سالي الموسيقي",sub:"العبوا، اسمعوا، واجمعوا النجوم الموسيقية",
  langBtn:"English",soundOn:"الصوت يعمل",soundOff:"الصوت صامت",vol:"مستوى الصوت",
  guest:"وضع الضيف",guestNote:"تقدّم الضيف (النقاط والعملات والشارات) محفوظ على هذا الجهاز فقط، وليس حساب طالب. العملات افتراضية للعب فقط — لا شراء ولا جوائز حقيقية.",
  avatar:"لون الشخصية:",map:"خريطة الجزر الموسيقية",
  mapNote:"جزيرتان مفتوحتان الآن، والباقي قريبًا. لا توجد محادثة ولا ملفات عامة للأطفال.",
  soon:"قريبًا 🔒",play:"العبوا",back:"← العودة إلى الخريطة",diff:"المستوى",
  diffs:["مبتدئ — مع نغمة مرجعية (دو)","متوسط — كل النغمات مع مرجع","متقدم — سمع مطلق، بدون مرجع"],
  mode:"النمط",modes:["تعرّف على السلم","ابنِ السلم"],
  listen:"▶ اسمعوا",replay:"↻ إعادة السماع",next:"السؤال التالي ←",
  booking:"العودة إلى صفحة التسجيل والدروس",
  notePrompt:"اسمعوا النغمة المرجعية دو، ثم النغمة السرية. ما هي النغمة السرية؟",
  notePromptAdv:"اسمعوا النغمة السرية بدون مرجع. ما هي؟",
  scalePrompt:"اسمعوا السلم كاملًا. هل هو كبير (ماجور) أم صغير (مينور)؟",
  buildPrompt:k=>`ابنوا سلم ${k==="major"?"الكبير (ماجور)":"الصغير (مينور)"}: اختاروا خطوة «كاملة» أو «نصف» بالترتيب.`,
  major:"كبير (ماجور)",minor:"صغير (مينور)",whole:"خطوة كاملة",half:"نصف خطوة",
  right:(c,x)=>`أحسنتم! ✓ +${c} عملة، +${x} نقطة خبرة.`,
  wrong:a=>`محاولة جميلة! الإجابة الصحيحة: ${a}. اسمعوها مجددًا وحاولوا في السؤال التالي.`,
  newBadge:b=>`شارة جديدة: ${b} 🏅`,
  stats:(p,l)=>`المستوى ${l} · ${p.xp} نقطة خبرة · ${p.coins} عملة افتراضية · إجابات صحيحة ${p.correct}/${p.answered}`},
 en:{dir:"ltr",title:"Sally Music World",sub:"Play, listen, and collect music stars",
  langBtn:"العربية",soundOn:"Sound on",soundOff:"Sound off",vol:"Volume",
  guest:"Guest mode",guestNote:"Guest progress (XP, coins, badges) is saved on this device only — not a student account. Coins are virtual, for play only: no purchases, no real prizes.",
  avatar:"Avatar color:",map:"Music Islands Map",
  mapNote:"Two islands are open now; the rest are coming soon. No chat, no public child profiles.",
  soon:"Coming soon 🔒",play:"Play",back:"← Back to the map",diff:"Difficulty",
  diffs:["Beginner — with reference note (Do)","Medium — all notes with reference","Advanced — absolute pitch, no reference"],
  mode:"Mode",modes:["Recognize the scale","Build the scale"],
  listen:"▶ Listen",replay:"↻ Replay",next:"Next question →",
  booking:"Back to registration and lessons",
  notePrompt:"Hear the reference Do, then the secret note. Which note is it?",
  notePromptAdv:"Hear the secret note with no reference. Which note is it?",
  scalePrompt:"Listen to the whole scale. Is it major or minor?",
  buildPrompt:k=>`Build the ${k} scale: choose Whole or Half steps in order.`,
  major:"Major",minor:"Minor",whole:"Whole step",half:"Half step",
  right:(c,x)=>`Well done! ✓ +${c} coins, +${x} XP.`,
  wrong:a=>`Good try! The correct answer is ${a}. Listen again and try the next one.`,
  newBadge:b=>`New badge: ${b} 🏅`,
  stats:(p,l)=>`Level ${l} · ${p.xp} XP · ${p.coins} virtual coins · correct ${p.correct}/${p.answered}`}};
const t=()=>T[lang];
const noteName=id=>{const n=NOTES.find(x=>x.id===id);return lang==="ar"?n.ar:n.en;};

// --- Web Audio: created/resumed ONLY inside a user gesture (button tap) ---
let ctx=null,muted=false;
function audio(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
 if(ctx.state==="suspended")ctx.resume();return ctx;}
function tone(freq,delay=0,dur=0.9){
 if(muted)return;const ac=audio(),t0=ac.currentTime+delay;
 const osc=ac.createOscillator(),gain=ac.createGain();
 osc.type="triangle";osc.frequency.value=freq;
 const vol=($("vol").value/100)*0.25;
 gain.gain.setValueAtTime(0,t0);
 gain.gain.linearRampToValueAtTime(vol,t0+0.03);
 gain.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
 osc.connect(gain).connect(ac.destination);osc.start(t0);osc.stop(t0+dur+0.05);}
const playNote=id=>tone(noteFreq(id));
const playScale=(root,kind)=>scaleFreqs(root,kind).forEach((f,i)=>tone(f,i*0.42,0.8));

// --- Profile / map ---
const AVATAR_BG={burgundy:"#5c1f2e",gold:"#b98a4b",teal:"#1f6f6b",plum:"#6b3a6e"};
const ACCESSORY={none:"♪",crown:"♛",hat:"🎩",star:"★"};
function renderProfile(){
 $("stats").textContent=t().stats(progress,levelForXp(progress.xp));
 $("badges").innerHTML=progress.badges.map(id=>{
  const b=BADGES.find(x=>x.id===id);return b?`<span class="badge">🏅 ${lang==="ar"?b.ar:b.en}</span>`:"";}).join("");
 const av=$("avatar");av.style.background=AVATAR_BG[progress.avatar?.color]||AVATAR_BG.burgundy;
 av.textContent=ACCESSORY[progress.avatar?.accessory]||"♪";
 $("accessory").value=progress.avatar?.accessory||"none";}
function renderMap(){
 $("map").innerHTML=ISLANDS.map(i=>`<button type="button" role="listitem"
  class="island${i.playable?"":" locked"}" data-island="${i.id}"
  ${i.playable?"":"disabled aria-disabled=\"true\""}>
  <span class="icon">${i.playable?"♪":"🔒"}</span>
  <strong>${lang==="ar"?i.ar:i.en}</strong><br>
  <span class="small">${i.playable?t().play:t().soon}</span></button>`).join("");
 document.querySelectorAll("[data-island]").forEach(b=>
  b.onclick=()=>startGame(b.dataset.island));}
function renderLang(){
 document.documentElement.lang=lang;document.documentElement.dir=t().dir;
 $("worldTitle").textContent=t().title;$("worldSub").textContent=t().sub;
 $("langBtn").textContent=t().langBtn;
 $("soundLabel").textContent=muted?t().soundOff:t().soundOn;
 $("volLabel").textContent=t().vol;$("guestLabel").textContent=t().guest;
 $("guestNote").textContent=t().guestNote;$("avatarLabel").textContent=t().avatar;
 $("mapTitle").textContent=t().map;$("mapNote").textContent=t().mapNote;
 $("backBtn").textContent=t().back;$("diffLabel").textContent=t().diff;
 [...$("difficulty").options].forEach((o,i)=>o.textContent=t().diffs[i]);
 $("modeLabel").textContent=t().mode;
 [...$("scaleMode").options].forEach((o,i)=>o.textContent=t().modes[i]);
 $("playBtn").textContent=t().listen;$("replayBtn").textContent=t().replay;
 $("nextBtn").textContent=t().next;$("bookingLink").textContent=t().booking;
 renderProfile();renderMap();
 if(currentGame&&question)renderQuestion(false);}
$("langBtn").onclick=()=>{lang=lang==="ar"?"en":"ar";
 localStorage.setItem("sally-music-world-lang",lang);renderLang();};
$("soundBtn").onclick=()=>{muted=!muted;
 $("soundBtn").setAttribute("aria-pressed",String(!muted));renderLang();};
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{
 progress.avatar={...progress.avatar,color:b.dataset.color};save();renderProfile();});
$("accessory").onchange=e=>{progress.avatar={...progress.avatar,accessory:e.target.value};
 save();renderProfile();};

// --- Games ---
let currentGame=null,question=null,answered=false,buildStep=0;
function startGame(id){
 currentGame=id;$("gameCard").classList.remove("hidden");
 const isl=ISLANDS.find(i=>i.id===id);
 $("gameTitle").textContent=lang==="ar"?isl.ar:isl.en;
 $("modeWrap").classList.toggle("hidden",id!=="scale_explorer");
 newQuestion();$("gameCard").scrollIntoView({behavior:"smooth"});}
$("backBtn").onclick=()=>{$("gameCard").classList.add("hidden");currentGame=null;};
$("difficulty").onchange=()=>{if(currentGame)newQuestion();};
$("scaleMode").onchange=()=>{if(currentGame==="scale_explorer")newQuestion();};
function newQuestion(){
 answered=false;buildStep=0;$("feedback").innerHTML="";
 $("nextBtn").classList.add("hidden");$("replayBtn").disabled=true;
 const diff=$("difficulty").value;
 question=currentGame==="note_detective"?makeNoteQuestion(diff)
  :makeScaleQuestion($("scaleMode").value,diff);
 renderQuestion(false);}
function renderQuestion(){
 if(!question)return;
 if(currentGame==="note_detective"){
  $("prompt").textContent=question.reference?t().notePrompt:t().notePromptAdv;
  $("choices").innerHTML=question.choices.map(id=>
   `<button type="button" class="choice" data-answer="${id}" ${answered?"disabled":""}>${noteName(id)}</button>`).join("");
 }else if(question.mode==="recognize"){
  $("prompt").textContent=t().scalePrompt;
  $("choices").innerHTML=["major","minor"].map(k=>
   `<button type="button" class="choice" data-answer="${k}" ${answered?"disabled":""}>${t()[k]}</button>`).join("");
 }else{
  $("prompt").textContent=t().buildPrompt(question.kind)+
   ` (${Math.min(buildStep+1,7)}/7)`;
  $("choices").innerHTML=["W","H"].map(k=>
   `<button type="button" class="choice" data-step="${k}" ${answered?"disabled":""}>${k==="W"?t().whole:t().half}</button>`).join("");
 }
 document.querySelectorAll("[data-answer]").forEach(b=>
  b.onclick=()=>answer(b.dataset.answer,b));
 document.querySelectorAll("[data-step]").forEach(b=>
  b.onclick=()=>buildAnswer(b.dataset.step,b));}
function playQuestion(){
 if(!question)return;audio(); // user gesture: safe to start audio
 if(currentGame==="note_detective"){
  if(question.reference){playNote(question.reference);
   setTimeout(()=>playNote(question.target),1000);}
  else playNote(question.target);
 }else playScale(question.root,question.kind);
 $("replayBtn").disabled=false;}
$("playBtn").onclick=playQuestion;
$("replayBtn").onclick=playQuestion;
$("nextBtn").onclick=newQuestion;
function finish(correct,correctLabel,btn){
 answered=true;
 const r=applyAnswer(progress,question,correct);
 progress=r.progress;save();renderProfile();
 document.querySelectorAll(".choice").forEach(c=>c.disabled=true);
 if(btn)btn.classList.add(correct?"right":"wrong");
 const badgeMsg=r.newBadges.map(id=>{const b=BADGES.find(x=>x.id===id);
  return `<div class="msg warn">${t().newBadge(lang==="ar"?b.ar:b.en)}</div>`;}).join("");
 $("feedback").innerHTML=`<div class="msg ${correct?"ok":"err"}">${
  correct?t().right(r.award.coins,r.award.xp):t().wrong(correctLabel)}</div>${badgeMsg}`;
 $("nextBtn").classList.remove("hidden");}
function answer(value,btn){
 if(answered)return;
 if(currentGame==="note_detective"){
  const ok=value===question.target;
  if(ok)playNote(question.target);
  finish(ok,noteName(question.target),btn);
 }else finish(value===question.kind,t()[question.kind],btn);}
function buildAnswer(step,btn){
 if(answered)return;
 const pattern=scaleStepPattern(question.kind);
 if(step!==pattern[buildStep]){ // gentle: show correct pattern, no penalty
  finish(false,pattern.map(s=>s==="W"?t().whole:t().half).join(" ← "),btn);return;}
 buildStep++;
 // play the scale note reached so far as audible feedback
 tone(scaleFreqs(question.root,question.kind)[buildStep]);
 if(buildStep>=pattern.length){playScale(question.root,question.kind);
  finish(true,t()[question.kind],btn);}
 else renderQuestion();}
renderLang();
