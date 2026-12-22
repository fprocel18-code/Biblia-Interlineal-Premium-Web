const SHELL_CACHE_PREFIX = 'bip-shell-';
const CORPUS_CACHE = 'bip-corpus-v1';

// BEGIN_AUTO_OFFLINE_CONFIG
const SHELL_VERSION = 'shell-beac1ff8a059';
const SHELL_ASSETS = [
  "./",
  "./assets/fonts/gentium_plus.ttf",
  "./assets/fonts/jetbrains_mono.ttf",
  "./assets/fonts/noto_serif_hebrew.ttf",
  "./assets/fonts/plus_jakarta_sans.ttf",
  "./assets/icons/apple-touch-icon-152.png",
  "./assets/icons/apple-touch-icon-167.png",
  "./assets/icons/apple-touch-icon-180.png",
  "./assets/icons/pwa-192x192.png",
  "./assets/icons/pwa-512x512.png",
  "./assets/icons/pwa-maskable-512x512.png",
  "./assets/logo.jpg",
  "./css/style.css",
  "./data/bible_catalog.json",
  "./data/genesis_1_1_5.json",
  "./data/greek_grammar_rules.json",
  "./data/nt_gloss_map.json",
  "./data/stepbible_tegmc.json",
  "./extensions/engine/context-comparison-engine.js",
  "./extensions/engine/evidence-explorer.js",
  "./extensions/engine/extension-adapter.js",
  "./extensions/engine/grammar-pattern-search.js",
  "./extensions/engine/grammar-rule-explorer.js",
  "./extensions/engine/guided-study-engine.js",
  "./extensions/engine/interpretation-comparison-engine.js",
  "./extensions/engine/linguistic-statistics.js",
  "./extensions/engine/pattern-comparison-engine.js",
  "./extensions/engine/word-display-helper.js",
  "./extensions/learning/learning-progress-extension.js",
  "./extensions/learning/practice-generator.js",
  "./extensions/linguistic-calculators/comparison/construction-context-calc.js",
  "./extensions/linguistic-calculators/comparison/structural-similarity-calc.js",
  "./extensions/linguistic-calculators/comparison/translation-comparator-calc.js",
  "./extensions/linguistic-calculators/concordance/frequency-concordance-calc.js",
  "./extensions/linguistic-calculators/concordance/root-lemma-explorer.js",
  "./extensions/linguistic-calculators/core/calculator-adapter.js",
  "./extensions/linguistic-calculators/core/layered-explanation.js",
  "./extensions/linguistic-calculators/core/transliteration.js",
  "./extensions/linguistic-calculators/greek/greek-case-prep-calc.js",
  "./extensions/linguistic-calculators/greek/greek-morphology-calc.js",
  "./extensions/linguistic-calculators/greek/greek-verb-calc.js",
  "./extensions/linguistic-calculators/hebrew/hebrew-morphology-calc.js",
  "./extensions/linguistic-calculators/hebrew/hebrew-relations-calc.js",
  "./extensions/linguistic-calculators/hebrew/hebrew-verb-calc.js",
  "./extensions/linguistic-calculators/pedagogy/calculator-guided-flow.js",
  "./extensions/linguistic-calculators/syntax/structure-analyzer.js",
  "./extensions/linguistic-calculators/syntax/syntax-tree-builder.js",
  "./extensions/linguistic-calculators/ui/calculators.css",
  "./extensions/linguistic-calculators/ui/calculators.html",
  "./extensions/linguistic-calculators/ui/calculators.js",
  "./extensions/pedagogy/greek-concepts.json",
  "./extensions/pedagogy/hebrew-concepts.json",
  "./extensions/studio.css",
  "./extensions/studio.html",
  "./extensions/studio.js",
  "./index.html",
  "./js/ccat-parser.js",
  "./js/data-loader.js",
  "./js/grammar-engine/core/clause-analysis-builder.js",
  "./js/grammar-engine/core/constants.js",
  "./js/grammar-engine/core/evidence-engine.js",
  "./js/grammar-engine/core/explanation-builder.js",
  "./js/grammar-engine/core/explanation-library.js",
  "./js/grammar-engine/core/explanation-selector.js",
  "./js/grammar-engine/core/grammar-engine.js",
  "./js/grammar-engine/core/hypothesis-engine.js",
  "./js/grammar-engine/core/language-detector.js",
  "./js/grammar-engine/core/linguistic-presenter.js",
  "./js/grammar-engine/core/normalization-engine.js",
  "./js/grammar-engine/core/reasoning-trace.js",
  "./js/grammar-engine/core/rule-engine.js",
  "./js/grammar-engine/core/translation-engine.js",
  "./js/grammar-engine/greek/greek-engine.js",
  "./js/grammar-engine/greek/greek-morphology.js",
  "./js/grammar-engine/greek/greek-rules-kb.js",
  "./js/grammar-engine/greek/greek-syntax.js",
  "./js/grammar-engine/hebrew/hebrew-engine.js",
  "./js/grammar-engine/hebrew/hebrew-evaluator.js",
  "./js/grammar-engine/hebrew/hebrew-morphology.js",
  "./js/grammar-engine/hebrew/hebrew-rules-kb.js",
  "./js/grammar-engine/hebrew/hebrew-syntax.js",
  "./js/grammar-engine/math/constraint-engine.js",
  "./js/grammar-engine/math/context-evaluator.js",
  "./js/grammar-engine/math/hypothesis-scorer.js",
  "./js/grammar-engine/math/math-config.js",
  "./js/grammar-engine/math/morphology-evaluator.js",
  "./js/grammar-engine/math/preposition-evaluator.js",
  "./js/grammar-engine/math/semantic-evaluator.js",
  "./js/grammar-engine/math/syntax-evaluator.js",
  "./js/grammar-engine/math/verbal-constructions-evaluator.js",
  "./js/grammar-engine/offline/offline-manager.js",
  "./js/hebrew-morph.js",
  "./js/main.js",
  "./js/offline-pwa.js",
  "./js/store.js",
  "./js/strongs-repo.js",
  "./js/syntax-analyzer.js",
  "./js/ui-dialogs.js",
  "./js/ui-expert-panel.js",
  "./js/ui-grammar.js",
  "./js/ui-home.js",
  "./js/ui-inspector.js",
  "./js/ui-interlinear.js",
  "./js/ui-notes.js",
  "./js/ui-offline.js",
  "./js/ui-search.js",
  "./js/utils.js",
  "./manifest.webmanifest"
];
// END_AUTO_OFFLINE_CONFIG

const SHELL_CACHE = `${SHELL_CACHE_PREFIX}${SHELL_VERSION}`;

function toAbsoluteScopeUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

function isInventoryRequest(pathname) {
  return pathname.endsWith('/data/offline_inventory.json');
}

function isStaticOrDataRequest(pathname) {
  if (
    pathname.includes('/data/') ||
    pathname.includes('/assets/') ||
    pathname.includes('/css/') ||
    pathname.includes('/js/') ||
    pathname.includes('/extensions/') ||
    pathname.endsWith('/manifest.webmanifest') ||
    pathname.endsWith('/index.html') ||
    pathname.endsWith('/')
  ) {
    return true;
  }
  return false;
}

function isSameScope(reqUrl) {
  try {
    const scopeUrl = new URL(self.registration.scope);
    return reqUrl.origin === scopeUrl.origin && reqUrl.pathname.startsWith(scopeUrl.pathname);
  } catch {
    return reqUrl.origin === self.location.origin;
  }
}

async function cacheShellAsset(cache, relPath) {
  const url = toAbsoluteScopeUrl(relPath);
  const response = await fetch(url, { cache: 'reload' });
  if (!response || !response.ok || response.status !== 200) {
    throw new Error(`No se pudo precargar ${relPath} (${response ? response.status : 'sin respuesta'})`);
  }
  await cache.put(url, response.clone());
}

async function matchAnyCache(request, options = {}) {
  const corpus = await caches.open(CORPUS_CACHE);
  const inCorpus = await corpus.match(request, options);
  if (inCorpus) return inCorpus;

  const shell = await caches.open(SHELL_CACHE);
  const inShell = await shell.match(request, options);
  if (inShell) return inShell;

  // Respaldo defensivo: buscar en cualquier caché de shell previa aún viva
  return caches.match(request, options);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const uniqueAssets = [...new Set(SHELL_ASSETS)];
    const concurrency = 6;
    let index = 0;

    async function worker() {
      while (index < uniqueAssets.length) {
        const current = uniqueAssets[index++];
        await cacheShellAsset(cache, current);
      }
    }

    // Si algún recurso esencial del shell falla, la instalación aborta
    // y el Service Worker anterior sigue protegiendo la aplicación intacta.
    const workers = Array.from({ length: Math.min(concurrency, uniqueAssets.length) }, () => worker());
    await Promise.all(workers);

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Elimina únicamente cachés de SHELL antiguas.
    // NUNCA borra bip-corpus-v1 (el corpus bíblico descargado) ni localStorage/IndexedDB (notas del usuario).
    await Promise.all(
      keys
        .filter((k) => k.startsWith(SHELL_CACHE_PREFIX) && k !== SHELL_CACHE)
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'GET_SW_INFO' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({
      shellVersion: SHELL_VERSION,
      shellCache: SHELL_CACHE,
      corpusCache: CORPUS_CACHE,
      scope: self.registration.scope
    });
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const reqUrl = new URL(request.url);
  if (!isSameScope(reqUrl)) return;

  // Ignorar peticiones al propio script del Service Worker
  if (reqUrl.pathname.endsWith('/sw.js')) return;

  // Inventario offline: network-first para detectar actualizaciones, con respaldo en caché para modo avión
  if (isInventoryRequest(reqUrl.pathname)) {
    event.respondWith((async () => {
      try {
        const netRes = await fetch(request, { cache: 'no-store' });
        if (netRes && netRes.ok && netRes.status === 200) {
          const corpus = await caches.open(CORPUS_CACHE);
          await corpus.put(request, netRes.clone());
          return netRes;
        }
      } catch {
        // Sin conexión: usar copia en caché
      }
      const cached = await matchAnyCache(request, { ignoreSearch: true });
      if (cached) return cached;
      return new Response(JSON.stringify({ error: 'offline_inventory_unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    })());
    return;
  }

  // Navegación HTML (incluye ?tab=interlinear&book=... desde Studio/Calculadoras o inicio desde pantalla de inicio de iPad)
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      // Cache-first para arranque instantáneo en modo avión y desde el icono en iPad
      const exactCached = await matchAnyCache(request, { ignoreSearch: true });
      if (exactCached) return exactCached;

      try {
        const netRes = await fetch(request);
        if (netRes && netRes.ok && netRes.status === 200 && netRes.type === 'basic') {
          const cleanKey = new URL(reqUrl.pathname, reqUrl.origin).href;
          const shell = await caches.open(SHELL_CACHE);
          await shell.put(cleanKey, netRes.clone());
          return netRes;
        }
      } catch {
        // Sin conexión: respaldo por página
      }

      if (reqUrl.pathname.includes('/extensions/linguistic-calculators/ui/calculators.html')) {
        const calc = await matchAnyCache(toAbsoluteScopeUrl('./extensions/linguistic-calculators/ui/calculators.html'), { ignoreSearch: true });
        if (calc) return calc;
      }
      if (reqUrl.pathname.includes('/extensions/studio.html')) {
        const studio = await matchAnyCache(toAbsoluteScopeUrl('./extensions/studio.html'), { ignoreSearch: true });
        if (studio) return studio;
      }
      const fallback = await matchAnyCache(toAbsoluteScopeUrl('./index.html'), { ignoreSearch: true });
      if (fallback) return fallback;
      return Response.error();
    })());
    return;
  }

  // Estrategia cache-first para todos los archivos estáticos, fuentes, JS, CSS, imágenes y corpus JSON/GZIP
  if (isStaticOrDataRequest(reqUrl.pathname)) {
    event.respondWith((async () => {
      const cached = await matchAnyCache(request, { ignoreSearch: reqUrl.pathname.includes('/js/') || reqUrl.pathname.includes('/css/') });
      if (cached) return cached;

      try {
        const netRes = await fetch(request);
        if (netRes && netRes.ok && netRes.status === 200 && netRes.type === 'basic') {
          const targetCacheName = reqUrl.pathname.includes('/data/') ? CORPUS_CACHE : SHELL_CACHE;
          const targetCache = await caches.open(targetCacheName);
          await targetCache.put(request, netRes.clone());
        }
        return netRes;
      } catch {
        return Response.error();
      }
    })());
  }
});
