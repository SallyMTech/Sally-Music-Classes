import {NOTES,ISLANDS,BADGES,noteFreq,scaleFreqs,scaleStepPattern,
 makeNoteQuestion,makeScaleQuestion,applyAnswer,emptyGuestProgress,
 levelForXp,RUNNER_STAGES,makeRunnerRun,stepRunner,applyRunnerRun,
 runnerStageUnlocked,makeComposerQuestion,makeLogicQuestion,midiFreq,
 makeIntervalQuestion,makeRhythmQuestion,scoreRhythmTaps,makePianoQuestion,
 pianoKeyMidi,PIANO_KEYS,makeMemoryQuestion,dailyChallenge,starsForMastery,levelProgress,SFX_CUES} from "./games-logic.mjs";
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
 ar:{dir:"rtl",title:"عالم سالي الموسيقي (Sally Music World)",sub:"العبوا، اسمعوا، واجمعوا النجوم الموسيقية",
  langBtn:"English",soundOn:"الصوت يعمل",soundOff:"الصوت صامت",vol:"مستوى صوت التمارين (Voice / Exercise Volume)",sfxVol:"مستوى المؤثرات",
  guest:"وضع الضيف",guestNote:"تقدّم الضيف (النقاط والعملات والشارات) محفوظ على هذا الجهاز فقط، وليس حساب طالب. العملات افتراضية للعب فقط — لا شراء ولا جوائز حقيقية.",
  avatar:"لون الشخصية:",map:"خريطة الجزر الموسيقية",
  mapNote:"تسع جزر مفتوحة الآن. لا توجد محادثة ولا ملفات عامة للأطفال.",
  soon:"قريبًا 🔒",play:"العبوا",back:"← العودة إلى الخريطة",diff:"المستوى",
  diffs:["مبتدئ — مع نغمة مرجعية (Reference Note) دو (Do / C)","متوسط — كل النغمات (Notes) مع نغمة مرجعية (Reference Note)","متقدم — سمع مطلق (Absolute Pitch)، بدون مرجع"],
  mode:"النمط",modes:["تعرّف على السلم (Scale)","ابنِ السلم (Scale)"],
  listen:"▶ اسمعوا",replay:"↻ إعادة السماع",next:"السؤال التالي ←",
  booking:"العودة إلى صفحة التسجيل والدروس",
  notePrompt:"اسمعوا النغمة المرجعية (Reference Note) دو (Do / C)، ثم النغمة (Note) السرية. ما هي النغمة (Note) السرية؟",
  notePromptAdv:"اسمعوا النغمة (Note) السرية بدون مرجع. ما هي؟",
  scalePrompt:"اسمعوا السلم (Scale) كاملًا. هل هو كبير (Major) أم صغير (Minor)؟",
  buildPrompt:k=>`ابنوا السلم (Scale) ${k==="major"?"الكبير (Major)":"الصغير (Minor)"}: اختاروا خطوة «كاملة» (Whole Step) أو «نصف» (Half Step) بالترتيب.`,
  major:"كبير (Major)",minor:"صغير (Minor)",whole:"خطوة كاملة (Whole Step)",half:"نصف خطوة (Half Step)",
  right:(c,x)=>`أحسنتم! ✓ +${c} عملة، +${x} نقطة خبرة.`,
  wrong:a=>`محاولة جميلة! الإجابة الصحيحة: ${a}. اسمعوها مجددًا وحاولوا في السؤال التالي.`,
  newBadge:b=>`شارة جديدة: ${b} 🏅`,
  composerPrompt:a=>a==="composer"?"اسمعوا المقطوعة المشهورة. من هو الملحن (Composer)؟":
   a==="piece"?"اسمعوا المقطوعة المشهورة. ما اسمها؟":
   "اسمعوا المقطوعة. من الملحن (Composer) وما اسمها؟",
  hint:"💡 تلميح",fact:f=>`معلومة موسيقية: ${f}`,
  daily:"⭐ تحدي اليوم",dailyDone:"أُنجز تحدي اليوم ✓",combo:n=>n>1?`🔥 سلسلة ${n}`:"",intervalPrompt:"اسمعوا نغمتين. ما المسافة (Interval) بينهما؟",rhythmPrompt:"اسمعوا نمط الإيقاع (Rhythm)، ثم انقروا الوسادة بنفس التوقيت.",rhythmStart:"🥁 ابدأوا النقر",rhythmTap:"انقروا هنا!",rhythmResult:(h,tot,st)=>`أصبتم ${h} من ${tot} — ${"★".repeat(st)}${"☆".repeat(3-st)}`,pianoPrompt:"اسمعوا اللحن (Melody) ثم اعزفوه على مفاتيح البيانو (Piano Keys) بنفس الترتيب.",memoryPrompt:"اسمعوا اللحن (Melody) السري، ثم اسمعوا الخيارات واختاروا المطابق.",melodyOption:n=>`اللحن (Melody) ${n}`,listenOption:n=>`▶ سماع ${n}`,yourTurn:"دوركم الآن!",
  accessories:["بدون إكسسوار","تاج","قبعة","نجمة"],
  session:(n,tot,c)=>`الجولة (Session): السؤال ${n} من ${tot} · إجابات صحيحة: ${c}`,
  sessionTitle:"انتهت الجولة (Session) 🎉",
  sessionSummary:(c,tot,coins,xp)=>`أجبتم عن ${c} من ${tot} إجابات صحيحة · +${coins} عملة افتراضية (Virtual Coins) · +${xp} نقطة خبرة (XP)`,
  sessionMsg:c=>c>=5?"علامة كاملة! أنتم نجوم موسيقى (Music Stars) حقيقيون ⭐":
   c>=3?"عمل رائع! واصلوا العزف والاستماع 🎵":
   "محاولة جميلة! كل جولة (Session) تجعل أذنكم الموسيقية (Musical Ear) أقوى 🎧",
  playAgain:"↻ العبوا جولة (Session) جديدة",
  stats:(p,l)=>`المستوى ${l} · ${p.xp} نقطة خبرة · ${p.coins} عملة افتراضية · إجابات صحيحة ${p.correct}/${p.answered}`},
 en:{dir:"ltr",title:"Sally Music World",sub:"Play, listen, and collect music stars",
  langBtn:"العربية",soundOn:"Sound on",soundOff:"Sound off",vol:"Exercise volume",sfxVol:"Effects (SFX) volume",
  guest:"Guest mode",guestNote:"Guest progress (XP, coins, badges) is saved on this device only — not a student account. Coins are virtual, for play only: no purchases, no real prizes.",
  avatar:"Avatar color:",map:"Music Islands Map",
  mapNote:"Nine islands are open now. No chat, no public child profiles.",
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
  daily:"⭐ Daily challenge",dailyDone:"Daily challenge done ✓",combo:n=>n>1?`🔥 Combo ${n}`:"",intervalPrompt:"Hear two notes. What is the interval between them?",rhythmPrompt:"Listen to the rhythm pattern, then tap the pad with the same timing.",rhythmStart:"🥁 Start tapping",rhythmTap:"Tap here!",rhythmResult:(h,tot,st)=>`You hit ${h} of ${tot} — ${"★".repeat(st)}${"☆".repeat(3-st)}`,pianoPrompt:"Listen to the melody, then play it back on the piano keys in order.",memoryPrompt:"Hear the secret melody, then listen to the options and pick the match.",melodyOption:n=>`Melody ${n}`,listenOption:n=>`▶ Hear ${n}`,yourTurn:"Your turn!",
  accessories:["No accessory","Crown","Hat","Star"],
  session:(n,tot,c)=>`Session: question ${n} of ${tot} · correct: ${c}`,
  sessionTitle:"Session complete 🎉",
  sessionSummary:(c,tot,coins,xp)=>`You answered ${c} of ${tot} correctly · +${coins} virtual coins · +${xp} XP`,
  sessionMsg:c=>c>=5?"A perfect score! You are real music stars ⭐":
   c>=3?"Lovely work! Keep playing and listening 🎵":
   "Good try! Every session makes your musical ear stronger 🎧",
  playAgain:"↻ Play another session",
  stats:(p,l)=>`Level ${l} · ${p.xp} XP · ${p.coins} virtual coins · correct ${p.correct}/${p.answered}`},
 he:{dir:"rtl",title:"עולם המוזיקה של סאלי (Sally Music World)",sub:"שחקו, האזינו ואספו כוכבי מוזיקה",
  langBtn:"עברית",soundOn:"הצליל (Note) פועל",soundOff:"הצליל (Note) מושתק",vol:"עוצמת תרגילי השמיעה (Exercise Volume)",sfxVol:"עוצמת האפקטים",
  guest:"מצב אורח",guestNote:"התקדמות האורח (נקודות ניסיון, מטבעות ותגים) נשמרת במכשיר זה בלבד — לא בחשבון תלמיד. המטבעות וירטואליים למשחק בלבד: אין רכישות ואין פרסים אמיתיים.",
  avatar:"צבע הדמות:",map:"מפת איי המוזיקה",
  mapNote:"תשעה איים פתוחים כעת. אין צ׳אט ואין פרופילים ציבוריים לילדים.",
  soon:"בקרוב 🔒",play:"שחקו",back:"← חזרה למפה",diff:"רמה",
  diffs:["מתחילים — עם צליל ייחוס (Reference Note) דו (Do / C)","בינוני — כל הצלילים (Notes) עם צליל ייחוס (Reference Note)","מתקדמים — שמיעה מוחלטת (Absolute Pitch), ללא ייחוס"],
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
  playAgain:"↻ שחקו סבב (Session) נוסף",
  stats:(p,l)=>`רמה ${l} · ${p.xp} נקודות ניסיון · ${p.coins} מטבעות וירטואליים · תשובות נכונות ${p.correct}/${p.answered}`}};
const t=()=>T[lang];
const noteName=id=>{const n=NOTES.find(x=>x.id===id);return n[lang]||n.en;};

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
document.addEventListener("sally-audio-start",e=>{if(e.detail!=="games")stopPrompt();});
function stopPrompt(){promptTimers.forEach(clearTimeout);promptTimers=[];promptNodes.forEach(n=>{try{n.stop();}catch{}try{n.disconnect();}catch{}});promptNodes=[];earPromptUntil=0;}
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
 $("accessory").value=progress.avatar?.accessory||"none";}
function renderMap(){
 $("map").innerHTML=ISLANDS.map(i=>`<button type="button"
  class="island${i.playable?"":" locked"}" data-island="${i.id}"
  ${i.playable?"":"disabled aria-disabled=\"true\""}>
  <span class="icon">${i.playable?"♪":"🔒"}</span>
  <strong>${i[lang]||i.en}</strong><br>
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
 if(currentGame&&question)renderQuestion(false);}
document.addEventListener("sally-lang",e=>{
 lang=["ar","en","he"].includes(e.detail.lang)?e.detail.lang:"ar";
 try{localStorage.setItem("sally-music-world-lang",lang);}catch{}
 renderLang();
 if(currentGame==="note_runner"){renderQuestMap();drawRunner();}});
$("vol").value=audioPrefs.prompt;$("sfxVol").value=audioPrefs.sfx;
$("soundBtn").setAttribute("aria-pressed",String(!muted));
$("vol").addEventListener("input",saveAudioPrefs);
$("sfxVol").addEventListener("input",saveAudioPrefs);
$("soundBtn").onclick=()=>{muted=!muted;saveAudioPrefs();
 $("soundBtn").setAttribute("aria-pressed",String(!muted));renderLang();};
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{
 progress.avatar={...progress.avatar,color:b.dataset.color};save();renderProfile();});
$("accessory").onchange=e=>{progress.avatar={...progress.avatar,accessory:e.target.value};
 save();renderProfile();};
$("dailyBtn").onclick=()=>{const today=(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;})();
 const d=dailyChallenge(today);$("difficulty").value=d.difficulty;
 if(d.game==="note_runner")return startGame(d.game);
 pendingDaily=today;startGame(d.game);if(question)question.daily=today;};

// --- Games ---
let currentGame=null,question=null,pendingDaily=null,answered=false,buildStep=0,pianoStep=0,rhythmTaps=[],rhythmStartAt=0,rhythmTimer=null;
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
function startSession(){
 session={game:currentGame,index:1,answered:0,correct:0,coins:0,xp:0,results:[],done:false};
 renderSession();}
function renderSession(){
 if(!session||!currentGame||currentGame==="note_runner"||session.game!==currentGame){
  sessionBar.innerHTML="";sessionBar.classList.add("hidden");return;}
 sessionBar.classList.remove("hidden");
 const dots=Array.from({length:SESSION_TOTAL},(_,i)=>
  i<session.results.length?(session.results[i]?"✓":"·"):"○").join(" ");
 if(session.done){
  const stars=session.correct>=5?3:session.correct>=3?2:session.correct>=1?1:0;
  sessionBar.innerHTML=`<strong>${t().sessionTitle}</strong>
   <span aria-hidden="true">${"★".repeat(stars)}${"☆".repeat(3-stars)}</span><br>
   ${t().sessionSummary(session.correct,SESSION_TOTAL,session.coins,session.xp)}<br>
   ${t().sessionMsg(session.correct)}<br>
   <span aria-hidden="true">${dots}</span>
   <button type="button" id="sessionAgainBtn" style="margin-inline-start:.6rem">${t().playAgain}</button>`;
  $("sessionAgainBtn").onclick=()=>keepPlace($("prompt"),()=>{startSession();newQuestion();});
  return;}
 sessionBar.innerHTML=`<strong>${t().session(session.index,SESSION_TOTAL,session.correct)}</strong>
  <span aria-hidden="true" style="margin-inline-start:.6rem">${dots}</span>
  <div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="${SESSION_TOTAL}"
   aria-valuenow="${session.answered}" aria-label="${t().session(session.index,SESSION_TOTAL,session.correct)}">
  <span style="width:${Math.round(session.answered/SESSION_TOTAL*100)}%"></span></div>`;}
function startGame(id){
 clearTimeout(rhythmTimer); // a pending rhythm score must not fire in another game
 if(id==="note_runner"){currentGame=id;session=null;renderSession();
  $("gameCard").classList.add("hidden");
  $("runnerCard").classList.remove("hidden");renderQuestMap();drawRunner();
  $("runnerCard").scrollIntoView({behavior:"smooth"});return;}
 $("runnerCard").classList.add("hidden");stopRunner();
 currentGame=id;$("gameCard").classList.remove("hidden");
 const isl=ISLANDS.find(i=>i.id===id);
 $("gameTitle").textContent=isl[lang]||isl.en;
 $("modeWrap").classList.toggle("hidden",id!=="scale_explorer");
 startSession();newQuestion();$("gameCard").scrollIntoView({behavior:"smooth"});}
$("backBtn").onclick=()=>{stopPrompt();clearTimeout(rhythmTimer);
 $("gameCard").classList.add("hidden");currentGame=null;pendingDaily=null;session=null;renderSession();};
$("runnerBackBtn").onclick=()=>{stopRunner();$("runnerCard").classList.add("hidden");currentGame=null;};
// Changing difficulty/mode by hand starts a fresh session (and cancels a
// pending daily challenge, which has its own fixed difficulty).
$("difficulty").onchange=()=>{if(currentGame&&currentGame!=="note_runner"){
 pendingDaily=null;keepPlace($("prompt"),()=>{startSession();newQuestion();});}};
$("scaleMode").onchange=()=>{if(currentGame==="scale_explorer"){
 pendingDaily=null;keepPlace($("prompt"),()=>{startSession();newQuestion();});}};
function newQuestion(){
 stopPrompt();
 answered=false;buildStep=0;$("feedback").innerHTML="";
 $("nextBtn").classList.add("hidden");$("replayBtn").disabled=true;
 const diff=$("difficulty").value;
 pianoStep=0;rhythmTaps=[];clearTimeout(rhythmTimer);
 question=currentGame==="note_detective"?makeNoteQuestion(diff)
  :currentGame==="composer_detective"?makeComposerQuestion(diff)
  :currentGame==="music_logic"?makeLogicQuestion(diff)
  :currentGame==="interval_lab"?makeIntervalQuestion(diff)
  :currentGame==="rhythm_quest"?makeRhythmQuestion(diff)
  :currentGame==="piano_adventure"?makePianoQuestion(diff)
  :currentGame==="melodic_memory"?makeMemoryQuestion(diff)
  :makeScaleQuestion($("scaleMode").value,diff);
 if(pendingDaily)question.daily=pendingDaily;
 $("hintBtn").classList.toggle("hidden",
  !(currentGame==="composer_detective"&&question.hint));
 if(session&&session.game===currentGame&&!session.done){
  session.index=Math.min(session.answered+1,SESSION_TOTAL);renderSession();}
 renderQuestion(false);}
function choiceButtons(list){return list.map(c=>
 `<button type="button" class="choice" data-answer="${c.id}" ${answered?"disabled":""}>${c.label}</button>`).join("");}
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
   audio();playMelody(question.options[Number(b.dataset.hear)]);});
  $("choices").innerHTML=choiceButtons(question.options.map((o,i)=>({id:String(i),label:t().melodyOption(i+1)})));
 }else if(question.mode==="recognize"){
  $("prompt").textContent=t().scalePrompt;
  $("choices").innerHTML=choiceButtons(["major","minor"].map(k=>({id:k,label:t()[k]})));
 }else{
  $("prompt").textContent=t().buildPrompt(question.kind)+` (${Math.min(buildStep+1,7)}/7)`;
  $("choices").innerHTML=["W","H"].map(k=>
   `<button type="button" class="choice" data-step="${k}" ${answered?"disabled":""}>${k==="W"?t().whole:t().half}</button>`).join("");
 }
 document.querySelectorAll("[data-answer]").forEach(b=>
  b.onclick=()=>answer(b.dataset.answer,b));
 document.querySelectorAll("[data-step]").forEach(b=>
  b.onclick=()=>buildAnswer(b.dataset.step,b));}
function playQuestion(){
 if(!question)return;document.dispatchEvent(new CustomEvent("sally-audio-start",{detail:"games"}));audio();stopPrompt();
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
 $("replayBtn").disabled=false;}
$("playBtn").onclick=playQuestion;
$("replayBtn").onclick=playQuestion;
$("nextBtn").onclick=()=>{if(!session?.done)keepPlace($("prompt"),newQuestion);};
$("hintBtn").onclick=()=>{if(question?.hint)
 $("feedback").innerHTML=`<div class="msg warn">💡 ${(question.hint[lang]||question.hint.en)} (${(question.era[lang]||question.era.en)})</div>`;};
function finish(correct,correctLabel,btn){
 // One finish per question: a late rhythm timer or a re-rendered control
 // must never score (or count toward the session) a second time.
 if(answered||!currentGame||!question)return;
 keepPlace(btn&&btn.isConnected?btn:$("gameCard"),()=>finishInPlace(correct,correctLabel,btn));}
function finishInPlace(correct,correctLabel,btn){
 stopPrompt();answered=true;earPromptUntil=0;
 $("hintBtn").classList.add("hidden");
 const r=applyAnswer(progress,question,correct);
 progress=r.progress;
 if(session&&session.game===currentGame&&!session.done){
  session.answered++;if(correct)session.correct++;
  session.results.push(!!correct);
  session.coins+=r.award.coins;session.xp+=r.award.xp;
  if(session.answered>=SESSION_TOTAL)session.done=true;}
 if(question.daily&&correct){progress.dailyDone=[...new Set([...(progress.dailyDone||[]),question.daily])];pendingDaily=null;}
 save();renderProfile();renderMap();
 document.querySelectorAll(".choice,.piano-key").forEach(c=>{c.setAttribute("aria-disabled","true");c.classList.add("locked");});
 if(btn)btn.classList.add(correct?"right":"wrong");
 if(correct){fanfare();setTimeout(()=>sfx("coin"),380);}
 else sfx("gentleWrong");
 if(r.newBadges.length)setTimeout(()=>sfx("checkpoint"),650);
 const badgeMsg=r.newBadges.map(id=>{const b=BADGES.find(x=>x.id===id);
  return `<div class="msg warn">${t().newBadge(b[lang]||b.en)}</div>`;}).join("");
 $("feedback").innerHTML=`<div class="msg ${correct?"ok":"err"}">${
  correct?t().right(r.award.coins,r.award.xp):t().wrong(correctLabel)}</div>${
  question.fact?`<div class="msg warn">${t().fact((question.fact[lang]||question.fact.en))}</div>`:""}${
  question.why?`<div class="msg warn">${t().fact((question.why[lang]||question.why.en))}</div>`:""}${badgeMsg}`;
 renderSession();
 if(session?.done){$("nextBtn").classList.add("hidden");
  const again=$("sessionAgainBtn");if(again)focusNoScroll(again);
  revealIfNeeded($("feedback"));}
 else{$("nextBtn").classList.remove("hidden");
  revealIfNeeded($("feedback"));}}
function answer(value,btn){
 if(answered)return;
 if(currentGame==="composer_detective"){
  finish(value===question.target,(question.answer[lang]||question.answer.en),btn);
 }else if(currentGame==="music_logic"||currentGame==="interval_lab"){
  const ans=question.choices.find(c=>c.id===question.answerId);
  finish(value===question.answerId,(ans[lang]||ans.en),btn);
 }else if(currentGame==="melodic_memory"){
  finish(Number(value)===question.answerIndex,t().melodyOption(question.answerIndex+1),btn);
 }else if(currentGame==="note_detective"){
  const ok=value===question.target;
  if(ok)playNote(question.target);
  finish(ok,noteName(question.target),btn);
 }else finish(value===question.kind,t()[question.kind],btn);}
function pianoTap(key,btn){
 if(answered)return;audio();playMidi(pianoKeyMidi(key),0,.8);
 if(key!==question.sequence[pianoStep]){
  btn.classList.add("wrong");sfx("gentleWrong");
  pianoStep=0;keepPlace($("extraPlay"),renderQuestion);return;} // gentle restart, no penalty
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
  finish(false,pattern.map(s=>s==="W"?t().whole:t().half).join(" ← "),btn);return;}
 buildStep++;
 tone(scaleFreqs(question.root,question.kind)[buildStep]);
 if(buildStep>=pattern.length){playScale(question.root,question.kind);
  finish(true,t()[question.kind],btn);}
 else keepPlace($("choices"),renderQuestion);}
renderLang();

// --- Note Runner: original 3-lane musical adventure (canvas) ---
let run=null,runStage=0,runRaf=null,runPaused=false,pendingMove=null,scaleClimb=0;
const RT={
 ar:{title:"مغامرة عدّاء النغمات (Note Runner Adventure) 🏃♪",back:"← العودة إلى الخريطة",
  how:"اركضوا في ثلاث حارات، اجمعوا النغمات (Notes) لتسلّق السلم (Scale) الموسيقي، واقفزوا فوق علامات السكوت (Rest)! اسحبوا على الشاشة أو استخدموا الأسهم: يمين/يسار للتبديل، أعلى للقفز، أسفل للانزلاق.",
  start:"▶ ابدأوا المغامرة",pause:"⏸ إيقاف مؤقت",resume:"▶ تابعوا",
  hearts:h=>"❤️".repeat(h),score:s=>`النقاط: ${s}`,notes:n=>`النغمات (Notes): ♪ ${n}`,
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
 he:{title:"הרפתקת רץ הצלילים (Note Runner Adventure) 🏃♪",back:"← חזרה למפה",
  how:"רוצו בשלושה נתיבים, אספו צלילים (Notes) כדי לטפס בסולם (Scale) המוזיקלי, וקפצו מעל סימני השתיקה (Rest)! החליקו על המסך או השתמשו במקשי החצים: ימינה/שמאלה להחלפה, למעלה לקפיצה, למטה להחלקה.",
  start:"▶ התחילו את ההרפתקה",pause:"⏸ השהיה",resume:"▶ המשיכו",
  hearts:h=>"❤️".repeat(h),score:s=>`ניקוד: ${s}`,notes:n=>`צלילים (Notes): ♪ ${n}`,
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
 $("runnerFeedback").innerHTML=`<div class="msg ${run.finished?"ok":"warn"}">${
  run.finished?rt().win(r.award.coins,r.award.xp):rt().lose}</div>${badgeMsg}`;}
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
