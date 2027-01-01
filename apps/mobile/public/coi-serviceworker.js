/*
 * The app's service worker, for static hosts such as GitHub Pages.
 *
 * 1. Cross-origin isolation. The app's in-browser SQLite database needs
 *    SharedArrayBuffer, which browsers only allow on cross-origin isolated pages
 *    (the COOP and COEP headers). The dev server sets those headers itself
 *    (metro.config.js); a static host cannot, so this worker adds them to every
 *    response. Everything the app loads is same-origin, so `require-corp` blocks
 *    nothing.
 * 2. Offline use, so the installed app (see manifest.webmanifest) opens without a
 *    connection. Pages are fetched from the network first and fall back to the
 *    last copy; Expo's build files have a content hash in their name, so they are
 *    served from the cache once fetched. Each build gets its own cache (BUILD is
 *    filled in by scripts/prepare-pages.mjs) and older ones are deleted.
 *
 * Loaded with a <script> tag, this file registers itself as the service worker
 * and reloads the page once.
 */
if (typeof window === 'undefined') {
  const BUILD = '__BUILD__';
  const CACHE = `coffee-bean-${BUILD}`;
  const scope = self.registration.scope;
  const HASHED = /\/(_expo\/static|assets)\//;

  const isolated = (response) => {
    if (response.status === 0) return response; // opaque: headers cannot be read or set
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };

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

  self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
    const url = new URL(request.url);
    const sameOrigin = url.origin === self.location.origin;
    const cacheable = sameOrigin && request.method === 'GET' && !request.headers.has('range');

    if (!cacheable || BUILD === '__BUILD__') {
      event.respondWith(fetch(request).then(isolated));
      return;
    }

    if (request.mode === 'navigate') {
      // Network first; offline, any page of the app opens from the start page.
      event.respondWith(
        fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(scope, copy));
            }
            return isolated(response);
          })
          .catch(() =>
            caches
              .match(request)
              .then((hit) => hit || caches.match(scope))
              .then((hit) => (hit ? isolated(hit) : Response.error())),
          ),
      );
      return;
    }

    if (HASHED.test(url.pathname)) {
      // Build files never change under the same name: cache first.
      event.respondWith(
        caches.match(request).then(
          (hit) =>
            (hit && isolated(hit)) ||
            fetch(request).then((response) => {
              if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(request, copy));
              }
              return isolated(response);
            }),
        ),
      );
      return;
    }

    // Everything else (manifest, icons, favicon): network first, cached copy offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return isolated(response);
        })
        .catch(() => caches.match(request).then((hit) => (hit ? isolated(hit) : Response.error()))),
    );
  });
} else if (!window.crossOriginIsolated && window.isSecureContext && 'serviceWorker' in navigator) {
  // Reload at most once per tab, so a browser that cannot isolate never loops.
  const KEY = 'coi-reloaded';
  const reloadOnce = () => {
    try {
      if (sessionStorage.getItem(KEY)) return;
      sessionStorage.setItem(KEY, '1');
    } catch {
      return;
    }
    window.location.reload();
  };
  navigator.serviceWorker.register(document.currentScript.src).then((registration) => {
    if (registration.active && !navigator.serviceWorker.controller) reloadOnce();
    navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);
  });
} else if (window.isSecureContext && 'serviceWorker' in navigator) {
  // Already isolated by this worker: still register, so a new build's worker is picked up.
  navigator.serviceWorker.register(document.currentScript.src).catch(() => {});
}
