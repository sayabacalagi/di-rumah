const CACHE_NAME = "di-rumah-offline-v2";
const OFFLINE_URL = "/offline";
const MAX_MATERI_ENTRIES = 12;
const MAX_MEDIA_ENTRIES = 30;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

async function trimCache(prefix, maxEntries) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    const matched = keys.filter((req) => new URL(req.url).pathname.startsWith(prefix));
    if (matched.length > maxEntries) {
      const excess = matched.slice(0, matched.length - maxEntries);
      await Promise.all(excess.map((req) => cache.delete(req)));
    }
  } catch {
    // Abaikan kegagalan trim cache
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const pathname = url.pathname;

  // Jangan pernah cache rute privat atau API non-media
  if (
    pathname.startsWith("/auth") ||
    pathname.startsWith("/raport") ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/notifications") ||
    pathname.startsWith("/bookmarks") ||
    pathname.startsWith("/settings") ||
    (pathname.startsWith("/api/") && !pathname.startsWith("/api/media/"))
  ) {
    return;
  }

  // 1. Gambar klinis /api/media/* -> Stale-While-Revalidate
  if (pathname.startsWith("/api/media/")) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              cache.put(req, res.clone()).then(() => trimCache("/api/media/", MAX_MEDIA_ENTRIES));
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || new Response("Offline", { status: 503 });
      })
    );
    return;
  }

  // 2. Navigasi halaman -> Network-First (cache otomatis untuk /materi/*)
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && !res.redirected && res.type === "basic" && pathname.startsWith("/materi")) {
            const copy = res.clone();
            event.waitUntil(
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(req, copy))
                .then(() => trimCache("/materi", MAX_MATERI_ENTRIES))
                .catch(() => {})
            );
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const cachedPage = await cache.match(req);
          if (cachedPage) return cachedPage;
          const offlinePage = await cache.match(OFFLINE_URL);
          return offlinePage || new Response("Sedang offline.", { status: 503 });
        })
    );
  }
});
