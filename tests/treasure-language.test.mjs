import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const script=read("js/treasure.js"),html=read("treasure.html");
const a=script.indexOf("const T="),b=script.indexOf("const requested=",a);
assert(a>=0&&b>a);
const lang=vm.runInNewContext(script.slice(a,b)+"\nT;");
const keys=o=>Object.keys(o).sort().join(",");
test("all three languages expose the same complete UI, note names and feedback",()=>{
 for(const k of ["ar","en","he"]){
  assert.equal(keys(lang[k]),keys(lang.en));
  assert.equal(keys(lang[k].notes),"A,B,C,D,E,F,G");
  assert.equal(keys(lang[k].events),keys(lang.en.events));
  assert.equal(Object.keys(lang[k].positions).length,21);for(let i=-4;i<=16;i++)assert(lang[k].positions[i]);
  assert.equal(lang[k].difficulties.length,5);assert.equal(lang[k].ranges.treble.length,5);assert.equal(lang[k].ranges.bass.length,5);assert.equal(lang[k].ranges.mixed.length,5);assert.equal(lang[k].gameDescriptions.length,5);assert(lang[k].clefChoices.mixed);assert(lang[k].nextQuestion);assert(lang[k].questionProgress.includes("{part}"));
  assert(lang[k].hint(lang[k].positions[0],"bass").includes("G2"));assert(lang[k].hint(lang[k].positions[0],"treble").includes("E4"));
  assert.equal(lang[k].levels.length,5);assert.equal(new Set(lang[k].levels).size,5);
  assert(lang[k].questionHelp.length>20);
  assert(lang[k].right(lang[k].notes.C,5,lang[k].positions[0]).includes(lang[k].positions[0]));
  assert(lang[k].hint(lang[k].positions[0]).includes(lang[k].positions[0]));
 }
});
test("Arabic reader-facing text is clear, standard and bilingual for musical concepts",()=>{
 const ar=lang.ar;
 assert.equal(ar.girl,"فتاة");assert.equal(ar.boy,"فتى");
 assert(ar.question.includes("(Note)"));assert(ar.questionHelp.includes("(Staff)"));assert(ar.clef.includes("(Treble Clef)"));
 for(const [letter,solfege] of Object.entries(ar.notes))assert(solfege.includes("/ "+letter+")"));
 const copy=JSON.stringify(ar)+ar.hint(ar.positions[0])+ar.right(ar.notes.C,5,ar.positions[0])+ar.winText(10);
 assert(!/(?:اكبسوا|شوفوا|بتقدروا|ليش|الحل الصح|الغلط|نورتكم|هيك|تجمعوا فيها|تفتحوا صناديق)/u.test(copy));
});
test("initial Arabic markup matches the JS labels, and audio errors cannot replace answer feedback",()=>{
 for(const [id,key] of [["chooseGameTitle","chooseGame"],["chooseTitle","choose"],["girlLabel","girl"],["boyLabel","boy"],["privacy","privacy"],["walkHint","walk"],["changeCharacter","change"],["chooseAnotherGame","chooseAnotherGame"],["guideName","guide"],["questionTitle","question"],["questionHelp","questionHelp"],["clefLabel","clef"],["hearNote","hear"]]){
  const m=html.match(new RegExp('id="'+id+'"[^>]*>([^<]*)<'));
  assert(m,id);assert.equal(m[1],lang.ar[key],id);
 }
 assert(!html.includes('id="subtitle"'));assert(!script.includes("sub:"));
 assert(html.includes('id="audioStatus" class="audio-status" aria-live="polite"'));
 assert(script.includes('catch{text("audioStatus",t().soundError);}'));
});


test("right movement control has a localized accessible direction, not a feedback callback",()=>{
 assert.equal(lang.ar.rightDirection,"يمين");assert.equal(lang.en.rightDirection,"Right");assert.equal(lang.he.rightDirection,"ימינה");
 assert(script.includes('["right",l.rightDirection]'));
 for(const k of ["ar","en","he"]) assert.equal(typeof lang[k].right,"function");
});

test("mixed UI uses each actual question clef and shows five separate games with stages",()=>{
 assert(script.includes("stageProgress"));assert(script.includes("state.game"));assert(script.includes("renderGameChoices"));assert(script.includes("firstStageOfGame(game)"));assert(html.includes('id="gameChoices"'));assert(!script.includes("fifteen"));assert(!html.includes("fifteen"));
 assert(html.includes('value="mixed"'));
 assert(script.includes('staff.dataset.clef=q.clef'));
 assert(script.includes('q.clef==="bass"?"𝄢":"𝄞"'));
 assert(script.includes('l.hint(l.positions[q.pitch.step],q.clef)'));
 assert(script.includes('state.solved.length<q.totalQuestions?l.nextQuestion:l.next'));
 assert(script.includes('q.number'));assert(script.includes('q.totalQuestions'));
 assert(script.includes('q.pitch.id+(state.clef==="mixed"'));
 for(const k of ["ar","en","he"]){assert(lang[k].events.correctPart);assert(lang[k].events.chestPart);assert(lang[k].questionProgress.includes("{total}"));}
});
