import {getSupabase} from "./supabase-client.js";
const $=id=>document.getElementById(id);const sb=getSupabase();
let regs=[],students=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
if(!sb)$("setupWarn").classList.remove("hidden");
async function load(){
 const [{data:r,error:e1},{data:p},{data:st},{data:pr},{data:wl}]=await Promise.all([
  sb.from("registrations").select("*,students(full_name,phone,email),slots(starts_at,ends_at)").order("created_at",{ascending:false}),
  sb.from("payments").select("*,registrations(start_month)").order("period_month",{ascending:false}),
  sb.from("students").select("*").order("full_name"),
  sb.from("progress_entries").select("*,students(full_name)").order("lesson_date",{ascending:false}).limit(50),
  sb.from("waitlist").select("*").order("created_at",{ascending:true})]);
 if(e1){$("dashMsg").innerHTML=`<div class="msg err">لا صلاحية أو خطأ: ${esc(e1.message)}</div>`;return;}
 regs=r||[];students=st||[];renderRegs();renderStats(p||[],wl||[]);
 $("payments").innerHTML=(p||[]).map(x=>`<tr><td>${esc(x.period_month)}${x.period_month===x.registrations?.start_month?" (أول دفعة — شهر البدء)":""}</td>
  <td>${esc(x.registrations?.start_month||"")}</td><td>${x.amount_ils} ₪</td>
  <td>${x.status==="received"?"تم الاستلام ✓":"مستحقة"}</td>
  <td>${x.status==="due"?`<button data-pay="${x.id}">تأكيد استلام Bit</button>`:""}</td></tr>`).join("")
  ||`<tr><td colspan="5">لا دفعات بعد.</td></tr>`;
 document.querySelectorAll("[data-pay]").forEach(b=>b.onclick=async()=>{
  const{error}=await sb.rpc("admin_mark_payment_received",{p_payment_id:b.dataset.pay});
  if(error)alert(error.message);load();});
 $("waitlist").innerHTML=(wl||[]).map((w,i)=>`<tr><td>${i+1}</td><td>${esc(w.full_name)}</td>
  <td dir="ltr">${esc(w.phone)}</td><td>${esc(w.preferred_start_month||"")}</td>
  <td>${w.terms_agreed_at?`وافق ✓ ${esc(new Date(w.terms_agreed_at).toLocaleDateString("ar"))}`:"لم يوافق ✗"}</td><td>${esc(w.status)}</td></tr>`).join("")
  ||`<tr><td colspan="6">قائمة الانتظار فارغة.</td></tr>`;
 $("progStudent").innerHTML=students.map(s=>`<option value="${s.id}">${esc(s.full_name)}</option>`).join("");
 $("progList").innerHTML=(pr||[]).length?(pr||[]).map(x=>`<div class="card"><strong>${esc(x.students?.full_name)}</strong>
  · ${esc(x.lesson_date)} ${x.focus?"· "+esc(x.focus):""}<p>${esc(x.notes)}</p>
  ${x.practice_goal?`<p class="small">هدف التمرين: ${esc(x.practice_goal)}</p>`:""}</div>`).join(""):`<p class="small">لا ملاحظات تقدّم بعد.</p>`;}
function renderRegs(){
 const q=$("search").value.trim();
 const rows=regs.filter(r=>!q||JSON.stringify(r.students).includes(q));
 $("regs").innerHTML=rows.map(r=>`<tr><td>${esc(r.students?.full_name)}</td><td dir="ltr">${esc(r.students?.phone)}</td>
  <td>الجمعة ${esc(String(r.slots?.starts_at).slice(0,5))}–${esc(String(r.slots?.ends_at).slice(0,5))}</td>
  <td>${esc(r.start_month)}</td>
  <td>${r.terms_agreed_at?`وافق ✓<br><span class="small">${esc(new Date(r.terms_agreed_at).toLocaleString("ar"))}<br>${esc(r.terms_version||"")}</span>`:"لم يوافق ✗"}</td>
  <td>${{pending_approval:"بانتظار موافقتك ⏳",approved_pending_payment:"وافقتِ — بانتظار دفع Bit",confirmed:"مؤكد ✓",rejected:"مرفوض",cancelled:"ملغي",expired:"منتهي"}[r.status]||esc(r.status)}
  <br><span class="small">${r.status==="pending_approval"?`مهلة الموافقة حتى ${esc(new Date(r.hold_expires_at).toLocaleString("ar"))}`:""}
  ${r.status==="approved_pending_payment"?`مهلة الدفع حتى ${esc(new Date(r.payment_expires_at).toLocaleString("ar"))}${r.payment_submitted_at?"<br>الطالب أبلغ أنه دفع ✓":""}`:""}</span></td>
  <td class="row">${r.status==="pending_approval"?`<button data-approve="${r.id}">موافقة — فتح دفع Bit</button><button data-reject="${r.id}">رفض وتحرير الموعد</button>`:""}
  ${r.status==="approved_pending_payment"?`<button data-confirm="${r.id}">تأكيد استلام Bit وتثبيت التسجيل</button>`:""}
  ${["pending_approval","approved_pending_payment","confirmed"].includes(r.status)?`<button data-cancel="${r.id}">إلغاء وتحرير الموعد</button>`:""}</td></tr>`).join("")
  ||`<tr><td colspan="7">لا تسجيلات بعد.</td></tr>`;
 document.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{
  if(!confirm("الموافقة على الطالب وفتح دفع Bit له لمدة 24 ساعة؟"))return;
  const{error}=await sb.rpc("admin_approve_registration",{p_registration_id:b.dataset.approve});
  if(error)alert(error.message);load();});
 document.querySelectorAll("[data-reject]").forEach(b=>b.onclick=async()=>{
  if(!confirm("رفض الطلب وتحرير الموعد؟ لن يظهر للطالب أي دفع."))return;
  const{error}=await sb.rpc("admin_reject_registration",{p_registration_id:b.dataset.reject});
  if(error)alert(error.message);load();});
 document.querySelectorAll("[data-confirm]").forEach(b=>b.onclick=async()=>{
  const{error}=await sb.rpc("admin_confirm_registration",{p_registration_id:b.dataset.confirm});
  if(error)alert(error.message);load();});
 document.querySelectorAll("[data-cancel]").forEach(b=>b.onclick=async()=>{
  if(!confirm("إلغاء التسجيل وتحرير الموعد؟"))return;
  const{error}=await sb.rpc("admin_cancel_registration",{p_registration_id:b.dataset.cancel});
  if(error)alert(error.message);load();});}
$("search").addEventListener("input",renderRegs);
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!sb)return;
 const{error}=await sb.auth.signInWithPassword({email:$("email").value,password:$("password").value});
 if(error){$("loginMsg").innerHTML=`<div class="msg err">بيانات الدخول غير صحيحة.</div>`;return;}show();});
async function show(){const{data:{user}}=await sb.auth.getUser();if(!user)return;
 const{data:prof}=await sb.from("profiles").select("role").eq("id",user.id).single();
 if(prof?.role!=="admin"){$("loginMsg").innerHTML=`<div class="msg err">هذا الحساب ليس حساب إدارة.</div>`;
  await sb.auth.signOut();return;}
 $("loginCard").classList.add("hidden");
 ["dash","waitCard","payCard","progCard"].forEach(id=>$(id).classList.remove("hidden"));load();}
$("logout").onclick=async()=>{await sb.auth.signOut();location.reload();};
$("refresh").onclick=load;
$("progForm").addEventListener("submit",async e=>{e.preventDefault();
 const{error}=await sb.from("progress_entries").insert({student_id:$("progStudent").value,
  lesson_date:$("progDate").value,focus:$("progFocus").value||null,
  notes:$("progNotes").value,practice_goal:$("progGoal").value||null});
 if(error)alert(error.message);else{e.target.reset();load();}});
if(sb)show();

function renderStats(payments,waitlist){
 const pending=regs.filter(r=>r.status==="pending_approval").length;
 const awaiting=regs.filter(r=>r.status==="approved_pending_payment").length;
 const confirmed=regs.filter(r=>r.status==="confirmed").length;
 const due=payments.filter(p=>p.status==="due").length;
 $("stats").innerHTML=
  `<span class="card">بانتظار موافقتك: <strong>${pending}</strong></span>`+
  `<span class="card">بانتظار دفع Bit: <strong>${awaiting}</strong></span>`+
  `<span class="card">تسجيلات مؤكدة: <strong>${confirmed}</strong></span>`+
  `<span class="card">دفعات مستحقة: <strong>${due}</strong></span>`+
  `<span class="card">قائمة الانتظار: <strong>${waitlist.length}</strong></span>`;
}
