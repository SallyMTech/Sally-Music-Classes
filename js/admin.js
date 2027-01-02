// Capture invite/recovery link params BEFORE the Supabase client consumes
// and clears the URL hash (detectSessionInUrl). Dashboard-sent recovery and
// invite emails redirect to the Site URL; index.html forwards the hash here.
const authHash=new URLSearchParams(location.hash.replace(/^#/,""));
const authQuery=new URLSearchParams(location.search);
const authLinkType=authHash.get("type")||authQuery.get("type")||"";
const authLinkError=authHash.get("error_description")||authQuery.get("error_description")||"";
let authLinkMode=["recovery","invite"].includes(authLinkType);
const $=id=>document.getElementById(id);window.__sallyAdminReady=true;
let sb=null;
const sbReady=import("./supabase-client.js").then(m=>{sb=m.getSupabase();return sb;}).catch(()=>null);
let regs=[],students=[],cache={payments:[],waitlist:[],progress:[]};
const lang=()=>["ar","en","he"].includes(document.documentElement.lang)?document.documentElement.lang:"ar";
const L=(ar,en,he)=>lang()==="he"?he:lang()==="en"?en:ar;
const locale=()=>lang()==="he"?"he-IL":lang();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Plain trilingual messages for known action error codes; unknown
// errors stay generic (no technical wording on the page).
function actionError(error){
 const m=String(error?.message||error||"");
 const known={
  bit_not_configured:L("احفظي رابط Bit الخاص أولًا من قسم «زر Bit الخاص» في الأعلى، ثم وافقي، وسيظهر الزر للطالب مباشرة.","Save your private Bit link first in the Private Bit button section above, then approve — the button then appears to the student right away.","שמרי תחילה את קישור ה-Bit הפרטי בחלק כפתור Bit פרטי למעלה, ואז אשרי — הכפתור יופיע לתלמיד/ה מיד."),
  invalid_bit_url:L("هذا الرابط غير صحيح. يرجى لصق رابط Bit الكامل الخاص بك.","That link is not valid — paste your full Bit link.","הקישור אינו תקין — הדביקי את קישור ה-Bit המלא שלך."),
  not_admin:L("هذا الحساب ليس حساب إدارة.","This account is not an admin account.","חשבון זה אינו חשבון ניהול."),
  forbidden:L("هذا الحساب ليس حساب إدارة.","This account is not an admin account.","חשבון זה אינו חשבון ניהול."),
  invalid_transition:L("تغيّرت حالة هذا الطلب من قبل. يرجى تحديث الصفحة لرؤية حالته الحالية.","This request has already changed state — refresh the page to see its current state.","מצב הבקשה כבר השתנה — רענני את העמוד כדי לראות את מצבה הנוכחי."),
  registration_not_found:L("لم نجد هذا الطلب. يرجى تحديث الصفحة.","We could not find this request — refresh the page.","לא מצאנו את הבקשה — רענני את העמוד."),
  registration_expired:L("انتهت مهلة هذا الطلب.","This request has expired.","הבקשה פגה."),
  slot_unavailable:L("هذا الموعد لم يعد متاحًا.","This time is no longer available.","המועד הזה כבר אינו זמין."),
  not_approved:L("لم تتم الموافقة على هذا الطالب بعد.","The student is not approved yet.","התלמיד/ה עדיין לא אושר/ה.")};
 for(const code of Object.keys(known))if(m.includes(code))return known[code];
 return L("حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.","Something went wrong. Please try again.","אירעה שגיאה. נסי שוב.");}
async function load(){
 // Partial failure: render every section that loaded, name the ones
 // that did not in plain words, and offer Refresh — never blank all.
 const settle=p=>p.then(r=>r).catch(error=>({data:null,error}));
 const [{data:r,error:e1},{data:p,error:e2},{data:st,error:e3},{data:pr,error:e4},{data:wl,error:e5}]=await Promise.all([
  settle(sb.from("registrations").select("*,students(full_name,phone,email),slots(starts_at,ends_at)").order("created_at",{ascending:false})),
  settle(sb.from("payments").select("*,registrations(start_month,students(full_name),slots(starts_at))").order("period_month",{ascending:false})),
  settle(sb.from("students").select("*").order("full_name")),
  settle(sb.from("progress_entries").select("*,students(full_name)").order("lesson_date",{ascending:false}).limit(50)),
  settle(sb.from("waitlist").select("*").order("created_at",{ascending:true}))]);
 const failed=[];
 const sectionError=(ar,en,he)=>L(ar,en,he);
 if(!e1){regs=r||[];renderRegs();}
 else{failed.push(sectionError("طلبات التسجيل","registration requests","בקשות ההרשמה"));
  $("regs").innerHTML=`<tr><td colspan="7">${L("تعذّر تحميل طلبات التسجيل.","We could not load the registration requests.","לא הצלחנו לטעון את בקשות ההרשמה.")}</td></tr>`;}
 if(!e3)students=st||[];else failed.push(sectionError("الطلاب","students","התלמידים"));
 cache={payments:e2?cache.payments:(p||[]),waitlist:e5?cache.waitlist:(wl||[]),progress:e4?cache.progress:(pr||[])};
 renderStats(cache.payments,cache.waitlist);
 if(!e2){
 $("payments").innerHTML=(p||[]).map(x=>`<tr><td>${esc(x.registrations?.students?.full_name||"")}<br><span class="small">${L("الجمعة","Friday","יום שישי")} ${esc(String(x.registrations?.slots?.starts_at||"").slice(0,5))}</span></td><td>${esc(x.period_month)}${x.period_month===x.registrations?.start_month?L(" (أول دفعة — شهر البدء)"," (first payment — start month)"," (תשלום ראשון — חודש ההתחלה)"):""}</td>
  <td>${esc(x.registrations?.start_month||"")}</td><td>${esc(x.amount_ils)} ₪</td>
  <td>${x.status==="received"?L("تم الاستلام ✓","Received ✓","התקבל ✓"):L("مستحقة","Due","לתשלום")}</td>
  <td>${x.status==="due"?`<button data-pay="${x.id}">${L("تأكيد استلام Bit","Confirm Bit receipt","אישור קבלת Bit")}</button>`:""}</td></tr>`).join("")
  ||`<tr><td colspan="6">${L("لا توجد دفعات بعد.","No payments yet.","אין תשלומים עדיין.")}</td></tr>`;
 document.querySelectorAll("[data-pay]").forEach(b=>b.onclick=async()=>{if(!confirm(L("تأكيد استلام دفعة Bit؟","Confirm Bit payment received?","לאשר קבלת תשלום Bit?")))return;
  const{error}=await sb.rpc("admin_mark_payment_received",{p_payment_id:b.dataset.pay});
  if(error)alert(actionError(error));load();});
 }else{failed.push(sectionError("الدفعات","payments","התשלומים"));
  $("payments").innerHTML=`<tr><td colspan="6">${L("تعذّر تحميل الدفعات.","We could not load the payments.","לא הצלחנו לטעון את התשלומים.")}</td></tr>`;}
 if(!e5){
 $("waitlist").innerHTML=(wl||[]).map((w,i)=>`<tr><td>${i+1}</td><td>${esc(w.full_name)}</td>
  <td dir="ltr">${esc(w.phone)}</td><td>${esc(w.preferred_start_month||"")}</td>
  <td>${w.terms_agreed_at?`${L("وقّع ✓","Signed ✓","חתום ✓")} ${esc(new Date(w.terms_agreed_at).toLocaleDateString(locale()))}<br><button data-wsig="${w.id}">${L("عرض التوقيع","View signature","הצגת חתימה")}</button>` :L("بانتظار التوقيع","Not signed ✗","לא חתום ✗")}</td><td>${{waiting:L("بانتظار مكان","Waiting for a place","ממתין/ה למקום"),offered:L("انفتح مكان","A place opened","התפנה מקום"),removed:L("انشال","Removed","הוסר")}[w.status]||L("بانتظار مكان","Waiting for a place","ממתין/ה למקום")}</td></tr>`).join("")
  ||`<tr><td colspan="6">${L("قائمة الانتظار فارغة.","Waitlist is empty.","רשימת ההמתנה ריקה.")}</td></tr>`;
 }else{failed.push(sectionError("قائمة الانتظار","the waitlist","רשימת ההמתנה"));
  $("waitlist").innerHTML=`<tr><td colspan="6">${L("تعذّر تحميل قائمة الانتظار.","We could not load the waitlist.","לא הצלחנו לטעון את רשימת ההמתנה.")}</td></tr>`;}
 if(!e3&&!e4){
 $("progStudent").innerHTML=students.map(s=>`<option value="${s.id}">${esc(s.full_name)}</option>`).join("");
 $("progList").innerHTML=(pr||[]).length?(pr||[]).map(x=>`<div class="card"><strong>${esc(x.students?.full_name)}</strong>
  · ${esc(x.lesson_date)} ${x.focus?"· "+esc(x.focus):""}<p>${esc(x.notes)}</p>
  ${x.practice_goal?`<p class="small">${L("هدف التمرين: ","Practice goal: ","יעד אימון: ")}${esc(x.practice_goal)}</p>`:""}</div>`).join(""):`<p class="small">${L("لا توجد ملاحظات تقدّم بعد.","No progress notes yet.","אין הערות התקדמות עדיין.")}</p>`;
 }else{if(e4)failed.push(sectionError("ملاحظات التقدّم","progress notes","הערות ההתקדמות"));
  $("progList").innerHTML=`<p class="small">${L("تعذّر تحميل ملاحظات التقدّم.","We could not load the progress notes.","לא הצלחנו לטעון את הערות ההתקדמות.")}</p>`;}
 $("dashMsg").innerHTML=failed.length
  ?`<div class="msg err">${L("تعذّر تحميل: ","We could not load: ","לא הצלחנו לטעון: ")}${esc(failed.join(L("، ",", ","، ")))}. ${L("بقية الأقسام ظاهرة في الأسفل.","The other sections are shown below.","שאר החלקים מופיעים למטה.")} <button type="button" id="dashRefresh">${L("تحديث","Refresh","רענון")}</button></div>`
  :"";
 const refreshBtn=$("dashRefresh");if(refreshBtn)refreshBtn.onclick=load;}
function renderRegs(){
 const q=$("search").value.trim();
 const rows=regs.filter(r=>!q||JSON.stringify(r.students).includes(q));
 $("regs").innerHTML=rows.map(r=>`<tr><td>${esc(r.students?.full_name)}</td><td dir="ltr">${esc(r.students?.phone)}</td>
  <td>${L("الجمعة","Friday","יום שישי")} ${esc(String(r.slots?.starts_at).slice(0,5))}–${esc(String(r.slots?.ends_at).slice(0,5))}</td>
  <td>${esc(r.start_month)}</td>
  <td>${r.terms_agreed_at?`${L("وقّع ✓","Signed ✓","חתום ✓")}<br><span class="small">${esc(new Date(r.terms_agreed_at).toLocaleString(locale()))}</span><br><button data-sig="${r.id}">${L("عرض التوقيع والاتفاقية","View signature and agreement","הצגת חתימה והסכם")}</button>` :L("بانتظار التوقيع","Not signed ✗","לא חתום ✗")}</td>
  <td>${{pending_approval:L("بانتظار موافقتك ⏳","Awaiting your approval ⏳","ממתין לאישורך ⏳"),approved_pending_payment:L("تمت الموافقة — بانتظار دفع Bit","Approved — awaiting Bit payment","אושר — ממתין לתשלום Bit"),confirmed:L("مؤكد ✓","Confirmed ✓","מאושר ✓"),rejected:L("مرفوض","Rejected","נדחה"),cancelled:L("ملغي","Cancelled","בוטל"),expired:L("منتهي","Expired","פג")}[r.status]||L("قيد المعالجة","In progress","בטיפול")}
  <br><span class="small">${r.status==="pending_approval"?`${L("مهلة الموافقة حتى ","Approval deadline ","מועד אחרון לאישור ")}${esc(new Date(r.hold_expires_at).toLocaleString(locale()))}`:""}
  ${r.status==="approved_pending_payment"?`${L("مهلة الدفع حتى ","Payment deadline ","מועד אחרון לתשלום ")}${esc(new Date(r.payment_expires_at).toLocaleString(locale()))}${r.payment_submitted_at?"<br>"+L("أبلغ الطالب أنه أتمّ الدفع ✓","Student reported paying ✓","התלמיד/ה דיווח/ה ששילם/ה ✓"):""}`:""}</span></td>
  <td class="row">${r.status==="pending_approval"?`<button data-approve="${r.id}">${L("موافقة — فتح دفع Bit","Approve — open Bit payment","אישור — פתיחת תשלום Bit")}</button><button data-reject="${r.id}">${L("عدم الموافقة وإتاحة الموعد","Reject and release time","דחייה ושחרור המועד")}</button>`:""}
  ${r.status==="approved_pending_payment"?`<button data-confirm="${r.id}">${L("تأكيد استلام Bit وتثبيت التسجيل","Confirm Bit receipt and finalise registration","אישור קבלת Bit והשלמת ההרשמה")}</button>`:""}
  ${["pending_approval","approved_pending_payment","confirmed"].includes(r.status)?`<button data-cancel="${r.id}">${L("إلغاء التسجيل وإتاحة الموعد","Cancel and release time","ביטול ושחרור המועד")}</button>`:""}</td></tr>`).join("")
  ||`<tr><td colspan="7">${L("لا توجد تسجيلات بعد.","No registrations yet.","אין הרשמות עדיין.")}</td></tr>`;
 document.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{
  if(!confirm(L("هل توافقين على الطالب وتفتحين له دفع Bit لمدة 24 ساعة؟","Approve the student and open Bit payment for 24 hours?","לאשר את התלמיד/ה ולפתוח תשלום Bit ל-24 שעות?")))return;
  b.disabled=true;const{error}=await sb.rpc("admin_approve_registration",{p_registration_id:b.dataset.approve});
  if(error)alert(actionError(error));load();});
 document.querySelectorAll("[data-reject]").forEach(b=>b.onclick=async()=>{
  if(!confirm(L("هل تريدين عدم الموافقة على الطلب وإتاحة الموعد من جديد؟ لن يظهر للطالب أي دفع.","Reject the request and release the time? No payment will be shown to the student.","לדחות את הבקשה ולשחרר את המועד? לא יוצג לתלמיד/ה כל תשלום.")))return;
  b.disabled=true;const{error}=await sb.rpc("admin_reject_registration",{p_registration_id:b.dataset.reject});
  if(error)alert(actionError(error));load();});
 document.querySelectorAll("[data-confirm]").forEach(b=>b.onclick=async()=>{
  if(!confirm(L("هل تؤكدين استلام دفعة Bit وتثبيت التسجيل؟","Confirm Bit receipt and finalise registration?","לאשר קבלת Bit ולסיים את ההרשמה?")))return;
  b.disabled=true;
  const{error}=await sb.rpc("admin_confirm_registration",{p_registration_id:b.dataset.confirm});
  if(error)alert(actionError(error));load();});
 document.querySelectorAll("[data-cancel]").forEach(b=>b.onclick=async()=>{
  if(!confirm(L("هل تريدين إلغاء التسجيل وإتاحة الموعد من جديد؟","Cancel the registration and release the time?","לבטל את ההרשמה ולשחרר את המועד?")))return;
  b.disabled=true;const{error}=await sb.rpc("admin_cancel_registration",{p_registration_id:b.dataset.cancel});
  if(error)alert(actionError(error));load();});}
$("search").addEventListener("input",renderRegs);
function showSetPassword(){
 $("loginCard").classList.add("hidden");
 $("setPasswordCard").classList.remove("hidden");
 $("newPassword").focus();}
sbReady.then(()=>{if(!sb){$("setupWarn").classList.remove("hidden");$("loginMsg").innerHTML=`<div class="msg err">${L("تعذّر تحميل صفحة الإدارة. يرجى تحديث الصفحة والمحاولة مرة أخرى.","Could not load the admin page. Refresh and try again.","לא ניתן היה לטעון את עמוד הניהול. רענני ונסי שוב.")}</div>`;return;}
if(authLinkMode)showSetPassword();
if(authLinkError&&!authLinkMode){
 $("loginMsg").innerHTML=`<div class="msg err">${L("انتهت صلاحية هذا الرابط أو أنه غير صحيح. يرجى طلب رابط جديد والمحاولة مرة أخرى.","This link has expired or is invalid — request a new link and try again.","הקישור פג או אינו תקין — בקשי קישור חדש ונסי שוב.")}</div>`;}
sb.auth.onAuthStateChange(event=>{
 if(event==="PASSWORD_RECOVERY"){authLinkMode=true;showSetPassword();}});
if(!authLinkMode)show();});
$("changePasswordBtn").onclick=()=>{showSetPassword();
 $("setPasswordCard").scrollIntoView({behavior:"smooth"});};
$("setPasswordForm").addEventListener("submit",async e=>{e.preventDefault();await sbReady;if(!sb)return;
 const pw=$("newPassword").value;
 if(pw!==$("confirmPassword").value){
  $("setPasswordMsg").innerHTML=`<div class="msg err">${L("كلمتا المرور غير متطابقتين. يرجى التحقق منهما.","The passwords do not match.","הסיסמאות אינן תואמות.")}</div>`;return;}
 const{data:{session}}=await sb.auth.getSession();
 if(!session){
  $("setPasswordMsg").innerHTML=`<div class="msg err">${L("انتهت صلاحية هذا الرابط أو أنه غير صحيح. يرجى طلب رابط استعادة جديد والمحاولة مرة أخرى.","This link has expired or is invalid — request a new recovery link and try again.","הקישור פג או אינו תקין — בקשי קישור שחזור חדש ונסי שוב.")}</div>`;return;}
 const{error}=await sb.auth.updateUser({password:pw});
 if(error){
  $("setPasswordMsg").innerHTML=`<div class="msg err">${L("تعذّر حفظ كلمة المرور. يرجى المحاولة مرة أخرى.","We could not save the password. Please try again.","לא הצלחנו לשמור את הסיסמה. נסי שוב.")}</div>`;return;}
 e.target.reset();authLinkMode=false;
 history.replaceState(null,"",location.pathname);
 $("setPasswordCard").classList.add("hidden");
 $("loginMsg").innerHTML=`<div class="msg ok">${L("تم حفظ كلمة المرور بنجاح ✓","Password saved ✓","הסיסמה נשמרה ✓")}</div>`;
 show();});
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();await sbReady;if(!sb)return;
 const{error}=await sb.auth.signInWithPassword({email:$("email").value,password:$("password").value});
 if(error){$("loginMsg").innerHTML=`<div class="msg err">${L("بيانات الدخول غير صحيحة. يرجى التحقق منها والمحاولة مرة أخرى.","Incorrect login details.","פרטי ההתחברות שגויים.")}</div>`;return;}show();});
async function show(){await sbReady;if(!sb)return;const{data:{user}}=await sb.auth.getUser();if(!user)return;
 const{data:prof}=await sb.from("profiles").select("role").eq("id",user.id).single();
 if(prof?.role!=="admin"){$("loginMsg").innerHTML=`<div class="msg err">${L("هذا الحساب ليس حساب إدارة.","This account is not an admin account.","חשבון זה אינו חשבון ניהול.")}</div>`;
  await sb.auth.signOut();return;}
 $("loginCard").classList.add("hidden");
 ["dash","bitCard","sigCard","waitCard","payCard","progCard"].forEach(id=>$(id).classList.remove("hidden"));load();loadBitStatus();startRealtime();}
$("logout").onclick=async()=>{await sb.auth.signOut();location.reload();};
$("refresh").onclick=load;
$("progForm").addEventListener("submit",async e=>{e.preventDefault();
 const{error}=await sb.from("progress_entries").insert({student_id:$("progStudent").value,
  lesson_date:$("progDate").value,focus:$("progFocus").value||null,
  notes:$("progNotes").value,practice_goal:$("progGoal").value||null});
 if(error)alert(actionError(error));else{e.target.reset();load();}});

function renderStats(payments,waitlist){
 const pending=regs.filter(r=>r.status==="pending_approval").length;
 const awaiting=regs.filter(r=>r.status==="approved_pending_payment").length;
 const confirmed=regs.filter(r=>r.status==="confirmed").length;
 const due=payments.filter(p=>p.status==="due").length;
 $("stats").innerHTML=
  `<span class="card">${L("بانتظار موافقتك: ","Awaiting your approval: ","ממתין לאישורך: ")}<strong>${pending}</strong></span>`+
  `<span class="card">${L("بانتظار دفع Bit: ","Awaiting Bit payment: ","ממתין לתשלום Bit: ")}<strong>${awaiting}</strong></span>`+
  `<span class="card">${L("تسجيلات مؤكدة: ","Confirmed registrations: ","הרשמות מאושרות: ")}<strong>${confirmed}</strong></span>`+
  `<span class="card">${L("دفعات مستحقة: ","Payments due: ","תשלומים לתשלום: ")}<strong>${due}</strong></span>`+
  `<span class="card">${L("قائمة الانتظار: ","Waitlist: ","רשימת המתנה: ")}<strong>${waitlist.length}</strong></span>`;
}

// Admin-only signed agreement viewer (RPC checks is_admin; RLS admin-only).
async function viewSignature(params){
 const{data,error}=await sb.rpc("admin_get_agreement_signature",params);
 const row=Array.isArray(data)?data[0]:data;
 $("sigCard").classList.remove("hidden");
 if(error||!row){$("sigView").innerHTML=`<div class="msg err">${L("لم نجد توقيعًا مسجلًا لهذا الطلب.","No recorded signature found.","לא נמצאה חתימה רשומה.")}</div>`;return;}
 $("sigView").innerHTML=`<p><strong>${esc(row.typed_agreement)}</strong> — ${esc(row.signer_name)}
  (${{self:L("الطالب/ة","Student","תלמיד/ה"),parent:L("أحد الوالدين","Parent","הורה"),guardian:L("الوصي/ة","Guardian","אפוטרופוס")}[row.signer_relationship]||esc(row.signer_relationship)})
  ${row.student_is_minor?"· "+L("الطالب دون 18 عامًا","Student under 18","תלמיד/ה מתחת לגיל 18"):""}<br>
  <span class="small">${L("هوية الموقّع: ","Signer ID: ","תעודת זהות של החותם/ת: ")}${esc(row.signer_id_number)} · ${L("تاريخ التوقيع: ","Signature date: ","תאריך החתימה: ")}${esc(row.signature_date)}
  · ${L("سُجّل: ","Recorded: ","נרשם: ")}${esc(new Date(row.signed_at).toLocaleString(locale()))}<br>
  ${L("شهر البدء: ","Start month: ","חודש התחלה: ")}${esc(row.start_month||"")} · ${esc(row.months_count||"")} ${L("أشهر حتى يونيو 2027","months through June 2027","חודשים עד יוני 2027")} · ${L("المجموع: ","Total: ","סך הכול: ")}${esc(row.total_tuition_ils||"")} ${L("شيكل","ILS","₪")} · ${L("الدروس: ","Lessons: ","שיעורים: ")}${esc(row.lessons_entitlement||"")}</span></p>
  ${row.agreement_fields?`<dl class="agreement-fields">${Object.entries(row.agreement_fields).filter(([,v])=>v!==""&&v!==null&&v!==undefined).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(typeof v==="object"?JSON.stringify(v):v)}</dd>`).join("")}</dl>`:""}
  <img class="sig-img" alt="${L("توقيع الموقّع","Signer signature","חתימת החותם/ת")}" src="data:image/png;base64,${row.signature_png_base64}">`;
 $("sigCard").scrollIntoView({behavior:"smooth"});}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-sig],[data-wsig]");if(!b)return;
 viewSignature(b.dataset.sig?{p_registration_id:b.dataset.sig}
   :{p_waitlist_id:b.dataset.wsig});});

document.addEventListener("sally-lang",()=>{if(sb&&!$("dash").classList.contains("hidden"))load();});


// Private Bit button settings: Sally pastes her Bit link once; it is stored
// only in the DB (migration 009) and never shown back in full here.
async function loadBitStatus(){
 const{data,error}=await sb.rpc("admin_bit_payment_status");
 const row=Array.isArray(data)?data[0]:data;
 $("bitStatus").innerHTML=error?`<div class="msg err">${L("تعذّر فحص رابط Bit. يرجى تحديث الصفحة والمحاولة مرة أخرى.","We could not check the Bit link. Refresh the page and try again.","לא הצלחנו לבדוק את קישור ה-Bit. רענני את העמוד ונסי שוב.")}</div>`
  :row?.configured?`<div class="msg ok">${L("رابط Bit محفوظ ✓ ولن يظهر للطالب إلا بعد موافقتك.","Bit link saved ✓ It is shown to a student only after your approval.","קישור Bit שמור ✓ הוא מוצג לתלמיד/ה רק לאחר אישורך.")}</div>`
  :`<div class="msg warn">${L("لا يوجد رابط Bit محفوظ بعد. يرجى حفظه قبل الموافقة على أي طالب.","No Bit link saved yet — save it before approving any student.","עדיין לא נשמר קישור Bit — שמרי אותו לפני אישור כל תלמיד/ה.")}</div>`;}
$("bitForm").addEventListener("submit",async e=>{e.preventDefault();
 const{error}=await sb.rpc("admin_set_bit_payment_url",{p_url:$("bitUrl").value.trim()});
 if(error){$("bitStatus").innerHTML=`<div class="msg err">${String(error.message).includes("invalid_bit_url")
  ?L("هذا الرابط غير صحيح. يرجى لصق رابط Bit الكامل الخاص بك.","That link is not valid — paste your full Bit link.","הקישור אינו תקין — הדביקי את קישור ה-Bit המלא שלך."):L("تعذّر حفظ الرابط. يرجى المحاولة مرة أخرى.","We could not save the link. Please try again.","לא הצלחנו לשמור את הקישור. נסי שוב.")}</div>`;return;}
 $("bitUrl").value="";loadBitStatus();});

// Instant alerts while the admin page is open: Supabase Realtime (RLS still
// applies) reloads the list and, with Sally's permission, notifies her.
let realtimeStarted=false;
function startRealtime(){
 if(realtimeStarted||!sb.channel)return;realtimeStarted=true;
 sb.channel("sally-registrations")
  .on("postgres_changes",{event:"INSERT",schema:"public",table:"registrations"},()=>{
    load();
    if("Notification" in window&&Notification.permission==="granted")
      new Notification("Sally Music Classes",{body:L("طلب تسجيل جديد بانتظار موافقتك","A new registration request is awaiting your approval","בקשת הרשמה חדשה ממתינה לאישורך")});
  })
  .on("postgres_changes",{event:"UPDATE",schema:"public",table:"registrations"},()=>load())
  .subscribe();}
$("alertsBtn").onclick=async()=>{
 if(!("Notification" in window)){$("alertsMsg").innerHTML=`<div class="msg warn">${L("التنبيهات غير متاحة هنا، وستظهر الطلبات الجديدة في هذه الصفحة.","Alerts do not work here — requests appear on this page.","ההתראות לא עובדות כאן — בקשות מופיעות בעמוד הזה.")}</div>`;return;}
 const perm=await Notification.requestPermission();
 $("alertsMsg").innerHTML=perm==="granted"
  ?`<div class="msg ok">${L("التنبيهات مفعّلة ✓","Alerts enabled ✓","ההתראות הופעלו ✓")}</div>`
  :`<div class="msg warn">${L("لم يتم تفعيل التنبيهات، وستظهر الطلبات الجديدة في هذه الصفحة.","Alerts not enabled — requests appear on this page.","ההתראות לא הופעלו — בקשות מופיעות בעמוד הזה.")}</div>`;};
