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
  assert.equal(lang[k].positions.length,12);
  assert.equal(lang[k].levels.length,3);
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
 for(const [id,key] of [["subtitle","sub"],["chooseTitle","choose"],["girlLabel","girl"],["boyLabel","boy"],["privacy","privacy"],["walkHint","walk"],["changeCharacter","change"],["guideName","guide"],["questionTitle","question"],["questionHelp","questionHelp"],["clefLabel","clef"],["hearNote","hear"]]){
  const m=html.match(new RegExp('id="'+id+'"[^>]*>([^<]*)<'));
  assert(m,id);assert.equal(m[1],lang.ar[key],id);
 }
 assert(html.includes('id="audioStatus" class="audio-status" aria-live="polite"'));
 assert(script.includes('catch{text("audioStatus",t().soundError);}'));
});


test("right movement control has a localized accessible direction, not a feedback callback",()=>{
 assert.equal(lang.ar.rightDirection,"يمين");assert.equal(lang.en.rightDirection,"Right");assert.equal(lang.he.rightDirection,"ימינה");
 assert(script.includes('["right",l.rightDirection]'));
 for(const k of ["ar","en","he"]) assert.equal(typeof lang[k].right,"function");
});
