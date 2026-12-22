const AI_DB_NAME = 'bip-ai-explanations-v1';
const AI_DB_VERSION = 1;
const AI_STORE = 'explanations';

let dbPromise = null;
const memoryFallback = new Map();

function getBaseHref() {
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL('./', document.baseURI).href;
  }
  if (typeof window !== 'undefined' && window.location?.href) {
    return new URL('./', window.location.href).href;
  }
  return './';
}

function resolveAppUrl(relPath) {
  const clean = String(relPath || '').replace(/^\.\//, '').replace(/^\/+/, '');
  const base = getBaseHref();
  return base === './' ? `./${clean}` : new URL(clean, base).href;
}

function openAiDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(AI_DB_NAME, AI_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AI_STORE)) {
          const store = db.createObjectStore(AI_STORE, { keyPath: 'fullKey' });
          store.createIndex('byBook', 'bookId', { unique: false });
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

async function idbGetBookRecords(bookId) {
  const db = await openAiDb();
  if (!db) {
    const list = [];
    for (const val of memoryFallback.values()) {
      if (val.bookId === bookId) list.push(val);
    }
    return list;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(AI_STORE, 'readonly');
      const idx = tx.objectStore(AI_STORE).index('byBook');
      const req = idx.getAll(bookId);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbPutRecord(record) {
  if (!record || !record.fullKey) return;
  memoryFallback.set(record.fullKey, record);
  const db = await openAiDb();
  if (!db) return;
  await new Promise((resolve) => {
    try {
      const tx = db.transaction(AI_STORE, 'readwrite');
      tx.objectStore(AI_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbGetAllRecords() {
  const db = await openAiDb();
  if (!db) return [...memoryFallback.values()];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(AI_STORE, 'readonly');
      const req = tx.objectStore(AI_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export function getCorpusGroupForSelection(bookId, otEdition = 'LXX') {
  if (String(bookId || '').startsWith('nt_')) return 'NT';
  return otEdition === 'HEBREW' ? 'HEB' : 'LXX';
}

export function resolveVerseAiExplanation(bookEntries, { chapterKey, verseKey, corpusGroup }) {
  if (!bookEntries || typeof bookEntries !== 'object') return null;
  const exactKey = `${corpusGroup}:${chapterKey}:${verseKey}`;
  if (bookEntries[exactKey]?.text) {
    return { ...bookEntries[exactKey], isAlternateEdition: false, storageKey: exactKey };
  }
  if (corpusGroup === 'LXX' || corpusGroup === 'HEB') {
    const altGroup = corpusGroup === 'HEB' ? 'LXX' : 'HEB';
    const altKey = `${altGroup}:${chapterKey}:${verseKey}`;
    if (bookEntries[altKey]?.text) {
      return { ...bookEntries[altKey], isAlternateEdition: true, storageKey: altKey };
    }
  }
  return null;
}

export async function loadBookAiExplanations(bookId) {
  const cleanBook = String(bookId || '').trim();
  if (!cleanBook) return {};

  let staticEntries = {};
  try {
    const res = await fetch(resolveAppUrl(`data/ai_explanations/${cleanBook}.json`), {
      cache: 'no-store'
    });
    if (res.ok) {
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('text/html')) {
        const parsed = await res.json();
        if (parsed?.entries && typeof parsed.entries === 'object') {
          staticEntries = parsed.entries;
        }
      }
    }
  } catch {
    // Libro aún sin archivo estático o modo sin conexión; se fusiona con IndexedDB
  }

  const localRecords = await idbGetBookRecords(cleanBook);
  const merged = { ...staticEntries };
  for (const rec of localRecords) {
    if (rec?.storageKey && rec?.entry?.text) {
      const existing = merged[rec.storageKey];
      const existingTs = existing?.updatedAt ? Date.parse(existing.updatedAt) : 0;
      const localTs = rec.entry.updatedAt ? Date.parse(rec.entry.updatedAt) : 0;
      if (!existing || localTs >= existingTs) {
        merged[rec.storageKey] = rec.entry;
      }
    }
  }
  return merged;
}

export async function saveLocalAiExplanation(bookId, storageKey, entry) {
  if (!bookId || !storageKey || !entry?.text) return;
  await idbPutRecord({
    fullKey: `${bookId}|${storageKey}`,
    bookId,
    storageKey,
    entry
  });
}

export async function fetchAiServiceStatus() {
  try {
    const res = await fetch(resolveAppUrl('api/ai/status'), { cache: 'no-store' });
    const ctype = res.headers.get('content-type') || '';
    if (!res.ok || !ctype.includes('application/json')) {
      return { available: false, staticHost: true };
    }
    return await res.json();
  } catch {
    return { available: false, offline: true };
  }
}

export async function requestAiVerseExplanation({
  bookId,
  chapterKey,
  verseKey,
  otEdition = 'LXX',
  ntMode = 'HGIB',
  force = false,
  signal = undefined
}) {
  const res = await fetch(resolveAppUrl('api/ai/explain-verse'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bookId,
      chapterKey,
      verseKey,
      otEdition,
      ntMode,
      force: Boolean(force)
    }),
    signal
  });

  const ctype = res.headers.get('content-type') || '';
  if (!ctype.includes('application/json')) {
    throw new Error(
      'No hay conexión con el servidor de IA en este entorno. Las explicaciones ya guardadas permanecen disponibles.'
    );
  }

  const data = await res.json();
  if (!res.ok || !data?.ok || !data?.entry) {
    throw new Error(data?.error || `Error del servidor (${res.status})`);
  }

  await saveLocalAiExplanation(bookId, data.key, data.entry);
  return data;
}

export async function exportAllSavedAiExplanationsJson() {
  const records = await idbGetAllRecords();
  const byBook = {};
  for (const r of records) {
    if (!r?.bookId || !r?.storageKey || !r?.entry) continue;
    if (!byBook[r.bookId]) byBook[r.bookId] = {};
    byBook[r.bookId][r.storageKey] = r.entry;
  }
  return JSON.stringify(
    {
      app: 'Biblia Interlineal Premium',
      type: 'ai_grammatical_explanations',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      totalEntries: records.length,
      books: byBook
    },
    null,
    2
  );
}
