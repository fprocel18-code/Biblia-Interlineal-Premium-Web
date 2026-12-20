const CACHE = 'bip-web-v9';

const CORE_ASSETS = [
  './assets/logo.jpg',
  './assets/fonts/gentium_plus.ttf',
  './assets/fonts/jetbrains_mono.ttf',
  './assets/fonts/noto_serif_hebrew.ttf',
  './assets/fonts/plus_jakarta_sans.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isImmutableAsset(pathname) {
  if (pathname.endsWith('/greek_grammar_rules.json')) return false;
  return pathname.includes('/data/') || pathname.includes('/assets/');
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  if (isImmutableAsset(reqUrl.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first for HTML, JS, CSS, and manifest so updates always apply immediately
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          return event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error();
        })
      )
  );
});
