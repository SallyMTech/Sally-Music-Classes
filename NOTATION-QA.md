# Music notation QA — 2026-12-31

## Reference standard and scope
- Elaine Gould, *Behind Bars: The Definitive Guide to Music Notation* (Faber Music, 2011): https://www.fabermusic.com/shop/behind-bars-the-definitive-guide-to-music-notation-p6284
- Elaine Gould, *Behind Bars: General Conventions* (Faber Music, 2023): https://www.fabermusic.com/shop/behind-bars-general-conventions-p462723
- Gardner Read, *Music Notation: A Manual of Modern Practice*, 2nd ed. (1969): https://books.google.com/books/about/Music_Notation.html?id=pGQJAQAAMAAJ
- Open Music Theory, freely accessible fundamentals: https://viva.pressbooks.pub/openmusictheory/chapter/notating-rhythm/ and https://viva.pressbooks.pub/openmusictheory/chapter/simple-meter-and-time-signatures/

The publishers' publicly accessible descriptions and bibliographic listings establish the reference scope; detailed implementation is checked against conventional notation and the open theory reference. Full licensed copies of Gould and Read were not available, and their example scores were not copied. This is an implementation audit, not certification of every page against every rule.

## Verified and corrected
- Reviewed the common harmony notation renderer, typed pitch/octave overrides, and its playback timing. The tested HTML contains 309 listening controls, including repeated/slow variants, not 309 unique compositions.
- Meter-dependent values are now calculated in quarter-note units. 2/2 uses half-note beats; 12/8 uses four dotted-quarter beats; 3/8 uses eighth-note values; 3/2 uses half-note beats. Dots and stem/flag types follow the resulting value. Play and draw continue to share one meter plan.
- The pitch spelling in the current key signature takes precedence over a default sharp if there is no explicit override. Overrides retain precedence. Every declared spelling in the checked buttons encodes the original MIDI pitch and octave.
- Accidentals reset at the barline and are independent per staff and octave; a tied altered pitch continuing into the next measure does not require a duplicate accidental or establish it for newly attacked notes. Courtesy signs are parenthesized. An explicit natural is handled as a pitch spelling, rather than repeatedly printing a natural glyph.
- Five new regression tests check meter, pitch spelling, staff-local accidentals, ties over barlines, and the pitch and duration invariants of all 309 listening controls.

## Test evidence
At the pinned base commit ccd3ca3751df3307d264e7bade942fae754c8711, with the renderer patch and new test, ran:
```
node --test tests/harmony.test.mjs tests/harmony-content-audit.test.mjs tests/harmony-section-games-2026-12-31.test.mjs tests/pd-examples-2026-12-31.test.mjs tests/games.test.mjs tests/notation-engraving-audit.test.mjs
```
Result: **66 passed, 0 failed**. JavaScript syntax check passed. A visual browser smoke test could not be completed because the local Chromium executable was missing. No live deployment was requested or performed.

## Remaining review before claiming publication-grade engraving
- Check every page/score visually on phone and desktop, especially crowded accidentals, clef font rendering, ties and ledger lines. The hand-drawn instructional renderer is not a full engraving engine (no general-purpose beams, rests, tuplets or variable note-by-note rhythms). Do not treat simplified harmonic reductions as facsimiles; original historical rhythm, articulation, fingering and details must be independently checked against a clearly identified public-domain edition.
- Verify each named repertoire example against the identified original source, including all pitches, rhythm and measure numbers, and confirm the source edition of any score image. The tests above ensure internal consistency, not historical fidelity.
- Review the bilingual/trilingual theory and answer explanations lesson by lesson, especially exceptions in tonal-harmony practice and non-Western notation conventions. For comprehensive verification, obtain licensed copies of the books or the relevant user-supplied pages and perform a visual editorial pass.


## Joint review follow-up — 2026-12-31
- Coordinated with Muse through shared Issue #6; source-edition fidelity and real iPhone review requested, not yet independently confirmed.
- Live desktop-browser audit: 309 listening buttons, 39 section game entry buttons, 30 of 30 sourced blocks duplicated their notation figure for normal/slow playback. First lesson quiz remained open on answer and across AR/EN/HE changes; map button remained bottom-right in all three languages. This checks the existing public site, not the unpublished patch or iOS Safari.
- Shared normal/slow score controls now reuse the same figure when notation inputs match; tested all 30 pairs. Repeated melodic notes and identical chord attacks no longer become one held note. Common tones in distinct chordal voices and explicit enharmonic reinterpretations retain ties; drawing and scheduling use the same policy. Adaptive-path audio now uses the same meter as its notation.
- Restored read-only GitHub Actions quality gate for public repository only; no deploy step, no private runner. Full GitHub check succeeded: 237 tests passed, zero failed (run 52964784309, job 163986120048). All 120 narration manifest objects and shop imagery have matching repository paths; full asset assertions passed in CI.
- Bump script URL and service worker cache to avoid stale Harmony renderer. No curriculum text, recordings, registration, payment or access settings changed. No auto-publish.
- Still verify new shared score layout visually after integration, source-edition fidelity and original rhythm of historical reductions, and real iPhone audio/touch behavior. Existing simplified examples must not be represented as exact historical scores. The narrated introduction should distinguish original instructional text from independently sourced reductions; coordinate exact-text Arabic narration regeneration rather than silently replacing narrated text.
