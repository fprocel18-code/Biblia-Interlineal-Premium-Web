/**
 * Adaptador exclusivamente de LECTURA hacia los motores y datos existentes
 * de Biblia Interlineal Premium. NO modifica ningún archivo original.
 */
import { analyzeVerseExpert } from '../../js/grammar-engine/core/grammar-engine.js';
import { buildVerseWordDataList } from '../../js/ccat-parser.js';
import { GREEK_RULES } from '../../js/grammar-engine/greek/greek-rules-kb.js';
import { HEBREW_RULES } from '../../js/grammar-engine/hebrew/hebrew-rules-kb.js';
import { normalizeGreekWord, normalizeHebrewWord } from '../../js/grammar-engine/core/normalization-engine.js';
import { EXPLANATION_LEVELS, HYPOTHESIS_STATUS } from '../../js/grammar-engine/core/constants.js';

const DEFAULT_DATA_BASE = '../data/';

/**
 * Carga un archivo JSON o .json.gz desde data/ en navegador (sin red externa).
 * Si el entorno es Capacitor nativo, usa la misma convención .json.bin de solo lectura.
 */
export async function fetchLocalData(relPath, dataBase = DEFAULT_DATA_BASE) {
  const isNative = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
  const effectivePath = isNative && relPath.endsWith('.json.gz')
    ? `${relPath.slice(0, -3)}.bin`
    : relPath;
  const res = await fetch(`${dataBase}${effectivePath}`);
  if (!res.ok) {
    throw new Error(`Recurso local no disponible: ${effectivePath} (HTTP ${res.status})`);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('El navegador no soporta DecompressionStream para archivos .json.gz.');
    }
    const ds = new DecompressionStream('gzip');
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text();
    return JSON.parse(text);
  }
  return JSON.parse(new TextDecoder('utf-8').decode(bytes));
}

export function buildMaculaLookupMap(rawMaculaJson) {
  const out = new Map();
  if (!rawMaculaJson || typeof rawMaculaJson !== 'object') return out;
  for (const [cv, arr] of Object.entries(rawMaculaJson)) {
    if (!Array.isArray(arr)) continue;
    out.set(cv, arr.map((t) => ({
      normalizedWord: t[0] || '',
      role: t[1] || '',
      frame: t[2] || '',
      louwNida: t[3] || '',
      subjRef: t[4] || ''
    })));
  }
  return out;
}

export function matchMaculaTokens(bookAnnotations, chapterKey, verseKey, words) {
  const verseItems = bookAnnotations?.get(`${chapterKey}:${verseKey}`);
  if (!verseItems || !verseItems.length || !words.length) return new Map();
  const result = new Map();
  let cursor = 0;
  for (const word of words) {
    const wNorm = normalizeGreekWord(word.greekForm).normalizedKey;
    const limit = Math.min(verseItems.length, cursor + 4);
    for (let i = cursor; i < limit; i++) {
      const mNorm = String(verseItems[i].normalizedWord || '').replace(/ς/g, 'σ');
      if (mNorm === wNorm) {
        result.set(word.id, verseItems[i]);
        cursor = i + 1;
        break;
      }
    }
  }
  return result;
}

export function extractWordsForVerse(book, chapterKey, verseKey) {
  if (!book || !Array.isArray(book.chapters)) return [];
  const ch = book.chapters.find((c) => String(c.c) === String(chapterKey));
  if (!ch || !Array.isArray(ch.vs)) return [];
  const vs = ch.vs.find((v) => String(v.v) === String(verseKey));
  if (!vs) return [];
  return buildVerseWordDataList({
    verse: vs,
    book,
    chapterKey: ch.c,
    verseKey: vs.v
  });
}

export function getNeighborVerses(book, chapterKey, verseKey, radius = 1) {
  if (!book || !Array.isArray(book.chapters)) return { prev: [], next: [] };
  const flat = [];
  for (const ch of book.chapters) {
    for (const vs of ch.vs || []) {
      flat.push({ chapterKey: ch.c, verseKey: vs.v, verse: vs });
    }
  }
  const idx = flat.findIndex((x) => String(x.chapterKey) === String(chapterKey) && String(x.verseKey) === String(verseKey));
  if (idx < 0) return { prev: [], next: [] };
  const prev = flat.slice(Math.max(0, idx - radius), idx).map((item) => ({
    chapterKey: item.chapterKey,
    verseKey: item.verseKey,
    ref: `${book.nameEs || book.id} ${item.chapterKey}:${item.verseKey}`,
    text: (item.verse.w || []).map((w) => w.f).join(' '),
    words: buildVerseWordDataList({ verse: item.verse, book, chapterKey: item.chapterKey, verseKey: item.verseKey })
  }));
  const next = flat.slice(idx + 1, Math.min(flat.length, idx + 1 + radius)).map((item) => ({
    chapterKey: item.chapterKey,
    verseKey: item.verseKey,
    ref: `${book.nameEs || book.id} ${item.chapterKey}:${item.verseKey}`,
    text: (item.verse.w || []).map((w) => w.f).join(' '),
    words: buildVerseWordDataList({ verse: item.verse, book, chapterKey: item.chapterKey, verseKey: item.verseKey })
  }));
  return { prev, next };
}

/**
 * Ejecuta el motor gramatical experto existente en modo solo lectura.
 */
export function runExistingExpertEngine(words, options = {}) {
  return analyzeVerseExpert(words, {
    verseId: options.verseId || 'extension',
    maculaMap: options.maculaMap || new Map(),
    useCache: options.useCache !== false
  });
}

export function getExistingExpertRules() {
  return {
    greek: GREEK_RULES.map((r) => ({ ...r, origin: 'greek-rules-kb.js' })),
    hebrew: HEBREW_RULES.map((r) => ({ ...r, origin: 'hebrew-rules-kb.js' }))
  };
}

export function normalizeTokenForLanguage(form, language) {
  return language === 'hebrew'
    ? normalizeHebrewWord(form).consonantal
    : normalizeGreekWord(form).normalizedKey;
}

export function resolveParallelVerseRow(parallelBook, chapterKey, verseKey) {
  if (!parallelBook || !parallelBook.chapters) return [];
  const row = parallelBook.chapters?.[String(chapterKey)]?.[String(verseKey)] || null;
  const list = (parallelBook.versions || []).map((ver, idx) => {
    const cell = row ? row[idx] : null;
    const text = Array.isArray(cell) ? cell[0] : (cell || null);
    return { id: ver.id, abbr: ver.abbr, title: ver.title, text };
  });
  const rank = { TNM1987: 0, TNM2019: 1 };
  list.sort((a, b) => (rank[a.id] ?? 99) - (rank[b.id] ?? 99));
  return list;
}

export { EXPLANATION_LEVELS, HYPOTHESIS_STATUS };
