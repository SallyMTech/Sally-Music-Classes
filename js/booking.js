import {getSupabase} from "./supabase-client.js";
import {SLOTS,nextStartMonths,validateRegistration,validateWaitlist,canShowBit,paymentSummary,TERMS_VERSION,TERMS_PDF_B64_PATH} from "./logic.mjs";
const $=id=>document.getElementById(id);let selectedSlot=null;
const en=()=>document.documentElement.lang==="en";
const L=(ar,enT)=>en()?enT:ar;
const locale=()=>en()?"en":"ar";
function renderStartMonths(){const cur=$("startMonth").value;
 $("startMonth").innerHTML=nextStartMonths().map(v=>{
 const d=new Date(v+"T12:00:00");return `<option value="${v}">${d.toLocaleDateString(locale(),{month:"long",year:"numeric"})}</option>`}).join("");
 if(cur)$("startMonth").value=cur;}
renderStartMonths();
let waitlistMode=false;
const monthName=v=>new Date(v+"T12:00:00").toLocaleDateString(locale(),{month:"long",year:"numeric"});
function renderPaymentSummary(){
 const p=paymentSummary($("startMonth").value);if(!p)return;
 $("paymentSummary").innerHTML=en()
  ?`<strong>Required payment:</strong> <strong>\u20aa450/month</strong> from <strong>${monthName(p.firstDueMonth)}</strong> through <strong>June 2027</strong> \u2014 <strong>${p.monthsCount} months, total \u20aa${p.totalTuitionIls.toLocaleString("en")}</strong>, proportional entitlement <strong>${p.lessonsEntitlement} lessons</strong>. First payment due at the beginning of your start month, then on the 1st of each month \u2014 by Bit only after Sally approves and you sign.`
  :`<strong>الدفع المطلوب:</strong> <strong>450 شيكل شهريًا</strong> من <strong>${monthName(p.firstDueMonth)}</strong> حتى <strong>يونيو 2027</strong> \u2014 <strong>${p.monthsCount} أشهر، المجموع ${p.totalTuitionIls.toLocaleString("ar")} شيكل</strong>، والاستحقاق النسبي <strong>${p.lessonsEntitlement} درسًا</strong>. أول دفعة في بداية شهر البدء، ثم في الأول من كل شهر \u2014 والدفع عبر Bit فقط بعد موافقة سالي والتوقيع.`;}
$("startMonth").addEventListener("change",renderPaymentSummary);
renderPaymentSummary();
function renderSlots(avail){
 // DB returns ONLY earliest two bookable slots (contiguous filling), or a
 // waitlist flag when all five are full. Full Friday table is never shown.
 if(avail?.some(x=>x.waitlist_open)){waitlistMode=true;selectedSlot=null;
  $("slots").innerHTML=`<div class="msg warn">جميع مواعيد الجمعة محجوزة حاليًا.
   املأوا بياناتكم للانضمام إلى قائمة الانتظار — لا يُطلب أي دفع عبر Bit لقائمة الانتظار.</div>`;
  $("submitBtn").textContent=L("الانضمام إلى قائمة الانتظار","Join the waitlist");return;}
 waitlistMode=false;$("submitBtn").textContent=L("إرسال طلب التسجيل لموافقة سالي","Send registration request for Sally's approval");
 const visible=avail?avail.filter(x=>x.available):SLOTS.slice(0,2).map(s=>({slot_id:s.id,starts_at:s.start,ends_at:s.end}));
 $("slots").innerHTML=visible.map(a=>{const s=SLOTS.find(x=>x.id===a.slot_id);
  return `<button type="button" class="slot" role="radio" aria-checked="${selectedSlot===s.id}"
   data-slot="${s.id}">${L("الجمعة","Friday")}<br><strong>${s.start}–${s.end}</strong><br>
   <span class="small">${L("متاح","Available")}</span></button>`}).join("");
 document.querySelectorAll(".slot").forEach(b=>b.onclick=()=>{
  selectedSlot=Number(b.dataset.slot);renderSlots(avail);});}
renderSlots(null);
// Signed agreement 2026-2027: VIEW-ONLY inside the site. No download link
// or affordance: the PDF is decoded into an embedded viewer with the PDF
// toolbar/navpanes hidden. (Honest limit: no web viewer can fully stop
// screenshots; Sally asked for no download, so none is offered.)
// The signer MUST open it here before typed agreement + signature count.
let agreementOpened=false;
async function openAgreement(){
 const viewer=$("agreementViewer"),frame=$("agreementFrame");
 viewer.classList.remove("hidden");
 if(!frame.src){try{const txt=await (await fetch(TERMS_PDF_B64_PATH)).text();
  const bin=atob(txt.replace(/\s/g,""));const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  frame.src=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}))
   +"#toolbar=0&navpanes=0&scrollbar=1";
 }catch{$("formMsg").innerHTML=`<div class="msg err">تعذّر فتح الاتفاقية. حاولوا مجددًا.</div>`;return;}}
 agreementOpened=true;$("termsAgreed").checked=true;
 $("agreementOpenedMsg").textContent=L("✓ فُتحت الاتفاقية — اقرأوها كاملة ثم اكتبوا الموافقة ووقّعوا بالأسفل.",
  "✓ Agreement opened — read it fully, then type your agreement and sign below.");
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
  if(signatureStrokes)$("signatureMsg").textContent=
   L("✓ تم رسم التوقيع","✓ Signature drawn");}));
$("clearSignatureBtn").onclick=()=>{ctx.clearRect(0,0,pad.width,pad.height);
 signatureStrokes=0;$("signatureMsg").textContent="";};
$("signatureDate").value=new Date().toISOString().slice(0,10);
function agreementInput(){return {
 agreementOpened,typedAgreement:$("typedAgreement").value,
 signerName:$("signerName").value,signerId:$("signerId").value,
 signerRelationship:$("signerRelationship").value,
 studentIsMinor:$("studentIsMinor").checked,
 signatureDate:$("signatureDate").value,
 signaturePngBase64:signatureStrokes?pad.toDataURL("image/png").split(",")[1]:"",
 signatureStrokes};}
function agreementRpcParams(a){return {
 p_typed_agreement:a.typedAgreement.trim(),p_signer_name:a.signerName.trim(),
 p_signer_id:a.signerId.trim(),p_signer_relationship:a.signerRelationship,
 p_student_is_minor:a.studentIsMinor,p_signature_date:a.signatureDate,
 p_signature_png_base64:a.signaturePngBase64,
 p_signature_strokes:a.signatureStrokes};}
const agreementErrMsg=errors=>errors.includes("agreementNotOpened")
 ?"يجب فتح الاتفاقية وقراءتها داخل الموقع أولًا — بدون ذلك لا يمكن التسجيل."
 :errors.includes("typedAgreement")
 ?"اكتبوا «أنا موافق» أو «אני מאשר/ת» للموافقة على الاتفاقية."
 :errors.includes("signature")
 ?"ارسموا توقيعكم في مربع التوقيع — بدون توقيع لا يمكن التسجيل."
 :errors.includes("minorNeedsParent")
 ?"الطالب تحت 18: يجب أن يوقّع أحد الوالدين أو الوصي."
 :"أكملوا بيانات الموقّع: الاسم ورقم الهوية والتاريخ والصفة.";
const sb=getSupabase();
if(!sb){$("setupWarn").classList.remove("hidden");$("submitBtn").disabled=true;}
else{sb.rpc("get_slot_availability").then(({data,error})=>{
 if(error){$("formMsg").innerHTML=`<div class="msg err">تعذّر تحميل المواعيد. حاولوا لاحقًا.</div>`;}
 else renderSlots(data);});}
// Approval-before-Bit: after registering, the student gets a private status
// link (registration id + one-time token; DB stores only the token hash).
// Bit is rendered ONLY when the token-verified status RPC says Sally
// approved (bit_allowed + canShowBit). No PII is returned by that RPC.
let statusRef=null;
const fmtDT=v=>new Date(v).toLocaleString(locale(),{dateStyle:"medium",timeStyle:"short"});
function statusUrl(reg){return `${location.origin}${location.pathname}?reg=${reg.registration_id}&token=${reg.status_token}#register`;}
async function checkStatus(ref){
 if(!sb||!ref)return;
 const {data,error}=await sb.rpc("get_registration_status",
  {p_registration_id:ref.registration_id,p_status_token:ref.status_token});
 const st=Array.isArray(data)?data[0]:data;
 const box=$("statusBox");box.classList.remove("hidden");
 if(error||!st){box.innerHTML=`<div class="msg err">تعذّر العثور على طلب التسجيل. تحققوا من الرابط الخاص بكم.</div>`;return;}
 statusRef=ref;
 const slot=`${L("الجمعة","Friday")} ${String(st.starts_at).slice(0,5)}–${String(st.ends_at).slice(0,5)}`;
 if(st.status==="pending_approval"){
  box.innerHTML=`<div class="msg warn"><strong>طلبكم بانتظار موافقة سالي.</strong><br>
   الموعد ${slot} محجوز مؤقتًا باسمكم حتى ${fmtDT(st.hold_expires_at)}.
   <strong>لا تدفعوا عبر Bit بعد</strong> — يظهر زر الدفع هنا فقط بعد موافقة سالي.
   احفظوا رابط المتابعة الخاص بكم وارجعوا إليه لاحقًا.</div>
   <button type="button" id="recheckBtn">تحديث الحالة</button>`;
 }else if(st.status==="approved_pending_payment"&&canShowBit(st)){
  const pay=paymentSummary(st.start_month);
  box.innerHTML=`<div class="msg ok"><strong>وافقت سالي على تسجيلكم ✓</strong><br>
   الموعد ${slot} محجوز لكم. ادفعوا أول دفعة <strong>450 شيكل عن شهر
   ${monthName(pay.firstDueMonth)}</strong> (شهر البدء) عبر Bit قبل
   ${fmtDT(st.payment_expires_at)}، واكتبوا اسم الطالب وموعد الجمعة في
   ملاحظة الدفع إن توفّرت. بعدها 450 شيكل في الأول من كل شهر تالٍ،
   ضمن التسجيل السنوي.</div>
   <a class="btn bit" target="_blank" rel="noopener"
     href="${window.SALLY_CONFIG.bitPaymentUrl}">الدفع عبر Bit — ‏450 شيكل</a>
   <button type="button" id="paidBtn">دفعت عبر Bit</button>
   <div id="paidMsg" aria-live="polite"></div>`;
  $("paidBtn").onclick=async()=>{
   const {error:e2}=await sb.rpc("mark_payment_submitted",
    {p_registration_id:ref.registration_id,p_status_token:ref.status_token});
   $("paidMsg").innerHTML=e2?`<div class="msg err">تعذّر تسجيل الدفع. حاولوا مجددًا.</div>`
    :`<div class="msg ok">شكرًا! أُبلغت سالي بالدفع وستؤكّد الاستلام وتثبيت التسجيل.</div>`;};
 }else if(st.status==="confirmed"){
  box.innerHTML=`<div class="msg ok"><strong>التسجيل مؤكد ✓</strong> موعدكم ${slot}،
   والرسوم 450 شيكل في الأول من كل شهر عبر Bit، ضمن التسجيل السنوي.</div>`;
 }else if(st.status==="rejected"){
  box.innerHTML=`<div class="msg err">لم تتم الموافقة على طلب التسجيل هذا، وتحرّر الموعد.
   للاستفسار تواصلوا مع سالي. لم يُطلب أي دفع.</div>`;
 }else{
  box.innerHTML=`<div class="msg err">انتهت مهلة هذا الطلب وتحرّر الموعد.
   يمكنكم إرسال طلب جديد من النموذج. لم يُطلب أي دفع.</div>`;}
 const rb=$("recheckBtn");if(rb)rb.onclick=()=>checkStatus(ref);
 box.scrollIntoView({behavior:"smooth"});}
const qs=new URLSearchParams(location.search);
if(sb&&qs.get("reg")&&qs.get("token"))
 checkStatus({registration_id:qs.get("reg"),status_token:qs.get("token")});
$("regForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!sb)return;
 const input={fullName:$("fullName").value,phone:$("phone").value,email:$("email").value,
  slotId:selectedSlot,startMonth:$("startMonth").value,consent:$("consent").checked,
  termsAgreed:agreementOpened,termsVersion:TERMS_VERSION,...agreementInput()};
 if(waitlistMode){
  const wv=validateWaitlist(input);
  if(!wv.ok){$("formMsg").innerHTML=`<div class="msg err">${agreementErrMsg(wv.errors)}</div>`;return;}
  $("submitBtn").disabled=true;
  const {data,error}=await sb.rpc("join_waitlist",{p_full_name:input.fullName.trim(),
   p_phone:input.phone.trim(),p_email:input.email.trim()||null,p_start_month:input.startMonth,
   p_terms_agreed:input.termsAgreed,p_terms_version:input.termsVersion,
   ...agreementRpcParams(input)});
  $("submitBtn").disabled=false;
  if(error){$("formMsg").innerHTML=`<div class="msg err">تعذّر الانضمام لقائمة الانتظار. حاولوا مجددًا.</div>`;return;}
  const row=Array.isArray(data)?data[0]:data;
  $("formMsg").innerHTML=`<div class="msg ok">تمت إضافتكم إلى قائمة الانتظار (الموقع ${row.position}). سنتواصل معكم عند توفّر موعد. لا دفع مطلوب الآن.</div>`;
  $("regForm").reset();return;}
 const v=validateRegistration(input);
 if(!v.ok){$("formMsg").innerHTML=`<div class="msg err">${v.errors.includes("terms")
   ?"يجب قراءة شروط ونظام التسجيل السنوي والموافقة عليه قبل التسجيل — لا يمكن حجز الموعد أو الدفع عبر Bit دون الموافقة."
   :"يرجى إكمال الحقول المطلوبة واختيار موعد واحد متاح."}</div>`;return;}
 $("submitBtn").disabled=true;$("formMsg").innerHTML=`<div class="msg warn">جارٍ تأكيد توفّر الموعد…</div>`;
 // Availability is confirmed by the DB hold BEFORE any Bit button is shown.
 const {data,error}=await sb.rpc("create_registration",{p_full_name:input.fullName.trim(),
  p_phone:input.phone.trim(),p_email:input.email.trim()||null,
  p_slot_id:input.slotId,p_start_month:input.startMonth,
  p_terms_agreed:input.termsAgreed,p_terms_version:input.termsVersion,
  ...agreementRpcParams(input)});
 if(error){$("submitBtn").disabled=false;
  $("formMsg").innerHTML=`<div class="msg err">${String(error.message).includes("terms_not_agreed")||String(error.message).includes("signature_required")
   ?"يجب فتح الاتفاقية وكتابة الموافقة والتوقيع قبل التسجيل — بدون توقيع لا يمكن التسجيل."
   :String(error.message).includes("slot_unavailable")
   ?"عذرًا، هذا الموعد لم يعد متاحًا. اختاروا من المواعيد المعروضة.":"حدث خطأ. تحققوا من البيانات وحاولوا مجددًا."}</div>`;
  const {data:avail}=await sb.rpc("get_slot_availability");if(avail)renderSlots(avail);return;}
 const reg=Array.isArray(data)?data[0]:data;
 // Sally must approve first: NO Bit button here, whatever the hold state.
 const slot=SLOTS.find(s=>s.id===input.slotId);
 $("regForm").classList.add("hidden");
 const box=$("statusBox");box.classList.remove("hidden");
 box.innerHTML=`<div class="msg ok"><strong>تم استلام طلب التسجيل ✓</strong><br>
  موعد الجمعة ${slot.start}–${slot.end} محجوز مؤقتًا باسم ${input.fullName.trim()}
  حتى ${fmtDT(reg.hold_expires_at)}، <strong>بانتظار موافقة سالي</strong>.
  لا تدفعوا عبر Bit بعد — بعد موافقة سالي يظهر زر الدفع في رابط المتابعة
  الخاص بكم، وتكون مهلة الدفع 24 ساعة من الموافقة.</div>
  <p><strong>رابط المتابعة الخاص بكم</strong> (احفظوه ولا تشاركوه):</p>
  <input readonly dir="ltr" value="${statusUrl(reg)}" onclick="this.select()">
  <button type="button" id="recheckBtn">تحديث الحالة</button>`;
 $("recheckBtn").onclick=()=>checkStatus(reg);
 box.scrollIntoView({behavior:"smooth"});
});

// Re-render dynamic booking text when the language toggles (site.js).
let lastAvail=null;const _renderSlots=renderSlots;
renderSlots=function(a){if(a!==undefined)lastAvail=a;_renderSlots(lastAvail);};
document.addEventListener("sally-lang",()=>{renderStartMonths();renderPaymentSummary();renderSlots(lastAvail);});
