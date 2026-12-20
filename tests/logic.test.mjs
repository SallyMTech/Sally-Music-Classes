import test from "node:test";import assert from "node:assert/strict";
import {SLOTS,visibleBookableSlots,validateRegistration,validateWaitlist,canShowBit,canTransition,SlotBook,nextStartMonths,TERMS_VERSION,TERMS_SHA256,REGISTRATION_TERM,paymentSummary,APPROVAL_HOLD_HOURS,PAYMENT_WINDOW_HOURS,holdIsActive} from "../js/logic.mjs";
import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const ids=r=>r.slots.map(s=>s.id);
test("five Friday slots 11:45-15:30, 45 min back-to-back",()=>{
 assert.deepEqual(SLOTS.map(s=>[s.start,s.end]),
 [["11:45","12:30"],["12:30","13:15"],["13:15","14:00"],["14:00","14:45"],["14:45","15:30"]]);});
test("initially only earliest two visible",()=>assert.deepEqual(ids(visibleBookableSlots([])),[1,2]));
test("second taken first: only gap remains, no third opens",()=>{
 assert.deepEqual(ids(visibleBookableSlots([2])),[1]);});
test("first taken: next pair opens",()=>assert.deepEqual(ids(visibleBookableSlots([1])),[2,3]));
test("gap refill: 1+3 taken -> only 2",()=>assert.deepEqual(ids(visibleBookableSlots([1,3])),[2]));
test("contiguous progress",()=>{
 assert.deepEqual(ids(visibleBookableSlots([1,2])),[3,4]);
 assert.deepEqual(ids(visibleBookableSlots([1,2,4])),[3]);
 assert.deepEqual(ids(visibleBookableSlots([1,2,3,4])),[5]);});
test("all full -> waitlist",()=>{
 const r=visibleBookableSlots([1,2,3,4,5]);assert.equal(r.waitlist,true);assert.deepEqual(r.slots,[]);});
test("start months are month beginnings",()=>{
 for(const v of nextStartMonths(new Date("2026-12-20T12:00:00")))assert.match(v,/^\d{4}-\d{2}-01$/);
 assert.equal(nextStartMonths(new Date("2026-12-20T12:00:00"))[0],"2027-01-01");});
test("validation requires name/phone/slot/month/consent",()=>{
 const ok={fullName:"Test Student",phone:"0501234567",email:"",slotId:1,
  startMonth:"2027-01-01",consent:true,termsAgreed:true,termsVersion:TERMS_VERSION};
 assert.equal(validateRegistration(ok,new Date("2026-12-20")).ok,true);
 assert.equal(validateRegistration({...ok,slotId:9},new Date("2026-12-20")).ok,false);
 assert.equal(validateRegistration({...ok,startMonth:"2027-01-15"},new Date("2026-12-20")).ok,false);
 assert.equal(validateRegistration({...ok,consent:false},new Date("2026-12-20")).ok,false);});
test("Bit NEVER before Sally approves; only approved window/confirmed",()=>{
 const now=new Date("2026-12-20T12:00:00Z");
 const agreed={terms_agreed_at:"2026-12-20T11:59:00Z"};
 assert.equal(APPROVAL_HOLD_HOURS,48);assert.equal(PAYMENT_WINDOW_HOURS,24);
 assert.equal(canShowBit(null,now),false);
 // pending approval: slot held, but Bit must not appear
 assert.equal(canShowBit({...agreed,status:"pending_approval",hold_expires_at:"2026-12-22T12:00:00Z",bit_allowed:false},now),false);
 // approved + inside 24h payment window -> Bit
 assert.equal(canShowBit({...agreed,status:"approved_pending_payment",payment_expires_at:"2026-12-21T12:00:00.000Z",bit_allowed:true},now),true);
 // approved but payment window expired -> no Bit, hold inactive
 assert.equal(canShowBit({...agreed,status:"approved_pending_payment",payment_expires_at:"2026-12-20T11:00:00Z"},now),false);
 assert.equal(holdIsActive({status:"approved_pending_payment",payment_expires_at:"2026-12-20T11:00:00Z"},now),false);
 assert.equal(canShowBit({...agreed,status:"confirmed"},now),true);
 for(const st of ["rejected","expired","cancelled"])
  assert.equal(canShowBit({...agreed,status:st,hold_expires_at:"2026-12-22T12:00:00Z"},now),false);
 // no terms agreement -> Bit NEVER, even if approved/confirmed
 assert.equal(canShowBit({terms_agreed_at:null,status:"approved_pending_payment",payment_expires_at:"2026-12-21T12:00:00.000Z"},now),false);
 assert.equal(canShowBit({terms_agreed_at:null,status:"confirmed"},now),false);});
test("terms agreement is mandatory to register (annual registration)",()=>{
 const ok={fullName:"Test Student",phone:"0501234567",email:"",slotId:1,
  startMonth:"2027-01-01",consent:true,termsAgreed:true,termsVersion:TERMS_VERSION};
 const from=new Date("2026-12-20");
 assert.equal(REGISTRATION_TERM,"annual");
 assert.equal(validateRegistration(ok,from).ok,true);
 const noTerms=validateRegistration({...ok,termsAgreed:false},from);
 assert.equal(noTerms.ok,false);assert.ok(noTerms.errors.includes("terms"));
 assert.equal(validateRegistration({...ok,termsAgreed:undefined},from).ok,false);
 assert.equal(validateRegistration({...ok,termsVersion:"old"},from).ok,false);
 // waitlist requires agreement too (documented choice)
 assert.equal(validateWaitlist(ok).ok,true);
 assert.equal(validateWaitlist({...ok,termsAgreed:false}).ok,false);});
test("terms PDF asset decodes byte-for-byte to the agreed hash",()=>{
 const b64=readFileSync(new URL("../assets/Sally_Music_Classes.pdf.b64",import.meta.url),"utf8");
 const pdf=Buffer.from(b64.replace(/\s/g,""),"base64");
 assert.equal(pdf.subarray(0,4).toString(),"%PDF");
 assert.equal(createHash("sha256").update(pdf).digest("hex"),TERMS_SHA256);});
test("annual registration + terms checkbox wording present in UI",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/التسجيل السنوي/);assert.match(html,/التسجيل سنوي/);
 assert.match(html,/id="termsAgreed"/);assert.doesNotMatch(html,/id="termsAgreed" checked/);
 assert.match(html,/assets\/Sally_Music_Classes\.pdf/);});
test("state transitions: approval gate before payment/confirm",()=>{
 assert.equal(canTransition("pending_approval","approved_pending_payment"),true);
 assert.equal(canTransition("pending_approval","rejected"),true);
 assert.equal(canTransition("pending_approval","confirmed"),false); // no skip
 assert.equal(canTransition("approved_pending_payment","confirmed"),true);
 assert.equal(canTransition("confirmed","pending_approval"),false);
 assert.equal(canTransition("rejected","approved_pending_payment"),false);
 assert.equal(canTransition("cancelled","confirmed"),false);});
test("double booking prevented; approval flow; expiry/reject free slot",()=>{
 const b=new SlotBook(),now=new Date("2026-12-20T12:00:00Z");
 const reg={status:"pending_approval",hold_expires_at:"2026-12-22T12:00:00Z"};
 b.hold(1,reg,now);
 assert.throws(()=>b.hold(1,{status:"pending_approval",hold_expires_at:"2026-12-22T12:00:00Z"},now),/slot_unavailable/);
 assert.throws(()=>b.confirm(1),/invalid_transition/); // cannot confirm pre-approval
 b.approve(1,now);
 assert.equal(reg.status,"approved_pending_payment");
 assert.equal(reg.payment_expires_at,"2026-12-21T12:00:00.000Z"); // +24h
 assert.throws(()=>b.hold(1,reg,now),/slot_unavailable/);
 b.confirm(1);assert.equal(reg.status,"confirmed");
 const b2=new SlotBook();
 b2.hold(2,{status:"pending_approval",hold_expires_at:"2026-12-20T11:00:00Z"},now);
 assert.doesNotThrow(()=>b2.hold(2,{status:"pending_approval",hold_expires_at:"2026-12-22T12:00:00Z"},now));
 const b3=new SlotBook();
 b3.hold(3,{status:"pending_approval",hold_expires_at:"2026-12-22T12:00:00Z"},now);
 b3.reject(3);
 assert.doesNotThrow(()=>b3.hold(3,{status:"pending_approval",hold_expires_at:"2026-12-22T12:00:00Z"},now));});
test("approval UI: no static Bit button; status link + approve/reject in admin",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const booking=readFileSync(new URL("../js/booking.js",import.meta.url),"utf8");
 const admin=readFileSync(new URL("../js/admin.js",import.meta.url),"utf8");
 assert.doesNotMatch(html,/id="bitBtn"/);
 assert.match(html,/id="statusBox"/);assert.match(html,/توافق سالي أولًا/);
 assert.match(booking,/get_registration_status/);
 assert.match(booking,/approved_pending_payment"&&canShowBit/);
 assert.match(admin,/admin_approve_registration/);
 assert.match(admin,/admin_reject_registration/);});

test("required payment starts in chosen start month, then monthly on the 1st",()=>{
 const p=paymentSummary("2027-01-01");
 assert.equal(p.amountIls,450);
 assert.equal(p.firstDueMonth,"2027-01-01");
 assert.equal(p.firstDueDate,"2027-01-01");
 assert.equal(p.nextDueDate,"2027-02-01");
 assert.equal(p.recurring,"monthly_on_1st");
 assert.equal(p.registrationTerm,"annual");
 assert.equal(paymentSummary("2027-12-01").nextDueDate,"2028-01-01");
 assert.equal(paymentSummary("2027-01-15"),null);
 assert.equal(paymentSummary(""),null);
 // no invented school-year end / annual total
 assert.equal("endMonth" in p,false);assert.equal("totalIls" in p,false);});
test("payment summary UI is dynamic on start-month selection",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const js=readFileSync(new URL("../js/booking.js",import.meta.url),"utf8");
 assert.match(html,/id="paymentSummary"/);
 assert.match(js,/addEventListener\("change",renderPaymentSummary\)/);
 assert.match(js,/paymentSummary\(st\.start_month\)/);});
