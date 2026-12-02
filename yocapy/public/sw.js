/* YoCapy offline service worker.
 *
 * Put it at /sw.js (the site root, so its scope covers every page) and
 * register it from the client (see src/improvements/register-sw.ts).
 *
 * Strategy:
 *  - Pages (navigations): network first, falling back to the cached copy,
 *    then to the cached start page. The SSR HTML stays fresh when online.
 *  - /assets/* (Vite files with hashes in their names, never change):
 *    cache first.
 *  - Google Fonts and icons: stale-while-revalidate.
 *  - Everything else goes straight to the network (there is no API to cache).
 *
 * On install, the main pages are fetched and their linked
 * /assets/*.js|css files are parsed from the HTML and cached too. After one
 * online visit, every lesson works offline.
 */
const VERSION = "yocapy-sw-v1";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const EXTRA = `${VERSION}-extra`;

const PRECACHE_PAGES = [
  "/", "/world", "/farm", "/town", "/school", "/run", "/faq",
  "/lesson/apple-tree", "/lesson/hungry-capy", "/lesson/make-ten", "/lesson/frog-jump",
  "/lesson/big-potato", "/lesson/capys-shop", "/lesson/lost-number",
  "/lesson/double-trouble", "/lesson/melon-party", "/lesson/building-capy",
];
const PRECACHE_STATIC = ["/favicon.svg", "/icon-192.png", "/icon-512.png", "/site.webmanifest"];

const ASSET_RE = /\/assets\/[A-Za-z0-9_.-]+\.(?:js|css)/g;

async function precache() {
  const pages = await caches.open(PAGES);
  const assets = await caches.open(ASSETS);
  const extra = await caches.open(EXTRA);
  const assetUrls = new Set();

  await Promise.all(
    PRECACHE_PAGES.map(async (url) => {
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (!res.ok) return;
        const html = await res.clone().text();
        for (const m of html.matchAll(ASSET_RE)) assetUrls.add(m[0]);
        await pages.put(url, res);
      } catch {}
    }),
  );

  // Lazily loaded route chunks are imported from other chunks, so follow the
  // JS files one level deep too ("assets/foo-hash.js" string references).
  const firstLevel = [...assetUrls];
  await Promise.all(
    firstLevel.filter((u) => u.endsWith(".js")).map(async (url) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const js = await res.clone().text();
        for (const m of js.matchAll(/["'`/]assets\/([A-Za-z0-9_.-]+\.(?:js|css))/g)) assetUrls.add(`/assets/${m[1]}`);
        await assets.put(url, res);
      } catch {}
    }),
  );

  await Promise.all(
    [...assetUrls].map(async (u) => {
      if (!(await assets.match(u))) await assets.add(u).catch(() => {});
    }),
  );
  await Promise.all(PRECACHE_STATIC.map((u) => extra.add(u).catch(() => {})));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, ASSETS, EXTRA]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES);
  const url = new URL(request.url);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(url.pathname, res.clone());
    return res;
  } catch {
    return (
      (await cache.match(url.pathname)) ||
      (await cache.match("/")) ||
      new Response("<h1>Offline</h1><p>Open YoCapy once while online to play offline.</p>", {
        headers: { "content-type": "text/html; charset=utf-8" },
        status: 503,
      })
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(EXTRA);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok || res.type === "opaque") cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || fresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith(networkFirstPage(request));
  } else if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request, ASSETS));
  } else if (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com" ||
    (url.origin === self.location.origin && PRECACHE_STATIC.includes(url.pathname))
  ) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
