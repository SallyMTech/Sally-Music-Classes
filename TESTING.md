# Testing

## Automated unit tests (run 2026-12-20)
Command: `npm test` (`node --test tests/logic.test.mjs`) — **12/12 passed**:
five Friday slots/times; initially only earliest two visible; second taken
first → only gap remains (no third opens); first taken → next pair; gap
refill (1+3 taken → only 2); contiguous progress; all full → waitlist;
start-month = month beginnings; registration validation; Bit shown only
after DB hold/confirmed (not before/expired); state transitions; double
booking prevented in slot model + expired hold frees slot.
`npm run check` (node --check booking/admin/logic) — passed.

## SQL tests (to run in Supabase SQL editor after migration)
`supabase/tests.sql` runs in a rolled-back transaction and asserts:
initial pair only; booking a not-yet-open slot rejected by DB
(`slot_not_open_yet`); second-first leaves only the gap; double booking
rejected (`slot_unavailable`); contiguous fill to full; waitlist opens and
join succeeds with position, no payment created.
Status: **not yet run against a live Supabase project** (none exists yet);
must be run during SETUP and results recorded here.

## Manual acceptance checklist (after setup)
- [ ] Public page shows at most two slots, never the full Friday table
- [ ] Bit button hidden until hold succeeds; hold expiry shown
- [ ] Second browser registering same slot gets "no longer available"
- [ ] Admin login works; non-admin cannot read students
- [ ] Confirm/cancel/payment-received/progress flows in admin
- [ ] All-full state shows waitlist, no Bit request
