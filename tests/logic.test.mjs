import test from "node:test";import assert from "node:assert/strict";
import {SLOTS,visibleBookableSlots,validateRegistration,canShowBit,canTransition,SlotBook,nextStartMonths} from "../js/logic.mjs";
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
  startMonth:"2027-01-01",consent:true};
 assert.equal(validateRegistration(ok,new Date("2026-12-20")).ok,true);
 assert.equal(validateRegistration({...ok,slotId:9},new Date("2026-12-20")).ok,false);
 assert.equal(validateRegistration({...ok,startMonth:"2027-01-15"},new Date("2026-12-20")).ok,false);
 assert.equal(validateRegistration({...ok,consent:false},new Date("2026-12-20")).ok,false);});
test("Bit shown only after DB hold/confirmed, not before/expired",()=>{
 const now=new Date("2026-12-20T12:00:00Z");
 assert.equal(canShowBit(null,now),false);
 assert.equal(canShowBit({status:"pending_hold",hold_expires_at:"2026-12-20T13:00:00Z"},now),true);
 assert.equal(canShowBit({status:"pending_hold",hold_expires_at:"2026-12-20T11:00:00Z"},now),false);
 assert.equal(canShowBit({status:"confirmed"},now),true);});
test("state transitions",()=>{
 assert.equal(canTransition("pending_hold","confirmed"),true);
 assert.equal(canTransition("confirmed","pending_hold"),false);
 assert.equal(canTransition("cancelled","confirmed"),false);});
test("double booking prevented in slot model; expired hold frees slot",()=>{
 const b=new SlotBook(),now=new Date("2026-12-20T12:00:00Z");
 const reg={status:"pending_hold",hold_expires_at:"2026-12-20T13:00:00Z"};
 b.hold(1,reg,now);
 assert.throws(()=>b.hold(1,{status:"pending_hold",hold_expires_at:"2026-12-20T13:00:00Z"},now),/slot_unavailable/);
 b.confirm(1);assert.throws(()=>b.hold(1,reg,now),/slot_unavailable/);
 const b2=new SlotBook();b2.hold(2,{status:"pending_hold",hold_expires_at:"2026-12-20T11:00:00Z"},now);
 assert.doesNotThrow(()=>b2.hold(2,reg,now));});
