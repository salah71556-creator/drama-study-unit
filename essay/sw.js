/* كتابة المقال: offline shell for this subject.
   The book itself (books/live/essay.html) is fetched by the frame, so this
   worker never sees it: the page keeps a copy in "essaybook-v1" and book.html
   paints that copy when the network is down. This worker owns only the
   subject's own files. */
var VERSION = "essay-r1";
var CACHE = "essay-" + VERSION;
var FILES = ["index.html", "book.html", "study-audio.js", "study-tap.js"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      return c.add(new Request(f, { cache: "reload" })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) {
      return k.indexOf("essay-") === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  var base = new URL("./", self.location).pathname;
  if (u.pathname.indexOf(base) !== 0) return;
  var key = u.pathname.slice(base.length) || "index.html";
  if (FILES.indexOf(key) < 0) return;
  /* the page itself always comes from the network first, so a fix reaches the
     phone on the next visit; everything else is served from the cache. */
  if (key === "index.html") {
    e.respondWith(fetch(r).then(function (resp) {
      if (resp && resp.ok) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(key, copy); }).catch(function () {});
      }
      return resp;
    }).catch(function () {
      return caches.open(CACHE).then(function (c) {
        return c.match(key).then(function (hit) {
          return hit || new Response("offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        });
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit) return hit;
      return fetch(r).then(function (resp) {
        if (resp && resp.ok) c.put(key, resp.clone());
        return resp;
      }).catch(function () {
        return new Response("offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      });
    });
  }));
});
