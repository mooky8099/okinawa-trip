// 한 번 본 화면과 사진을 저장해 두어, 인터넷이 끊겨도 열리게 한다.
const C = "okinawa-a9e053f7", CORE = ["./", "style.css?v=067d65be", "data.js?v=6dbcc514", "app.js?v=6c186f73", "island.js?v=9f5bcaaf", "fonts/body.woff2?v=8ab98d75"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== "photos2").map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  const save = r => { if (r.ok || r.type === "opaque") { const k = r.clone(); caches.open(u.origin === location.origin ? C : "photos2").then(c => c.put(e.request, k)) } return r };
  if (u.origin === location.origin) e.respondWith(fetch(u.href, { cache: "no-cache" }).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })));
  else if (u.hostname === "upload.wikimedia.org") e.respondWith(caches.match(e.request).then(r => (r && r.type !== "opaque" && r) || fetch(e.request).then(save).catch(() => caches.match(u.href.replace(/\/\d+px-/, "/500px-")))));
});
