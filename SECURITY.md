# Security model
- RLS enabled on every table; anon has no direct table access except
  reading slot times. Public data flows only through SECURITY DEFINER RPCs:
  `get_slot_availability()` (earliest-two slots or waitlist flag, no PII),
  `create_registration()` (validated, transactional hold),
  `join_waitlist()` (only when all five slots are full).
- Double booking: slot row lock + unique partial index
  `one_live_assignment_per_slot`; concurrent loser gets `slot_unavailable`
  and never sees a Bit button. Contiguous-filling visibility is enforced
  inside the RPC (`slot_not_open_yet`), not just hidden in UI.
- Pending holds expire after 60 minutes (`expire_stale_holds`), freeing gaps.
- Admin: Supabase Auth + `profiles.role='admin'` checked in RLS policies
  and admin RPCs. No hardcoded password. Student accounts (if added) can
  read only their own progress.
- Data minimization: name, phone, optional email, slot, start month;
  payments store amount/month/status only (no card data; Bit is external).
- Audit log for hold/confirm/cancel/payment/waitlist events.
- Secrets: only public anon key in `js/config.js`; service-role key and
  passwords must never be committed (`.gitignore` covers `.env*`).
- Known limits: personal Bit cannot auto-deduct or verify payment, so
  Sally manually confirms receipt. Add CAPTCHA/rate-limiting at the
  Supabase/edge layer if spam registrations appear.
