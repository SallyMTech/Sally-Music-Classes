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
  const third = quality === "major" ? 4 : 3;
  const fifth = quality === "diminished" ? 6 : quality === "augmented" ? 8 : 7;
  return [rootPc % 12, (rootPc + third) % 12, (rootPc + fifth) % 12];
}
export function figuredBass(inversion) {
  return { 0: "", 1: "6", 2: "6/4" }[inversion] ?? null;
}

// Cadence classification from the last two Roman numerals of a phrase.
export function classifyCadence(prev, last) {
  if (prev === "V" && last === "I") return "authentic";   // V–I
  if (prev === "IV" && last === "I") return "plagal";     // IV–I
  if (prev === "V" && last === "vi") return "deceptive";  // V–vi
  if (last === "V") return "half";                        // …–V
  return "other";
}

// Parallel perfect fifths/octaves between any voice pair moving to a new
// perfect interval of the same kind. voices = [S,A,T,B] MIDI arrays.
export function findParallels(before, after) {
  const found = [];
  for (let i = 0; i < before.length; i++) for (let j = i + 1; j < before.length; j++) {
    const a1 = Math.abs(before[i] - before[j]) % 12;
    const a2 = Math.abs(after[i] - after[j]) % 12;
    const moved = before[i] !== after[i] && before[j] !== after[j];
    if (moved && a1 === a2 && (a1 === 7 || a1 === 0))
      found.push({ pair: [i, j], kind: a1 === 7 ? "fifth" : "octave" });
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
    problems.push(`parallel-${p.kind}`);
  return problems;
}

// Coverage matrix: honest status. Only "available" lessons are presented as
// ready on the site; everything else is a transparent roadmap, not content.
export const COVERAGE = [
  { id: "intervals-tendency", level: "foundational", status: "available", prereq: "staff-notes" },
  { id: "triads-inversions", level: "foundational", status: "available", prereq: "intervals-tendency" },
  { id: "satb-ranges-spacing", level: "foundational", status: "available", prereq: "triads-inversions" },
  { id: "voice-leading-parallels", level: "foundational", status: "available", prereq: "satb-ranges-spacing" },
  { id: "cadences-function", level: "foundational", status: "available", prereq: "triads-inversions" },
  { id: "figured-bass-basics", level: "foundational", status: "available", prereq: "triads-inversions" },
  { id: "phrase-structure", level: "intermediate", status: "planned", prereq: "cadences-function" },
  { id: "nonchord-tones", level: "intermediate", status: "planned", prereq: "voice-leading-parallels" },
  { id: "diatonic-sevenths", level: "intermediate", status: "planned", prereq: "triads-inversions" },
  { id: "secondary-dominants", level: "intermediate", status: "planned", prereq: "cadences-function" },
  { id: "tonicization-modulation", level: "advanced", status: "planned", prereq: "secondary-dominants" },
  { id: "sequences", level: "advanced", status: "planned", prereq: "voice-leading-parallels" },
  { id: "mixture-neapolitan-aug6", level: "advanced", status: "planned", prereq: "tonicization-modulation" },
  { id: "enharmonic-reinterpretation", level: "advanced", status: "planned", prereq: "tonicization-modulation" },
  { id: "large-form-analysis", level: "advanced", status: "planned", prereq: "phrase-structure" },
];

// Original game questions. Every question carries an explanation in both
// languages, shown after answering (right or wrong — no penalty).
export const HARMONY_QUESTIONS = [
  { id: "cadence-1", game: "cadence-detective", notes: [[55, 59, 62], [48, 52, 55]],
    q: { ar: "سمعتم أكوردين في دو الكبير (Major): صول–سي–ري ثم دو–مي–صول. ما نوع القفلة؟", en: "You heard two chords in C major: G–B–D then C–E–G. Which cadence is this?", he: "שמעתם שני אקורדים (Chord) בדו מז'ור (Major): G–B–D ואז C–E–G. איזו קדנצה (Cadence) זו?" },
    choices: [{ ar: "قفلة تامة (Perfect Cadence) V–I (Authentic V–I)", en: "Authentic V–I", he: "קדנצה אותנטית (Perfect Cadence) V–I (Authentic V–I)" }, { ar: "قفلة بلاغالية (Plagal Cadence) IV–I (Plagal IV–I)", en: "Plagal IV–I", he: "קדנצה פלגאלית (Plagal Cadence) IV–I (Plagal IV–I)" },
              { ar: "قفلة خادعة (Deceptive Cadence) V–vi (Deceptive V–vi)", en: "Deceptive V–vi", he: "קדנצה מטעה (Deceptive Cadence) V–vi (Deceptive V–vi)" }, { ar: "نصف قفلة (Half Cadence) …–V (Half cadence …–V)", en: "Half cadence …–V", he: "חצי קדנצה (Half Cadence) …–V (Half cadence …–V)" }],
    answer: 0,
    why: { ar: "صول–سي–ري هو V ودو–مي–صول هو I، والانتقال V–I هو القفلة التامة (Perfect Cadence): توتر ثم راحة.", en: "G–B–D is V and C–E–G is I; V–I is the authentic cadence: tension, then rest.", he: "G–B–D הוא V ו־C–E–G הוא I; המעבר V–I הוא הקדנצה האותנטית (Perfect Cadence): מתח, ואז מנוחה." } },
  { id: "cadence-2", game: "cadence-detective", notes: [[53, 57, 60], [48, 52, 55]],
    q: { ar: "في دو الكبير (Major): فا–لا–دو ثم دو–مي–صول. ما نوع القفلة؟", en: "In C major: F–A–C then C–E–G. Which cadence is this?", he: "בדו מז'ור (Major): F–A–C ואז C–E–G. איזו קדנצה (Cadence) זו?" },
    choices: [{ ar: "قفلة تامة (Perfect Cadence) V–I (Authentic V–I)", en: "Authentic V–I", he: "קדנצה אותנטית (Perfect Cadence) V–I (Authentic V–I)" }, { ar: "قفلة بلاغالية (Plagal Cadence) IV–I (Plagal IV–I)", en: "Plagal IV–I", he: "קדנצה פלגאלית (Plagal Cadence) IV–I (Plagal IV–I)" },
              { ar: "نصف قفلة (Half Cadence) …–V (Half cadence …–V)", en: "Half cadence …–V", he: "חצי קדנצה (Half Cadence) …–V (Half cadence …–V)" }],
    answer: 1,
    why: { ar: "فا–لا–دو هو IV، والانتقال IV–I هو القفلة (Cadence) البلاغالية، مثل «آمين» في التراتيل.", en: "F–A–C is IV; IV–I is the plagal cadence, like the 'Amen' in hymns.", he: "F–A–C הוא IV; המעבר IV–I הוא הקדנצה הפלגאלית (Plagal Cadence), כמו 'אמן' במזמורים." } },
  { id: "roman-1", game: "roman-numeral", notes: [[50, 53, 57]],
    q: { ar: "في دو الكبير، أكورد (Chord) ري–فا–لا درجته؟", en: "In C major, the chord D–F–A is which degree?", he: "בדו מז'ור (Major), האקורד (Chord) D–F–A הוא איזו דרגה?" },
    choices: [{ ar: "ii (صغير (Minor))", en: "ii (minor)", he: "ii (מינור (Minor))" }, { ar: "II (كبير (Major))", en: "II (major)", he: "II (מז'ור (Major))" },
              { ar: "iv (صغير (Minor))", en: "iv (minor)", he: "iv (מינור (Minor))" }],
    answer: 0,
    why: { ar: "ري هي الدرجة (Scale Degree) الثانية، والثالثة (Third) ري–فا صغيرة، لذا نكتب ii بأحرف صغيرة.", en: "D is scale degree 2 and D–F is a minor third, so we write ii in lowercase.", he: "D היא דרגה 2 בסולם (Scale) ו־D–F היא טרצה (Third) קטנה, ולכן כותבים ii באותיות קטנות." } },
  { id: "roman-2", game: "roman-numeral", notes: [[59, 62, 65]],
    q: { ar: "في دو الكبير، أكورد (Chord) سي–ري–فا درجته؟", en: "In C major, the chord B–D–F is which degree?", he: "בדו מז'ור (Major), האקורד (Chord) B–D–F הוא איזו דרגה?" },
    choices: [{ ar: "V", en: "V", he: "V" }, { ar: "vii° (ناقص (Diminished))", en: "vii° (diminished)", he: "vii° (מוקטן (Diminished))" }, { ar: "iii", en: "iii", he: "iii" }],
    answer: 1,
    why: { ar: "سي هي الدرجة (Scale Degree) السابعة، وخامستها سي–فا ناقصة، لذا vii° — أكورد (Chord) متوتر يريد الحل إلى I.", en: "B is degree 7 and B–F is a diminished fifth, so vii° — a tense chord wanting to resolve to I.", he: "B היא דרגה 7, ו־B–F היא קווינטה (Fifth) מוקטנת (Diminished), ולכן vii° — אקורד (Chord) מתוח שמבקש להיפתר אל I." } },
  { id: "repair-1", game: "voice-leading-repair", notes: [[72, 64, 55, 48], [74, 65, 57, 50]],
    q: { ar: "من I (دو في الباص (Bass) والسوبرانو (Soprano)) إلى ii بحركة كل الأصوات (Voice) صعودًا بخطوة: ما المشكلة؟", en: "From I (C in bass and soprano) to ii with every voice stepping up: what is the problem?", he: "מ־I (C בבס ובסופרן (Soprano)) ל־ii כשכל הקולות (Voice) עולים בצעד: מה הבעיה?" },
    choices: [{ ar: "خامسات/ثامنات متوازية (Parallel Octaves) بين الباص (Bass) والسوبرانو (Parallel octaves/fifths / e.g. bass–soprano)", en: "Parallel octaves/fifths (e.g. bass–soprano)", he: "אוקטבות/קווינטות מקבילות (Parallel Fifths) (למשל בס–סופרן / Parallel octaves/fifths / e.g. bass–soprano)" },
              { ar: "لا مشكلة إطلاقًا (No problem at all)", en: "No problem at all", he: "אין שום בעיה (No problem at all)" },
              { ar: "الأصوات متقاطعة (The voices cross)", en: "The voices cross", he: "הקולות מצטלבים (The voices cross)" }],
    answer: 0,
    why: { ar: "الباص (Bass) والسوبرانو (Soprano) كانا على بعد ثامنة (دو–دو) وبقيا على بعد ثامنة (ري–ري): ثامنات متوازية (Parallel Octaves). الإصلاح: حرّكوا السوبرانو (Soprano) عكس الباص (Bass) أو أبقوا نغمة مشتركة (Common Tone).", en: "Bass and soprano were an octave apart (C–C) and stay an octave apart (D–D): parallel octaves. Fix: move the soprano against the bass or keep a common tone.", he: "הבס (Bass) והסופרן (Soprano) היו במרחק אוקטבה (Octave) (C–C) ונשארו במרחק אוקטבה (Octave) (D–D): אוקטבות מקבילות (Parallel Octaves). תיקון: הזיזו את הסופרן (Soprano) בכיוון מנוגד לבס או שמרו על צליל משותף (Common Tone)." } },
  { id: "satb-1", game: "four-voice-puzzle", notes: [[67, 64, 60, 48]],
    q: { ar: "أي توزيع رباعي صحيح لأكورد (Chord) I في دو الكبير (Major) (سوبرانو، ألتو، تينور، باص)؟", en: "Which four-voice layout is a correct I chord in C major (S, A, T, B)?", he: "איזו פריסה בארבעה קולות (Voice) היא אקורד (Chord) I נכון בדו מז'ור (Major) (S, A, T, B)?" },
    choices: [{ ar: "صول – مي – دو – دو (G – E – C – C)", en: "G – E – C – C", he: "G – E – C – C" },
              { ar: "مي – صول – دو – دو: الألتو (Alto) أعلى من السوبرانو (E – G – C – C: the alto is above the soprano)", en: "E – G – C – C: the alto is above the soprano", he: "E – G – C – C: האלט (Alto) נמצא מעל הסופרן (E – G – C – C: the alto is above the soprano)" },
              { ar: "مي – دو – صول – سي (E – C – G – B)", en: "E – C – G – B", he: "E – C – G – B" }],
    answer: 0,
    why: { ar: "صول–مي–دو–دو: كل النغمات (Note) من أكورد (Chord) دو الكبير، ضمن المدى، وبلا فجوات أكبر من ثامنة بين الأصوات (Voice) العليا. الخيار الأخير فيه سي ليست من الأكورد (Chord).", en: "G–E–C–C: all notes belong to the C-major chord, in range, with no upper-voice gap over an octave. The last option has B, which is not in the chord.", he: "G–E–C–C: כל הצלילים (Note) שייכים לאקורד (Chord) דו מז'ור (Major), בתוך המנעד (Range), בלי פער בין הקולות (Voice) העליונים הגדול מאוקטבה (Octave). באפשרות האחרונה יש B, שאינו שייך לאקורד (Chord)." } },
];
