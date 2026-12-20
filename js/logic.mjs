export const SLOTS=[
 {id:1,start:"11:45",end:"12:30"},{id:2,start:"12:30",end:"13:15"},
 {id:3,start:"13:15",end:"14:00"},{id:4,start:"14:00",end:"14:45"},
 {id:5,start:"14:45",end:"15:30"}];
export const MONTHLY_PRICE_ILS=450;
export function isValidSlot(id){return SLOTS.some(s=>s.id===Number(id));}
export function nextStartMonths(from=new Date(),count=6){
 const out=[];let y=from.getFullYear(),m=from.getMonth();
 // Registration starts at beginning of a future month; if today is the 1st, this month is allowed.
 if(from.getDate()>1){m++;if(m>11){m=0;y++;}}
 for(let i=0;i<count;i++){out.push(`${y}-${String(m+1).padStart(2,"0")}-01`);m++;if(m>11){m=0;y++;}}
 return out;}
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
 return {ok:errors.length===0,errors};}
export function holdIsActive(reg,now=new Date()){
 return reg?.status==="pending_hold"&&new Date(reg.hold_expires_at)>now;}
export function canShowBit(reg,now=new Date()){
 // Bit is shown ONLY after DB created a hold (availability confirmed) or Sally confirmed.
 return holdIsActive(reg,now)||reg?.status==="confirmed";}
const TRANSITIONS={pending_hold:["confirmed","cancelled","expired"],confirmed:["cancelled"],cancelled:[],expired:[]};
export function canTransition(from,to){return (TRANSITIONS[from]||[]).includes(to);}
export class SlotBook{ // in-memory model mirroring DB unique-index semantics, for tests
 constructor(){this.bySlot=new Map();}
 hold(slotId,reg,now=new Date()){
   const existing=this.bySlot.get(slotId);
   if(existing&&(existing.status==="confirmed"||holdIsActive(existing,now)))
     throw new Error("slot_unavailable");
   this.bySlot.set(slotId,reg);return reg;}
 confirm(slotId){const r=this.bySlot.get(slotId);if(!r||!canTransition(r.status,"confirmed"))throw new Error("invalid_transition");r.status="confirmed";return r;}
 release(slotId,to="cancelled"){const r=this.bySlot.get(slotId);if(r&&canTransition(r.status,to)){r.status=to;this.bySlot.delete(slotId);}return r;}}
// Contiguous filling: first_gap = earliest unoccupied slot id.
// Bookable = unoccupied slots with id <= first_gap+1. Never show full table.
export function visibleBookableSlots(occupiedIds){
 const occ=new Set(occupiedIds.map(Number));
 const free=SLOTS.filter(s=>!occ.has(s.id));
 if(!free.length)return {slots:[],waitlist:true,firstGap:null};
 const firstGap=free[0].id;
 return {slots:free.filter(s=>s.id<=firstGap+1),waitlist:false,firstGap};}
