import {getSupabase} from "./supabase-client.js";
import {SLOTS,nextStartMonths,validateRegistration,canShowBit} from "./logic.mjs";
const $=id=>document.getElementById(id);let selectedSlot=null;
$("startMonth").innerHTML=nextStartMonths().map(v=>{
 const d=new Date(v+"T12:00:00");return `<option value="${v}">${d.toLocaleDateString("ar",{month:"long",year:"numeric"})}</option>`}).join("");
let waitlistMode=false;
function renderSlots(avail){
 // DB returns ONLY earliest two bookable slots (contiguous filling), or a
 // waitlist flag when all five are full. Full Friday table is never shown.
 if(avail?.some(x=>x.waitlist_open)){waitlistMode=true;selectedSlot=null;
  $("slots").innerHTML=`<div class="msg warn">جميع مواعيد الجمعة محجوزة حاليًا.
   املأوا بياناتكم للانضمام إلى قائمة الانتظار — لا يُطلب أي دفع عبر Bit لقائمة الانتظار.</div>`;
  $("submitBtn").textContent="الانضمام إلى قائمة الانتظار";return;}
 waitlistMode=false;$("submitBtn").textContent="تأكيد توفّر الموعد وحجزه";
 const visible=avail?avail.filter(x=>x.available):SLOTS.slice(0,2).map(s=>({slot_id:s.id,starts_at:s.start,ends_at:s.end}));
 $("slots").innerHTML=visible.map(a=>{const s=SLOTS.find(x=>x.id===a.slot_id);
  return `<button type="button" class="slot" role="radio" aria-checked="${selectedSlot===s.id}"
   data-slot="${s.id}">الجمعة<br><strong>${s.start}–${s.end}</strong><br>
   <span class="small">متاح</span></button>`}).join("");
 document.querySelectorAll(".slot").forEach(b=>b.onclick=()=>{
  selectedSlot=Number(b.dataset.slot);renderSlots(avail);});}
renderSlots(null);
const sb=getSupabase();
if(!sb){$("setupWarn").classList.remove("hidden");$("submitBtn").disabled=true;}
else{sb.rpc("get_slot_availability").then(({data,error})=>{
 if(error){$("formMsg").innerHTML=`<div class="msg err">تعذّر تحميل المواعيد. حاولوا لاحقًا.</div>`;}
 else renderSlots(data);});}
$("regForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!sb)return;
 const input={fullName:$("fullName").value,phone:$("phone").value,email:$("email").value,
  slotId:selectedSlot,startMonth:$("startMonth").value,consent:$("consent").checked};
 if(waitlistMode){
  if(input.fullName.trim().length<2||!input.phone.trim()||!input.consent){
   $("formMsg").innerHTML=`<div class="msg err">يرجى إكمال الاسم والهاتف والموافقة.</div>`;return;}
  $("submitBtn").disabled=true;
  const {data,error}=await sb.rpc("join_waitlist",{p_full_name:input.fullName.trim(),
   p_phone:input.phone.trim(),p_email:input.email.trim()||null,p_start_month:input.startMonth});
  $("submitBtn").disabled=false;
  if(error){$("formMsg").innerHTML=`<div class="msg err">تعذّر الانضمام لقائمة الانتظار. حاولوا مجددًا.</div>`;return;}
  const row=Array.isArray(data)?data[0]:data;
  $("formMsg").innerHTML=`<div class="msg ok">تمت إضافتكم إلى قائمة الانتظار (الموقع ${row.position}). سنتواصل معكم عند توفّر موعد. لا دفع مطلوب الآن.</div>`;
  $("regForm").reset();return;}
 const v=validateRegistration(input);
 if(!v.ok){$("formMsg").innerHTML=`<div class="msg err">يرجى إكمال الحقول المطلوبة واختيار موعد واحد متاح.</div>`;return;}
 $("submitBtn").disabled=true;$("formMsg").innerHTML=`<div class="msg warn">جارٍ تأكيد توفّر الموعد…</div>`;
 // Availability is confirmed by the DB hold BEFORE any Bit button is shown.
 const {data,error}=await sb.rpc("create_registration",{p_full_name:input.fullName.trim(),
  p_phone:input.phone.trim(),p_email:input.email.trim()||null,
  p_slot_id:input.slotId,p_start_month:input.startMonth});
 if(error){$("submitBtn").disabled=false;
  $("formMsg").innerHTML=`<div class="msg err">${String(error.message).includes("slot_unavailable")
   ?"عذرًا، هذا الموعد لم يعد متاحًا. اختاروا من المواعيد المعروضة.":"حدث خطأ. تحققوا من البيانات وحاولوا مجددًا."}</div>`;
  const {data:avail}=await sb.rpc("get_slot_availability");if(avail)renderSlots(avail);return;}
 const reg=Array.isArray(data)?data[0]:data;
 if(canShowBit(reg)){
  const slot=SLOTS.find(s=>s.id===input.slotId);
  $("holdMsg").textContent=`تم تأكيد توفّر موعد الجمعة ${slot.start}–${slot.end} وحجزه مؤقتًا باسم ${input.fullName.trim()} حتى ${new Date(reg.hold_expires_at).toLocaleTimeString("ar")}.`;
  $("bitBtn").href=window.SALLY_CONFIG.bitPaymentUrl;
  $("paymentBox").classList.remove("hidden");$("regForm").classList.add("hidden");
  $("paymentBox").scrollIntoView({behavior:"smooth"});}
});
