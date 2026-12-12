const CACHE = 'bip-web-v5';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './assets/logo.jpg',
  './assets/fonts/gentium_plus.ttf',
  './assets/fonts/jetbrains_mono.ttf',
  './assets/fonts/noto_serif_hebrew.ttf',
  './assets/fonts/plus_jakarta_sans.ttf',
  './js/utils.js',
  './js/hebrew-morph.js',
  './js/ccat-parser.js',
  './js/syntax-analyzer.js',
  './js/data-loader.js',
  './js/strongs-repo.js',
  './js/store.js',
  './js/ui-dialogs.js',
  './js/ui-home.js',
  './js/ui-interlinear.js',
  './js/ui-inspector.js',
  './js/ui-search.js',
  './js/ui-grammar.js',
  './js/ui-notes.js',
  './js/main.js'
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

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
