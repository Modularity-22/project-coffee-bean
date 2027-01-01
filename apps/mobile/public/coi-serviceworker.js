/*
 * The web app's service worker: it keeps an offline copy, so the installed app
 * (see manifest.webmanifest) opens without a connection.
 *
 * Pages are fetched from the network first and fall back to the last copy.
 * Expo's build files have a content hash in their name, so they are served from
 * the cache once fetched. Each build gets its own cache (BUILD is filled in by
 * scripts/prepare-pages.mjs) and older ones are deleted.
 *
 * The file name is historical: this worker used to make the page cross-origin
 * isolated, which expo-sqlite needed. The web catalogue now runs in memory with
 * sql.js (src/catalogue.web.tsx) and needs no isolation, but installed copies
 * update this worker only while it keeps the same URL.
 *
 * Loaded with a <script> tag, this file registers itself as the service worker.
 */
if (typeof window === 'undefined') {
  const BUILD = '__BUILD__';
  const CACHE = `coffee-bean-${BUILD}`;
  const scope = self.registration.scope;
  const HASHED = /\/(_expo\/static|assets)\//;

  self.addEventListener('install', (event) => {
    // Keep the app's start page, so an installed app opens offline on first use.
    event.waitUntil(
      caches
        .open(CACHE)
        .then((cache) => cache.add(scope))
        .catch(() => {})
        .then(() => self.skipWaiting()),
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys.filter((k) => k.startsWith('coffee-bean-') && k !== CACHE).map((k) => caches.delete(k)),
          ),
        )
        .then(() => self.clients.claim()),
    );
  });

  const remember = (request, response) => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
  };

  self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    const cacheable =
      url.origin === self.location.origin && request.method === 'GET' && !request.headers.has('range');
    if (!cacheable || BUILD === '__BUILD__') return; // the browser handles it as usual

    if (request.mode === 'navigate') {
      // Network first; offline, any page of the app opens from the start page.
      event.respondWith(
        fetch(request)
          .then((response) => remember(scope, response))
          .catch(() =>
            caches.match(request).then((hit) => hit || caches.match(scope)).then((hit) => hit || Response.error()),
          ),
      );
      return;
    }

    if (HASHED.test(url.pathname)) {
      // Build files never change under the same name: cache first.
      event.respondWith(
        caches.match(request).then((hit) => hit || fetch(request).then((response) => remember(request, response))),
      );
      return;
    }

    // Everything else (manifest, icons, favicon): network first, cached copy offline.
    event.respondWith(
      fetch(request)
        .then((response) => remember(request, response))
        .catch(() => caches.match(request).then((hit) => hit || Response.error())),
    );
  });
} else if (window.isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(document.currentScript.src).catch(() => {});
}
