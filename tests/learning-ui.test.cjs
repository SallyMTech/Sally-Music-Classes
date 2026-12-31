const fs=require('fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const read=(p)=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const g=read('js/games.js'), h=read('js/harmony.js');
let checks=0;const check=(condition,msg)=>{assert(condition,msg);checks++;console.log('PASS',msg);};
const els={};const el=id=>els[id]??=( {innerHTML:'',textContent:'',classList:{toggle(){},add(){},remove(){}},setAttribute(){},onclick:null});
const context={chord:{round:0,level:1,scores:[0,0],duo:true,turn:0},lang:'en',Math,makeChordQuestion:()=>({root:'C',quality:'major',notes:[60,64,67],answerId:'major',choices:[{id:'major',en:'Major'},{id:'minor',en:'Minor'}],answer:{en:'Major'},why:{en:'Third'}}),
$:el,ct:()=>({turn:(p)=>'Player '+p,score:(a,b)=>a+' '+b,done:()=>''}),staffSVG:()=>'',document:{querySelectorAll:()=>[]},applyAnswer:p=>({progress:p,award:{coins:1,xp:1}}),progress:{},save(){},renderProfile(){},renderMap(){},fanfare(){},sfx(){},t:()=>({right:()=>'Correct',mistake:'Mistake',correct:'Correct answer',why:'Why'}),clearTimeout(){},rhythmTimer:5,rhythmRunning:true};
vm.createContext(context);
vm.runInContext(g.slice(g.indexOf('function newChord()'),g.indexOf(' $("chordPlayBtn").onclick='.trim())),context);
context.newChord(); context.chord.listened=true;context.answerChord('minor',{textContent:'Minor'});
check(el('chordChoices').innerHTML.includes('choice right" data-chord="major"'),'correct solution persists after render');
check(el('chordChoices').innerHTML.includes('choice wrong" data-chord="minor"'),'wrong selected answer persists after render');
check(el('chordTurn').textContent.startsWith('Player 1'),'answered round retains current player');
context.renderChord();check(el('chordChoices').innerHTML.includes('choice wrong'),'answer highlight survives rerender');
context.newChord();check(context.chord.turn===1&&!el('chordChoices').innerHTML.includes('choice wrong'),'new round clears marks and switches player');
context.chord.listened=true;context.answerChord('major',{textContent:'Major'});
check(context.chord.scores[1]===10&&context.chord.scores[0]===0,'second player receives their own points');
context.newChord();check(context.chord.turn===0,'third round returns to first player');
vm.runInContext(g.match(/function cancelRhythm\(\)\{[^}]+\}/)[0],context);
context.cancelRhythm();check(context.rhythmTimer===null&&context.rhythmRunning===false,'cancel rhythm resets timer and running state');
for(const v of ['function startGame(id){\n cancelRhythm();','$("backBtn").onclick=()=>{stopPrompt();cancelRhythm();','pianoStep=0;rhythmTaps=[];cancelRhythm();'])check(g.includes(v),'rhythm cancel wiring '+v.split('\n')[0]);
check(g.includes('class="game-piano-keys"')&&read('css/games.css').includes('.game-piano-keys{')&&!g.includes('class="piano-keys"'),'interactive keyboard separated from decorative strip');
check(g.includes('k==="C5"?"C5":k+"4"'),'keyboard shows distinct pitch octaves');
// Test actual retry branch with mock question, progress refresh callback.
const clickCode=h.slice(h.indexOf('var retryBtn = e.target.closest("[data-retry]");'),h.indexOf('var btn = e.target.closest(".harmony-q [data-choice]");'));
const panel={},ds={answeredChoice:'0',answeredRight:'1',firstRight:'1'},fake={classList:{remove(){},add(){}},setAttribute(){},innerHTML:''};
let refreshed=false;
const rq={dataset:ds,getBoundingClientRect:()=>({top:0}),querySelectorAll:()=>[fake],querySelector:()=>fake,closest:()=>panel};
const retry={closest:()=>rq,classList:{add(){}}};
vm.runInNewContext('(function(){'+clickCode+'})()',{e:{target:{closest:()=>retry}},updateSectionGame:p=>{refreshed=p===panel},scrollInstant(){},requestAnimationFrame:f=>f(),focusNoScroll(){}});
check(refreshed&&!('answeredRight'in ds)&&ds.firstRight==='1','retry refreshes section progress without erasing first-try credit');
check(read('css/styles.css').includes('svg[style*="width:"]{max-width:none!important}'),'long generated scores retain natural width on mobile (static check)');
// Fetch policy (actual sw handler, no network).
let handler;vm.runInNewContext(read('sw.js'),{self:{location:{origin:'https://test.invalid'},addEventListener:(n,fn)=>{if(n==='fetch')handler=fn;}},URL,fetch:()=>Promise.resolve({ok:false}),caches:{match:()=>Promise.resolve(null)},Response});
for(const [q,want] of [['',true],['?lang=ar',true],['?v=1&lang=en',true],['?reg=demo',false],['?lang=ar&reg=demo&token=fake',false],['?v=1&token=fake',false],['?lang=he&unknown=foo',false],['?%74oken=fake&lang=en',false]]){let hit=false;handler({request:{method:'GET',mode:'navigate',url:'https://test.invalid/index.html'+q},respondWith:()=>{hit=true;}});check(hit===want,'cache request '+(q||'(no query)'));}
console.log(checks+' targeted checks passed');
