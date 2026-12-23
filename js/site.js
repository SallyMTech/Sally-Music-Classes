// Sally Music Classes — trilingual language switcher (Arabic RTL default /
// English LTR / Hebrew RTL), persisted choice, and Sally's logo (base64
// asset: binary files cannot travel through the UTF-8 snapshot push;
// decoded here byte-for-byte).
(function () {
  var KEY = "sally-lang";
  var LANGS = ["ar", "en", "he"];
  var TITLES = {
    ar: "Sally Music Classes — دروس بيانو وغناء ونظريات موسيقى (Music Theory)",
    en: "Sally Music Classes — Piano, Singing & Music Theory",
    he: "Sally Music Classes — שיעורי פסנתר, שירה ותאוריית מוזיקה"
  };
  function norm(lang) { return LANGS.indexOf(lang) >= 0 ? lang : "ar"; }
  function apply(lang) {
    lang = norm(lang);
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
  try {
    saved = localStorage.getItem(KEY) ||
            localStorage.getItem("sally-music-world-lang");
  } catch (e) { /* ignore */ }
  document.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      apply(btn.getAttribute("data-lang-btn"));
    });
  });
  window.SallyLang = { apply: apply, langs: LANGS.slice() };
  apply(saved);
  // Logo: decode the base64 asset into every .logo-img (nav, hero, about, footer).
  fetch("assets/sally-portrait.jpg.b64").then(function(r){return r.text()}).then(function(txt){var src="data:image/jpeg;base64,"+txt.trim();document.querySelectorAll(".sally-portrait").forEach(function(img){img.src=src})}).catch(function(){});
  document.querySelectorAll("[data-b64-src]").forEach(function (img) {
    fetch(img.getAttribute("data-b64-src")).then(function (r) { return r.text(); }).then(function (txt) {
      img.src = "data:image/jpeg;base64," + txt.replace(/\s/g, "");
    }).catch(function () { /* alt text remains */ });
  });
  fetch("assets/logo.jpg.b64").then(function (r) { return r.text(); }).then(function (txt) {
    var src = "data:image/jpeg;base64," + txt.replace(/\s/g, "");
    document.querySelectorAll(".logo-img").forEach(function (img) { img.src = src; });
  }).catch(function () { /* logo is decorative here; text brand remains */ });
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
      ["arabic-music.html","الموسيقى العربية","Arabic Music","מוזיקה ערבית"],
      ["classical-music.html","الموسيقى الكلاسيكية","Classical Music","מוזיקה קלאסית"],
      ["piano-education.html","تعليم البيانو","Piano Education","חינוך לפסנתר"],
      ["knowledge.html","موسوعة الموسيقى","Music Knowledge","אנציקלופדיית המוזיקה"],
      ["harmony.html","الهارموني (Harmony)","Harmony","הרמוניה (Harmony)"],
      ["bagrut.html","تحضير البجروت","Bagrut Prep","הכנה לבגרות"],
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
        if (window.SallyLang) window.SallyLang.apply(btn.getAttribute("data-lang-btn"));
      });
    });
    drawerSection("اللغة", "Language", "שפה").appendChild(drawerLang);
  }
  // Games sound controls were also at the top: they join the לשונית.
  var gamesControls = document.querySelector("header .row");
  if (gamesControls && document.getElementById("soundBtn")) {
    gamesControls.classList.add("drawer-games-controls");
    drawerSection("الصوت", "Sound", "צליל (Note)").appendChild(gamesControls);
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
