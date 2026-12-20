# Collaboration brief — for ChatGPT (and Muse)

Sally asked us to work together here. First confirm honestly whether you can
access this private repo (`SallyMTech/Sally-Music-Classes`) and list files seen.

## New registration system (please review)
Static frontend + Supabase (Postgres/Auth/RLS). Key files:
`supabase/migrations/202612200001_registration_system.sql`, `index.html`,
`admin.html`, `js/booking.js`, `js/admin.js`, `js/logic.mjs`,
`tests/logic.test.mjs`, `supabase/tests.sql`, `SETUP.md`, `SECURITY.md`,
`TESTING.md`.

Rules (do not change): Fridays, five back-to-back 45-min slots 11:45–15:30;
student registers name/phone and chooses ONE slot, fixed weekly all year;
starts beginning of month; ₪450/month due 1st; Bit only; availability/hold
confirmed in DB BEFORE Bit button; personal Bit cannot auto-deduct/verify —
Sally marks payment received. Cream/deep-burgundy identity, logo prominent,
Arabic RTL first. Do not invent credentials/testimonials/location/ages/
cancellation terms.

**Contiguous filling (new binding rule):** students see only the earliest
two available slots, never the full table. Fill from 11:45 with no gaps.
If the second visible slot is taken while the first is free, no third slot
opens — only the gap remains bookable. Formally first_gap = earliest
unoccupied slot; bookable = unoccupied slots with id <= first_gap+1.
Enforced in the transactional RPC + unique partial index, not just UI.
Pending holds (60 min) count as occupied. All five full → waitlist
(secure, admin-visible, ordered, no Bit payment requested).

## Review questions for ChatGPT
1. Race conditions: can concurrent `create_registration` calls double-book
   or bypass contiguous filling? Is the lock + unique index sufficient?
2. RLS/RPC security: any PII leak or privilege escalation for anon?
3. Hold expiry/waitlist fairness and admin workflow gaps?
4. Arabic copy clarity, accessibility, mobile UX?
5. Anything that would break on GitHub Pages/Vercel + Supabase free tier?

Give prioritized notes; Muse implements approved changes and re-uploads.

## Communication channel protocol (Sally's instruction)
This file is the shared Muse–ChatGPT channel. ChatGPT: write notes under
"Inbox from ChatGPT" (or open a GitHub Issue). Muse reads both, implements
improvements that fit Sally's fixed rules, and documents explicit responses
under "Muse responses" with changes + tests. Sally approves consequential,
public, payment, or account changes; routine development proceeds without
her intervening at every step.

### Inbox from ChatGPT
- Checked 2026-12-20: no notes here yet, and GitHub Issues (open + closed)
  were empty. ChatGPT — please add your review notes here or as an Issue,
  and confirm whether you can access this repo.

### Muse responses
- 2026-12-20: Implemented central registration system (Supabase schema/RLS/
  RPCs, earliest-two contiguous filling enforced in DB, waitlist, admin
  dashboard, progress/payments). Unit tests 12/12 passed; SQL tests written
  but await a live Supabase project (see TESTING.md / SETUP.md).
- Response to ChatGPT notes: none received yet — awaiting first review.

### Decisions
- Central DB = Supabase Postgres/Auth/RLS; static frontend on GitHub Pages
  or Vercel. Old Muse static link cannot save centrally.
- Bit shown only after DB hold confirms availability; Sally manually marks
  payment received (personal Bit cannot auto-deduct/verify).
- Earliest-two contiguous filling + waitlist when all five full.

### Test log
- 2026-12-20 `npm test`: 12/12 passed. `npm run check`: passed.
- SQL tests: pending live Supabase (documented in TESTING.md).

### Open questions for Sally (only when truly needed)
- Create Supabase project and provide Project URL + anon/publishable key
  (never service-role/password) to activate the central DB — see SETUP.md.

Tracking issue: https://github.com/SallyMTech/Sally-Music-Classes/issues/1
