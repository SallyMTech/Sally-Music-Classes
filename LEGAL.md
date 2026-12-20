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
1. Agreement PDF still describes Sep 2026–Jun 2027, 37 lessons, ₪4,500,
   cheques/bank transfer, while site sells Jan–Jun 2027, ~22 lessons, ₪2,700,
   Bit. Site summary now states which applies, but a signed addendum/new
   agreement version is the clean fix. PDF is Hebrew-only — provide AR/EN
   translation or warning + questions process; state controlling language.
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
