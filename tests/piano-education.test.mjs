import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const url=new URL("../piano-education.html",import.meta.url);
const html=existsSync(url)?readFileSync(url,"utf8"):"";

test("piano education page exists with site chrome",()=>{
 assert.ok(existsSync(url),"piano-education.html exists");
 assert.match(html,/<html lang="ar" dir="rtl">/);
 assert.match(html,/class="skip" href="#main"/);
 assert.match(html,/css\/styles\.css/);assert.match(html,/js\/site\.js/);
 assert.match(html,/id="langToggle"/);assert.match(html,/logo-img/);
 assert.match(html,/Sally Music Classes/);});

test("nav includes piano education (aria-current) and registration",()=>{
 assert.match(html,/class="mainnav"/);
 assert.match(html,/href="piano-education\.html" aria-current="page"/);
 assert.match(html,/تعليم البيانو/);
 assert.match(html,/חינוך לפסנתר/);
 assert.match(html,/href="index\.html#register"/);
 assert.match(html,/href="classical-music\.html"/);
 assert.match(html,/href="games\.html"/);});

test("trilingual data attributes throughout",()=>{
 for(const a of ["data-ar=","data-en=","data-he="]){
  const n=html.split(a).length-1;
  assert.ok(n>=60,`${a} appears ${n} times`);}
 assert.match(html,/data-title-ar=/);assert.match(html,/data-title-en=/);
 assert.match(html,/data-title-he=/);});

test("curated, explicitly not exhaustive, in all three languages",()=>{
 assert.match(html,/مختارات جميلة أعددناها لكم بعناية/);assert.match(html,/عالم أوسع بكثير بانتظاركم/);
 assert.match(html,/curated selection, not an exhaustive/i);
 assert.match(html,/לא רשימה ממצה/);});

test("composers, interpreters and jazz named",()=>{
 for(const n of ["Bach","Scarlatti","Haydn","Mozart","Beethoven","Schubert",
  "Chopin","Schumann","Liszt","Brahms","Debussy","Ravel","Rachmaninoff",
  "Prokofiev","Bartók","Clara Schumann","Rubinstein","Horowitz","Richter",
  "Gould","Argerich","Pollini","Uchida","Barenboim","Yuja Wang",
  "Art Tatum","Bill Evans","Oscar Peterson","Keith Jarrett"])
  assert.ok(html.includes(n),n);});

test("repertoire catalogue numbers present",()=>{
 for(const n of ["BWV 772–786","BWV 846–893","K.545","K.331","Op.49",
  "Op.27 No.2","Op.13","Op.28","Op.10","Op.25","Op.68","Op.15","S.541",
  "L.66","L.75","Clair de lune","Pavane pour une infante défunte",
  "Op.23","Op.32","Sz.107"])
  assert.ok(html.includes(n),n);});

test("pathways and listening quiz present",()=>{
 assert.match(html,/id="pathways"/);assert.match(html,/id="listening"/);
 assert.ok((html.match(/<details>/g)||[]).length>=3,"3 quiz details");
 assert.match(html,/Beginner/);assert.match(html,/Intermediate/);
 assert.match(html,/Advanced/);});

test("every repertoire entry has verified IMSLP score link(s); videos marked being verified",()=>{
 const ext=[...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(m=>m[1])
  .filter(u=>!u.includes("fonts.g")&&!u.includes("sallymtech.github.io")); // canonical is our own URL
 const scores=ext.filter(u=>/imslp\.org\/wiki\//.test(u));
 assert.ok(scores.length>=22,"at least 22 verified score links");
 // Only verified official/authorized performance links beyond IMSLP:
 // Netherlands Bach Society, Deutsche Grammophon x2, Sony Classical.
 const perf=ext.filter(u=>!/imslp\.org/.test(u)&&!/linkedin\.com/.test(u)&&!/instagram\.com/.test(u)&&u!=="https://www.youtube.com/@SallyMusicClasses"); // footer contact links excluded
 assert.deepEqual(perf.sort(),[
  "https://www.bachvereniging.nl/en/bwv/bwv-846",
  "https://www.youtube.com/watch?v=CSVyDfJST1M",
  "https://www.youtube.com/watch?v=NoMrWiFL5mU",
  "https://www.youtube.com/watch?v=RrHKHzHphFM"].sort());
 for(const credit of ["Netherlands Bach Society","Fabian Müller",
  "Khatia Buniatishvili","Menahem Pressler","Sony Classical",
  "Deutsche Grammophon"]) assert.ok(html.includes(credit),credit);
 assert.doesNotMatch(html,/Video\/score link being verified/);
 assert.match(html,/قيد التحقق/);
 assert.match(html,/being verified/i);
 assert.match(html,/בבדיקה/);});

test("no autoplay, external links rel noopener, no embeds",()=>{
 assert.doesNotMatch(html,/autoplay\s*=/i);
 assert.doesNotMatch(html,/<(video|audio)[\s>]/i);
 assert.doesNotMatch(html,/<iframe/i);
 for(const m of html.matchAll(/<a [^>]*href="https?:\/\/[^"]*"[^>]*>/g)){
  if(m[0].includes("fonts.g")) continue;
  assert.match(m[0],/rel="[^"]*noopener/,m[0]);}});

test("no fabricated claims or payment hooks",()=>{
 assert.doesNotMatch(html,/testimonial/i);
 assert.doesNotMatch(html,/bitpay\.co\.il|id="bitBtn"/);
 assert.doesNotMatch(html,/lorem|placeholder|TODO/i);});

test("heading order is sane (one h1, no skipped levels)",()=>{
 const levels=[...html.matchAll(/<h([1-6])[\s>]/g)].map(m=>+m[1]);
 assert.equal(levels.filter(l=>l===1).length,1,"exactly one h1");
 assert.equal(levels[0],1);
 for(let i=1;i<levels.length;i++)
  assert.ok(levels[i]<=levels[i-1]+1,
   `heading jumps h${levels[i-1]} -> h${levels[i]}`);});

test("performance links sit under their own repertoire entry",()=>{
 const arts=[...html.matchAll(/<article class="program"><h3>(.*?)<\/h3>(.*?)<\/article>/gs)]
  .map(m=>({title:m[1],body:m[2]}));
 assert.equal(arts.length,19,"19 repertoire entries");
 const byTitle=t=>arts.find(a=>a.title.includes(t));
 assert.ok(byTitle("Well-Tempered").body.includes("bachvereniging.nl/en/bwv/bwv-846"));
 assert.ok(byTitle("Moonlight").body.includes("youtube.com/watch?v=RrHKHzHphFM"));
 assert.ok(byTitle("Liebesträume").body.includes("youtube.com/watch?v=CSVyDfJST1M"));
 assert.ok(byTitle("Clair de lune").body.includes("youtube.com/watch?v=NoMrWiFL5mU"));
 for(const a of arts){
  const hasPerf=/bachvereniging|youtube\.com/.test(a.body);
  const hasNote=a.body.includes("being verified — it will");
  assert.ok(hasPerf!==hasNote,`${a.title}: exactly one of performance link / being-verified note`);}});
