// 한 번 본 화면과 사진을 저장해 두어, 인터넷이 끊겨도 열리게 한다.
const C = "okinawa-41d29845", CORE = ["./", "style.css?v=33c6748d", "data.js?v=1b55d7e6", "app.js?v=0b858bfe", "island.js?v=e42026e9", "fonts/body.woff2?v=f60b97f6"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== "photos").map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  const save = r => { if (r.ok || r.type === "opaque") { const k = r.clone(); caches.open(u.origin === location.origin ? C : "photos").then(c => c.put(e.request, k)) } return r };
  if (u.origin === location.origin) e.respondWith(fetch(u.href, { cache: "no-cache" }).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })));
  else if (u.hostname === "upload.wikimedia.org") e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(save).catch(() => caches.match(u.href.replace(/\/\d+px-/, "/500px-")))));
});
