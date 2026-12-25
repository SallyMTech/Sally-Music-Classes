// Sally Music Classes — service worker (2026-12-25).
// Pages: network-first, so students always see the newest lessons and
// the cached copy is only a fallback when offline. Static files
// (styles, scripts, pictures): cache-first for a fast repeat visit.
// Never cached: the admin page, sign-in/payment services, and the
// large narration recordings (they always load fresh).
var CACHE = "sally-music-v1";
var PAGES = ["./", "index.html", "arabic-music.html", "classical-music.html",
  "piano-education.html", "knowledge.html", "harmony.html", "bagrut.html",
  "games.html", "shop.html", "privacy.html", "404.html"];
var STATIC = ["css/styles.css", "css/games.css", "js/site.js",
  "js/listen.js", "js/background-music.js", "assets/favicon.svg",
  "assets/og.svg", "manifest.webmanifest"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (cache) {
    // One missing file must not stop the whole install.
    return Promise.all(PAGES.concat(STATIC).map(function (url) {
      return cache.add(url).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (key) {
      return key === CACHE ? null : caches.delete(key);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts, sign-in: untouched
  if (/\/admin\.html$/.test(url.pathname)) return; // private: never cached
  if (/\.b64(\.p\d+)?$/.test(url.pathname)) return; // recordings: always fresh
  var isPage = req.mode === "navigate" || /\.html$/.test(url.pathname) ||
    url.pathname.endsWith("/");
  if (isPage) {
    // Network-first for pages.
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match("index.html");
      });
    }));
    return;
  }
  // Cache-first for static files, refreshed in the background.
  e.respondWith(caches.match(req).then(function (hit) {
    var fresh = fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () { return hit; });
    return hit || fresh;
  }));
});
