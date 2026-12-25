// Sally Music Classes — original tonal-harmony curriculum logic.
// All lessons, examples and exercises here are original to Sally Music
// Classes. "Harmony and Voice Leading" (Aldwell/Schachter/Cadwallader) is
// cited only as optional recommended reading; nothing from it is reproduced.

export const VOICE_RANGES = {
  soprano: { low: 60, high: 79, ar: "السوبرانو (Soprano)", en: "Soprano", he: "סופרן (Soprano)" }, // C4–G5
  alto: { low: 55, high: 74, ar: "الألتو (Alto)", en: "Alto", he: "אלט (Alto)" },          // G3–D5
  tenor: { low: 48, high: 67, ar: "التينور (Tenor)", en: "Tenor", he: "טנור (Tenor)" },       // C3–G4
  bass: { low: 40, high: 64, ar: "الباص (Bass)", en: "Bass", he: "בס (Bass)" },           // E2–E4
};

export const MAJOR_ROMAN = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
export const MAJOR_QUALITY = ["major", "minor", "minor", "major", "major", "minor", "diminished"];

export function romanInMajor(degree) { // degree 1..7
  if (!Number.isInteger(degree) || degree < 1 || degree > 7) return null;
  return MAJOR_ROMAN[degree - 1];
}

// Triad pitch classes (0=C) for a root pitch class; inversion 0/1/2 picks bass.
export function triad(rootPc, quality = "major") {
  if (!["major", "minor", "diminished", "augmented"].includes(quality)) return null;
  const root = ((rootPc % 12) + 12) % 12;
  const third = quality === "major" || quality === "augmented" ? 4 : 3;
  const fifth = quality === "diminished" ? 6 : quality === "augmented" ? 8 : 7;
  return [root, (root + third) % 12, (root + fifth) % 12];
}
export function figuredBass(inversion) {
  return { 0: "", 1: "6", 2: "6/4" }[inversion] ?? null;
}

// Cadence classification from the last two Roman numerals of a phrase.
// Figures/inversion marks are stripped (V7, V6/5, I6 all reduce to their
// root numeral), and minor-mode tonics count too. This names the cadence
// family only: perfect vs imperfect authentic needs inversion and soprano
// degree, which two numerals alone cannot tell, so V–I is never labelled
// "perfect" here.
export function classifyCadence(prev, last) {
  // Secondary dominants (V7/V, vii°/vi) function as dominants; the
  // target after the slash is not the chord itself.
  const rawPrev = String(prev).normalize("NFKC").trim();
  const secondary = /^(V|vii)/.test(rawPrev) && rawPrev.includes("/");
  const base = (r) => String(r).normalize("NFKC").trim().replace(/⁄/g, "/")
    .split("/")[0].replace(/[0-9/°ø+]+$/u, "");
  const a = base(prev), b = base(last);
  const dominant = a === "V" || a === "vii" || secondary;
  if (dominant && (b === "I" || b === "i")) return "authentic"; // V(7)–I / V–i
  if ((a === "IV" || a === "iv") && (b === "I" || b === "i")) return "plagal";
  if (dominant && (b === "vi" || b === "VI")) return "deceptive"; // V–vi / V–VI
  if (secondary && b === "V") return "half"; // V/V–V ends on V
  if (a === b) return "other"; // prolonging one chord (V–V) is no cadence
  if (a === "iv" && b === "V") return "phrygian-half"; // iv⁶–V
  if (b === "V") return "half";                        // …–V
  return "other";
}

// Perfect-interval motion between any voice pair. Same kind twice
// (P5–P5, P8–P8) is parallel fifths/octaves; P5–P8 or P8–P5 by similar
// motion is a different fault, consecutive perfect intervals, and is
// reported under its own kind so the two are never confused in teaching.
// voices = [S,A,T,B] MIDI arrays.
export function findParallels(before, after) {
  const found = [];
  for (let i = 0; i < before.length; i++) for (let j = i + 1; j < before.length; j++) {
    const a1 = Math.abs(before[i] - before[j]) % 12;
    const a2 = Math.abs(after[i] - after[j]) % 12;
    const moved = before[i] !== after[i] && before[j] !== after[j];
    const similar = Math.sign(after[i] - before[i]) === Math.sign(after[j] - before[j]);
    const perfect = (x) => x === 7 || x === 0;
    if (moved && similar && perfect(a1) && perfect(a2))
      found.push({ pair: [i, j],
        kind: a1 === a2 ? (a2 === 7 ? "fifth"
          : before[i] === before[j] && after[i] === after[j] ? "unison" : "octave")
          : "consecutive-perfect" });
    // Unequal fifths (d5 -> P5 by similar motion) are acceptable in
    // this style and are deliberately not flagged.
  }
  return found;
}

// Basic SATB part-writing check: ranges, order (no crossing), spacing
// (S–A and A–T within an octave), and parallels against a previous chord.
export function checkVoicing(voicing, previous = null) {
  const [s, a, t, b] = voicing;
  const problems = [];
  const names = ["soprano", "alto", "tenor", "bass"];
  voicing.forEach((midi, i) => {
    const r = VOICE_RANGES[names[i]];
    if (midi < r.low || midi > r.high) problems.push(`range:${names[i]}`);
  });
  if (!(s >= a && a >= t && t >= b)) problems.push("voice-crossing");
  if (s - a > 12 || a - t > 12) problems.push("spacing");
  if (previous) for (const p of findParallels(previous, voicing))
    problems.push(p.kind === "consecutive-perfect" ? p.kind : `parallel-${p.kind}`);
  return problems;
}

// Coverage matrix: honest status. Only "available" lessons are presented as
// ready on the site; everything else is a transparent roadmap, not content.
export const COVERAGE = [
  { id: "intervals-tendency", lesson: 1, href: "#lesson-intervals", level: "foundational", status: "available", prereq: "staff-notes" },
  { id: "triads-inversions", lesson: 2, href: "#lesson-triads", level: "foundational", status: "available", prereq: "intervals-tendency" },
  { id: "satb-ranges-spacing", lesson: 3, href: "#lesson-satb", level: "foundational", status: "available", prereq: "triads-inversions" },
  { id: "voice-leading-parallels", lesson: 4, href: "#lesson-voiceleading", level: "foundational", status: "available", prereq: "satb-ranges-spacing" },
  { id: "cadences-function", lesson: 5, href: "#lesson-cadences", level: "foundational", status: "available", prereq: "triads-inversions" },
  { id: "figured-bass-basics", lesson: 6, href: "#lesson-figured", level: "foundational", status: "available", prereq: "triads-inversions" },
  { id: "nonchord-tones", lesson: 7, href: "#lesson-nonchord", level: "intermediate", status: "available", prereq: "voice-leading-parallels" },
  { id: "diatonic-sevenths", lesson: 8, href: "#lesson-sevenths", level: "intermediate", status: "available", prereq: "triads-inversions" },
  { id: "secondary-dominants", lesson: 9, href: "#lesson-secondary", level: "intermediate", status: "available", prereq: "cadences-function" },
  { id: "tonicization-modulation", lesson: 10, href: "#lesson-modulation", level: "advanced", status: "available", prereq: "secondary-dominants" },
  { id: "modal-mixture", lesson: 11, href: "#lesson-mixture", level: "advanced", status: "available", prereq: "tonicization-modulation" },
  { id: "neapolitan", lesson: 12, href: "#lesson-neapolitan", level: "advanced", status: "available", prereq: "modal-mixture" },
  { id: "augmented-sixth", lesson: 13, href: "#lesson-augmented-sixth", level: "advanced", status: "available", prereq: "neapolitan" },
  { id: "sequences", lesson: 14, href: "#lesson-sequences", level: "advanced", status: "available", prereq: "voice-leading-parallels" },
  { id: "phrase-structure", lesson: 15, href: "#lesson-phrase", level: "intermediate", status: "available", prereq: "cadences-function" },
  { id: "enharmonic-reinterpretation", lesson: 16, href: "#lesson-enharmonic", level: "advanced", status: "available", prereq: "tonicization-modulation" },
  { id: "large-form-analysis", lesson: 17, href: "#lesson-large-form", level: "advanced", status: "available", prereq: "phrase-structure" },
  { id: "key-scales-modes", lesson: 18, href: "#lesson-key-scales-modes", level: "advanced", status: "available", prereq: "triads-inversions" },
  { id: "rhythm-meter", lesson: 19, href: "#lesson-rhythm-meter", level: "advanced", status: "available", prereq: "cadences-function" },
  { id: "counterpoint", lesson: 20, href: "#lesson-counterpoint", level: "advanced", status: "available", prereq: "voice-leading-parallels" },
  { id: "tonic-dominant-elaboration", lesson: 21, href: "#lesson-tonic-dominant-elaboration", level: "advanced", status: "available", prereq: "cadences-function" },
  { id: "submediant-areas", lesson: 22, href: "#lesson-submediant-areas", level: "advanced", status: "available", prereq: "tonic-dominant-elaboration" },
  { id: "predominant-sevenths", lesson: 23, href: "#lesson-predominant-sevenths", level: "advanced", status: "available", prereq: "diatonic-sevenths" },
  { id: "inversion-techniques", lesson: 24, href: "#lesson-inversion-techniques", level: "advanced", status: "available", prereq: "figured-bass-basics" },
  { id: "figuration", lesson: 25, href: "#lesson-figuration", level: "advanced", status: "available", prereq: "nonchord-tones" },
  { id: "leading-tone-sevenths", lesson: 26, href: "#lesson-leading-tone-sevenths", level: "advanced", status: "available", prereq: "diatonic-sevenths" },
  { id: "added-dissonance", lesson: 27, href: "#lesson-added-dissonance", level: "advanced", status: "available", prereq: "diatonic-sevenths" },
  { id: "other-chromatic", lesson: 28, href: "#lesson-other-chromatic", level: "advanced", status: "available", prereq: "augmented-sixth" },
  { id: "chromatic-large", lesson: 29, href: "#lesson-chromatic-large", level: "advanced", status: "available", prereq: "enharmonic-reinterpretation" },
  { id: "keyboard-reduction", lesson: 30, href: "#lesson-keyboard-reduction", level: "advanced", status: "available", prereq: "large-form-analysis" },
];

// Original game questions. Every question carries an explanation in both
// languages, shown after answering (right or wrong — no penalty).
export const HARMONY_QUESTIONS = [
  { id: "cadence-1", game: "cadence-detective", notes: [[67, 62, 59, 43], [67, 64, 60, 48]],
    q: { ar: "سمعتم أكوردين في دو الكبير (Major): صول–سي–ري ثم دو–مي–صول. ما نوع القفلة؟", en: "You heard two chords in C major: G–B–D then C–E–G. Which cadence is this?", he: "שמעתם שני אקורדים (Chord) בדו מז'ור (Major): G–B–D ואז C–E–G. איזו קדנצה (Cadence) זו?" },
    choices: [{ ar: "قفلة أصيلة (Authentic Cadence) V–I", en: "Authentic V–I", he: "קדנצה אותנטית (Authentic Cadence) V–I" }, { ar: "قفلة بلاغالية (Plagal Cadence) IV–I", en: "Plagal IV–I", he: "קדנצה פלגאלית (Plagal Cadence) IV–I" },
              { ar: "قفلة خادعة (Deceptive Cadence) V–vi", en: "Deceptive V–vi", he: "קדנצה מטעה (Deceptive Cadence) V–vi" }, { ar: "نصف قفلة (Half Cadence) …–V", en: "Half cadence …–V", he: "חצי קדנצה (Half Cadence) …–V" }],
    answer: 0,
    why: { ar: "صول–سي–ري هو V ودو–مي–صول هو I، والانتقال V–I هو القفلة الأصيلة (Authentic Cadence): توتر ثم راحة.", en: "G–B–D is V and C–E–G is I; V–I is the authentic cadence: tension, then rest.", he: "G–B–D הוא V ו־C–E–G הוא I; המעבר V–I הוא הקדנצה האותנטית (Authentic Cadence): מתח, ואז מנוחה." } },
  { id: "cadence-2", game: "cadence-detective", notes: [[69, 65, 60, 53], [67, 64, 60, 48]],
    q: { ar: "في دو الكبير (Major): فا–لا–دو ثم دو–مي–صول. ما نوع القفلة؟", en: "In C major: F–A–C then C–E–G. Which cadence is this?", he: "בדו מז'ור (Major): F–A–C ואז C–E–G. איזו קדנצה (Cadence) זו?" },
    choices: [{ ar: "قفلة أصيلة (Authentic Cadence) V–I", en: "Authentic V–I", he: "קדנצה אותנטית (Authentic Cadence) V–I" }, { ar: "قفلة بلاغالية (Plagal Cadence) IV–I", en: "Plagal IV–I", he: "קדנצה פלגאלית (Plagal Cadence) IV–I" },
              { ar: "نصف قفلة (Half Cadence) …–V", en: "Half cadence …–V", he: "חצי קדנצה (Half Cadence) …–V" }],
    answer: 1,
    why: { ar: "فا–لا–دو هو IV، والانتقال IV–I هو القفلة (Cadence) البلاغالية، مثل «آمين» في التراتيل.", en: "F–A–C is IV; IV–I is the plagal cadence, like the 'Amen' in hymns.", he: "F–A–C הוא IV; המעבר IV–I הוא הקדנצה הפלגאלית (Plagal Cadence), כמו 'אמן' במזמורים." } },
  { id: "roman-1", game: "roman-numeral", notes: [[50, 53, 57]],
    q: { ar: "في دو الكبير، أكورد (Chord) ري–فا–لا درجته؟", en: "In C major, the chord D–F–A is which degree?", he: "בדו מז'ור (Major), האקורד (Chord) D–F–A הוא איזו דרגה?" },
    choices: [{ ar: "ii (صغير (Minor))", en: "ii (minor)", he: "ii (מינור (Minor))" }, { ar: "II (كبير (Major))", en: "II (major)", he: "II (מז'ור (Major))" },
              { ar: "iv (صغير (Minor))", en: "iv (minor)", he: "iv (מינור (Minor))" }],
    answer: 0,
    why: { ar: "ري هي الدرجة (Scale Degree) الثانية، والثالثة (Third) ري–فا صغيرة، لذا نكتب ii بأحرف صغيرة.", en: "D is scale degree 2 and D–F is a minor third, so we write ii in lowercase.", he: "D היא דרגה 2 בסולם (Scale) ו־D–F היא טרצה (Third) קטנה, ולכן כותבים ii באותיות קטנות." } },
  { id: "roman-2", game: "roman-numeral", notes: [[59, 62, 65]],
    q: { ar: "في دو الكبير، أكورد (Chord) سي–ري–فا درجته؟", en: "In C major, the chord B–D–F is which degree?", he: "בדו מז'ור, האקורד (Chord) B–D–F הוא איזו דרגה?" },
    choices: [{ ar: "V", en: "V", he: "V" }, { ar: "vii° (ناقص (Diminished))", en: "vii° (diminished)", he: "vii° (מוקטן (Diminished))" }, { ar: "iii", en: "iii", he: "iii" }],
    answer: 1,
    why: { ar: "سي هي الدرجة (Scale Degree) السابعة، وخامستها سي–فا ناقصة، لذا vii° — أكورد (Chord) متوتر يريد الحل إلى I.", en: "B is degree 7 and B–F is a diminished fifth, so vii° — a tense chord wanting to resolve to I.", he: "B היא דרגה 7, ו־B–F היא קווינטה (Fifth) מוקטנת (Diminished), ולכן vii° — אקורד מתוח שמבקש להיפתר אל I." } },
  { id: "repair-1", game: "voice-leading-repair", notes: [[72, 64, 55, 48], [74, 65, 57, 50]],
    q: { ar: "من I (دو في الباص (Bass) والسوبرانو (Soprano)) إلى ii بحركة كل الأصوات صعودًا بخطوة: ما المشكلة؟", en: "From I (C in bass and soprano) to ii with every voice stepping up: what is the problem?", he: "מ־I (C בבס ובסופרן (Soprano)) ל־ii כשכל הקולות עולים בצעד: מה הבעיה?" },
    choices: [{ ar: "خامسات/ثامنات متوازية (Parallel Octaves) بين الباص (Bass) والسوبرانو (Parallel octaves/fifths / e.g. bass–soprano)", en: "Parallel octaves/fifths (e.g. bass–soprano)", he: "אוקטבות/קווינטות מקבילות (Parallel Fifths) (למשל בס (Bass)–סופרן (Soprano) / Parallel octaves/fifths / e.g. bass–soprano)" },
              { ar: "لا مشكلة إطلاقًا (No problem at all)", en: "No problem at all", he: "אין שום בעיה (No problem at all)" },
              { ar: "الأصوات متقاطعة (The voices cross)", en: "The voices cross", he: "הקולות מצטלבים (The voices cross)" }],
    answer: 0,
    why: { ar: "الباص (Bass) والسوبرانو (Soprano) كانا على بعد ثامنتين (ثامنة مركّبة (Compound Octave): دو3–دو5) وبقيا على بعد ثامنتين (ري3–ري5): ثامنات متوازية (Parallel Octaves)، والتينور والباص على خامسة ثم خامسة: خامسات متوازية أيضًا. الإصلاح: لا توجد نغمة مشتركة بين I وii، فحرّكوا الأصوات العليا عكس الباص، مثلًا تنزل إلى لا–ري–فا بينما يصعد الباص إلى ري.", en: "Bass and soprano were two octaves apart (a compound octave, C3–C5) and stay two octaves apart (D3–D5): parallel octaves, and tenor and bass move fifth to fifth: parallel fifths too. Fix: I and ii share no common tone, so move the upper voices against the bass, for example down to A–D–F while the bass rises to D.", he: "הבס והסופרן היו במרחק שתי אוקטבות (אוקטבה מורכבת (Compound Octave): C3–C5) ונשארו במרחק שתי אוקטבות (D3–D5): אוקטבות מקבילות (Parallel Octaves), והטנור והבס נעים מקווינטה לקווינטה: גם קווינטות מקבילות. תיקון: ל־I ול־ii אין צליל משותף, אז הזיזו את הקולות העליונים נגד הבס, למשל למטה ל־A–D–F בעוד הבס עולה ל־D." } },
  { id: "satb-1", game: "four-voice-puzzle", notes: [[67, 64, 60, 48]],
    q: { ar: "أي توزيع رباعي صحيح لأكورد I في دو الكبير (سوبرانو، ألتو، تينور، باص)؟", en: "Which four-voice layout is a correct I chord in C major (S, A, T, B)?", he: "איזו פריסה בארבעה קולות היא אקורד I נכון בדו מז'ור (S, A, T, B)?" },
    choices: [{ ar: "صول4 – مي4 – دو4 – دو3 (G4 – E4 – C4 – C3)", en: "G4 – E4 – C4 – C3", he: "G4 – E4 – C4 – C3" },
              { ar: "مي4 – صول4 – دو4 – دو3: الألتو (Alto) أعلى من السوبرانو (Soprano) (E4 – G4 – C4 – C3)", en: "E4 – G4 – C4 – C3: the alto is above the soprano", he: "E4 – G4 – C4 – C3: האלט (Alto) נמצא מעל הסופרן (Soprano)" },
              { ar: "مي4 – دو4 – صول3 – سي2 (E4 – C4 – G3 – B2)", en: "E4 – C4 – G3 – B2", he: "E4 – C4 – G3 – B2" }],
    answer: 0,
    why: { ar: "صول4–مي4–دو4–دو3: كل النغمات (Note) من أكورد دو الكبير، ضمن المدى، وبلا فجوات أكبر من ثامنة بين الأصوات العليا. الخيار الأخير فيه سي ليست من الأكورد.", en: "G4–E4–C4–C3: all notes belong to the C-major chord, in range, with no upper-voice gap over an octave. The last option has B, which is not in the chord.", he: "G4–E4–C4–C3: כל הצלילים (Note) שייכים לאקורד דו מז'ור, בתוך המנעד (Range), בלי פער בין הקולות העליונים הגדול מאוקטבה (Octave). באפשרות האחרונה יש B, שאינו שייך לאקורד." } },
];

// ---------------------------------------------------------------------------
// Harmony & Voice Leading progression path (Sally, 2026-12-20): games are
// built on harmony and voice leading, difficulty rises gradually through
// five levels, adapts to the student's answers, and every wrong answer
// explains exactly what the mistake was (per-choice), in AR/EN/HE with the
// English term beside every musical term. No penalty, free retry.
// ---------------------------------------------------------------------------

export const HARMONY_LEVELS = [
  { level: 1, id: "triads-roman", xp: 10,
    name: { ar: "المستوى 1: الأكوردات الثلاثية (Triad) والدرجات (Scale Degree)", en: "Level 1: Triads & scale degrees", he: "רמה 1: אקורדים משולשים (Triad) ודרגות (Scale Degree)" },
    focus: { ar: "بناء الأكورد (Chord) الثلاثي (Triad) وقراءة الرقم الروماني (Roman Numeral).", en: "Build triads and read Roman numerals.", he: "בניית אקורדים משולשים (Triad) וקריאת ספרות רומיות (Roman Numeral)." } },
  { level: 2, id: "inversions-cadences", xp: 15,
    name: { ar: "المستوى 2: الانقلابات (Inversion) والقفلات (Cadence)", en: "Level 2: Inversions & cadences", he: "רמה 2: היפוכים (Inversion) וקדנצות (Cadence)" },
    focus: { ar: "أي نغمة (Note) في الباص، والباص المرقّم (Figured Bass)، وأنواع القفلة (Cadence).", en: "Which note is in the bass, figured bass, and cadence types.", he: "איזה צליל (Note) בבס (Bass), בס ממוספר (Figured Bass), וסוגי קדנצה (Cadence)." } },
  { level: 3, id: "satb-spacing", xp: 20,
    name: { ar: "المستوى 3: الأصوات الأربعة (Four Voices) والتباعد (Spacing)", en: "Level 3: Four voices & spacing", he: "רמה 3: ארבעה קולות (Four Voices) ורווחים (Spacing)" },
    focus: { ar: "مدى (Range) السوبرانو (Soprano) والألتو (Alto) والتينور (Tenor) والباص (Bass) دون تقاطع (Voice Crossing).", en: "Soprano, alto, tenor and bass ranges with no voice crossing.", he: "מנעדי (Range) סופרן (Soprano), אלט (Alto), טנור (Tenor) ובס (Bass) בלי הצטלבות קולות (Voice Crossing)." } },
  { level: 4, id: "voice-leading", xp: 25,
    name: { ar: "المستوى 4: قيادة الأصوات (Voice Leading) والمتوازيات (Parallels)", en: "Level 4: Voice leading & parallels", he: "רמה 4: הולכת קולות (Voice Leading) ומקבילות (Parallels)" },
    focus: { ar: "تجنّب الخامسات (Parallel Fifths) والثامنات المتوازية (Parallel Octaves)، والنغمة (Note) المشتركة (Common Tone)، وحلّ النغمة القائدة (Leading Tone).", en: "Avoid parallel fifths/octaves, keep common tones, resolve the leading tone.", he: "הימנעות מקווינטות מקבילות (Parallel Fifths) ואוקטבות מקבילות (Parallel Octaves), צליל משותף (Common Tone), ופתרון (Resolution) הצליל המוביל (Leading Tone)." } },
  { level: 5, id: "function-color", xp: 30,
    name: { ar: "المستوى 5: الوظيفة الهارمونية (Harmonic Function) والألوان", en: "Level 5: Harmonic function & colour", he: "רמה 5: תפקוד הרמוני (Harmonic Function) וצבע" },
    focus: { ar: "القفلة الخادعة (Deceptive Cadence)، والأكورد السابع (Seventh Chord)، والمسيطر الثانوي (Secondary Dominant).", en: "Deceptive cadences, seventh chords and secondary dominants.", he: "קדנצה מטעה (Deceptive Cadence), אקורד ספטימה (Seventh Chord), ודומיננטה משנית (Secondary Dominant)." } },
];

// Per-choice mistake explanations for the original six questions: entry i
// explains why choice i is wrong (null for the correct choice).
const LEGACY_META = {
  "cadence-1": { level: 2, mistakes: [null,
    { ar: "غلطكم: سمّيتم الأكورد الأول IV، لكن صول–سي–ري جذره صول وهو V، لا فا. القفلة البلاغالية (Plagal Cadence) تحتاج IV–I.", en: "Your mistake: you called the first chord IV, but G–B–D has root G, so it is V, not F. A plagal cadence needs IV–I.", he: "הטעות: קראתם לאקורד הראשון IV, אבל שורש G–B–D הוא G ולכן זה V, לא F. קדנצה פלגאלית צריכה IV–I." },
    { ar: "غلطكم: القفلة الخادعة (Deceptive Cadence) تنتهي على vi، وهنا انتهينا على I (دو–مي–صول)، فلا خدعة.", en: "Your mistake: a deceptive cadence ends on vi; here we end on I (C–E–G), so there is no deception.", he: "הטעות: קדנצה מטעה (Deceptive Cadence) מסתיימת על vi; כאן סיימנו על I (C–E–G), אז אין הטעיה." },
    { ar: "غلطكم: نصف القفلة (Half Cadence) تقف على V، لكن الموسيقى هنا أكملت إلى I، فالجملة أُغلقت.", en: "Your mistake: a half cadence stops on V, but the music continued to I, so the phrase closed.", he: "הטעות: חצי קדנצה (Half Cadence) עוצרת על V, אבל המוזיקה המשיכה אל I, אז המשפט נסגר." }] },
  "cadence-2": { level: 2, mistakes: [
    { ar: "غلطكم: الأكورد الأول فا–لا–دو هو IV لا V؛ القفلة التامة تحتاج صول في الجذر.", en: "Your mistake: F–A–C is IV, not V; an authentic cadence needs G as the root.", he: "הטעות: F–A–C הוא IV, לא V; קדנצה אותנטית צריכה G כשורש." }, null,
    { ar: "غلطكم: انتهينا على I لا على V، فليست نصف قفلة.", en: "Your mistake: we ended on I, not V, so it is not a half cadence.", he: "הטעות: סיימנו על I, לא על V, אז זו לא חצי קדנצה." }] },
  "roman-1": { level: 1, mistakes: [null,
    { ar: "غلطكم: كتبتم II كبيرًا، لكن الثالثة (Third) ري–فا صغيرة (Minor Third)، فالأكورد صغير (Minor) ويُكتب ii.", en: "Your mistake: you wrote major II, but D–F is a minor third, so the chord is minor and written ii.", he: "הטעות: כתבתם II מז'ור, אבל D–F היא טרצה (Third) קטנה (Minor Third), אז האקורד מינור (Minor) ונכתב ii." },
    { ar: "غلطكم: iv جذره فا (الدرجة (Scale Degree) الرابعة)، وهنا الجذر ري، أي الدرجة (Scale Degree) الثانية.", en: "Your mistake: iv has root F (degree 4); here the root is D, degree 2.", he: "הטעות: שורש iv הוא F (דרגה 4); כאן השורש הוא D, דרגה 2." }] },
  "roman-2": { level: 1, mistakes: [
    { ar: "غلطكم: V جذره صول، وهنا الجذر سي. انتبهوا: سي–ري–فا لا يحتوي صول أصلًا.", en: "Your mistake: V has root G; here the root is B. Notice B–D–F contains no G at all.", he: "הטעות: שורש V הוא G; כאן השורש הוא B. שימו לב: B–D–F אינו מכיל G כלל." }, null,
    { ar: "غلطكم: iii جذره مي، وهنا الجذر سي، والخامسة (Fifth) سي–فا ناقصة (Diminished Fifth) لا تامة.", en: "Your mistake: iii has root E; here the root is B, and B–F is a diminished fifth, not perfect.", he: "הטעות: שורש iii הוא E; כאן השורש הוא B, ו־B–F היא קווינטה (Fifth) מוקטנת (Diminished Fifth), לא זכה." }] },
  "repair-1": { level: 4, mistakes: [null,
    { ar: "غلطكم: فاتتكم المتوازيات (Parallels) — الباص والسوبرانو انتقلا من ثامنتين (ثامنة مركّبة (Compound Octave)) إلى ثامنتين بنفس الاتجاه.", en: "Your mistake: you missed the parallels — bass and soprano moved from a compound octave (two octaves) to a compound octave in the same direction.", he: "הטעות: פספסתם את המקבילות (Parallels) — הבס והסופרן נעו מאוקטבה מורכבת (Compound Octave) — שתי אוקטבות — לאוקטבה מורכבת באותו כיוון." },
    { ar: "غلطكم: لا تقاطع (Voice Crossing) هنا؛ كل صوت بقي فوق الذي تحته. المشكلة هي المتوازيات (Parallels).", en: "Your mistake: there is no voice crossing; each voice stayed above the one below. The problem is parallels.", he: "הטעות: אין כאן הצטלבות קולות (Voice Crossing); כל קול נשאר מעל זה שמתחתיו. הבעיה היא מקבילות (Parallels)." }] },
  "satb-1": { level: 3, mistakes: [null,
    { ar: "غلطكم: الألتو (صول) صار أعلى من السوبرانو (مي): تقاطع أصوات (Voice Crossing).", en: "Your mistake: the alto (G) ended up above the soprano (E): voice crossing.", he: "הטעות: האלט (G) נמצא מעל הסופרן (E): הצטלבות קולות (Voice Crossing)." },
    { ar: "غلطكم: سي ليست من أكورد دو الكبير (دو–مي–صول)؛ أدخلتم نغمة (Note) غريبة عن الأكورد.", en: "Your mistake: B is not in the C-major chord (C–E–G); you introduced a foreign note.", he: "הטעות: B אינו שייך לאקורד דו מז'ור (C–E–G); הכנסתם צליל זר לאקורד." }] },
};
for (const q of HARMONY_QUESTIONS) Object.assign(q, LEGACY_META[q.id] || { level: 1, mistakes: q.choices.map(() => null) });

// New graded questions, two per level, original to Sally Music Classes.
HARMONY_QUESTIONS.push(
  { id: "triad-1", game: "roman-numeral", level: 1, notes: [[57, 60, 64]],
    q: { ar: "في دو الكبير، أكورد لا–دو–مي درجته؟", en: "In C major, A–C–E is which degree?", he: "בדו מז'ור, A–C–E הוא איזו דרגה?" },
    choices: [{ ar: "vi (صغير (Minor))", en: "vi (minor)", he: "vi (מינור (Minor))" }, { ar: "VI (كبير (Major))", en: "VI (major)", he: "VI (מז'ור (Major))" }, { ar: "iv (صغير (Minor))", en: "iv (minor)", he: "iv (מינור (Minor))" }],
    answer: 0,
    why: { ar: "لا هي الدرجة السادسة، والثالثة (Third) لا–دو صغيرة، لذا vi.", en: "A is degree 6 and A–C is a minor third, so vi.", he: "A היא דרגה 6, ו־A–C היא טרצה (Third) קטנה, ולכן vi." },
    mistakes: [null,
      { ar: "غلطكم: الثالثة لا–دو صغيرة (Minor Third) لا كبيرة، فلا نكتب VI.", en: "Your mistake: A–C is a minor third, not major, so we never write VI here.", he: "הטעות: A–C היא טרצה קטנה (Minor Third), לא גדולה, אז לא כותבים VI." },
      { ar: "غلطكم: iv جذره فا؛ هنا الجذر لا، أي الدرجة السادسة.", en: "Your mistake: iv has root F; here the root is A, degree 6.", he: "הטעות: שורש iv הוא F; כאן השורש הוא A, דרגה 6." }] },
  { id: "triad-2", game: "roman-numeral", level: 1, notes: [[53, 57, 60]],
    q: { ar: "ما نغمات أكورد IV في دو الكبير؟", en: "Which notes make IV in C major?", he: "אילו צלילים מרכיבים את IV בדו מז'ור?" },
    choices: [{ ar: "فا–لا–دو (F–A–C)", en: "F–A–C", he: "F–A–C" }, { ar: "صول–سي–ري (G–B–D)", en: "G–B–D", he: "G–B–D" }, { ar: "فا–لا♭–دو (F–A♭–C)", en: "F–A♭–C", he: "F–A♭–C" }],
    answer: 0,
    why: { ar: "الدرجة الرابعة فا، ونبني ثالثات من السلم (Scale): فا–لا–دو.", en: "Degree 4 is F; stacking thirds from the scale gives F–A–C.", he: "דרגה 4 היא F; בניית טרצות מהסולם (Scale) נותנת F–A–C." },
    mistakes: [null,
      { ar: "غلطكم: صول–سي–ري هو V (الدرجة الخامسة)، لا IV.", en: "Your mistake: G–B–D is V (degree 5), not IV.", he: "הטעות: G–B–D הוא V (דרגה 5), לא IV." },
      { ar: "غلطكم: لا♭ ليست في سلم (Scale) دو الكبير؛ لا طبيعية هنا.", en: "Your mistake: A♭ is not in the C-major scale; A natural belongs here.", he: "הטעות: A♭ אינו בסולם (Scale) דו מז'ור; כאן שייך A טבעי." }] },
  { id: "inv-1", game: "figured-bass", level: 2, notes: [[52, 55, 60]],
    q: { ar: "أكورد مي–صول–دو في دو الكبير: ما الانقلاب (Inversion)؟", en: "E–G–C in C major: which inversion?", he: "E–G–C בדו מז'ור: איזה היפוך (Inversion)?" },
    choices: [{ ar: "انقلاب (Inversion) أول I⁶", en: "First inversion I⁶", he: "היפוך (Inversion) ראשון I⁶" }, { ar: "وضع الجذر (Root Position) I", en: "Root position I", he: "מצב שורש (Root Position) I" }, { ar: "انقلاب ثانٍ (Second Inversion) I⁶⁄₄", en: "Second inversion I⁶⁄₄", he: "היפוך שני (Second Inversion) I⁶⁄₄" }],
    answer: 0,
    why: { ar: "الثالثة مي في الباص، فهذا انقلاب أول ويُكتب I⁶.", en: "The third, E, is in the bass, so first inversion, written I⁶.", he: "הטרצה E בבס, אז זה היפוך ראשון ונכתב I⁶." },
    mistakes: [null,
      { ar: "غلطكم: وضع الجذر (Root Position) يحتاج دو في الباص، وهنا مي في الباص.", en: "Your mistake: root position needs C in the bass; here E is in the bass.", he: "הטעות: מצב שורש (Root Position) צריך C בבס; כאן E בבס." },
      { ar: "غلطكم: الانقلاب الثاني خامسته (Fifth) صول في الباص، لا مي.", en: "Your mistake: second inversion puts the fifth, G, in the bass, not E.", he: "הטעות: בהיפוך שני הקווינטה (Fifth) G בבס, לא E." }] },
  { id: "cadence-3", game: "cadence-detective", level: 2, notes: [[71, 67, 62, 43], [72, 64, 60, 45]],
    q: { ar: "صول–سي–ري ثم لا–دو–مي في دو الكبير: ما القفلة؟", en: "G–B–D then A–C–E in C major: which cadence?", he: "G–B–D ואז A–C–E בדו מז'ור: איזו קדנצה?" },
    choices: [{ ar: "قفلة خادعة (Deceptive Cadence) V–vi", en: "Deceptive V–vi", he: "קדנצה מטעה (Deceptive Cadence) V–vi" }, { ar: "قفلة تامة (Authentic Cadence) V–I", en: "Authentic V–I", he: "קדנצה אותנטית (Authentic Cadence) V–I" }, { ar: "نصف قفلة (Half Cadence)", en: "Half cadence", he: "חצי קדנצה (Half Cadence)" }],
    answer: 0,
    why: { ar: "توقعنا I بعد V فجاء vi: قفلة خادعة تبقي التوتر.", en: "We expected I after V but got vi: a deceptive cadence that keeps the tension alive.", he: "ציפינו ל־I אחרי V וקיבלנו vi: קדנצה מטעה שמשאירה את המתח." },
    mistakes: [null,
      { ar: "غلطكم: الأكورد الأخير لا–دو–مي هو vi لا I؛ الخدعة هي بالضبط عدم الوصول إلى I.", en: "Your mistake: the last chord A–C–E is vi, not I; the deception is precisely not arriving at I.", he: "הטעות: האקורד האחרון A–C–E הוא vi, לא I; ההטעיה היא בדיוק אי־ההגעה אל I." },
      { ar: "غلطكم: نصف القفلة تنتهي على V، وهنا بدأنا بـV وانتهينا على vi.", en: "Your mistake: a half cadence ends on V; here we began on V and ended on vi.", he: "הטעות: חצי קדנצה מסתיימת על V; כאן התחלנו ב־V וסיימנו על vi." }] },
  { id: "satb-2", game: "four-voice-puzzle", level: 3, notes: [[72, 67, 64, 55]],
    q: { ar: "توزيع I: سوبرانو دو٥، ألتو صول٤، تينور (Tenor) مي٤، باص صول٣. ما المشكلة؟", en: "I layout: soprano C5, alto G4, tenor E4, bass G3. What is wrong?", he: "פריסת I: סופרן C5, אלט G4, טנור (Tenor) E4, בס G3. מה הבעיה?" },
    choices: [{ ar: "التوزيع سليم؛ والانقلاب الثاني (Second Inversion) يحتاج سياقًا خاصًا", en: "Layout is correct; a second inversion needs a special context", he: "הפריסה נכונה; היפוך שני (Second Inversion) צריך הקשר מיוחד" }, { ar: "تقاطع أصوات (Voice Crossing)", en: "Voice crossing", he: "הצטלבות קולות (Voice Crossing)" }, { ar: "فجوة تباعد (Spacing) أكبر من ثامنة", en: "Spacing gap over an octave", he: "פער רווחים (Spacing) גדול מאוקטבה (Octave)" }],
    answer: 0,
    why: { ar: "كل صوت ضمن مداه (Range) وفوق الذي تحته، والفجوات صغيرة؛ صول في الباص يعني انقلابًا ثانيًا، وهو يحتاج سياقًا خاصًا مثل القفلة أو المرور، لا يُستعمل بحرية.", en: "Every voice is in range and above the next, gaps are small; G in the bass means second inversion, which needs a special context such as cadential or passing use, not free use.", he: "כל קול בתוך המנעד (Range) שלו ומעל הבא אחריו, הפערים קטנים; G בבס פירושו היפוך שני, שצריך הקשר מיוחד כמו קדנציאלי או מעבר, לא שימוש חופשי." },
    mistakes: [null,
      { ar: "غلطكم: لا صوت تجاوز جاره؛ دو٥ فوق صول٤ فوق مي٤ فوق صول٣ بترتيب سليم.", en: "Your mistake: no voice crossed its neighbour; C5 > G4 > E4 > G3 is in proper order.", he: "הטעות: שום קול לא חצה את שכנו; C5 > G4 > E4 > G3 הוא סדר תקין." },
      { ar: "غلطكم: أكبر فجوة بين الأصوات العليا خمسة أنصاف نغمة فقط، لا ثامنة.", en: "Your mistake: the largest upper-voice gap is only five semitones, not an octave.", he: "הטעות: הפער הגדול ביותר בין הקולות העליונים הוא חמישה חצאי טון (Semitone) בלבד, לא אוקטבה." }] },
  { id: "satb-3", game: "four-voice-puzzle", level: 3, notes: [[79, 64, 60, 48]],
    q: { ar: "سوبرانو صول٥ وألتو مي٤ في أكورد I: ما المشكلة؟", en: "Soprano G5 and alto E4 in a I chord: what is wrong?", he: "סופרן G5 ואלט E4 באקורד I: מה הבעיה?" },
    choices: [{ ar: "تباعد (Spacing): فجوة أكبر من ثامنة (Octave) بين السوبرانو (Soprano) والألتو (Alto)", en: "Spacing: gap over an octave between soprano and alto", he: "רווחים (Spacing): פער גדול מאוקטבה (Octave) בין סופרן (Soprano) לאלט (Alto)" }, { ar: "نغمة غريبة عن الأكورد (Foreign Note)", en: "A note foreign to the chord", he: "צליל זר לאקורד (Foreign Note)" }, { ar: "لا مشكلة", en: "No problem", he: "אין בעיה" }],
    answer: 0,
    why: { ar: "بين صول٥ ومي٤ أكثر من ثامنة؛ الأصوات العليا الثلاثة تبقى متقاربة.", en: "G5 to E4 is more than an octave; the upper three voices stay close together.", he: "בין G5 ל־E4 יש יותר מאוקטבה; שלושת הקולות העליונים נשארים קרובים." },
    mistakes: [null,
      { ar: "غلطكم: صول ومي من أكورد I فعلًا؛ المشكلة المسافة (Interval) بينهما لا النغمات.", en: "Your mistake: G and E do belong to I; the problem is the distance between them, not the notes.", he: "הטעות: G ו־E אכן שייכים ל־I; הבעיה היא המרחק ביניהם, לא הצלילים." },
      { ar: "غلطكم: فاتتكم فجوة التباعد الكبيرة بين السوبرانو والألتو.", en: "Your mistake: you missed the wide spacing gap between soprano and alto.", he: "הטעות: פספסתם את פער הרווחים הרחב בין הסופרן לאלט." }] },
  { id: "vl-1", game: "voice-leading-repair", level: 4, notes: [[71, 67, 62, 43], [67, 64, 60, 48]],
    q: { ar: "في V–I، السوبرانو سي٤ (النغمة القائدة (Leading Tone)) نزلت إلى صول٤. ما الغلط؟", en: "In V–I the soprano B4 (leading tone) fell to G4. What is the mistake?", he: "ב־V–I הסופרן B4 (הצליל המוביל (Leading Tone)) ירד ל־G4. מה הטעות?" },
    choices: [{ ar: "النغمة القائدة (Leading Tone) يجب أن تصعد إلى دو (التونيك (Tonic))", en: "The leading tone must rise to C (the tonic)", he: "הצליל המוביל (Leading Tone) חייב לעלות ל־C (הטוניקה (Tonic))" }, { ar: "لا غلط؛ أي حركة مسموحة", en: "No mistake; any motion is allowed", he: "אין טעות; כל תנועה מותרת" }, { ar: "الباص (Bass) يجب أن يبقى", en: "The bass must stay put", he: "הבס (Bass) חייב להישאר" }],
    answer: 0,
    why: { ar: "سي نغمة مائلة (Tendency Tone) تشدّ نصف نغمة إلى دو؛ نزولها يكسر الحلّ (Resolution).", en: "B is a tendency tone pulling a semitone up to C; dropping it breaks the resolution.", he: "B הוא צליל נטייה (Tendency Tone) שמושך חצי טון (Semitone) למעלה ל־C; הורדתו שוברת את הפתרון (Resolution)." },
    mistakes: [null,
      { ar: "غلطكم: قيادة الأصوات (Voice Leading) ليست حرة تمامًا؛ النغمات المائلة (Tendency Tones) لها حلّ (Resolution) متوقع.", en: "Your mistake: voice leading is not fully free; tendency tones have an expected resolution.", he: "הטעות: הולכת קולות (Voice Leading) אינה חופשית לגמרי; לצלילי נטייה (Tendency Tones) יש פתרון (Resolution) צפוי." },
      { ar: "غلطكم: الباص صول–دو حركة صحيحة في القفلة التامة؛ الغلط في السوبرانو.", en: "Your mistake: bass G–C is correct in an authentic cadence; the error is in the soprano.", he: "הטעות: בס G–C נכון בקדנצה אותנטית; הטעות בסופרן." }] },
  { id: "vl-2", game: "voice-leading-repair", level: 4, notes: [[67, 64, 60, 48], [67, 62, 59, 43]],
    q: { ar: "من I إلى V أبقينا صول في السوبرانو، وحرّكنا الألتو والتينور بخطوات صغيرة، والباص من دو إلى صول. لماذا هذا جيد؟", en: "From I to V we kept G in the soprano, moved alto and tenor by step, and moved the bass from C to G. Why is this good?", he: "מ־I ל־V שמרנו G בסופרן, הזזנו את האלט והטנור בצעד והעברנו את הבס מ־C ל־G. למה זה טוב?" },
    choices: [{ ar: "نغمة مشتركة (Common Tone) وحركة سلسة بلا متوازيات (Parallels) في هذا المثال", en: "A common tone and smooth motion without parallels in this example", he: "צליל משותף (Common Tone) ותנועה חלקה ללא מקבילות (Parallels) בדוגמה זו" }, { ar: "لأنه أعلى صوتًا", en: "Because it is louder", he: "כי זה חזק יותר" }, { ar: "لأنه يضيف نغمات (Notes) جديدة", en: "Because it adds new notes", he: "כי זה מוסיף צלילים (Notes) חדשים" }],
    answer: 0,
    why: { ar: "صول مشتركة بين I وV؛ إبقاؤها مع حركة الألتو والتينور بخطوة يجعل الانتقال سلسًا. وعند فحص كل زوج نرى أنه لا توجد خامسات أو ثامنات متوازية.", en: "G is common to I and V; retaining it and moving alto and tenor by step makes this connection smooth. Checking every voice pair confirms there are no parallel fifths or octaves.", he: "G משותף ל־I ול־V; שמירתו והזזת האלט והטנור בצעד יוצרות מעבר חלק. בדיקת כל זוג קולות מאשרת שאין קווינטות או אוקטבות מקבילות." },
    mistakes: [null,
      { ar: "غلطكم: قيادة الأصوات (Voice Leading) تُقاس بسلاسة الحركة لا بقوة الصوت.", en: "Your mistake: voice leading is judged by smooth motion, not loudness.", he: "הטעות: הולכת קולות (Voice Leading) נמדדת בחלקות התנועה, לא בעוצמה." },
      { ar: "غلطكم: لم نضف نغمات؛ أعدنا توزيع نغمات الأكوردين باقتصاد.", en: "Your mistake: no notes were added; we redistributed the two chords' notes economically.", he: "הטעות: לא הוספנו צלילים; חילקנו מחדש את צלילי שני האקורדים בחיסכון." }] },
  { id: "func-1", game: "cadence-detective", level: 5, notes: [[66, 62, 57, 50], [67, 62, 59, 43]],
    q: { ar: "في دو الكبير: ري–فا♯–لا ثم صول–سي–ري. ما الأكورد الأول؟", en: "In C major: D–F♯–A then G–B–D. What is the first chord?", he: "בדו מז'ור: D–F♯–A ואז G–B–D. מה האקורד הראשון?" },
    choices: [{ ar: "مسيطر ثانوي (Secondary Dominant) V/V", en: "Secondary dominant V/V", he: "דומיננטה משנית (Secondary Dominant) V/V" }, { ar: "ii عادي", en: "Plain ii", he: "ii רגיל" }, { ar: "IV", en: "IV", he: "IV" }],
    answer: 0,
    why: { ar: "فا♯ غريبة عن السلم (Scale) وتعمل نغمة قائدة إلى صول: مسيطر ثانوي (Secondary Dominant) V/V.", en: "F♯ is foreign to the scale and acts as a leading tone to G: secondary dominant V/V.", he: "F♯ זר לסולם ופועל כצליל מוביל אל G: דומיננטה משנית (Secondary Dominant) V/V." },
    mistakes: [null,
      { ar: "غلطكم: ii العادي ري–فا–لا بلا ♯؛ الفا♯ غيّرت الوظيفة الهارمونية (Harmonic Function).", en: "Your mistake: plain ii is D–F–A with no sharp; F♯ changed the harmonic function.", he: "הטעות: ii רגיל הוא D–F–A בלי דיאז (Sharp); ה־F♯ שינה את התפקוד ההרמוני (Harmonic Function)." },
      { ar: "غلطكم: IV جذره فا، وهنا الجذر ري والفا مرفوعة ♯.", en: "Your mistake: IV has root F; here the root is D and F is sharpened.", he: "הטעות: שורש IV הוא F; כאן השורש הוא D וה־F מוגבה בדיאז (Sharp)." }] },
  { id: "func-2", game: "roman-numeral", level: 5, notes: [[55, 59, 62, 65]],
    q: { ar: "صول–سي–ري–فا في دو الكبير: ما الأكورد؟", en: "G–B–D–F in C major: which chord?", he: "G–B–D–F בדו מז'ור: איזה אקורד?" },
    choices: [{ ar: "أكورد سابع (Seventh Chord) V⁷", en: "Dominant seventh V⁷", he: "אקורד ספטימה (Seventh Chord) V⁷" }, { ar: "V عادي", en: "Plain V", he: "V רגיל" }, { ar: "vii°", en: "vii°", he: "vii°" }],
    answer: 0,
    why: { ar: "أضفنا فا، سابعة (Seventh) فوق صول، إلى ثلاثية (Triad) V فصار V⁷ ويحلّ إلى I.", en: "Adding F, a seventh above G, to the V triad makes V⁷, resolving to I.", he: "הוספת F, ספטימה (Seventh) מעל G, למשולש (Triad) V יוצרת V⁷, שנפתר אל I." },
    mistakes: [null,
      { ar: "غلطكم: تجاهلتم فا؛ هنا توجد أربع نغمات مختلفة مرتبة بالثالثات، لذا هو أكورد سابع (Seventh Chord). الأكورد الثلاثي في أربعة أصوات قد يكرر إحدى نغماته.", en: "Your mistake: you ignored F; here four distinct pitch classes stack in thirds, making a seventh chord. A triad in four voices can double one of its three chord tones.", he: "הטעות: התעלמתם מ־F; כאן ארבע מחלקות גובה שונות מסודרות בטרצות, ולכן זה אקורד ספטימה (Seventh Chord). משולש בארבעה קולות עשוי להכפיל אחד משלושת צליליו." },
      { ar: "غلطكم: vii° هو سي–ري–فا بلا صول؛ هنا صول هو الجذر.", en: "Your mistake: vii° is B–D–F without G; here G is the root.", he: "הטעות: vii° הוא B–D–F בלי G; כאן G הוא השורש." }] },
);

export function questionsForLevel(level) {
  return HARMONY_QUESTIONS.filter((q) => q.level === level);
}

export function emptyHarmonyProgress() {
  return { level: 1, unlocked: 1, xp: 0, streak: 0, wrongStreak: 0,
           answered: 0, correct: 0, seen: [], mastered: {}, awarded: [] };
}

// Adaptive difficulty: 3 correct in a row level up (unlocking the next
// level), 2 wrong in a row step back one level for review. Never below 1,
// never above 5, no XP penalty — mistakes teach, they do not punish.
export function applyHarmonyAnswer(progress, question, correct) {
  const p = { ...progress, seen: [...(progress.seen || [])],
    mastered: { ...(progress.mastered || {}) },
    awarded: [...(progress.awarded || [])] };
  p.answered += 1;
  if (!p.seen.includes(question.id)) p.seen.push(question.id);
  let moved = null;
  if (correct) {
    p.correct += 1; p.streak += 1; p.wrongStreak = 0;
    // XP is awarded once per question, so replaying a level or
    // switching language cannot farm points.
    if (!p.awarded.includes(question.id)) {
      p.awarded.push(question.id);
      p.xp += (HARMONY_LEVELS[question.level - 1]?.xp || 10);
    }
    p.mastered[question.level] = (p.mastered[question.level] || 0) + 1;
    if (p.streak >= 3 && p.level < HARMONY_LEVELS.length) {
      p.level += 1; p.unlocked = Math.max(p.unlocked, p.level);
      p.streak = 0; moved = "up";
    }
  } else {
    p.streak = 0; p.wrongStreak += 1;
    if (p.wrongStreak >= 2 && p.level > 1) {
      p.level -= 1; p.wrongStreak = 0; moved = "down";
    }
  }
  return { progress: p, moved };
}

export function nextHarmonyQuestion(progress, rng = Math.random) {
  const pool = questionsForLevel(progress.level);
  const fresh = pool.filter((q) => !progress.seen.includes(q.id));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(rng() * from.length)] || null;
}

// Detailed feedback: for a wrong choice, name the exact mistake first,
// then the correct reasoning and the correct choice.
export function explainHarmonyAnswer(question, choiceIndex, lang = "ar") {
  const l = ["ar", "en", "he"].includes(lang) ? lang : "ar";
  const correct = choiceIndex === question.answer;
  const why = question.why[l] || question.why.ar;
  if (correct) return { correct, text: why };
  const mistake = question.mistakes?.[choiceIndex]?.[l]
    || question.mistakes?.[choiceIndex]?.ar || "";
  const rightChoice = question.choices[question.answer][l]
    || question.choices[question.answer].ar;
  const label = l === "he" ? "התשובה הנכונה" : l === "en" ? "Correct answer" : "الإجابة الصحيحة";
  return { correct, text: [mistake, why, `${label}: ${rightChoice}`].filter(Boolean).join(" ") };
}

// Worked-example SATB data, mirroring harmony.html exactly (verified by tests).
export const WORKED_EXAMPLES = [
 {
  "id": "worked-progression",
  "examples": [
   {
    "id": "progression-c-major",
    "kind": "correct",
    "tonicPc": 0,
    "roman": [
     "I",
     "IV",
     "V",
     "I"
    ],
    "chords": [
     [
      67,
      64,
      60,
      48
     ],
     [
      69,
      65,
      60,
      53
     ],
     [
      67,
      62,
      59,
      55
     ],
     [
      67,
      64,
      60,
      48
     ]
    ]
   },
   {
    "id": "progression-f-major",
    "kind": "correct",
    "tonicPc": 5,
    "roman": [
     "I",
     "IV",
     "V",
     "I"
    ],
    "spell": { "70": "Bb", "46": "Bb" },
    "chords": [
     [
      69,
      65,
      60,
      53
     ],
     [
      70,
      65,
      62,
      46
     ],
     [
      67,
      64,
      60,
      48
     ],
     [
      69,
      65,
      60,
      41
     ]
    ]
   }
  ],
  "comparisons": [
   {
    "id": "progression-mistake",
    "kind": "mistake",
    "tonicPc": 0,
    "roman": [
     "IV",
     "V"
    ],
    "chords": [
     [
      69,
      65,
      60,
      53
     ],
     [
      71,
      67,
      62,
      55
     ]
    ]
   },
   {
    "id": "progression-corrected",
    "kind": "corrected",
    "tonicPc": 0,
    "roman": [
     "IV",
     "V"
    ],
    "chords": [
     [
      69,
      65,
      60,
      53
     ],
     [
      67,
      62,
      59,
      55
     ]
    ]
   }
  ]
 },
 {
  "id": "worked-v7",
  "examples": [
   {
    "id": "v7-c-major",
    "kind": "correct",
    "tonicPc": 0,
    "roman": [
     "V7",
     "I"
    ],
    "chords": [
     [
      65,
      59,
      55,
      43
     ],
     [
      64,
      60,
      55,
      48
     ]
    ]
   },
   {
    "id": "v7-g-major",
    "kind": "correct",
    "tonicPc": 7,
    "roman": [
     "V7",
     "I"
    ],
    "chords": [
     [
      72,
      66,
      62,
      50
     ],
     [
      71,
      67,
      62,
      55
     ]
    ]
   }
  ],
  "comparisons": [
   {
    "id": "v7-mistake",
    "kind": "mistake",
    "tonicPc": 0,
    "roman": [
     "V7",
     "I"
    ],
    "chords": [
     [
      65,
      59,
      55,
      43
     ],
     [
      67,
      60,
      55,
      48
     ]
    ]
   },
   {
    "id": "v7-corrected",
    "kind": "corrected",
    "tonicPc": 0,
    "roman": [
     "V7",
     "I"
    ],
    "chords": [
     [
      65,
      59,
      55,
      43
     ],
     [
      64,
      60,
      55,
      48
     ]
    ]
   }
  ]
 },
 {
  "id": "worked-cadences",
  "examples": [
   {
    "id": "cadence-authentic-c",
    "kind": "correct",
    "tonicPc": 0,
    "roman": [
     "V",
     "I"
    ],
    "chords": [
     [
      71,
      67,
      62,
      55
     ],
     [
      72,
      67,
      64,
      48
     ]
    ]
   },
   {
    "id": "cadence-half-g",
    "kind": "correct",
    "tonicPc": 7,
    "roman": [
     "I",
     "V"
    ],
    "chords": [
     [
      67,
      62,
      59,
      55
     ],
     [
      69,
      66,
      62,
      50
     ]
    ]
   }
  ],
  "comparisons": [
   {
    "id": "cadence-mistake",
    "kind": "mistake",
    "tonicPc": 0,
    "roman": [
     "I",
     "V"
    ],
    "chords": [
     [
      67,
      64,
      60,
      48
     ],
     [
      67,
      62,
      59,
      55
     ]
    ]
   },
   {
    "id": "cadence-corrected",
    "kind": "corrected",
    "tonicPc": 0,
    "roman": [
     "V",
     "I"
    ],
    "chords": [
     [
      71,
      67,
      62,
      55
     ],
     [
      72,
      67,
      64,
      48
     ]
    ]
   }
  ]
 },
 {
  "id": "worked-parallels",
  "examples": [
   {
    "id": "parallels-fifths",
    "kind": "mistake",
    "tonicPc": 0,
    "roman": [
     "I",
     "ii"
    ],
    "chords": [
     [
      67,
      64,
      60,
      48
     ],
     [
      69,
      65,
      62,
      50
     ]
    ]
   },
   {
    "id": "parallels-octaves",
    "kind": "mistake",
    "tonicPc": 0,
    "roman": [
     "I",
     "IV"
    ],
    "chords": [
     [
      72,
      64,
      60,
      48
     ],
     [
      77,
      69,
      65,
      53
     ]
    ]
   }
  ],
  "comparisons": [
   {
    "id": "parallels-fifths-corrected",
    "kind": "corrected",
    "tonicPc": 0,
    "roman": [
     "I",
     "ii"
    ],
    "chords": [
     [
      67,
      64,
      60,
      48
     ],
     [
      65,
      62,
      57,
      50
     ]
    ]
   },
   {
    "id": "parallels-octaves-corrected",
    "kind": "corrected",
    "tonicPc": 0,
    "roman": [
     "I",
     "IV"
    ],
    "chords": [
     [
      67,
      64,
      60,
      48
     ],
     [
      69,
      65,
      60,
      53
     ]
    ]
   }
  ]
 }
];
