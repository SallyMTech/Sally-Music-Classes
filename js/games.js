import {NOTES,ISLANDS,BADGES,noteFreq,scaleFreqs,scaleStepPattern,
 makeNoteQuestion,makeScaleQuestion,applyAnswer,emptyGuestProgress,
 levelForXp,RUNNER_STAGES,makeRunnerRun,stepRunner,applyRunnerRun,
 runnerStageUnlocked,makeComposerQuestion,makeLogicQuestion,midiFreq,
 makeIntervalQuestion,makeRhythmQuestion,scoreRhythmTaps,makePianoQuestion,
 pianoKeyMidi,PIANO_KEYS,makeMemoryQuestion,makeChordQuestion,CHROMATIC_NOTES,dailyChallenge,starsForMastery,levelProgress,SFX_CUES} from "./games-logic.mjs";
const $=id=>document.getElementById(id);
// Stay-in-place (Sally, 2026-12-31: answering made the page "disappear"
// and she lost her place in ALL games). Answering mutates height above
// the tapped button (profile/map/session re-render) and below it
// (feedback/next), and iOS Safari has no scroll anchoring, so the
// viewport jumps. keepPlace pins the tapped element's viewport top
// across the mutation; focusNoScroll never scrolls on focus.
function keepPlace(el,fn){
 if(!el||!el.getBoundingClientRect||!el.isConnected){fn();return;}
 const top=el.getBoundingClientRect().top;fn();
 const fix=()=>{if(!el.isConnected)return;
  const d=el.getBoundingClientRect().top-top;
  if(Math.abs(d)>1)scrollInstant(d);};
 fix();requestAnimationFrame(fix);setTimeout(fix,80);}
function scrollInstant(d){
 const root=document.documentElement,old=root.style.scrollBehavior;
 root.style.scrollBehavior="auto";window.scrollBy(0,d);
 root.style.scrollBehavior=old;}
// After answering, feedback + next must be visible without hunting:
// one minimal instant scroll only if they sit below the fixed bars.
function revealIfNeeded(el){
 if(!el||!el.isConnected)return;
 const r=el.getBoundingClientRect();
 if(r.bottom>window.innerHeight-120)scrollInstant(r.bottom-(window.innerHeight-120));
 else if(r.top<140)scrollInstant(r.top-140);}
function focusNoScroll(el){if(!el)return;
 try{el.focus({preventScroll:true});}catch{el.focus();}}
// Opening a game must land with the question AND its answers visible
// on a phone (live check 2026-12-31: Music Logic answers started
// below the fold). Scroll so the prompt sits under the sticky bars;
// if the choices still overflow, align their bottom above the
// bottom bars instead.
function landOnQuestion(promptEl,choicesEl){
 (window.requestAnimationFrame||(f=>f()))(()=>{
  if(!promptEl||!promptEl.isConnected)return;
  const topBar=150,bottomBar=120;
  const p=promptEl.getBoundingClientRect();
  let y=window.scrollY+p.top-topBar;
  if(choicesEl&&choicesEl.isConnected){
   const c=choicesEl.getBoundingClientRect();
   const cBottom=window.scrollY+c.bottom;
   if(cBottom-y>window.innerHeight-bottomBar)
    y=Math.min(cBottom-(window.innerHeight-bottomBar),window.scrollY+p.top-90);
  }
  const reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({top:Math.max(0,y),behavior:reduced?"auto":"smooth"});
 });}
const LS_KEY="sally-music-world-guest-v1";
const lsGet=k=>{try{return localStorage.getItem(k);}catch{return null;}};
let lang=["ar","en","he"].includes(lsGet("sally-lang"))?lsGet("sally-lang"):["ar","en","he"].includes(lsGet("sally-music-world-lang"))?lsGet("sally-music-world-lang"):"ar";
let progress=(()=>{try{const p={...emptyGuestProgress(),
 ...JSON.parse(lsGet(LS_KEY)||"{}")};
 if(!Array.isArray(p.badges))p.badges=[];if(!Array.isArray(p.awardedIds))p.awardedIds=[];
 if(!Array.isArray(p.dailyDone))p.dailyDone=[];
 if(!p.byGame||typeof p.byGame!=="object")p.byGame=emptyGuestProgress().byGame;
 if(!p.runner||typeof p.runner!=="object")p.runner={completed:[],bestNotes:0};
 if(!Array.isArray(p.runner.completed))p.runner.completed=[];
 if(!Number.isFinite(p.runner.bestNotes)||p.runner.bestNotes<0)p.runner.bestNotes=0;
 for(const k of Object.keys(p.byGame))if(!Number.isFinite(p.byGame[k])||p.byGame[k]<0)p.byGame[k]=0;
 for(const k of ["xp","coins","correct","answered","streak","bestStreak"])if(!Number.isFinite(p[k])||p[k]<0)p[k]=0;
 if(!p.avatar||typeof p.avatar!=="object")p.avatar={color:"burgundy",accessory:"none"};
 return p;}catch{return emptyGuestProgress();}})();
const save=()=>{try{localStorage.setItem(LS_KEY,JSON.stringify(progress));}catch{}};
const T={
 ar:{dir:"rtl",title:"عالم سالي الموسيقي (Sally Music World)",sub:"استمتعوا باللعب والاستماع، واجمعوا النجوم الموسيقية",
  langBtn:"English",soundOn:"الصوت يعمل",soundOff:"الصوت صامت",vol:"مستوى صوت التمارين (Voice / Exercise Volume)",sfxVol:"مستوى المؤثرات",
  guest:"وضع الضيف",guestNote:"تقدّم الضيف (النقاط والعملات والشارات) محفوظ على هذا الجهاز فقط، وليس حساب طالب. العملات افتراضية للعب فقط — لا شراء ولا جوائز حقيقية.",
  avatar:"لون الشخصية:",map:"خريطة الجزر الموسيقية",
  mapNote:"عشر جزر مفتوحة الآن. لا توجد محادثة ولا ملفات عامة للأطفال.",
  soon:"قريبًا 🔒",play:"ابدأوا اللعب",back:"← العودة إلى الخريطة",diff:"المستوى",
  diffs:["مبتدئ (Beginner)","متوسط (Medium)","متقدم (Advanced)"],
  mode:"النمط",modes:["تعرّف على السلم (Scale)","ابنِ السلم (Scale)"],
  listen:"▶ استمعوا",replay:"↻ إعادة السماع",next:"السؤال التالي ←",
  booking:"العودة إلى صفحة التسجيل والدروس",
  notePrompt:"استمعوا إلى النغمة المرجعية (Reference Note) دو (Do / C)، ثم النغمة (Note) السرية. ما هي النغمة (Note) السرية؟",
  notePromptAdv:"استمعوا إلى النغمة (Note) السرية بدون مرجع. ما هي؟",
  scalePrompt:"استمعوا إلى السلم (Scale) كاملًا. هل هو ماجور (Major) أم مينور (Minor)؟",
  buildPrompt:k=>`ابنوا السلم (Scale) ${k==="major"?"الماجور (Major)":"المينور (Minor)"}: اختاروا خطوة «كاملة» (Whole Step) أو «نصف» (Half Step) بالترتيب.`,
  major:"ماجور (Major)",minor:"مينور (Minor)",whole:"خطوة كاملة (Whole Step)",half:"نصف خطوة (Half Step)",
  right:(c,x)=>`أحسنت! ✓ +${c} عملة، +${x} نقطة خبرة.`,
  wrong:a=>`محاولة جميلة! الإجابة الصحيحة: ${a}. استمعوا إليها مجددًا، وستحسنون في السؤال التالي.`,
  newBadge:b=>`شارة جديدة: ${b} 🏅`,
  composerPrompt:a=>a==="composer"?"استمعوا إلى المقطوعة المشهورة. من هو الملحن (Composer)؟":
   a==="piece"?"استمعوا إلى المقطوعة المشهورة. ما اسمها؟":
   "استمعوا إلى المقطوعة. من الملحن (Composer) وما اسمها؟",
  hint:"💡 تلميح",fact:f=>`معلومة موسيقية: ${f}`,
  daily:"⭐ تحدي اليوم",dailyDone:"أُنجز تحدي اليوم ✓",combo:n=>n>1?`🔥 سلسلة ${n}`:"",intervalPrompt:"استمعوا إلى نغمتين. ما المسافة (Interval) بينهما؟",rhythmPrompt:"استمعوا إلى نمط الإيقاع (Rhythm)، ثم انقروا الوسادة بنفس التوقيت.",rhythmStart:"🥁 ابدأوا النقر",rhythmTap:"انقروا هنا!",rhythmResult:(h,tot,st)=>`أصبتم ${h} من ${tot} — ${"★".repeat(st)}${"☆".repeat(3-st)}`,pianoPrompt:"استمعوا إلى اللحن (Melody) ثم اعزفوه على مفاتيح البيانو (Piano Keys) بنفس الترتيب.",memoryPrompt:"استمعوا إلى اللحن (Melody) السري، ثم استمعوا إلى الخيارات واختاروا المطابق.",melodyOption:n=>`اللحن (Melody) ${n}`,listenOption:n=>`▶ سماع ${n}`,yourTurn:"دوركم الآن!",
  accessories:["بدون إكسسوار","تاج","قبعة","نجمة"],
  session:(n,tot,c)=>`الجولة (Session): السؤال ${n} من ${tot} · إجابات صحيحة: ${c}`,
  sessionTitle:"انتهت الجولة (Session) 🎉",
  sessionSummary:(c,tot,coins,xp)=>`أجبتم عن ${c} من ${tot} إجابات صحيحة · +${coins} عملة افتراضية (Virtual Coins) · +${xp} نقطة خبرة (XP)`,
  sessionMsg:c=>c>=5?"علامة كاملة! أنتم نجوم موسيقى (Music Stars) حقيقيون ⭐":
   c>=3?"عمل رائع! واصلوا العزف والاستماع 🎵":
   "محاولة جميلة! كل جولة (Session) تجعل أذنكم الموسيقية (Musical Ear) أقوى 🎧",
  playAgain:"↻ جولة (Session) جديدة",listenFirst:"اضغطوا «استمعوا» أولًا 🎧",retry:"المحاولة من جديد",mistake:"موضع الخطأ",correct:"الإجابة الصحيحة",why:"سبب الإجابة",backMap:"العودة إلى الخريطة",nextGame:"اللعبة التالية",mutedWarn:"الصوت صامت حاليًا. يرجى تشغيله من القائمة للاستماع إلى السؤال.",review:"مراجعة الجولة",
  stats:(p,l)=>`المستوى ${l} · ${p.xp} نقطة خبرة · ${p.coins} عملة افتراضية · إجابات صحيحة ${p.correct}/${p.answered}`},
 en:{dir:"ltr",title:"Sally Music World",sub:"Play, listen, and collect music stars",
  langBtn:"العربية",soundOn:"Sound on",soundOff:"Sound off",vol:"Exercise volume",sfxVol:"Effects (SFX) volume",
  guest:"Guest mode",guestNote:"Guest progress (XP, coins, badges) is saved on this device only — not a student account. Coins are virtual, for play only: no purchases, no real prizes.",
  avatar:"Avatar color:",map:"Music Islands Map",
  mapNote:"Ten islands are open now. No chat, no public child profiles.",
  soon:"Coming soon 🔒",play:"Play",back:"← Back to the map",diff:"Difficulty",
  diffs:["Beginner","Medium","Advanced"],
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
  daily:"⭐ Daily challenge",dailyDone:"Daily challenge done ✓",combo:n=>n>1?`🔥 Combo ${n}`:"",intervalPrompt:"Hear two notes. What is the interval between them?",rhythmPrompt:"Listen to the rhythm pattern, then tap the pad with the same timing.",rhythmStart:"🥁 Start tapping",rhythmTap:"Tap here!",rhythmResult:(h,tot,st)=>`You hit ${h} of ${tot} — ${"★".repeat(st)}${"☆".repeat(3-st)}`,pianoPrompt:"Listen to the melody, then play it back on the piano keys in order.",memoryPrompt:"Hear the secret melody, then listen to the options and pick the match.",melodyOption:n=>`Melody ${n}`,listenOption:n=>`▶ Hear ${n}`,yourTurn:"Your turn!",
  accessories:["No accessory","Crown","Hat","Star"],
  session:(n,tot,c)=>`Session: question ${n} of ${tot} · correct: ${c}`,
  sessionTitle:"Session complete 🎉",
  sessionSummary:(c,tot,coins,xp)=>`You answered ${c} of ${tot} correctly · +${coins} virtual coins · +${xp} XP`,
  sessionMsg:c=>c>=5?"A perfect score! You are real music stars ⭐":
   c>=3?"Lovely work! Keep playing and listening 🎵":
   "Good try! Every session makes your musical ear stronger 🎧",
  playAgain:"↻ Play another session",listenFirst:"Tap Listen first 🎧",retry:"Try again",mistake:"The mistake",correct:"Correct solution",why:"Why",backMap:"Back to the map",nextGame:"Next game",mutedWarn:"Sound is muted — turn it on in the menu to hear the question.",review:"Session review",
  stats:(p,l)=>`Level ${l} · ${p.xp} XP · ${p.coins} virtual coins · correct ${p.correct}/${p.answered}`},
 he:{dir:"rtl",title:"עולם המוזיקה של סאלי (Sally Music World)",sub:"שחקו, האזינו ואספו כוכבי מוזיקה",
  langBtn:"עברית",soundOn:"הצליל (Note) פועל",soundOff:"הצליל (Note) מושתק",vol:"עוצמת תרגילי השמיעה (Exercise Volume)",sfxVol:"עוצמת האפקטים",
  guest:"מצב אורח",guestNote:"התקדמות האורח (נקודות ניסיון, מטבעות ותגים) נשמרת במכשיר זה בלבד — לא בחשבון תלמיד. המטבעות וירטואליים למשחק בלבד: אין רכישות ואין פרסים אמיתיים.",
  avatar:"צבע הדמות:",map:"מפת איי המוזיקה",
  mapNote:"עשרה איים פתוחים כעת. אין צ׳אט ואין פרופילים ציבוריים לילדים.",
  soon:"בקרוב 🔒",play:"שחקו",back:"← חזרה למפה",diff:"רמה",
  diffs:["מתחילים (Beginner)","בינוני (Medium)","מתקדמים (Advanced)"],
  mode:"מצב",modes:["זיהוי הסולם (Scale)","בניית הסולם (Scale)"],
  listen:"▶ האזינו",replay:"↻ האזנה חוזרת",next:"השאלה הבאה ←",
  booking:"חזרה להרשמה ולשיעורים",
  notePrompt:"האזינו לצליל (Note) הייחוס (Reference Note) דו (Do / C), ולאחר מכן לצליל (Note) הסודי. מהו הצליל (Note) הסודי?",
  notePromptAdv:"האזינו לצליל (Note) הסודי ללא ייחוס. מהו?",
  scalePrompt:"האזינו לסולם (Scale) כולו. האם הוא מז׳ורי (Major) או מינורי (Minor)?",
  buildPrompt:k=>`בנו את הסולם (Scale) ${k==="major"?"מז׳ורי (Major)":"מינורי (Minor)"}: בחרו צעד שלם (Whole Step) או חצי צעד (Half Step) לפי הסדר.`,
  major:"מז׳ורי (Major)",minor:"מינורי (Minor)",whole:"צעד שלם (Whole Step)",half:"חצי צעד (Half Step)",
  right:(c,x)=>`כל הכבוד! ✓ +${c} מטבעות, +${x} נקודות ניסיון.`,
  wrong:a=>`ניסיון יפה! התשובה הנכונה: ${a}. האזינו שוב ונסו בשאלה הבאה.`,
  newBadge:b=>`תג חדש: ${b} 🏅`,
  composerPrompt:a=>a==="composer"?"האזינו ליצירה המפורסמת. מי המלחין (Composer)?":
   a==="piece"?"האזינו ליצירה המפורסמת. מה שמה?":
   "האזינו. מי הלחין אותה ומה שמה?",
  hint:"💡 רמז",fact:f=>`עובדה מוזיקלית: ${f}`,
  daily:"⭐ אתגר היום",dailyDone:"אתגר היום הושלם ✓",combo:n=>n>1?`🔥 רצף ${n}`:"",intervalPrompt:"האזינו לשני צלילים. מה המרווח (Interval) ביניהם?",rhythmPrompt:"האזינו לדפוס הקצב (Rhythm), ואז הקישו על המשטח באותו תזמון.",rhythmStart:"🥁 התחילו להקיש",rhythmTap:"הקישו כאן!",rhythmResult:(h,tot,st)=>`פגעתם ב־${h} מתוך ${tot} — ${"★".repeat(st)}${"☆".repeat(3-st)}`,pianoPrompt:"האזינו למנגינה (Melody) ואז נגנו אותה על קלידי הפסנתר (Piano Keys) באותו סדר.",memoryPrompt:"האזינו למנגינה (Melody) הסודית, ואז האזינו לאפשרויות ובחרו את המתאימה.",melodyOption:n=>`מנגינה (Melody) ${n}`,listenOption:n=>`▶ האזנה ${n}`,yourTurn:"תורכם עכשיו!",
  accessories:["ללא אביזר","כתר","כובע","כוכב"],
  session:(n,tot,c)=>`הסבב (Session): שאלה ${n} מתוך ${tot} · תשובות נכונות: ${c}`,
  sessionTitle:"הסבב (Session) הסתיים 🎉",
  sessionSummary:(c,tot,coins,xp)=>`עניתם נכון על ${c} מתוך ${tot} · +${coins} מטבעות וירטואליים (Virtual Coins) · +${xp} נקודות ניסיון (XP)`,
  sessionMsg:c=>c>=5?"ציון מלא! אתם כוכבי מוזיקה (Music Stars) אמיתיים ⭐":
   c>=3?"עבודה נהדרת! המשיכו לנגן ולהאזין 🎵":
   "ניסיון יפה! כל סבב (Session) מחזק את האוזן המוזיקלית (Musical Ear) שלכם 🎧",
  playAgain:"↻ שחקו סבב (Session) נוסף",listenFirst:"הקישו האזינו קודם 🎧",retry:"נסו שוב",mistake:"הטעות",correct:"הפתרון הנכון",why:"למה",backMap:"חזרה למפה",nextGame:"המשחק הבא",mutedWarn:"הצליל מושתק — הפעילו אותו בתפריט כדי לשמוע את השאלה.",review:"סקירת הסבב",
  stats:(p,l)=>`רמה ${l} · ${p.xp} נקודות ניסיון · ${p.coins} מטבעות וירטואליים · תשובות נכונות ${p.correct}/${p.answered}`}};
const t=()=>T[lang];
const noteName=id=>{const n=CHROMATIC_NOTES.find(x=>x.id===id)||NOTES.find(x=>x.id===id);return n?(n[lang]||n.en):id;};

// --- Web Audio: created/resumed ONLY inside a user gesture (button tap) ---
let ctx=null;
// Separate, remembered audio preferences: exercise/prompt volume, SFX
// volume, and one mute. Music/narration keep their own controls elsewhere.
const AUDIO_KEY="sally-game-audio-v1";
const audioPrefs=(()=>{try{const a={muted:false,prompt:70,sfx:60,
 ...JSON.parse(localStorage.getItem(AUDIO_KEY)||"{}")};
 for(const k of ["prompt","sfx"])a[k]=Number.isFinite(a[k])?Math.min(100,Math.max(0,a[k])):k==="prompt"?70:60;
 return a;}catch{return {muted:false,prompt:70,sfx:60};}})();
let muted=!!audioPrefs.muted,earPromptUntil=0,promptNodes=[],promptTimers=[];
let feedbackGeneration=0,feedbackSource=null,feedbackGain=null;
const feedbackBuffers=new Map();
function stopFeedbackVoice(){
 feedbackGeneration++;
 if(feedbackSource){try{feedbackSource.stop();}catch{} try{feedbackSource.disconnect();}catch{}}
 if(feedbackGain)try{feedbackGain.disconnect();}catch{}
 feedbackSource=null;feedbackGain=null;
}
function feedbackBuffer(ac,ok){
 const key=ok?"correct":"retry";
 if(!feedbackBuffers.has(key)){
  const url=new URL("../assets/audio/feedback-ar-"+key+".mp3",import.meta.url);
  feedbackBuffers.set(key,fetch(url).then(r=>{if(!r.ok)throw Error("Audio unavailable");return r.arrayBuffer();}).then(b=>ac.decodeAudioData(b)).catch(()=>{feedbackBuffers.delete(key);return null;}));
 }
 return feedbackBuffers.get(key);
}
function playFeedbackVoice(ok,delay){
 stopFeedbackVoice();
 if(lang!=="ar"||muted||Number($("sfxVol").value)===0)return;
 const generation=feedbackGeneration,ac=audio(),startAt=ac.currentTime+delay;
 feedbackBuffer(ac,ok).then(buffer=>{
  if(!buffer||generation!==feedbackGeneration||muted||lang!=="ar"||Number($("sfxVol").value)===0)return;
  const start=Math.max(ac.currentTime,startAt);
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=buffer;gain.gain.value=Number($("sfxVol").value)/100;
  source.connect(gain).connect(master);feedbackSource=source;feedbackGain=gain;
  holdBg((start-ac.currentTime+buffer.duration)*1000+150);
  source.onended=()=>{try{source.disconnect();gain.disconnect();}catch{}if(feedbackSource===source){feedbackSource=null;feedbackGain=null;}};
  source.start(start);
 });
}
document.addEventListener("sally-audio-start",e=>{if(e.detail!=="games")stopPrompt();});
function stopPrompt(){stopFeedbackVoice();promptTimers.forEach(clearTimeout);promptTimers=[];promptNodes.forEach(n=>{try{n.stop();}catch{}try{n.disconnect();}catch{}});promptNodes=[];earPromptUntil=0;}
const saveAudioPrefs=()=>{try{localStorage.setItem(AUDIO_KEY,JSON.stringify(
 {muted,prompt:Number($("vol").value),sfx:Number($("sfxVol").value)}));}catch{}};
let master=null;
function audio(){if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();
 master=ctx.createGain();master.gain.value=0.85;
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=6;
 master.connect(comp).connect(ctx.destination);}
 if(ctx.state==="suspended")ctx.resume();return ctx;}
// Game notes pause the background recording for exactly their length,
// so ear-training prompts are heard cleanly and Bach resumes after.
const holdBg=ms=>{if(window.SallyBackgroundMusic)window.SallyBackgroundMusic.holdFor(ms);};
function startGameAudio(){document.dispatchEvent(new CustomEvent("sally-audio-start",{detail:"games"}));if(window.SallyListen)SallyListen.stop();}
function tone(freq,delay=0,dur=0.9){startGameAudio();
 if(muted)return;holdBg((delay+dur)*1000+200);const ac=audio(),t0=ac.currentTime+delay;
 const osc=ac.createOscillator(),gain=ac.createGain();
 osc.type="triangle";osc.frequency.value=freq;
 const vol=($("vol").value/100)*0.25;
 gain.gain.setValueAtTime(0,t0);
 gain.gain.linearRampToValueAtTime(vol,t0+0.03);
 gain.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
 osc.connect(gain).connect(master);osc.start(t0);osc.stop(t0+dur+0.05);promptNodes.push(osc,gain);
 const harm=ac.createOscillator(),hg=ac.createGain();harm.type="sine";
 harm.frequency.value=freq*2;hg.gain.setValueAtTime(vol*0.35,t0);
 hg.gain.exponentialRampToValueAtTime(0.0001,t0+dur*0.6);
 harm.connect(hg).connect(master);harm.start(t0);harm.stop(t0+dur);promptNodes.push(harm,hg);}
const playNote=id=>tone(noteFreq(id));
const playMidi=(m,delay=0,dur=.8)=>tone(midiFreq(m),delay,dur);
const playMelody=ids=>ids.forEach((id,i)=>tone(noteFreq(id),i*.48,.75));
const fanfare=()=>sfx("correct");
// Original synthesized SFX (see SFX_CUES): celesta-like sine+harmonic,
// short envelope, consistent gain scaled by the SFX slider. Suppressed
// while an ear-training prompt is sounding so cues never mask the notes
// the student must hear; answering clears the suppression first.
function sfx(name){startGameAudio();
 if(muted||performance.now()<earPromptUntil)return;
 const cue=SFX_CUES[name];if(!cue)return;
 holdBg((cue.notes.length*cue.step+cue.dur)*1000+200);const ac=audio(),peak=cue.gain*(Number($("sfxVol").value)/100);
 cue.notes.forEach((m,i)=>{const t0=ac.currentTime+i*cue.step,f=midiFreq(m);
  [[f,"sine",peak],[f*2,"triangle",peak*.35]].forEach(([fr,type,g])=>{
   const o=ac.createOscillator(),gn=ac.createGain();o.type=type;o.frequency.value=fr;
   gn.gain.setValueAtTime(0,t0);gn.gain.linearRampToValueAtTime(g,t0+.015);
   gn.gain.exponentialRampToValueAtTime(.0001,t0+cue.dur);
   o.connect(gn).connect(master);o.start(t0);o.stop(t0+cue.dur+.05);});});}
const playScale=(root,kind)=>scaleFreqs(root,kind).forEach((f,i)=>tone(f,i*0.42,0.8));

// --- Profile / map ---
const AVATAR_BG={burgundy:"#5c1f2e",gold:"#b98a4b",teal:"#1f6f6b",plum:"#6b3a6e"};
const ACCESSORY={none:"♪",crown:"♛",hat:"🎩",star:"★"};
function renderProfile(){
 $("stats").textContent=t().stats(progress,levelForXp(progress.xp))+
  (t().combo(progress.streak||0)?" · "+t().combo(progress.streak||0):"");
 const fill=$("xpFill");if(fill)fill.style.width=Math.round(levelProgress(progress.xp).ratio*100)+"%";
 const today=(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;})();
 const db=$("dailyBtn");if(db){db.textContent=t().daily;
  $("dailyNote").textContent=(progress.dailyDone||[]).includes(today)?t().dailyDone:"";}
 $("badges").innerHTML=progress.badges.map(id=>{
  const b=BADGES.find(x=>x.id===id);return b?`<span class="badge">🏅 ${b[lang]||b.en}</span>`:"";}).join("");
 const av=$("avatar");av.style.background=AVATAR_BG[progress.avatar?.color]||AVATAR_BG.burgundy;
 av.textContent=ACCESSORY[progress.avatar?.accessory]||"♪";
 $("accessory").value=progress.avatar?.accessory||"none";
 document.querySelectorAll(".swatch").forEach(b=>
  b.setAttribute("aria-pressed",String(b.dataset.color===(progress.avatar?.color||"burgundy"))));}
function renderMap(){
 $("map").innerHTML=ISLANDS.map(i=>`<button type="button"
  class="island${i.playable?"":" locked"}" data-island="${i.id}"
  ${i.playable?"":"disabled aria-disabled=\"true\""}>
  <span class="icon">${i.playable?"♪":"🔒"}</span>
  <strong>${i[lang]||i.en}</strong><br>
  <span class="small island-how">${GAME_HOW[i.id]?(GAME_HOW[i.id][lang]||GAME_HOW[i.id].en):""}</span><br>
  <span class="small">${i.playable?t().play:t().soon}</span>
  <span class="stars" aria-hidden="true">${"★".repeat(starsForMastery(progress.byGame?.[i.id]||0))}</span></button>`).join("");
 document.querySelectorAll("[data-island]").forEach(b=>
  // Choosing an island by hand cancels a pending daily challenge, so it
  // can never be marked done inside a different game.
  b.onclick=()=>{pendingDaily=null;startGame(b.dataset.island);});}
function renderLang(){
 document.documentElement.lang=lang;document.documentElement.dir=t().dir;
 $("worldTitle").textContent=t().title;$("worldSub").textContent=t().sub;
 $("soundLabel").textContent=muted?t().soundOff:t().soundOn;
 $("volLabel").textContent=t().vol;$("vol").setAttribute("aria-label",t().vol);$("sfxVolLabel").textContent=t().sfxVol;$("sfxVol").setAttribute("aria-label",t().sfxVol);$("guestLabel").textContent=t().guest;
 $("guestNote").textContent=t().guestNote;$("avatarLabel").textContent=t().avatar;
 $("mapTitle").textContent=t().map;$("mapNote").textContent=t().mapNote;
 $("backBtn").textContent=t().back;$("diffLabel").textContent=t().diff;
 [...$("difficulty").options].forEach((o,i)=>o.textContent=t().diffs[i]);
 $("modeLabel").textContent=t().mode;
 [...$("scaleMode").options].forEach((o,i)=>o.textContent=t().modes[i]);
 $("playBtn").textContent=t().listen;$("replayBtn").textContent=t().replay;
 $("nextBtn").textContent=t().next;$("hintBtn").textContent=t().hint;$("bookingLink").textContent=t().booking;
 [...$("accessory").options].forEach((o,i)=>o.textContent=t().accessories[i]);
 renderProfile();renderMap();renderSession();
 if(currentGame){const isl=ISLANDS.find(i=>i.id===currentGame);
  if(isl)$("gameTitle").textContent=isl[lang]||isl.en;
  if(GAME_HOW[currentGame])$("gameHow").textContent=GAME_HOW[currentGame][lang]||GAME_HOW[currentGame].en;}
 if(currentGame&&question)renderQuestion(false);
 if(lastFeedback)showFeedback(lastFeedback);}
document.addEventListener("sally-lang",e=>{
 stopFeedbackVoice();lang=["ar","en","he"].includes(e.detail.lang)?e.detail.lang:"ar";
 try{localStorage.setItem("sally-music-world-lang",lang);}catch{}
 renderLang();renderChordLang();
 if(currentGame==="note_runner"){renderQuestMap();drawRunner();}});
$("vol").value=audioPrefs.prompt;$("sfxVol").value=audioPrefs.sfx;
$("soundBtn").setAttribute("aria-pressed",String(!muted));
$("vol").addEventListener("input",saveAudioPrefs);
$("sfxVol").addEventListener("input",()=>{saveAudioPrefs();if(feedbackGain)feedbackGain.gain.value=Number($("sfxVol").value)/100;});
$("soundBtn").onclick=()=>{muted=!muted;if(muted)stopFeedbackVoice();saveAudioPrefs();
 $("soundBtn").setAttribute("aria-pressed",String(!muted));renderLang();};
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{
 progress.avatar={...progress.avatar,color:b.dataset.color};save();renderProfile();});
$("accessory").onchange=e=>{progress.avatar={...progress.avatar,accessory:e.target.value};
 save();renderProfile();};
$("dailyBtn").onclick=()=>{const today=(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;})();
 const d=dailyChallenge(today);$("difficulty").value=d.difficulty;
 if(d.game==="note_runner")return startGame(d.game);
 pendingDaily=today;startGame(d.game);if(question)question.daily=today;};

const GAME_HOW={
 note_detective:{ar:"أهلًا وسهلًا بكم في محقق النغمات (Note Detective)! استمعوا إلى دو المرجعية ثم إلى النغمة (Note) السرية، وتأمّلوا مكانها على المدرج (Staff) بعد الإجابة، ثم اختاروا اسمها.",en:"Welcome to Note Detective! Hear reference Do, then the secret note, see its staff place after answering, and choose its name.",he:"ברוכים הבאים לבלש הצלילים! האזינו לדו הייחוס ואז לצליל הסודי, ראו את מקומו בחמשה אחרי התשובה, ובחרו את שמו."},
 scale_explorer:{ar:"استمعوا إلى السلم (Scale) كاملًا، ثم حدّدوا: هل هو ماجور (Major) أم مينور (Minor)؟ النغمة الثالثة هي المفتاح.",en:"Hear the whole scale and decide: major or minor? The third is the key.",he:"האזינו לסולם כולו והחליטו: מז׳ורי או מינורי? הטרצה היא המפתח."},
 composer_detective:{ar:"استمعوا إلى المقطوعة المشهورة، وخمّنوا الملحن (Composer) أو اسمها، مع تلميح لطيف ومعلومة جميلة بعد الإجابة.",en:"Hear the famous excerpt and guess composer or title, with a hint and a fact after answering.",he:"האזינו ליצירה המפורסמת ונחשו מלחין או שם, עם רמז ועובדה אחרי התשובה."},
 music_logic:{ar:"أسئلة قصيرة في المنطق الموسيقي (Music Logic)، مع شرح سبب الإجابة بعد كل سؤال.",en:"Short music-logic questions with a why after every answer.",he:"שאלות היגיון מוזיקלי קצרות עם הסבר למה אחרי כל תשובה."},
 rhythm_quest:{ar:"استمعوا إلى الإيقاع (Rhythm)، ثم انقروا بالتوقيت نفسه. النقرات الزائدة تُنقص النقاط.",en:"Hear the rhythm, then tap in time. Extra taps reduce the score.",he:"האזינו לקצב ואז הקישו באותו תזמון. הקשות מיותרות מורידות ניקוד."},
 interval_lab:{ar:"استمعوا إلى نغمتين، وحدّدوا المسافة (Interval) بينهما واتجاهها.",en:"Hear two notes and name the interval and its direction.",he:"האזינו לשני צלילים וזהו את המרווח וכיוונו."},
 piano_adventure:{ar:"استمعوا إلى اللحن (Melody)، ثم اعزفوه على المفاتيح بالترتيب نفسه.",en:"Hear the melody and play it back on the keys in order.",he:"האזינו למנגינה ונגנו אותה על הקלידים באותו סדר."},
 melodic_memory:{ar:"استمعوا إلى اللحن (Melody) السري، ثم قارنوه بالخيارات واختاروا المطابق.",en:"Hear the secret melody, compare the options, and pick the match.",he:"האזינו למנגינה הסודית, השוו לאפשרויות ובחרו את המתאימה."},
 note_runner:{ar:"تقدّموا في ثلاث حارات، واجمعوا النغمات (Notes)، وتجاوزوا علامات السكوت (Rests). تنتهي كل مرحلة بملخص ونقاط.",en:"Run in three lanes, collect notes and leap over the rests. Each stage ends with a summary and score.",he:"רוצו בשלושה נתיבים, אספו צלילים וקפצו מעל סימני השתיקה. כל שלב מסתיים בסיכום ובניקוד."},
 guess_chord:{ar:"لعبة جديدة: استمعوا إلى الأكورد (Chord)، وتأمّلوا تدوينه الموسيقي (Notation)، وخمّنوه معًا. تبدأ بمستوى سهل، ثم تتدرّج الصعوبة مستوى بعد مستوى.",en:"New game: hear the chord, see its notation, and guess together. It starts easy and grows level by level.",he:"משחק חדש: האזינו לאקורד, ראו את תוויו ונחשו יחד. מתחיל קל ומתקשה שלב אחר שלב."}};
// --- Games ---
let currentGame=null,question=null,pendingDaily=null,answered=false,buildStep=0,pianoStep=0,rhythmTaps=[],rhythmStartAt=0,rhythmTimer=null,listened=false,sessionCounted=false,lastFeedback=null,lastNoteId=null;
// 5-question session mode for every quiz-style game (all except the Note
// Runner, whose stages already end with their own summary). Session state
// is in-memory only: guest XP/coins/badges keep saving per answer exactly
// as before, so leaving or reloading never loses guest progress. Virtual
// coins/XP only — no real money, loot, or chat.
const SESSION_TOTAL=5;
let session=null; // {game,index,answered,correct,coins,xp,results,done}
// Dynamic session text must never enter Listen's exact-text narration:
// js/listen.js skips .harmony-feedback (its dynamic-feedback skip class),
// buttons, and hidden nodes, so the injected bar carries that class.
// TODO(listen): rename to a generic dynamic-skip class in listen.js.
const sessionBar=document.createElement("div");
sessionBar.id="sessionBar";sessionBar.className="harmony-feedback games-session hidden";
sessionBar.style.cssText="margin:.8rem 0";
sessionBar.setAttribute("aria-live","polite");
$("prompt").before(sessionBar);
const listenHint=document.createElement("p");
listenHint.id="listenHint";listenHint.className="harmony-feedback small hidden";
listenHint.setAttribute("aria-live","polite");
$("choices").before(listenHint);
const nextIslandName=from=>{const ids=ISLANDS.map(i=>i.id);
 const n=ISLANDS[(ids.indexOf(from)+1)%ids.length];return n[lang]||n.en;};
function startSession(){
 session={game:currentGame,index:1,answered:0,correct:0,coins:0,xp:0,results:[],done:false};
 renderSession();}
function renderSession(){
 if(!session||!currentGame||currentGame==="note_runner"||session.game!==currentGame){
  sessionBar.innerHTML="";sessionBar.classList.add("hidden");return;}
 sessionBar.classList.remove("hidden");
 const dots=Array.from({length:SESSION_TOTAL},(_,i)=>
  i<session.results.length?(session.results[i].correct?"✓":"✗"):"○").join(" ");
 if(session.done){
  const stars=session.correct>=5?3:session.correct>=3?2:session.correct>=1?1:0;
  sessionBar.innerHTML=`<strong>${t().sessionTitle}</strong>
   <span aria-hidden="true">${"★".repeat(stars)}${"☆".repeat(3-stars)}</span><br>
   ${t().sessionSummary(session.correct,SESSION_TOTAL,session.coins,session.xp)}<br>
   ${t().sessionMsg(session.correct)}<br>
   <span aria-hidden="true">${dots}</span><br><strong>${t().review}:</strong> ${session.results.map((r,i)=>(i+1)+". "+(r.correct?"✓ "+r.label:"✗ "+(r.chosen||"")+" → "+r.label)).join(" · ")}<br>
   <button type="button" id="sessionAgainBtn" style="margin-inline-start:.6rem">${t().playAgain}</button>
   <button type="button" id="sessionMapBtn">${t().backMap}</button>
   <button type="button" id="sessionNextBtn">${t().nextGame}: ${nextIslandName(currentGame)}</button>`;
  $("sessionAgainBtn").onclick=()=>keepPlace($("prompt"),()=>{startSession();newQuestion();});
  $("sessionMapBtn").onclick=()=>$("backBtn").click();
  $("sessionNextBtn").onclick=()=>{const ids=ISLANDS.map(i=>i.id);startGame(ids[(ids.indexOf(currentGame)+1)%ids.length]);};
  return;}
 sessionBar.innerHTML=`<strong>${t().session(session.index,SESSION_TOTAL,session.correct)}</strong>
  <span aria-hidden="true" style="margin-inline-start:.6rem">${dots}</span>
  <div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="${SESSION_TOTAL}"
   aria-valuenow="${session.answered}" aria-label="${t().session(session.index,SESSION_TOTAL,session.correct)}">
  <span style="width:${Math.round(session.answered/SESSION_TOTAL*100)}%"></span></div>`;}
function startGame(id){
 stopFeedbackVoice();clearTimeout(rhythmTimer); // a pending rhythm score must not fire in another game
 if(id==="guess_chord")return startChordGame();
 $("chordCard").classList.add("hidden");
 if(id==="note_runner"){currentGame=id;session=null;renderSession();
  $("gameCard").classList.add("hidden");
  $("runnerCard").classList.remove("hidden");renderQuestMap();drawRunner();
  landOnQuestion($("runnerCanvas"),$("runnerStartBtn"));return;}
 $("runnerCard").classList.add("hidden");stopRunner();
 currentGame=id;$("gameCard").classList.remove("hidden");
 const isl=ISLANDS.find(i=>i.id===id);
 $("gameTitle").textContent=isl[lang]||isl.en;
 $("gameHow").textContent=GAME_HOW[id]?(GAME_HOW[id][lang]||GAME_HOW[id].en):"";
 $("modeWrap").classList.toggle("hidden",id!=="scale_explorer");
 startSession();newQuestion();landOnQuestion($("prompt"),$("choices"));}
$("backBtn").onclick=()=>{stopPrompt();clearTimeout(rhythmTimer);
 $("gameCard").classList.add("hidden");currentGame=null;pendingDaily=null;session=null;renderSession();
 $("mapTitle").scrollIntoView();focusNoScroll($("mapTitle"));};
$("runnerBackBtn").onclick=()=>{stopRunner();$("runnerCard").classList.add("hidden");currentGame=null;$("mapTitle").scrollIntoView();focusNoScroll($("mapTitle"));};
// Changing difficulty/mode by hand starts a fresh session (and cancels a
// pending daily challenge, which has its own fixed difficulty).
$("difficulty").onchange=()=>{if(currentGame&&currentGame!=="note_runner"){
 pendingDaily=null;keepPlace($("prompt"),()=>{startSession();newQuestion();});}};
$("scaleMode").onchange=()=>{if(currentGame==="scale_explorer"){
 pendingDaily=null;keepPlace($("prompt"),()=>{startSession();newQuestion();});}};
function newQuestion(){
 stopPrompt();
 answered=false;sessionCounted=false;lastFeedback=null;listened=currentGame==="music_logic";
 buildStep=0;$("feedback").innerHTML="";$("gameStaff").innerHTML="";
 $("nextBtn").classList.add("hidden");$("replayBtn").disabled=true;
 const diff=$("difficulty").value;
 pianoStep=0;rhythmTaps=[];clearTimeout(rhythmTimer);
 question=currentGame==="note_detective"?makeNoteQuestion(diff,Math.random,lastNoteId)
  :currentGame==="composer_detective"?makeComposerQuestion(diff)
  :currentGame==="music_logic"?makeLogicQuestion(diff)
  :currentGame==="interval_lab"?makeIntervalQuestion(diff)
  :currentGame==="rhythm_quest"?makeRhythmQuestion(diff)
  :currentGame==="piano_adventure"?makePianoQuestion(diff)
  :currentGame==="melodic_memory"?makeMemoryQuestion(diff)
  :makeScaleQuestion($("scaleMode").value,diff);
 if(currentGame==="note_detective")lastNoteId=question.target;
 if(pendingDaily)question.daily=pendingDaily;
 $("hintBtn").classList.toggle("hidden",
  !(currentGame==="composer_detective"&&question.hint));
 if(session&&session.game===currentGame&&!session.done){
  session.index=Math.min(session.answered+1,SESSION_TOTAL);renderSession();}
 renderQuestion(false);}
function choiceButtons(list){return list.map(c=>
 `<button type="button" class="choice" data-answer="${c.id}" ${answered||!listened?"disabled":""}>${c.label}</button>`).join("");}
function staffSVG(midis,labels,ariaLabel){
 const pos={C:28,D:29,E:30,F:31,G:32,A:33,B:34};
 const y=d=>150-d*4.5+126;
 const notes=midis.map((m,i)=>{const names=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
  const name=names[((m%12)+12)%12],letter=name[0],oct=Math.floor(m/12)-1;
  const d=oct*7+({C:0,D:1,E:2,F:3,G:4,A:5,B:6}[letter]);
  return {m,name,letter,oct,d,x:150+i*70,y:y(d)};});
 let out='<svg viewBox="0 0 420 190" role="img" aria-label="'+(ariaLabel||notes.map(n=>n.name+n.oct).join(" "))+'">';
 out+='<rect x="4" y="4" width="412" height="182" rx="14" fill="#fffdf7"/>';
 [30,32,34,36,38].forEach(d=>{out+='<line x1="30" x2="390" y1="'+y(d)+'" y2="'+y(d)+'" class="notation-line"/>';});
 out+='<text x="36" y="92" font-size="44" class="notation-clef">𝄞</text>';
 notes.forEach(n=>{for(let d=28;d>=n.d;d-=2)if(d<30)out+='<line x1="'+(n.x-11)+'" x2="'+(n.x+11)+'" y1="'+y(d)+'" y2="'+y(d)+'" class="notation-line"/>';
  if(n.name.length>1)out+='<text x="'+(n.x-22)+'" y="'+(n.y+6)+'" font-size="22" class="notation-accidental">'+(n.name[1]==="#"?"♯":"♭")+'</text>';
  out+='<ellipse cx="'+n.x+'" cy="'+n.y+'" rx="7" ry="4.6" transform="rotate(-18 '+n.x+' '+n.y+')" class="notation-note"/>';
  out+='<line x1="'+(n.x+(n.d<34?6.5:-6.5))+'" x2="'+(n.x+(n.d<34?6.5:-6.5))+'" y1="'+n.y+'" y2="'+(n.y+(n.d<34?-32:32))+'" class="notation-stem"/>';
  out+='<text x="'+n.x+'" y="176" text-anchor="middle" class="notation-note-name">'+(labels||n.name+n.oct)+'</text>';});
 return out+'</svg>';}
function renderQuestion(){
 if(!question)return;
 const extra=$("extraPlay");extra.innerHTML="";
 if(currentGame==="composer_detective"){
  $("prompt").textContent=t().composerPrompt(question.ask);
  $("choices").innerHTML=choiceButtons(question.choices.map(c=>({id:c.id,label:c[lang]||c.en})));
 }else if(currentGame==="music_logic"||currentGame==="interval_lab"){
  $("prompt").textContent=currentGame==="interval_lab"?t().intervalPrompt:(question.prompt[lang]||question.prompt.en);
  $("choices").innerHTML=choiceButtons(question.choices.map(c=>({id:c.id,label:c[lang]||c.en})));
 }else if(currentGame==="note_detective"){
  $("prompt").textContent=question.reference?t().notePrompt:t().notePromptAdv;
  $("choices").innerHTML=choiceButtons(question.choices.map(id=>({id,label:noteName(id)})));
 }else if(currentGame==="rhythm_quest"){
  $("prompt").textContent=t().rhythmPrompt;
  $("choices").innerHTML="";
  extra.innerHTML=`<div class="rhythm-dots" aria-hidden="true">${question.beats.map(()=>"<span>●</span>").join("")}</div>
   <button type="button" id="rhythmStartBtn" ${answered?"disabled":""}>${t().rhythmStart}</button>
   <button type="button" id="rhythmPad" class="rhythm-pad" disabled>${t().rhythmTap}</button>`;
  $("rhythmStartBtn").onclick=startRhythmTaps;
  $("rhythmPad").addEventListener("pointerdown",e=>{e.preventDefault();tapRhythm();});
  $("rhythmPad").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();tapRhythm();}});
 }else if(currentGame==="piano_adventure"){
  $("prompt").textContent=t().pianoPrompt+` (${Math.min(pianoStep+1,question.sequence.length)}/${question.sequence.length})`;
  $("choices").innerHTML="";
  extra.innerHTML=`<div class="piano-keys" role="group" aria-label="Piano">${PIANO_KEYS.map(k=>
   `<button type="button" class="piano-key" data-key="${k}" ${answered?"disabled":""}>${k==="C5"?noteName("C"):noteName(k)}</button>`).join("")}</div>`;
  extra.querySelectorAll("[data-key]").forEach(b=>b.onclick=()=>pianoTap(b.dataset.key,b));
 }else if(currentGame==="melodic_memory"){
  $("prompt").textContent=t().memoryPrompt;
  extra.innerHTML=`<div class="row">${question.options.map((o,i)=>
   `<button type="button" data-hear="${i}">${t().listenOption(i+1)}</button>`).join("")}</div>`;
  extra.querySelectorAll("[data-hear]").forEach(b=>b.onclick=()=>{
   audio();stopPrompt();playMelody(question.options[Number(b.dataset.hear)]);});
  $("choices").innerHTML=choiceButtons(question.options.map((o,i)=>({id:String(i),label:t().melodyOption(i+1)})));
 }else if(question.mode==="recognize"){
  $("prompt").textContent=t().scalePrompt;
  $("choices").innerHTML=choiceButtons(["major","minor"].map(k=>({id:k,label:t()[k]})));
 }else{
  $("prompt").textContent=t().buildPrompt(question.kind)+` (${Math.min(buildStep+1,7)}/7)`;
  $("choices").innerHTML=["W","H"].map(k=>
   `<button type="button" class="choice" data-step="${k}" ${answered?"disabled":""}>${k==="W"?t().whole:t().half}</button>`).join("");
 }
 const needsListen=!listened&&!answered&&
  ["note_detective","scale_explorer","composer_detective","interval_lab","melodic_memory"].includes(currentGame);
 listenHint.textContent=needsListen?t().listenFirst:"";
 listenHint.classList.toggle("hidden",!needsListen);
 document.querySelectorAll("[data-answer]").forEach(b=>
  b.onclick=()=>answer(b.dataset.answer,b));
 document.querySelectorAll("[data-step]").forEach(b=>
  b.onclick=()=>buildAnswer(b.dataset.step,b));}
function playQuestion(){
 if(!question)return;listened=true;
 if(muted)$("feedback").innerHTML=`<div class="msg warn">${t().mutedWarn}</div>`;
 document.dispatchEvent(new CustomEvent("sally-audio-start",{detail:"games"}));audio();stopPrompt();
 earPromptUntil=performance.now()+4500; // SFX stay silent under the prompt
 if(currentGame==="composer_detective"){
  let at=0;for(const [midi,beats] of question.notes){
   tone(midiFreq(midi),at,Math.max(.45,beats*.55));at+=beats*.55;}
 }else if(currentGame==="music_logic"){
  tone(noteFreq("C"),0,.5);tone(noteFreq("E"),.35,.5);tone(noteFreq("G"),.7,.7);
 }else if(currentGame==="interval_lab"){
  playMidi(question.rootMidi,0,.9);playMidi(question.targetMidi,.85,1.1);
 }else if(currentGame==="rhythm_quest"){
  const beatMs=60000/question.bpm;
  question.offsetsMs.forEach(off=>tone(880,off/1000,.18));
  promptTimers.push(setTimeout(()=>{const b=$("rhythmStartBtn");if(b)focusNoScroll(b);},question.durationMs));
 }else if(currentGame==="piano_adventure"||currentGame==="melodic_memory"){
  playMelody(currentGame==="piano_adventure"?question.sequence:question.target);
 }else if(currentGame==="note_detective"){
  if(question.reference){playNote(question.reference);
   promptTimers.push(setTimeout(()=>playNote(question.target),1000));}
  else playNote(question.target);
 }else playScale(question.root,question.kind);
 $("replayBtn").disabled=false;renderQuestion();}
$("playBtn").onclick=playQuestion;
$("replayBtn").onclick=playQuestion;
$("nextBtn").onclick=()=>{if(!session?.done)keepPlace($("prompt"),newQuestion);};
$("hintBtn").onclick=()=>{if(question?.hint)
 $("feedback").innerHTML=`<div class="msg warn">💡 ${(question.hint[lang]||question.hint.en)} (${(question.era[lang]||question.era.en)})</div>`;};
function showFeedback(f){
 lastFeedback=f;
 $("feedback").innerHTML=`<div class="msg ${f.correct?"ok":"err"}"><strong>${f.correct?t().right(f.coins,f.xp):(lang==="ar"?"حاول مجددًا":t().mistake)+": "+(f.chosen||"")}</strong><br>
 <strong>${t().correct}:</strong> ${f.correctLabel}<br><strong>${t().why}:</strong> ${f.why||""}</div>${f.extra||""}
 ${!f.correct?`<button type="button" id="retryBtn">${t().retry}</button>`:""}`;
 const rb=$("retryBtn");if(rb)rb.onclick=()=>{stopFeedbackVoice();answered=false;lastFeedback=null;$("feedback").innerHTML="";
  document.querySelectorAll(".choice,.piano-key").forEach(c=>{c.removeAttribute("aria-disabled");c.disabled=false;c.classList.remove("locked","wrong");});
  $("nextBtn").classList.add("hidden");};}
function finish(correct,correctLabel,btn,detail){
 // One finish per question: a late rhythm timer or a re-rendered control
 // must never score (or count toward the session) a second time.
 if(answered||!currentGame||!question)return;
 keepPlace(btn&&btn.isConnected?btn:$("gameCard"),()=>finishInPlace(correct,correctLabel,btn,detail));}
function finishInPlace(correct,correctLabel,btn,detail){
 stopPrompt();answered=true;earPromptUntil=0;
 $("hintBtn").classList.add("hidden");
 const r=applyAnswer(progress,question,correct);
 progress=r.progress;
 if(session&&session.game===currentGame&&!session.done&&!sessionCounted){
  sessionCounted=true;
  session.answered++;if(correct)session.correct++;
  session.results.push({correct:!!correct,label:correctLabel,chosen:detail?detail.chosen:""});
  session.coins+=r.award.coins;session.xp+=r.award.xp;
  if(session.answered>=SESSION_TOTAL)session.done=true;}
 if(question.daily&&correct){progress.dailyDone=[...new Set([...(progress.dailyDone||[]),question.daily])];pendingDaily=null;}
 save();renderProfile();renderMap();
 document.querySelectorAll(".choice,.piano-key").forEach(c=>{c.setAttribute("aria-disabled","true");c.classList.add("locked");});
 if(btn)btn.classList.add(correct?"right":"wrong");
 document.querySelectorAll("[data-answer]").forEach(c=>{
  if(detail&&c.dataset.answer===detail.answerId)c.classList.add("right");});
 if(correct){fanfare();setTimeout(()=>sfx("coin"),380);}
 else sfx("gentleWrong");
 if(r.newBadges.length)setTimeout(()=>sfx("checkpoint"),650);
 playFeedbackVoice(correct,r.newBadges.length?1.45:currentGame==="note_detective"?1.12:correct?0.94:0.65);
 const badgeMsg=r.newBadges.map(id=>{const b=BADGES.find(x=>x.id===id);
  return `<div class="msg warn">${t().newBadge(b[lang]||b.en)}</div>`;}).join("");
 showFeedback({correct,correctLabel,coins:r.award.coins,xp:r.award.xp,
  chosen:detail?detail.chosen:"",why:detail&&detail.why?detail.why:
   question.why?(question.why[lang]||question.why.en):
   question.fact?(question.fact[lang]||question.fact.en):correctLabel,
  extra:badgeMsg});
 renderSession();
 if(session?.done){$("nextBtn").classList.add("hidden");
  const again=$("sessionAgainBtn");if(again)focusNoScroll(again);
  revealIfNeeded($("feedback"));}
 else{$("nextBtn").classList.remove("hidden");
  revealIfNeeded($("feedback"));}}
function answer(value,btn){
 if(answered||!listened)return;
 const chosen=btn?btn.textContent.trim():"";
 if(currentGame==="composer_detective"){
  finish(value===question.target,(question.answer[lang]||question.answer.en),btn,{chosen,answerId:question.target,why:question.fact?(question.fact[lang]||question.fact.en):""});
 }else if(currentGame==="music_logic"||currentGame==="interval_lab"){
  const ans=question.choices.find(c=>c.id===question.answerId);
  finish(value===question.answerId,(ans[lang]||ans.en),btn,{chosen,answerId:question.answerId});
 }else if(currentGame==="melodic_memory"){
  finish(Number(value)===question.answerIndex,t().melodyOption(question.answerIndex+1)+" ("+question.target.map(noteName).join(" ")+")",btn,{chosen,answerId:String(question.answerIndex),why:question.target.map(noteName).join(" ← ")});
 }else if(currentGame==="note_detective"){
  const ok=value===question.target;
  $("gameStaff").innerHTML=staffSVG([60+(CHROMATIC_NOTES.find(n=>n.id===question.target)?.semitone||0)]);
  const rel=question.reference?((CHROMATIC_NOTES.find(n=>n.id===question.target)?.semitone||0)+" semitones above Do"):"";
  finish(ok,noteName(question.target),btn,{chosen,answerId:question.target,why:rel});
  setTimeout(()=>playNote(question.target),60);
 }else finish(value===question.kind,t()[question.kind],btn,{chosen,answerId:question.kind,why:question.kind==="major"?"W-W-H-W-W-W-H":"W-H-W-W-H-W-W"});}
function pianoTap(key,btn){
 if(answered)return;audio();playMidi(pianoKeyMidi(key),0,.8);
 if(key!==question.sequence[pianoStep]){
  btn.classList.add("wrong");sfx("gentleWrong");
  showFeedback({correct:false,chosen:noteName(key==="C5"?"C":key),
   correctLabel:noteName(question.sequence[pianoStep]==="C5"?"C":question.sequence[pianoStep]),
   why:question.sequence.map(k=>noteName(k==="C5"?"C":k)).join(" ← ")});
  pianoStep=0;return;} // gentle restart, no penalty
 btn.classList.add("right");pianoStep++;
 if(pianoStep>=question.sequence.length)
  finish(true,question.sequence.map(k=>k==="C5"?noteName("C"):noteName(k)).join(" ← "),btn);
 else keepPlace($("extraPlay"),renderQuestion);}
let rhythmRunning=false;
function startRhythmTaps(){
 if(answered||rhythmRunning)return;
 rhythmRunning=true;
 audio();rhythmTaps=[];const pad=$("rhythmPad"),start=$("rhythmStartBtn");
 start.setAttribute("aria-disabled","true");pad.disabled=false;focusNoScroll(pad);
 // one count-in beat, then the pattern window opens
 tone(660,0,.2);rhythmStartAt=performance.now()+60000/question.bpm;
 $("feedback").innerHTML=`<div class="msg warn">${t().yourTurn}</div>`;
 clearTimeout(rhythmTimer);
 rhythmTimer=setTimeout(()=>{rhythmRunning=false;
  keepPlace(pad,()=>{pad.disabled=true;start.removeAttribute("aria-disabled");
  const res=scoreRhythmTaps(question,rhythmTaps);
  finishInPlace(res.passed,t().rhythmResult(res.hits,res.total,res.stars),null);
  $("feedback").insertAdjacentHTML("afterbegin",
   `<div class="msg ${res.passed?"ok":"warn"}">${t().rhythmResult(res.hits,res.total,res.stars)}</div>`);
  revealIfNeeded($("feedback"));});
 },60000/question.bpm+question.durationMs+500);}
function tapRhythm(){
 const now=performance.now()-rhythmStartAt;if(now<-200)return;
 rhythmTaps.push(Math.max(0,now));tone(880,0,.15);
 const pad=$("rhythmPad");pad.classList.add("tapped");
 setTimeout(()=>pad.classList.remove("tapped"),120);}
function buildAnswer(step,btn){
 if(answered)return;
 const pattern=scaleStepPattern(question.kind);
 if(step!==pattern[buildStep]){
  btn.classList.add("wrong");sfx("gentleWrong");
  showFeedback({correct:false,chosen:step==="W"?t().whole:t().half,
   correctLabel:pattern[buildStep]==="W"?t().whole:t().half,
   why:pattern.map(s=>s==="W"?t().whole:t().half).join(" ← ")});return;}
 buildStep++;
 tone(scaleFreqs(question.root,question.kind)[buildStep]);
 if(buildStep>=pattern.length){playScale(question.root,question.kind);
  finish(true,t()[question.kind],btn);}
 else keepPlace($("choices"),renderQuestion);}
renderLang();

// --- Guess the Chord: new social harmony game (Sally 2026-12-31) ---
let chord={level:1,round:0,scores:[0,0],duo:false,turn:0,q:null,answered:false,listened:false,avoid:null,history:[]};
const CT={
 ar:{title:"تخمين الأكورد (Guess the Chord) 🎼",how:"أهلًا وسهلًا بكم! يمكنكم اللعب منفردين أو مع صديق أو أحد أفراد العائلة على الجهاز نفسه: استمعوا إلى الأكورد (Chord)، وتأمّلوا تدوينه الموسيقي (Notation)، وتبادلوا الأدوار في التخمين. يبدأ المستوى بثلاثيات (Triads) ماجور (Major) ومينور (Minor) سهلة، ثم تتدرّج الصعوبة إلى الانقلابات (Inversions) والأكوردات السابعة (Seventh Chords) والهارموني الكروماتي (Chromatic Harmony). كل جولة خمسة أسئلة لكل لاعب، من دون محادثة أو معلومات شخصية.",solo:"لاعب واحد",duo:"لاعبان معًا",listen:"▶ استمعوا إلى الأكورد (Chord)",next:"الأكورد التالي ←",turn:(p,l,r,tot)=>`دور اللاعب ${p} · المستوى ${l} من 5 · السؤال ${r} من ${tot}`,score:(a,b,duo)=>duo?`اللاعب ١: ${a} · اللاعب ٢: ${b}`:`النقاط: ${a}`,done:(a,b,duo)=>duo?(a===b?"تعادل جميل! 🎉":`أحسنتم! فاز اللاعب ${a>b?1:2} 🎉`):"أحسنتم! أنهيتم اللعبة 🎉"},
 en:{title:"Guess the Chord 🎼",how:"Welcome! Play solo or with a friend/family on the same device: hear the chord, see its notation, and take turns guessing. We start with easy major/minor triads and grow to inversions, seventh chords and chromatic harmony. Each session is 5 questions per player. No chat, no personal data.",solo:"One player",duo:"Two players together",listen:"▶ Hear the chord",next:"Next chord →",turn:(p,l,r,tot)=>`Player ${p}'s turn · Level ${l} of 5 · Question ${r} of ${tot}`,score:(a,b,duo)=>duo?`Player 1: ${a} · Player 2: ${b}`:`Score: ${a}`,done:(a,b,duo)=>duo?(a===b?"A lovely tie! 🎉":`Player ${a>b?1:2} wins! 🎉`):"Game complete! 🎉"},
 he:{title:"נחשו את האקורד (Guess the Chord) 🎼",how:"ברוכים הבאים! שחקו לבד או עם חבר/משפחה על אותו מכשיר: האזינו לאקורד, ראו את תוויו וקחו תורות בניחוש. מתחילים בשלישיות מז׳וריות ומינוריות קלות ומתקדמים להיפוכים, אקורדי ספטימה והרמוניה כרומטית. כל סבב הוא 5 שאלות לכל שחקן. בלי צ׳אט ובלי מידע אישי.",solo:"שחקן אחד",duo:"שני שחקנים יחד",listen:"▶ האזינו לאקורד (Chord)",next:"האקורד הבא ←",turn:(p,l,r,tot)=>`תור שחקן ${p} · שלב ${l} מתוך 5 · שאלה ${r} מתוך ${tot}`,score:(a,b,duo)=>duo?`שחקן 1: ${a} · שחקן 2: ${b}`:`ניקוד: ${a}`,done:(a,b,duo)=>duo?(a===b?"תיקו נהדר! 🎉":`שחקן ${a>b?1:2} ניצח! 🎉`):"המשחק הושלם! 🎉"}};
const ct=()=>CT[lang];
function renderChordLang(){if(!$("chordTitle")||typeof CT==="undefined")return;
 $("chordTitle").textContent=ct().title;$("chordHow").textContent=ct().how;
 $("chordSoloBtn").textContent=ct().solo;$("chordDuoBtn").textContent=ct().duo;
 $("chordPlayBtn").textContent=ct().listen;$("chordNextBtn").textContent=ct().next;
 $("chordBackBtn").textContent=t().back;
 if(chord.q)renderChord();}
function startChordGame(){currentGame="guess_chord";session=null;
 $("gameCard").classList.add("hidden");$("runnerCard").classList.add("hidden");
 $("chordCard").classList.remove("hidden");
 chord={level:1,round:0,scores:[0,0],duo:chord.duo,turn:0,q:null,answered:false,listened:false,avoid:null,history:[]};
 renderChordLang();newChord();
 landOnQuestion($("chordTurn"),$("chordChoices"));}
const CHORD_PER_PLAYER=5;
const chordTotal=()=>chord.duo?CHORD_PER_PLAYER*2:CHORD_PER_PLAYER;
function newChord(){chord.round++;
 chord.level=Math.min(5,chord.duo?1+Math.floor((chord.round-1)/2):chord.round);
 chord.q=makeChordQuestion(chord.level,Math.random,chord.avoid);
 chord.avoid=chord.q.root+chord.q.quality;chord.answered=false;chord.listened=false;
 $("chordFeedback").innerHTML="";$("chordSummary").innerHTML="";renderChord();}
// Grand-staff chord notation: one vertical chord, bass note in the
// bass clef and the rest in treble, drawn from the spelled tones the
// logic produced (enharmonic spelling is never re-derived from pitch
// classes here). Level 5 adds the key signature and a second column:
// the resolution chord. Big geometry (12-unit staff spacing in a
// 380-wide viewBox) so noteheads and accidentals stay clear on a phone.
function chordStaffSVG(q,answered){
 const y=d=>300-d*6;
 const FLAT_ORDER=["B","E","A","D","G","C","F"];
 const keyAlt={};FLAT_ORDER.slice(0,q.keyFlats||0).forEach(l=>keyAlt[l]=-1);
 const KEY_POS={B:[34,20],E:[37,23],A:[33,19],D:[36,22],G:[32,18],C:[35,21],F:[31,24]};
 const ACC={"-2":"𝄫","-1":"♭","0":"♮","1":"♯","2":"𝄪"};
 const cols=q.resolution
  ?[{tones:q.spelledNotes,x:188},{tones:q.resolution.spelledNotes,x:300}]
  :[{tones:q.spelledNotes,x:218}];
 const spelled=q.spelledNotes.map(t=>t.name+t.octave).join(" ");
 const aria=answered
  ?spelled+(q.resolution?" → "+q.resolution.spelledNotes.map(t=>t.name+t.octave).join(" "):"")
  :{ar:"تدوين الأكورد (Chord Notation) على المدرج الكبير (Grand Staff) — استمعوا إلى المثال واعرضوا النوتة",
    en:"Chord notation on the grand staff — listen and guess",
    he:"תווי האקורד (Chord) על החמשה הכפולה (Grand Staff) — האזינו ונחשו"}[lang]||"Chord notation";
 let out='<svg viewBox="0 0 380 252" role="img" aria-label="'+aria+'">';
 out+='<rect x="4" y="4" width="372" height="244" rx="14" fill="#fffdf7"/>';
 [30,32,34,36,38,18,20,22,24,26].forEach(d=>{
  out+='<line x1="32" x2="356" y1="'+y(d)+'" y2="'+y(d)+'" class="notation-line"/>';});
 out+='<line x1="32" x2="32" y1="'+y(38)+'" y2="'+y(18)+'" class="notation-bar"/>';
 out+='<path d="M30 '+y(38)+' C16 '+(y(38)+24)+', 24 '+(y(28)-10)+', 12 '+y(28)+
  ' C24 '+(y(28)+10)+', 16 '+(y(18)-24)+', 30 '+y(18)+
  '" fill="none" class="notation-brace"/>';
 if(q.resolution)out+='<line x1="244" x2="244" y1="'+y(38)+'" y2="'+y(18)+'" class="notation-line"/>';
 out+='<line x1="349" x2="349" y1="'+y(38)+'" y2="'+y(18)+'" class="notation-line"/>';
 out+='<rect x="353" y="'+y(38)+'" width="5" height="'+(y(18)-y(38))+'" class="notation-final-bar"/>';
 out+='<text x="36" y="124" font-size="60" class="notation-clef">𝄞</text>';
 out+='<text x="38" y="186" font-size="52" class="notation-clef bass">𝄢</text>';
 FLAT_ORDER.slice(0,q.keyFlats||0).forEach((letter,i)=>{
  KEY_POS[letter].forEach(d=>{
   out+='<text x="'+(74+i*15)+'" y="'+(y(d)+7)+'" font-size="29" class="notation-accidental">♭</text>';});});
 cols.forEach((col,ci)=>{
  const bass=[col.tones[0]],treble=col.tones.slice(1);
  [[bass,18,26],[treble,30,38]].forEach(([tones,lo,hi])=>{
   const sorted=[...tones].sort((a,b)=>a.diatonic-b.diatonic);
   // Seconds (e.g. C–D in a French augmented sixth): the upper
   // notehead steps right so both notes stay readable.
   const dx=new Map();sorted.forEach((t,i)=>{
    dx.set(t,i>0&&t.diatonic-sorted[i-1].diatonic===1?17:0);});
   // Accidentals: shown only when they differ from the key
   // signature (so B♮ appears in C minor, A♭ does not repeat),
   // staggered left when two would collide.
   let lastAccD=99,accCol=0;
   [...sorted].reverse().forEach(t=>{
    if(t.accidental===(keyAlt[t.letter]||0))return;
    accCol=(lastAccD-t.diatonic<4)?accCol+1:0;lastAccD=t.diatonic;
    out+='<text x="'+(col.x+dx.get(t)-26-accCol*16)+'" y="'+(y(t.diatonic)+8)+
     '" font-size="30" class="notation-accidental">'+ACC[t.accidental]+'</text>';});
   sorted.forEach(t=>{
    for(let d=hi+2;d<=t.diatonic;d+=2)
     out+='<line x1="'+(col.x+dx.get(t)-13)+'" x2="'+(col.x+dx.get(t)+13)+'" y1="'+y(d)+'" y2="'+y(d)+'" class="notation-line"/>';
    for(let d=lo-2;d>=t.diatonic;d-=2)
     out+='<line x1="'+(col.x+dx.get(t)-13)+'" x2="'+(col.x+dx.get(t)+13)+'" y1="'+y(d)+'" y2="'+y(d)+'" class="notation-line"/>';
    out+='<ellipse cx="'+(col.x+dx.get(t))+'" cy="'+y(t.diatonic)+
     '" rx="8.6" ry="5.8" transform="rotate(-18 '+(col.x+dx.get(t))+' '+y(t.diatonic)+
     ')" class="chord-note"/>';});
   if(sorted.length){
    const top=sorted[sorted.length-1],bottom=sorted[0];
    if(lo===30)out+='<line x1="'+(col.x+8.4)+'" x2="'+(col.x+8.4)+'" y1="'+y(bottom.diatonic)+
     '" y2="'+(y(top.diatonic)-38)+'" class="notation-stem"/>';
    else out+='<line x1="'+(col.x-8.4)+'" x2="'+(col.x-8.4)+'" y1="'+y(top.diatonic)+
     '" y2="'+(y(bottom.diatonic)+38)+'" class="notation-stem"/>';}});
  const label=ci===0
   ?(answered?(q.roman||q.spelledNotes.slice(1).map(t=>t.name).join("–")):"?")
   :(answered?"→ "+q.resolution.roman:"→ ?");
  out+='<text x="'+col.x+'" y="234" text-anchor="middle" class="chord-label">'+label+'</text>';});
 return out+'</svg>';}
function renderChordFeedback(){
 const q=chord.q,ok=chord.lastOk;
 const chosen=q.choices.find(c=>c.id===chord.chosenId);
 const notesLabel={ar:"النغمات (Notes)",en:"Notes",he:"הצלילים (Notes)"}[lang]||"Notes";
 const spelled=q.spelledNotes.map(t=>t.name).join("–");
 const resolution=q.resolution
  ?' → <span dir="ltr">'+q.resolution.spelledNotes.map(t=>t.name).join("–")+
   '</span> ('+q.resolution.roman+')':"";
 $("chordFeedback").innerHTML=`<div class="msg ${ok?"ok":"err"}"><strong>${ok?t().right(chord.lastAward.coins,chord.lastAward.xp):t().mistake+": "+(chosen?chosen[lang]||chosen.en:"")}</strong><br><strong>${t().correct}:</strong> ${q.answer[lang]||q.answer.en}<br><strong>${notesLabel}:</strong> <span dir="ltr">${spelled}</span>${resolution}<br><strong>${t().why}:</strong> ${q.why[lang]||q.why.en}</div>`;}
function renderChord(){if(!chord.q)return;
 $("chordTurn").textContent=ct().turn(chord.turn+1,chord.level,chord.round,chordTotal())+" · "+ct().score(chord.scores[0],chord.scores[1],chord.duo);
 const dots=Array.from({length:chordTotal()},(_,i)=>
  i<chord.history.length?(chord.history[i].ok?"✓":"✗"):"○").join(" ");
 $("chordProgress").innerHTML=`<span aria-hidden="true">${dots}</span>
  <div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="${chordTotal()}"
   aria-valuenow="${chord.history.length}"
   aria-label="${ct().turn(chord.turn+1,chord.level,chord.round,chordTotal())}">
  <span style="width:${Math.round(chord.history.length/chordTotal()*100)}%"></span></div>`;
 const ch=$("chordHint");ch.textContent=!chord.listened&&!chord.answered?t().listenFirst:"";
 ch.classList.toggle("hidden",chord.listened||chord.answered);
 const cx=$("chordContext");
 if(cx)cx.textContent=chord.q.context?(chord.q.context[lang]||chord.q.context.en):"";
 // Before answering, screen readers get a generic label only —
 // never the note names that would leak the answer.
 $("chordStaff").innerHTML=chordStaffSVG(chord.q,chord.answered);
 $("chordChoices").innerHTML=chord.q.choices.map(c=>
  `<button type="button" class="choice${chord.answered&&c.id===chord.q.answerId?" right":chord.answered&&c.id===chord.chosenId?" wrong":""}" data-chord="${c.id}" ${chord.answered||!chord.listened?"disabled":""}>${c[lang]||c.en}</button>`).join("");
 if(chord.answered)renderChordFeedback();
 document.querySelectorAll("[data-chord]").forEach(b=>b.onclick=()=>answerChord(b.dataset.chord,b));
 $("chordNextBtn").classList.toggle("hidden",!chord.answered||chord.round>=chordTotal());}
function answerChord(value,btn){if(chord.answered||!chord.listened)return;
 chord.answered=true;const ok=value===chord.q.answerId;
 chord.chosenId=value;chord.lastOk=ok;
 const chosenChoice=chord.q.choices.find(c=>c.id===value);
 chord.history.push({ok,answer:chord.q.answer,chosen:chosenChoice||{en:""}});
 if(ok)chord.scores[chord.turn]+=chord.level*10;
 const r=applyAnswer(progress,chord.q,ok);progress=r.progress;save();renderProfile();renderMap();
 chord.lastAward=r.award;
 if(ok)fanfare();else sfx("gentleWrong");
 if(chord.duo)chord.turn=1-chord.turn;
 keepPlace(btn&&btn.isConnected?btn:$("chordCard"),()=>renderChord());
 revealIfNeeded($("chordFeedback"));
 if(chord.round<chordTotal())focusNoScroll($("chordNextBtn"));
 if(chord.round>=chordTotal()){
  const rightCount=chord.history.filter(h=>h.ok).length;
  const stars=rightCount>=chordTotal()?3:rightCount>=Math.ceil(chordTotal()*0.6)?2:rightCount>=1?1:0;
  const review=chord.history.map((h,i)=>(i+1)+". "+(h.ok?"✓ "+(h.answer[lang]||h.answer.en):"✗ "+((h.chosen&&(h.chosen[lang]||h.chosen.en))||"")+" → "+(h.answer[lang]||h.answer.en))).join(" · ");
  $("chordSummary").innerHTML=`<div class="msg ok"><strong>${ct().done(chord.scores[0],chord.scores[1],chord.duo)}</strong> <span aria-hidden="true">${"★".repeat(stars)}${"☆".repeat(3-stars)}</span><br>${t().sessionSummary(rightCount,chordTotal(),0,0).split(" · ")[0]} · ${ct().score(chord.scores[0],chord.scores[1],chord.duo)}<br><strong>${t().review}:</strong> ${review}<br><button type="button" id="chordAgain">${t().playAgain}</button> <button type="button" id="chordMapBtn">${t().backMap}</button> <button type="button" id="chordNextGame">${t().nextGame}: ${nextIslandName("guess_chord")}</button></div>`;
  $("chordAgain").onclick=startChordGame;
  $("chordMapBtn").onclick=()=>$("chordBackBtn").click();
  $("chordNextGame").onclick=()=>{const ids=ISLANDS.map(i=>i.id);startGame(ids[(ids.indexOf("guess_chord")+1)%ids.length]);};
  focusNoScroll($("chordAgain"));revealIfNeeded($("chordSummary"));}}
$("chordPlayBtn").onclick=()=>{if(!chord.q)return;chord.listened=true;audio();stopPrompt();
 chord.q.notes.forEach((m,i)=>playMidi(m,i*.22,1.05));
 chord.q.notes.forEach(m=>playMidi(m,.95,1.3));
 if(chord.q.resolution)chord.q.resolution.notes.forEach(m=>playMidi(m,2.45,1.6));
 renderChord();};
$("chordNextBtn").onclick=()=>{if(chord.round<chordTotal())newChord();};
function setChordDuo(duo){if(chord.duo===duo&&chord.q)return;chord.duo=duo;
 $("chordSoloBtn").setAttribute("aria-pressed",String(!duo));
 $("chordDuoBtn").setAttribute("aria-pressed",String(duo));startChordGame();}
$("chordSoloBtn").onclick=()=>setChordDuo(false);
$("chordDuoBtn").onclick=()=>setChordDuo(true);
$("chordBackBtn").onclick=()=>{stopPrompt();$("chordCard").classList.add("hidden");currentGame=null;$("mapTitle").scrollIntoView();focusNoScroll($("mapTitle"));};
// --- Note Runner: original 3-lane musical adventure (canvas) ---
let run=null,runStage=0,runRaf=null,runPaused=false,pendingMove=null,scaleClimb=0;
const RT={
 ar:{title:"مغامرة عدّاء النغمات (Note Runner Adventure) 🏃♪",back:"← العودة إلى الخريطة",
  how:"اركضوا في ثلاث حارات، اجمعوا النغمات (Notes) لتسلّق السلم (Scale) الموسيقي، واقفزوا فوق علامات السكوت (Rest)! اسحبوا على الشاشة أو استخدموا الأسهم: يمين/يسار للتبديل، أعلى للقفز، أسفل للانزلاق.",
  start:"▶ ابدأوا المغامرة",pause:"⏸ إيقاف مؤقت",resume:"▶ تابعوا",
  hearts:h=>"❤️".repeat(h),score:s=>`النقاط: ${s}`,notes:n=>`النغمات (Notes): ♪ ${n}`,
  locked:"🔒 أكملوا المرحلة السابقة",done:"✓ أُكملت",
  win:(c,x)=>`وصلتم إلى نهاية المرحلة! 🎉 +${c} عملة افتراضية، +${x} نقطة خبرة.`,
  lose:"انتهت القلوب هذه المرة، وكانت محاولة جميلة! يمكنكم اللعب من جديد، فالموسيقى تحب المحاولة الثانية. ♪",
  again:"↻ إعادة المرحلة",nextStage:"المرحلة التالية"},
 en:{title:"Note Runner Adventure 🏃♪",back:"← Back to the map",
  how:"Run in three lanes, collect notes to climb the musical scale, and leap over the rests! Swipe, or use arrow keys: left/right to switch lanes, up to jump, down to slide.",
  start:"▶ Start the adventure",pause:"⏸ Pause",resume:"▶ Resume",
  hearts:h=>"❤️".repeat(h),score:s=>`Score: ${s}`,notes:n=>`Notes: ♪ ${n}`,
  locked:"🔒 Finish the previous stage",done:"✓ Completed",
  win:(c,x)=>`You reached the end of the stage! 🎉 +${c} virtual coins, +${x} XP.`,
  lose:"Out of hearts this time — lovely try! Play again; music loves a second attempt. ♪",
  again:"↻ Play this stage again",nextStage:"Next stage"},
 he:{title:"הרפתקת רץ הצלילים (Note Runner Adventure) 🏃♪",back:"← חזרה למפה",
  how:"רוצו בשלושה נתיבים, אספו צלילים (Notes) כדי לטפס בסולם (Scale) המוזיקלי, וקפצו מעל סימני השתיקה (Rest)! החליקו על המסך או השתמשו במקשי החצים: ימינה/שמאלה להחלפה, למעלה לקפיצה, למטה להחלקה.",
  start:"▶ התחילו את ההרפתקה",pause:"⏸ השהיה",resume:"▶ המשיכו",
  hearts:h=>"❤️".repeat(h),score:s=>`ניקוד: ${s}`,notes:n=>`צלילים (Notes): ♪ ${n}`,
  locked:"🔒 השלימו את השלב הקודם",done:"✓ הושלם",
  win:(c,x)=>`הגעתם לסוף השלב! 🎉 +${c} מטבעות וירטואליים, +${x} נקודות ניסיון.`,
  lose:"נגמרו הלבבות הפעם — ניסיון יפה! שחקו שוב; המוזיקה אוהבת ניסיון שני. ♪",
  again:"↻ שחקו את השלב שוב",nextStage:"השלב הבא"}};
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
  b.onclick=()=>keepPlace($("questMap"),()=>{
   runStage=Number(b.dataset.stage);run=null;renderQuestMap();drawRunner();
   const nb=document.querySelector(`[data-stage="${runStage}"]`);
   if(nb)focusNoScroll(nb);}));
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
let runnerLastTs=null;
function runnerLoop(ts){
 if(!run||runPaused){runnerLastTs=null;return;}
 const dt=runnerLastTs&&ts?Math.min(3,Math.max(0.25,(ts-runnerLastTs)/16.667)):1;
 runnerLastTs=ts||null;
 const wasAirborne=run.airborne>0,move=pendingMove;
 const step=stepRunner(run,pendingMove,5*dt);pendingMove=null;run=step.run;
 if(move==="jump"&&run.airborne>0)sfx("jump");
 if(wasAirborne&&run.airborne<=0)sfx("land");
 for(const ev of step.events){
  if(ev.type==="note"){scaleClimb=(scaleClimb+1)%8;
   tone(noteFreq(NOTES[scaleClimb%7].id,scaleClimb===7?5:4),0,0.5);sfx("coin");}
  if(ev.type==="jumped_rest")sfx("gate");
  if(ev.type==="hit")sfx("gentleWrong");
  if(ev.type==="finished"||ev.type==="failed")return endRun();}
 drawRunner();updateRunnerHud();
 runRaf=requestAnimationFrame(runnerLoop);}
function endRun(){
 keepPlace($("runnerCard"),endRunInPlace);}
function endRunInPlace(){
 stopRunner();drawRunner();updateRunnerHud();
 const r=applyRunnerRun(progress,run);progress=r.progress;save();
 if(run.finished)sfx("levelComplete");
 renderProfile();renderQuestMap();
 const badgeMsg=r.newBadges.map(id=>{const b=BADGES.find(x=>x.id===id);
  return `<div class="msg warn">${t().newBadge(b[lang]||b.en)}</div>`;}).join("");
 const stage=RUNNER_STAGES[runStage];
 $("runnerFeedback").innerHTML=`<div class="msg ${run.finished?"ok":"warn"}"><strong>${stage[lang]||stage.en}</strong><br>${
  run.finished?rt().win(r.award.coins,r.award.xp):rt().lose}<br>${rt().score(run.score)} · ${rt().notes(run.notes)} · ${rt().hearts(run.hearts)}</div>${badgeMsg}
  <button type="button" id="runnerAgain">${rt().again}</button>
  ${run.finished&&runStage<2?`<button type="button" id="runnerNextStage">${rt().nextStage}: ${RUNNER_STAGES[runStage+1][lang]||RUNNER_STAGES[runStage+1].en}</button>`:""}
  <button type="button" id="runnerNextGame">${t().nextGame}: ${nextIslandName("note_runner")}</button>
  <button type="button" id="runnerMapBtn">${t().backMap}</button>`;
 $("runnerAgain").onclick=()=>$("runnerStartBtn").click();
 const ns=$("runnerNextStage");if(ns)ns.onclick=()=>{runStage++;run=null;$("runnerFeedback").innerHTML="";renderQuestMap();drawRunner();focusNoScroll($("runnerStartBtn"));};
 $("runnerNextGame").onclick=()=>{const ids=ISLANDS.map(i=>i.id);startGame(ids[(ids.indexOf("note_runner")+1)%ids.length]);};
 $("runnerMapBtn").onclick=()=>$("runnerBackBtn").click();
 focusNoScroll($("runnerAgain"));revealIfNeeded($("runnerFeedback"));}
$("runnerStartBtn").onclick=()=>{audio(); // user gesture: audio allowed
 run=makeRunnerRun(runStage);scaleClimb=0;runPaused=false;
 $("runnerFeedback").innerHTML="";$("runnerPauseBtn").disabled=false;
 renderQuestMap();focusNoScroll($("runnerCanvas"));stopRunner();
 $("runnerPauseBtn").disabled=false;runnerLoop();};
$("runnerPauseBtn").onclick=()=>{runPaused=!runPaused;renderQuestMap();
 if(!runPaused)runnerLoop();};
document.querySelectorAll("[data-move]").forEach(b=>
 b.onclick=()=>{pendingMove=b.dataset.move;});
document.addEventListener("keydown",e=>{
 if(currentGame!=="note_runner"||!run)return;
 const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"jump",ArrowDown:"slide"};
 if(map[e.key]&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){pendingMove=map[e.key];e.preventDefault();}});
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
