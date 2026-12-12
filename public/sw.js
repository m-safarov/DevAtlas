// Minimal DevAtlas PWA service worker for home-screen installability.
// Keeps API and dynamic routes network-first so auth and progress stay fresh.
const CACHE_NAME = 'devatlas-shell-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  const icons = ['/icon.svg', '/icon-192.png', '/icon-512.png', '/apple-icon.png', '/favicon.ico'];
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(icons).catch(() => undefined)),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('devatlas-shell-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(request).catch(() => caches.match(request).then((hit) => hit || Response.error())),
  );
});
