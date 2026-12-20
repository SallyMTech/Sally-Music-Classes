import {NOTES,ISLANDS,BADGES,noteFreq,scaleFreqs,scaleStepPattern,
 makeNoteQuestion,makeScaleQuestion,applyAnswer,emptyGuestProgress,
 levelForXp,RUNNER_STAGES,makeRunnerRun,stepRunner,applyRunnerRun,
 runnerStageUnlocked,makeComposerQuestion,makeLogicQuestion,midiFreq} from "./games-logic.mjs";
const $=id=>document.getElementById(id);
const LS_KEY="sally-music-world-guest-v1";
let lang=["ar","en","he"].includes(localStorage.getItem("sally-lang"))?localStorage.getItem("sally-lang"):["ar","en","he"].includes(localStorage.getItem("sally-music-world-lang"))?localStorage.getItem("sally-music-world-lang"):"ar";
let progress=(()=>{try{return {...emptyGuestProgress(),
 ...JSON.parse(localStorage.getItem(LS_KEY)||"{}")};}catch{return emptyGuestProgress();}})();
const save=()=>{try{localStorage.setItem(LS_KEY,JSON.stringify(progress));}catch{}};
const T={
 ar:{dir:"rtl",title:"عالم سالي الموسيقي (Sally Music World)",sub:"العبوا، اسمعوا، واجمعوا النجوم الموسيقية",
  langBtn:"English",soundOn:"الصوت (Voice) يعمل",soundOff:"الصوت (Voice) صامت",vol:"مستوى الصوت (Voice)",
  guest:"وضع الضيف",guestNote:"تقدّم الضيف (النقاط والعملات والشارات) محفوظ على هذا الجهاز فقط، وليس حساب طالب. العملات افتراضية للعب فقط — لا شراء ولا جوائز حقيقية.",
  avatar:"لون الشخصية:",map:"خريطة الجزر الموسيقية",
  mapNote:"خمس جزر مفتوحة الآن، والباقي قريبًا. لا توجد محادثة ولا ملفات عامة للأطفال.",
  soon:"قريبًا 🔒",play:"العبوا",back:"← العودة إلى الخريطة",diff:"المستوى",
  diffs:["مبتدئ — مع نغمة مرجعية (Reference Note) دو (Do / C)","متوسط — كل النغمات (Notes) مع مرجع","متقدم — سمع مطلق (Absolute Pitch)، بدون مرجع"],
  mode:"النمط",modes:["تعرّف على السلم (Scale)","ابنِ السلم (Scale)"],
  listen:"▶ اسمعوا",replay:"↻ إعادة السماع",next:"السؤال التالي ←",
  booking:"العودة إلى صفحة التسجيل والدروس (Lesson)",
  notePrompt:"اسمعوا النغمة المرجعية (Reference Note) دو (Do / C)، ثم النغمة (Note) السرية. ما هي النغمة (Note) السرية؟",
  notePromptAdv:"اسمعوا النغمة (Note) السرية بدون مرجع. ما هي؟",
  scalePrompt:"اسمعوا السلم (Scale) كاملًا. هل هو كبير (Major) أم صغير (Minor)؟",
  buildPrompt:k=>`ابنوا السلم (Scale) ${k==="major"?"الكبير (Major)":"الصغير (Minor)"}: اختاروا خطوة «كاملة» (Whole Step) أو «نصف» (Half Step) بالترتيب.`,
  major:"كبير (Major)",minor:"صغير (Minor)",whole:"خطوة كاملة (Whole Step)",half:"نصف خطوة (Half Step)",
  right:(c,x)=>`أحسنتم! ✓ +${c} عملة، +${x} نقطة خبرة.`,
  wrong:a=>`محاولة جميلة! الإجابة الصحيحة: ${a}. اسمعوها مجددًا وحاولوا في السؤال التالي.`,
  newBadge:b=>`شارة جديدة: ${b} 🏅`,
  composerPrompt:a=>a==="composer"?"اسمعوا المقطوعة المشهورة. من هو الملحن؟":
   a==="piece"?"اسمعوا المقطوعة المشهورة. ما اسمها؟":
   "اسمعوا المقطوعة. من الملحن (Composer) وما اسمها؟",
  hint:"💡 تلميح",fact:f=>`معلومة موسيقية: ${f}`,
  accessories:["بدون إكسسوار","تاج","قبعة","نجمة"],
  stats:(p,l)=>`المستوى ${l} · ${p.xp} نقطة خبرة · ${p.coins} عملة افتراضية · إجابات صحيحة ${p.correct}/${p.answered}`},
 en:{dir:"ltr",title:"Sally Music World",sub:"Play, listen, and collect music stars",
  langBtn:"العربية",soundOn:"Sound on",soundOff:"Sound off",vol:"Volume",
  guest:"Guest mode",guestNote:"Guest progress (XP, coins, badges) is saved on this device only — not a student account. Coins are virtual, for play only: no purchases, no real prizes.",
  avatar:"Avatar color:",map:"Music Islands Map",
  mapNote:"Five islands are open now; the rest are coming soon. No chat, no public child profiles.",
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
  composerPrompt:a=>a==="composer"?"Listen to the famous excerpt. Who is the composer?":
   a==="piece"?"Listen to the famous excerpt. What is it called?":
   "Listen. Who composed it, and what is it called?",
  hint:"💡 Hint",fact:f=>`Music fact: ${f}`,
  accessories:["No accessory","Crown","Hat","Star"],
  stats:(p,l)=>`Level ${l} · ${p.xp} XP · ${p.coins} virtual coins · correct ${p.correct}/${p.answered}`},
 he:{dir:"rtl",title:"עולם המוזיקה של סאלי (Sally Music World)",sub:"שחקו, האזינו ואספו כוכבי מוזיקה",
  langBtn:"עברית",soundOn:"הצליל (Note) פועל",soundOff:"הצליל (Note) מושתק",vol:"עוצמת הצליל (Note)",
  guest:"מצב אורח",guestNote:"התקדמות האורח (נקודות ניסיון, מטבעות ותגים) נשמרת במכשיר זה בלבד — לא בחשבון תלמיד. המטבעות וירטואליים למשחק בלבד: אין רכישות ואין פרסים אמיתיים.",
  avatar:"צבע הדמות:",map:"מפת איי המוזיקה",
  mapNote:"חמישה איים פתוחים כעת; השאר בקרוב. אין צ׳אט ואין פרופילים ציבוריים לילדים.",
  soon:"בקרוב 🔒",play:"שחקו",back:"← חזרה למפה",diff:"רמה",
  diffs:["מתחילים — עם צליל ייחוס (Reference Note) דו (Do / C)","בינוני — כל הצלילים (Notes) עם ייחוס","מתקדמים — שמיעה מוחלטת (Absolute Pitch), ללא ייחוס"],
  mode:"מצב",modes:["זיהוי הסולם (Scale)","בניית הסולם (Scale)"],
  listen:"▶ האזינו",replay:"↻ האזנה חוזרת",next:"השאלה הבאה ←",
  booking:"חזרה להרשמה ולשיעורים (Lesson)",
  notePrompt:"האזינו לצליל (Note) הייחוס (Reference Note) דו (Do / C), ולאחר מכן לצליל (Note) הסודי. מהו הצליל (Note) הסודי?",
  notePromptAdv:"האזינו לצליל (Note) הסודי ללא ייחוס. מהו?",
  scalePrompt:"האזינו לסולם (Scale) כולו. האם הוא מז׳ורי (Major) או מינורי (Minor)?",
  buildPrompt:k=>`בנו את הסולם (Scale) ${k==="major"?"מז׳ורי (Major)":"מינורי (Minor)"}: בחרו צעד שלם (Whole Step) או חצי צעד (Half Step) לפי הסדר.`,
  major:"מז׳ורי (Major)",minor:"מינורי (Minor)",whole:"צעד שלם (Whole Step)",half:"חצי צעד (Half Step)",
  right:(c,x)=>`כל הכבוד! ✓ +${c} מטבעות, +${x} נקודות ניסיון.`,
  wrong:a=>`ניסיון יפה! התשובה הנכונה: ${a}. האזינו שוב ונסו בשאלה הבאה.`,
  newBadge:b=>`תג חדש: ${b} 🏅`,
  composerPrompt:a=>a==="composer"?"האזינו ליצירה (Piece) המפורסמת. מי המלחין (Composer)?":
   a==="piece"?"האזינו ליצירה (Piece) המפורסמת. מה שמה?":
   "האזינו. מי הלחין אותה ומה שמה?",
  hint:"💡 רמז",fact:f=>`עובדה מוזיקלית: ${f}`,
  accessories:["ללא אביזר","כתר","כובע","כוכב"],
  stats:(p,l)=>`רמה ${l} · ${p.xp} נקודות ניסיון · ${p.coins} מטבעות וירטואליים · תשובות נכונות ${p.correct}/${p.answered}`}};
const t=()=>T[lang];
const noteName=id=>{const n=NOTES.find(x=>x.id===id);return n[lang]||n.en;};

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
  const b=BADGES.find(x=>x.id===id);return b?`<span class="badge">🏅 ${b[lang]||b.en}</span>`:"";}).join("");
 const av=$("avatar");av.style.background=AVATAR_BG[progress.avatar?.color]||AVATAR_BG.burgundy;
 av.textContent=ACCESSORY[progress.avatar?.accessory]||"♪";
 $("accessory").value=progress.avatar?.accessory||"none";}
function renderMap(){
 $("map").innerHTML=ISLANDS.map(i=>`<button type="button" role="listitem"
  class="island${i.playable?"":" locked"}" data-island="${i.id}"
  ${i.playable?"":"disabled aria-disabled=\"true\""}>
  <span class="icon">${i.playable?"♪":"🔒"}</span>
  <strong>${i[lang]||i.en}</strong><br>
  <span class="small">${i.playable?t().play:t().soon}</span></button>`).join("");
 document.querySelectorAll("[data-island]").forEach(b=>
  b.onclick=()=>startGame(b.dataset.island));}
function renderLang(){
 document.documentElement.lang=lang;document.documentElement.dir=t().dir;
 $("worldTitle").textContent=t().title;$("worldSub").textContent=t().sub;
 $("soundLabel").textContent=muted?t().soundOff:t().soundOn;
 $("volLabel").textContent=t().vol;$("vol").setAttribute("aria-label",t().vol);$("guestLabel").textContent=t().guest;
 $("guestNote").textContent=t().guestNote;$("avatarLabel").textContent=t().avatar;
 $("mapTitle").textContent=t().map;$("mapNote").textContent=t().mapNote;
 $("backBtn").textContent=t().back;$("diffLabel").textContent=t().diff;
 [...$("difficulty").options].forEach((o,i)=>o.textContent=t().diffs[i]);
 $("modeLabel").textContent=t().mode;
 [...$("scaleMode").options].forEach((o,i)=>o.textContent=t().modes[i]);
 $("playBtn").textContent=t().listen;$("replayBtn").textContent=t().replay;
 $("nextBtn").textContent=t().next;$("hintBtn").textContent=t().hint;$("bookingLink").textContent=t().booking;
 [...$("accessory").options].forEach((o,i)=>o.textContent=t().accessories[i]);
 renderProfile();renderMap();
 if(currentGame&&question)renderQuestion(false);}
document.addEventListener("sally-lang",e=>{
 lang=["ar","en","he"].includes(e.detail.lang)?e.detail.lang:"ar";
 try{localStorage.setItem("sally-music-world-lang",lang);}catch{}
 renderLang();
 if(currentGame==="note_runner"){renderQuestMap();drawRunner();}});
$("soundBtn").onclick=()=>{muted=!muted;
 $("soundBtn").setAttribute("aria-pressed",String(!muted));renderLang();};
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{
 progress.avatar={...progress.avatar,color:b.dataset.color};save();renderProfile();});
$("accessory").onchange=e=>{progress.avatar={...progress.avatar,accessory:e.target.value};
 save();renderProfile();};

// --- Games ---
let currentGame=null,question=null,answered=false,buildStep=0;
function startGame(id){
 if(id==="note_runner"){currentGame=id;$("gameCard").classList.add("hidden");
  $("runnerCard").classList.remove("hidden");renderQuestMap();drawRunner();
  $("runnerCard").scrollIntoView({behavior:"smooth"});return;}
 $("runnerCard").classList.add("hidden");stopRunner();
 currentGame=id;$("gameCard").classList.remove("hidden");
 const isl=ISLANDS.find(i=>i.id===id);
 $("gameTitle").textContent=isl[lang]||isl.en;
 $("modeWrap").classList.toggle("hidden",id!=="scale_explorer");
 newQuestion();$("gameCard").scrollIntoView({behavior:"smooth"});}
$("backBtn").onclick=()=>{$("gameCard").classList.add("hidden");currentGame=null;};
$("runnerBackBtn").onclick=()=>{stopRunner();$("runnerCard").classList.add("hidden");currentGame=null;};
$("difficulty").onchange=()=>{if(currentGame)newQuestion();};
$("scaleMode").onchange=()=>{if(currentGame==="scale_explorer")newQuestion();};
function newQuestion(){
 answered=false;buildStep=0;$("feedback").innerHTML="";
 $("nextBtn").classList.add("hidden");$("replayBtn").disabled=true;
 const diff=$("difficulty").value;
 question=currentGame==="note_detective"?makeNoteQuestion(diff)
  :currentGame==="composer_detective"?makeComposerQuestion(diff)
  :currentGame==="music_logic"?makeLogicQuestion(diff)
  :makeScaleQuestion($("scaleMode").value,diff);
 $("hintBtn").classList.toggle("hidden",
  !(currentGame==="composer_detective"&&question.hint));
 renderQuestion(false);}
function renderQuestion(){
 if(!question)return;
 if(currentGame==="composer_detective"||currentGame==="music_logic"){
  $("prompt").textContent=currentGame==="composer_detective"
   ?t().composerPrompt(question.ask):(question.prompt[lang]||question.prompt.en);
  $("choices").innerHTML=question.choices.map(c=>
   `<button type="button" class="choice" data-answer="${c.id}" ${answered?"disabled":""}>${c[lang]||c.en}</button>`).join("");
 }else if(currentGame==="composer_detective"){
  let at=0;for(const [midi,beats] of question.notes){
   tone(midiFreq(midi),at,Math.max(.45,beats*.55));at+=beats*.55;}
 }else if(currentGame==="music_logic"){
  tone(noteFreq("C"),0,.5);tone(noteFreq("E"),.35,.5);tone(noteFreq("G"),.7,.7);
 }else if(currentGame==="note_detective"){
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
 if(currentGame==="composer_detective"||currentGame==="music_logic"){
  $("prompt").textContent=currentGame==="composer_detective"
   ?t().composerPrompt(question.ask):(question.prompt[lang]||question.prompt.en);
  $("choices").innerHTML=question.choices.map(c=>
   `<button type="button" class="choice" data-answer="${c.id}" ${answered?"disabled":""}>${c[lang]||c.en}</button>`).join("");
 }else if(currentGame==="composer_detective"){
  let at=0;for(const [midi,beats] of question.notes){
   tone(midiFreq(midi),at,Math.max(.45,beats*.55));at+=beats*.55;}
 }else if(currentGame==="music_logic"){
  tone(noteFreq("C"),0,.5);tone(noteFreq("E"),.35,.5);tone(noteFreq("G"),.7,.7);
 }else if(currentGame==="note_detective"){
  if(question.reference){playNote(question.reference);
   setTimeout(()=>playNote(question.target),1000);}
  else playNote(question.target);
 }else playScale(question.root,question.kind);
 $("replayBtn").disabled=false;}
$("playBtn").onclick=playQuestion;
$("replayBtn").onclick=playQuestion;
$("nextBtn").onclick=newQuestion;
$("hintBtn").onclick=()=>{if(question?.hint)
 $("feedback").innerHTML=`<div class="msg warn">💡 ${(question.hint[lang]||question.hint.en)} (${(question.era[lang]||question.era.en)})</div>`;};
function finish(correct,correctLabel,btn){
 answered=true;
 const r=applyAnswer(progress,question,correct);
 progress=r.progress;save();renderProfile();
 document.querySelectorAll(".choice").forEach(c=>c.disabled=true);
 if(btn)btn.classList.add(correct?"right":"wrong");
 const badgeMsg=r.newBadges.map(id=>{const b=BADGES.find(x=>x.id===id);
  return `<div class="msg warn">${t().newBadge(b[lang]||b.en)}</div>`;}).join("");
 $("feedback").innerHTML=`<div class="msg ${correct?"ok":"err"}">${
  correct?t().right(r.award.coins,r.award.xp):t().wrong(correctLabel)}</div>${
  question.fact?`<div class="msg warn">${t().fact((question.fact[lang]||question.fact.en))}</div>`:""}${
  question.why?`<div class="msg warn">${t().fact((question.why[lang]||question.why.en))}</div>`:""}${badgeMsg}`;
 $("nextBtn").classList.remove("hidden");}
function answer(value,btn){
 if(answered)return;
 if(currentGame==="composer_detective"||currentGame==="music_logic"){
  $("prompt").textContent=currentGame==="composer_detective"
   ?t().composerPrompt(question.ask):(question.prompt[lang]||question.prompt.en);
  $("choices").innerHTML=question.choices.map(c=>
   `<button type="button" class="choice" data-answer="${c.id}" ${answered?"disabled":""}>${c[lang]||c.en}</button>`).join("");
 }else if(currentGame==="composer_detective"){
  let at=0;for(const [midi,beats] of question.notes){
   tone(midiFreq(midi),at,Math.max(.45,beats*.55));at+=beats*.55;}
 }else if(currentGame==="music_logic"){
  tone(noteFreq("C"),0,.5);tone(noteFreq("E"),.35,.5);tone(noteFreq("G"),.7,.7);
 }else if(currentGame==="composer_detective"){
  finish(value===question.target,(question.answer[lang]||question.answer.en),btn);
 }else if(currentGame==="music_logic"){
  const ans=question.choices.find(c=>c.id===question.answerId);
  finish(value===question.answerId,(ans[lang]||ans.en),btn);
 }else if(currentGame==="note_detective"){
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

// --- Note Runner: original 3-lane musical adventure (canvas) ---
let run=null,runStage=0,runRaf=null,runPaused=false,pendingMove=null,scaleClimb=0;
const RT={
 ar:{title:"مغامرة عدّاء النغمات (Note) 🏃♪",back:"← العودة إلى الخريطة",
  how:"اركضوا في ثلاث حارات، اجمعوا النغمات (Note) لتسلّق السلم (Scale) الموسيقي، واقفزوا فوق علامات السكوت (Rest)! اسحبوا على الشاشة أو استخدموا الأسهم: يمين/يسار للتبديل، أعلى للقفز، أسفل للانزلاق.",
  start:"▶ ابدأوا المغامرة",pause:"⏸ إيقاف مؤقت",resume:"▶ تابعوا",
  hearts:h=>"❤️".repeat(h),score:s=>`النقاط: ${s}`,notes:n=>`النغمات (Note): ♪ ${n}`,
  locked:"🔒 أكملوا المرحلة السابقة",done:"✓ أُكملت",
  win:(c,x)=>`وصلتم إلى نهاية المرحلة! 🎉 +${c} عملة افتراضية، +${x} نقطة خبرة.`,
  lose:"انتهت القلوب هذه المرة — محاولة جميلة! العبوا مجددًا، فالموسيقى تحب المحاولة الثانية. ♪"},
 en:{title:"Note Runner Adventure 🏃♪",back:"← Back to the map",
  how:"Run in three lanes, collect notes to climb the musical scale, and leap over the rests! Swipe, or use arrow keys: left/right to switch lanes, up to jump, down to slide.",
  start:"▶ Start the adventure",pause:"⏸ Pause",resume:"▶ Resume",
  hearts:h=>"❤️".repeat(h),score:s=>`Score: ${s}`,notes:n=>`Notes: ♪ ${n}`,
  locked:"🔒 Finish the previous stage",done:"✓ Completed",
  win:(c,x)=>`You reached the end of the stage! 🎉 +${c} virtual coins, +${x} XP.`,
  lose:"Out of hearts this time — lovely try! Play again; music loves a second attempt. ♪"},
 he:{title:"הרפתקת רץ הצלילים (Note) 🏃♪",back:"← חזרה למפה",
  how:"רוצו בשלושה נתיבים, אספו צלילים (Note) כדי לטפס בסולם (Scale) המוזיקלי, וקפצו מעל סימני השתיקה (Rest)! החליקו על המסך או השתמשו במקשי החצים: ימינה/שמאלה להחלפה, למעלה לקפיצה, למטה להחלקה.",
  start:"▶ התחילו את ההרפתקה",pause:"⏸ השהיה",resume:"▶ המשיכו",
  hearts:h=>"❤️".repeat(h),score:s=>`ניקוד: ${s}`,notes:n=>`צלילים (Note): ♪ ${n}`,
  locked:"🔒 השלימו את השלב הקודם",done:"✓ הושלם",
  win:(c,x)=>`הגעתם לסוף השלב! 🎉 +${c} מטבעות וירטואליים, +${x} נקודות ניסיון.`,
  lose:"נגמרו הלבבות הפעם — ניסיון יפה! שחקו שוב; המוזיקה אוהבת ניסיון שני. ♪"}};
const rt=()=>RT[lang];
function renderQuestMap(){
 $("runnerTitle").textContent=rt().title;$("runnerHow").textContent=rt().how;
 $("runnerBackBtn").textContent=rt().back;$("runnerStartBtn").textContent=rt().start;
 $("runnerPauseBtn").textContent=runPaused?rt().resume:rt().pause;
 $("questMap").innerHTML=RUNNER_STAGES.map((s,i)=>{
  const unlocked=runnerStageUnlocked(progress,i);
  const done=(progress.runner?.completed||[]).includes(s.id);
  return `<button type="button" class="quest-stage" data-stage="${i}"
   aria-pressed="${runStage===i}" ${unlocked?"":"disabled"}>
   ${i+1}. ${s[lang]||s.en}<br><span class="small">${
    done?rt().done:unlocked?"♪":rt().locked}</span></button>`;}).join("");
 document.querySelectorAll("[data-stage]").forEach(b=>
  b.onclick=()=>{runStage=Number(b.dataset.stage);run=null;renderQuestMap();drawRunner();});
 updateRunnerHud();}
function updateRunnerHud(){
 $("runnerHearts").textContent=rt().hearts(run?run.hearts:3);
 $("runnerScore").textContent=rt().score(run?run.score:0);
 $("runnerNotes").textContent=rt().notes(run?run.notes:0);}
function drawRunner(){
 const cv=$("runnerCanvas"),g=cv.getContext("2d"),W=cv.width,H=cv.height;
 g.clearRect(0,0,W,H);
 // staff-line sky + hills (original art, Sally palette)
 g.strokeStyle="rgba(92,31,46,.35)";g.lineWidth=2;
 for(let i=0;i<5;i++){g.beginPath();g.moveTo(0,36+i*22);g.lineTo(W,36+i*22);g.stroke();}
 g.fillStyle="rgba(185,138,75,.35)";
 g.beginPath();g.ellipse(120,H-70,260,90,0,Math.PI,0);g.fill();
 g.beginPath();g.ellipse(620,H-60,300,110,0,Math.PI,0);g.fill();
 // 3-lane musical path (perspective)
 const horizon=150,laneX=(lane,z)=>W/2+lane*(40+z*150),laneY=z=>horizon+z*(H-horizon-30);
 g.fillStyle="#fff6e3";g.beginPath();
 g.moveTo(laneX(-1.6,0),laneY(0));g.lineTo(laneX(1.6,0),laneY(0));
 g.lineTo(laneX(1.6,1),laneY(1));g.lineTo(laneX(-1.6,1),laneY(1));g.closePath();g.fill();
 g.strokeStyle="#b98a4b";
 [-0.5,0.5].forEach(l=>{g.beginPath();g.moveTo(laneX(l,0),laneY(0));
  g.lineTo(laneX(l,1),laneY(1));g.stroke();});
 const dist=run?run.distance:0;
 if(run)for(const e of run.entities){
  if(e.taken)continue;const ahead=e.at-dist;if(ahead<0||ahead>420)continue;
  const z=1-ahead/420,x=laneX(e.lane,z),y=laneY(z),size=14+z*44;
  g.font=`${size}px serif`;g.textAlign="center";
  g.fillStyle=e.kind==="note"?"#7a2a3d":"#37261f";
  g.fillText(e.kind==="note"?"♪":"𝄽",x,y);}
 // avatar: original round musician with Sally's chosen color/accessory
 const lane=run?run.lane:0,jump=run&&run.airborne>0?46:0,slide=run&&run.sliding>0?16:0;
 const ax=laneX(lane,1),ay=laneY(1)-26-jump+slide;
 g.fillStyle="rgba(55,38,31,.25)";g.beginPath();
 g.ellipse(ax,laneY(1)+4,34,9,0,0,Math.PI*2);g.fill();
 g.fillStyle=AVATAR_BG[progress.avatar?.color]||AVATAR_BG.burgundy;
 g.beginPath();g.arc(ax,ay,30,0,Math.PI*2);g.fill();
 g.lineWidth=3;g.strokeStyle="#b98a4b";g.stroke();
 g.fillStyle="#fffaf1";g.font="30px serif";g.textAlign="center";
 g.fillText(ACCESSORY[progress.avatar?.accessory]||"♪",ax,ay+10);
 // progress ribbon to stage goal
 if(run){g.fillStyle="rgba(92,31,46,.2)";g.fillRect(20,14,W-40,10);
  g.fillStyle="#7a2a3d";g.fillRect(20,14,(W-40)*Math.min(1,run.distance/run.goal),10);}}
function stopRunner(){if(runRaf)cancelAnimationFrame(runRaf);runRaf=null;
 $("runnerPauseBtn").disabled=true;}
function runnerLoop(){
 if(!run||runPaused)return;
 const step=stepRunner(run,pendingMove,5);pendingMove=null;run=step.run;
 for(const ev of step.events){
  if(ev.type==="note"){scaleClimb=(scaleClimb+1)%8;
   tone(noteFreq(NOTES[scaleClimb%7].id,scaleClimb===7?5:4),0,0.5);}
  if(ev.type==="hit")tone(160,0,0.35);
  if(ev.type==="finished"||ev.type==="failed")return endRun();}
 drawRunner();updateRunnerHud();
 runRaf=requestAnimationFrame(runnerLoop);}
function endRun(){
 stopRunner();drawRunner();updateRunnerHud();
 const r=applyRunnerRun(progress,run);progress=r.progress;save();
 renderProfile();renderQuestMap();
 const badgeMsg=r.newBadges.map(id=>{const b=BADGES.find(x=>x.id===id);
  return `<div class="msg warn">${t().newBadge(b[lang]||b.en)}</div>`;}).join("");
 $("runnerFeedback").innerHTML=`<div class="msg ${run.finished?"ok":"warn"}">${
  run.finished?rt().win(r.award.coins,r.award.xp):rt().lose}</div>${badgeMsg}`;}
$("runnerStartBtn").onclick=()=>{audio(); // user gesture: audio allowed
 run=makeRunnerRun(runStage);scaleClimb=0;runPaused=false;
 $("runnerFeedback").innerHTML="";$("runnerPauseBtn").disabled=false;
 renderQuestMap();$("runnerCanvas").focus();stopRunner();
 $("runnerPauseBtn").disabled=false;runnerLoop();};
$("runnerPauseBtn").onclick=()=>{runPaused=!runPaused;renderQuestMap();
 if(!runPaused)runnerLoop();};
document.querySelectorAll("[data-move]").forEach(b=>
 b.onclick=()=>{pendingMove=b.dataset.move;});
document.addEventListener("keydown",e=>{
 if(currentGame!=="note_runner"||!run)return;
 const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"jump",ArrowDown:"slide"};
 if(map[e.key]){pendingMove=map[e.key];e.preventDefault();}});
let touchStart=null;
$("runnerCanvas").addEventListener("touchstart",e=>{
 touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
$("runnerCanvas").addEventListener("touchend",e=>{
 if(!touchStart)return;
 const dx=e.changedTouches[0].clientX-touchStart.x;
 const dy=e.changedTouches[0].clientY-touchStart.y;touchStart=null;
 if(Math.abs(dx)<24&&Math.abs(dy)<24){pendingMove="jump";return;}
 pendingMove=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy<0?"jump":"slide");
},{passive:true});
