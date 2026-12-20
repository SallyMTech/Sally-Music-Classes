// Sally Music Classes — language toggle (Arabic RTL default / English LTR),
// persisted choice, and Sally's logo (base64 asset: binary files cannot
// travel through the UTF-8 snapshot push; decoded here byte-for-byte).
(function () {
  var KEY = "sally-lang";
  function apply(lang) {
    var en = lang === "en";
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";
    document.querySelectorAll("[data-ar]").forEach(function (el) {
      el.textContent = en ? el.getAttribute("data-en") : el.getAttribute("data-ar");
    });
    document.querySelectorAll("[data-ar-aria]").forEach(function (el) {
      el.setAttribute("aria-label", en ? el.getAttribute("data-en-aria") : el.getAttribute("data-ar-aria"));
    });
    var btn = document.getElementById("langToggle");
    if (btn) {
      btn.textContent = en ? "العربية" : "English";
      btn.setAttribute("aria-label", en ? "التبديل إلى العربية" : "Switch to English");
    }
    var tAr = document.body && document.body.getAttribute("data-title-ar");
    var tEn = document.body && document.body.getAttribute("data-title-en");
    document.title = en
      ? (tEn || "Sally Music Classes — Piano, Singing & Music Theory")
      : (tAr || "Sally Music Classes — دروس بيانو وغناء ونظريات موسيقى");
    try { localStorage.setItem(KEY, lang); } catch (e) { /* private mode */ }
    document.dispatchEvent(new CustomEvent("sally-lang", { detail: { lang: lang } }));
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
  apply(saved === "en" ? "en" : "ar");
  var btn = document.getElementById("langToggle");
  if (btn) btn.addEventListener("click", function () {
    apply(document.documentElement.lang === "en" ? "ar" : "en");
  });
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
