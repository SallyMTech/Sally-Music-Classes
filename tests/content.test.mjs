import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const index=read("index.html"),games=read("games.html"),site=read("js/site.js"),css=read("css/styles.css");
const arabic=read("arabic-music.html"),classical=read("classical-music.html"),
 knowledge=read("knowledge.html"),bagrut=read("bagrut.html");
const pages={arabic,classical,knowledge,bagrut};

test("unified one-site navigation everywhere",()=>{
 for(const f of ["arabic-music.html","classical-music.html","knowledge.html","bagrut.html","games.html"]){
  assert.match(index,new RegExp(`href="${f}"`));assert.match(games,new RegExp(`href="${f}"`));}
 for(const [name,html] of Object.entries(pages)){
  assert.match(html,/class="mainnav"/,name);assert.match(html,/href="index\.html#register"/,name);
  assert.match(html,/href="games\.html"/,name);assert.match(html,/Sally Music Classes/,name);
  assert.match(html,/<html lang="ar" dir="rtl">/,name);assert.match(html,/id="langToggle"/,name);
  assert.match(html,/data-en=/,name);assert.match(html,/logo-img/,name);}
 assert.match(index,/id="discover"/);assert.match(games,/aria-current="page"/);});

test("Arabic music page: artists, maqam, rhythm, tarab, no lyrics",()=>{
 for(const n of ["فيروز","زكي ناصيف","الأخوان رحباني","أم كلثوم","محمد عبد الوهاب","سيد درويش",
  "مقام الراست \\(Maqam Rast\\)","مقام الحجاز \\(Maqam Hijaz\\)","مقام البياتي \\(Maqam Bayati\\)","مقام النهوند \\(Maqam Nahawand\\)","الإيقاع العربي","الطرب \\(Tarab\\)","العود","القانون","الناي"])
  assert.match(arabic,new RegExp(n));
 for(const n of ["Fairuz","Zaki Nassif","Umm Kulthum","Maqam Rast","quarter-tone"])
  assert.match(arabic,new RegExp(n));
 assert.match(arabic,/استماعٍ أعمق إلى موسيقاهم/);});

test("Classical page: eras, composers, forms, listening guide, game link",()=>{
 for(const n of ["الباروك","العصر الكلاسيكي","الرومانسي","الانطباعي","باخ","موتسارت","بيتهوفن","شوبان","ديبوسي","Clair de lune","السوناتا","السيمفونية","الكونشيرتو"])
  assert.match(classical,new RegExp(n));
 assert.match(classical,/href="games\.html"/);assert.match(classical,/محقّق الملحنين|Composer Detective/);});

test("Knowledge encyclopedia: everything a musician must know",()=>{
 for(const n of ["النغمة \\(Note\\) ودرجة الصوت \\(Pitch\\)","المدرج \\(Staff\\) والمفاتيح \\(Clefs\\)","الإيقاع \\(Rhythm\\) والميزان \\(Metre\\)","السلالم \\(Scale\\)","المسافات \\(Interval\\)","الأكوردات \\(Chord\\)",
  "الهارموني \\(Harmony\\) والدرجات \\(Scale Degree\\)","الديناميكية \\(Dynamics\\) والتعبير \\(Expression\\)","الشكل الموسيقي \\(Musical Form\\)","الآلات \\(Instruments\\) وعائلاتها","تدريب الأذن \\(Ear Training\\)",
  "القراءة الفورية \\(Sight-Reading\\)","التمرين الذكي","تاريخ الموسيقى","قاموس","المستوى الأول","المستوى الثاني","المستوى الثالث"])
  assert.match(knowledge,new RegExp(n));
 assert.match(knowledge,/data-check=/);assert.match(site,/sally-checklists/);
 assert.match(knowledge,/class="quiz"/);assert.match(knowledge,/href="games\.html"/);
 assert.match(knowledge,/glossary/);});

test("Bagrut: tracks, 10-12 roadmap, recital+written, Hebrew terms, disclaimer",()=>{
 for(const n of ["מגמת מוזיקה","בגרות רסיטל","עבודה נלווית","יצירה מרכזית","חוזר מפמ",
  "כיתה י","פיתוח שמיעה","הרמוניה","הרכבים","מאגר יצירות","קונצרט הרצה"])
  assert.match(bagrut,new RegExp(n));
 for(const n of ["الصف العاشر","الصف الحادي عشر","الصف الثاني عشر","نظرية","تطوير السمع","التاريخ","الهارموني","الفرق"])
  assert.match(bagrut,new RegExp(n));
 assert.match(bagrut,/تحقّقوا من التعميم الرسمي/);assert.match(bagrut,/musiciansunion\.org\.il/);
 assert.match(bagrut,/data-check=/);assert.match(bagrut,/class="quiz"/);
 assert.match(bagrut,/href="games\.html"/);});

test("identity + rules preserved on content pages",()=>{
 assert.match(css,/page-hero/);assert.match(css,/knowledge-card/);
 for(const html of Object.values(pages)){
  assert.doesNotMatch(html,/bitpay\.co\.il|id="bitBtn"/);
  assert.doesNotMatch(html,/dashboard|terminal|developer/i);}
 assert.match(index,/توافق سالي أولًا/);assert.match(index,/يناير–يونيو 2027/);
 assert.match(site,/data-title-/);assert.match(site,/he/);});

test("welcome house-of-music phrase removed in all languages",()=>{
 for(const html of [index,...Object.values(pages)]){
  assert.doesNotMatch(html,/بيت الموسيقى|house of music|בית המוזיקה/i);}});

test("Sally LinkedIn in footer contact",()=>{
 for(const f of ["index.html","arabic-music.html","classical-music.html","knowledge.html","bagrut.html","harmony.html","piano-education.html"])
  assert.match(read(f),/https:\/\/www\.linkedin\.com\/in\/sally-gharzuzi-67b698233/,f);});

test("registration hero point has no clear-from-the-start wording (Sally, 2027-01-01)",()=>{
 assert.match(index,/تسجيل لفترة يناير–يونيو 2027<\/li>/);
 assert.doesNotMatch(index,/واضح من البداية|Clear January–June 2027 registration from day one|ברורה מהיום הראשון/);});
