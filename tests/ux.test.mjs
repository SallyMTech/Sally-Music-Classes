import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const css=readFileSync(new URL("../css/styles.css",import.meta.url),"utf8");
const site=readFileSync(new URL("../js/site.js",import.meta.url),"utf8");
const booking=readFileSync(new URL("../js/booking.js",import.meta.url),"utf8");

test("Issue #3 IA: semantic bilingual nav + sections, Sally's name only",()=>{
 assert.match(html,/<nav class="mainnav"/);
 for(const id of ["home","about","programs","register","students","faq"])
  assert.match(html,new RegExp(`id="${id}"`));
 for(const en of ["Home","About Sally","Programs","Registration","Student Area"])
  assert.match(html,new RegExp(`data-en="${en}"`));
 assert.match(html,/Sally Music Classes/);
 assert.doesNotMatch(html,/Juilliard|Royal Conservatory|Encore Music/i);});

test("programs piano/voice/theory, no invented claims",()=>{
 for(const ar of ["البيانو \\(Piano\\)","الغناء \\(Singing\\) وتطوير الصوت \\(Voice Development\\)","نظريات الموسيقى \\(Music Theory\\)"])
  assert.match(html,new RegExp(ar));
 assert.doesNotMatch(html,/شهادة جامعية|testimonial|آراء الطلاب|testimonial years claim/i);
 // voice/theory availability not invented: ask Sally
 assert.match(html,/للاستفسار عن المواعيد تواصلوا مع سالي/);});

test("hero logo + identity, professional and fun not nerdy",()=>{
 assert.match(html,/class="hero-logo logo-img"/);
 assert.match(html,/assets\/logo\.jpg\.b64|logo-img/);
 assert.match(site,/assets\/logo\.jpg\.b64/);
 assert.match(css,/--burgundy:#5c1f2e/);assert.match(css,/--cream:#f8f1e5/);
 assert.match(css,/piano-keys/);assert.match(css,/hero-notes/);
 assert.doesNotMatch(html,/dashboard|console|terminal|developer/i);});

test("registration/student/games separation; rules preserved",()=>{
 assert.match(html,/href="games\.html"/);
 assert.match(html,/id="regForm"/);assert.match(html,/id="termsAgreed"/);
 assert.doesNotMatch(html,/id="termsAgreed" checked/);
 assert.doesNotMatch(html,/id="bitBtn"|bitpay\.co\.il/);
 assert.match(html,/توافق سالي أولًا/);assert.match(html,/يناير–يونيو 2027/);
 assert.match(html,/450 شيكل/);assert.match(booking,/canShowBit/);
 assert.match(booking,/get_registration_status/);});

test("i18n: RTL default, EN LTR toggle persisted, dynamic booking text",()=>{
 assert.match(html,/<html lang="ar" dir="rtl">/);
 assert.match(html,/id="langToggle"/);
 assert.match(site,/localStorage/);assert.match(site,/sally-lang/);
 assert.match(site,/document\.documentElement\.dir/);
 assert.match(booking,/sally-lang/);assert.match(booking,/Required payment/);});

test("accessibility + responsive breakpoints",()=>{
 assert.match(html,/class="skip"/);assert.match(html,/aria-live="polite"/);
 assert.match(html,/role="radiogroup"/);assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(css,/@media\(max-width:820px\)/);
 assert.match(css,/@media\(max-width:560px\)/);
 assert.match(html,/name="viewport"/);});

test("top items in side לשונית + Registration everywhere (Sally 2026-12-21)",()=>{
 // headings move into drawer; languages + Registration stay on top,
 // with a synced language copy in the drawer
 assert.match(site,/siteDrawer/);assert.match(site,/aria-expanded/);
 assert.match(site,/aria-controls/);assert.match(site,/Escape/);
 assert.match(site,/drawer-backdrop/);
 assert.match(site,/nav\.classList\.add\("drawer-nav"\)/);
 assert.match(site,/drawer\.appendChild\(nav\)/);
 assert.match(site,/top-lang/);assert.match(site,/drawerLang/);assert.match(site,/cloneNode\(true\)/);
 assert.match(site,/topbar-minimal/);
 assert.match(site,/drawer-games-controls/);
 // keyboard focus stays inside the open drawer
 assert.match(site,/e\.key !== "Tab"/);
 // trilingual labels for menu, close and the Registration CTA
 for(const s of ["فتح قائمة التنقل","Open navigation menu","פתיחת תפריט הניווט",
   "التسجيل في الدروس","Register for lessons","הרשמה לשיעורים"])
  assert.match(site,new RegExp(s));
 // CTA points at registration from index and from sub-pages alike
 assert.match(site,/#register/);assert.match(site,/index\.html#register/);
 assert.match(css,/\.site-drawer\{[^}]*inset-inline-start:0/);
 assert.match(css,/\.menu-btn\{[^}]*min-height:44px/);
 assert.match(css,/body\.drawer-open\{overflow:hidden\}/);
 assert.match(css,/\.topbar-minimal \.top-lang\{order:3/);assert.match(css,/\.topbar-minimal \.register-cta\{order:4/);
 assert.match(css,/\.site-drawer \.drawer-nav\{[^}]*flex-direction:column/);
 // circular bottom music button that opens the player panel
 const bg=readFileSync(new URL("../js/background-music.js",import.meta.url),"utf8");
 assert.match(bg,/bg-music-fab/);assert.match(bg,/aria-controls="bgMusicPanel"/);
 assert.match(bg,/setPanelOpen/);assert.match(bg,/panel\.hidden/);
 for(const s of ["فتح مشغّل الموسيقى","Open music player","פתיחת נגן המוזיקה",
   "إغلاق مشغّل الموسيقى","Close music player","סגירת נגן המוזיקה"])
  assert.ok(bg.includes(s),s);
 assert.match(css,/\.bg-music-fab\{[^}]*border-radius:50%/);
 assert.match(css,/\.bg-music\{[^}]*bottom:calc\(1rem \+ env\(safe-area-inset-bottom/);
 assert.match(css,/body\.drawer-open \.bg-music/);});

test("credential line not at top; kept in About (Sally 2026-12-21)",()=>{
 const hero=html.slice(html.indexOf('<section class="hero"'),html.indexOf('<!-- ABOUT -->'));
 const header=html.slice(html.indexOf('<header'),html.indexOf('</header>'));
 for(const s of ["خريجة تربية موسيقية","Graduate in music education","בוגרת חינוך מוזיקלי","credentials"]){
  assert.ok(!hero.includes(s),`hero: ${s}`);assert.ok(!header.includes(s),`header: ${s}`);}
 const about=html.slice(html.indexOf('id="about"'),html.indexOf('<!-- PROGRAMS -->'));
 assert.match(about,/خريجة تربية موسيقية وموسيقى/);
 assert.match(about,/class="credentials"/);});

test("agreement presentation: pretty RTL, 2027 underneath, text exact (Sally 2026-12-21)",()=>{
 // viewer is Hebrew RTL regardless of site language
 assert.match(html,/id="agreementViewer" class="hidden" dir="rtl" lang="he"/);
 // presentation classes + year split onto its own line under the heading
 for(const s of ["agreement-brand","agreement-title","agreement-period",
   "agreement-months","agreement-year","agreement-section"])
  assert.match(booking,new RegExp(s));
 assert.match(booking,/class="agreement-year">\$\{p\[2\]\}/);
 // pretty fonts: Frank Ruhl Libre headings, Heebo body, RTL enforced in CSS
 assert.match(css,/#agreementText\{direction:rtl;text-align:right;\s*font-family:"Heebo"/);
 assert.match(css,/#agreementText \.agreement-title\{[^}]*"Frank Ruhl Libre"/);
 assert.match(css,/#agreementText \.agreement-year\{display:block/);
 // footer presentation: © 2027 All rights reserved (Sally 2026-12-21)
 assert.match(booking,/class="agreement-copyright" dir="ltr">© 2027 Sally Gharzuzi — Sally Music Classes\. All rights reserved\./);
 assert.match(css,/#agreementText \.agreement-copyright\{text-align:center;direction:ltr;/);
 // exact agreement wording untouched (hash guard lives in logic.test.mjs)
 assert.match(booking,/AGREEMENT_TEXT\.split/);});

test("QA/UX audit fixes (2026-12-21)",()=>{
 const gamesCss=readFileSync(new URL("../css/games.css",import.meta.url),"utf8");
 const gamesJs=readFileSync(new URL("../js/games.js",import.meta.url),"utf8");
 const admin=readFileSync(new URL("../admin.html",import.meta.url),"utf8");
 const notFound=readFileSync(new URL("../404.html",import.meta.url),"utf8");
 // AA gold text + 16px inputs + drawer scroll lock
 assert.match(css,/--gold-text:#85551c/);
 assert.match(css,/input,select,textarea\{font-size:1rem\}/);
 assert.match(css,/body\.drawer-open\{overflow:hidden\}/);
 // 44px swatches, readable piano labels
 assert.match(gamesCss,/\.swatch\{width:44px;height:44px\}/);
 assert.match(gamesCss,/\.piano-key\{font-size:\.8rem\}/);
 // island buttons keep their button role
 assert.doesNotMatch(gamesJs,/role="listitem"/);
 // admin labels associated + autocomplete
 for(const id of ["email","password","progStudent","progDate","progFocus","progNotes","progGoal"])
  assert.match(admin,new RegExp(`<label for="${id}"`));
 assert.match(admin,/autocomplete="current-password"/);
 // slot focus restore + arrow-key radio pattern; error focus
 assert.match(booking,/nb\.focus\(\)/);
 assert.match(booking,/ArrowRight/);
 assert.match(booking,/\$\("formMsg"\)\.focus\(\)/);
 assert.match(html,/id="formMsg" aria-live="polite" tabindex="-1"/);
 // favicon + branded 404 with absolute project paths
 assert.match(html,/rel="icon" href="assets\/favicon\.svg"/);
 assert.match(notFound,/\/Sally-Music-Classes\/#register/);
 assert.match(notFound,/© 2027 Sally Gharzuzi — Sally Music Classes\. All rights reserved\./);});

test("UX/UI polish layer, layout preserved (Sally 2026-12-21)",()=>{
 const gamesCss=readFileSync(new URL("../css/games.css",import.meta.url),"utf8");
 for(const sheet of [css,gamesCss]){
  assert.match(sheet,/-webkit-tap-highlight-color:transparent/);
  assert.match(sheet,/text-wrap:balance/);
  assert.match(sheet,/@media\(hover:none\)/);
  assert.match(sheet,/forced-colors:active/);
  assert.match(sheet,/button:active\{transform:translateY\(1px\)/);}
 assert.match(css,/@media print\{[^}]*\.topbar,\.bg-music,\.skip\{display:none!important\}/);
 // approved layout untouched: top Sally Music World button, no big section
 assert.match(html,/music-world-hero-cta/);
 assert.doesNotMatch(html,/music-world-feature/);});

test('burgundy-red dominant design, layout preserved (Sally 2026-12-21)',()=>{
 assert.match(css,/--burgundy-deep:#3d0e1a/);
 assert.match(css,/\.topbar,\.games-topbar\{background:linear-gradient\(90deg,var\(--burgundy-deep\)/);
 assert.match(css,/\.hero\{background:[\s\S]*linear-gradient\(160deg,var\(--burgundy-rich\)/);
 assert.match(css,/\.site-drawer\{background:linear-gradient\(180deg,var\(--burgundy\)/);
 assert.match(css,/footer\{background:linear-gradient\(180deg,var\(--burgundy\)/);});

test('no detailed slot-filling explanation; only available hours (Sally 2026-12-21)',()=>{
 assert.match(html,/اختاروا ساعة متاحة يوم الجمعة/);
 assert.match(html,/Choose an available Friday time/);
 assert.match(html,/id="slots"/);
 for(const bad of ["أبكر موعدين","two earliest available","لماذا أرى موعدين","Why do I see only two","تُملأ المواعيد"])
  assert.doesNotMatch(html,new RegExp(bad));});

test('sticky three-line menu while scrolling + All rights reserved footer (Sally 2026-12-21)',()=>{
 // overflow-x:hidden on body breaks position:sticky on mobile; clip keeps it working
 assert.match(css,/html,body\{overflow-x:clip\}/);
 assert.match(css,/\.topbar,\.games-topbar\{position:sticky;top:0;z-index:49\}/);
 for(const p of ["index.html","games.html","arabic-music.html","classical-music.html",
   "knowledge.html","bagrut.html","harmony.html","piano-education.html","privacy.html","admin.html","404.html"]){
  const s=readFileSync(new URL("../"+p,import.meta.url),"utf8");
  assert.ok(s.includes("© 2027 Sally Gharzuzi — Sally Music Classes. All rights reserved."),p);
  assert.ok(s.indexOf("All rights reserved.")<s.indexOf("</footer>"),p+" rights line inside footer");}});

test('Muse parity: agreement logo + email/Instagram signature submission (Sally 2026-12-22)',()=>{
 // logo on top inside the agreement viewer, filled by site.js .logo-img
 assert.match(html,/id="agreementViewer"[^>]*>\s*<img class="agreement-logo logo-img"/);
 assert.match(css,/\.agreement-logo\{display:block;width:124px;height:124px;object-fit:cover;border-radius:50%/);
 // fallback actions exist, hidden until central registration is known off
 assert.match(html,/id="fallbackActions" class="fallback-actions hidden"/);
 for(const id of ["sendEmailBtn","sendInstagramBtn","sendShareBtn"])
  assert.match(html,new RegExp(`id="${id}"`));
 assert.match(booking,/\$\("fallbackActions"\)\.classList\.remove\("hidden"\)/);
 // same validation as central registration; signature image composed+sent
 assert.match(booking,/function fallbackInput\(\)\{[\s\S]*validateRegistration\(input\)/);
 assert.match(booking,/sally-music-classes-signature\.png/);
 assert.match(booking,/mailto:sallyghcontact@gmail\.com/);
 assert.match(booking,/instagram\.com\/sally_music_classes/);
 assert.match(booking,/navigator\.share/);
 // browser-only privacy + no hold/payment before Sally approves; no Bit in fallback
 assert.match(html,/your details stay in your browser/);
 assert.match(html,/does not hold the time and is not a payment/);
 const fb=booking.slice(booking.indexOf("Muse parity"),booking.indexOf("const sb=getSupabase()"));
 assert.doesNotMatch(fb,/bitPaymentUrl|bitpay\.co\.il/);
 assert.match(fb,/No payment before Sally approves/);});

test('agreement hidden until name+time sent (Sally ruling 2026-12-22)',()=>{
 assert.match(html,/id="revealAgreementBtn"/);
 assert.match(html,/id="agreementStep" class="hidden">\s*<div class="msg warn" id="agreementBox">/);
 // agreement/signature/submit all inside the gated step, after the button
 assert.ok(html.indexOf('id="revealAgreementBtn"')<html.indexOf('id="agreementStep"'));
 assert.ok(html.indexOf('id="agreementStep"')<html.indexOf('id="signaturePad"'));
 assert.ok(html.indexOf('id="agreementStep"')<html.indexOf('id="submitBtn"'));
 assert.match(booking,/\$\("revealAgreementBtn"\)\.addEventListener/);
 assert.match(booking,/\$\("agreementStep"\)\.classList\.remove\("hidden"\)/);
 // unreachable before the send: .hidden is display:none, and the open
 // button / typed agreement / checkbox live inside the gated step
 assert.match(css,/\.hidden\{display:none!important\}/);
 for(const id of ['openAgreementBtn','agreementViewer','typedAgreement','agreementCheckbox'])
  assert.ok(html.indexOf('id="agreementStep"')<html.indexOf(`id="${id}"`),id);
 // the agreement body itself is not rendered into the page up front
 assert.doesNotMatch(html,/לצורך הסכם זה/);
 // reveal is validation-gated: name + phone + chosen slot + start month
 // must pass, and the error return happens before the step is unhidden
 const gate=booking.slice(booking.indexOf('$("revealAgreementBtn").addEventListener'),
  booking.indexOf('// Muse parity'));
 assert.match(gate,/const nameOk=\$\("fullName"\)\.value\.trim\(\)\.length>=2/);
 assert.match(gate,/const phoneOk=\/\^/);
 assert.match(gate,/const slotOk=waitlistMode\|\|selectedSlot!==null/);
 assert.ok(gate.indexOf('if(!nameOk||!phoneOk||!slotOk')<gate.indexOf('classList.remove("hidden")'));
 assert.match(gate,/stepMsg"\)\.focus\(\);return;\}/);});
