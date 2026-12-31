import {SLOTS,nextStartMonths,validateRegistration,validateWaitlist,canShowBit,paymentSummary,TERMS_VERSION} from "./logic.mjs";
import {AGREEMENT_TEXT} from "./agreement-text.mjs";
const $=id=>document.getElementById(id);let selectedSlot=null;
const lang=()=>["ar","en","he"].includes(document.documentElement.lang)?document.documentElement.lang:"ar";
const en=()=>lang()==="en";
const L=(ar,enT,heT)=>lang()==="he"?(heT??enT):en()?enT:ar;
const locale=()=>lang()==="he"?"he-IL":lang();
function renderStartMonths(){const cur=$("startMonth").value;
 $("startMonth").innerHTML=nextStartMonths().map(v=>{
 const d=new Date(v+"T12:00:00");return `<option value="${v}">${d.toLocaleDateString(locale(),{month:"long",year:"numeric"})}</option>`}).join("");
 if(cur)$("startMonth").value=cur;}
renderStartMonths();
let waitlistMode=false;
const monthName=v=>new Date(v+"T12:00:00").toLocaleDateString(locale(),{month:"long",year:"numeric"});
function renderPaymentSummary(){
 const p=paymentSummary($("startMonth").value);if(!p)return;
 $("paymentSummary").innerHTML=lang()==="he"
  ?`<strong>התשלום הנדרש:</strong> <strong>₪450 לחודש</strong> מ<strong>${monthName(p.firstDueMonth)}</strong> עד <strong>סוף יוני 2027</strong> — <strong>${p.monthsCount} חודשים, סך הכול ₪${p.totalTuitionIls.toLocaleString("he-IL")}</strong>, זכאות ל<strong>${p.lessonsEntitlement} שיעורים</strong>. התשלום הראשון בתחילת חודש ההתחלה, ולאחר מכן ב-1 בכל חודש — ב-Bit רק לאחר אישור סאלי והחתימה.`
  :en()
  ?`<strong>Required payment:</strong> <strong>\u20aa450/month</strong> from <strong>${monthName(p.firstDueMonth)}</strong> through <strong>June 2027</strong> \u2014 <strong>${p.monthsCount} months, total \u20aa${p.totalTuitionIls.toLocaleString("en")}</strong>, entitlement <strong>${p.lessonsEntitlement} lessons</strong>. First payment due at the beginning of your start month, then on the 1st of each month \u2014 by Bit only after Sally approves and you sign.`
  :`<strong>الرسوم الشهرية:</strong> <strong>450 شيكلًا شهريًا</strong> من <strong>${monthName(p.firstDueMonth)}</strong> حتى <strong>يونيو 2027</strong> \u2014 <strong>${p.monthsCount} أشهر، المجموع ${p.totalTuitionIls.toLocaleString("ar")} شيكلًا</strong>، وتشمل <strong>${p.lessonsEntitlement} درسًا</strong>. تُدفع الدفعة الأولى في بداية شهر البدء، ثم في الأول من كل شهر \u2014 والدفع عبر Bit فقط بعد موافقة سالي والتوقيع.`;}
$("startMonth").addEventListener("change",renderPaymentSummary);
renderPaymentSummary();
function renderSlots(avail){
 // DB returns ONLY earliest two bookable slots (contiguous filling), or a
 // waitlist flag when all five are full. Full Friday table is never shown.
 if(avail?.some(x=>x.waitlist_open)){waitlistMode=true;selectedSlot=null;
  $("slots").innerHTML=`<div class="msg warn">${L("جميع مواعيد يوم الجمعة محجوزة حاليًا. يسعدنا أن تتركوا بياناتكم للانضمام إلى قائمة الانتظار، وسنتواصل معكم عند توفّر موعد. لا يُطلب أي دفع لقائمة الانتظار.","All Friday times are currently booked. Fill in your details to join the waitlist — no Bit payment is requested for the waitlist.","כל מועדי יום שישי תפוסים כרגע. מלאו את פרטיכם כדי להצטרף לרשימת ההמתנה — לא נדרש תשלום ב-Bit עבור רשימת ההמתנה.")}</div>`;
  $("submitBtn").textContent=L("الانضمام إلى قائمة الانتظار","Join the waitlist","הצטרפות לרשימת ההמתנה");return;}
 waitlistMode=false;$("submitBtn").textContent=L("إرسال طلب التسجيل لموافقة سالي","Send registration request for Sally's approval","שליחת בקשת הרשמה לאישור סאלי");
 if(!avail){$("slots").innerHTML=`<div class="msg warn" aria-live="polite">${L("جارٍ تحميل المواعيد المتاحة…","Loading available times…","טוען מועדים פנויים…")}</div>`;return;}
 const visible=avail.filter(x=>x.available&&SLOTS.some(s=>s.id===x.slot_id)).slice(0,2);
 if(!visible.length){$("slots").innerHTML=`<div class="msg warn">${L("لا تظهر مواعيد متاحة حاليًا. يرجى المحاولة لاحقًا، أو التواصل مع سالي، ويسعدنا مساعدتكم.","No times are available to show right now. Please try later or contact Sally.","אין מועדים פנויים להצגה כרגע. נסו מאוחר יותר או פנו לסאלי.")}</div>`;return;}
 $("slots").innerHTML=visible.map(a=>{const s=SLOTS.find(x=>x.id===a.slot_id);
  return `<button type="button" class="slot" role="radio" aria-checked="${selectedSlot===s.id}"
   data-slot="${s.id}">${L("الجمعة","Friday","יום שישי")}<br><strong>${s.start}–${s.end}</strong><br>
   <span class="small">${L("متاح","Available","פנוי")}</span></button>`}).join("");
 document.querySelectorAll(".slot").forEach((b,i,all)=>{
  b.onclick=()=>{selectedSlot=Number(b.dataset.slot);clearFieldError("slots");renderSlots(avail);
   const nb=document.querySelector(`.slot[data-slot="${selectedSlot}"]`);
   if(nb)nb.focus();};
  b.onkeydown=e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
   e.preventDefault();const d=(e.key==="ArrowRight"||e.key==="ArrowDown")?1:-1;
   const n=all[(i+d+all.length)%all.length];if(n)n.focus();};});}
renderSlots(null);
// Exact agreement supplied by Sally: VIEW-ONLY inside the site, no
// download link/affordance. Rendered verbatim from agreement-text.mjs.
let agreementOpened=false;
const escHtml=v=>v.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function renderAgreement(){
 const lines=AGREEMENT_TEXT.split("\n");let html="",inList=false,inTable=false,headingNo=0;
 const inline=v=>escHtml(v).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>");
 for(const line of lines){
  if(line.startsWith("|")){
   const cells=line.split("|").slice(1,-1).map(c=>c.trim());
   if(cells.every(c=>/^-+$/.test(c)))continue;
   if(!inTable){html+="<table><tbody>";inTable=true;}
   html+="<tr>"+cells.map(c=>`<td>${inline(c)}</td>`).join("")+"</tr>";continue;}
  if(inTable){html+="</tbody></table>";inTable=false;}
  if(line.startsWith("- ")){
   if(!inList){html+="<ul>";inList=true;}
   html+=`<li>${inline(line.slice(2))}</li>`;continue;}
  if(inList){html+="</ul>";inList=false;}
  if(!line.trim())continue;
  if(line==="---"){html+="<hr>";continue;}
  const h=line.match(/^(#{1,3})\s+(.*)$/);
  if(h){const lvl=h[1].length+2;
   // Presentation only (Sally 2026-12-21): pretty RTL header, year 2027
   // underneath the period heading. Wording is byte-for-byte the exact
   // agreement text; only line-breaking/classes change.
   headingNo++;
   if(headingNo===1)
    html+=`<h${lvl} class="agreement-brand" dir="ltr">${inline(h[2])}</h${lvl}>`;
   else if(headingNo===2)
    html+=`<h${lvl} class="agreement-title">${inline(h[2])}</h${lvl}>`;
   else if(headingNo===3){
    const p=h[2].match(/^(.+?)\s+(2027)$/);
    html+=p?`<h${lvl} class="agreement-period" aria-label="${escHtml(h[2])}"><span class="agreement-months">${inline(p[1])}</span><span class="agreement-year">${p[2]}</span></h${lvl}>`
           :`<h${lvl} class="agreement-period">${inline(h[2])}</h${lvl}>`;}
   else html+=`<h${lvl} class="agreement-section">${inline(h[2])}</h${lvl}>`;
   continue;}
  // Presentation only (Sally 2026-12-21): agreement footer shows
  // © 2027. Canonical AGREEMENT_TEXT/body and its hash stay exact.
  if(/^© \d{4} Sally Gharzuzi\. All rights reserved\.$/.test(line.trim())){
   html+=`<p class="agreement-copyright" dir="ltr">© 2027 Sally Gharzuzi — Sally Music Classes. All rights reserved.</p>`;continue;}
  html+=`<p>${inline(line)}</p>`;}
 if(inList)html+="</ul>";if(inTable)html+="</tbody></table>";
 $("agreementText").innerHTML=html;}
function openAgreement(){
 const viewer=$("agreementViewer");
 renderAgreement();viewer.classList.remove("hidden");
 agreementOpened=true;clearFieldError("openAgreementBtn");
 $("agreementOpenedMsg").textContent=L("✓ فُتحت الاتفاقية — يرجى قراءتها كاملة، ثم كتابة الموافقة والتوقيع في الأسفل.",
  "✓ Agreement opened — read it fully, then type your agreement and sign below.",
  "✓ ההסכם נפתח — קראו אותו במלואו, ולאחר מכן כתבו את הסכמתכם וחתמו למטה.");
 viewer.scrollIntoView({behavior:"smooth"});}
$("openAgreementBtn").addEventListener("click",openAgreement);
document.addEventListener("contextmenu",e=>{
 if(e.target.closest("#agreementViewer"))e.preventDefault();});
// Signature pad: draw with finger/mouse; strokes counted; PNG recorded.
const pad=$("signaturePad"),ctx=pad.getContext("2d");
ctx.lineWidth=2.5;ctx.lineCap="round";ctx.strokeStyle="#3a1420";
let drawing=false,last=null,signatureStrokes=0;
function padPos(e){const r=pad.getBoundingClientRect();
 return {x:(e.clientX-r.left)*pad.width/r.width,
         y:(e.clientY-r.top)*pad.height/r.height};}
pad.addEventListener("pointerdown",e=>{drawing=true;last=padPos(e);
 signatureStrokes++;pad.setPointerCapture(e.pointerId);e.preventDefault();});
pad.addEventListener("pointermove",e=>{if(!drawing)return;const p=padPos(e);
 ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
 last=p;e.preventDefault();});
["pointerup","pointercancel","pointerleave"].forEach(ev=>
 pad.addEventListener(ev,()=>{drawing=false;
  if(signatureStrokes){clearFieldError("signaturePad");$("signatureMsg").textContent=
   L("✓ تم رسم التوقيع","✓ Signature drawn","✓ החתימה צוירה");}}));
$("clearSignatureBtn").onclick=()=>{ctx.clearRect(0,0,pad.width,pad.height);
 signatureStrokes=0;$("signatureMsg").textContent="";};
$("signatureDate").value=new Date().toISOString().slice(0,10);
function agreementInput(){return {
 agreementOpened,agreementCheckbox:$("agreementCheckbox").checked,
 agreementFields:{studentFirstName:$("studentFirstName").value,studentLastName:$("studentLastName").value,
  studentBirthDate:$("studentBirthDate").value,studentId:$("studentId").value,
  studentSchool:$("studentSchool").value,studentClass:$("studentClass").value,
  priorPianoYears:$("priorPianoYears").value,lessonDay:"יום שישי",
  fatherName:$("fatherName").value,motherName:$("motherName").value,
  parentAddress:$("parentAddress").value,parentPhone:$("parentPhone").value,
  parentPhone2:$("parentPhone2").value,parentEmail:$("parentEmail").value},
 typedAgreement:$("typedAgreement").value,
 signerName:$("signerName").value,signerId:$("signerId").value,
 signerRelationship:$("signerRelationship").value,
 studentIsMinor:$("studentIsMinor").checked,
 signatureDate:$("signatureDate").value,
 signaturePngBase64:signatureStrokes?pad.toDataURL("image/png").split(",")[1]:"",
 signatureStrokes};}
function agreementRpcParams(a){return {
 p_typed_agreement:a.typedAgreement.trim(),p_signer_name:a.signerName.trim(),
 p_signer_id:a.signerId.trim(),p_signer_relationship:a.signerRelationship,
 p_student_is_minor:a.studentIsMinor,p_agreement_checkbox:a.agreementCheckbox,
 p_agreement_fields:a.agreementFields,p_signature_date:a.signatureDate,
 p_signature_png_base64:a.signaturePngBase64,
 p_signature_strokes:a.signatureStrokes};}
const agreementErrMsg=errors=>errors.includes("agreementNotOpened")
 ?L("يرجى فتح الاتفاقية وقراءتها داخل الموقع أولًا، فهي خطوة ضرورية لإتمام التسجيل.","You must open and read the agreement inside the site first — registration is impossible without it.","יש לפתוח ולקרוא את ההסכם בתוך האתר תחילה — ללא זאת לא ניתן להירשם.")
 :errors.includes("typedAgreement")
 ?L("يرجى كتابة «أنا موافق» أو «אני מאשר/ת» للموافقة على الاتفاقية.","Type \u00abأنا موافق\u00bb or \u00abאני מאשר/ת\u00bb to agree to the agreement.","כתבו «אני מאשר/ת» או «أنا موافق» כדי לאשר את ההסכם.")
 :errors.includes("signature")
 ?L("يرجى رسم التوقيع في مربع التوقيع، فهو ضروري لإتمام التسجيل.","Draw your signature in the signature box — registration is impossible without a signature.","ציירו את חתימתכם בתיבת החתימה — ללא חתימה לא ניתן להירשם.")
 :errors.includes("minorNeedsParent")
 ?L("إذا كان الطالب دون 18 عامًا، فيرجى أن يوقّع أحد الوالدين أو الوصي.","Student under 18: a parent or guardian must sign.","תלמיד/ה מתחת לגיל 18: הורה או אפוטרופוס חייבים לחתום.")
 :errors.some(e=>e.startsWith("agreementField")||e==="agreementCheckbox")?L("يرجى إكمال جميع حقول الاتفاقية المطلوبة، ووضع علامة في مربع الإقرار.","Complete all required agreement fields and tick the declaration box.","השלימו את כל שדות ההסכם הנדרשים וסמנו את תיבת ההצהרה.")
 :L("يرجى إكمال بيانات الموقّع/ة: الاسم، ورقم الهوية، والتاريخ، والصفة.","Complete the signer details: name, ID number, date and relationship.","השלימו את פרטי החותם/ת: שם, מספר תעודת זהות, תאריך וקרבה.");


// Field-level inline errors (accessibility): each validation error code
// is also shown in plain words beside its own field, linked with
// aria-describedby + aria-invalid, and focus moves to the first field
// that needs fixing. The summary messages and all booking logic stay
// exactly as they were. Error text is dynamic only, injected in a
// .continue-hub element that listen.js skips, so the written section
// text (and its exact-text Arabic recording) never changes. There is
// deliberately no keyboard "type your name" signature: the agreement
// requires a drawn signature, and generating a signature image from
// typed text would not be one.
const FIELD_ERRORS={
 name:["fullName","يرجى كتابة اسم الطالب الكامل.","Write the student's full name.","כתבו את שם התלמיד/ה המלא."],
 phone:["phone","يرجى كتابة رقم هاتف صحيح.","Write a correct phone number.","כתבו מספר טלפון תקין."],
 email:["email","يرجى كتابة بريدًا إلكترونيًا صحيحًا، أو اتركوه فارغًا.","Write a correct email address, or leave it empty.","כתבו דואר אלקטרוני תקין, או השאירו ריק."],
 slot:["slots","يرجى اختيار موعدًا متاحًا واحدًا.","Choose one available time.","בחרו מועד פנוי אחד."],
 startMonth:["startMonth","يرجى اختيار شهر البدء.","Choose the start month.","בחרו את חודש ההתחלה."],
 consent:["consent","يرجى الموافقة على إشعار الخصوصية للمتابعة.","Agree to the Privacy Notice to continue.","אשרו את הודעת הפרטיות כדי להמשיך."],
 terms:["openAgreementBtn","افتحوا الاتفاقية واقرأوها أولًا.","Open and read the agreement first.","פתחו וקראו את ההסכם תחילה."],
 agreementNotOpened:["openAgreementBtn","افتحوا الاتفاقية واقرأوها أولًا.","Open and read the agreement first.","פתחו וקראו את ההסכם תחילה."],
 typedAgreement:["typedAgreement","يرجى كتابة «أنا موافق» أو «אני מאשר/ת».","Type \u00abأنا موافق\u00bb or \u00abאני מאשר/ת\u00bb.","כתבו «אני מאשר/ת» או «أنا موافق»."],
 agreementCheckbox:["agreementCheckbox","ضعوا علامة في مربع الإقرار بعد قراءة الاتفاقية.","Tick the declaration box after reading the agreement.","סמנו את תיבת ההצהרה לאחר קריאת ההסכם."],
 signerName:["signerName","يرجى كتابة اسم الموقّع/ة الكامل.","Write the signer's full name.","כתבו את שם החותם/ת המלא."],
 signerId:["signerId","يرجى كتابة رقم هوية الموقّع/ة (5–9 أرقام).","Write the signer's ID number (5–9 digits).","כתבו את מספר תעודת הזהות של החותם/ת (5–9 ספרות)."],
 signerRelationship:["signerRelationship","يرجى اختيار صفة الموقّع/ة.","Choose who the signer is.","בחרו מי החותם/ת."],
 minorNeedsParent:["signerRelationship","إذا كان الطالب دون 18 عامًا، فيرجى اختيار أحد الوالدين أو الوصي كموقّع.","Student under 18: choose a parent or guardian as signer.","תלמיד/ה מתחת לגיל 18: בחרו הורה או אפוטרופוס כחותם/ת."],
 signatureDate:["signatureDate","يرجى اختيار تاريخ توقيع صحيح — اليوم أو خلال الشهر الماضي.","Choose a correct signature date — today or within the last month.","בחרו תאריך חתימה תקין — היום או בחודש האחרון."],
 signature:["signaturePad","يرجى رسم التوقيع في مربع التوقيع.","Draw your signature in the signature box.","ציירו את חתימתכם בתיבת החתימה."],
 "agreementField:studentFirstName":["studentFirstName","يرجى كتابة الاسم الأول للطالب.","Write the student's first name.","כתבו את שם התלמיד/ה הפרטי."],
 "agreementField:studentLastName":["studentLastName","يرجى كتابة اسم عائلة الطالب.","Write the student's last name.","כתבו את שם המשפחה של התלמיד/ה."],
 "agreementField:studentBirthDate":["studentBirthDate","يرجى كتابة تاريخ ولادة صحيح للطالب.","Write a correct date of birth for the student.","כתבו תאריך לידה תקין של התלמיד/ה."],
 "agreementField:studentId":["studentId","يرجى كتابة رقم هوية الطالب (5–9 أرقام).","Write the student's ID number (5–9 digits).","כתבו את מספר תעודת הזהות של התלמיד/ה (5–9 ספרות)."],
 "agreementField:studentSchool":["studentSchool","يرجى كتابة اسم المدرسة.","Write the school name.","כתבו את שם בית הספר."],
 "agreementField:studentClass":["studentClass","يرجى كتابة الصف.","Write the class.","כתבו את הכיתה."],
 "agreementField:priorPianoYears":["priorPianoYears","يرجى كتابة عدد سنوات تعلّم البيانو (Piano) السابقة (0–30).","Write the previous years of piano study (0–30).","כתבו את מספר שנות לימודי הפסנתר הקודמות (0–30)."],
 "agreementField:parentName":["fatherName","يرجى كتابة اسم الأب أو اسم الأم.","Write the father's name or the mother's name.","כתבו את שם האב או את שם האם."],
 "agreementField:parentAddress":["parentAddress","يرجى كتابة عنوان الأهل.","Write the parent address.","כתבו את כתובת ההורים."],
 "agreementField:parentPhone":["parentPhone","يرجى كتابة رقم هاتف صحيح للأهل.","Write a correct parent phone number.","כתבו מספר טלפון תקין של ההורים."],
 "agreementField:parentPhone2":["parentPhone2","يرجى كتابة رقم هاتف إضافي صحيح، أو اتركوه فارغًا.","Write a correct additional phone number, or leave it empty.","כתבו מספר טלפון נוסף תקין, או השאירו ריק."],
 "agreementField:parentEmail":["parentEmail","يرجى كتابة بريدًا إلكترونيًا صحيحًا للأهل، أو اتركوه فارغًا.","Write a correct parent email address, or leave it empty.","כתבו דואר אלקטרוני תקין של ההורים, או השאירו ריק."]};
let lastFieldErrors=[];
function fieldErrorEl(field){
 let el=document.getElementById(field.id+"Error");
 if(!el){el=document.createElement("p");el.id=field.id+"Error";
  el.className="field-error continue-hub";
  el.style.cssText="margin:.35rem 0 .8rem;text-align:start;color:#8b1e2d;font-weight:600";
  // Checkboxes sit inside their label: the message goes after the
  // whole label so tapping it never toggles the box.
  const anchor=field.type==="checkbox"?(field.closest("label")||field):field;
  anchor.after(el);}
 return el;}
function clearFieldError(fieldId){
 const field=$(fieldId);if(!field)return;
 const el=document.getElementById(fieldId+"Error");if(el)el.remove();
 field.removeAttribute("aria-invalid");
 const described=(field.getAttribute("aria-describedby")||"").split(/\s+/)
  .filter(x=>x&&x!==fieldId+"Error");
 if(described.length)field.setAttribute("aria-describedby",described.join(" "));
 else field.removeAttribute("aria-describedby");
 lastFieldErrors=lastFieldErrors.filter(c=>FIELD_ERRORS[c]?.[0]!==fieldId);}
function clearFieldErrors(){
 [...new Set(lastFieldErrors.map(c=>FIELD_ERRORS[c]?.[0]).filter(Boolean))]
  .forEach(clearFieldError);
 lastFieldErrors=[];}
// Shows one inline message per field (first message wins when two codes
// point at the same field) and, unless told not to, focuses the first
// field that needs fixing, in page order. Returns that field, or null.
function showFieldErrors(errors,{focus=true}={}){
 clearFieldErrors();lastFieldErrors=[...errors];
 const seen=new Set(),shown=[];
 for(const code of errors){const def=FIELD_ERRORS[code];if(!def)continue;
  const[fieldId,ar,enT,heT]=def;if(seen.has(fieldId))continue;seen.add(fieldId);
  const field=$(fieldId);if(!field)continue;
  fieldErrorEl(field).textContent=L(ar,enT,heT);
  field.setAttribute("aria-invalid","true");
  const described=new Set((field.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean));
  described.add(fieldId+"Error");
  field.setAttribute("aria-describedby",[...described].join(" "));
  shown.push(field);}
 shown.sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 const first=shown.find(f=>!f.closest(".hidden"))||null;
 if(focus&&first){
  if(first.id==="slots"){const btn=first.querySelector(".slot");
   if(btn)btn.focus();else{first.setAttribute("tabindex","-1");first.focus();}}
  else first.focus();}
 return first;}
// Fixing a field clears its own message straight away; the next submit
// re-checks everything as before.
["input","change"].forEach(ev=>document.addEventListener(ev,e=>{
 if(e.target.id&&FIELD_ERRORS&&document.getElementById(e.target.id+"Error"))
  clearFieldError(e.target.id);}));
document.addEventListener("sally-lang",()=>{
 if(lastFieldErrors.length)showFieldErrors(lastFieldErrors,{focus:false});});

// Sally ruling (2026-12-22): the agreement (חוזה) is not shown until the
// student has chosen a time, registered their name and sent that first
// step; only then is it revealed for reading/signing. Final registration
// still requires typed agreement + checkbox + drawn signature.
$("revealAgreementBtn").addEventListener("click",()=>{
 const nameOk=$("fullName").value.trim().length>=2;
 const phoneOk=/^\+?[0-9][0-9\s-]{7,17}$/.test($("phone").value.trim());
 const slotOk=waitlistMode||selectedSlot!==null;
 if(!nameOk||!phoneOk||!slotOk||!$("startMonth").value){
  $("stepMsg").innerHTML=`<div class="msg err">${L("يرجى إكمال الاسم ورقم الهاتف واختيار موعد متاح أولًا، ثم الإرسال للمتابعة إلى الاتفاقية.","Complete your name and phone and choose an available time first, then send to continue to the agreement.","השלימו שם וטלפון ובחרו מועד פנוי תחילה, ולאחר מכן שלחו כדי להמשיך להסכם.")}</div>`;
  const stepErrors=[...(!nameOk?["name"]:[]),...(!phoneOk?["phone"]:[]),
   ...(!$("startMonth").value?["startMonth"]:[]),...(!slotOk?["slot"]:[])];
  if(!showFieldErrors(stepErrors))$("stepMsg").focus();return;}
 clearFieldErrors();
 $("agreementStep").classList.remove("hidden");
 $("revealAgreementBtn").classList.add("hidden");
 $("openAgreementBtn").focus();});
// Muse parity (2026-12-22): while central (Supabase) registration is not
// live, the signed request can be sent by the student themselves via
// email / Instagram / share, with the drawn signature as an image.
// Details stay in the browser until the student sends them; sending is
// NOT a hold and NOT a payment — Sally approves first, Bit only after.
function collectInput(){return {fullName:$("fullName").value,phone:$("phone").value,
 email:$("email").value,slotId:selectedSlot,startMonth:$("startMonth").value,
 consent:$("consent").checked,termsAgreed:agreementOpened,
 termsVersion:TERMS_VERSION,...agreementInput()};}
function fallbackInput(){
 const input=collectInput();const v=validateRegistration(input);
 if(!v.ok){$("formMsg").innerHTML=`<div class="msg err">${agreementErrMsg(v.errors)}</div>`;
  if(!showFieldErrors(v.errors))$("formMsg").focus();return null;}
 clearFieldErrors();
 return input;}
function requestBody(input){
 const slot=SLOTS.find(s=>s.id===input.slotId),pay=paymentSummary(input.startMonth),
  f=input.agreementFields;
 const lines=[
  L("طلب تسجيل — Sally Music Classes (يناير–يونيو 2027)","Registration request — Sally Music Classes (January–June 2027)","בקשת הרשמה — Sally Music Classes (ינואר–יוני 2027)"),
  `${L("الطالب","Student","תלמיד/ה")}: ${input.fullName.trim()}`,
  `${L("الهاتف","Phone","טלפון")}: ${input.phone.trim()}`];
 if(input.email.trim())lines.push(`${L("البريد","Email","אימייל")}: ${input.email.trim()}`);
 lines.push(
  `${L("شهر البدء","Start month","חודש התחלה")}: ${monthName(input.startMonth)}`,
  `${L("موعد الجمعة المطلوب","Requested Friday time","מועד יום שישי מבוקש")}: ${slot.start}–${slot.end}`,
  `${L("الرسوم","Tuition","שכר לימוד")}: ${pay.monthsCount} × ₪450 = ₪${pay.totalTuitionIls.toLocaleString(locale())} (${pay.lessonsEntitlement} ${L("درسًا","lessons","שיעורים")})`,
  `${L("اسم الطالب (الاتفاقية)","Student name (agreement)","שם התלמיד/ה (הסכם)")}: ${f.studentFirstName} ${f.studentLastName}`,
  `${L("تاريخ الولادة","Date of birth","תאריך לידה")}: ${f.studentBirthDate}`,
  `${L("رقم هوية الطالب","Student ID","תעודת זהות של התלמיד/ה")}: ${f.studentId}`,
  `${L("المدرسة / الصف","School / class","בית ספר / כיתה")}: ${f.studentSchool} / ${f.studentClass}`,
  `${L("سنوات بيانو سابقة","Previous piano years","שנות פסנתר קודמות")}: ${f.priorPianoYears}`,
  `${L("الموقّع/ة","Signer","חותם/ת")}: ${input.signerName.trim()} (${input.signerRelationship})`,
  `${L("رقم هوية الموقّع/ة","Signer ID","תעודת זהות של החותם/ת")}: ${input.signerId.trim()}`,
  `${L("الموافقة المكتوبة","Typed agreement","הסכמה בכתב")}: ${input.typedAgreement.trim()} · ${input.signatureDate}`);
 if(input.studentIsMinor)lines.push(
  `${L("الأب","Father","אב")}: ${f.fatherName}`,`${L("الأم","Mother","אם")}: ${f.motherName}`,
  `${L("العنوان","Address","כתובת")}: ${f.parentAddress}`,
  `${L("هاتف الأهل","Parent phone","טלפון הורים")}: ${f.parentPhone}${f.parentPhone2?" / "+f.parentPhone2:""}`);
 if(f.parentEmail)lines.push(`${L("بريد الأهل","Parent email","אימייל הורים")}: ${f.parentEmail}`);
 lines.push(L("صورة التوقيع المرسوم مرفقة / ستُرفق مع هذه الرسالة. لا دفع قبل موافقة سالي — الدفع عبر Bit فقط بعد موافقتها.",
  "The drawn signature image is attached / will be attached to this message. No payment before Sally approves — Bit payment only after her approval.",
  "תמונת החתימה המצוירת מצורפת / תצורף להודעה זו. אין תשלום לפני אישור סאלי — תשלום ב-Bit רק לאחר אישורה."));
 return lines.join("\n");}
function signatureImageFile(input){
 const W=1000,H=560,c=document.createElement("canvas");c.width=W;c.height=H;
 const x=c.getContext("2d");x.fillStyle="#fffaf0";x.fillRect(0,0,W,H);
 x.strokeStyle="#6b0f27";x.lineWidth=4;x.strokeRect(14,14,W-28,H-28);
 x.fillStyle="#6b0f27";x.textAlign="center";x.font="700 40px Cinzel,serif";
 x.fillText("Sally Music Classes",W/2,78);
 x.font="600 30px Heebo,sans-serif";x.fillStyle="#3d1220";
 x.fillText(input.signerName.trim(),W/2,132);
 x.font="500 26px Heebo,sans-serif";x.fillStyle="#6f4a50";
 x.fillText(`${input.typedAgreement.trim()}  ·  ${input.signatureDate}`,W/2,176);
 x.drawImage(pad,180,210,W-360,300);
 const bin=atob(c.toDataURL("image/png").split(",")[1]);
 const bytes=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return new File([bytes],"sally-music-classes-signature.png",{type:"image/png"});}
function downloadSignature(input){
 try{const file=signatureImageFile(input),url=URL.createObjectURL(file);
  const a=document.createElement("a");a.href=url;a.download=file.name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);return true;}catch(e){return false;}}
async function copyRequest(text){
 try{await navigator.clipboard.writeText(text);return true;}catch(e){
  const ta=document.createElement("textarea");ta.value=text;
  ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
  ta.select();let ok=false;try{ok=document.execCommand("copy");}catch(_){}
  ta.remove();return ok;}}
function fallbackMsg(ar,enT,heT){$("formMsg").innerHTML=`<div class="msg ok">${L(ar,enT,heT)}</div>`;}
$("sendEmailBtn").addEventListener("click",()=>{
 const input=fallbackInput();if(!input)return;downloadSignature(input);
 fallbackMsg("تم تنزيل صورة التوقيع على جهازكم. يرجى إرفاقها مع رسالة الطلب قبل الإرسال. لا دفع قبل موافقة سالي.",
  "We downloaded the signature image to your device — attach it to the request email before sending. No payment before Sally approves.",
  "הורדנו את תמונת החתימה למכשיר שלכם — צרפו אותה לאימייל הבקשה לפני השליחה. אין תשלום לפני אישור סאלי.");
 const a=document.createElement("a");
 a.href=`mailto:sallyghcontact@gmail.com?subject=${encodeURIComponent(L("طلب تسجيل","Registration request","בקשת הרשמה")+" — "+input.fullName.trim())}&body=${encodeURIComponent(requestBody(input))}`;
 document.body.appendChild(a);a.click();a.remove();});
$("sendInstagramBtn").addEventListener("click",async()=>{
 const input=fallbackInput();if(!input)return;downloadSignature(input);
 window.open("https://www.instagram.com/sally_music_classes/","_blank","noopener");
 const ok=await copyRequest(requestBody(input));
 fallbackMsg(ok?"تم نسخ نص الطلب وتنزيل صورة التوقيع. يرجى لصق النص في رسالة إنستغرام وإرفاق صورة التوقيع. لا دفع قبل موافقة سالي."
   :"تم تنزيل صورة التوقيع. يرجى إرسال بيانات الطلب في رسالة إنستغرام وإرفاق صورة التوقيع. لا دفع قبل موافقة سالي.",
  ok?"We copied the request text and downloaded the signature image — paste the text into an Instagram message and attach the signature image. No payment before Sally approves."
   :"We downloaded the signature image — send your request details in an Instagram message and attach the signature image. No payment before Sally approves.",
  ok?"העתקנו את נוסח הבקשה והורדנו את תמונת החתימה — הדביקו את הנוסח בהודעת אינסטגרם וצרפו את תמונת החתימה. אין תשלום לפני אישור סאלי."
   :"הורדנו את תמונת החתימה — שלחו את פרטי הבקשה בהודעת אינסטגרם וצרפו את תמונת החתימה. אין תשלום לפני אישור סאלי.");});
$("sendShareBtn").addEventListener("click",async()=>{
 const input=fallbackInput();if(!input)return;
 let file=null;try{file=signatureImageFile(input);}catch(e){}
 const payload=file?{title:L("طلب تسجيل","Registration request","בקשת הרשמה"),
  text:requestBody(input),files:[file]}:null;
 if(payload&&navigator.share&&navigator.canShare&&navigator.canShare(payload)){
  fallbackMsg("يرجى اختيار البريد الإلكتروني أو إنستغرام لإرسال الطلب مع صورة التوقيع. لا دفع قبل موافقة سالي.",
   "Choose email or Instagram to send the request with the signature image. No payment before Sally approves.",
   "בחרו אימייל או אינסטגרם כדי לשלוח את הבקשה עם תמונת החתימה. אין תשלום לפני אישור סאלי.");
  try{await navigator.share(payload);}catch(e){}
 }else{downloadSignature(input);await copyRequest(requestBody(input));
  fallbackMsg("لا يمكن إرسال صورة التوقيع مباشرة من هذا الجهاز، لذلك تم تنزيل الصورة ونسخ نص الطلب. يرجى إرفاق الصورة مع رسالة الطلب أو رسالة إنستغرام.",
   "Your device does not support sending the signature image directly — we downloaded the signature image and copied the request text; attach the image to the request email or Instagram message.",
   "המכשיר שלכם אינו תומך בשליחת תמונת החתימה ישירות — הורדנו את תמונת החתימה והעתקנו את נוסח הבקשה; צרפו את התמונה לאימייל הבקשה או להודעת האינסטגרם.");}});
window.__sallyBookingReady=true;
// Load the registration service separately: if its library cannot load,
// the agreement gate, signature and email/Instagram fallback above must
// still work instead of the whole form going dead.
let sb=null;
const sbReady=import("./supabase-client.js").then(m=>{sb=m.getSupabase();return sb;}).catch(()=>null);
sbReady.then(()=>{if(!sb){$("setupWarn").classList.remove("hidden");$("submitBtn").disabled=true;
 $("submitBtn").classList.add("hidden");$("fallbackActions").classList.remove("hidden");}
else{sb.rpc("get_slot_availability").then(({data,error})=>{
 const slotFail=()=>{renderSlots([]);$("setupWarn").classList.remove("hidden");$("fallbackActions").classList.remove("hidden");$("formMsg").innerHTML=`<div class="msg err">${L("تعذّر تحميل المواعيد حاليًا. يرجى المحاولة لاحقًا، أو التواصل مع سالي، ويسعدنا مساعدتكم.","Could not load times. Please try later or contact Sally.","לא ניתן היה לטעון את המועדים. נסו מאוחר יותר או פנו לסאלי.")}</div>`;};
 if(error)slotFail(); else renderSlots(data);}).catch(slotFail);}});
// Approval-before-Bit: after registering, the student gets a private status
// link (registration id + one-time token; DB stores only the token hash).
// Bit is rendered ONLY when the token-verified status RPC says Sally
// approved (bit_allowed + canShowBit). No PII is returned by that RPC.
let statusRef=null,statusPoll=null;
const escAttr=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function validBitUrl(u){try{const x=new URL(u);return x.protocol==="https:"&&/(^|\.)bitpay\.co\.il$/i.test(x.hostname)?x.href:null;}catch(e){return null;}}
function bitButton(url){const href=validBitUrl(url);if(!href)return "";
 // Labelled only "Bit" (Sally: no "pay" wording) with an original
 // app-style tile icon -- not Bit's logo/artwork.
 return `<a class="bit-pay-btn" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" aria-label="Bit \u20aa450"><span class="bit-app-icon" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><rect x="13" y="4" width="22" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 15h10M19 22h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="35" r="3" fill="currentColor"/></svg></span><strong dir="ltr">Bit</strong><span dir="ltr">\u20aa450</span></a>`;}
function scheduleStatusPoll(ref,ms){clearTimeout(statusPoll);
 if(ms)statusPoll=setTimeout(()=>checkStatus(ref,true),ms);}
const fmtDT=v=>new Date(v).toLocaleString(locale(),{dateStyle:"medium",timeStyle:"short"});
function statusUrl(reg){return `${location.origin}${location.pathname}?reg=${reg.registration_id}&token=${reg.status_token}#register`;}
async function checkStatus(ref,quiet=false){
 await sbReady;if(!sb||!ref)return;
 let data,error;try{({data,error}=await sb.rpc("get_registration_status",
  {p_registration_id:ref.registration_id,p_status_token:ref.status_token}));}catch(e){error=e;}
 const st=Array.isArray(data)?data[0]:data;
 const box=$("statusBox");box.classList.remove("hidden");
 if(error||!st){box.innerHTML=`<div class="msg err">${L("تعذّر العثور على طلب التسجيل. تحققوا من الرابط الخاص بكم.","Could not find the registration request. Check your private link.","לא ניתן היה למצוא את בקשת ההרשמה. בדקו את הקישור הפרטי שלכם.")}</div>`;return;}
 statusRef=ref;
 const statusKey=[st.status,st.payment_submitted_at||"",st.bit_payment_url||""].join("|");
 if(quiet&&statusKey===checkStatus._key&&box.contains(document.activeElement)){
  scheduleStatusPoll(ref,st.status==="pending_approval"?10000:st.status==="approved_pending_payment"?(st.payment_submitted_at?15000:30000):0);return;}
 checkStatus._key=statusKey;
 const slot=`${L("الجمعة","Friday","יום שישי")} ${String(st.starts_at).slice(0,5)}–${String(st.ends_at).slice(0,5)}`;
 if(st.status==="pending_approval"){
  box.innerHTML=`<div class="msg warn">${L(
   `<strong>شكرًا لكم، طلبكم بانتظار موافقة سالي.</strong><br>الموعد ${slot} محجوز مؤقتًا باسمكم حتى ${fmtDT(st.hold_expires_at)}. لا حاجة إلى أي دفع الآن؛ فبعد موافقة سالي سيظهر زر Bit هنا في صفحة المتابعة الخاصة بكم. يرجى حفظ رابط المتابعة وعدم مشاركته.`,
   `<strong>Your request is awaiting Sally's approval.</strong><br>The time ${slot} is held temporarily in your name until ${fmtDT(st.hold_expires_at)}. <strong>Do not pay by Bit yet</strong> — the Bit button will appear right here on your private status page as soon as Sally approves. Save your private status link and do not share it.`,
   `<strong>בקשתכם ממתינה לאישור סאלי.</strong><br>המועד ${slot} שמור זמנית על שמכם עד ${fmtDT(st.hold_expires_at)}. <strong>אל תשלמו ב-Bit עדיין</strong> — כפתור ה-Bit יופיע כאן בעמוד המעקב הפרטי שלכם מיד לאחר אישורה של סאלי. שמרו את קישור המעקב הפרטי שלכם ואל תשתפו אותו.`)}</div>
   <button type="button" id="recheckBtn">${L("تحديث الحالة","Refresh status","רענון סטטוס")}</button>`;
 }else if(st.status==="approved_pending_payment"&&canShowBit(st)){
  const pay=paymentSummary(st.start_month);
  const bitHtml=bitButton(st.bit_payment_url);
  box.innerHTML=`<div class="msg ok">${L(
   `<strong>يسعدنا إعلامكم بأن سالي وافقت على تسجيلكم ✓</strong><br>الموعد ${slot} محجوز لكم.${bitHtml?` يرجى إتمام الدفعة الأولى، <strong>450 شيكلًا عن شهر ${monthName(pay.firstDueMonth)}</strong> (شهر البدء) عبر زر Bit في الأسفل قبل ${fmtDT(st.payment_expires_at)}، مع كتابة اسم الطالب وموعد يوم الجمعة في ملاحظة الدفع إن توفّرت. وبعد ذلك تكون الرسوم 450 شيكلًا في الأول من كل شهر حتى نهاية يونيو 2027.`:" زر Bit ليس جاهزًا بعد. يرجى التواصل مع سالي، وعدم الدفع قبل ظهور الزر هنا."}`,
   `<strong>Sally approved your registration ✓</strong><br>The time ${slot} is held for you.${bitHtml?` Pay the first <strong>₪450 for ${monthName(pay.firstDueMonth)}</strong> (your start month) by Bit before ${fmtDT(st.payment_expires_at)} using the button below, and write the student's name and Friday time in the payment note if available. Then ₪450 on the 1st of each following month through June 2027.`:" The Bit button is not ready yet — contact Sally and do not pay until the button appears here."}`,
   `<strong>סאלי אישרה את הרשמתכם ✓</strong><br>המועד ${slot} שמור עבורכם.${bitHtml?` שלמו את התשלום הראשון <strong>₪450 עבור ${monthName(pay.firstDueMonth)}</strong> (חודש ההתחלה) ב-Bit לפני ${fmtDT(st.payment_expires_at)} באמצעות הכפתור למטה, וכתבו את שם התלמיד/ה ומועד יום שישי בהערת התשלום אם אפשר. לאחר מכן ₪450 ב-1 בכל חודש הבא עד סוף יוני 2027.`:" כפתור ה-Bit עדיין לא מוכן — פנו לסאלי ואל תשלמו עד שהכפתור יופיע כאן."}`)}</div>
   ${bitHtml}
   ${bitHtml?`<button type="button" id="paidBtn">${L("دفعت عبر Bit","I paid by Bit","שילמתי ב-Bit")}</button><div id="paidMsg" aria-live="polite"></div>`:""}`;
  if($("paidBtn"))$("paidBtn").onclick=async()=>{
   let e2;try{({error:e2}=await sb.rpc("mark_payment_submitted",
    {p_registration_id:ref.registration_id,p_status_token:ref.status_token}));}catch(e){e2=e;}
   $("paidMsg").innerHTML=e2?`<div class="msg err">${L("تعذّر تسجيل الدفع حاليًا. يرجى المحاولة مرة أخرى.","Could not record the payment. Please try again.","לא ניתן היה לרשום את התשלום. נסו שוב.")}</div>`
    :`<div class="msg ok">${L("شكرًا! أُبلغت سالي بالدفع وستؤكّد الاستلام وتثبيت التسجيل.","Thank you! Sally has been notified and will confirm receipt and finalise registration.","תודה! סאלי קיבלה הודעה על התשלום ותאשר את הקבלה ואת ההרשמה.")}</div>`;};
 }else if(st.status==="confirmed"){
  box.innerHTML=`<div class="msg ok">${L(
   `<strong>تم تأكيد التسجيل ✓ أهلًا وسهلًا بكم.</strong> موعدكم ${slot}، والرسوم 450 شيكلًا في الأول من كل شهر عبر Bit حتى نهاية يونيو 2027.`,
   `<strong>Registration confirmed ✓</strong> Your time is ${slot}; fees are ₪450 on the 1st of each month by Bit through June 2027.`,
   `<strong>ההרשמה אושרה ✓</strong> המועד שלכם הוא ${slot}; התשלום הוא ₪450 ב-1 בכל חודש ב-Bit עד סוף יוני 2027.`)}</div>`;
 }else if(st.status==="rejected"){
  box.innerHTML=`<div class="msg err">${L("نشكركم على اهتمامكم. لم تتم الموافقة على طلب التسجيل هذا في الوقت الحالي، وقد أصبح الموعد متاحًا من جديد. يسعدنا تواصلكم مع سالي لأي استفسار. لم يُطلب أي دفع.","This registration request was not approved and the time was released. Contact Sally with questions. No payment was requested.","בקשת הרשמה זו לא אושרה והמועד שוחרר. לשאלות פנו לסאלי. לא נדרש כל תשלום.")}</div>`;
 }else{
  box.innerHTML=`<div class="msg err">${L("انتهت مهلة هذا الطلب، وأصبح الموعد متاحًا من جديد. يسعدنا استقبال طلب جديد منكم عبر النموذج في أي وقت. لم يُطلب أي دفع.","This request expired and the time was released. You can send a new request from the form. No payment was requested.","הבקשה פגה והמועד שוחרר. ניתן לשלוח בקשה חדשה מהטופס. לא נדרש כל תשלום.")}</div>`;}
 const rb=$("recheckBtn");if(rb)rb.onclick=()=>checkStatus(ref);
 // Live approval: while pending (or payment reported), re-check quietly so
 // the Bit button / confirmation appears without the student refreshing.
 scheduleStatusPoll(ref,st.status==="pending_approval"?10000:
   st.status==="approved_pending_payment"?(st.payment_submitted_at?15000:30000):0);
 if(!quiet)box.scrollIntoView({behavior:"smooth"});}
const qs=new URLSearchParams(location.search);
if(qs.get("reg")&&qs.get("token")){
 checkStatus({registration_id:qs.get("reg"),status_token:qs.get("token")});
 // Scrub the private token from the address bar/history after reading it.
 try{history.replaceState(null,"",location.pathname+location.hash);}catch(e){}}
$("regForm").addEventListener("submit",async e=>{
 e.preventDefault();await sbReady;if(!sb)return;
 const input={fullName:$("fullName").value,phone:$("phone").value,email:$("email").value,
  slotId:selectedSlot,startMonth:$("startMonth").value,consent:$("consent").checked,
  termsAgreed:agreementOpened,termsVersion:TERMS_VERSION,...agreementInput()};
 if(waitlistMode){
  const wv=validateWaitlist(input);
  if(!wv.ok){$("formMsg").innerHTML=`<div class="msg err">${agreementErrMsg(wv.errors)}</div>`;
   if(!showFieldErrors(wv.errors))$("formMsg").focus();return;}
  clearFieldErrors();
  $("submitBtn").disabled=true;
  let data,error;try{({data,error}=await sb.rpc("join_waitlist",{p_full_name:input.fullName.trim(),
   p_phone:input.phone.trim(),p_email:input.email.trim()||null,p_start_month:input.startMonth,
   p_terms_agreed:input.termsAgreed,p_terms_version:input.termsVersion,
   ...agreementRpcParams(input)}));}catch(e){error=e;}
  $("submitBtn").disabled=false;
  if(error){$("formMsg").innerHTML=`<div class="msg err">${L("تعذّر الانضمام إلى قائمة الانتظار حاليًا. يرجى المحاولة مرة أخرى.","Could not join the waitlist. Please try again.","לא ניתן היה להצטרף לרשימת ההמתנה. נסו שוב.")}</div>`;return;}
  const row=Array.isArray(data)?data[0]:data;
  $("formMsg").innerHTML=`<div class="msg ok">${L(
   `شكرًا لكم، تمت إضافتكم إلى قائمة الانتظار (ترتيبكم ${row.position}). سنتواصل معكم عند توفّر موعد مناسب. لا دفع مطلوب الآن.`,
   `You were added to the waitlist (position ${row.position}). We will contact you when a time opens. No payment is due now.`,
   `נוספתם לרשימת ההמתנה (מיקום ${row.position}). ניצור קשר כשיתפנה מועד. אין תשלום כעת.`)}</div>`;
  $("regForm").reset();return;}
 const v=validateRegistration(input);
 if(!v.ok){$("formMsg").innerHTML=`<div class="msg err">${v.errors.includes("terms")
   ?L("يرجى قراءة اتفاقية التسجيل لفترة يناير–يونيو 2027 والموافقة عليها قبل إتمام التسجيل، إذ لا يمكن حجز الموعد أو الدفع عبر Bit دون هذه الموافقة.","You must read and agree to the January–June 2027 registration agreement before registering — the time cannot be held and Bit cannot be paid without agreement.","יש לקרוא ולאשר את הסכם ההרשמה לינואר–יוני 2027 לפני ההרשמה — לא ניתן לשמור מועד או לשלם ב-Bit ללא הסכמה.")
   :L("يرجى إكمال الحقول المطلوبة واختيار موعد واحد متاح.","Please complete the required fields and choose one available time.","השלימו את השדות הנדרשים ובחרו מועד פנוי אחד.")}</div>`;
  if(!showFieldErrors(v.errors))$("formMsg").focus();return;}
 clearFieldErrors();
 $("submitBtn").disabled=true;$("formMsg").innerHTML=`<div class="msg warn">${L("جارٍ تأكيد توفّر الموعد…","Confirming the time is available…","מאשרים שהמועד פנוי…")}</div>`;
 // Availability is confirmed by the DB hold BEFORE any Bit button is shown.
 let data,error;try{({data,error}=await sb.rpc("create_registration",{p_full_name:input.fullName.trim(),
  p_phone:input.phone.trim(),p_email:input.email.trim()||null,
  p_slot_id:input.slotId,p_start_month:input.startMonth,
  p_terms_agreed:input.termsAgreed,p_terms_version:input.termsVersion,
  ...agreementRpcParams(input)}));}catch(e){error={message:String(e&&e.message||e)};}
 if(error){$("submitBtn").disabled=false;
  $("formMsg").innerHTML=`<div class="msg err">${String(error.message).includes("terms_not_agreed")||String(error.message).includes("signature_required")
   ?L("يرجى فتح الاتفاقية وكتابة الموافقة والتوقيع قبل إتمام التسجيل.","You must open the agreement, type your agreement and sign before registering — registration is impossible without a signature.","יש לפתוח את ההסכם, לכתוב את ההסכמה ולחתום לפני ההרשמה — ללא חתימה לא ניתן להירשם.")
   :String(error.message).includes("slot_unavailable")
   ?L("عذرًا، لم يعد هذا الموعد متاحًا. يرجى اختيار موعد آخر من المواعيد المعروضة، ويسعدنا خدمتكم.","Sorry, this time is no longer available. Choose from the times shown.","מצטערים, מועד זה כבר אינו פנוי. בחרו מהמועדים המוצגים.")
   :L("حدث خطأ غير متوقع. يرجى التحقق من البيانات والمحاولة مرة أخرى.","An error occurred. Check your details and try again.","אירעה שגיאה. בדקו את הפרטים ונסו שוב.")}</div>`;
  try{const {data:avail}=await sb.rpc("get_slot_availability");if(avail)renderSlots(avail);}catch(e){}return;}
 const reg=Array.isArray(data)?data[0]:data;
 // Sally must approve first: NO Bit button here, whatever the hold state.
 const slot=SLOTS.find(s=>s.id===input.slotId);
 $("regForm").classList.add("hidden");
 const box=$("statusBox");box.classList.remove("hidden");
 box.innerHTML=`<div class="msg ok">${L(
  `<strong>شكرًا لكم، تم استلام طلب التسجيل ✓</strong><br>موعد يوم الجمعة ${slot.start}–${slot.end} محجوز مؤقتًا باسم ${escHtml(input.fullName.trim())} حتى ${fmtDT(reg.hold_expires_at)}، <strong>بانتظار موافقة سالي</strong>. لا حاجة إلى أي دفع الآن؛ فقد وصل طلبكم إلى سالي للموافقة، وبعد موافقتها سيظهر زر Bit في صفحة المتابعة الخاصة بكم، وتكون مهلة الدفع 24 ساعة من الموافقة.`,
  `<strong>Registration request received ✓</strong><br>Friday ${slot.start}–${slot.end} is held temporarily for ${escHtml(input.fullName.trim())} until ${fmtDT(reg.hold_expires_at)}, <strong>awaiting Sally's approval</strong>. Do not pay by Bit yet — your request has reached Sally for approval, and the Bit button will appear on your private status link as soon as she approves, with 24 hours to pay.`,
  `<strong>בקשת ההרשמה התקבלה ✓</strong><br>יום שישי ${slot.start}–${slot.end} שמור זמנית עבור ${escHtml(input.fullName.trim())} עד ${fmtDT(reg.hold_expires_at)}, <strong>בציפייה לאישור סאלי</strong>. אל תשלמו ב-Bit עדיין — בקשתכם הגיעה לסאלי לאישור, וכפתור ה-Bit יופיע בקישור המעקב הפרטי שלכם מיד לאחר אישורה, עם 24 שעות לתשלום.`)}</div>
  <p><strong>${L("رابط المتابعة الخاص بكم","Your private status link","קישור המעקב הפרטי שלכם")}</strong> (${L("يرجى حفظه وعدم مشاركته","save it and do not share it","שמרו אותו ואל תשתפו אותו")}):</p>
  <input readonly dir="ltr" value="${escAttr(statusUrl(reg))}" onclick="this.select()">
  <button type="button" id="recheckBtn">${L("تحديث الحالة","Refresh status","רענון סטטוס")}</button>`;
 $("recheckBtn").onclick=()=>checkStatus(reg);
 scheduleStatusPoll(reg,10000);
 box.scrollIntoView({behavior:"smooth"});
});

// Re-render dynamic booking text when the language toggles (site.js).
let lastAvail=null;const _renderSlots=renderSlots;
renderSlots=function(a){if(a!==undefined)lastAvail=a;_renderSlots(lastAvail);};
document.addEventListener("sally-lang",()=>{renderStartMonths();renderPaymentSummary();renderSlots(lastAvail);if(statusRef)checkStatus(statusRef);});
