/* NautilusOS PWA service worker.
   Kept separate from /uv/sw.js, which powers the proxy browser. */
const CACHE_NAME = "nautilus-os-pwa-v1";
const APP_ROOT = new URL("./", self.registration.scope);
const SHELL_FILES = [
  "./index.html",
  "./style.css",
  "./js/main.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];
const SHELL_URLS = new Set(SHELL_FILES.map((path) => new URL(path, APP_ROOT).href));
const APP_INDEX = new URL("./index.html", APP_ROOT).href;
const UV_PREFIX = new URL("./uv/", APP_ROOT).pathname;
const BAREMUX_PREFIX = new URL("./baremux/", APP_ROOT).pathname;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL_FILES.map((path) => new URL(path, APP_ROOT).href));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith("nautilus-os-pwa-") && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Let the proxy browser's own service worker and assets handle their routes.
  if (url.pathname.startsWith(UV_PREFIX) || url.pathname.startsWith(BAREMUX_PREFIX)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === "basic") {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(APP_INDEX, response.clone());
        }
        return response;
      } catch (error) {
        const cachedPage = await caches.match(request) || await caches.match(APP_INDEX);
        if (cachedPage) return cachedPage;
        return new Response("NautilusOS is offline. Reconnect and reload the page.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    })());
    return;
  }

  const cacheKey = new URL(url.href);
  cacheKey.search = "";
  if (!SHELL_URLS.has(cacheKey.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(cacheKey.href, response.clone());
      return response;
    } catch (error) {
      return await cache.match(cacheKey.href) || Response.error();
    }
  })());
});
