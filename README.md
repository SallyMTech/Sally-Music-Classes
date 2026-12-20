# Sally Music Classes

Official website + central registration system for **Sally Music Classes**
(piano, vocal, music theory). Private collaboration workspace for Sally,
Muse, and Sally's ChatGPT. Read `COLLABORATION.md` first.

## Architecture
- Static frontend (`index.html`, `admin.html`, `css/`, `js/`) deployable on
  GitHub Pages or Vercel. Arabic RTL first, cream/deep-burgundy identity,
  Sally's logo prominent.
- Central database: **Supabase** (Postgres + Auth + Row Level Security).
  Schema/RPCs in `supabase/migrations/`. The old Muse static link cannot
  save to a central DB; this codebase is the deployable system. It goes live
  only after Sally creates a Supabase project and fills `js/config.js`
  (see `SETUP.md`). No service-role secret is ever committed.
- Registration: student registers name/phone, chooses ONE of only the
  **earliest two available** Friday slots (contiguous filling from 11:45,
  no gaps; full table never shown), fixed weekly all year, starts at the
  beginning of a month, ₪450/month due on the 1st, Bit only. The form
  dynamically shows the required payment from the chosen start month:
  first ₪450 for that start month (due its 1st), then ₪450 on the 1st of
  each following month, within the annual registration. No school-year
  end/total is stated (not documented). On confirmation the first payment
  record's `period_month` is the chosen start month.
- The DB creates a 60-minute pending hold and confirms availability
  **before** the Bit button is shown. Unique partial index + transactional
  RPC prevent double booking race-safely. Personal Bit cannot auto-deduct
  or verify payment; Sally marks payment received in the admin dashboard.
- All five slots full → waitlist (stored securely, admin-visible, ordered;
  no Bit payment requested).
- **Annual registration + terms agreement:** Sally's terms PDF
  (`assets/Sally_Music_Classes.pdf`, version
  `sally-music-terms-2023-2024-v1`, SHA-256
  `02b2f3530402720db20284a38c3b8fbfa639f0d2a5a6348e478b2be6b09edd35`) is linked
  in the registration form. The agreement checkbox starts unchecked and is
  enforced in UI, logic, and the DB RPCs (`terms_not_agreed`): no hold and
  no Bit step without agreement. `terms_agreed_at`/`terms_version`/
  `terms_sha256` + `registration_term='annual'` are stored and shown in the
  admin dashboard. Waitlist joining requires the same agreement (documented
  choice: it is the entry point to the same annual registration; still no
  Bit payment for waitlist).
  Binary note: the GitHub snapshot push is UTF-8-only, so the repo carries
  `assets/Sally_Music_Classes.pdf.b64`; the site decodes it to the exact PDF
  bytes (hash-verified in tests). The local source dir also holds the raw
  PDF; deploy both, the .b64 is what the page reads.
- Admin dashboard (`admin.html`): Supabase Auth login, RLS-gated; manage
  registrations, payments, waitlist, and student progress.

## Docs
`SETUP.md` (Sally's activation steps) · `SECURITY.md` · `TESTING.md` ·
`COLLABORATION.md` (brief + review questions for ChatGPT)
