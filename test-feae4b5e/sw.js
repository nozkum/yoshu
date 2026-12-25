// 夜愁 Yoshu Service Worker: ネットワーク優先。更新時は新しい本体を取り、古いキャッシュは残さない。
const CACHE = "yoshu-cache-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const isCheck = new URL(req.url).searchParams.has("yoshu-check");
      const res = req.mode === "navigate"
        ? await fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
        : await fetch(req);
      if (res && res.ok && !isCheck) {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone());
      }
      return res;
    } catch (e) {
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) return cached;
      if (req.mode === "navigate") {
        const index = await caches.match("./", { ignoreSearch: true }) ||
          await caches.match("index.html", { ignoreSearch: true });
        if (index) return index;
      }
      throw e;
    }
  })());
});
