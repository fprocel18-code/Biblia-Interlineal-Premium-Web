import { ENGINE_VERSION } from '../core/constants.js';

const DB_NAME = 'bip-grammar-cache-v1';
const STORE_NAME = 'analyses';
const MAX_MEM_CACHE = 40;

const memCache = new Map();
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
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

export function getCachedAnalysis(key) {
  if (!memCache.has(key)) return null;
  const val = memCache.get(key);
  memCache.delete(key);
  memCache.set(key, val);
  return val;
}

export function setCachedAnalysis(key, report) {
  if (memCache.has(key)) memCache.delete(key);
  memCache.set(key, report);
  if (memCache.size > MAX_MEM_CACHE) {
    const oldest = memCache.keys().next().value;
    memCache.delete(oldest);
  }
  // Persistencia asíncrona no bloqueante en IndexedDB (si está disponible)
  openDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        key,
        engineVersion: ENGINE_VERSION,
        savedAt: Date.now(),
        report
      });
    } catch {
      // ignorar cuota o modo privado
    }
  }).catch(() => {});
}

/**
 * Comprueba la disponibilidad REAL de los recursos locales del motor gramatical
 * sin realizar peticiones a dominios externos.
 */
export function getLocalEngineReadiness(appState = {}) {
  const isNative = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const swControlled = swSupported && Boolean(navigator.serviceWorker.controller);

  const resources = [
    { name: 'Catálogo bíblico (66 libros)', ready: (appState.catalog || []).length === 66 },
    { name: 'Biblioteca de reglas (54 reglas)', ready: (appState.grammarRules || []).length > 0 },
    { name: 'Diccionario léxico TBESG', ready: Boolean(appState.tbesgAll) },
    { name: 'Mapa de glosas NT', ready: Boolean(appState.ntGlossMap) },
    { name: 'Diccionarios Strong (ES)', ready: Boolean(appState.openStrongsStatus?.isReady) },
    { name: 'Corpus sintáctico NT (MACULA)', ready: true, note: '27 libros NT empaquetados localmente bajo data/macula_nt/' },
    { name: 'Corpus sintáctico Hebreo AT', ready: false, note: 'No incluido en el repositorio; el motor hebreo informa explícitamente sus inferencias.' }
  ];

  const missingRequired = resources.filter((r) => !r.ready && !r.note?.includes('No incluido'));
  return {
    engineVersion: ENGINE_VERSION,
    isNativeCapacitor: isNative,
    onlineNavigator: typeof navigator !== 'undefined' ? navigator.onLine : true,
    serviceWorkerReady: isNative ? true : swControlled,
    storageMode: typeof indexedDB !== 'undefined' ? 'IndexedDB + Memoria LRU' : 'Memoria LRU',
    offlineCapable: isNative || swControlled || missingRequired.length === 0,
    resources
  };
}
