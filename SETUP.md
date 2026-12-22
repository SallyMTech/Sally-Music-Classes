# Setup — Sally's exact activation steps

The code is complete, but the central database is **not live** until these
steps are done. Nothing here requires sharing passwords or secret keys.

**Status 2026-12-22:** Sally created the free Supabase project and
migrations 001–009 ran successfully. Project URL (public, not a secret):
`https://aolcfibkpvwaoiusmaeo.supabase.co` and the publishable key are
set in `js/config.js` (`supabaseUrl` / `supabaseAnonKey`), so central
registration is ON. Verified live: `get_slot_availability` RPC returns
the earliest two Friday slots (11:45–12:30, 12:30–13:15). Admin user + `profiles` admin row created, public sign-ups disabled,
and Sally's private Bit link saved in the DB (configured=true) on
2026-12-22. Live E2E probing then found `get_registration_status`
failing for every caller (42702 ambiguous `bit_payment_url`), so the
approved Bit button could never appear. Migration 010 was applied
2026-12-22; re-probing then found `digest()` unresolved (42883 —
pgcrypto lives in the `extensions` schema, functions pin
search_path=public), which also breaks registration submit. Run
migration `202612220011_fix_pgcrypto_search_path.sql` in the SQL
Editor next, then re-probe status with a fake id/token (expect
`registration_not_found`, not 42883), then step 8 (instant email —
Edge Function not deployed yet, returns 404) and step 10
(end-to-end test, plan in TESTING.md). Do not invite real
registrations until migrations 011+012+013+014 are applied and step 10 passes.
Migration 011 applied 2026-12-22; E2E submit then failed generic:
root cause registration_term check still ='annual' (002) while 008
inserts 'jan_jun_2027' (23514). Run migration
`202612220012_fix_registration_term_check.sql` next, then E2E.
Migration 012 applied 2026-12-22; exact-payload probe (slot 1) then
revealed 42702 ambiguous `status` in create_registration (RETURNS
TABLE(status) vs unqualified slot_assignments.status) -- this masked
012. Run migration `202612220013_fix_status_ambiguity.sql` next
(also qualifies admin approve + mark-payment), then E2E.
Migrations 013 applied 2026-12-22; TEST registration then submitted OK
(pending approval, no Bit). Sally's admin dashboard then failed with
`permission denied for table slots` (005 revoked slots from everyone;
admin.js embeds slots(starts_at,ends_at)). Run migration
`202612220014_admin_slots_read.sql` next (authenticated SELECT gated by
admin-only RLS policy; anon stays revoked), then Sally refreshes
admin.html and approves the TEST registration.

1. ✅ DONE 2026-12-22 — free project created (DB password stays private;
   never send it to Muse/ChatGPT or commit it).
2. In Supabase → SQL Editor, paste and run, in order:
   `supabase/migrations/202612200001_registration_system.sql`, then
   `supabase/migrations/202612200002_terms_agreement.sql`
   (annual-registration terms agreement enforcement), then
   `supabase/migrations/202612200003_approval_before_bit.sql`
   (Sally approves before any Bit step; 48h approval hold, 24h pay window),
   then `supabase/migrations/202612200004_game_progress.sql`, then
   `supabase/migrations/202612200005_security_hardening.sql`, then
   `supabase/migrations/202612200006_signed_agreement.sql`, then
   `supabase/migrations/202612200007_agreement_jan_jun_2027.sql`
   (agreement Jan–Jun 2027 only; Jan start 6×₪450=₪2,700, 20 lessons), then
   `supabase/migrations/202612210008_exact_agreement_jan_jun_2027.sql`
   (exact verbatim agreement, §§14-16 fields, holidays/makeup), then
   `supabase/migrations/202612220009_private_bit_notifications.sql`
   (private Bit button released only after Sally approves + instant
   new-request notification outbox)
   (view-only signed 2026-2027 agreement + proportional renewal)
   (Music World student progress/coin ledger; guest games work without it).
3. Supabase → Authentication → Users: create Sally's admin user
   (email + password). Copy her user UUID, then in SQL Editor run:
   `insert into public.profiles(id,role) values ('<UUID>','admin');`
4. Authentication → Providers/Settings: disable public sign-ups after
   Sally's admin account exists (students register without accounts).
5. Project Settings → API: copy the **Project URL** and the
   **anon / publishable key** (safe to expose with RLS on).
   ⚠️ Never copy/commit the **service_role** key.
6. Put those two public values into `js/config.js`
   (`supabaseUrl`, `supabaseAnonKey`) and push / ask Muse to push.
7. Deploy the static files (GitHub Pages from this repo, or Vercel).
   Note: GitHub Pages on a private repo needs a paid GitHub plan; Vercel
   free tier can deploy from the private repo.
8. Instant request email (so Sally can approve right away):
   a. Create a free Resend account, verify a sender, create an API key.
      (Resend is only the email sender; no student payment goes through it.)
   b. Deploy the Edge Function: Supabase dashboard → Edge Functions →
      deploy `notify-registration` from
      `supabase/functions/notify-registration/index.ts` (or
      `supabase functions deploy notify-registration` with the CLI).
   c. Edge Functions → Secrets: set `NOTIFY_WEBHOOK_SECRET` (invent a long
      random value), `RESEND_API_KEY`, `NOTIFY_EMAIL_TO` (Sally's inbox),
      `NOTIFY_EMAIL_FROM` (verified sender). Never commit these values.
   d. Database → Webhooks → create webhook: table `notification_outbox`,
      event INSERT, type Supabase Edge Function `notify-registration`,
      add header `x-notify-secret` with the same secret value.
   Until this is done, requests still appear instantly in `admin.html`
   (Realtime + optional browser alerts) and outbox rows stay `pending` —
   nothing is lost, but no email is sent.
9. Save the private Bit link: log in to `admin.html`, paste Sally's Bit
   receive-money link once in «زر Bit الخاص» and save. It is stored only
   in the database, never in this repo or the public site. Approval is
   blocked until it is saved, so an approved student always sees the
   Bit button immediately on their private status link.
10. Test the approval flow: register a test student → Sally gets the email
    at once and the request appears in `admin.html` → student status link
    shows "waiting for Sally's approval" and **no Bit button** → approve in
    `admin.html` → the Bit button appears on the student's status page
    within ~10 seconds without refreshing (24h window) → pay/tap "I paid"
    → Sally gets a second email → confirm Bit receipt in admin →
    `confirmed`. Also test reject (slot frees, no Bit ever shown) and that
    the Bit URL appears nowhere in the public site/repo source.
11. Optional: run `supabase/tests.sql` in the SQL editor (rolls back).

Safe to give Muse: Project URL + anon/publishable key.
Never give anyone: DB password, service_role key, admin password.
