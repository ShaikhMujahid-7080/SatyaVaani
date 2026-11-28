const CACHE_NAME = 'satyavaani-shell-v3';
const APP_SHELL = ['/?v=3'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('satyavaani-shell-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const requestUrl = new URL(event.request.url);
  const cacheKey = event.request.mode === 'navigate' && requestUrl.pathname === '/'
    ? '/?v=3'
    : event.request;
  event.respondWith(caches.open(CACHE_NAME).then((cache) => cache.match(cacheKey))
    .then((cached) => cached || fetch(event.request)));
});
