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
