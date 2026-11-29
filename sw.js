// 롤링 타이머 — 꺼진 데서도 열리게 담아 두는 손. 판 3
// 고쳐 올릴 때마다 아래 판 이름을 바꾼다. 그래야 폰에 담긴 옛 판이 새 판으로 갈린다.
const V = "rolling-timer-v3";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 페이지는 인터넷부터 가 보고(4초 안에 안 오면) 담아 둔 판을 낸다. 그림·이름표는 담아 둔 것부터.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(V);
      try {
        const net = await Promise.race([
          fetch(req, {cache: "no-cache"}),
          new Promise((_, no) => setTimeout(() => no(new Error("느림")), 4000)),
        ]);
        if (net && net.ok) { cache.put("index.html", net.clone()); return net; }
        throw new Error("응답 없음");
      } catch (err) {
        return (await cache.match("index.html")) || (await cache.match("./")) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req)));
});
