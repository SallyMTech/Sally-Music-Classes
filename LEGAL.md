# Legal audit — Sally Music Classes (2026-12-20)

General information, not legal advice. Sally should have an Israeli lawyer review
the final agreement + privacy notice before accepting real registrations
(minors + ID numbers are involved).

## Verified OK
- **Music**: all audio is synthesized in-browser (Web Audio oscillators); no
  recordings/samples. Background pieces Bach BWV 846, Mozart K.545, Beethoven
  Für Elise and all Composer Detective excerpts (Beethoven, Mozart, Petzold,
  Pachelbel, Vivaldi, Brahms d.1897, Tchaikovsky) are public domain (life+70).
- **Texts**: original educational summaries; no song lyrics, no long quotations.
  Bagrut page carries source attribution + "verify current חוזר מפמ"ר" disclaimer.
- **Brands**: no Roblox/RuneScape/Temple Run on public pages (original game
  names/assets). Instagram/Bit/Bagrut used nominatively/descriptively.
- **Fonts**: Amiri + Cinzel, SIL OFL 1.1 via Google Fonts (no font files
  redistributed). Note: Google Fonts exposes visitor IPs to Google.
- **Code**: Supabase JS is MIT; version now pinned (2.120.1).
- **Classical portraits**: public domain (Haussmann, Krafft, Stieler,
  Wodzińska, Wegener, unidentified Vivaldi painter, Charles Reutlinger).
- **Sally logo/portrait**: provided by Sally herself for this site. Confirm
  photographer's permission for the portrait is documented.
- **Claims**: credentials/experience are Sally's own confirmed words; no
  superlatives/guarantees. "7 years" will go stale — review yearly.

## Fixed in this audit
- Fairuz 1971 AP photo (dubious PD claim) → Fairuz 1946, Sargon Boulos, PD.
- Assi Rahbani (dubious "own work") → wedding-day photo, Sargon Boulos, CC0.
- Mansour Rahbani missing attribution → Wajdi Shaya photo, CC BY-SA 4.0 credited.
- Sayed Darwish wrong credit → Al-Alam portrait, Khayr al-Din al-Zirikli, PD.
- Zaki Nassif + Sabah Fakhri: no verified licensed portrait exists on Commons
  (YouTube-screenshot provenance) → photos removed, name medallions shown.
- Tchaikovsky credit corrected Émile → Charles Reutlinger.
- Umm Kulthum / Abdel Wahab credits corrected to unknown author, PD (Egypt).
  Residual: PD-Egypt rationale is jurisdiction-specific; monitor.
- Footer copyright narrowed (third-party material excluded) + privacy link.
- New trilingual `privacy.html`: controller, data/purposes, processors
  (Supabase/Bit/Google Fonts/Wikimedia/jsDelivr), 90-day deletion for
  rejected/expired/withdrawn requests, rights, accessibility statement/contact,
  copy-of-agreement on request.
- Agreement copy made honest: no "cannot be downloaded" claim; period/payment
  summary (Jan–Jun 2027, manual monthly Bit after Sally approves) stated to
  apply for this period; "annual/full year" wording reconciled to Jan–Jun 2027.
- Privacy consent wording now references the Privacy Notice (privacy-v1).

## Still open (needs Sally / lawyer / live Supabase)
1. RESOLVED 2026-12-21: Sally supplied exact Jan–Jun 2027 agreement
   (20 lessons, ₪2,700, holidays, one makeup); it replaced the PDF/paraphrase
   verbatim. Hebrew-only text remains controlling as supplied; lawyer review
   still recommended before real registrations.
2. Record privacy-notice version + consent timestamp server-side (migration);
   consider dropping full ID number (or last-4 / only after approval, never
   for waitlist), masking ID in admin, audit-logging signature views, MFA,
   CAPTCHA/rate limiting, keyed HMAC for IP hash, status-token expiry.
3. Implement retention deletion/anonymisation job (policy published in
   privacy.html) once Supabase is live; run SQL/RLS tests live.
4. Bit: publish exact recipient display name, receipt process, mistaken/
   duplicate payment handling; use registration code, not student name, in
   payment note. Payment before approval does not reserve a place.
5. Bagrut: add last-reviewed date + non-affiliation/no-guarantee line; link
   official circular when available.
6. Accessibility: test signature-pad alternative, PDF screen-reader access,
   contrast/keyboard; confirm small-business exemption status before claiming
   compliance or exemption.

## 2026-12-22 Issue #5 — legal review + Shop concept catalog
- Sally via ChatGPT: legal audit + multilingual Shop (T-shirt, winter
  hoodie, sweatshirt, music manuscript notebook, reusable water bottle).
  Corrections applied: copyright year © 2027 only site-wide; mockups use
  the exact existing Sally Music Classes logo (monochrome versions for
  contrast); merchandise palette white/black/gray only — no burgundy or
  cream merchandise.
- Shop is a concept catalog only: every product Out of stock / غير متوفر /
  אזל מהמלאי, checkout/orders disabled, no prices invented, no product
  orders or payments collected, no spending.
- Before any sales are enabled, confirm with Sally + Israeli legal review:
  tax/business status, merchant details, shipping, product labeling,
  cancellation/returns disclosures, full price + mandatory terms before
  binding consent, secure confirmation to owner and customer. Official
  guidance linked on shop.html: gov.il returns + safe online buying.
- Registration flow preserved (choose time -> agreement review/sign ->
  Sally approval -> Bit only after approval); full lesson price/terms are
  shown before binding consent. No fabricated business details or
  compliance claims added; lawyer review still recommended (minors, ID
  numbers, privacy/data security, accessibility).

## Shop realistic concept images (2026-12-23)
- Sally asked for realistic shop images. The five product scenes in
  `assets/shop/` are original AI-generated blank-product images created
  for this site (no third-party stock photo, brand, person, or logo),
  with Sally's own supplied Sally Music Classes logo composited onto
  each product. They are labelled on shop.html (AR/EN/HE) as realistic
  concept images, not photos of products ready for sale. Everything
  remains out of stock with no prices, orders, or payments, so the
  images must not be presented as actual available stock; replace them
  with real product photos and full sale terms before any sale opens.

## YouTube music examples (2026-12-24)
- Sally asked for music examples from YouTube that may legally be put on
  the site. Approach: ordinary external links only, to performances
  published by the rights-holding ensemble/label or an authorised
  channel. Nothing is embedded (no iframe/player), downloaded, clipped,
  re-uploaded, or shown with copied thumbnails; each card credits the
  performer and label/ensemble, and the link opens YouTube in a new tab
  (`target="_blank" rel="noopener noreferrer"`).
- Harmony page (`#youtube-examples`): Bach BWV 253 and BWV 846
  (Netherlands Bach Society), Pachelbel Canon in D (Voices of Music),
  Chopin Prelude Op. 28 No. 4 (Mikhail Pletnev, Deutsche Grammophon),
  Wagner Tristan Prelude (Staatskapelle Dresden / Carlos Kleiber,
  Deutsche Grammophon via Universal Music Group), Debussy Clair de lune
  (Menahem Pressler, Deutsche Grammophon via Universal Music Group),
  Liszt Liebestraum No. 3 (Khatia Buniatishvili, Sony Classical).
- Piano Education already links Deutsche Grammophon / Sony Classical
  performances the same way. If a rights holder ever objects or a video
  is removed, delete that card/link; do not replace it with an
  unauthorised upload.

## YouTube referrals per Harmony lesson (2026-12-25)
- Sally asked for a YouTube explanation on every Harmony topic, then
  refined it: a video from a respectable university under each
  lesson. Each numbered lesson (1-30) now ends with one external
  link labelled «YouTube Referral» (Sally's wording, 2026-12-25;
  not "university explanation") to a university/conservatoire
  video: Seth Monahan
  (Yale School of Music), Victoria Malawey (Macalester College,
  Multimodal Musicianship open textbook), YaleCourses (Yale
  University, Craig Wright), Berklee Online (Berklee College of
  Music), and Dr. B / Christopher Brellochs (SUNY Schenectady),
  credited by presenter and institution with a trilingual
  watch-focus line. Same legal method as above: ordinary external
  links opening YouTube in a new tab
  (`target="_blank" rel="noopener noreferrer"`); nothing embedded,
  downloaded, clipped, re-uploaded, or shown with copied thumbnails,
  and no video text/transcripts copied. If a rights holder objects
  or a video is removed, delete that box/link; do not replace it
  with an unauthorised upload.
