import {levelsFor,CHEST_REWARD,chestCount,newAdventure,move,answer,continueAdventure,staffPosition,pitchFrequency,firstStageOfGame,STAGES_PER_GAME,GAME_COUNT} from "./treasure-logic.mjs?v=20270102-full-note-coverage";
import {createFeedbackVoice,movementEffect} from "./treasure-feedback.mjs?v=20270101-game-sfx";
const $=id=>document.getElementById(id);
const T={
 ar:{dir:"rtl",back:"← عالم سالي الموسيقي",title:"كنز النغمات",sub:"خمس ألعاب منفصلة، ولكل لعبة مراحلها: من دو إلى صول، ثم جسر النغمات، ثم من صول إلى فا، ثم مدخل الخطوط الإضافية (Ledger Lines)، وأخيرًا الخطوط الإضافية الصعبة. في كل مرحلة تمرّون على كل نوتات اللعبة مخلوطة بترتيب مختلف في قراءة النغمات (Notes).",choose:"اختاروا الشخصية التي تفضّلونها",girl:"فتاة",boy:"فتى",privacy:"لا يتطلّب اللعب إنشاء حساب أو إدخال بيانات شخصية. العملات افتراضية ومخصّصة للعبة فقط.",level:"المرحلة",levels:["حديقة النغمات","جسر النغمات","بحيرة الألحان","بوابة الخطوط الإضافية","مرصد النجوم"],coins:"عملات",chests:"صناديق",walk:"استخدموا مفاتيح الأسهم، أو اضغطوا على مربّع مجاور. في كل مرحلة كل نوتات اللعبة مخلوطة؛ أجيبوا عنها جميعها لفتح البوابة والانتقال إلى المرحلة التالية داخل اللعبة نفسها.",board:"خريطة المغامرة",moveGroup:"مفاتيح الحركة",up:"أعلى",down:"أسفل",left:"يسار",rightDirection:"يمين",change:"إعادة البدء أو تغيير الشخصية",guide:"لحن، المرشد الموسيقي",question:"ما اسم النغمة (Note) الظاهرة؟",questionHelp:"تأمّلوا موضع النغمة على المدرّج الموسيقي (Staff)، ثم اختاروا إجابة واحدة.",clef:"مفتاح صول (Treble Clef)",hear:"♪ استمعوا إلى النغمة",answers:"خيارات الإجابة الأربعة",nextQuestion:"السؤال التالي",questionProgress:"السؤال {part} من {total} في هذه المرحلة.",stageProgress:"اللعبة {game} من ٥ — المرحلة {stage} من ٣ في هذه اللعبة",next:"تابعوا المغامرة",events:{start:"مرحبًا بكم في المغامرة! اجمعوا العملات واكتشفوا صناديق الأسئلة.",wall:"جرّبوا طريقًا آخر.",locked:"لحلّ تحدّي البوابة، أجيبوا عن أسئلة جميع الصناديق أولًا.",move:"",coin:"رائع! أضفتم عملة افتراضية إلى رصيدكم.",chest:"وجدتم صندوقًا! أجيبوا عن سؤال المرشد الموسيقي لفتحه.",correct:"أحسنتم! فُتح الصندوق.",wrong:"",continue:"تابعوا استكشاف العالم للوصول إلى الصندوق التالي.","correctPart":"أحسنتم! بقي سؤال في هذا الصندوق.","chestPart":"سؤال جديد في الصندوق نفسه."},wrong:"ليست هذه الإجابة الصحيحة. لا بأس، جرّبوا خيارًا آخر.",hint:(position,clef="treble")=>"تلميح: تقع النغمة "+position+". يشير الخط السفلي إلى "+(clef==="bass"?"صول (G2) في مفتاح فا (Bass Clef)":"مي (E4) في مفتاح صول (Treble Clef)")+". انتقلوا خطوةً واحدة بين كل خط وفراغ صعودًا أو نزولًا.",right:(name,n,position)=>"أحسنتم! اسم النغمة هو "+name+"، وموضعها "+position+". أضفتم "+n+" عملات افتراضية إلى رصيدكم.",levelWon:"أحسنتم! أتممتم هذه المرحلة.",allWon:"أبطال كنز النغمات!",winText:n=>"رصيدكم في المغامرة: "+n+" عملة افتراضية. لقد فتحتم الصناديق باستخدام مهارتكم في قراءة النغمات.",nextLevel:"المرحلة التالية",again:"العبوا من جديد",notes:{C:"دو (Do / C)",D:"ري (Re / D)",E:"مي (Mi / E)",F:"فا (Fa / F)",G:"صول (Sol / G)",A:"لا (La / A)",B:"سي (Si / B)"},tiles:{S:"بداية",o:"عملة",T:"صندوق سؤال موسيقي",E:"بوابة",wall:"حاجز",empty:"طريق",solved:"صندوق مكتمل",player:"شخصيتكم"},staff:"مدرّج موسيقي بمفتاح صول (Treble Clef)، موضع النغمة: ",positions:{"15":"في الفراغ بين الخطين الإضافيين الثاني والثالث أعلى المدرّج","16":"على الخط الإضافي الثالث أعلى المدرّج","-4":"على الخط الإضافي الثالث أسفل المدرّج","-3":"في الفراغ بين الخطين الإضافيين الثاني والثالث أسفل المدرّج","-2":"على الخط الإضافي الثاني أسفل المدرّج","-1":"في الفراغ أسفل الخط الإضافي الأول","0":"على الخط الإضافي الأول أسفل المدرّج","1":"في الفراغ تحت الخط السفلي","2":"على الخط الأول من الأسفل","3":"في الفراغ الأول من الأسفل","4":"على الخط الثاني من الأسفل","5":"في الفراغ الثاني","6":"على الخط الثالث","7":"في الفراغ الثالث","8":"على الخط الرابع","9":"في الفراغ الرابع","10":"على الخط الخامس","11":"في الفراغ فوق الخط الخامس","12":"على الخط الإضافي الأول أعلى المدرّج","13":"في الفراغ أعلى الخط الإضافي الأول","14":"على الخط الإضافي الثاني أعلى المدرّج"},clefChoiceLabel:"اختاروا اليد والمفتاح الموسيقي",clefChoices:{"treble":"اليد اليمنى — مفتاح صول","bass":"اليد اليسرى — مفتاح فا","mixed":"اليدان — مفتاحا صول وفا"},bassClef:"مفتاح فا (Bass Clef)",bassStaff:"مدرّج موسيقي بمفتاح فا (Bass Clef)، موضع النغمة: ",difficulties:["مبتدئ","مبتدئ متقدّم","متوسط","متقدّم","صعب"],ranges:{"treble":["دو–صول (C4–G4)","دو–لا (C4–A4)","صول–فا (G4–F5)","مدخل الخطوط الإضافية (Ledger Lines)","الخطوط الإضافية الصعبة (حتى ٣ خطوط فوق المدرّج وتحته)"],"bass":["فا–دو (F3–C4)","ري–دو (D3–C4)","صول–فا (G3–F2)","مدخل الخطوط الإضافية (Ledger Lines)","الخطوط الإضافية الصعبة (حتى ٣ خطوط فوق المدرّج وتحته)"],"mixed":["صول: C4–G4 / فا: F3–C4","صول: C4–A4 / فا: D3–C4","صول: G4–F5 / فا: F2–G3","مدخل الخطوط الإضافية في المفتاحين","حتى ثلاثة خطوط إضافية فوق المدرّج وتحته في المفتاحين"]},chooseGame:"اختاروا لعبة من الألعاب الخمس",gameDescriptions:["من دو إلى صول","جسر من دو إلى لا","من صول إلى فا","بداية الخطوط الإضافية","حتى ثلاثة خطوط إضافية فوق المدرّج وتحته"],stagesCount:"٣ مراحل",completedGame:"أُكملت ✓",chooseAnotherGame:"اختيار لعبة أخرى",backToGames:"العودة إلى الألعاب الخمس",nextGame:"اللعبة التالية",gameWon:"أحسنتم! أتممتم هذه اللعبة.",feedbackSound:"أصوات اللعبة",soundError:"يتعذّر تشغيل الصوت على هذا الجهاز."},
 en:{dir:"ltr",back:"← Sally Music World",title:"Melody Treasure",sub:"Five separate games, each with its own stages: Do to Sol, the Note Bridge, Sol to Fa, an introduction to ledger lines, and finally the hard ledger-line game. Every stage passes through the full note set of its game, shuffled in a different order each time.",choose:"Choose your adventurer",girl:"Girl",boy:"Boy",privacy:"No names or sign-in. Coins are virtual and stay inside this adventure.",level:"Stage",levels:["Melody Garden","Note Bridge","Harmony Lagoon","Ledger Gate","Star Observatory"],coins:"Coins",chests:"Chests",walk:"Use the arrow keys or tap an adjacent tile. Each stage has the full shuffled note set of its game; solve them all to unlock the gate to the next stage in the same game.",board:"Adventure map",moveGroup:"Movement controls",up:"Up",down:"Down",left:"Left",rightDirection:"Right",change:"Restart / change character",guide:"Melody the owl",question:"What is the name of this note?",questionHelp:"Look at the note’s position on the staff, then choose one answer.",clef:"Treble clef",hear:"♪ Hear the note",answers:"Four answers",nextQuestion:"Next question",questionProgress:"Question {part} of {total} in this stage.",stageProgress:"Game {game} of 5 — stage {stage} of 3 in this game",next:"Continue exploring",events:{start:"Let's go! Collect coins and discover chests.",wall:"Try another path.",locked:"Solve all the chest puzzles first.",move:"",coin:"Well done! +1 virtual coin.",chest:"You found a chest! Melody has a musical question.",correct:"Excellent! You unlocked the chest.",wrong:"",continue:"On to the next chest!","correctPart":"Well done! One more question in this chest.","chestPart":"A new question in the same chest."},wrong:"Good try! Try another answer.",hint:(position,clef="treble")=>"Hint: the note is "+position+". The bottom line of the "+(clef==="bass"?"bass staff is G2 (Sol)":"treble staff is E4 (Mi)")+"; count one step for each line or space, up or down.",right:(name,n,position)=>"Well done! The note is "+name+", positioned "+position+". You earned "+n+" virtual coins.",levelWon:"Stage complete!",allWon:"Melody Treasure champions!",winText:n=>"You earned "+n+" virtual coins. Each chest was unlocked by your musicianship!",nextLevel:"Next stage",again:"Play again",notes:{C:"Do (C)",D:"Re (D)",E:"Mi (E)",F:"Fa (F)",G:"Sol (G)",A:"La (A)",B:"Si (B)"},tiles:{S:"Start",o:"Coin",T:"Question chest",E:"Gate",wall:"Obstacle",empty:"Path",solved:"Solved chest",player:"Your character"},staff:"Treble clef staff, ",positions:{"15":"in the space between the second and third ledger lines above the staff","16":"on the third ledger line above the staff","-4":"on the third ledger line below the staff","-3":"in the space between the second and third ledger lines below the staff","-2":"on the second ledger line below the staff","-1":"in the space below the first lower ledger line","0":"on the first ledger line below the staff","1":"in the space below the bottom line","2":"on the first line from the bottom","3":"in the first space from the bottom","4":"on the second line from the bottom","5":"in the second space","6":"on the third line","7":"in the third space","8":"on the fourth line","9":"in the fourth space","10":"on the fifth line","11":"in the space above the fifth line","12":"on the first ledger line above the staff","13":"in the space above the first upper ledger line","14":"on the second ledger line above the staff"},clefChoiceLabel:"Choose a hand and clef",clefChoices:{"treble":"Right hand — Treble clef","bass":"Left hand — Bass clef","mixed":"Both hands — Mixed clefs"},bassClef:"Bass clef",bassStaff:"Bass clef staff, ",difficulties:["Beginner","Growing beginner","Intermediate","Advanced","Hard"],ranges:{"treble":["Do–Sol (C4–G4)","Do–La (C4–A4)","Sol–Fa (G4–F5)","Ledger lines introduction","Up to three ledger lines above and below"],"bass":["Fa–Do (F3–C4)","Re–Do (D3–C4)","Sol–Fa (G3–F2)","Ledger lines introduction","Up to three ledger lines above and below"],"mixed":["Treble: C4–G4 / Bass: F3–C4","Treble: C4–A4 / Bass: D3–C4","Treble: G4–F5 / Bass: F2–G3","Ledger lines introduction in both clefs","Up to three ledger lines above and below in both clefs"]},chooseGame:"Choose one of the five games",gameDescriptions:["Do to Sol","A bridge from Do to La","Sol to Fa","First ledger lines","Up to three ledger lines above and below"],stagesCount:"3 stages",completedGame:"Completed ✓",chooseAnotherGame:"Choose another game",backToGames:"Back to the five games",nextGame:"Next game",gameWon:"Well done! You completed this game.",feedbackSound:"Game sounds",soundError:"Sound is not available on this device."},
 he:{dir:"rtl",back:"← עולם המוזיקה של סאלי",title:"אוצר הצלילים",sub:"חמישה משחקים נפרדים, ולכל משחק השלבים שלו: מדו עד סול, גשר הצלילים, מסול עד פה, מבוא לקווי עזר, ולבסוף משחק קווי העזר הקשה. בכל שלב עוברים על כל תווי המשחק מעורבבים בסדר אחר בכל פעם.",choose:"בחרו דמות להרפתקה",girl:"ילדה",boy:"ילד",privacy:"בלי שמות או הרשמה. המטבעות וירטואליים ונשארים במשחק בלבד.",level:"שלב",levels:["גן הצלילים","גשר הצלילים","לגונת ההרמוניה","שער קווי העזר","מצפה הכוכבים"],coins:"מטבעות",chests:"תיבות",walk:"השתמשו בחצים או לחצו על משבצת סמוכה. בכל שלב כל תווי המשחק מעורבבים; פתרו את כולם כדי לפתוח את השער לשלב הבא באותו משחק.",board:"מפת ההרפתקה",moveGroup:"מקשי תנועה",up:"למעלה",down:"למטה",left:"שמאלה",rightDirection:"ימינה",change:"התחלה מחדש / החלפת דמות",guide:"הינשוף מלודי",question:"מה שם הצליל הזה?",questionHelp:"התבוננו במיקום התו על החמשה ובחרו תשובה אחת.",clef:"מפתח סול (Treble Clef)",hear:"♪ האזינו לצליל",answers:"ארבע תשובות",nextQuestion:"השאלה הבאה",questionProgress:"שאלה {part} מתוך {total} בשלב זה.",stageProgress:"משחק {game} מתוך 5 — שלב {stage} מתוך 3 במשחק זה",next:"המשיכו בהרפתקה",events:{start:"קדימה! אספו מטבעות וגלו תיבות.",wall:"נסו דרך אחרת.",locked:"פתרו קודם את כל חידות התיבות.",move:"",coin:"כל הכבוד! +1 מטבע וירטואלי.",chest:"מצאתם תיבה! למלודי יש שאלה מוזיקלית.",correct:"כל הכבוד! התיבה נפתחה.",wrong:"",continue:"לתיבה הבאה!","correctPart":"כל הכבוד! נותרה שאלה בתיבה הזו.","chestPart":"שאלה חדשה באותה תיבה."},wrong:"ניסיון יפה! נסו תשובה נוספת.",hint:(position,clef="treble")=>"רמז: התו נמצא "+position+". הקו התחתון במפתח "+(clef==="bass"?"פה הוא סול (G2)":"סול הוא מי (E4)")+"; ספרו צעד אחד בכל קו או רווח, למעלה או למטה.",right:(name,n,position)=>"כל הכבוד! זה "+name+", ומיקומו "+position+". הרווחתם "+n+" מטבעות וירטואליים.",levelWon:"השלב הושלם!",allWon:"אלופי אוצר הצלילים!",winText:n=>"הרווחתם "+n+" מטבעות וירטואליים. כל תיבה נפתחה בזכות הידע המוזיקלי שלכם!",nextLevel:"השלב הבא",again:"שחקו שוב",notes:{C:"דו (C)",D:"רה (D)",E:"מי (E)",F:"פה (F)",G:"סול (G)",A:"לה (A)",B:"סי (B)"},tiles:{S:"התחלה",o:"מטבע",T:"תיבת שאלה",E:"שער",wall:"מכשול",empty:"שביל",solved:"תיבה פתורה",player:"הדמות שלכם"},staff:"חמשה במפתח סול, ",positions:{"15":"ברווח בין קווי העזר השני והשלישי מעל לחמשה","16":"על קו העזר השלישי מעל לחמשה","-4":"על קו העזר השלישי מתחת לחמשה","-3":"ברווח בין קווי העזר השני והשלישי מתחת לחמשה","-2":"על קו העזר השני מתחת לחמשה","-1":"ברווח מתחת לקו העזר הראשון","0":"על קו העזר הראשון מתחת לחמשה","1":"ברווח מתחת לקו התחתון","2":"על הקו הראשון מלמטה","3":"ברווח הראשון מלמטה","4":"על הקו השני מלמטה","5":"ברווח השני","6":"על הקו השלישי","7":"ברווח השלישי","8":"על הקו הרביעי","9":"ברווח הרביעי","10":"על הקו החמישי","11":"ברווח מעל הקו החמישי","12":"על קו העזר הראשון מעל לחמשה","13":"ברווח מעל לקו העזר הראשון","14":"על קו העזר השני מעל לחמשה"},clefChoiceLabel:"בחרו יד ומפתח מוזיקלי",clefChoices:{"treble":"יד ימין — מפתח סול","bass":"יד שמאל — מפתח פה","mixed":"שתי הידיים — שני המפתחות"},bassClef:"מפתח פה (Bass Clef)",bassStaff:"חמשה במפתח פה, ",difficulties:["מתחילים","מתחילים מתקדמים","בינוני","מתקדמים","קשה"],ranges:{"treble":["דו–סול (C4–G4)","דו–לה (C4–A4)","סול–פה (G4–F5)","מבוא לקווי עזר","עד שלושה קווי עזר מעל ומתחת לחמשה"],"bass":["פה–דו (F3–C4)","רה–דו (D3–C4)","סול–פה (G3–F2)","מבוא לקווי עזר","עד שלושה קווי עזר מעל ומתחת לחמשה"],"mixed":["סול: C4–G4 / פה: F3–C4","סול: C4–A4 / פה: D3–C4","סול: G4–F5 / פה: F2–G3","מבוא לקווי עזר בשני המפתחות","עד שלושה קווי עזר מעל ומתחת לחמשה בשני המפתחות"]},chooseGame:"בחרו אחד מחמשת המשחקים",gameDescriptions:["מדו עד סול","גשר מדו עד לה","מסול עד פה","קווי העזר הראשונים","עד שלושה קווי עזר מעל ומתחת לחמשה"],stagesCount:"3 שלבים",completedGame:"הושלם ✓",chooseAnotherGame:"בחירת משחק אחר",backToGames:"חזרה לחמשת המשחקים",nextGame:"המשחק הבא",gameWon:"כל הכבוד! השלמתם את המשחק הזה.",feedbackSound:"צלילי המשחק",soundError:"השמע אינו זמין במכשיר זה."}
};
const requested=new URLSearchParams(location.search).get("lang");
let preferred;try{preferred=localStorage.getItem("sally-lang");}catch{}
let lang=Object.hasOwn(T,requested)?requested:Object.hasOwn(T,preferred)?preferred:"ar";
let clefMode="treble";
let selectedGame=0;
const completedGames=new Set();try{JSON.parse(localStorage.getItem("sally-treasure-completed-games")||"[]").forEach(g=>{if(Number.isInteger(g)&&g>=0&&g<GAME_COUNT)completedGames.add(g);});}catch{}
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
 const selectedClef=state?.question?.clef||state?.clef||clefMode;
 if($("clefChoice")){text("clefChoiceLabel",l.clefChoiceLabel);for(const option of $("clefChoice").options)option.textContent=l.clefChoices[option.value];$("clefChoice").value=clefMode;}
 const pairs={backLink:l.back,title:l.title,subtitle:l.sub,chooseGameTitle:l.chooseGame,chooseTitle:l.choose,chooseAnotherGame:l.chooseAnotherGame,backToGames:l.backToGames,nextGame:l.nextGame,girlLabel:l.girl,boyLabel:l.boy,privacy:l.privacy,coinsLabel:l.coins,chestsLabel:l.chests,walkHint:l.walk,changeCharacter:l.change,guideName:l.guide,questionTitle:l.question,questionHelp:l.questionHelp,clefLabel:selectedClef==="bass"?l.bassClef:l.clef,hearNote:l.hear,nextAfterAnswer:l.next};
 Object.entries(pairs).forEach(([id,value])=>text(id,value));
 $("backLink").href="games.html?lang="+lang;$("board").setAttribute("aria-label",l.board);$("dpad").setAttribute("aria-label",l.moveGroup);$("answers").setAttribute("aria-label",l.answers);
 document.querySelectorAll("[data-language]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.language===lang)));
 for(const [cls,label] of [["up",l.up],["down",l.down],["left",l.left],["right",l.rightDirection]])document.querySelector(".dpad ."+cls).setAttribute("aria-label",label);
 renderGameChoices();
 if(state)render();
}
function renderGameChoices(){
 const l=t(),box=$("gameChoices");if(!box)return;box.replaceChildren();
 for(let game=0;game<GAME_COUNT;game++){
  const b=document.createElement("button");b.type="button";b.className="game-choice game-"+game;b.dataset.game=game;b.setAttribute("aria-pressed",String(game===selectedGame));
  b.innerHTML='<span class="game-number" aria-hidden="true">'+(game+1)+'</span><strong></strong><span class="game-description"></span><span class="game-meta"></span>';
  b.querySelector("strong").textContent=l.levels[game];
  b.querySelector(".game-description").textContent=l.gameDescriptions[game];
  b.querySelector(".game-meta").textContent=l.ranges[clefMode][game]+" · "+l.stagesCount+(completedGames.has(game)?" · "+l.completedGame:"");
  b.addEventListener("click",()=>{selectedGame=game;renderGameChoices();});
  box.append(b);
 }
}
function startGame(game,character){
 selectedGame=game;stopTone();voice.stop();voice.prepare();state=newAdventure(character,firstStageOfGame(game),0,clefMode);voice.playEffect("start");$("intro").hidden=true;$("gameShell").hidden=false;render();focus($("board"));reveal($("gameShell"));
}
function choose(character){
 startGame(selectedGame,character);
}
function restart(){stopTone();voice.stop();text("audioStatus","");state=null;$("gameShell").hidden=true;$("intro").hidden=false;focus(document.querySelector("[data-character]"));}
function focus(el){if(!el)return;try{el.focus({preventScroll:true});}catch{el.focus();}}
function render(){
 const l=t(),levels=levelsFor(state.clef),stage=levels[state.stage];
 const gameIndex=state.game,stageInGame=state.stage-firstStageOfGame(gameIndex)+1;
 text("levelLabel",l.stageProgress.replace("{game}",gameIndex+1).replace("{stage}",stageInGame));text("levelName",l.levels[gameIndex]);if($("difficultyLabel"))text("difficultyLabel",l.difficulties[gameIndex]);if($("difficultyRange"))text("difficultyRange",l.ranges[state.clef][gameIndex]);text("coinCount",state.coins);text("chestCount",state.solved.length+"/"+chestCount(state.stage,state.clef));
 const board=$("board");board.className="board "+stage.id;board.replaceChildren();
 stage.grid.forEach((row,y)=>[...row].forEach((tile,x)=>{
  const id=x+","+y, here=x===state.x&&y===state.y, collected=state.collected.includes(id), solved=state.solved.includes(id);
  const adjacent=Math.abs(x-state.x)+Math.abs(y-state.y)===1, btn=document.createElement("button");
  btn.type="button";btn.className="tile";btn.dataset.x=x;btn.dataset.y=y;btn.tabIndex=-1;
  btn.disabled=tile==="#"||!adjacent||state.phase!=="walk";
  let token=tile==="#"?"wall":tile==="o"&&!collected?"coin-tile":tile==="T"?"chest-tile":tile==="E"?"exit-tile":"path";
  btn.classList.add(token);if(here)btn.classList.add("player");if(solved)btn.classList.add("solved");
  if(tile==="E"&&state.solved.length===chestCount(state.stage,state.clef))btn.classList.add("exit-open");
  const key=tile==="#"?"wall":tile==="o"&&collected?"empty":tile==="."?"empty":tile==="T"&&solved?"solved":tile;
  btn.setAttribute("aria-label",(here?l.tiles.player+" · ":"")+(l.tiles[key]||l.tiles.empty)+" ("+(y+1)+", "+(x+1)+")");
  if(tile==="o"&&!collected)btn.innerHTML=coin;
  if(tile==="T")btn.innerHTML='<span class="chest-art" aria-hidden="true"></span>';
  if(tile==="E")btn.innerHTML='<span class="gate" aria-hidden="true">'+(state.solved.length===chestCount(state.stage,state.clef)?"✓":"•")+'</span>';
  if(here)btn.insertAdjacentHTML("beforeend",person(state.character));
  board.append(btn);
 }));
 document.querySelectorAll("[data-dx]").forEach(b=>b.disabled=state.phase!=="walk");
 text("status",l.events[state.event]||"");
 const q=state.question,challenge=$("challenge");challenge.hidden=!q;
 if(q){
   const pos=staffPosition(q.pitch),head=$("note"),staff=$("staff"),ledger=$("ledger");
   head.style.top=pos.y+"px";head.classList.toggle("down",!pos.stemUp);
   ledger.replaceChildren(...pos.ledgerLines.map(y=>{const line=document.createElement("span");line.style.top=y+"px";return line;}));ledger.hidden=!pos.ledger;
   staff.dataset.clef=q.clef;if($("staffClef"))text("staffClef",q.clef==="bass"?"𝄢":"𝄞");
   text("clefLabel",q.clef==="bass"?l.bassClef:l.clef);
   text("questionHelp",l.questionHelp+" "+l.questionProgress.replace("{part}",q.number).replace("{total}",q.totalQuestions));
   staff.setAttribute("aria-label",(q.clef==="bass"?l.bassStaff:l.staff)+l.positions[q.pitch.step]);
   $("answers").replaceChildren();
   q.choices.forEach(letter=>{const b=document.createElement("button");b.type="button";b.className="answer";b.dataset.answer=letter;b.textContent=l.notes[letter];
     if(q.wrong.includes(letter)){b.classList.add("wrong");b.disabled=true;}
     if(state.phase==="solved"){b.disabled=true;if(letter===q.pitch.letter)b.classList.add("correct");}
     $("answers").append(b);
   });
   text("feedback",state.phase==="solved"?l.right(l.notes[q.pitch.letter]+" · "+q.pitch.id+(state.clef==="mixed"?" — "+(q.clef==="bass"?l.bassClef:l.clef):""),CHEST_REWARD,l.positions[q.pitch.step]):q.attempts?l.wrong+(q.attempts>=2?" "+l.hint(l.positions[q.pitch.step],q.clef):""):"");
   text("nextAfterAnswer",state.solved.length<q.totalQuestions?l.nextQuestion:l.next);
   $("nextAfterAnswer").hidden=state.phase!=="solved";
 }
 const won=state.phase==="stageWon"||state.phase==="finished";$("victory").hidden=!won;
 if(won){
   const finishedGame=state.phase==="finished";
   text("victoryTitle",finishedGame?l.gameWon:l.levelWon);text("victoryText",l.winText(state.coins));text("nextLevel",finishedGame?l.again:l.nextLevel);
   $("nextGame").hidden=!finishedGame||state.game>=GAME_COUNT-1;text("nextGame",l.nextGame);
   $("backToGames").hidden=!finishedGame;text("backToGames",l.backToGames);
 }
}
function reveal(el){el.scrollIntoView({block:"nearest",behavior:"auto"});}
function step(dx,dy){
 if(!state||state.phase!=="walk")return;
 const previous=state,next=move(state,dx,dy);if(next===previous)return;state=next;
 const effect=movementEffect(previous,next);if(effect){stopTone();voice.playEffect(effect);}
 if(state.phase==="finished"){completedGames.add(state.game);try{localStorage.setItem("sally-treasure-completed-games",JSON.stringify([...completedGames]));}catch{}}
 render();
 if(state.phase==="question"){reveal($("challenge"));focus($("answers").querySelector("button:not(:disabled)"));}
 else if(state.phase==="stageWon"||state.phase==="finished"){reveal($("victory"));focus($("nextLevel"));}
}
if($("clefChoice"))$("clefChoice").addEventListener("change",()=>{if(state)return;clefMode=["treble","bass","mixed"].includes($("clefChoice").value)?$("clefChoice").value:"treble";localize();});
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
$("nextAfterAnswer").addEventListener("click",()=>{if(!state)return;stopTone();voice.stop();text("audioStatus","");state=continueAdventure(state);render();if(state.phase==="question"){reveal($("challenge"));focus($("answers").querySelector("button:not(:disabled)"));}else{focus($("board"));reveal($("board"));}});
$("nextLevel").addEventListener("click",()=>{if(!state)return;stopTone();voice.stop();if(state.phase==="finished")startGame(state.game,state.character);else{const previous=state;state=continueAdventure(state);if(state.stage!==previous.stage)voice.playEffect("start");render();focus($("board"));reveal($("board"));}});
$("changeCharacter").addEventListener("click",restart);
$("chooseAnotherGame").addEventListener("click",restart);
$("backToGames").addEventListener("click",restart);
$("nextGame").addEventListener("click",()=>{if(state&&state.phase==="finished"&&state.game<GAME_COUNT-1)startGame(state.game+1,state.character);});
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

