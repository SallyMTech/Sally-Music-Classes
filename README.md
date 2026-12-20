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
  beginning of a month, ₪450/month due on the 1st, Bit only.
- The DB creates a 60-minute pending hold and confirms availability
  **before** the Bit button is shown. Unique partial index + transactional
  RPC prevent double booking race-safely. Personal Bit cannot auto-deduct
  or verify payment; Sally marks payment received in the admin dashboard.
- All five slots full → waitlist (stored securely, admin-visible, ordered;
  no Bit payment requested).
- Admin dashboard (`admin.html`): Supabase Auth login, RLS-gated; manage
  registrations, payments, waitlist, and student progress.

## Docs
`SETUP.md` (Sally's activation steps) · `SECURITY.md` · `TESTING.md` ·
`COLLABORATION.md` (brief + review questions for ChatGPT)
