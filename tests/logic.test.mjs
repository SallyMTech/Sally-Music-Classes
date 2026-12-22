import test from "node:test";import assert from "node:assert/strict";
import {SLOTS,visibleBookableSlots,validateRegistration,validateWaitlist,canShowBit,canTransition,SlotBook,nextStartMonths,TERMS_VERSION,TERMS_SHA256,REGISTRATION_TERM,paymentSummary,APPROVAL_HOLD_HOURS,PAYMENT_WINDOW_HOURS,holdIsActive} from "../js/logic.mjs";
import {readFileSync} from "node:fs";import {createHash} from "node:crypto";
const ids=r=>r.slots.map(s=>s.id);
const SIG={agreementOpened:true,agreementCheckbox:true,agreementFields:{studentFirstName:"Test",studentLastName:"Student",studentBirthDate:"2015-01-01",studentId:"123456789",studentSchool:"School",studentClass:"5",priorPianoYears:"1",lessonDay:"יום שישי",fatherName:"Father",motherName:"Mother",parentAddress:"Address 1",parentPhone:"0501234567",parentPhone2:"",parentEmail:""},typedAgreement:"אני מאשר/ת",signerName:"Parent Test",
 signerId:"123456789",signerRelationship:"parent",studentIsMinor:true,
 signatureDate:"2026-12-20",signaturePngBase64:"iVBORw0KGgo"+("A".repeat(600)),
 signatureStrokes:3};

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
 assert.deepEqual(nextStartMonths(new Date("2026-12-20T12:00:00")),
  ["2027-01-01","2027-02-01","2027-03-01","2027-04-01","2027-05-01","2027-06-01"]);
 assert.deepEqual(nextStartMonths(new Date("2027-03-15T12:00:00")),
  ["2027-03-01","2027-04-01","2027-05-01","2027-06-01"]);
 assert.deepEqual(nextStartMonths(new Date("2027-07-01T12:00:00")),[]);});
test("validation requires name/phone/slot/month/consent",()=>{
 const ok={fullName:"Test Student",phone:"0501234567",email:"",slotId:1,
  startMonth:"2027-01-01",consent:true,termsAgreed:true,termsVersion:TERMS_VERSION,...SIG};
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
test("exact agreement is mandatory to register (Jan-Jun 2027)",()=>{
 const ok={fullName:"Test Student",phone:"0501234567",email:"",slotId:1,
  startMonth:"2027-01-01",consent:true,termsAgreed:true,termsVersion:TERMS_VERSION,...SIG};
 const from=new Date("2026-12-20");
 assert.equal(REGISTRATION_TERM,"jan_jun_2027");
 assert.equal(validateRegistration(ok,from).ok,true);
 const noTerms=validateRegistration({...ok,termsAgreed:false},from);
 assert.equal(noTerms.ok,false);assert.ok(noTerms.errors.includes("terms"));
 assert.equal(validateRegistration({...ok,termsAgreed:undefined},from).ok,false);
 assert.equal(validateRegistration({...ok,termsVersion:"old"},from).ok,false);
 // waitlist requires agreement too (documented choice)
 assert.equal(validateWaitlist(ok).ok,true);
 assert.equal(validateWaitlist({...ok,termsAgreed:false}).ok,false);});
test("exact agreement text hash, only agreement, no PDF/download",async()=>{
 const {AGREEMENT_TEXT}=await import("../js/agreement-text.mjs");
 assert.equal(createHash("sha256").update(AGREEMENT_TEXT).digest("hex"),TERMS_SHA256);
 for(const exact of ["עוסק מספר [המספר הוסר מהגרסה הציבורית]","20 שיעורי פסנתר פרטניים","01.01.2027","12.03.2027","30.04.2027","שיעור השלמה אחד לכל היותר","### 17. פרטיות ושמירת מידע","© 2026 Sally Gharzuzi. All rights reserved."])assert.ok(AGREEMENT_TEXT.includes(exact),exact);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.doesNotMatch(html,/Sally_Music_Classes\.pdf|ملخص الفترة|period\/payment summary/);});
test("exact agreement viewer + fields present in UI",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/يناير–يونيو 2027/);assert.match(html,/يناير–يونيو 2027/);
 assert.match(html,/id="termsAgreed"/);assert.doesNotMatch(html,/id="termsAgreed" checked/);
 assert.doesNotMatch(html,/\bdownload\s*=/);assert.doesNotMatch(html,/Sally_Music_Classes\.pdf"/);
 assert.match(html,/id="agreementText"/);assert.match(readFileSync(new URL("../js/booking.js",import.meta.url),"utf8"),/AGREEMENT_TEXT/);for(const id of ["agreementCheckbox","studentFirstName","studentBirthDate","studentId","studentSchool","studentClass","priorPianoYears","fatherName","motherName","parentAddress","parentPhone","parentPhone2","parentEmail"])assert.ok(html.includes(`id="${id}"`),id);
 assert.match(html,/id="typedAgreement"/);assert.match(html,/id="signaturePad"/);
 assert.match(html,/id="signerId"/);assert.match(html,/studentIsMinor/);});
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
 assert.equal(p.registrationTerm,"jan_jun_2027");
 assert.equal(paymentSummary("2027-01-01").monthsCount,6);
 assert.equal(paymentSummary("2027-01-01").totalTuitionIls,2700);
 assert.equal(paymentSummary("2027-01-01").lessonsEntitlement,20);
 assert.equal(paymentSummary("2027-03-01").totalTuitionIls,1800);assert.equal(paymentSummary("2027-03-01").lessonsEntitlement,13);assert.equal(paymentSummary("2027-02-01").lessonsEntitlement,17);assert.equal(paymentSummary("2027-06-01").lessonsEntitlement,4);
 assert.equal(paymentSummary("2027-06-01").monthsCount,1);
 assert.equal(paymentSummary("2026-12-01"),null);
 assert.equal(paymentSummary("2026-09-01"),null);
 assert.equal(paymentSummary("2027-07-01"),null);
 assert.equal(paymentSummary("2027-01-15"),null);
 assert.equal(paymentSummary(""),null);
 assert.equal(p.endMonth,"2027-06-01");assert.equal(p.monthsCount,6);
 assert.equal(p.totalTuitionIls,2700);});
test("payment summary UI is dynamic on start-month selection",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const js=readFileSync(new URL("../js/booking.js",import.meta.url),"utf8");
 assert.match(html,/id="paymentSummary"/);
 assert.match(js,/addEventListener\("change",renderPaymentSummary\)/);
 assert.match(js,/paymentSummary\(st\.start_month\)/);});

test("signed agreement mandatory: opened+typed+signer+signature, minor needs parent",()=>{
 const from=new Date("2026-12-20");
 const ok={fullName:"Test Student",phone:"0501234567",email:"",slotId:1,
  startMonth:"2027-01-01",consent:true,termsAgreed:true,
  termsVersion:TERMS_VERSION,...SIG};
 assert.equal(TERMS_VERSION,"sally-music-agreement-2027-01-06-v2-public-redacted");
 assert.equal(validateRegistration(ok,from).ok,true);
 for(const bad of [{agreementOpened:false},{typedAgreement:"ok"},
   {typedAgreement:""},{signerName:""},{signerId:"12"},
   {signerRelationship:"self"},{signaturePngBase64:""},
   {signatureStrokes:0},{signatureDate:"2027-01-01"},{agreementCheckbox:false},{agreementFields:{...SIG.agreementFields,studentId:""}},{agreementFields:{...SIG.agreementFields,parentPhone:""}}])
  assert.equal(validateRegistration({...ok,...bad},from).ok,false,JSON.stringify(bad));
 assert.equal(validateRegistration({...ok,typedAgreement:"أنا موافق"},from).ok,true);
 assert.equal(validateWaitlist({...ok,signaturePngBase64:""},from).ok,false);});
test("migration 006: signature table RLS admin-only, RPC rejects unsigned, proportional record",()=>{
 const sql=readFileSync(new URL("../supabase/migrations/202612200006_signed_agreement.sql",import.meta.url),"utf8");
 assert.match(sql,/create table if not exists public\.agreement_signatures/);
 assert.match(sql,/enable row level security/);
 assert.match(sql,/admin_all_agreement_signatures/);
 assert.match(sql,/signature_required/);
 assert.match(sql,/sally-music-agreement-2026-2027-v1/);
 assert.match(sql,/f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6/);
 assert.match(sql,/total_tuition_ils=months_count\*450/);
 assert.match(sql,/admin_get_agreement_signature/);
 assert.match(sql,/drop function if exists public\.create_registration\(text,text,text,int,date,boolean,text\)/);});

test("migration 007: agreement Jan-Jun 2027 only, server recalculation",()=>{
 const sql=readFileSync(new URL("../supabase/migrations/202612200007_agreement_jan_jun_2027.sql",import.meta.url),"utf8");
 assert.match(sql,/date '2027-01-01'/);assert.match(sql,/date '2027-06-01'/);
 assert.match(sql,/invalid_start_month/);assert.match(sql,/months_count between 1 and 6/);
 assert.doesNotMatch(sql,/2026-12-01/);});

test("migration 008: exact agreement, fields, 20 lessons/holidays/makeup",()=>{
 const sql=readFileSync(new URL("../supabase/migrations/202612210008_exact_agreement_jan_jun_2027.sql",import.meta.url),"utf8");
 for(const ok of [/sally-music-agreement-2027-01-06-v2-public-redacted/,/16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18/,/agreement_fields jsonb/,/validate_exact_agreement/,/lessons_for_start_month/,/2027-03-12/,/2027-04-30/,/p_agreement_fields/,/drop function if exists public\.create_registration/])assert.match(sql,ok);
 assert.doesNotMatch(sql,/37\.0|f154dce6/);});
