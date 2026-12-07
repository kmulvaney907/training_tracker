/* Offline support.
   When you change ANY file, bump VERSION (and BUILD in app.js) so phones pick up the update.
   Both SWAT apps can live on the same github.io address, so this file only ever
   touches caches whose names start with PREFIX. */
var PREFIX = "training-";
var VERSION = PREFIX + "v4";
var TIMEOUT_MS = 3000;   // wait this long for the network before using the saved copy
var FILES = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "roster.js",
  "manifest.webmanifest",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

// Cache each file on its own, so one missing file cannot block the update.
self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      return fetch(new Request(f, { cache: "reload" })).then(function (res) {
        if (res && res.ok) return c.put(f, res);
      }).catch(function () { /* skip this file */ });
    }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Network first, so updates show on the first launch when online.
   If the network fails or takes longer than TIMEOUT_MS, use the saved copy. */
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  var isPage = req.mode === "navigate";
  e.respondWith(caches.open(VERSION).then(function (cache) {
    function fromCache() {
      return cache.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || (isPage ? cache.match("./") : undefined);
      });
    }
    // Page loads are fetched as-is (no options): some browsers reject options on page requests.
    var network;
    try { network = isPage ? fetch(req) : fetch(new Request(req.url, { cache: "no-cache" })); }
    catch (err) { network = Promise.reject(err); }
    network = network.then(function (res) {
      if (res && res.ok && !res.redirected) cache.put(req, res.clone());
      return res;
    });
    return new Promise(function (resolve) {
      var done = false;
      function finish(r) { if (!done) { done = true; resolve(r); } }
      var timer = setTimeout(function () { fromCache().then(function (hit) { if (hit) finish(hit); }); }, TIMEOUT_MS);
      network.then(function (res) { clearTimeout(timer); finish(res); }, function () {
        clearTimeout(timer);
        fromCache().then(function (hit) { finish(hit || Response.error()); });
      });
    });
  }));
});
