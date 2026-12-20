export const SLOTS=[
 {id:1,start:"11:45",end:"12:30"},{id:2,start:"12:30",end:"13:15"},
 {id:3,start:"13:15",end:"14:00"},{id:4,start:"14:00",end:"14:45"},
 {id:5,start:"14:45",end:"15:30"}];
export const MONTHLY_PRICE_ILS=450;
export const REGISTRATION_TERM="annual"; // التسجيل سنوي
export const TERMS_VERSION="sally-music-agreement-2026-2027-v1";
export const TERMS_SHA256="f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6";
export const TERMS_PDF_PATH="assets/Sally_Music_Classes.pdf";
export const TERMS_PDF_B64_PATH="assets/Sally_Music_Classes.pdf.b64";

// Signed agreement (Sally 2026-12-20, 2026-2027 agreement): view-only in
// site, signer must OPEN it, type אני מאשר/ת (or أنا موافق), give signer
// name/ID/date (parent/guardian if student under 18) and DRAW a signature.
// No typed agreement + signature -> no registration, enforced here + DB.
export const TYPED_AGREEMENTS=["אני מאשר/ת","אני מאשר","אני מאשרת","أنا موافق","أنا موافقة","انا موافق","انا موافقة"];
export function normalizeTypedAgreement(v){
 return String(v||"").trim().replace(/\s+/g," ").replace(/[.!。]+$/,"");}
export function validateSignedAgreement(input,from=new Date()){
 const errors=[];
 if(input?.agreementOpened!==true)errors.push("agreementNotOpened");
 if(!TYPED_AGREEMENTS.includes(normalizeTypedAgreement(input?.typedAgreement)))
   errors.push("typedAgreement");
 if(!input?.signerName||input.signerName.trim().length<2)errors.push("signerName");
 if(!/^[0-9]{5,9}$/.test(String(input?.signerId||"").trim()))errors.push("signerId");
 const rel=input?.signerRelationship;
 if(!["self","parent","guardian"].includes(rel))errors.push("signerRelationship");
 if(input?.studentIsMinor===true&&rel==="self")errors.push("minorNeedsParent");
 const d=input?.signatureDate;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d||""))errors.push("signatureDate");
 else{const dt=new Date(d+"T12:00:00");const today=new Date(from);today.setHours(23,59,59,999);
  if(isNaN(dt)||dt>today||dt<new Date(today.getTime()-31*86400e3))errors.push("signatureDate");}
 const sig=String(input?.signaturePngBase64||"");
 if(!/^[A-Za-z0-9+/=\s]+$/.test(sig)||sig.replace(/\s/g,"").length<400
    ||sig.replace(/\s/g,"").length>700000)errors.push("signature");
 if(!(Number(input?.signatureStrokes)>=1))errors.push("signature");
 return errors;}
export function isValidSlot(id){return SLOTS.some(s=>s.id===Number(id));}
export const AGREEMENT_START_MONTH="2027-01-01";
export const AGREEMENT_END_MONTH="2027-06-01";
export const SCHOOL_YEAR_START=AGREEMENT_START_MONTH;
export const SCHOOL_YEAR_END_MONTH=AGREEMENT_END_MONTH;
export const FULL_YEAR_MONTHS=10,FULL_YEAR_LESSONS=37;
export const AGREEMENT_MONTHS=["2027-01-01","2027-02-01","2027-03-01",
 "2027-04-01","2027-05-01","2027-06-01"];
export function nextStartMonths(from=new Date(),count=6){
 // Sally correction (2026-12-20): this agreement runs January-end June
 // 2027 ONLY. Start options are Jan-Jun 2027, recalculated monthly: before
 // January all six are offered; during Jan-Jun only the current month
 // onward; after June none. December 2026 is never a start month.
 const cur=`${from.getFullYear()}-${String(from.getMonth()+1).padStart(2,"0")}-01`;
 return AGREEMENT_MONTHS.filter(v=>v>=cur).slice(0,Math.max(0,count));}
export function paymentSummary(startMonth){
 // From chosen start month through end of June 2027. January start =
 // 6 months x ₪450 = ₪2,700, ~22 lessons (proportional to the agreement's
 // 37 lessons / 10 months, rounded). Later starts recalculate monthly.
 if(!AGREEMENT_MONTHS.includes(startMonth))return null;
 const [y,m]=startMonth.split("-").map(Number);
 const months=(2027-y)*12+(6-m)+1;
 const next=new Date(Date.UTC(y,m,1));
 const nextMonth=`${next.getUTCFullYear()}-${String(next.getUTCMonth()+1).padStart(2,"0")}-01`;
 return {registrationTerm:REGISTRATION_TERM,amountIls:MONTHLY_PRICE_ILS,
  firstDueMonth:startMonth,firstDueDate:startMonth,nextDueDate:nextMonth,
  recurring:"monthly_on_1st",endMonth:AGREEMENT_END_MONTH,
  monthsCount:months,totalTuitionIls:months*MONTHLY_PRICE_ILS,
  lessonsEntitlement:Math.round(FULL_YEAR_LESSONS*months/FULL_YEAR_MONTHS)};}
export function isValidStartMonth(value,from=new Date()){
 return AGREEMENT_MONTHS.includes(value)&&nextStartMonths(from,6).includes(value);}
export function validateRegistration(input,from=new Date()){
 const errors=[];
 if(!input?.fullName||input.fullName.trim().length<2)errors.push("name");
 if(!/^\+?[0-9][0-9\s-]{7,17}$/.test((input?.phone||"").trim()))errors.push("phone");
 if(input?.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))errors.push("email");
 if(!isValidSlot(input?.slotId))errors.push("slot");
 if(!isValidStartMonth(input?.startMonth,from))errors.push("startMonth");
 if(input?.consent!==true)errors.push("consent");
 if(input?.termsAgreed!==true)errors.push("terms");
 if(input?.termsVersion!==TERMS_VERSION)errors.push("termsVersion");
 errors.push(...validateSignedAgreement(input,from));
 return {ok:errors.length===0,errors};}
// Approval-before-Bit policy (Sally confirmed ChatGPT Issue #2, 2026-12-20):
// pending_approval holds the slot 48h while Sally decides; after she
// approves, approved_pending_payment gives 24h to pay via Bit; expiry in
// either stage releases the slot. Bit is NEVER shown before approval.
export const APPROVAL_HOLD_HOURS=48;
export const PAYMENT_WINDOW_HOURS=24;
export function holdIsActive(reg,now=new Date()){
 return (reg?.status==="pending_approval"&&new Date(reg.hold_expires_at)>now)
  ||(reg?.status==="approved_pending_payment"
     &&new Date(reg.payment_expires_at||reg.hold_expires_at)>now);}
export function canShowBit(reg,now=new Date()){
 // Bit ONLY after (a) terms agreement AND (b) Sally approved in admin
 // (approved_pending_payment inside the payment window, or confirmed).
 // pending_approval/rejected/expired/cancelled: never.
 if(reg&&"terms_agreed_at" in reg&&!reg.terms_agreed_at)return false;
 if(reg?.bit_allowed===false&&reg?.status!=="confirmed")return false;
 return reg?.status==="confirmed"
  ||(reg?.status==="approved_pending_payment"
     &&new Date(reg.payment_expires_at||reg.hold_expires_at)>now);}
export function validateWaitlist(input,from=new Date()){
 const errors=[];
 if(!input?.fullName||input.fullName.trim().length<2)errors.push("name");
 if(!/^\+?[0-9][0-9\s-]{7,17}$/.test((input?.phone||"").trim()))errors.push("phone");
 if(input?.consent!==true)errors.push("consent");
 if(input?.termsAgreed!==true)errors.push("terms");
 if(input?.termsVersion!==TERMS_VERSION)errors.push("termsVersion");
 errors.push(...validateSignedAgreement(input,from));
 return {ok:errors.length===0,errors};}
const TRANSITIONS={pending_approval:["approved_pending_payment","rejected","cancelled","expired"],
 approved_pending_payment:["confirmed","cancelled","expired"],
 confirmed:["cancelled"],rejected:[],cancelled:[],expired:[]};
export function canTransition(from,to){return (TRANSITIONS[from]||[]).includes(to);}
export class SlotBook{ // in-memory model mirroring DB unique-index semantics, for tests
 constructor(){this.bySlot=new Map();}
 hold(slotId,reg,now=new Date()){
   const existing=this.bySlot.get(slotId);
   if(existing&&(existing.status==="confirmed"||holdIsActive(existing,now)))
     throw new Error("slot_unavailable");
   this.bySlot.set(slotId,reg);return reg;}
 approve(slotId,now=new Date()){const r=this.bySlot.get(slotId);
   if(!r||!canTransition(r.status,"approved_pending_payment")||!holdIsActive(r,now))
     throw new Error("invalid_transition");
   r.status="approved_pending_payment";r.approved_at=now.toISOString();
   r.payment_expires_at=new Date(now.getTime()+PAYMENT_WINDOW_HOURS*3600e3).toISOString();return r;}
 reject(slotId){const r=this.bySlot.get(slotId);
   if(!r||!canTransition(r.status,"rejected"))throw new Error("invalid_transition");
   r.status="rejected";this.bySlot.delete(slotId);return r;}
 confirm(slotId){const r=this.bySlot.get(slotId);
   // Confirm (Bit received) only after approval -- never from pending_approval.
   if(!r||!canTransition(r.status,"confirmed"))throw new Error("invalid_transition");
   r.status="confirmed";return r;}
 release(slotId,to="cancelled"){const r=this.bySlot.get(slotId);if(r&&canTransition(r.status,to)){r.status=to;this.bySlot.delete(slotId);}return r;}}
// Contiguous filling: first_gap = earliest unoccupied slot id.
// Bookable = unoccupied slots with id <= first_gap+1. Never show full table.
export function visibleBookableSlots(occupiedIds){
 const occ=new Set(occupiedIds.map(Number));
 const free=SLOTS.filter(s=>!occ.has(s.id));
 if(!free.length)return {slots:[],waitlist:true,firstGap:null};
 const firstGap=free[0].id;
 return {slots:free.filter(s=>s.id<=firstGap+1),waitlist:false,firstGap};}
