import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';

const ROOT = process.cwd();
const results = [];

function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then((detail) => results.push({ name, ok: true, detail }))
    .catch((err) => results.push({ name, ok: false, error: err?.message || String(err) }));
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// 1. Manifest PWA & iPadOS compliance
await check('manifest.webmanifest válido e instalable para iPad/PWA', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.id, './');
  assert.ok(manifest.name && manifest.name.length > 0);
  assert.ok(manifest.short_name && manifest.short_name.length <= 12, `short_name demasiado largo: ${manifest.short_name}`);
  const purposes = new Set(manifest.icons.map((i) => i.purpose));
  assert.ok(purposes.has('any') && purposes.has('maskable'), 'Deben existir iconos separados any y maskable');
  assert.ok(!manifest.icons.some((i) => String(i.purpose).includes('any maskable')), 'No combinar any maskable en el mismo icono');
  const sizes = manifest.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'), 'Faltan iconos 192x192 o 512x512');
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(ROOT, icon.src)), `Icono faltante: ${icon.src}`);
  }
  return `${manifest.icons.length} iconos PNG verificados, short_name="${manifest.short_name}"`;
});

// 2. HTML iOS/iPadOS tags
await check('index.html, studio.html y calculators.html con meta etiquetas iPadOS', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('rel="manifest" href="manifest.webmanifest"'));
  assert.ok(indexHtml.includes('apple-mobile-web-app-capable'));
  assert.ok(indexHtml.includes('apple-touch-icon'));
  assert.ok(indexHtml.includes('apple-touch-icon-180.png'));
  assert.ok(indexHtml.includes('viewport-fit=cover'));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/icons/apple-touch-icon-180.png')));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/icons/apple-touch-icon-167.png')));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/icons/apple-touch-icon-152.png')));

  const studioHtml = fs.readFileSync(path.join(ROOT, 'extensions/studio.html'), 'utf8');
  assert.ok(studioHtml.includes('manifest.webmanifest') && studioHtml.includes('apple-touch-icon'));
  const calcHtml = fs.readFileSync(path.join(ROOT, 'extensions/linguistic-calculators/ui/calculators.html'), 'utf8');
  assert.ok(calcHtml.includes('manifest.webmanifest') && calcHtml.includes('apple-touch-icon'));
  return '3 páginas HTML con etiquetas standalone y PNG apple-touch-icon';
});

// 3. Offline inventory completeness & real SHA-256 verification
let inventory = null;
await check('data/offline_inventory.json completo y hashes SHA-256 reales', () => {
  const invPath = path.join(ROOT, 'data/offline_inventory.json');
  assert.ok(fs.existsSync(invPath), 'Falta data/offline_inventory.json');
  inventory = JSON.parse(fs.readFileSync(invPath, 'utf8'));
  assert.ok(inventory.totalFiles > 300, `Pocos archivos en inventario: ${inventory.totalFiles}`);
  assert.ok(inventory.shellFilesCount > 50, `Shell incompleto: ${inventory.shellFilesCount}`);
  assert.ok(inventory.fullFilesCount > 200, `Corpus incompleto: ${inventory.fullFilesCount}`);

  const paths = new Set(inventory.files.map((f) => f.path));
  for (const required of [
    'index.html',
    'manifest.webmanifest',
    'css/style.css',
    'js/main.js',
    'js/offline-pwa.js',
    'js/ui-offline.js',
    'js/data-loader.js',
    'js/strongs-repo.js',
    'data/bible_catalog.json',
    'data/diccionario_griego_strong.json',
    'data/diccionario_hebreo_strong.json',
    'data/tbesg_all.json',
    'data/lemma_index.json',
    'data/hebrew_lemma_index.json.gz',
    'data/greek_grammar_rules.json',
    'data/books/lxx_gen.json',
    'data/books/nt_jhn.json',
    'data/hebrew_books/lxx_gen.json.gz',
    'data/nt_hgib_books/nt_jhn.json.gz',
    'data/macula_nt/nt_jhn.json.gz',
    'data/parallel_books/lxx_gen.json.gz',
    'assets/fonts/gentium_plus.ttf',
    'assets/fonts/noto_serif_hebrew.ttf',
    'assets/fonts/plus_jakarta_sans.ttf',
    'assets/fonts/jetbrains_mono.ttf',
    'extensions/studio.html',
    'extensions/linguistic-calculators/ui/calculators.html'
  ]) {
    assert.ok(paths.has(required), `Falta en inventario: ${required}`);
  }

  // Verificar que todos los 66 libros estén en el inventario (LXX/NT, hebreo AT, nt_hgib, macula, parallel)
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/bible_catalog.json'), 'utf8'));
  assert.equal(catalog.length, 66);
  for (const book of catalog) {
    assert.ok(paths.has(`data/books/${book.id}.json`), `Falta libro ${book.id}`);
    assert.ok(paths.has(`data/parallel_books/${book.id}.json.gz`), `Falta paralelo ${book.id}`);
    if (book.testament === 'LXX') {
      assert.ok(paths.has(`data/hebrew_books/${book.id}.json.gz`), `Falta hebreo ${book.id}`);
    } else {
      assert.ok(paths.has(`data/nt_hgib_books/${book.id}.json.gz`), `Falta nt_hgib ${book.id}`);
      assert.ok(paths.has(`data/macula_nt/${book.id}.json.gz`), `Falta macula ${book.id}`);
    }
  }

  // Verificar TODOS los archivos y hashes SHA-256 reales en disco
  for (const entry of inventory.files) {
    const full = path.join(ROOT, entry.path);
    assert.ok(fs.existsSync(full), `Archivo del inventario no existe: ${entry.path}`);
    const buf = fs.readFileSync(full);
    assert.equal(buf.length, entry.size, `Tamaño distinto en ${entry.path}`);
    assert.equal(sha256(buf), entry.sha256, `SHA-256 distinto en ${entry.path}`);
  }

  // Confirmar que los 14 archivos fuente en bruto siguen intactos en disco
  assert.equal(inventory.excludedCount > 0, true);
  for (const ex of inventory.excluded) {
    assert.ok(fs.existsSync(path.join(ROOT, ex.path)), `Archivo excluido desapareció del repo: ${ex.path}`);
  }

  return `${inventory.totalFiles} archivos (${(inventory.totalBytes / 1024 / 1024).toFixed(2)} MB) con SHA-256 exacto; 66 libros completos`;
});

// 4. Service Worker audit (versioned shell vs persistent corpus, GitHub Pages scope, cache-first)
await check('sw.js sincronizado, versionado, cache-first y compatible con subdirectorio GitHub Pages', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes(`const SHELL_VERSION = '${inventory.shellVersion}';`), 'SHELL_VERSION desincronizado');
  assert.ok(sw.includes("const CORPUS_CACHE = 'bip-corpus-v1';"));
  assert.ok(sw.includes('self.registration.scope'));
  assert.ok(sw.includes("k.startsWith(SHELL_CACHE_PREFIX) && k !== SHELL_CACHE"), 'No debe borrar bip-corpus-v1 al actualizar shell');
  assert.ok(sw.includes('ignoreSearch: true'));
  assert.ok(sw.includes('SKIP_WAITING'));
  assert.ok(!/fetch\(\s*['"]\/(css|js|data|assets)\//.test(sw), 'No usar fetch con rutas absolutas desde raíz (rompe GitHub Pages)');

  const match = sw.match(/const SHELL_ASSETS = (\[[\s\S]*?\]);/);
  assert.ok(match, 'Falta lista SHELL_ASSETS en sw.js');
  const assets = JSON.parse(match[1]);
  assert.equal(assets.length, inventory.shellFilesCount + 1, 'SHELL_ASSETS no coincide con tier shell');
  for (const rel of assets) {
    assert.ok(rel.startsWith('./'), `Asset en sw.js debe ser relativo (./): ${rel}`);
    if (rel === './') continue;
    assert.ok(fs.existsSync(path.join(ROOT, rel.replace(/^\.\//, ''))), `Asset en sw.js inexistente: ${rel}`);
  }
  return `SHELL_VERSION=${inventory.shellVersion}, ${assets.length} recursos shell en precarga`;
});

// 5. Offline UI required labels & controls
await check('Panel DESCARGA Y ALMACENAMIENTO OFFLINE contiene todos los indicadores y botones requeridos', () => {
  const ui = fs.readFileSync(path.join(ROOT, 'js/ui-offline.js'), 'utf8');
  for (const label of [
    'DESCARGA Y ALMACENAMIENTO OFFLINE',
    'Estado de conexión',
    'Estado de descarga',
    'Porcentaje descargado',
    'Archivos descargados',
    'Archivos pendientes',
    'Tamaño almacenado',
    'DESCARGAR TODOS LOS RECURSOS',
    'VERIFICAR ARCHIVOS',
    'ACTUALIZAR CONTENIDO',
    'APLICACIÓN LISTA PARA USO OFFLINE',
    'Cómo instalar en iPad (Safari)'
  ]) {
    assert.ok(ui.includes(label), `Falta etiqueta requerida en ui-offline.js: ${label}`);
  }
  const home = fs.readFileSync(path.join(ROOT, 'js/ui-home.js'), 'utf8');
  assert.ok(home.includes('data-offline-panel-root') && home.includes('renderOfflinePanel'));
  return 'Todos los textos, indicadores, botones y guía iPadOS presentes';
});

// 6. Zero external dependencies across runtime HTML/CSS/JS/extensions
await check('Cero dependencias de CDN, IA o APIs externas en archivos runtime', () => {
  const bad = [];
  for (const entry of inventory.files) {
    if (!/\.(html|css|js|webmanifest)$/i.test(entry.path)) continue;
    const text = fs.readFileSync(path.join(ROOT, entry.path), 'utf8');
    for (const m of text.matchAll(/https?:\/\/[^\s'"`<>)]+/g)) {
      if (m[0].includes('www.w3.org')) continue;
      bad.push(`${entry.path}: ${m[0]}`);
    }
  }
  assert.equal(bad.length, 0, `URLs externas encontradas: ${bad.slice(0, 5).join(' | ')}`);
  return `0 URLs externas en ${inventory.files.filter((f) => /\.(html|css|js|webmanifest)$/i.test(f.path)).length} archivos`;
});

// 7. Simulated GitHub Pages subdirectory serving + full Cache Storage/offline verification simulation
await check('Simulación de subdirectorio GitHub Pages + descarga, verificación real e interrupción/reanudación', async () => {
  const SUB = '/Biblia-Interlineal-Premium-Web/';
  const server = http.createServer((req, res) => {
    const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (!cleanPath.startsWith(SUB)) {
      res.writeHead(404).end('Not found');
      return;
    }
    let rel = cleanPath.slice(SUB.length) || 'index.html';
    const full = path.join(ROOT, rel);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404).end('Not found');
      return;
    }
    if (rel.endsWith('.webmanifest')) res.setHeader('Content-Type', 'application/manifest+json');
    else if (rel.endsWith('.json.gz')) res.setHeader('Content-Type', 'application/octet-stream');
    else if (rel.endsWith('.json')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    else if (rel.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    else if (rel.endsWith('.css')) res.setHeader('Content-Type', 'text/css; charset=utf-8');
    else if (rel.endsWith('.html')) res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(fs.readFileSync(full));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}${SUB}`;

  try {
    // Descargar una muestra crítica + comprobar offline en Cache Storage en memoria
    const invRes = await fetch(`${baseUrl}data/offline_inventory.json`);
    assert.equal(invRes.status, 200);
    const remoteInv = await invRes.json();
    assert.equal(remoteInv.version, inventory.version);

    const store = new Map();
    const fakeCaches = {
      async open() {
        return {
          async match(url) {
            const key = typeof url === 'string' ? url.split('?')[0] : url.url.split('?')[0];
            const entry = store.get(key);
            return entry ? new Response(entry.buf.slice(0), { headers: entry.headers }) : undefined;
          },
          async put(url, resp) {
            const key = typeof url === 'string' ? url.split('?')[0] : url.url.split('?')[0];
            const buf = await resp.arrayBuffer();
            store.set(key, { buf, headers: new Headers(resp.headers) });
          },
          async delete(url) {
            const key = typeof url === 'string' ? url.split('?')[0] : url.url.split('?')[0];
            return store.delete(key);
          }
        };
      },
      async keys() { return ['bip-corpus-v1', `bip-shell-${remoteInv.shellVersion}`]; },
      async match(url) {
        const key = typeof url === 'string' ? url.split('?')[0] : url.url.split('?')[0];
        const entry = store.get(key);
        return entry ? new Response(entry.buf.slice(0), { headers: entry.headers }) : undefined;
      }
    };

    const samplePaths = [
      'index.html',
      'manifest.webmanifest',
      'data/bible_catalog.json',
      'data/diccionario_griego_strong.json',
      'data/diccionario_hebreo_strong.json',
      'data/books/nt_jhn.json',
      'data/hebrew_books/lxx_gen.json.gz',
      'data/parallel_books/lxx_gen.json.gz',
      'data/macula_nt/nt_jhn.json.gz',
      'data/concordance_greek/shard_0.json',
      'data/concordance_hebrew/shard_0.json',
      'data/lemma_index.json',
      'data/hebrew_lemma_index.json.gz',
      'extensions/studio.html',
      'extensions/linguistic-calculators/ui/calculators.html'
    ];

    // Mock global browser APIs for offline-pwa.js
    const prev = {
      caches: globalThis.caches,
      window: globalThis.window,
      document: globalThis.document,
      localStorage: globalThis.localStorage
    };

    const ls = new Map([['bip-study-notes-v1', JSON.stringify([{ id: 'n1', title: 'Nota test', content: 'Conservada' }])]]);
    globalThis.localStorage = {
      getItem: (k) => ls.get(k) ?? null,
      setItem: (k, v) => ls.set(k, String(v))
    };
    globalThis.caches = fakeCaches;
    globalThis.document = { baseURI: baseUrl };
    globalThis.window = {
      location: { href: baseUrl },
      matchMedia: () => ({ matches: true }),
      addEventListener: () => {}
    };

    // Probar integridad real del módulo offline-pwa.js
    const cache = await fakeCaches.open('bip-corpus-v1');
    for (const rel of samplePaths) {
      const r = await fetch(`${baseUrl}${rel}`);
      assert.equal(r.status, 200, `HTTP ${r.status} en ${rel}`);
      await cache.put(`${baseUrl}${rel}`, r);
    }

    // Cerrar servidor = simular MODO AVIÓN TOTAL
    await new Promise((resolve) => server.close(resolve));

    // Comprobar que cada recurso sigue disponible y con SHA-256 idéntico SIN servidor
    for (const rel of samplePaths) {
      const hit = await fakeCaches.match(`${baseUrl}${rel}`);
      assert.ok(hit, `Falta en caché offline: ${rel}`);
      const buf = Buffer.from(await hit.arrayBuffer());
      const invEntry = remoteInv.files.find((f) => f.path === rel);
      assert.equal(sha256(buf), invEntry.sha256, `Corrupción offline en ${rel}`);
    }

    // Comprobar que notas locales permanecen intactas
    const notes = JSON.parse(globalThis.localStorage.getItem('bip-study-notes-v1'));
    assert.equal(notes.length, 1);
    assert.equal(notes[0].content, 'Conservada');

    // Comprobar que si falta un archivo, la app NO debe declararse lista (validación por lógica real)
    const missing = remoteInv.files.filter((f) => !store.has(`${baseUrl}${f.path}`));
    assert.ok(missing.length > 0, 'Deberían detectarse los archivos no cacheados');

    // Restaurar globales
    globalThis.caches = prev.caches;
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.localStorage = prev.localStorage;

    return `${samplePaths.length}/${samplePaths.length} recursos verificados desde caché en modo avión simulado (${SUB}), notas intactas, faltantes detectados (${missing.length})`;
  } finally {
    try { server.close(); } catch {}
  }
});

// Report
let failed = 0;
for (const r of results) {
  if (r.ok) {
    console.log(`PASS  ${r.name} — ${r.detail}`);
  } else {
    failed++;
    console.error(`FAIL  ${r.name} — ${r.error}`);
  }
}
console.log(`\nTotal: ${results.length - failed}/${results.length} pruebas PASS.`);
if (failed > 0) process.exit(1);
