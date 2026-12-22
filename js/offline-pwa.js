const CORPUS_CACHE = 'bip-corpus-v1';
const SHELL_CACHE_PREFIX = 'bip-shell-';
const DB_NAME = 'bip-offline-meta-v1';
const DB_VERSION = 1;
const STORE_META = 'meta';
const STORE_FILES = 'files';
const INVENTORY_URL = './data/offline_inventory.json';
const DOWNLOAD_CONCURRENCY = 4;
const MAX_RETRIES = 3;

const listeners = new Set();
let dbPromise = null;
let abortController = null;
let deferredInstallPrompt = null;
let initialized = false;

const offlineState = {
  // 'idle' | 'downloading' | 'paused' | 'verifying' | 'updating' | 'incomplete' | 'ready' | 'error'
  status: 'idle',
  online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  inventoryVersion: null,
  shellVersion: null,
  remoteVersion: null,
  updateAvailable: false,
  totalFiles: 0,
  totalBytes: 0,
  downloadedFiles: 0,
  pendingFiles: 0,
  corruptFiles: 0,
  storedBytes: 0,
  percent: 0,
  currentFile: '',
  isReady: false,
  swSupported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
  swRegistered: false,
  swControlling: false,
  swUpdateReady: false,
  persisted: null,
  storageUsageBytes: null,
  storageQuotaBytes: null,
  lastVerifiedAt: null,
  lastUpdatedAt: null,
  errorMessage: null,
  statusMessage: 'Sin verificar aún. Descarga todos los recursos antes de activar el modo avión.',
  missingSample: [],
  corruptSample: [],
  isStandalone: false,
  isIOSOrIPadOS: false,
  canPromptInstall: false
};

export function formatBytesEs(bytes) {
  const b = Number(bytes) || 0;
  if (b <= 0) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function getOfflineState() {
  return { ...offlineState };
}

export function subscribeOfflineState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  const snap = getOfflineState();
  for (const fn of listeners) {
    try {
      fn(snap);
    } catch {
      // ignorar errores de suscriptores de UI
    }
  }
}

function patch(updates) {
  Object.assign(offlineState, updates);
  emit();
}

function detectPlatform() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isStandalone: false, isIOSOrIPadOS: false };
  }
  const isStandalone = Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
  const ua = navigator.userAgent || '';
  const isClassicIOS = /iPad|iPhone|iPod/i.test(ua);
  // iPadOS 13+ se identifica como Macintosh pero tiene pantalla multitáctil
  const isModernIPadOS = /Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  return { isStandalone, isIOSOrIPadOS: isClassicIOS || isModernIPadOS };
}

function getBaseHref() {
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL('./', document.baseURI).href;
  }
  if (typeof window !== 'undefined' && window.location?.href) {
    return new URL('./', window.location.href).href;
  }
  return './';
}

function resolveAssetUrl(relPath) {
  const clean = String(relPath || '').replace(/^\.\//, '').replace(/^\/+/, '');
  return new URL(clean, getBaseHref()).href;
}

function openDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_FILES)) {
          db.createObjectStore(STORE_FILES, { keyPath: 'path' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet(storeName, key) {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(storeName, value) {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbPutMany(storeName, values) {
  if (!values.length) return true;
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const v of values) store.put(v);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbGetAll(storeName) {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbDelete(storeName, key) {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function sha256Hex(arrayBuffer) {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const bytes = new Uint8Array(digest);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function isValidCachedPayload(entry, buf, contentEncoding = '') {
  const bytes = new Uint8Array(buf);
  if (bytes.length === 0) return { ok: false, reason: 'empty', hash: null };

  const hash = await sha256Hex(buf);
  if (hash && entry.sha256 && hash === entry.sha256 && bytes.length === entry.size) {
    return { ok: true, hash, encoded: false, storedBytes: bytes.length };
  }

  // Si el servidor/CDN devolvió el archivo con Content-Encoding (p. ej. gzip transparente en GitHub Pages)
  // o si el navegador ya lo descomprimió, validamos su integridad estructural real.
  const isHttpEncoded = Boolean(contentEncoding && contentEncoding !== 'identity');
  if (entry.path.endsWith('.json.gz')) {
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (hash && entry.sha256 && hash !== entry.sha256) {
        return { ok: false, reason: 'hash_mismatch', hash };
      }
      return { ok: true, hash, encoded: isHttpEncoded, storedBytes: bytes.length };
    }
    // Posiblemente ya fue descomprimido por la capa HTTP
    try {
      const text = new TextDecoder('utf-8').decode(bytes);
      JSON.parse(text);
      return { ok: true, hash, encoded: true, storedBytes: bytes.length };
    } catch {
      return { ok: false, reason: 'invalid_gzip_json', hash };
    }
  }

  if (entry.path.endsWith('.json') || entry.path.endsWith('.webmanifest')) {
    try {
      const text = new TextDecoder('utf-8').decode(bytes);
      JSON.parse(text);
      if (!isHttpEncoded && entry.sha256 && hash && hash !== entry.sha256) {
        return { ok: false, reason: 'hash_mismatch', hash };
      }
      return { ok: true, hash, encoded: isHttpEncoded, storedBytes: bytes.length };
    } catch {
      return { ok: false, reason: 'invalid_json', hash };
    }
  }

  // Para binarios (fuentes, imágenes) o texto (HTML/CSS/JS): aceptar si coincide hash,
  // o si hubo codificación de transporte HTTP con tamaño > 0.
  if (isHttpEncoded && bytes.length > 0) {
    return { ok: true, hash, encoded: true, storedBytes: bytes.length };
  }
  if (!hash && bytes.length === entry.size) {
    return { ok: true, hash: null, encoded: false, storedBytes: bytes.length };
  }
  return { ok: false, reason: 'hash_mismatch', hash };
}

async function refreshStorageEstimate() {
  if (typeof navigator === 'undefined' || !navigator.storage) return;
  try {
    if (typeof navigator.storage.persisted === 'function') {
      const persisted = await navigator.storage.persisted();
      offlineState.persisted = Boolean(persisted);
    }
    if (typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      offlineState.storageUsageBytes = typeof est.usage === 'number' ? est.usage : null;
      offlineState.storageQuotaBytes = typeof est.quota === 'number' ? est.quota : null;
    }
  } catch {
    // ignorar si Safari restringe la API en modo privado
  }
}

export async function requestPersistentStorage() {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  try {
    const granted = await navigator.storage.persist();
    offlineState.persisted = Boolean(granted);
    await refreshStorageEstimate();
    emit();
    return Boolean(granted);
  } catch {
    return false;
  }
}

async function refreshSwStatus() {
  if (!offlineState.swSupported) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    offlineState.swRegistered = Boolean(reg && (reg.active || reg.installing || reg.waiting));
    offlineState.swControlling = Boolean(navigator.serviceWorker.controller);
    offlineState.swUpdateReady = Boolean(reg?.waiting);
    return reg || null;
  } catch {
    return null;
  }
}

export async function applyPendingSwUpdate() {
  const reg = await refreshSwStatus();
  if (reg?.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    return true;
  }
  return false;
}

async function getActiveShellCacheName(inventory) {
  if (inventory?.shellVersion) {
    return `${SHELL_CACHE_PREFIX}${inventory.shellVersion}`;
  }
  if (typeof caches === 'undefined') return null;
  const keys = await caches.keys();
  const shells = keys.filter((k) => k.startsWith(SHELL_CACHE_PREFIX)).sort();
  return shells.length ? shells[shells.length - 1] : null;
}

async function fetchInventory({ preferNetwork = false } = {}) {
  const url = resolveAssetUrl(INVENTORY_URL);

  if (!preferNetwork && typeof caches !== 'undefined') {
    const corpus = await caches.open(CORPUS_CACHE);
    const cached = await corpus.match(url, { ignoreSearch: true });
    if (cached && cached.ok) {
      const json = await cached.json();
      if (json?.files?.length) return json;
    }
  }

  if (offlineState.online || preferNetwork) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res && res.ok) {
        const clone = res.clone();
        const json = await res.json();
        if (json?.files?.length) {
          if (typeof caches !== 'undefined') {
            const corpus = await caches.open(CORPUS_CACHE);
            await corpus.put(url, clone);
          }
          return json;
        }
      }
    } catch {
      // caer al respaldo local
    }
  }

  if (typeof caches !== 'undefined') {
    const corpus = await caches.open(CORPUS_CACHE);
    const cached = await corpus.match(url, { ignoreSearch: true });
    if (cached && cached.ok) {
      const json = await cached.json();
      if (json?.files?.length) return json;
    }
  }

  const saved = await idbGet(STORE_META, 'inventory');
  if (saved?.value?.files?.length) return saved.value;

  throw new Error('No se encontró el inventario offline (data/offline_inventory.json). Conéctate a Internet e inténtalo de nuevo.');
}

async function matchFromOfflineCaches(entry, corpusCache, shellCache) {
  const url = resolveAssetUrl(entry.path);
  const inCorpus = corpusCache ? await corpusCache.match(url, { ignoreSearch: true }) : null;
  if (inCorpus) return { response: inCorpus, cache: 'corpus' };
  const inShell = shellCache ? await shellCache.match(url, { ignoreSearch: true }) : null;
  if (inShell) return { response: inShell, cache: 'shell' };
  if (typeof caches !== 'undefined') {
    const anyMatch = await caches.match(url, { ignoreSearch: true });
    if (anyMatch) return { response: anyMatch, cache: 'any' };
  }
  return null;
}

async function fetchWithRetry(url, signal, retries = MAX_RETRIES) {
  let lastErr = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      const abortErr = new Error('Descarga pausada');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    try {
      const res = await fetch(url, { cache: 'reload', signal });
      if (!res || !res.ok || res.status !== 200) {
        throw new Error(`HTTP ${res ? res.status : 'sin respuesta'}`);
      }
      return res;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt - 1)));
      }
    }
  }
  throw lastErr || new Error('Error de red al descargar recurso');
}

function computePercent(done, total) {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

function buildStatusSummary({ isReady, downloadedFiles, totalFiles, pendingFiles, corruptFiles }) {
  if (isReady) {
    return 'Todos los recursos requeridos fueron verificados localmente y están listos para modo avión.';
  }
  if (corruptFiles > 0) {
    return `Se detectaron ${corruptFiles} archivo(s) incompleto(s) o dañado(s) y ${pendingFiles} pendiente(s). Pulsa «DESCARGAR TODOS LOS RECURSOS» para repararlos.`;
  }
  if (pendingFiles > 0 && downloadedFiles > 0) {
    return `Descarga parcial: ${downloadedFiles} de ${totalFiles} archivos guardados. Faltan ${pendingFiles} para uso offline completo.`;
  }
  return 'Sin descargar todavía. Pulsa «DESCARGAR TODOS LOS RECURSOS» antes de desconectar Internet.';
}

export async function verifyOfflineResources({ silent = false } = {}) {
  if (typeof caches === 'undefined') {
    patch({
      status: 'error',
      isReady: false,
      errorMessage: 'Este navegador no soporta Cache Storage (requerido para modo offline completo).',
      statusMessage: 'Almacenamiento offline no disponible en este entorno.'
    });
    return getOfflineState();
  }

  if (!silent) {
    patch({
      status: 'verifying',
      errorMessage: null,
      statusMessage: 'Verificando integridad real de cada archivo almacenado localmente…'
    });
  }

  try {
    await refreshSwStatus();
    const inventory = await fetchInventory({ preferNetwork: false });
    const files = inventory.files || [];
    const corpusCache = await caches.open(CORPUS_CACHE);
    const shellCacheName = await getActiveShellCacheName(inventory);
    const shellCache = shellCacheName ? await caches.open(shellCacheName) : null;

    let verifiedCount = 0;
    let storedBytes = 0;
    const missingPaths = [];
    const corruptPaths = [];
    const validRecords = [];

    for (let i = 0; i < files.length; i++) {
      const entry = files[i];
      const hit = await matchFromOfflineCaches(entry, corpusCache, shellCache);
      if (!hit?.response) {
        missingPaths.push(entry.path);
        continue;
      }
      try {
        const buf = await hit.response.clone().arrayBuffer();
        const encoding = hit.response.headers?.get('Content-Encoding') || '';
        const check = await isValidCachedPayload(entry, buf, encoding);
        if (!check.ok) {
          corruptPaths.push(entry.path);
          continue;
        }
        verifiedCount++;
        storedBytes += check.storedBytes || entry.size;
        validRecords.push({
          path: entry.path,
          size: entry.size,
          sha256: entry.sha256,
          storedBytes: check.storedBytes || entry.size,
          serverCompressed: Boolean(check.encoded),
          verifiedAt: Date.now(),
          inventoryVersion: inventory.version
        });
      } catch {
        corruptPaths.push(entry.path);
      }

      if (!silent && (i % 25 === 0 || i === files.length - 1)) {
        patch({
          downloadedFiles: verifiedCount,
          pendingFiles: files.length - verifiedCount,
          corruptFiles: corruptPaths.length,
          storedBytes,
          percent: computePercent(verifiedCount, files.length),
          currentFile: entry.path
        });
      }
    }

    await idbPutMany(STORE_FILES, validRecords);
    const now = Date.now();
    await idbPut(STORE_META, { key: 'inventory', value: inventory });
    await idbPut(STORE_META, { key: 'lastVerifiedAt', value: now });
    await refreshStorageEstimate();

    const pendingCount = missingPaths.length + corruptPaths.length;
    const isReady = files.length > 0 && pendingCount === 0 && (offlineState.swRegistered || offlineState.swControlling);
    const status = isReady ? 'ready' : 'incomplete';

    const statusMessage = isReady
      ? buildStatusSummary({ isReady: true, downloadedFiles: verifiedCount, totalFiles: files.length, pendingFiles: 0, corruptFiles: 0 })
      : (!offlineState.swRegistered && !offlineState.swControlling && pendingCount === 0)
          ? 'Todos los archivos están guardados, pero el Service Worker aún no está activo. Recarga la página con conexión para completar la activación.'
          : buildStatusSummary({ isReady: false, downloadedFiles: verifiedCount, totalFiles: files.length, pendingFiles: missingPaths.length, corruptFiles: corruptPaths.length });

    patch({
      status,
      inventoryVersion: inventory.version,
      shellVersion: inventory.shellVersion,
      totalFiles: files.length,
      totalBytes: inventory.totalBytes || files.reduce((s, f) => s + f.size, 0),
      downloadedFiles: verifiedCount,
      pendingFiles: pendingCount,
      corruptFiles: corruptPaths.length,
      storedBytes,
      percent: computePercent(verifiedCount, files.length),
      currentFile: '',
      isReady,
      lastVerifiedAt: now,
      errorMessage: null,
      statusMessage,
      missingSample: missingPaths.slice(0, 8),
      corruptSample: corruptPaths.slice(0, 8)
    });

    return getOfflineState();
  } catch (err) {
    patch({
      status: 'error',
      isReady: false,
      currentFile: '',
      errorMessage: err?.message || 'No se pudo verificar el almacenamiento local.',
      statusMessage: 'La verificación falló. No se declara lista para uso offline.'
    });
    return getOfflineState();
  }
}

export function pauseOfflineDownload() {
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
}

export async function downloadAllOfflineResources({ forceCheckRemote = false } = {}) {
  if (typeof caches === 'undefined') {
    patch({
      status: 'error',
      isReady: false,
      errorMessage: 'Este navegador no soporta Cache Storage.'
    });
    return getOfflineState();
  }
  if (abortController) return getOfflineState();

  if (!navigator.onLine) {
    patch({
      online: false,
      status: offlineState.isReady ? 'ready' : 'error',
      errorMessage: 'No hay conexión a Internet para descargar los recursos pendientes.',
      statusMessage: offlineState.isReady
        ? 'Sin conexión, pero la aplicación ya está lista para uso offline.'
        : 'Conéctate a Wi-Fi para descargar los recursos faltantes.'
    });
    return getOfflineState();
  }

  abortController = new AbortController();
  const signal = abortController.signal;

  patch({
    status: 'downloading',
    errorMessage: null,
    isReady: false,
    statusMessage: 'Preparando inventario y solicitando almacenamiento persistente…'
  });

  try {
    // Solicitar almacenamiento persistente en el gesto del usuario (importante en iPadOS)
    await requestPersistentStorage();

    // Asegurar registro del Service Worker
    if (offlineState.swSupported) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => null);
      }
      await refreshSwStatus();
    }

    const inventory = await fetchInventory({ preferNetwork: forceCheckRemote });
    const files = inventory.files || [];
    const corpusCache = await caches.open(CORPUS_CACHE);
    const shellCacheName = await getActiveShellCacheName(inventory);
    const shellCache = shellCacheName ? await caches.open(shellCacheName) : null;

    await idbPut(STORE_META, { key: 'inventory', value: inventory });
    const savedFiles = await idbGetAll(STORE_FILES);
    const savedMap = new Map(savedFiles.map((f) => [f.path, f]));

    // Determinar qué archivos ya están válidos localmente (permite reanudar descargas interrumpidas)
    const queue = [];
    let doneCount = 0;
    let storedBytes = 0;

    for (const entry of files) {
      const hit = await matchFromOfflineCaches(entry, corpusCache, shellCache);
      const meta = savedMap.get(entry.path);
      if (hit?.response && meta && meta.sha256 === entry.sha256) {
        doneCount++;
        storedBytes += meta.storedBytes || entry.size;
      } else {
        queue.push(entry);
      }
    }

    patch({
      inventoryVersion: inventory.version,
      shellVersion: inventory.shellVersion,
      totalFiles: files.length,
      totalBytes: inventory.totalBytes || files.reduce((s, f) => s + f.size, 0),
      downloadedFiles: doneCount,
      pendingFiles: queue.length,
      corruptFiles: 0,
      storedBytes,
      percent: computePercent(doneCount, files.length),
      statusMessage: queue.length
        ? `Descargando ${queue.length} recurso(s) pendiente(s) por bloques con verificación…`
        : 'Todos los archivos ya están presentes. Ejecutando verificación final…'
    });

    const failed = [];
    const newRecords = [];
    let cursor = 0;

    async function flushBatchMeta() {
      if (newRecords.length) {
        const chunk = newRecords.splice(0, newRecords.length);
        await idbPutMany(STORE_FILES, chunk);
      }
    }

    async function worker() {
      while (cursor < queue.length) {
        if (signal.aborted) return;
        const entry = queue[cursor++];
        const url = resolveAssetUrl(entry.path);

        try {
          const res = await fetchWithRetry(url, signal, MAX_RETRIES);
          const buf = await res.clone().arrayBuffer();
          const encoding = res.headers?.get('Content-Encoding') || '';
          const check = await isValidCachedPayload(entry, buf, encoding);
          if (!check.ok) {
            throw new Error(`Integridad inválida (${check.reason})`);
          }

          const targetCache = entry.tier === 'shell' && shellCache ? shellCache : corpusCache;
          await targetCache.put(url, res);

          doneCount++;
          storedBytes += check.storedBytes || entry.size;
          newRecords.push({
            path: entry.path,
            size: entry.size,
            sha256: entry.sha256,
            storedBytes: check.storedBytes || entry.size,
            serverCompressed: Boolean(check.encoded),
            verifiedAt: Date.now(),
            inventoryVersion: inventory.version
          });

          if (newRecords.length >= 8) {
            await flushBatchMeta();
          }

          patch({
            downloadedFiles: doneCount,
            pendingFiles: files.length - doneCount,
            storedBytes,
            percent: computePercent(doneCount, files.length),
            currentFile: entry.path
          });
        } catch (err) {
          if (err?.name === 'AbortError' || signal.aborted) return;
          failed.push({ path: entry.path, reason: err?.message || 'Error de descarga' });
        }
      }
    }

    const workerCount = Math.min(DOWNLOAD_CONCURRENCY, Math.max(1, queue.length));
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    await flushBatchMeta();

    if (signal.aborted) {
      await idbPut(STORE_META, { key: 'interrupted', value: true });
      await refreshStorageEstimate();
      patch({
        status: 'paused',
        currentFile: '',
        isReady: false,
        pendingFiles: files.length - doneCount,
        statusMessage: `Descarga pausada (${doneCount}/${files.length}). Pulsa «DESCARGAR TODOS LOS RECURSOS» para continuar desde aquí.`
      });
      return getOfflineState();
    }

    await idbPut(STORE_META, { key: 'interrupted', value: failed.length > 0 });
    await idbPut(STORE_META, { key: 'lastUpdatedAt', value: Date.now() });

    abortController = null;

    if (failed.length > 0) {
      await refreshStorageEstimate();
      patch({
        status: 'incomplete',
        currentFile: '',
        isReady: false,
        pendingFiles: failed.length,
        errorMessage: `No se pudieron descargar ${failed.length} archivo(s). Comprueba tu conexión y reintenta.`,
        statusMessage: `Descarga incompleta: ${doneCount}/${files.length} guardados. Reintenta para completar los ${failed.length} restantes.`,
        missingSample: failed.slice(0, 8).map((f) => f.path)
      });
      return getOfflineState();
    }

    // Verificación real final de todos los recursos en Cache Storage
    return await verifyOfflineResources({ silent: false });
  } catch (err) {
    abortController = null;
    if (err?.name === 'AbortError') {
      patch({
        status: 'paused',
        currentFile: '',
        isReady: false,
        statusMessage: 'Descarga pausada. Puedes reanudarla en cualquier momento.'
      });
      return getOfflineState();
    }
    patch({
      status: 'error',
      currentFile: '',
      isReady: false,
      errorMessage: err?.message || 'Error inesperado durante la descarga offline.',
      statusMessage: 'La descarga no pudo completarse.'
    });
    return getOfflineState();
  } finally {
    abortController = null;
  }
}

export async function updateOfflineContent() {
  if (!navigator.onLine) {
    patch({
      online: false,
      errorMessage: 'Necesitas conexión a Internet para comprobar o descargar actualizaciones.',
      statusMessage: offlineState.isReady
        ? 'Sin conexión: se mantiene intacta la versión offline actual.'
        : 'Sin conexión para actualizar.'
    });
    return getOfflineState();
  }

  if (abortController) return getOfflineState();

  patch({
    status: 'updating',
    errorMessage: null,
    statusMessage: 'Comprobando nuevas versiones del contenido y del Service Worker…'
  });

  try {
    // 1. Buscar actualización segura del Service Worker en segundo plano
    let swReg = null;
    if (offlineState.swSupported) {
      swReg = await navigator.serviceWorker.getRegistration();
      if (swReg) {
        await swReg.update().catch(() => {});
      }
      await refreshSwStatus();
    }

    // 2. Comparar inventario remoto con el local
    const prevSaved = await idbGet(STORE_META, 'inventory');
    const prevInventory = prevSaved?.value || null;
    const remoteInventory = await fetchInventory({ preferNetwork: true });
    const prevMap = new Map((prevInventory?.files || []).map((f) => [f.path, f.sha256]));

    const changedOrNew = (remoteInventory.files || []).filter(
      (f) => prevMap.get(f.path) !== f.sha256
    );
    const nextPaths = new Set((remoteInventory.files || []).map((f) => f.path));
    const obsoletePaths = (prevInventory?.files || [])
      .filter((f) => !nextPaths.has(f.path))
      .map((f) => f.path);

    // 3. Descargar únicamente archivos nuevos o modificados (nunca borrar datos previos antes de validar)
    patch({
      remoteVersion: remoteInventory.version,
      updateAvailable: changedOrNew.length > 0 || Boolean(swReg?.waiting)
    });

    const result = await downloadAllOfflineResources({ forceCheckRemote: true });

    // 4. Solo si la actualización y verificación quedaron 100% listas, limpiar archivos obsoletos del corpus
    if (result.isReady && obsoletePaths.length > 0 && typeof caches !== 'undefined') {
      const corpus = await caches.open(CORPUS_CACHE);
      for (const rel of obsoletePaths) {
        await corpus.delete(resolveAssetUrl(rel), { ignoreSearch: true });
        await idbDelete(STORE_FILES, rel);
      }
    }

    if (result.isReady) {
      const now = Date.now();
      await idbPut(STORE_META, { key: 'lastUpdatedAt', value: now });
      patch({
        lastUpdatedAt: now,
        updateAvailable: Boolean(offlineState.swUpdateReady),
        statusMessage: changedOrNew.length
          ? `Contenido actualizado (${changedOrNew.length} archivo(s) nuevos o modificados) y verificado para uso offline. Tus notas no fueron modificadas.`
          : 'Ya tienes la última versión verificada y lista para uso offline.'
      });
    }

    return getOfflineState();
  } catch (err) {
    // Nunca borramos ni dañamos la versión previa que ya funcionaba
    patch({
      status: offlineState.isReady ? 'ready' : 'error',
      errorMessage: err?.message || 'No se pudo comprobar la actualización.',
      statusMessage: offlineState.isReady
        ? 'La actualización no se completó; tu copia offline actual sigue intacta.'
        : 'No se pudo actualizar el contenido offline.'
    });
    return getOfflineState();
  }
}

export function triggerInstallPrompt() {
  if (!deferredInstallPrompt) return Promise.resolve(false);
  return deferredInstallPrompt.prompt()
    .then(() => deferredInstallPrompt.userChoice)
    .then((choice) => {
      deferredInstallPrompt = null;
      patch({
        canPromptInstall: false,
        isStandalone: choice?.outcome === 'accepted' ? true : offlineState.isStandalone
      });
      return choice?.outcome === 'accepted';
    })
    .catch(() => {
      deferredInstallPrompt = null;
      patch({ canPromptInstall: false });
      return false;
    });
}

export async function initOfflinePwa({ onInstallReady, onConnectivityChange } = {}) {
  if (initialized) return getOfflineState();
  initialized = true;

  const platform = detectPlatform();
  offlineState.isStandalone = platform.isStandalone;
  offlineState.isIOSOrIPadOS = platform.isIOSOrIPadOS;
  offlineState.online = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      patch({ online: true });
      onConnectivityChange?.(true);
    });
    window.addEventListener('offline', () => {
      patch({ online: false });
      onConnectivityChange?.(false);
    });
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      patch({ canPromptInstall: true });
      onInstallReady?.(true);
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      patch({ canPromptInstall: false, isStandalone: true });
      onInstallReady?.(false);
    });
  }

  // Cargar snapshot rápido guardado en IndexedDB sin bloquear el arranque
  try {
    await refreshSwStatus();
    await refreshStorageEstimate();
    const savedInv = await idbGet(STORE_META, 'inventory');
    const savedFiles = await idbGetAll(STORE_FILES);
    const lastVerified = await idbGet(STORE_META, 'lastVerifiedAt');
    const lastUpdated = await idbGet(STORE_META, 'lastUpdatedAt');
    const interrupted = await idbGet(STORE_META, 'interrupted');

    if (savedInv?.value?.files?.length) {
      const inv = savedInv.value;
      const totalFiles = inv.files.length;
      const totalBytes = inv.totalBytes || inv.files.reduce((s, f) => s + f.size, 0);
      const validSet = new Map(savedFiles.map((f) => [f.path, f]));
      let done = 0;
      let storedBytes = 0;
      for (const entry of inv.files) {
        const hit = validSet.get(entry.path);
        if (hit && hit.sha256 === entry.sha256) {
          done++;
          storedBytes += hit.storedBytes || entry.size;
        }
      }
      const pending = totalFiles - done;
      offlineState.inventoryVersion = inv.version;
      offlineState.shellVersion = inv.shellVersion;
      offlineState.totalFiles = totalFiles;
      offlineState.totalBytes = totalBytes;
      offlineState.downloadedFiles = done;
      offlineState.pendingFiles = pending;
      offlineState.storedBytes = storedBytes;
      offlineState.percent = computePercent(done, totalFiles);
      offlineState.lastVerifiedAt = lastVerified?.value || null;
      offlineState.lastUpdatedAt = lastUpdated?.value || null;

      if (pending === 0 && done > 0 && lastVerified?.value) {
        // Comprobación ligera silenciosa en segundo plano para detectar si iPadOS desalojó el caché
        verifyOfflineResources({ silent: true }).catch(() => {});
      } else if (interrupted?.value) {
        offlineState.status = 'paused';
        offlineState.statusMessage = `Descarga anterior interrumpida (${done}/${totalFiles}). Pulsa «DESCARGAR TODOS LOS RECURSOS» para reanudar.`;
      } else if (done > 0) {
        offlineState.status = 'incomplete';
        offlineState.statusMessage = buildStatusSummary({ isReady: false, downloadedFiles: done, totalFiles, pendingFiles: pending, corruptFiles: 0 });
      }
    } else if (typeof caches !== 'undefined') {
      // Aún no hay descarga manual registrada: leer el inventario local (sin descargar todo automáticamente)
      const inv = await fetchInventory({ preferNetwork: false }).catch(() => null);
      if (inv?.files?.length) {
        offlineState.inventoryVersion = inv.version;
        offlineState.shellVersion = inv.shellVersion;
        offlineState.totalFiles = inv.files.length;
        offlineState.totalBytes = inv.totalBytes || 0;
        offlineState.pendingFiles = inv.files.length;
      }
    }
  } catch {
    // no bloquear el arranque
  }

  emit();
  return getOfflineState();
}
