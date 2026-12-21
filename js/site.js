// Sally Music Classes — trilingual language switcher (Arabic RTL default /
// English LTR / Hebrew RTL), persisted choice, and Sally's logo (base64
// asset: binary files cannot travel through the UTF-8 snapshot push;
// decoded here byte-for-byte).
(function () {
  var KEY = "sally-lang";
  var LANGS = ["ar", "en", "he"];
  var TITLES = {
    ar: "Sally Music Classes — دروس (Lesson) بيانو (Piano) وغناء (Singing) ونظريات موسيقى (Music Theory)",
    en: "Sally Music Classes — Piano, Singing & Music Theory",
    he: "Sally Music Classes — שיעורי פסנתר (Piano), שירה (Singing) ותאוריית מוזיקה"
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

// Side drawer (three-line tab) + always-visible Registration CTA (Sally,
// 2026-12-20): the prominent top heading row stays exactly as it is; this
// adds an accessible side drawer duplicating the main navigation links,
// plus a burgundy Registration button in the header of every public page.
// Trilingual labels ride the same data-ar/en/he system as the rest of the
// site; booking/agreement rules are untouched.
(function () {
  var nav = document.querySelector(".mainnav");
  if (!nav || document.getElementById("siteDrawer")) return;
  var onIndex = /(^|\/)(index\.html)?$/.test(location.pathname);
  var registerHref = onIndex ? "#register" : "index.html#register";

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
  cta.setAttribute("data-ar", "التسجيل في الدروس (Lesson)");
  cta.setAttribute("data-en", "Register for lessons");
  cta.setAttribute("data-he", "הרשמה לשיעורים (Lesson)");
  cta.textContent = "التسجيل في الدروس (Lesson)";

  var host = document.querySelector(".topbar") || nav;
  if (host === nav) {
    nav.parentNode.insertBefore(menuBtn, nav);
    nav.parentNode.insertBefore(cta, nav);
  } else {
    host.appendChild(menuBtn);
    host.appendChild(cta);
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

  var closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "drawer-close";
  closeBtn.setAttribute("aria-label", "إغلاق القائمة");
  closeBtn.setAttribute("data-ar-aria", "إغلاق القائمة");
  closeBtn.setAttribute("data-en-aria", "Close menu");
  closeBtn.setAttribute("data-he-aria", "סגירת התפריט");
  closeBtn.innerHTML = '<span aria-hidden="true">✕</span>';
  drawer.appendChild(closeBtn);

  var drawerNav = document.createElement("nav");
  drawerNav.className = "drawer-nav";
  nav.querySelectorAll("a").forEach(function (a) {
    drawerNav.appendChild(a.cloneNode(true));
  });
  drawer.appendChild(drawerNav);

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
    if (e.key === "Escape") close(true);
  });

  // Translate the injected labels into the currently active language.
  if (window.SallyLang) {
    window.SallyLang.apply(document.documentElement.lang || "ar");
  }
})();
