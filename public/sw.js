/* New Birth Baptist Church – service worker
   - Pages: network first; offline falls back to the cached app shell.
   - Built assets (/assets/*, /fonts/*): cache first (filenames are versioned or immutable).
   - Bible chapters (bible.helloao.org): stale-while-revalidate, so anything read stays readable offline.
   No personal data is cached; prayer and contact forms always go straight to the network. */
const VERSION = "nbbc-v2";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const BIBLE = "nbbc-bible"; // stable across versions so saved chapters survive updates
const BIBLE_LIMIT = 1500; // chapters kept (a whole Bible is 1,189)

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(["/", "/manifest.webmanifest", "/icon-192.png"]);
    // Every page's code (small JS/CSS chunks), so any page opens offline after the first visit
    try {
      const files = await (await fetch("/precache.json", { cache: "no-store" })).json();
      const assets = await caches.open(ASSETS);
      await assets.addAll(files);
    } catch { /* not fatal: pages still cache as they are visited */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION) && !k.endsWith("-bible")).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Bible chapters and book lists
  if (url.hostname === "bible.helloao.org") {
    e.respondWith(
      caches.open(BIBLE).then(async (c) => {
        const hit = await c.match(req);
        const fresh = fetch(req).then((res) => { if (res.ok) { c.put(req, res.clone()); trim(BIBLE, BIBLE_LIMIT); } return res; }).catch(() => hit);
        return hit || fresh;
      })
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // App navigations
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => { caches.open(SHELL).then((c) => c.put("/", res.clone())); return res; })
        .catch(() => caches.match("/", { ignoreSearch: true }))
    );
    return;
  }

  // Hashed build assets, fonts, images
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/fonts/") || /\.(png|webp|avif|jpg|svg)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(ASSETS).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      })
    );
  }
});
