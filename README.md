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
- **Approval before Bit (Sally confirmed ChatGPT's Issue #2 idea):**
  registering creates a `pending_approval` hold (slot held **48 hours**)
  and gives the student a private status link (registration id + token;
  DB stores only the token's SHA-256 hash, status RPC returns no PII).
  **No Bit button exists before Sally approves** in the admin dashboard —
  enforced in UI, `canShowBit()`, and DB (`bit_allowed=false`,
  `mark_payment_submitted` raises `not_approved`). On approval the student
  has **24 hours** (`approved_pending_payment`) to pay ₪450 via Bit from
  their status link and tap "I paid"; Sally then confirms Bit receipt →
  `confirmed`, first payment record = start month, received. Reject or
  expiry in either stage releases the slot. Unique partial index +
  transactional RPC prevent double booking race-safely. Personal Bit
  cannot auto-deduct or verify payment.
- All five slots full → waitlist (stored securely, admin-visible, ordered;
  no Bit payment requested).
- **Exact agreement Jan–Jun 2027:** Sally's verbatim 17-section Hebrew
  text (`js/agreement-text.mjs`, version
  `sally-music-agreement-2027-01-06-v1`, SHA-256
  `47f6a6f117e4ed0b188e8264f7bf1e7579f85f78b9adfb6041b725a7eb01e3c5`) is the
  only agreement, rendered view-only with no download affordance. Typed
  agreement + §14 checkbox + §§14–16 fields + drawn signature are mandatory
  in UI, logic, and DB RPCs; no hold/Bit without them. January start = 20
  Friday lessons after listed holidays, ₪2,700, one makeup lesson (§7).
- Admin dashboard (`admin.html`): Supabase Auth login, RLS-gated; approve/reject pending registrations (Bit opens only after approval),
  confirm Bit receipt, and manage payments, waitlist, and student progress.

## Docs
`SETUP.md` (Sally's activation steps) · `SECURITY.md` · `TESTING.md` ·
`COLLABORATION.md` (brief + review questions for ChatGPT)

## Sally Music World — Phase 1 games (`games.html`)
Separate from booking (booking rules untouched). Original cream/burgundy/
gold world map, Arabic RTL default + English LTR toggle, mobile-first.
Playable: **Note Detective** (synthesized note, choose دو ري مي فا صول لا سي;
beginner/medium play reference دو first, advanced = absolute pitch),
**Scale Explorer** (recognize major/minor by ear; build mode taps Whole/
Half steps in order), **Note Runner Adventure** (original 3-lane musical
runner with quest stages), **Composer Detective** (listen to synthesized
public-domain classical excerpts — Beethoven, Mozart, Bach, Pachelbel,
Vivaldi, Brahms, Tchaikovsky — and guess the composer and/or piece from
choices, with hints and fun facts; no copyrighted recordings), and
**Music Logic Challenges** (symbols, instruments, eras, next-note logic).
Rhythm Quest, Interval Lab, Piano Adventure are
locked "coming soon" islands. Web Audio synthesized tones only, started
only after a user tap; sound on/off + volume; replay; clear feedback; no
punitive streaks. Virtual coins/XP/levels/badges + avatar color/accessory.
**Guest progress is local to the device and labeled as such.** Virtual
only: no real-money purchases, gambling, loot boxes, chat, or public
child profiles. Authenticated phase: migration
`202612200004_game_progress.sql` (progress + append-only coin ledger +
badges, RLS own-rows/admin-read, `award_game_answer` RPC with server-fixed
amounts and unique idempotency key so repeats never pay twice).

## One unified site: content pages
Games live inside the main site navigation (one site, Sally's name only):
- `arabic-music.html` — Fairuz, Zaki Nassif, the Rahbanis, Umm Kulthum,
  Abdel Wahab, Sayed Darwish; maqam (Rast/Hijaz/Bayati/Nahawand), Arabic
  rhythm (iqa'), tarab, takht instruments, listening guide. No copyrighted
  lyrics or recordings.
- `classical-music.html` — eras (Baroque→contemporary), Bach/Mozart/
  Beethoven/Chopin/Debussy, musical forms, listening guide, link to
  Composer Detective.
- `knowledge.html` — Music Knowledge encyclopedia/roadmap: pitch, staff,
  rhythm, scales/maqam, intervals, chords, harmony, dynamics, form,
  instruments, ear training, sight-reading, smart practice, history,
  glossary, level checklists (guest-local), quizzes linking the games.
- `bagrut.html` — Israel Music Bagrut preparation: school major
  (מגמת מוזיקה) vs external recital Bagrut (בגרות רסיטל, 5 units, grade 12),
  grades 10–12 roadmap (theory/ear/history/harmony/ensembles), recital +
  written work (עבודה נלווית), Arabic explanations with Hebrew terms,
  checklists, mock quizzes and ear-drill links. Guidance summarised from
  Ministry of Education inspector-circular reporting (Musicians' Union
  guide, updated) and approved school-major pages; **always verify the
  current year's חוזר מפמ"ר and school Bagrut coordinator** — dates and
  requirements change yearly. Nothing here replaces official guidance.
All pages bilingual Arabic RTL / English LTR, professional + fun identity,
all registration/approval/payment rules preserved.


**Agreement period correction (Sally, 2026-12-20):** January–June 2027 only. Start options are Jan–Jun 2027 and recalculate monthly; January start = 6 × ₪450 = ₪2,700 and 20 lessons. December 2026 is not a start month. Enforced in `js/logic.mjs` and migration `202612200007_agreement_jan_jun_2027.sql`.


**Trilingual + Sally Music World branding (Sally, 2026-12-20):** the whole
unified site is Arabic (RTL, default) / English (LTR) / Hebrew (RTL) via a
persisted three-button switcher on every page (index, Arabic Music,
Classical Music, Knowledge, Bagrut, Harmony, Sally Music World games,
admin). Every `data-ar` string has `data-en` + `data-he`; dynamic booking,
practice tools, background music, harmony feedback, games data/questions
and the admin dashboard render Hebrew too (he-IL dates/numbers). Sally
Music World is branded prominently: nav label on every page, a branded
banner with Sally's logo in the student area, and a branded games header.
Agreement period remains January–June 2027 only (6 × ₪450 = ₪2,700,
20 lessons; start options Jan–Jun 2027 recalculated monthly).

**Musical terms + slogan (Sally, refined 2026-12-21):** English in
parentheses only where it logically helps — a genuine musical term at its
first mentions on a page and in the glossary. Everyday words (lesson,
practice, piano, singing…), page/brand names, same-sounding loanwords and
endless repeats carry no English (`js/musical-terms.mjs`, audited by
`tests/terms.test.mjs`).
Slogan tagline in hero + footers: الموسيقى تُعلَّم بابتسامة ♪ /
Music is taught with a smile ♪ / מוזיקה מלמדים בחיוך ♪.

## Exact agreement Jan–Jun 2027 (2026-12-21)
Sally supplied the full 17-section Hebrew agreement verbatim. It is now the
ONLY agreement: `js/agreement-text.mjs` (`AGREEMENT_TEXT`), rendered
view-only in the registration form with no download affordance; the old PDF
asset and paraphrased agreement summary were deleted. Version
`sally-music-agreement-2027-01-06-v1`, SHA-256
`47f6a6f117e4ed0b188e8264f7bf1e7579f85f78b9adfb6041b725a7eb01e3c5`.
Typed agreement + §14 checkbox + §§14–16 fields + drawn signature are
mandatory in UI/logic/DB (migration 008); January start = 20 Friday lessons
after the six listed holidays, ₪2,700, one makeup lesson per §7.
