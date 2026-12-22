// Varied classical background-music playlist — original synthesized
// performances of public-domain piano compositions (no recordings, no paid
// services, nothing unlicensed). Bach's BWV 846 always opens the playlist;
// the remaining pieces then play in a non-repeating shuffle (every piece
// once before any repeat, and a reshuffle never repeats the last piece).
// Browsers block sound before a gesture, so the playlist is armed on load
// and starts only on the visitor's first interaction (tap/click/key press)
// or when they press play/next/previous themselves. The toggle and mute are
// remembered, volume is adjustable, tracks cross-fade at a consistent
// loudness (per-piece gain + compressor), a generated room reverb
// and an inharmonic multi-partial piano voice give it concert warmth,
// and the music ducks (drops very
// low) during listen narration, ear-training and games so it never masks
// voice or exercise tones. Each credit names the composer and piece and
// links to the work's IMSLP page, where a full performance can be heard.
(function () {
  // Event format: [beat, [midi notes], duration in beats, velocity].
  // "arp" pieces arpeggiate each chord (pattern up / updown / seq);
  // "notes" pieces play a sequential melody [midi, beats] over any events.
  function bassChordEvents(groups, start) {
    // Chopin-style left hand: bass note, then the chord twice (12/8 groups).
    var out = [];
    groups.forEach(function (g, i) {
      var t = start + i * 3;
      out.push([t, [g[0]], 3, 0.38], [t + 1, g[1], 2, 0.3], [t + 2, g[1], 1, 0.26]);
    });
    return out;
  }
  function swayEvents(bars) {
    // Satie-style 3/4 sway: low bass on beat 1, soft chord on beats 2-3,
    // alternating Gmaj7 (G + B-D-F#) and Dmaj7 (D + A-C#-F#).
    var out = [];
    for (var i = 0; i < bars; i++) {
      var g = i % 2 === 0;
      out.push([i * 3, [g ? 43 : 50], 3, 0.42]);
      out.push([i * 3 + 1, g ? [59, 62, 66] : [57, 61, 66], 2, 0.34]);
    }
    return out;
  }
  var PIECES = [
    { id: "bwv846", ar: "يوهان سيباستيان باخ — مقدمة (Prelude) في دو الكبير (C Major)، BWV 846",
      en: "J.S. Bach — Prelude in C major, BWV 846", he: "יוהאן סבסטיאן באך — פרלוד (Prelude) בדו מז׳ור (C Major), BWV 846",
      url: "https://imslp.org/wiki/Prelude_and_Fugue_in_C_major,_BWV_846_(Bach,_Johann_Sebastian)",
      beat: 0.42, gain: 0.8,
      // Broken-chord pattern of the opening bars (C, Dm7/C, G7/B, C, Am/C, D7/C).
      arp: { step: 0.5, repeats: 2, vel: 0.34, dur: 1.4, pattern: "updown",
        chords: [[60,64,67,72,76],[60,62,69,74,77],[59,62,67,74,77],
                 [60,64,67,72,76],[60,64,69,76,81],[60,62,66,69,74]] } },
    { id: "clair-de-lune", ar: "كلود ديبوسي — ضوء القمر (Clair de lune) من متتالية بيرغاماسك (Suite bergamasque)",
      en: "Claude Debussy — Clair de lune (Suite bergamasque, No. 3)", he: "קלוד דביסי — אור ירח (Clair de lune) מתוך סוויטה ברגמסק (Suite bergamasque)",
      url: "https://imslp.org/wiki/Suite_Bergamasque_(Debussy,_Claude)",
      beat: 0.38, gain: 1.0,
      // Opening in D-flat major (9/8, beats = eighth notes): the melody in
      // parallel thirds F-Ab, Db-F, C-Eb, Bb-Db, Ab-C over held left-hand
      // pairs, then the single-line descent C-Bb-C-Bb-Eb-Bb-Ab... (bars 1-6).
      events: [
        [1,[65,68],8,0.4],[2,[77,80],4,0.52],[6,[73,77],6,0.52],
        [9,[66,70],9,0.36],[12,[72,75],3,0.5],[15,[73,77],3,0.5],
        [18,[65,68],9,0.36],[18,[72,75],3,0.5],[21,[70,73],3,0.5],[24,[72,75],2,0.5],[26,[73],1,0.45],[27,[77],1,0.45],
        [28,[63,66],8,0.36],[28,[70,73],3,0.5],[31,[68,72],3,0.5],[34,[70,73],2,0.48],
        [36,[61,63],5,0.34],[36,[72],1,0.5],[37,[70],1,0.46],[38,[72],1,0.5],[39,[70],1,0.46],
        [40,[75],1,0.52],[41,[60,63],4,0.32],[41,[70],1,0.46],[42,[68],1,0.46],[43,[70],1,0.46],[44,[68],2,0.46],
        [45,[58,61],5,0.32],[45,[68],1,0.46],[46,[66],1,0.44],[47,[68],1,0.46],[48,[66],1,0.44],[49,[65],5,0.48]] },
    { id: "chopin-op9-no2", ar: "فريديريك شوبان — مقطوعة ليلية (Nocturne) في مي بيمول الكبير (E-flat Major)، Op. 9 No. 2",
      en: "Frédéric Chopin — Nocturne in E-flat major, Op. 9 No. 2", he: "פרדריק שופן — נוקטורן (Nocturne) במי במול מז׳ור (E-flat Major), Op. 9 No. 2",
      url: "https://imslp.org/wiki/Nocturnes_Op.9_(Chopin,_Frederic)",
      beat: 0.36, gain: 0.95,
      // Opening phrase (12/8, beats = eighth notes): Bb pickup rising to the
      // singing G-F-G-F-Eb line, the C-C octave leap, and the descent through
      // D-C-Bb-Ab-G, over the rocking bass-and-chords left hand.
      events: bassChordEvents([
        [39,[51,55,58]],[46,[51,55,58]],[44,[51,56,60]],[39,[51,55,58]],
        [36,[51,55,60]],[44,[51,56,60]],[41,[53,56,60]],[46,[53,58,62]],
        [46,[53,58,62]],[39,[51,55,58]],[44,[51,56,60]],[39,[51,55,58]],
        [39,[51,55,58]],[46,[53,58,62]],[39,[51,55,58]],[39,[51,55,58]]], 2).concat([
        [0,[70],2,0.52],[2,[79],5,0.56],[7,[77],1,0.5],[8,[79],1,0.52],[9,[77],1,0.5],
        [10,[75],2,0.52],[12,[70],2,0.48],[14,[79],2,0.54],[16,[72],1,0.46],[17,[84],2,0.54],
        [19,[79],1,0.5],[20,[82],1,0.52],[21,[80],1,0.5],[22,[79],4,0.52],
        [26,[77],2,0.52],[28,[79],1,0.5],[29,[74],1,0.46],[30,[75],2,0.52],[32,[72],6,0.5],
        [38,[70],1,0.48],[39,[86],1,0.5],[40,[84],1,0.5],[41,[82],1,0.48],[42,[80],1,0.48],
        [43,[79],1,0.48],[44,[80],1,0.48],[45,[72],1,0.44],[46,[74],1,0.46],[47,[75],3,0.52]]) },
    { id: "traumerei", ar: "روبرت شومان (Schumann) — حلم (Träumerei) من مشاهد الطفولة (Kinderszenen)، Op. 15 No. 7",
      en: "Robert Schumann — Träumerei (Kinderszenen, Op. 15 No. 7)", he: "רוברט שומאן (Schumann) — חלום (Träumerei) מתוך תמונות ילדות (Kinderszenen), Op. 15 No. 7",
      url: "https://imslp.org/wiki/Kinderszenen,_Op.15_(Schumann,_Robert)",
      beat: 0.55, gain: 0.95,
      // Opening in F major: C pickup to the long F, climbing E-F-A-C to the
      // high F, settling through G-A-Bb-D, then the phrase again reaching
      // the high A before closing on C (bars 1-8, soft inner chords below).
      events: [
        [1,[53,57,60],4,0.3],[5,[53,57,62],4,0.3],[9,[48,55,58,64],2,0.28],
        [11,[53,57,60],2,0.3],[13,[46,58,62],2,0.28],[15,[53,57,60],2,0.3],[17,[48,55,60],3,0.3],
        [21,[53,57,60],4,0.3],[25,[57,60,64],4,0.28],[29,[50,57,62],2,0.28],
        [31,[43,55,59,65],2,0.28],[33,[48,55,58,64],4,0.28],
        [0,[60],1,0.5],[1,[65],2,0.54],[3,[64],0.5,0.46],[3.5,[65],0.5,0.48],[4,[69],1,0.52],
        [5,[72],1,0.54],[6,[77],2,0.56],[8,[77],1,0.52],[9,[76],0.5,0.48],[9.5,[74],0.5,0.46],
        [10,[72],1,0.5],[11,[65],1,0.48],[12,[67],0.5,0.46],[12.5,[69],0.5,0.48],
        [13,[70],0.5,0.48],[13.5,[74],0.5,0.5],[14,[77],1,0.54],[15,[79],0.5,0.5],
        [15.5,[81],0.5,0.52],[16,[84],1,0.54],[17,[79],1,0.5],[18,[72],2,0.5],
        [20,[60],1,0.5],[21,[65],2,0.54],[23,[64],0.5,0.46],[23.5,[65],0.5,0.48],[24,[69],1,0.52],
        [25,[72],1,0.54],[26,[81],2,0.56],[28,[79],0.5,0.5],[28.5,[77],0.5,0.48],[29,[76],1,0.5],
        [30,[77],1,0.5],[31,[69],1,0.48],[32,[74],1,0.5],[33,[77],1,0.52],
        [34,[76],0.5,0.48],[34.5,[75],0.5,0.46],[35,[74],1,0.48],[36,[76],1,0.5],[37,[72],3,0.52]] },
    { id: "gymnopedie-1", ar: "إريك ساتي (Satie) — جيمنوبيدي رقم 1 (Gymnopédie No. 1)",
      en: "Erik Satie — Gymnopédie No. 1", he: "אריק סאטי (Satie) — גימנופדי מס׳ 1 (Gymnopédie No. 1)",
      url: "https://imslp.org/wiki/3_Gymnop%C3%A9dies_(Satie,_Erik)",
      beat: 0.8, gain: 1.05,
      // Four bars of Gmaj7/Dmaj7 sway, then the floating melody
      // F#-A-G-F#-C#-B-C#-D-A settling on the long held F#.
      events: swayEvents(12).concat([
        [13,[78],1,0.52],[14,[81],1,0.54],[15,[79],1,0.52],[16,[78],1,0.5],[17,[73],1,0.48],
        [18,[71],1,0.48],[19,[73],1,0.48],[20,[74],1,0.5],[21,[69],3,0.5],[24,[66],12,0.46]]) },
    { id: "pathetique-adagio", ar: "لودفيغ فان بيتهوفن — أداجيو كانتابيلي (Adagio cantabile) من سوناتا (Sonata) الباثيتيك (Pathétique)، Op. 13",
      en: "L. van Beethoven — Adagio cantabile (Pathétique Sonata, Op. 13)", he: "לודוויג ואן בטהובן — אדג׳יו קנטבילה (Adagio cantabile) מתוך סונטת הפתטית (Pathétique), Op. 13",
      url: "https://imslp.org/wiki/Piano_Sonata_No.8,_Op.13_(Beethoven,_Ludwig_van)",
      beat: 0.9, gain: 0.95,
      // Lyrical A-flat major theme (C-Bb-Eb-Db-C-Eb-Ab-Bb...) over the gentle
      // repeating inner-voice figure Ab-Eb / G-Eb and a soft bass.
      arp: { step: 0.25, repeats: 4, vel: 0.2, dur: 0.6, pattern: "seq",
        chords: [[56,63],[55,63],[56,63],[51,58],[56,63],[55,63],[56,63],[51,58],[56,63],[56,63]] },
      events: [
        [0,[44],4,0.36],[4,[51],4,0.34],[8,[44],4,0.36],[12,[51],4,0.34],[16,[44],4,0.36],
        [0,[60],1.5,0.54],[1.5,[58],0.5,0.48],[2,[63],1,0.54],[3,[61],0.5,0.5],[3.5,[60],0.5,0.48],
        [4,[63],1,0.54],[5,[68],1,0.56],[6,[70],2,0.56],[8,[75],1,0.54],[9,[76],1,0.52],
        [10,[77],2,0.56],[12,[75],0.5,0.5],[12.5,[73],0.5,0.48],[13,[72],1,0.5],
        [14,[70],2,0.52],[16,[68],4,0.54]] },
    { id: "k545", ar: "فولفغانغ أماديوس موتسارت — سوناتا البيانو (Piano Sonata) في دو الكبير (C Major)، K.545 (الحركة الأولى / 1st Movement)",
      en: "W.A. Mozart — Piano Sonata in C major, K.545 (1st movement)", he: "וולפגנג אמדאוס מוצרט — סונטה לפסנתר (Piano Sonata) בדו מז׳ור (C Major), K.545 (פרק ראשון / 1st Movement)",
      url: "https://imslp.org/wiki/Piano_Sonata_No.16,_K.545_(Mozart,_Wolfgang_Amadeus)",
      beat: 0.55, gain: 0.85, notesVel: 0.5,
      // Alberti-bass left hand under the opening C-major melody, heard twice.
      arp: { step: 0.5, repeats: 1, vel: 0.24, dur: 0.8, pattern: "seq",
        chords: [[48,55,52,55],[43,50,47,50],[48,55,52,55],[43,50,47,50],
                 [48,55,52,55],[43,50,47,50],[48,55,52,55],[43,50,47,50],
                 [48,55,52,55],[43,50,47,50],[48,55,52,55]] },
      notes: [[72,1],[76,.5],[79,.5],[84,1],[79,.5],[84,.5],[83,1],[81,.5],[83,.5],[79,1],[72,2],
              [72,1],[76,.5],[79,.5],[84,1],[79,.5],[84,.5],[83,1],[81,.5],[83,.5],[79,1],[72,2]] },
    { id: "schubert-d899-no3", ar: "فرانز شوبرت (Schubert) — ارتجالية (Impromptu) في صول بيمول الكبير (G-flat Major)، D. 899 No. 3",
      en: "Franz Schubert — Impromptu in G-flat major, D. 899 No. 3", he: "פרנץ שוברט (Schubert) — אימפרומפטו (Impromptu) בסול במול מז׳ור (G-flat Major), D. 899 No. 3",
      url: "https://imslp.org/wiki/4_Impromptus,_D.899_(Schubert,_Franz)",
      beat: 0.7, gain: 0.9,
      // Serene opening: the repeated Bb melody over flowing triplet
      // arpeggios (Gb - Ebm - Abm - Db) and a soft held bass.
      arp: { step: 1 / 3, repeats: 4, vel: 0.26, dur: 0.7, pattern: "up",
        chords: [[54,58,61],[51,54,58],[56,59,63],[49,53,56],[54,58,61],[49,53,56]] },
      events: [
        [0,[42],4,0.36],[4,[39],4,0.34],[8,[44],4,0.34],[12,[49],4,0.34],[16,[42],4,0.36],[20,[49],4,0.34],
        [0,[70],2,0.54],[2,[70],1,0.5],[3,[70],1,0.5],[4,[70],2,0.54],[6,[66],1,0.5],
        [7,[68],1,0.5],[8,[70],2,0.54],[10,[68],1,0.5],[11,[66],1,0.48],[12,[65],1,0.48],
        [13,[63],1,0.46],[14,[61],2,0.48],[16,[66],2,0.52],[18,[70],2,0.54],
        [20,[68],1,0.5],[21,[69],1,0.48],[22,[70],2,0.52]] },
    { id: "woo59", ar: "لودفيغ فان بيتهوفن — من أجل إليز (Für Elise)، WoO 59",
      en: "L. van Beethoven — Für Elise, WoO 59", he: "לודוויג ואן בטהובן — לאליזה (Für Elise), WoO 59",
      url: "https://imslp.org/wiki/Fur_elise",
      beat: 0.6, gain: 0.9, notesVel: 0.52,
      events: [
        [4,[45,52],2,0.3],[8,[40,52,56],2,0.28],[12,[45,52],2,0.3],
        [16,[45,52],2,0.3],[20,[40,52,56],2,0.28]],
      notes: [[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],
              [69,1],[60,.5],[64,.5],[69,.5],[71,1],[64,.5],[68,.5],[71,.5],[72,1],
              [76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],[69,2]] }
  ];
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // Bach first, then a non-repeating shuffle of the rest of the playlist.
  var order = [0].concat(shuffle(PIECES.map(function (_, i) { return i; }).slice(1)));
  var pos = 0, idx = order[0];
  var ctx = null, master = null, playing = false, timer = null, suspendTimer = null;
  var currentTrack = null; // { gain, sources[] } for fades / clean skips
  var ducked = false, duckTimer = null;
  var enabled = false, muted = false;
  try {
    enabled = false; // Quality hold: ignore previous autoplay preferences.
    muted = localStorage.getItem("sally-bg-music-muted") === "on";
  } catch (e) {}
  var lang = function () { return ["en","he"].includes(document.documentElement.lang) ? document.documentElement.lang : "ar"; };
  // Sally (2026-12-21): «خلي الموسيقى تنزل لتحت» + «يكون في كبسة
  // دائرة وتفتح» — one tidy circular note button at the bottom that
  // expands into the player panel (play/pause, previous/next, mute,
  // volume, track name). Second tap or Escape closes it and focus
  // returns to the circular button.
  var bar = document.createElement("div");
  bar.className = "bg-music";
  bar.innerHTML =
    '<div class="bg-music-panel" id="bgMusicPanel" role="region" hidden>' +
    '<button type="button" class="bg-music-btn" aria-pressed="false"></button>' +
    '<span class="bg-music-nav">' +
    '<button type="button" class="bg-music-prev"></button>' +
    '<button type="button" class="bg-music-next"></button>' +
    '<button type="button" class="bg-music-mute" aria-pressed="false"></button></span>' +
    '<label class="bg-music-vol"><span></span>' +
    '<input type="range" min="0" max="100" value="35" aria-label="Volume"></label>' +
    '<div class="bg-music-credit" role="status" aria-live="polite"></div></div>' +
    '<button type="button" class="bg-music-fab" aria-expanded="false" ' +
    'aria-controls="bgMusicPanel"><span aria-hidden="true">♪</span></button>';
  document.body.appendChild(bar);
  bar.hidden = true;
  bar.style.display = 'none'; // No unverified background soundtrack.
  var fab = bar.querySelector(".bg-music-fab");
  var panel = bar.querySelector(".bg-music-panel");
  var btn = bar.querySelector(".bg-music-btn");
  var prevBtn = bar.querySelector(".bg-music-prev");
  var nextBtn = bar.querySelector(".bg-music-next");
  var muteBtn = bar.querySelector(".bg-music-mute");
  var vol = bar.querySelector("input");
  var volLabel = bar.querySelector(".bg-music-vol span");
  var credit = bar.querySelector(".bg-music-credit");
  function renderCredit() {
    var L = lang(), piece = PIECES[idx];
    credit.innerHTML = "";
    var span = document.createElement("span");
    span.textContent = (playing
        ? (L === "he" ? "מתנגן כעת: " : L === "en" ? "Now playing: " : "يُعزف الآن: ")
        : (L === "he" ? "ברשימת ההשמעה: " : L === "en" ? "In the playlist: " : "في قائمة التشغيل: ")) +
      (piece[L] || piece.en) +
      (L === "he" ? " · ביצוע מקורי מסונתז באתר" : L === "en" ? " · original synthesized performance" : " · أداء أصلي مُركَّب داخل الموقع");
    var a = document.createElement("a");
    a.href = piece.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = L === "he" ? "האזינו ליצירה המלאה" : L === "en" ? "Listen to the full piece" : "استمع إلى المقطوعة كاملة";
    credit.title = span.textContent;
    credit.appendChild(span); credit.appendChild(document.createTextNode(" · "));
    credit.appendChild(a);
  }
  function labels() {
    var L = lang();
    var open = !panel.hidden;
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    fab.setAttribute("aria-label", open
      ? (L === "he" ? "סגירת נגן המוזיקה" : L === "en" ? "Close music player" : "إغلاق مشغّل الموسيقى")
      : (L === "he" ? "פתיחת נגן המוזיקה" : L === "en" ? "Open music player" : "فتح مشغّل الموسيقى"));
    panel.setAttribute("aria-label",
      L === "he" ? "נגן מוזיקת רקע" : L === "en" ? "Background music player" : "مشغّل الموسيقى الخلفية");
    btn.textContent = playing
      ? (L === "he" ? "⏸ השהיה" : L === "en" ? "⏸ Pause" : "⏸ إيقاف مؤقت")
      : (L === "he" ? "▶ ניגון" : L === "en" ? "▶ Play" : "▶ تشغيل");
    btn.setAttribute("aria-label", playing
      ? (L === "he" ? "⏸ השהיית מוזיקת הרקע" : L === "en" ? "⏸ Pause background music" : "⏸ إيقاف الموسيقى الخلفية")
      : enabled
        ? (L === "he" ? "🎼 פסנתר קלאסי ברקע — באך תחילה, יתחיל במגע הראשון" : L === "en" ? "🎼 Classical piano in the background — Bach first, starts on first tap" : "🎼 بيانو كلاسيكي في الخلفية — باخ أولًا، بيبدأ عند أول لمسة")
        : (L === "he" ? "🎼 ניגון מוזיקה קלאסית ברקע" : L === "en" ? "🎼 Play classical background music" : "🎼 تشغيل موسيقى كلاسيكية خلفية"));
    prevBtn.textContent = L === "he" ? "⏮ הקודם" : L === "en" ? "⏮ Previous" : "⏮ السابق";
    nextBtn.textContent = L === "he" ? "הבא ⏭" : L === "en" ? "Next ⏭" : "التالي ⏭";
    muteBtn.textContent = muted
      ? (L === "he" ? "🔊 ביטול השתקה" : L === "en" ? "🔊 Unmute" : "🔊 إلغاء الكتم")
      : (L === "he" ? "🔇 השתקה" : L === "en" ? "🔇 Mute" : "🔇 كتم");
    prevBtn.setAttribute("aria-label", prevBtn.textContent);
    nextBtn.setAttribute("aria-label", nextBtn.textContent);
    muteBtn.setAttribute("aria-label", muteBtn.textContent);
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    volLabel.textContent = L === "he" ? "עוצמה" : L === "en" ? "Volume" : "الصوت";
    vol.setAttribute("aria-label", volLabel.textContent);
    btn.setAttribute("aria-pressed", (playing || enabled) ? "true" : "false");
    renderCredit();
  }
  function setPanelOpen(open, returnFocus) {
    panel.hidden = !open;
    bar.classList.toggle("bg-music-open", open);
    labels();
    if (open) btn.focus();
    else if (returnFocus) fab.focus();
  }
  fab.addEventListener("click", function () {
    setPanelOpen(panel.hidden, true);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) setPanelOpen(false, true);
  });
  var noiseBuffer = null; // shared hammer-noise buffer, built once
  function tone(track, midi, at, dur, vel) {
    // Richer piano voice (Sally 2026-12-21: «الموسيقى مش كتير حلوة حطها
    // بجودة احلى»): a physical-model style string instead of a bare
    // triangle wave — inharmonic partials (real piano strings are stiff,
    // so upper partials sit slightly sharp), two detuned unison strings
    // on the fundamental, velocity-dependent brightness through a gentle
    // low-pass, a soft hammer-noise transient, a two-stage decay (fast
    // initial fall, then a long quiet pedal ring), and slight stereo
    // placement by pitch (low notes left, high notes right, as heard
    // from the player's bench). Still fully synthesized in-site from
    // public-domain compositions: no recordings, nothing unlicensed.
    var f0 = 440 * Math.pow(2, (midi - 69) / 12);
    // Lower strings ring far longer than high ones.
    var ring = Math.min(8, Math.max(dur * 1.7,
      6.5 * Math.pow(2, (48 - midi) / 28)));
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vel, at + 0.006);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vel * 0.38), at + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, at + ring);
    // Warmth: brighter when played harder, never harsh.
    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Math.min(9500, Math.max(2400, f0 * (7 + vel * 9)));
    filter.Q.value = 0.4;
    g.connect(filter);
    if (ctx.createStereoPanner) {
      var pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-0.32, Math.min(0.32, (midi - 62) / 75));
      filter.connect(pan); pan.connect(track.gain);
    } else {
      filter.connect(track.gain);
    }
    var B = Math.min(0.0009, 0.00028 * Math.pow(2, (60 - midi) / 24)); // inharmonicity
    var bright = 0.55 + vel * 0.9; // harder touch = more upper partials
    var partials = midi < 55 ? 8 : midi < 74 ? 7 : 5;
    for (var n = 1; n <= partials; n++) {
      var freq = n * f0 * Math.sqrt(1 + B * n * n);
      if (freq > 12500) break;
      var amp = Math.pow(1 / n, 1.55) * Math.exp(-n / (3.2 * bright));
      if (n === 1) amp = 0.7;
      var pDecay = Math.max(0.14, ring / (1 + (n - 1) * 1.15));
      var strings = n === 1 ? [-2.2, 2.2] : [0]; // detuned unison pair
      strings.forEach(function (cents) {
        var o = ctx.createOscillator(), og = ctx.createGain();
        o.type = "sine";
        o.frequency.value = freq;
        o.detune.value = cents;
        og.gain.setValueAtTime(amp / strings.length, at);
        og.gain.exponentialRampToValueAtTime(0.0001, at + pDecay);
        o.connect(og); og.connect(g);
        o.start(at); o.stop(at + ring + 0.05);
        track.sources.push(o);
      });
    }
    // Felt-hammer transient: a whisper of filtered noise at the attack.
    if (noiseBuffer) {
      var src = ctx.createBufferSource(); src.buffer = noiseBuffer;
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.Q.value = 0.7;
      bp.frequency.value = Math.min(4200, Math.max(700, f0 * 3.5));
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(vel * 0.1, at);
      ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
      src.connect(bp); bp.connect(ng); ng.connect(track.gain);
      src.start(at, Math.random() * 0.4); src.stop(at + 0.09);
      track.sources.push(src);
    }
  }
  function schedule(piece, track, startAt) {
    var endBeat = 0;
    function play(beat, midis, durBeats, vel) {
      // Divide chord velocity by sqrt(note count) for consistent loudness.
      var v = vel / Math.sqrt(midis.length);
      // Expressive shaping (deterministic, so every visit phrases the same
      // way): a gentle phrase arc in velocity and a few milliseconds of
      // timing breathing instead of a robotic grid; the top voice of a
      // chord is voiced slightly stronger, as a pianist brings out melody.
      var arc = 0.93 + 0.07 * Math.sin(beat * 0.45);
      var breathe = Math.sin(beat * 1.7) * 0.008;
      var top = Math.max.apply(null, midis), low = Math.min.apply(null, midis);
      midis.forEach(function (m) {
        var voice = midis.length > 1 && m === top ? 1.15
                  : midis.length > 2 && m === low ? 0.9 : 1;
        tone(track, m, Math.max(startAt, startAt + beat * piece.beat + breathe),
             Math.max(0.35, durBeats * piece.beat * 1.5), v * arc * voice);
      });
      endBeat = Math.max(endBeat, beat + durBeats);
    }
    (piece.events || []).forEach(function (e) { play(e[0], e[1], e[2], e[3]); });
    if (piece.arp) {
      var t = 0, arp = piece.arp;
      arp.chords.forEach(function (ch) {
        var seq = arp.pattern === "updown"
          ? ch.concat(ch.slice(1, -1).reverse()) : ch;
        for (var r = 0; r < arp.repeats; r++)
          seq.forEach(function (m) { play(t, [m], arp.dur, arp.vel); t += arp.step; });
      });
    }
    if (piece.notes) {
      var nt = 0;
      piece.notes.forEach(function (n) {
        play(nt, [n[0]], n[1], piece.notesVel || 0.5); nt += n[1];
      });
    }
    return endBeat * piece.beat; // excerpt length in seconds
  }
  function fadeOutTrack(track, seconds) {
    if (!track || !ctx) return;
    var now = ctx.currentTime;
    track.gain.gain.cancelScheduledValues(now);
    track.gain.gain.setValueAtTime(track.gain.gain.value, now);
    track.gain.gain.linearRampToValueAtTime(0.0001, now + seconds);
    setTimeout(function () {
      track.sources.forEach(function (o) { try { o.stop(); } catch (e) {} });
      try { track.gain.disconnect(); } catch (e) {}
    }, seconds * 1000 + 120);
  }
  function playPiece(piece) {
    var track = { gain: ctx.createGain(), sources: [] };
    track.gain.gain.value = 0.0001;
    track.gain.connect(master);
    currentTrack = track;
    var startAt = ctx.currentTime + 0.08;
    var dur = schedule(piece, track, startAt);
    // Fade in, then fade out into the next track (gentle cross-fade).
    var peak = piece.gain || 1;
    track.gain.gain.setValueAtTime(0.0001, startAt);
    track.gain.gain.linearRampToValueAtTime(peak, startAt + 1.2);
    track.gain.gain.setValueAtTime(peak, startAt + Math.max(1.3, dur - 1.4));
    track.gain.gain.linearRampToValueAtTime(0.0001, startAt + dur + 0.3);
    setTimeout(function () { // release the finished track's nodes
      if (track !== currentTrack) try { track.gain.disconnect(); } catch (e) {}
    }, (dur + 1) * 1000);
    labels();
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      if (!playing) return;
      advance(1, false); // cross-fade into the next shuffled piece
    }, Math.max(1500, (dur - 1.1) * 1000));
  }
  function applyGain() {
    if (!master || !ctx) return;
    var base = vol.value / 100 * 0.38; // fuller piano voice, compressor guards peaks
    var target = muted ? 0 : ducked ? base * 0.12 : base; // duck under voice/games
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(target, now + 0.4);
  }
  function ensureContext() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    var out = ctx.destination;
    if (ctx.createDynamicsCompressor) {
      // Gentle glue compression: even loudness between pieces and
      // dense/sparse passages without squashing the piano's dynamics.
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 3;
      comp.attack.value = 0.004; comp.release.value = 0.28;
      comp.connect(ctx.destination);
      out = comp;
    }
    master.connect(out);
    // Concert-room warmth: a generated stereo impulse response (decaying,
    // low-passed noise — no recorded samples) fed in parallel at a low
    // wet level, so notes bloom and blend like a real piano in a room
    // instead of sounding dry and electronic.
    if (ctx.createConvolver) {
      var seconds = 2.4, rate = ctx.sampleRate;
      var impulse = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
      for (var ch = 0; ch < 2; ch++) {
        var data = impulse.getChannelData(ch), smooth = 0;
        for (var i = 0; i < data.length; i++) {
          var t = i / data.length;
          smooth += 0.32 * ((Math.random() * 2 - 1) - smooth);
          data[i] = smooth * Math.pow(1 - t, 2.6) * 0.9;
        }
      }
      var verb = ctx.createConvolver(); verb.buffer = impulse;
      var wet = ctx.createGain(); wet.gain.value = 0.2;
      master.connect(verb); verb.connect(wet); wet.connect(out);
    }
    // One second of noise reused for every hammer transient.
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var nd = noiseBuffer.getChannelData(0);
    for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
  }
  function start() {
    // Quality hold until licensed, professionally reviewed recordings replace synthesis.
    return;
    if (playing || !enabled) return;
    ensureContext();
    if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = null; }
    ctx.resume();
    playing = true; labels(); applyGain();
    playPiece(PIECES[idx]); // Bach (BWV 846) is first when the site opens
  }
  function stop() {
    playing = false;
    if (timer) clearTimeout(timer);
    if (currentTrack) { fadeOutTrack(currentTrack, 0.35); currentTrack = null; }
    if (ctx) suspendTimer = setTimeout(function () {
      if (!playing && ctx) ctx.suspend();
    }, 500);
    labels();
  }
  function setEnabled(on) {
    enabled = on;
    try { localStorage.setItem("sally-bg-music", on ? "on" : "off"); } catch (e) {}
    if (on) start(); else stop();
    labels();
  }
  function setMuted(on) {
    muted = !!on;
    try { localStorage.setItem("sally-bg-music-muted", muted ? "on" : "off"); } catch (e) {}
    applyGain(); labels();
  }
  function advance(dir, userInitiated) {
    if (dir > 0) {
      if (pos < order.length - 1) {
        pos++;
      } else {
        // Reshuffle the whole playlist; never repeat the piece just played.
        var last = idx;
        order = shuffle(PIECES.map(function (_, i) { return i; }));
        if (order[0] === last) { var t = order[0]; order[0] = order[1]; order[1] = t; }
        pos = 0;
      }
    } else {
      pos = (pos - 1 + order.length) % order.length;
    }
    idx = order[pos];
    if (playing) {
      if (currentTrack) fadeOutTrack(currentTrack, 0.45); // cross-fade out
      playPiece(PIECES[idx]);
    } else if (userInitiated) {
      setEnabled(true); // pressing next/previous is itself the user gesture
    } else {
      labels();
    }
  }
  function duck(on) {
    ducked = !!on;
    if (duckTimer) { clearTimeout(duckTimer); duckTimer = null; }
    applyGain();
  }
  btn.addEventListener("click", function () { setEnabled(!(playing || enabled)); });
  nextBtn.addEventListener("click", function () { advance(1, true); });
  prevBtn.addEventListener("click", function () { advance(-1, true); });
  muteBtn.addEventListener("click", function () { setMuted(!muted); });
  vol.addEventListener("input", function () {
    if (muted && vol.value > 0) setMuted(false); else applyGain();
  });
  // Browser rules: no sound before a user gesture, so the playlist starts on
  // the first interaction anywhere on the page (except its own controls, so
  // tapping the toggle to turn it off does not start it first).
  function firstInteraction(e) {
    if (e.target && e.target.closest && e.target.closest(".bg-music")) return;
    document.removeEventListener("pointerdown", firstInteraction, true);
    document.removeEventListener("keydown", firstInteraction, true);
    document.removeEventListener("touchstart", firstInteraction, true);
    if (!enabled) return;
    // If the first tap is Listen or a game, start already ducked.
    if (e.target && e.target.closest &&
        e.target.closest(".listen-bar, [data-ear-training], .game-island, #games, .harmony-choices")) ducked = true;
    start();
  }
  document.addEventListener("pointerdown", firstInteraction, true);
  document.addEventListener("keydown", firstInteraction, true);
  document.addEventListener("touchstart", firstInteraction, true);
  // Duck during ear-training/games so the music never masks exercise tones;
  // restore after a quiet spell with no game interaction. (Listen narration
  // ducks via SallyBackgroundMusic.duck from listen.js.)
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-ear-training], .game-island, #games, .harmony-choices")) {
      duck(true);
      duckTimer = setTimeout(function () { duck(false); }, 10000);
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden && playing) ctx.suspend();
    else if (!document.hidden && playing) ctx.resume();
  });
  document.addEventListener("sally-lang", labels);
  labels();
  window.SallyBackgroundMusic = {
    pieces: PIECES, stop: stop, start: start, duck: duck, setEnabled: setEnabled,
    next: function () { advance(1, true); },
    previous: function () { advance(-1, true); },
    setMuted: setMuted,
    current: function () { return PIECES[idx]; },
    order: function () { return order.slice(); }
  };
})();
