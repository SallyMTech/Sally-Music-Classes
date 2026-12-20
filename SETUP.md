# Setup — Sally's exact activation steps

The code is complete, but the central database is **not live** until these
steps are done. Nothing here requires sharing passwords or secret keys.

1. Create a free project at supabase.com (choose a strong DB password and
   keep it private — never send it to Muse/ChatGPT or commit it).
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
   (exact verbatim agreement, §§14-16 fields, holidays/makeup)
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
8. Test the approval flow: register a test student → status link shows
   "waiting for Sally's approval" and **no Bit button** → approve in
   `admin.html` → reopen the status link → Bit button appears (24h window)
   → pay/tap "I paid" → confirm Bit receipt in admin → `confirmed`.
   Also test reject (slot frees, no Bit ever shown).
9. Optional: run `supabase/tests.sql` in the SQL editor (rolls back).

Safe to give Muse: Project URL + anon/publishable key.
Never give anyone: DB password, service_role key, admin password.
