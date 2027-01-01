import {LEVELS,CHEST_REWARD,chestCount,newAdventure,move,answer,continueAdventure,staffPosition,pitchFrequency} from "./treasure-logic.mjs";
import {createFeedbackVoice,movementEffect} from "./treasure-feedback.mjs?v=20270101-game-sfx";
const $=id=>document.getElementById(id);
const T={
 ar:{dir:"rtl",back:"← عالم سالي الموسيقي",title:"كنز النغمات",sub:"استكشفوا ثلاثة عوالم موسيقية، واجمعوا العملات الافتراضية، وافتحوا صناديق التحديات من خلال قراءة النغمات (Notes).",choose:"اختاروا الشخصية التي تفضّلونها",girl:"فتاة",boy:"فتى",privacy:"لا يتطلّب اللعب إنشاء حساب أو إدخال بيانات شخصية. العملات افتراضية ومخصّصة للعبة فقط.",level:"المستوى",levels:["حديقة النغمات","بحيرة الألحان","مرصد النجوم"],coins:"عملات",chests:"صناديق",walk:"استخدموا مفاتيح الأسهم، أو اضغطوا على مربّع مجاور. أجيبوا عن أسئلة الصناديق جميعها لفتح البوابة.",board:"خريطة المغامرة",moveGroup:"مفاتيح الحركة",up:"أعلى",down:"أسفل",left:"يسار",rightDirection:"يمين",change:"إعادة البدء أو تغيير الشخصية",guide:"لحن، المرشد الموسيقي",question:"ما اسم النغمة (Note) الظاهرة؟",questionHelp:"تأمّلوا موضع النغمة على المدرّج الموسيقي (Staff)، ثم اختاروا إجابة واحدة.",clef:"مفتاح صول (Treble Clef)",hear:"♪ استمعوا إلى النغمة",answers:"خيارات الإجابة الأربعة",next:"تابعوا المغامرة",events:{start:"مرحبًا بكم في المغامرة! اجمعوا العملات واكتشفوا صناديق الأسئلة.",wall:"جرّبوا طريقًا آخر.",locked:"لحلّ تحدّي البوابة، أجيبوا عن أسئلة جميع الصناديق أولًا.",move:"",coin:"رائع! أضفتم عملة افتراضية إلى رصيدكم.",chest:"وجدتم صندوقًا! أجيبوا عن سؤال المرشد الموسيقي لفتحه.",correct:"أحسنتم! فُتح الصندوق.",wrong:"",continue:"تابعوا استكشاف العالم للوصول إلى الصندوق التالي."},wrong:"ليست هذه الإجابة الصحيحة. لا بأس، جرّبوا خيارًا آخر.",hint:position=>"تلميح: تقع النغمة "+position+". يشير الخط السفلي في مفتاح صول (Treble Clef) إلى مي (E4). انتقلوا خطوةً واحدة بين كل خط وفراغ صعودًا أو نزولًا.",right:(name,n,position)=>"أحسنتم! اسم النغمة هو "+name+"، وموضعها "+position+". أضفتم "+n+" عملات افتراضية إلى رصيدكم.",levelWon:"أحسنتم! أتممتم هذا المستوى.",allWon:"أبطال كنز النغمات!",winText:n=>"رصيدكم في المغامرة: "+n+" عملة افتراضية. لقد فتحتم الصناديق باستخدام مهارتكم في قراءة النغمات.",nextLevel:"المستوى التالي",again:"العبوا من جديد",notes:{C:"دو (Do / C)",D:"ري (Re / D)",E:"مي (Mi / E)",F:"فا (Fa / F)",G:"صول (Sol / G)",A:"لا (La / A)",B:"سي (Si / B)"},tiles:{S:"بداية",o:"عملة",T:"صندوق سؤال موسيقي",E:"بوابة",wall:"حاجز",empty:"طريق",solved:"صندوق مكتمل",player:"شخصيتكم"},staff:"مدرّج موسيقي بمفتاح صول (Treble Clef)، موضع النغمة: ",positions:["على الخط الإضافي أسفل المدرّج","في الفراغ تحت الخط السفلي","على الخط الأول من الأسفل","في الفراغ الأول من الأسفل","على الخط الثاني من الأسفل","في الفراغ الثاني","على الخط الثالث","في الفراغ الثالث","على الخط الرابع","في الفراغ الرابع","على الخط الخامس","في الفراغ فوق الخط الخامس"],feedbackSound:"أصوات اللعبة",soundError:"يتعذّر تشغيل الصوت على هذا الجهاز."},
 en:{dir:"ltr",back:"← Sally Music World",title:"Melody Treasure",sub:"Explore musical worlds, collect coins and unlock puzzle chests by reading notes!",choose:"Choose your adventurer",girl:"Girl",boy:"Boy",privacy:"No names or sign-in. Coins are virtual and stay inside this adventure.",level:"Level",levels:["Melody Garden","Harmony Lagoon","Star Observatory"],coins:"Coins",chests:"Chests",walk:"Use the arrow keys or tap an adjacent tile. Solve every chest to unlock the gate.",board:"Adventure map",moveGroup:"Movement controls",up:"Up",down:"Down",left:"Left",rightDirection:"Right",change:"Restart / change character",guide:"Melody the owl",question:"What is the name of this note?",questionHelp:"Look at the note’s position on the staff, then choose one answer.",clef:"Treble clef",hear:"♪ Hear the note",answers:"Four answers",next:"Continue exploring",events:{start:"Let's go! Collect coins and discover chests.",wall:"Try another path.",locked:"Solve all the chest puzzles first.",move:"",coin:"Well done! +1 virtual coin.",chest:"You found a chest! Melody has a musical question.",correct:"Excellent! You unlocked the chest.",wrong:"",continue:"On to the next chest!"},wrong:"Good try! Try another answer.",hint:position=>"Hint: the note is "+position+". The bottom line of the treble staff is E4 (Mi); count one step for each line or space, up or down.",right:(name,n,position)=>"Well done! The note is "+name+", positioned "+position+". You earned "+n+" virtual coins.",levelWon:"Level complete!",allWon:"Melody Treasure champions!",winText:n=>"You earned "+n+" virtual coins. Each chest was unlocked by your musicianship!",nextLevel:"Next level",again:"Play again",notes:{C:"Do (C)",D:"Re (D)",E:"Mi (E)",F:"Fa (F)",G:"Sol (G)",A:"La (A)",B:"Si (B)"},tiles:{S:"Start",o:"Coin",T:"Question chest",E:"Gate",wall:"Obstacle",empty:"Path",solved:"Solved chest",player:"Your character"},staff:"Treble clef staff, ",positions:["on the ledger line below the staff","in the space below the bottom line","on the first line from the bottom","in the first space from the bottom","on the second line from the bottom","in the second space","on the third line","in the third space","on the fourth line","in the fourth space","on the fifth line","in the space above the fifth line"],feedbackSound:"Game sounds",soundError:"Sound is not available on this device."},
 he:{dir:"rtl",back:"← עולם המוזיקה של סאלי",title:"אוצר הצלילים",sub:"צאו להרפתקה מוזיקלית, אספו מטבעות ופתחו תיבות חידה בעזרת קריאת תווים!",choose:"בחרו דמות להרפתקה",girl:"ילדה",boy:"ילד",privacy:"בלי שמות או הרשמה. המטבעות וירטואליים ונשארים במשחק בלבד.",level:"שלב",levels:["גן הצלילים","לגונת ההרמוניה","מצפה הכוכבים"],coins:"מטבעות",chests:"תיבות",walk:"השתמשו בחצים או לחצו על משבצת סמוכה. פתרו את כל התיבות כדי לפתוח את השער.",board:"מפת ההרפתקה",moveGroup:"מקשי תנועה",up:"למעלה",down:"למטה",left:"שמאלה",rightDirection:"ימינה",change:"התחלה מחדש / החלפת דמות",guide:"הינשוף מלודי",question:"מה שם הצליל הזה?",questionHelp:"התבוננו במיקום התו על החמשה ובחרו תשובה אחת.",clef:"מפתח סול (Treble Clef)",hear:"♪ האזינו לצליל",answers:"ארבע תשובות",next:"המשיכו בהרפתקה",events:{start:"קדימה! אספו מטבעות וגלו תיבות.",wall:"נסו דרך אחרת.",locked:"פתרו קודם את כל חידות התיבות.",move:"",coin:"כל הכבוד! +1 מטבע וירטואלי.",chest:"מצאתם תיבה! למלודי יש שאלה מוזיקלית.",correct:"כל הכבוד! התיבה נפתחה.",wrong:"",continue:"לתיבה הבאה!"},wrong:"ניסיון יפה! נסו תשובה נוספת.",hint:position=>"רמז: התו נמצא "+position+". הקו התחתון במפתח סול הוא מי (E4); ספרו צעד אחד בכל קו או רווח, למעלה או למטה.",right:(name,n,position)=>"כל הכבוד! זה "+name+", ומיקומו "+position+". הרווחתם "+n+" מטבעות וירטואליים.",levelWon:"השלב הושלם!",allWon:"אלופי אוצר הצלילים!",winText:n=>"הרווחתם "+n+" מטבעות וירטואליים. כל תיבה נפתחה בזכות הידע המוזיקלי שלכם!",nextLevel:"השלב הבא",again:"שחקו שוב",notes:{C:"דו (C)",D:"רה (D)",E:"מי (E)",F:"פה (F)",G:"סול (G)",A:"לה (A)",B:"סי (B)"},tiles:{S:"התחלה",o:"מטבע",T:"תיבת שאלה",E:"שער",wall:"מכשול",empty:"שביל",solved:"תיבה פתורה",player:"הדמות שלכם"},staff:"חמשה במפתח סול, ",positions:["על קו העזר מתחת לחמשה","ברווח מתחת לקו התחתון","על הקו הראשון מלמטה","ברווח הראשון מלמטה","על הקו השני מלמטה","ברווח השני","על הקו השלישי","ברווח השלישי","על הקו הרביעי","ברווח הרביעי","על הקו החמישי","ברווח מעל הקו החמישי"],feedbackSound:"צלילי המשחק",soundError:"השמע אינו זמין במכשיר זה."}
};
const requested=new URLSearchParams(location.search).get("lang");
let preferred;try{preferred=localStorage.getItem("sally-lang");}catch{}
let lang=Object.hasOwn(T,requested)?requested:Object.hasOwn(T,preferred)?preferred:"ar";
let state=null, audioContext=null, oscillator=null,toneGeneration=0;
function getAudioContext(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error("unavailable");
 if(!audioContext||audioContext.state==="closed")audioContext=new AC();return audioContext;
}
const voice=createFeedbackVoice();
const voicePreferenceKey="sally-treasure-feedback-muted";
let voiceMuted=false;try{voiceMuted=localStorage.getItem(voicePreferenceKey)==="1";}catch{}
const feedbackSound=$("feedbackSound");
function syncVoice(){
 voice.setLanguage(lang);voice.setEnabled(!voiceMuted);
 if(feedbackSound){feedbackSound.hidden=false;feedbackSound.textContent=(voiceMuted?"🔇 ":"🔊 ")+T[lang].feedbackSound;feedbackSound.setAttribute("aria-label",T[lang].feedbackSound);feedbackSound.setAttribute("aria-pressed",String(!voiceMuted));}
}
const t=()=>T[lang];
const text=(id,value)=>{$(id).textContent=value;};
const person=(character)=>'<span class="person '+character+'" aria-hidden="true"><i class="hair"></i><i class="head"></i><i class="shirt"></i></span>';
const coin='<span class="coin-icon" aria-hidden="true">♪</span>';
function localize(){
 const l=t();document.documentElement.lang=lang;document.documentElement.dir=l.dir;
 document.title=l.title+" | Sally Music Classes";syncVoice();
 const pairs={backLink:l.back,title:l.title,subtitle:l.sub,chooseTitle:l.choose,girlLabel:l.girl,boyLabel:l.boy,privacy:l.privacy,coinsLabel:l.coins,chestsLabel:l.chests,walkHint:l.walk,changeCharacter:l.change,guideName:l.guide,questionTitle:l.question,questionHelp:l.questionHelp,clefLabel:l.clef,hearNote:l.hear,nextAfterAnswer:l.next};
 Object.entries(pairs).forEach(([id,value])=>text(id,value));
 $("backLink").href="games.html?lang="+lang;$("board").setAttribute("aria-label",l.board);$("dpad").setAttribute("aria-label",l.moveGroup);$("answers").setAttribute("aria-label",l.answers);
 document.querySelectorAll("[data-language]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.language===lang)));
 for(const [cls,label] of [["up",l.up],["down",l.down],["left",l.left],["right",l.rightDirection]])document.querySelector(".dpad ."+cls).setAttribute("aria-label",label);
 if(state)render();
}
function choose(character){
 stopTone();voice.stop();voice.prepare();state=newAdventure(character);voice.playEffect("start");$("intro").hidden=true;$("gameShell").hidden=false;render();focus($("board"));
}
function restart(){stopTone();voice.stop();text("audioStatus","");state=null;$("gameShell").hidden=true;$("intro").hidden=false;focus(document.querySelector("[data-character]"));}
function focus(el){if(!el)return;try{el.focus({preventScroll:true});}catch{el.focus();}}
function render(){
 const l=t(),stage=LEVELS[state.stage];
 text("levelLabel",l.level+" "+(state.stage+1)+" / "+LEVELS.length);text("levelName",l.levels[state.stage]);text("coinCount",state.coins);text("chestCount",state.solved.length+"/"+chestCount(state.stage));
 const board=$("board");board.className="board "+stage.id;board.replaceChildren();
 stage.grid.forEach((row,y)=>[...row].forEach((tile,x)=>{
  const id=x+","+y, here=x===state.x&&y===state.y, collected=state.collected.includes(id), solved=state.solved.includes(id);
  const adjacent=Math.abs(x-state.x)+Math.abs(y-state.y)===1, btn=document.createElement("button");
  btn.type="button";btn.className="tile";btn.dataset.x=x;btn.dataset.y=y;btn.tabIndex=-1;
  btn.disabled=tile==="#"||!adjacent||state.phase!=="walk";
  let token=tile==="#"?"wall":tile==="o"&&!collected?"coin-tile":tile==="T"?"chest-tile":tile==="E"?"exit-tile":"path";
  btn.classList.add(token);if(here)btn.classList.add("player");if(solved)btn.classList.add("solved");
  if(tile==="E"&&state.solved.length===chestCount(state.stage))btn.classList.add("exit-open");
  const key=tile==="#"?"wall":tile==="o"&&collected?"empty":tile==="."?"empty":tile==="T"&&solved?"solved":tile;
  btn.setAttribute("aria-label",(here?l.tiles.player+" · ":"")+(l.tiles[key]||l.tiles.empty)+" ("+(y+1)+", "+(x+1)+")");
  if(tile==="o"&&!collected)btn.innerHTML=coin;
  if(tile==="T")btn.innerHTML='<span class="chest-art" aria-hidden="true"></span>';
  if(tile==="E")btn.innerHTML='<span class="gate" aria-hidden="true">'+(state.solved.length===chestCount(state.stage)?"✓":"•")+'</span>';
  if(here)btn.insertAdjacentHTML("beforeend",person(state.character));
  board.append(btn);
 }));
 document.querySelectorAll("[data-dx]").forEach(b=>b.disabled=state.phase!=="walk");
 text("status",l.events[state.event]||"");
 const q=state.question,challenge=$("challenge");challenge.hidden=!q;
 if(q){
   const pos=staffPosition(q.pitch),head=$("note");head.style.top=pos.y+"px";head.classList.toggle("down",!pos.stemUp);$("ledger").hidden=!pos.ledger;
   $("staff").setAttribute("aria-label",l.staff+l.positions[q.pitch.step]);
   $("answers").replaceChildren();
   q.choices.forEach(letter=>{const b=document.createElement("button");b.type="button";b.className="answer";b.dataset.answer=letter;b.textContent=l.notes[letter];
     if(q.wrong.includes(letter)){b.classList.add("wrong");b.disabled=true;}
     if(state.phase==="solved"){b.disabled=true;if(letter===q.pitch.letter)b.classList.add("correct");}
     $("answers").append(b);
   });
   text("feedback",state.phase==="solved"?l.right(l.notes[q.pitch.letter],CHEST_REWARD,l.positions[q.pitch.step]):q.attempts?l.wrong+(q.attempts>=2?" "+l.hint(l.positions[q.pitch.step]):""):"");
   $("nextAfterAnswer").hidden=state.phase!=="solved";
 }
 const won=state.phase==="stageWon"||state.phase==="finished";$("victory").hidden=!won;
 if(won){
   text("victoryTitle",state.phase==="finished"?l.allWon:l.levelWon);text("victoryText",l.winText(state.coins));text("nextLevel",state.phase==="finished"?l.again:l.nextLevel);
 }
}
function reveal(el){el.scrollIntoView({block:"nearest",behavior:"auto"});}
function step(dx,dy){
 if(!state||state.phase!=="walk")return;
 const previous=state,next=move(state,dx,dy);if(next===previous)return;state=next;
 const effect=movementEffect(previous,next);if(effect){stopTone();voice.playEffect(effect);}
 render();
 if(state.phase==="question"){reveal($("challenge"));focus($("answers").querySelector("button:not(:disabled)"));}
 else if(state.phase==="stageWon"||state.phase==="finished"){reveal($("victory"));focus($("nextLevel"));}
}
document.querySelectorAll("[data-character]").forEach(b=>b.addEventListener("click",()=>choose(b.dataset.character)));
document.querySelectorAll("[data-language]").forEach(b=>b.addEventListener("click",()=>{voice.stop();stopTone();lang=b.dataset.language;localize();if(state)voice.prepare();}));
document.querySelectorAll("[data-dx]").forEach(b=>b.addEventListener("click",()=>step(Number(b.dataset.dx),Number(b.dataset.dy))));
$("board").addEventListener("click",e=>{const tile=e.target.closest("[data-x]");if(!tile||!state)return;step(Number(tile.dataset.x)-state.x,Number(tile.dataset.y)-state.y);if(state.phase==="walk")focus($("board"));});
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
$("gameShell").addEventListener("keydown",e=>{if(!state||state.phase!=="walk"||!arrows[e.key]||e.altKey||e.ctrlKey||e.metaKey)return;if(e.target===$("board")||e.target.closest("#dpad")){e.preventDefault();step(...arrows[e.key]);}});
$("answers").addEventListener("click",e=>{
 const b=e.target.closest("[data-answer]");if(!b||!state)return;
 const previous=state;
 state=answer(state,b.dataset.answer);if(state===previous)return;
 stopTone();voice.play(state.phase==="solved"?"correct":"retry");render();
 focus(state.phase==="solved"?$("nextAfterAnswer"):$("answers").querySelector("button:not(:disabled)"));
});
$("nextAfterAnswer").addEventListener("click",()=>{if(!state)return;stopTone();voice.stop();text("audioStatus","");state=continueAdventure(state);render();focus($("board"));reveal($("board"));});
$("nextLevel").addEventListener("click",()=>{if(!state)return;stopTone();voice.stop();if(state.phase==="finished")restart();else{const previous=state;state=continueAdventure(state);if(state.stage!==previous.stage)voice.playEffect("start");render();focus($("board"));reveal($("board"));}});
$("changeCharacter").addEventListener("click",restart);
function stopTone(){toneGeneration++;if(oscillator){try{oscillator.stop();}catch{}oscillator=null;}}
$("hearNote").addEventListener("click",async()=>{
 if(!state?.question)return;
 text("audioStatus","");
 try{
  voice.stop();stopTone();const generation=toneGeneration;getAudioContext();
  if(audioContext.state!=="running")await audioContext.resume();if(generation!==toneGeneration||!state?.question)return;
  const o=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;
  oscillator=o;o.frequency.value=pitchFrequency(state.question.pitch);o.type="sine";
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.09,now+.025);gain.gain.exponentialRampToValueAtTime(.001,now+.65);o.connect(gain);gain.connect(audioContext.destination);o.start(now);o.stop(now+.68);
  o.onended=()=>{if(oscillator===o)oscillator=null;o.disconnect();gain.disconnect();};
 }catch{text("audioStatus",t().soundError);}
});
if(feedbackSound)feedbackSound.addEventListener("click",()=>{
 voiceMuted=!voiceMuted;try{localStorage.setItem(voicePreferenceKey,voiceMuted?"1":"0");}catch{}
 syncVoice();if(!voiceMuted)voice.prepare();
});
window.addEventListener("pagehide",()=>{voice.stop();stopTone();});
document.addEventListener("visibilitychange",()=>{if(document.hidden){voice.stop();stopTone();}});
localize();

