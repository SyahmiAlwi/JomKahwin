/* JomKahwin! service worker: installable PWA + offline shell.
 * - Pages: network first, cached copy when offline, then /offline.html.
 * - Build assets (/_next/static/): cache first, their names are content-hashed.
 * - Icons, images and fonts: cached copy first, refreshed in the background.
 * - Page cache is cleared on sign out (see clearPageCache in sw-register.tsx).
 * - Supabase and other cross-origin requests are never touched.
 */
const VERSION = "jk-v2";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC).then((c) => c.addAll([OFFLINE, "/manifest.json", "/android-chrome-192x192.png", "/android-chrome-512x512.png"])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/auth/") || url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match(OFFLINE))),
    );
    return;
  }

  const hashed = url.pathname.startsWith("/_next/static/");
  if (hashed || /\.(?:png|svg|ico|webp|jpg|jpeg|woff2?)$/.test(url.pathname)) {
    const cached = caches.match(req);
    // Hashed files never change, so a hit needs no request. Everything else keeps
    // its name when replaced (e.g. a new logo), so fetch a fresh copy for next time.
    const fresh = cached.then((hit) => {
      if (hit && hashed) return hit;
      return fetch(req).then(async (res) => {
        if (res.ok) {
          const cache = await caches.open(STATIC);
          await cache.put(req, res.clone());
        }
        return res;
      });
    });
    event.respondWith(cached.then((hit) => hit || fresh));
    event.waitUntil(fresh.catch(() => {}));
  }
});
