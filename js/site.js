// Sally Music Classes — trilingual language switcher (Arabic RTL default /
// English LTR / Hebrew RTL), persisted choice, and Sally's logo (base64
// asset: binary files cannot travel through the UTF-8 snapshot push;
// decoded here byte-for-byte).
(function () {
  var KEY = "sally-lang";
  var LANGS = ["ar", "en", "he"];
  var TITLES = {
    ar: "Sally Music Classes — دروس بيانو وغناء ونظرية الموسيقى (Music Theory)",
    en: "Sally Music Classes — Piano, Singing & Music Theory",
    he: "Sally Music Classes — שיעורי פסנתר, שירה ותאוריית מוזיקה"
  };
  function norm(lang) { return LANGS.indexOf(lang) >= 0 ? lang : "ar"; }
  function apply(lang, updateUrl) {
    lang = norm(lang);
    if (updateUrl) { try { var u = new URL(location.href);
      u.searchParams.set("lang", lang);
      history.replaceState(null, "", u); } catch (e) {} }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    document.querySelectorAll("[data-ar]").forEach(function (el) {
      var v = el.getAttribute("data-" + lang) || el.getAttribute("data-ar");
      if (v != null) el.textContent = v;
    });
    [["aria", "aria-label"], ["alt", "alt"], ["placeholder", "placeholder"],
     ["title", "title"]].forEach(function (pair) {
      document.querySelectorAll("[data-ar-" + pair[0] + "]").forEach(function (el) {
        var v = el.getAttribute("data-" + lang + "-" + pair[0]) ||
                el.getAttribute("data-ar-" + pair[0]);
        if (v != null) el.setAttribute(pair[1], v);
      });
    });
    document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      var active = btn.getAttribute("data-lang-btn") === lang;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.setAttribute("lang", btn.getAttribute("data-lang-btn"));
      btn.classList.toggle("active", active);
    });
    var t = document.body && document.body.getAttribute("data-title-" + lang);
    document.title = t || TITLES[lang];
    var desc = document.body && document.body.getAttribute("data-desc-" + lang);
    var meta = document.querySelector('meta[name="description"]');
    if (meta && desc) meta.setAttribute("content", desc);
    try {
      localStorage.setItem(KEY, lang);
      localStorage.setItem("sally-music-world-lang", lang);
    } catch (e) { /* private mode */ }
    document.dispatchEvent(new CustomEvent("sally-lang", { detail: { lang: lang } }));
  }
  var saved = null;
  try { saved = new URLSearchParams(location.search).get("lang"); } catch (e) {}
  if (LANGS.indexOf(saved) < 0) saved = null;
  if (!saved) { try {
    saved = localStorage.getItem(KEY) ||
            localStorage.getItem("sally-music-world-lang");
  } catch (e) { /* ignore */ } }
  document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      apply(btn.getAttribute("data-lang-btn"), true);
    });
  });
  window.SallyLang = { apply: apply, langs: LANGS.slice() };
  apply(saved);
  // Images: fetch a base64 asset only when an element that needs it is
  // near the viewport (portrait exists only on index; shop photos were
  // all downloading at load despite loading="lazy"). Validate the
  // response so a 404 body can never become a broken data URI.
  function loadB64(url, imgs) {
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (txt) {
      var clean = txt.replace(/\s/g, "");
      if (!/^[A-Za-z0-9+/=]+$/.test(clean)) return;
      var src = "data:image/jpeg;base64," + clean;
      imgs.forEach(function (img) { img.src = src; });
    }).catch(function () { /* alt text remains */ });
  }
  function lazyB64(url, imgs) {
    imgs = Array.prototype.slice.call(imgs);
    if (!imgs.length) return;
    if (!("IntersectionObserver" in window)) { loadB64(url, imgs); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        io.disconnect(); loadB64(url, imgs);
      }
    }, { rootMargin: "600px" });
    imgs.forEach(function (img) { io.observe(img); });
  }
  lazyB64("assets/sally-portrait.jpg.b64", document.querySelectorAll(".sally-portrait"));
  document.querySelectorAll("[data-b64-src]").forEach(function (img) {
    lazyB64(img.getAttribute("data-b64-src"), [img]);
  });
  loadB64("assets/logo.jpg.b64", document.querySelectorAll(".logo-img"));
})();

// Knowledge/Bagrut checklists: guest progress on this device only.
(function () {
  var KEY = "sally-checklists";
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
  document.querySelectorAll("[data-check]").forEach(function (box) {
    if (saved[box.getAttribute("data-check")]) box.checked = true;
    box.addEventListener("change", function () {
      saved[box.getAttribute("data-check")] = box.checked;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* private mode */ }
    });
  });
})();

// Side לשונית drawer + always-visible Registration CTA (Sally,
// 2026-12-20; layout clarified 2026-12-21: «وخلي الاشياء الي من فوق
// تكون بال לשונית»). The actual top heading/nav row and language switch
// move into the side three-line drawer; the sticky top bar stays clean
// and minimal: three-line button, logo/name, languages and Registration
// visible everywhere (Sally: «ومن فوق يكون اللغات كمان»). No-JS visitors still get the static top nav in the HTML.
// Trilingual labels ride the same data-ar/en/he system as the rest of
// the site; booking/agreement rules are untouched.
(function () {
  if (document.getElementById("siteDrawer")) return;
  if (/admin\.html$/.test(location.pathname)) return;
  var topbar = document.querySelector(".topbar");
  var nav = document.querySelector(".mainnav");
  var langSwitch = document.querySelector(".lang-switch");
  var onIndex = /(^|\/)(index\.html)?$/.test(location.pathname);
  var registerHref = onIndex ? "#register" : "index.html#register";

  // Games page has no static mainnav: build the same heading list so its
  // top controls (language + sound) also live in the לשונית.
  if (!nav) {
    nav = document.createElement("nav");
    nav.className = "mainnav";
    nav.setAttribute("aria-label", "التنقل الرئيسي");
    nav.setAttribute("data-ar-aria", "التنقل الرئيسي");
    nav.setAttribute("data-en-aria", "Main navigation");
    nav.setAttribute("data-he-aria", "ניווט ראשי");
    [
      ["index.html#home","الرئيسية","Home","דף הבית"],
      ["index.html#about","عن سالي","About Sally","על סאלי"],
      ["index.html#programs","البرامج","Programs","תוכניות הלימוד"],
      ["index.html#register","التسجيل","Registration","הרשמה"],
      ["index.html#students","منطقة الطلاب","Student Area","אזור התלמידים"],
      ["arabic-music.html","الموسيقى العربية (Arabic Music)","Arabic Music","מוזיקה ערבית (Arabic Music)"],
      ["classical-music.html","الموسيقى الكلاسيكية (Classical Music)","Classical Music","מוזיקה קלאסית (Classical Music)"],
      ["piano-education.html","تعليم البيانو (Piano Education)","Piano Education","חינוך לפסנתר (Piano Education)"],
      ["knowledge.html","موسوعة الموسيقى","Music Knowledge","אנציקלופדיית המוזיקה"],
      ["harmony.html","الهارموني وقيادة الأصوات (Harmony and Voice Leading)","Harmony and Voice Leading","הרמוניה והולכת קולות (Harmony and Voice Leading)"],
      ["bagrut.html","تحضير البجروت (Bagrut Prep)","Bagrut Prep","הכנה לבגרות (Bagrut Prep)"],
      ["games.html","عالم سالي الموسيقي","Sally Music World","עולם המוזיקה של סאלי"],
      ["shop.html","المتجر","Shop","חנות"]
    ].forEach(function (item) {
      var a = document.createElement("a");
      a.href = item[0];
      a.setAttribute("data-ar", item[1]);
      a.setAttribute("data-en", item[2]);
      a.setAttribute("data-he", item[3]);
      a.textContent = item[1];
      if (item[0] === "games.html") a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    });
  }

  var menuBtn = document.createElement("button");
  menuBtn.type = "button";
  menuBtn.className = "menu-btn";
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.setAttribute("aria-controls", "siteDrawer");
  menuBtn.setAttribute("aria-label", "فتح قائمة التنقل");
  menuBtn.setAttribute("data-ar-aria", "فتح قائمة التنقل");
  menuBtn.setAttribute("data-en-aria", "Open navigation menu");
  menuBtn.setAttribute("data-he-aria", "פתיחת תפריט הניווט");
  menuBtn.innerHTML = '<span aria-hidden="true">☰</span>';

  var cta = document.createElement("a");
  cta.className = "btn btn-primary register-cta";
  cta.href = registerHref;
  cta.setAttribute("data-ar", "التسجيل في الدروس");
  cta.setAttribute("data-en", "Register for lessons");
  cta.setAttribute("data-he", "הרשמה לשיעורים");
  cta.textContent = "التسجيل في الدروس";

  if (topbar) {
    topbar.classList.add("topbar-minimal");
    topbar.insertBefore(menuBtn, topbar.firstChild);
    if (langSwitch) { langSwitch.classList.add("top-lang"); topbar.appendChild(langSwitch); }
    topbar.appendChild(cta);
  } else {
    // Games: a clean minimal top row above the world banner.
    var header = document.querySelector("header");
    if (!header) return;
    var bar = document.createElement("div");
    bar.className = "topbar topbar-minimal games-topbar";
    var brand = document.createElement("a");
    brand.className = "brand";
    brand.href = "index.html#home";
    brand.setAttribute("aria-label", "Sally Music Classes");
    brand.innerHTML = '<span class="brand-name">Sally <em>Music Classes</em></span>';
    bar.appendChild(menuBtn);
    bar.appendChild(brand);
    if (langSwitch) { langSwitch.classList.add("top-lang"); bar.appendChild(langSwitch); }
    bar.appendChild(cta);
    header.parentNode.insertBefore(bar, header);
  }

  var backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop";
  backdrop.hidden = true;

  var drawer = document.createElement("aside");
  drawer.id = "siteDrawer";
  drawer.className = "site-drawer";
  drawer.hidden = true;
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-modal", "true");
  drawer.setAttribute("aria-label", "قائمة التنقل");
  drawer.setAttribute("data-ar-aria", "قائمة التنقل");
  drawer.setAttribute("data-en-aria", "Navigation menu");
  drawer.setAttribute("data-he-aria", "תפריט ניווט");

  var drawerHead = document.createElement("div");
  drawerHead.className = "drawer-head";
  var drawerTitle = document.createElement("h2");
  drawerTitle.className = "drawer-title";
  drawerTitle.setAttribute("data-ar", "القائمة");
  drawerTitle.setAttribute("data-en", "Menu");
  drawerTitle.setAttribute("data-he", "תפריט");
  drawerTitle.textContent = "القائمة";
  var closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "drawer-close";
  closeBtn.setAttribute("aria-label", "إغلاق القائمة");
  closeBtn.setAttribute("data-ar-aria", "إغلاق القائمة");
  closeBtn.setAttribute("data-en-aria", "Close menu");
  closeBtn.setAttribute("data-he-aria", "סגירת התפריט");
  closeBtn.innerHTML = '<span aria-hidden="true">✕</span>';
  drawerHead.appendChild(drawerTitle);
  drawerHead.appendChild(closeBtn);
  drawer.appendChild(drawerHead);

  // Move (not clone) the top headings into the לשונית.
  nav.classList.add("drawer-nav");
  drawer.appendChild(nav);

  function drawerSection(ar, en, he) {
    var wrap = document.createElement("div");
    wrap.className = "drawer-section";
    var label = document.createElement("h3");
    label.className = "drawer-section-title";
    label.setAttribute("data-ar", ar);
    label.setAttribute("data-en", en);
    label.setAttribute("data-he", he);
    label.textContent = ar;
    wrap.appendChild(label);
    drawer.appendChild(wrap);
    return wrap;
  }
  if (langSwitch) {
    // Languages stay visible on top; a synced copy also lives in drawer.
    var drawerLang = langSwitch.cloneNode(true);
    drawerLang.removeAttribute("id");
    drawerLang.classList.remove("top-lang");
    drawerLang.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (window.SallyLang) window.SallyLang.apply(btn.getAttribute("data-lang-btn"), true);
      });
    });
    drawerSection("اللغة", "Language", "שפה").appendChild(drawerLang);
  }
  // Games sound controls were also at the top: they join the לשונית.
  var gamesControls = document.querySelector("header .row");
  if (gamesControls && document.getElementById("soundBtn")) {
    gamesControls.classList.add("drawer-games-controls");
    drawerSection("الصوت", "Sound", "צליל (Sound)").appendChild(gamesControls);
  }

  var drawerCta = cta.cloneNode(true);
  drawerCta.className = "btn btn-primary register-cta drawer-cta";
  drawer.appendChild(drawerCta);

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  function open() {
    drawer.hidden = false;
    backdrop.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("drawer-open");
    closeBtn.focus();
  }
  function close(returnFocus) {
    if (drawer.hidden) return;
    drawer.hidden = true;
    backdrop.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("drawer-open");
    if (returnFocus) menuBtn.focus();
  }
  menuBtn.addEventListener("click", function () {
    if (drawer.hidden) open(); else close(true);
  });
  closeBtn.addEventListener("click", function () { close(true); });
  backdrop.addEventListener("click", function () { close(true); });
  drawer.addEventListener("click", function (e) {
    if (e.target.closest("a")) close(false);
  });
  document.addEventListener("keydown", function (e) {
    if (drawer.hidden) return;
    if (e.key === "Escape") { close(true); return; }
    if (e.key !== "Tab") return;
    // Keep keyboard focus inside the open לשונית.
    var focusable = drawer.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });

  // Translate the injected labels into the currently active language.
  if (window.SallyLang) {
    window.SallyLang.apply(document.documentElement.lang || "ar");
  }
})();

// Continue-where-you-left-off + uniform lesson prev/next (2026-12-25
// quality round). Dynamic buttons only, in a .continue-hub container the
// Listen exact-text reader skips, so no Arabic narration goes stale.
(function () {
  var LABELS = {
    ar: { cont: "▶ متابعة من حيث توقّفتم", next: "الدرس التالي ←", prev: "→ الدرس السابق",
          games: "🎮 Games of Harmony and Music Theory", checks: "علامات الإتقان" },
    en: { cont: "▶ Continue where you left off", next: "Next lesson →", prev: "← Previous lesson",
          games: "🎮 Games of Harmony and Music Theory", checks: "Mastery checks" },
    he: { cont: "▶ המשיכו מאיפה שעצרתם", next: "השיעור הבא ←", prev: "→ השיעור הקודם",
          games: "🎮 Games of Harmony and Music Theory", checks: "סימוני שליטה" }
  };
  function lang() { return LABELS[document.documentElement.lang] ? document.documentElement.lang : "ar"; }
  function store(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  // Remember the last lesson/topic opened (device only).
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a) return;
    var href = a.getAttribute("href");
    if (/#(lesson|game)-/.test(href) || /harmony\.html#/.test(href)) {
      store("sally-last-visit", JSON.stringify({
        href: /harmony\.html/.test(location.pathname) && href.charAt(0) === "#" ? "harmony.html" + href : href,
        label: (a.textContent || "").trim().slice(0, 80), ts: Date.now() }));
    }
  });
  // Uniform prev/next buttons at the end of every harmony lesson article
  // (the static chain broke at module boundaries: lessons 6, 10-17, 30).
  var lessons = Array.prototype.slice.call(document.querySelectorAll("article.lesson[id]"));
  lessons.forEach(function (art, i) {
    if (art.querySelector(".lesson-nav")) return;
    var nav = document.createElement("div");
    nav.className = "lesson-nav continue-hub";
    function btn(key, href) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn btn-ghost lesson-nav-btn";
      b.setAttribute("data-nav-key", key);
      b.textContent = LABELS[lang()][key];
      b.addEventListener("click", function () { location.hash = href; });
      return b;
    }
    if (lessons[i - 1]) nav.appendChild(btn("prev", "#" + lessons[i - 1].id));
    if (lessons[i + 1]) nav.appendChild(btn("next", "#" + lessons[i + 1].id));
    else nav.appendChild(btn("games", "#harmony-games"));
    art.appendChild(nav);
  });
  // Continue hub in the Student Area, only when progress exists.
  var students = document.getElementById("students");
  if (students) {
    var checks = {};
    try { checks = JSON.parse(read("sally-checklists") || "{}"); } catch (e) {}
    var done = Object.keys(checks).filter(function (k) { return checks[k]; }).length;
    var last = null;
    try { last = JSON.parse(read("sally-last-visit") || "null"); } catch (e) {}
    if (done || last) {
      var hub = document.createElement("div");
      hub.className = "continue-hub card";
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn btn-primary";
      b.setAttribute("data-continue-done", done);
      b.textContent = LABELS[lang()].cont + (done ? " · " + LABELS[lang()].checks + " " + done : "");
      b.addEventListener("click", function () {
        location.href = (last && last.href) || "harmony.html";
      });
      hub.appendChild(b);
      students.insertBefore(hub, students.children[1] || null);
    }
  }
  // Labels follow the language switch like the rest of the page.
  document.addEventListener("sally-lang", function () {
    document.querySelectorAll("[data-nav-key]").forEach(function (b) {
      b.textContent = LABELS[lang()][b.getAttribute("data-nav-key")];
    });
    document.querySelectorAll("[data-continue-done]").forEach(function (b) {
      var done = Number(b.getAttribute("data-continue-done")) || 0;
      b.textContent = LABELS[lang()].cont + (done ? " · " + LABELS[lang()].checks + " " + done : "");
    });
  });
})();

// Site-wide search in the side drawer (2026-12-25). The drawer lives
// outside <main>, and this box also carries .continue-hub, so the Listen
// exact-text reader (main section / article.lesson / .knowledge-card,
// skipping buttons, inputs and .continue-hub) never reads it: Arabic
// narration text cannot go stale because of search. Admin is excluded.
(function () {
  if (/admin\.html$/.test(location.pathname)) return;
  var drawer = document.getElementById("siteDrawer");
  if (!drawer || drawer.querySelector(".site-search")) return;
  var LABELS = {
    ar: { title: "البحث في الموقع", ph: "درس أو موضوع…", none: "لا توجد نتائج مطابقة",
          count: "نتيجة", lesson: "درس" },
    en: { title: "Search the site", ph: "Search for a lesson or topic…", none: "No matching results",
          count: "results", lesson: "Lesson" },
    he: { title: "חיפוש באתר", ph: "חפשו שיעור או נושא…", none: "אין תוצאות מתאימות",
          count: "תוצאות", lesson: "שיעור" }
  };
  var INDEX = [["index.html#home","الرئيسية","Home","דף הבית","sally music classes بيانو غناء piano singing"],["index.html#about","عن سالي","About Sally","על סאלי","معلمة teacher מורה"],["index.html#programs","البرامج: بيانو (Piano) وغناء (Singing) ونظرية الموسيقى (Music Theory)","Programs: piano, singing & music theory","תוכניות: פסנתר (Piano), שירה (Singing) ותאוריה (Music Theory)","دروس lessons שיעורים"],["index.html#how","كيف تبدأون؟ أربع خطوات","How to start: four steps","איך מתחילים? ארבעה צעדים","خطوات steps"],["index.html#register","التسجيل في الدروس — أيام الجمعة","Registration for lessons — Fridays","הרשמה לשיעורים — ימי שישי","تسجيل جمعة سعر register friday price הרשמה שישי מחיר 450"],["index.html#students","منطقة الطلاب","Student Area","אזור התלמידים","تمرين practice אימון"],["index.html#practice","مترونوم (Metronome) ومؤقّت تمرين (Practice Timer)","Metronome & practice timer","מטרונום (Metronome) וטיימר אימון (Practice Timer)","ايقاع tempo קצב"],["index.html#faq","أسئلة شائعة","Frequently asked questions","שאלות נפוצות","سؤال question שאלה"],["index.html#discover","اكتشفوا الموقع: دروس وألعاب ومعرفة","Discover the site: lessons, games & knowledge","גלו את האתר: שיעורים, משחקים וידע",""],["arabic-music.html","الموسيقى العربية (Arabic Music)","Arabic Music","מוזיקה ערבית (Arabic Music)","فيروز ام كلثوم fairuz"],["arabic-music.html#artists","نجوم الموسيقى العربية (Arabic Music)","Stars of Arabic music","כוכבי המוזיקה הערבית (Arabic Music)","فيروز الرحابنة زكي ناصيف ام كلثوم عبد الوهاب سيد درويش fairuz umm kulthum"],["arabic-music.html#maqam","المقام (Maqam) والإيقاع (Rhythm) والطرب (Tarab)","Maqam, rhythm & tarab","מקאם (Maqam), מקצב (Rhythm) וטרב (Tarab)","حجاز نهاوند راست hijaz nahawand rast"],["arabic-music.html#instruments","آلات التخت العربي (Arabic Takht Instruments)","Instruments of the Arabic takht","כלי התחת׳ הערבי (Arabic Takht Instruments)","عود قانون ناي كمان oud qanun nay"],["arabic-music.html#listen","دليل استماع (Listening Guide)","Listening guide","מדריך האזנה (Listening Guide)","استماع listen"],["classical-music.html","الموسيقى الكلاسيكية (Classical Music)","Classical Music","מוזיקה קלאסית (Classical Music)","باخ موتسارت بيتهوفن bach mozart beethoven"],["classical-music.html#eras","العصور الموسيقية الكلاسيكية (Classical Music Eras)","Classical music eras","תקופות המוזיקה הקלאסית (Classical Music Eras)","باروك كلاسيك رومانتي baroque romantic"],["classical-music.html#composers","الملحّنون العظماء (Composers)","Great composers","מלחינים גדולים (Composers)","شوبان ديبوسي chopin debussy"],["classical-music.html#forms","أشكال القطعة الموسيقية (Musical Forms)","Musical forms","צורות מוזיקליות (Musical Forms)","سوناتا سيمفونية sonata symphony"],["classical-music.html#guide","دليل استماع كلاسيكي (Listening Guide)","Classical listening guide","מדריך האזנה קלאסית (Listening Guide)","محقق الملحنين composer detective"],["piano-education.html","تعليم البيانو (Piano Education)","Piano Education","חינוך לפסנתר (Piano Education)","بيانو piano פסנתר"],["piano-education.html#intro","الملحّن (Composer) والعازف المؤدّي (Performer)","Composer and performer","המלחין (Composer) והמבצע (Performer)",""],["piano-education.html#composers","ملحّنو البيانو (Piano Composers)","Piano composers","מלחיני פסנתר (Piano Composers)",""],["piano-education.html#interpreters","أبرز عازفي البيانو (Piano Performers)","Great piano performers","מבצעים גדולים בפסנתר (Piano Performers)","عازف pianist"],["piano-education.html#repertoire","المؤلفات الموسيقية للبيانو (Piano Repertoire) حسب المستوى","Piano repertoire by level","רפרטואר לפסנתר (Piano Repertoire) לפי רמה","قطع pieces יצירות"],["piano-education.html#pathways","مسارات التعلم (Learning Pathways)","Learning pathways","מסלולי למידה (Learning Pathways)","مبتدئ متوسط متقدم beginner advanced מתחיל מתקדם"],["piano-education.html#listening","مقارنة التفسيرات (Interpretations) وأسئلة استماع","Comparing interpretations & listening questions","השוואת פרשנויות (Interpretations) ושאלות האזנה",""],["piano-education.html#videos","الفيديوهات (Video) والنوتات (Scores)","Videos and scores","סרטונים (Video) ותווים (Scores)","يوتيوب youtube"],["knowledge.html","موسوعة الموسيقى (Music Knowledge)","Music Knowledge","אנציקלופדיית המוזיקה (Music Knowledge)","معرفة نظرية theory"],["knowledge.html#roadmap","كل ما يجب أن يعرفه الموسيقي","Everything a musician must know","כל מה שמוזיקאים חייבים לדעת","خارطة roadmap"],["knowledge.html#levels","قوائم إنجاز حسب المستوى","Level checklists","רשימות מעקב לפי רמה","مستوى level רמה"],["knowledge.html#glossary","قاموس المصطلحات (Glossary)","Glossary of terms","מילון מונחים (Glossary)","مصطلحات كلمات terms מונחים"],["knowledge.html#quiz","أسئلة سريعة (Quiz)","Quick questions (quiz)","שאלות מהירות (Quiz)","اختبار quiz"],["harmony.html","الهارموني وقيادة الأصوات (Harmony and Voice Leading)","Harmony and Voice Leading","הרמוניה והולכת קולות (Harmony and Voice Leading)","دروس نظريات lessons theory"],["harmony.html#lessons","دروس الهارموني (Harmony Lessons)","Harmony lessons","שיעורי הרמוניה (Harmony Lessons)",""],["harmony.html#harmony-games","Games of Harmony and Music Theory","Games of Harmony and Music Theory","Games of Harmony and Music Theory","لعبة game משחק"],["harmony.html#youtube-examples","أمثلة استماع موجّهة (Guided Listening)","Guided listening examples","דוגמאות האזנה מודרכת (Guided Listening)","يوتيوب youtube"],["bagrut.html","تحضير البجروت (Bagrut Prep)","Bagrut Prep","הכנה לבגרות (Bagrut Prep)","امتحان exam בחינה"],["bagrut.html#tracks","مسارات بجروت الموسيقى (Music Bagrut)","Music Bagrut tracks","מסלולי בגרות במוזיקה (Music Bagrut)",""],["bagrut.html#roadmap","خطة ثلاث سنوات للبجروت (Bagrut)","Three-year Bagrut plan","תוכנית שלוש שנים לבגרות (Bagrut)","صف عاشر حادي عشر ثاني عشر grades"],["bagrut.html#skills","مهارات البجروت (Bagrut Skills): نظرية وسمع وتاريخ","Bagrut skills: theory, ear & history","מיומנויות בגרות (Bagrut Skills): תיאוריה, שמיעה והיסטוריה","سمع ear training"],["bagrut.html#recital","الريسيتال (Recital) — الامتحان الخارجي","Recital — the external exam","רסיטל (Recital) — הבחינה החיצונית","عزف performance"],["bagrut.html#checklists","قوائم استعداد للبجروت (Bagrut Checklists)","Bagrut preparation checklists","רשימות הכנה לבגרות (Bagrut Checklists)",""],["games.html#chordCard","تخمين الأكورد (Guess the Chord)","Guess the Chord","נחשו את האקורד (Guess the Chord)","اكورد chord אקורד"],["games.html","عالم سالي الموسيقي (Sally Music World) — الألعاب","Sally Music World — games","עולם המוזיקה של סאלי (Sally Music World) — משחקים","العاب games משחקים"],["shop.html","المتجر","Shop","חנות","منتجات products מוצרים"],["privacy.html","الخصوصية وإمكانية الوصول","Privacy & accessibility","פרטיות ונגישות","accessibility נגישות"],["harmony.html#lesson-intervals","المسافات (Interval) والنغمات المائلة (Tendency Tones)","Intervals & tendency tones","מרווחים (Interval) וצלילי נטייה (Tendency Tones)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-triads","الأكوردات الثلاثية (Triad) وانقلاباتها (Inversion)","Triads & inversions","אקורדים משולשים (Triad) והיפוכים (Inversion)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-satb","الأصوات الأربعة (Four Voices): المدى (Range) والتباعد (Spacing)","Four voices: ranges & spacing","ארבעה קולות (Four Voices): מנעדים (Range) ורווחים (Spacing)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-voiceleading","قيادة الأصوات (Voice Leading) والخامسات (Fifths) والثامنات المتوازية (Parallel Octaves)","Voice leading & parallel fifths/octaves","הולכת קולות (Voice Leading) וקווינטות (Fifths)/אוקטבות מקבילות (Parallel Octaves)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-cadences","القفلات (Cadence) والوظيفة الهارمونية (Harmonic Function)","Cadences & harmonic function","קדנצות (Cadence) ותפקוד הרמוני (Harmonic Function)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-figured","أساسيات الباص المرقّم (Figured Bass)","Figured-bass basics","יסודות הבס הממוספר (Figured Bass)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#notation-lab","مختبر التدوين الموسيقي (Notation): نلاحظ ونستمع معًا","Real notation lab: see and hear together","מעבדת תווים (Notation) אמיתית: רואים ושומעים יחד","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#major-minor-third","١) الثالثة (Third) تقرّر اللون: ماجور (Major) أم مينور (Minor)؟","1) The third decides the colour: major or minor?","1) הטרצה (Third) קובעת את הצבע: מז׳ור (Major) או מינור (Minor)?","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#major-minor-voice-leading","٢) قيادة الأصوات (Voice Leading): كل صوت له طريق","2) Voice leading: every voice has a path","2) הולכת קולות (Voice Leading): לכל קול יש דרך","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#major-minor-cadences","٣) القفلات (Cadences): كيف تنتهي الجملة؟","3) Cadences: how does the phrase end?","3) קדנצות (Cadences): איך המשפט מסתיים?","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#worked-progression","التقدّم (Progression) I–IV–V–I","The I–IV–V–I progression","המהלך (Progression) I–IV–V–I","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#worked-v7","الأكورد (Chord) V7 وحلّ النغمات المائلة (Tendency Tones)","V7 and tendency-tone resolution","האקורד (Chord) V7 ופתרון (Resolution) צלילי נטייה (Tendency Tones)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#worked-cadences","قفلة تامة (Authentic Cadence) مقابل نصف قفلة (Half Cadence)","Authentic cadence vs half cadence","קדנצה אותנטית (Authentic Cadence) מול חצי קדנצה (Half Cadence)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#worked-parallels","خامسات متوازية (Parallel Fifths) وثامنات متوازية (Parallel Octaves)","Parallel fifths and parallel octaves","קווינטות מקבילות (Parallel Fifths) ואוקטבות מקבילות (Parallel Octaves)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-nonchord","النغمات غير الأكوردية (Nonchord Tones) والتعليق (Suspension)","Nonchord tones and suspensions","צלילים (Note) לא־אקורדיים והשהיות","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-sevenths","الأكوردات السابعة (Seventh Chords)","Seventh chords","אקורדי ספטימה (Seventh Chords)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-secondary","المسيطرات الثانوية (Secondary Dominants)","Secondary dominants","דומיננטות משניות (Secondary Dominants)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-modulation","التونيكية (Tonicization) والانتقال المقامي (Modulation)","Tonicization and modulation","טוניקיזציה ומודולציה (Modulation)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-mixture","الأكوردات (Chord) المستعارة والمزج المقامي (Modal Mixture)","Borrowed chords and modal mixture","אקורדים (Chord) שאולים ומיקסטורה (Modal Mixture)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-neapolitan","أكورد (Chord) النابوليتان (Neapolitan)","The Neapolitan chord","האקורד (Chord) הנפוליטני (Neapolitan)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-augmented-sixth","أكوردات (Chord) السادسة الزائدة (Augmented Sixth)","Augmented-sixth chords","אקורדי (Chord) סקסטה מוגדלת (Augmented Sixth)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-sequences","التسلسلات الهارمونية (Harmonic Sequences) الكروماتية (Chromatic Sequences)","Chromatic sequences","סקוונצות הרמוניות (Harmonic Sequences) כרומטיות (Chromatic Sequences)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-phrase","بنية الجملة الموسيقية (Phrase Structure)","Phrase structure","מבנה המשפט המוזיקלי (Phrase Structure)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-enharmonic","إعادة التفسير الإنهارموني (Enharmonic Reinterpretation)","Enharmonic reinterpretation","פירוש אנהרמוני מחדש (Enharmonic Reinterpretation)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-large-form","التحليل الهارموني (Harmonic Analysis) للشكل الكبير (Large Form)","Large-form harmonic analysis","ניתוח הרמוני (Harmonic Analysis) של הצורה הגדולה (Large Form)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-key-scales-modes","المقامية (Key) والسلالم (Scales) والأنماط (Modes)","Key, scales and modes","טונאליות, סולמות ומודוסים (Key, Scales and Modes)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-rhythm-meter","الإيقاع والوزن (Rhythm and Meter)","Rhythm and meter","קצב ומשקל (Rhythm and Meter)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-counterpoint","مدخل إلى الكونتربوينت (Introduction to Counterpoint)","Introduction to counterpoint","מבוא לקונטרפונקט (Introduction to Counterpoint)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-tonic-dominant-elaboration","توسيع الأساس والمسيطر (Tonic-Dominant Elaboration)","Tonic-dominant elaboration","הרחבת טוניקה ודומיננטה (Tonic-Dominant Elaboration)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-submediant-areas","الدرجة (Scale Degree) السادسة (Submediant) وIV6 ومناطق السلم (Key Areas)","The submediant, IV6, and key areas","הדרגה (Scale Degree) השישית (Submediant), IV6 ואזורי סולם (Key Areas)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-predominant-sevenths","سابعات ما قبل المسيطر (Predominant Sevenths) وبقية السابعات (Diatonic Sevenths)","Predominant sevenths and the remaining diatonic sevenths","ספטימות קדם־דומיננטה (Predominant Sevenths) ושאר הספטימות (Diatonic Sevenths)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-inversion-techniques","تقنيات الانقلاب (Inversion Techniques) والتسلسلات (Sequences)","Inversion techniques and sequences","טכניקות היפוך (Inversion Techniques) ורצפים (Sequences)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-figuration","الزخرفة اللحنية والإيقاعية (Melodic and Rhythmic Figuration)","Melodic and rhythmic figuration","פיגורציה מלודית וקצבית (Melodic and Rhythmic Figuration)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-leading-tone-sevenths","سابعات (Seventh Chords) النغمة (Note) المائلة (Leading Tone)","Leading-tone seventh chords","ספטימות הצליל המוביל (Leading-Tone Seventh Chords)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-added-dissonance","أكوردات (Chords) سابعة (Seventh) بتنافر (Dissonance) مضاف (Added Dissonance)","Seventh chords with added dissonance","אקורדים (Chords) של ספטימה (Seventh) עם דיסוננס (Dissonance) נוסף (Added Dissonance)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-other-chromatic","أكوردات (Chords) كروماتية (Chromatic) أخرى وتقنيات قيادة الأصوات (Voice Leading)","Other chromatic chords and chromatic voice-leading techniques","אקורדים (Chords) כרומטיים (Chromatic) אחרים וטכניקות הולכת קולות (Voice Leading)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-chromatic-large","الكروماتية (Chromaticism) في سياقات أوسع (Larger Contexts)","Chromaticism in larger contexts","כרומטיות (Chromaticism) בהקשרים רחבים (Larger Contexts)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#lesson-keyboard-reduction","تقدّمات (Progressions) البيانو (Keyboard)، اختزال المدوّنة (Score Reduction)، الأرقام الرومانية (Roman Numerals) والسجلّات (Registers)","Keyboard progressions, score reduction, Roman numerals and registers","התקדמויות (Progressions) מקלדת (Keyboard), צמצום פרטיטורה (Score Reduction), ספרות רומיות (Roman Numerals) ומשלבים (Registers)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-harmony-path","🎼 مسار الهارموني (Harmony) وقيادة الأصوات (Voice Leading) المتدرّج","🎼 Harmony & Voice Leading progression path","🎼 מסלול ההרמוניה (Harmony) והולכת הקולות (Voice Leading) המדורג","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-cadence","🕵️ محقّق القفلات (Cadence)","🕵️ Cadence Detective","🕵️ בלש הקדנצות (Cadence)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-roman","🏛️ تحليل الأرقام الرومانية (Roman Numerals)","🏛️ Roman Numeral Analysis","🏛️ ניתוח בספרות רומיות (Roman Numerals)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-repair","🔧 إصلاح قيادة الأصوات (Voice Leading)","🔧 Voice-Leading Repair","🔧 תיקון הולכת קולות (Voice Leading)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-key-signature","🔑 محقّق دليل السلّم (Key Signature)","🔑 Key Signature Detective","🔑 בלש סימן הסולם (Key Signature)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-time-signature","🥁 محقّق الوحدة الزمنية (Time Signature)","🥁 Time Signature Detective","🥁 בלש סימן המשקל (Time Signature)","harmony lesson درس هارموني שיעור הרמוניה"],["harmony.html#game-satb","🧩 لغز الأكورد (Chord) الرباعي","🧩 Four-Voice Chord Puzzle","🧩 חידת אקורד (Chord) בארבעה קולות (Four Voices)","harmony lesson درس هارموني שיעור הרמוניה"]];
  function lang() { return LABELS[document.documentElement.lang] ? document.documentElement.lang : "ar"; }
  // Forgiving matching across the three languages: case, Arabic vowel
  // marks and letter variants, Hebrew points and final letters.
  function norm(s) {
    return (s || "").toLowerCase()
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[֑-ׇ]/g, "")
      .replace(/ך/g, "כ").replace(/ם/g, "מ").replace(/ן/g, "נ")
      .replace(/ף/g, "פ").replace(/ץ/g, "צ")
      .replace(/[٠-٩۰-۹]/g, function (ch) { return String(ch.charCodeAt(0) & 15); })
      .replace(/\s+/g, " ").trim();
  }
  // Numbers follow the Harmony lesson order: build searchable text after numbering.
  var lessonNo = 0;
  INDEX.forEach(function (row) {
    if (/^harmony\.html#lesson-/.test(row[0])) {
      row._lessonNo = ++lessonNo;
      row[4] += " lesson " + lessonNo + " درس " + lessonNo + " שיעור " + lessonNo;
    }
    row._hay = norm(row[1] + " " + row[2] + " " + row[3] + " " + row[4]);
  });
  function search(q) {
    var numbered = q.match(/^(?:lesson|(?:ال)?درس|שיעור)(?:\s+(?:number|رقم|מספר))?\s*#?\s*(\d+)$/);
    if (numbered) return INDEX.filter(function (e) { return e._lessonNo === Number(numbered[1]); });
    var tokens = q.split(" ");
    return INDEX.filter(function (e) {
      return tokens.every(function (t) { return e._hay.indexOf(t) >= 0; });
    });
  }

  var wrap = document.createElement("div");
  wrap.className = "drawer-section site-search continue-hub";
  var label = document.createElement("label");
  label.className = "drawer-section-title site-search-label";
  label.htmlFor = "siteSearchInput";
  var input = document.createElement("input");
  input.type = "search"; input.id = "siteSearchInput";
  input.className = "site-search-input";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", "siteSearchResults");
  input.setAttribute("aria-autocomplete", "list");
  input.autocomplete = "off";
  var status = document.createElement("p");
  status.className = "site-search-status";
  status.setAttribute("aria-live", "polite");
  var list = document.createElement("div");
  list.id = "siteSearchResults";
  list.className = "site-search-results";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  wrap.appendChild(label); wrap.appendChild(input);
  wrap.appendChild(status); wrap.appendChild(list);
  var head = drawer.querySelector(".drawer-head");
  if (head && head.nextSibling) drawer.insertBefore(wrap, head.nextSibling);
  else drawer.appendChild(wrap);

  var results = [], active = -1;
  function paint() {
    var L = LABELS[lang()];
    label.textContent = "🔎 " + L.title;
    input.placeholder = L.ph;
    input.setAttribute("aria-label", L.title);
    render();
  }
  function hrefFor(e) {
    var parts = e[0].split("#");
    return parts[0] + "?lang=" + lang() + (parts[1] ? "#" + parts[1] : "");
  }
  function render() {
    var q = norm(input.value);
    list.innerHTML = ""; active = -1;
    input.removeAttribute("aria-activedescendant");
    if (!q) { results = []; list.hidden = true; status.textContent = "";
      input.setAttribute("aria-expanded", "false"); return; }
    results = search(q).slice(0, 12);
    var L = LABELS[lang()], li = lang() === "en" ? 2 : lang() === "he" ? 3 : 1;
    status.textContent = results.length ? results.length + " " + L.count : L.none;
    results.forEach(function (e, i) {
      var a = document.createElement("a");
      a.href = hrefFor(e);
      a.id = "siteSearchOpt" + i;
      a.className = "site-search-option";
      a.setAttribute("role", "option");
      a.setAttribute("aria-selected", "false");
      a.tabIndex = -1;
      a.textContent = (e._lessonNo ? L.lesson + " " + e._lessonNo + " — " : "") + e[li];
      list.appendChild(a);
    });
    list.hidden = !results.length;
    input.setAttribute("aria-expanded", results.length ? "true" : "false");
  }
  function setActive(i) {
    if (!results.length) return;
    active = (i + results.length) % results.length;
    Array.prototype.forEach.call(list.children, function (el, j) {
      el.classList.toggle("active", j === active);
      el.setAttribute("aria-selected", j === active ? "true" : "false");
    });
    input.setAttribute("aria-activedescendant", "siteSearchOpt" + active);
    list.children[active].scrollIntoView({ block: "nearest" });
  }
  input.addEventListener("input", render);
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active < 0 ? results.length - 1 : active - 1); }
    else if (e.key === "Enter" && list.children.length) {
      e.preventDefault(); list.children[active >= 0 ? active : 0].click();
    } else if (e.key === "Escape" && input.value) {
      // First Escape clears the search; a second one closes the drawer.
      e.preventDefault(); e.stopPropagation();
      input.value = ""; render();
    }
  });
  document.addEventListener("sally-lang", paint);
  paint();
})();

// Installable site (PWA): register the service worker on public pages
// only. Admin is never registered, searched or cached.
(function () {
  if (/admin\.html$/.test(location.pathname)) return;
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" &&
      !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () { /* site still works */ });
  });
})();
