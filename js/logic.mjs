export const SLOTS=[
 {id:1,start:"11:45",end:"12:30"},{id:2,start:"12:30",end:"13:15"},
 {id:3,start:"13:15",end:"14:00"},{id:4,start:"14:00",end:"14:45"},
 {id:5,start:"14:45",end:"15:30"}];
export const MONTHLY_PRICE_ILS=450;
export const REGISTRATION_TERM="annual"; // التسجيل سنوي
export const TERMS_VERSION="sally-music-terms-2023-2024-v1";
export const TERMS_SHA256="02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35";
export const TERMS_PDF_PATH="assets/Sally_Music_Classes.pdf";
export const TERMS_PDF_B64_PATH="assets/Sally_Music_Classes.pdf.b64";
export function isValidSlot(id){return SLOTS.some(s=>s.id===Number(id));}
export function nextStartMonths(from=new Date(),count=6){
 const out=[];let y=from.getFullYear(),m=from.getMonth();
 // Registration starts at beginning of a future month; if today is the 1st, this month is allowed.
 if(from.getDate()>1){m++;if(m>11){m=0;y++;}}
 for(let i=0;i<count;i++){out.push(`${y}-${String(m+1).padStart(2,"0")}-01`);m++;if(m>11){m=0;y++;}}
 return out;}
export function paymentSummary(startMonth){
 // Required payment starts in the month the student registers/starts:
 // first ₪450 due on the 1st of the chosen start month, then ₪450 on the
 // 1st of each following month, within the annual registration.
 // No school-year end date or annual total is stated (not documented).
 if(!/^\d{4}-\d{2}-01$/.test(startMonth||""))return null;
 const [y,m]=startMonth.split("-").map(Number);
 const next=new Date(Date.UTC(y,m,1)); // m is 1-based here -> next month
 const nextMonth=`${next.getUTCFullYear()}-${String(next.getUTCMonth()+1).padStart(2,"0")}-01`;
 return {registrationTerm:REGISTRATION_TERM,amountIls:MONTHLY_PRICE_ILS,
  firstDueMonth:startMonth,firstDueDate:startMonth,nextDueDate:nextMonth,
  recurring:"monthly_on_1st"};}
export function isValidStartMonth(value,from=new Date()){
 return /^\d{4}-\d{2}-01$/.test(value||"")&&nextStartMonths(from,24).includes(value);}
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
export function validateWaitlist(input){
 const errors=[];
 if(!input?.fullName||input.fullName.trim().length<2)errors.push("name");
 if(!/^\+?[0-9][0-9\s-]{7,17}$/.test((input?.phone||"").trim()))errors.push("phone");
 if(input?.consent!==true)errors.push("consent");
 if(input?.termsAgreed!==true)errors.push("terms");
 if(input?.termsVersion!==TERMS_VERSION)errors.push("termsVersion");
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
