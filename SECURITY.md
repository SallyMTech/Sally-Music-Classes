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
- **Approval before Bit:** `pending_approval` hold = 48h for Sally to
  approve/reject; `approved_pending_payment` = 24h to pay. Expiry in
  either stage releases the slot (`expire_stale_holds`, lazy on RPCs,
  audit-logged). Bit is impossible before approval in UI, logic, and DB.
- Student status link: random 32-byte token returned once at registration;
  only its SHA-256 hash is stored. `get_registration_status` /
  `mark_payment_submitted` require id + token and return no name/phone/
  email. Treat the link as a secret; it grants status + payment step only.
- Admin: Supabase Auth + `profiles.role='admin'` checked in RLS policies
  and admin RPCs. No hardcoded password. Student accounts (if added) can
  read only their own progress.
- Data minimization: name, phone, optional email, slot, start month;
  payments store amount/month/status only (no card data; Bit is external).
- Audit log for pending-approval/approve/reject/expire/payment-submitted/
  confirm/cancel/payment/waitlist events.
- Terms agreement: enforced in the DB RPCs, not just the checkbox.
  `create_registration`/`join_waitlist` raise `terms_not_agreed` unless
  `p_terms_agreed=true` and the version matches the published PDF; the old
  pre-terms function signatures are dropped so they cannot be called to
  bypass. Agreement timestamp/version/SHA-256 stored per registration and
  waitlist entry; admin dashboard shows agreement status/date.
- Secrets: only public anon key in `js/config.js`; service-role key and
  passwords must never be committed (`.gitignore` covers `.env*`).
- Known limits: personal Bit cannot auto-deduct or verify payment, so
  Sally manually confirms receipt. Add CAPTCHA/rate-limiting at the
  Supabase/edge layer if spam registrations appear.

- Signed agreement: signature PNG + signer ID stored in
  `agreement_signatures` (RLS admin-only, no anon access, written only by
  security-definer RPCs, read only via `admin_get_agreement_signature`).
  Only an IP hash is kept. Agreement PDF is view-only in site (no download
  affordance; screenshots cannot be fully prevented).


## Private Bit button + instant approval notifications (2026-12-22)

- Sally's Bit receive-money URL is stored only in
  `private_payment_settings` (RLS on, no direct anon/authenticated grants,
  no policies). She saves it once in the authenticated admin page via
  `admin_set_bit_payment_url`; `admin_bit_payment_status` returns only a
  boolean. The URL is never in public code, GitHub, or page source.
- `get_registration_status` (private token required, no PII) returns
  `bit_payment_url` only while `approved_pending_payment` inside the 24h
  window; pending/rejected/expired/cancelled/confirmed get NULL.
  `admin_approve_registration` refuses (`bit_not_configured`) until the URL
  is saved, so approval always reveals the button immediately. The student
  status page polls quietly every 10s while pending, so the button appears
  without a refresh. The button is labelled only "Bit" with an original
  app-style tile icon (not Bit's logo/artwork).
- New registrations and "I paid" taps enqueue `notification_outbox` rows in
  the same transaction (payload: no student PII). A Database Webhook calls
  the `notify-registration` Edge Function (shared-secret header), which
  reads name/phone with the service role only to email Sally instantly via
  Resend (secrets live in Supabase function secrets, never in the repo).
  Admin Realtime (RLS-gated) also surfaces requests instantly in
  `admin.html`, with optional browser notifications.
- Interim until Supabase is live: the signed request reaches Sally by the
  student's own email/Instagram/share send; she approves in reply and sends
  Bit details privately in that same conversation. There is no way for a
  static public page to reveal a secret button after approval without a
  backend — that is exactly what migration 009 + the Edge Function provide
  once activated.
