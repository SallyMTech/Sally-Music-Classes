# Testing

## Automated unit tests (run 2026-12-20)
Command: `npm test` (`node --test tests/logic.test.mjs`) — **18/18 passed**
(approval-before-Bit update 2026-12-20; earlier additions below):
five Friday slots/times; initially only earliest two visible; second taken
first → only gap remains (no third opens); first taken → next pair; gap
refill (1+3 taken → only 2); contiguous progress; all full → waitlist;
start-month = month beginnings; registration validation; **Bit NEVER
before Sally approves** (pending_approval/rejected/expired/cancelled →
false; approved inside 24h window/confirmed → true; no terms → false);
48h/24h policy constants; transitions (pending_approval cannot skip to
confirmed); double booking prevented, approve→confirm flow, reject/expiry
free the slot; no static Bit button in index.html, status-link + admin
approve/reject wiring present.
`npm run check` (node --check booking/admin/logic) — passed.
Payment-summary additions: `paymentSummary(startMonth)` first due =
chosen start month ₪450 on its 1st, next due the following 1st (incl.
Dec→Jan), annual term, invalid month rejected, no invented end/total;
UI summary re-renders on start-month change and in the Bit step.
Terms/annual additions: registration invalid without terms agreement or with
wrong terms version; waitlist requires agreement; Bit never shown without
`terms_agreed_at` even with an active hold/confirmed status;
`REGISTRATION_TERM='annual'`; terms PDF base64 asset decodes byte-for-byte
to SHA-256 `02b2f353…edd35`; index.html contains annual-registration Arabic
wording, an initially-unchecked `#termsAgreed` checkbox, and the PDF link.

## SQL tests (to run in Supabase SQL editor after migration)
`supabase/tests.sql` runs in a rolled-back transaction and asserts:
registration without terms agreement and with wrong terms version rejected
(`terms_not_agreed`); initial pair only; booking a not-yet-open slot rejected by DB
(`slot_not_open_yet`); second-first leaves only the gap; double booking
rejected (`slot_unavailable`); contiguous fill to full; waitlist opens and
join succeeds with position, no payment created; terms agreement +
`registration_term='annual'` + version/hash stored on registrations and
waitlist; **approval-before-Bit**: new registration is
`pending_approval` with `bit_allowed=false`, ≥48h hold, status token
issued; token status lookup shows no Bit; wrong token rejected
(`registration_not_found`); pre-approval payment marking rejected
(`not_approved`); non-admin approve/confirm rejected (`forbidden`);
only the token hash is stored, never the raw token.
Status: **not yet run against a live Supabase project** (none exists yet);
must be run during SETUP and results recorded here.

## Manual acceptance checklist (after setup)
- [ ] Public page shows at most two slots, never the full Friday table
- [ ] After registering: status link shows pending approval, NO Bit button
- [ ] Sally approves in admin → status link shows Bit (24h deadline)
- [ ] Sally rejects → slot frees, student status shows rejected, no Bit
- [ ] 48h approval expiry / 24h payment expiry release the slot
- [ ] Second browser registering same slot gets "no longer available"
- [ ] Admin login works; non-admin cannot read students
- [ ] Confirm/cancel/payment-received/progress flows in admin
- [ ] All-full state shows waitlist, no Bit request
- [ ] Terms PDF opens from the form; submit without ticking agreement is
      blocked with a clear Arabic message (registration and waitlist)
- [ ] Admin shows terms agreement status/date/version per registration
- [ ] Changing start month updates the required-payment summary (first
      ₪450 for that month, then ₪450 on each following 1st); first payment
      record in admin has period_month = chosen start month

## Music World Phase 1 (2026-12-20)
`npm test` now **26/26 passed** (18 registration + 8 games): note names/
frequencies (دو..سي, A4=440); difficulty choices/reference rules (advanced
= no reference); major/minor step patterns + octave; fixed awards, wrong
answer earns 0; guest XP/coins/badges with idempotent repeat (same
question pays once); 2 playable + 3 locked islands; games page RTL +
guest-local label + no booking/Bit code; synthesized audio only (no audio
files); ledger migration RLS/idempotency assertions.
Manual checks still needed on a real device: mobile Safari/Chrome audio
after tap, RTL/LTR toggle, sound/volume, touch targets, offline behavior
(guest progress persists in localStorage; page itself needs hosting).
Playable preview: `games.html` in this repo (open via the deployed static
site or any static server). Not launched publicly — Sally approves launch.

## Professional academy UX (Issue #3) + Note Runner (2026-12-20)
`npm test` now **35/35 passed** (18 registration + 8 games + 6 UX +
3 runner): semantic bilingual nav/sections; piano/voice/theory programs
with no invented claims/availability; Sally's real logo + cream/burgundy
identity; registration/student/games separation with rules preserved
(no static Bit, terms checkbox unchecked, approval wording); i18n RTL
default + English LTR toggle persisted + dynamic booking re-render;
skip link/focus-visible/aria-live/radiogroup/reduced-motion/responsive
breakpoints. Runner: lane switching, note collection, jumping rests,
heart loss/failure, quest stage unlocks, idempotent awards/badges,
canvas + swipe + arrow keys, original branding only (no RuneScape/
Temple Run strings or assets).
`npm run check` passed (booking/admin/logic/games/site).
Local static-serve smoke test: `index.html`, `games.html`,
`assets/logo.jpg.b64` all 200; every static element ID referenced by
booking/site/games JS resolves (recheck/paid buttons are created
dynamically by the status flow).
**Not yet done (honest):** screenshot/visual checks at 375/390/768/1440
and real-device runner touch/audio — no browser available in this
environment; do during manual acceptance before launch. Site remains
unpublished as a final system until Supabase + Sally approval.

## Composer Detective + Music Logic (2026-12-20, Sally's request)
`npm test` now **38/38 passed** (3 new game tests): 8 public-domain
composer excerpts with valid synthesized note data/hints/facts/eras;
beginner 3 choices + hint, advanced composer+piece 4 choices + no hint;
composer badge after 5 correct; logic bank covers symbols/instruments/
eras/logic with explanations; advanced generated next-note sequences are
logically correct; logic badge after 5 correct; hint button + synthesized
excerpt playback wiring, still no audio files/recordings.
`npm run check` passed. Local static serve smoke: `games.html` 200 with
hint button present. Real-device audio/touch checks still pending manual
acceptance; nothing published as final without Sally's approval.

## Unified content pages + Knowledge + Bagrut (2026-12-20)
`npm test` now **44/44 passed** (6 new content tests): one-site navigation
on index/games/all content pages; Arabic page artists/maqam/rhythm/tarab
with no-lyrics note; Classical eras/composers/forms/listening guide +
Composer Detective link; Knowledge encyclopedia topics (pitch→history),
glossary, level checklists with local persistence, quizzes; Bagrut tracks,
grades 10–12 roadmap, recital + written work, Hebrew terms, sources and
verify-current-circular disclaimer; identity/rules preserved (no static
Bit, no nerdy jargon). `npm run check` passed. Local serve smoke: index,
games, arabic-music, classical-music, knowledge, bagrut, CSS, site.js
all 200. Bagrut facts checked 2026-12-20 against the Musicians' Union
guide summarising the Ministry inspector's recital circular (official
Ministry pages returned 404 via fetch; guide cited on-page) and approved
school-major pages. Real-device/visual checks still pending manual
acceptance; nothing published as final without Sally's approval.

## Professional polish pass (2026-12-20)
`npm test` now **53/53 passed** (9 new polish tests): exact copyright
footer + OG/theme meta on all 7 pages; Minuet in G credited to Christian
Petzold (BWV Anh. 114); background-music pieces BWV 846/K.545/WoO 59 with
IMSLP links, no autoplay; practice tools wired; 44px/focus/reduced-motion
CSS; migration 005 security hardening assertions; admin stats/empty
states; editorial hero copy. `npm run check` passed (incl. new JS files).
Local serve smoke: all pages + new JS/CSS 200. Live SQL/device checks
still pending Supabase + manual acceptance.

## Composer/artist images
- Portraits from Wikimedia Commons only: classical composers public domain; Fairuz/Umm Kulthum/Abdel Wahab/Sayed Darwish public domain; Zaki Nassif CC BY 3.0 (SabahTheLegend); Assi Rahbani CC BY-SA 3.0 (Novalib2); Wadih El Safi CC BY-SA 3.0 (Ayham tnnary); Sabah Fakhri CC BY-SA 3.0 (Attar-Aram syria); Mansour Rahbani via Commons file page licence. Credits + alt text on pages; tests/images.test.mjs.

## Signed agreement 2026-2027 + proportional renewal (2026-12-20)
Sally replaced the agreement with `upload.pdf` (הסכם הרשמה 2026-2027, 5
pages, 37 lessons, ₪450/month x 10 months Sep-Jun = ₪4,500, no
registration fee). Her instruction: view-only in the site, NO download;
student/parent must open/read it, type אני מאשר/ת / أنا موافق, give
signer name/ID/date (parent/guardian under 18) and DRAW a signature;
signature recorded; otherwise registration is impossible.
Implemented: embedded viewer (toolbar/navpanes hidden, no download link;
honest limit: screenshots cannot be fully prevented), typed-agreement +
signer fields + signature pad in `index.html`/`js/booking.js`, validation
in `js/logic.mjs`, migration `202612200006_signed_agreement.sql`
(`agreement_signatures` bytea PNG, RLS admin-only, hash/version/timestamp,
IP hash only; RPCs reject `signature_required`/`terms_not_agreed`, old
signatures dropped; admin signature viewer RPC + dashboard).
Terms version `sally-music-agreement-2026-2027-v1`, SHA-256
`f154dce663d07b306b96be830450ed11ce0603217fed838acdb0708c9e6675f6`.
Proportional renewal: start from current/chosen month through Jun 2027,
dynamically recalculated (Dec 2026-Jun 2027 = 7 x ₪450 = ₪3,150,
26 proportional lessons; full Sep-Jun = ₪4,500/37). Server computes and
records start_month/months/total/lessons on the signature row.
Tests: `npm test` 57/57; SQL tests updated (unsigned/minor-self rejected,
signature+proportional stored) — still to run live in Supabase.
ChatGPT: please review migration 006 + viewer/signature UX.


**Agreement period correction (Sally, 2026-12-20):** January–June 2027 only. Start options are Jan–Jun 2027 and recalculate monthly; January start = 6 × ₪450 = ₪2,700 and about 22 lessons. December 2026 is not a start month. Enforced in `js/logic.mjs` and migration `202612200007_agreement_jan_jun_2027.sql`.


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
~22 lessons; start options Jan–Jun 2027 recalculated monthly).

## Musical terms + slogan (2026-12-20)
`tests/terms.test.mjs`: audits every Arabic/Hebrew string on all pages
(incl. nav/footer/admin) and in JS against `js/musical-terms.mjs` — every
occurrence of every musical term must have the English beside it, no
exceptions; glossary Arabic / Hebrew (English); game labels; slogan in
hero + all footers trilingual. Suite: 74/74.

## No large piano picture (2026-12-20)
Removed full-width piano band below hero; `tests/legal.test.mjs` asserts index/CSS contain no piano-band/Konzerthaus grand-piano image.

## Simple classic design (2026-12-20)
Less clutter overrides in css/styles.css; tests assert no hero-notes clutter and no duplicate main-nav links.

## Minimalist classic design (2026-12-20)
`tests/legal.test.mjs` asserts minimalist overrides in css/styles.css +
css/games.css (no piano-keys strip, no shadows, 880px measure) and that
trilingual markup remains on index/games/harmony.

## TTS speed (2026-12-20)
Default rate 1.2× with 0.75/1/1.2/1.5 control asserted in tests/legal.test.mjs.

## Top headings restored (2026-12-20)
`tests/legal.test.mjs` asserts all 8 public pages carry the same 11 top
headings in the original order, nav appears before `<main>`, restored-heading
CSS is present, and minimalist design overrides remain.

## Listen piano + female voice (2026-12-20)
`tests/legal.test.mjs` asserts piano toggle (aria-pressed), ducked level
0.045, female-voice scoring lists (female preferred over male), pitch 0.95, sentence chunking, background-music duck, and stop-sync (cancel+stopPiano, end fade). `npm run check`
now includes `node --check js/listen.js`. Real-device voice availability
varies; manual check on Sally's iPhone still recommended.

## Bach background on open (2026-12-20)
`tests/polish.test.mjs` asserts first-interaction start
(pointerdown/touchstart/keydown), remembered toggle (`sally-bg-music`),
duck to 12% (`ducked ? base * 0.12`), trilingual Bach labels, and
listen.js duck(true/false) with no hard background stop. Suite: 84/84.

## Games world expansion 2026-12-20
90/90 tests: nine playable islands, interval choices/answer/range, rhythm
perfect/sloppy/empty scoring, piano+memory sequences, deterministic daily
challenge, mastery stars, level progress, combo bonus/reset, female-voice
listen preference with piano bed (source assertions in legal/ux suites).
Manual still needed: real-device touch timing (rhythm pad, piano keys),
audio levels on iOS Safari/Chrome.

## Harmony progression path (2026-12-20)
92/92 tests: five levels with >=2 questions each, every wrong choice has a
trilingual mistake explanation, wrong-answer feedback includes the mistake
and correct answer, adaptive up/down with floor/ceiling, next question from
current level, page wiring (`#harmony-path-game`, localStorage key).
Manual still needed: real-device play-through and audio on iOS Safari.


- Female narration: embedded AR/EN/HE recordings for 10 key sections decode
  to valid MP3s; listen.js has no male-voice fallback (iOS Maged fix).

## Exact agreement Jan–Jun 2027 (2026-12-21)
Sally supplied the full 17-section Hebrew agreement verbatim. It is now the
ONLY agreement: `js/agreement-text.mjs` (`AGREEMENT_TEXT`), rendered
view-only in the registration form with no download affordance; the old PDF
asset and paraphrased agreement summary were deleted. Version
`sally-music-agreement-2027-01-06-v2-public-redacted`, SHA-256
`16e2b8d40f395fadbc88ba5ad017d82ac888430ebedea8eebbe2341f2849fa18`.
Typed agreement + §14 checkbox + §§14–16 fields + drawn signature are
mandatory in UI/logic/DB (migration 008); January start = 20 Friday lessons
after the six listed holidays, ₪2,700, one makeup lesson per §7.

## Live E2E approval/Bit test plan (prepared 2026-12-22, not yet run)
Preconditions: migrations 001–011 applied; status probe with fake
id/token returns `registration_not_found` (not 42702/42883); Sally can
log into admin.html as sallyghcontact@gmail.com; Bit configured=true.
Cleanup is possible, so a real slot may be held briefly: admin reject /
cancel frees the slot immediately (earliest-two reopens); verify with
get_slot_availability before and after. Do NOT pay real money.
1. Baseline: availability = 11:45 + 12:30 available, waitlist closed.
2. Register clearly-labelled test student (name "TEST — delete me",
   Sally's own phone/email) for 11:45, sign agreement, submit.
   Expect: pending_approval, private status link, NO Bit button/URL.
3. Availability now: 12:30 + 13:15 only (earliest-two, contiguous).
4. Sally approves in admin.html. Within ~10s status page (no refresh)
   shows Bit tile + ₪450 only; do not complete payment.
5. Tap "I paid by Bit" only if testing that state; then Sally does NOT
   confirm receipt. Instead admin-cancel/reject the test registration.
6. Cleanup verify: status no longer approved, Bit URL null again,
   availability back to baseline 11:45 + 12:30. Delete/ignore test
   student row per admin tools; note registration id in COLLABORATION.
7. Negative checks: wrong token → registration_not_found; anon SELECT
   on registrations/private_payment_settings → 401; no Bit URL in
   page source/repo.
Email step (Resend/Edge Function) tested separately once deployed;
until then expect admin Realtime only, outbox row pending.
