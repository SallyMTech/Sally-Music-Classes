// Sally Music Classes — service worker (2026-12-25).
// Pages: network-first, so students always see the newest lessons and
// the cached copy is only a fallback when offline. Static files
// (styles, scripts, pictures): cache-first for a fast repeat visit.
// Never cached: the admin page, sign-in/payment services, and the
// large narration recordings (they always load fresh).
var CACHE = "sally-music-v12";
var PAGES = ["./", "index.html"];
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
  // Private status links: never stored. Cache only when EVERY query
  // key is a public language/version key (?lang=en&token=… is private).
  if (url.search && ![...url.searchParams.keys()].every(function (k) {
    return k === "lang" || k === "v";
  })) return;
  var isPage = req.mode === "navigate" || /\.html$/.test(url.pathname) ||
    url.pathname.endsWith("/");
  // Code and the narration manifest are network-first too, so a
  // returning student never runs stale booking/agreement code or a
  // stale recording list after an update.
  var isFresh = isPage || /\.(?:js|mjs|css|webmanifest)$/.test(url.pathname) ||
    /narration-ar\/manifest\.json$/.test(url.pathname);
  if (isFresh) {
    // Network-first for pages and code.
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || (isPage ? caches.match("index.html") : Response.error());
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
