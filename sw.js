// Jym service worker: opens instantly and works offline.
var CACHE = 'jym-v86';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// The page loads fresh (with an offline fallback); other files show the cached copy right away and refresh in the background.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(function (c) {
      // Fresh page first so updates show on the first open; after 2.5 s or offline, the saved copy opens instead.
      var cached = function () { return c.match(req, { ignoreSearch: true }).then(function (hit) { return hit || c.match('index.html'); }); };
      var net = fetch(req, { cache: 'no-cache' }).then(function (res) { if (res && res.ok) c.put('index.html', res.clone()); return res; });
      var slow = new Promise(function (ok) { setTimeout(ok, 2500); }).then(cached);
      return Promise.race([net, slow.then(function (r) { return r || net; })]).catch(cached);
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req, { cache: 'no-cache' }).then(function (res) { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
