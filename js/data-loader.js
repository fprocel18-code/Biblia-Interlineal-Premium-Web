import {
  buildBookOccurrenceIndex,
  stripGreekDiacritics,
  ccatMorphToTagntCandidates
} from './ccat-parser.js';

const DATA_BASE = 'data/';
const MAX_BOOK_CACHE = 8;
const MAX_SHARD_CACHE = 12;

const singletons = new Map();
const inFlight = new Map();
const bookCache = new Map();
const bookOccCache = new Map();
const maculaCache = new Map();
const tflsjCache = new Map();
const concCache = new Map();
const parallelVerseCache = new Map();

function lruGet(map, key) {
  if (!map.has(key)) return undefined;
  const val = map.get(key);
  map.delete(key);
  map.set(key, val);
  return val;
}

function lruSet(map, key, val, limit) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  if (map.size > limit) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
}

export async function fetchJsonOrGz(relPath, fetchInit = undefined) {
  const isNativeCapacitor = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
  const effectivePath = isNativeCapacitor && relPath.endsWith('.json.gz')
    ? `${relPath.slice(0, -3)}.bin`
    : relPath;
  const url = DATA_BASE + effectivePath;
  const res = await fetch(url, fetchInit);
  if (!res.ok) {
    throw new Error(`No se pudo cargar ${effectivePath} (${res.status})`);
  }
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Tu navegador no soporta DecompressionStream para archivos .json.gz.');
    }
    const ds = new DecompressionStream('gzip');
    const decompressedStream = new Blob([bytes]).stream().pipeThrough(ds);
    const text = await new Response(decompressedStream).text();
    return JSON.parse(text);
  }
  const text = new TextDecoder('utf-8').decode(bytes);
  return JSON.parse(text);
}

function loadSingleton(key, relPath, fetchInit = undefined) {
  if (singletons.has(key)) return Promise.resolve(singletons.get(key));
  if (inFlight.has(key)) return inFlight.get(key);
  const p = fetchJsonOrGz(relPath, fetchInit)
    .then((data) => {
      singletons.set(key, data);
      inFlight.delete(key);
      return data;
    })
    .catch((err) => {
      inFlight.delete(key);
      throw err;
    });
  inFlight.set(key, p);
  return p;
}

export const loadCatalog = () => loadSingleton('catalog', 'bible_catalog.json');
export const loadBatch1 = () => loadSingleton('batch1', 'genesis_1_1_5.json');
export const loadTbesgAll = () => loadSingleton('tbesg', 'tbesg_all.json');
export const loadNtGlossMap = () => loadSingleton('ntGloss', 'nt_gloss_map.json');
export const loadNtLxxBridge = () => loadSingleton('ntLxxBridge', 'nt_lxx_bridge.json.gz');
export const loadLemmaIndex = () => loadSingleton('lemmaIndex', 'lemma_index.json');
export const loadHebrewLemmaIndex = () => loadSingleton('hebrewLemmaIndex', 'hebrew_lemma_index.json.gz');
export const loadGrammarRules = () => loadSingleton('grammarRules', 'greek_grammar_rules.json');
export const loadTegmcMap = () => loadSingleton('tegmcMap', 'stepbible_tegmc.json');
export const loadMaculaIndex = () => loadSingleton('maculaIndex', 'macula/index.json?v=66', { cache: 'no-store' });

export async function lookupTegmc(morphCode) {
  const code = String(morphCode || '').trim();
  if (!code) return null;
  const map = await loadTegmcMap().catch(() => ({}));
  if (map[code]) return map[code];
  if (code.includes('=')) {
    const rightPart = code.slice(code.lastIndexOf('=') + 1).trim();
    if (map[rightPart]) return map[rightPart];
  }
  for (const cand of ccatMorphToTagntCandidates(code)) {
    if (map[cand]) return map[cand];
  }
  return null;
}

function hasWitness(w, witness) {
  const raw = w.wit && String(w.wit).trim();
  if (!raw) {
    const ed = String(w.ed || '').toUpperCase();
    if (witness === 'NA28') return ed.includes('N');
    if (witness === 'TR') return ed.includes('K');
    return true;
  }
  const tokens = raw.split(/[+«»\s]+/);
  return tokens.includes(witness);
}

function applyWitnessFilter(book, witness) {
  const chapters = (book.chapters || [])
    .map((ch) => {
      const vs = (ch.vs || [])
        .map((v) => ({ ...v, w: (v.w || []).filter((w) => hasWitness(w, witness)) }))
        .filter((v) => v.w.length > 0);
      return { ...ch, vs };
    })
    .filter((ch) => ch.vs.length > 0);
  return { ...book, chapters };
}

export async function loadBook(bookId, ntFilterMode = 'HGIB', otEdition = 'LXX') {
  const isOt = bookId.startsWith('lxx_');
  const editionKey = isOt ? otEdition : ntFilterMode;
  const cacheKey = `${bookId}-${editionKey}`;
  const cached = lruGet(bookCache, cacheKey);
  if (cached) return cached;

  const flightKey = `book:${cacheKey}`;
  if (inFlight.has(flightKey)) return inFlight.get(flightKey);

  const promise = (async () => {
    let book;
    if (isOt && otEdition === 'HEBREW') {
      book = await fetchJsonOrGz(`hebrew_books/${bookId}.json.gz`);
    } else if (!isOt && ntFilterMode === 'HGIB') {
      book = await fetchJsonOrGz(`nt_hgib_books/${bookId}.json.gz`);
    } else {
      const rawBook = await fetchJsonOrGz(`books/${bookId}.json`);
      if (rawBook.testament === 'NT') {
        if (ntFilterMode === 'NA28') book = applyWitnessFilter(rawBook, 'NA28');
        else if (ntFilterMode === 'TR') book = applyWitnessFilter(rawBook, 'TR');
        else book = rawBook;
      } else {
        book = rawBook;
      }
    }
    lruSet(bookCache, cacheKey, book, MAX_BOOK_CACHE);
    inFlight.delete(flightKey);
    return book;
  })().catch((err) => {
    inFlight.delete(flightKey);
    throw err;
  });

  inFlight.set(flightKey, promise);
  return promise;
}

export function getOrBuildBookOccurrences(book) {
  if (!book) return new Map();
  const countSum = (book.chapters || []).reduce((acc, ch) => acc + (ch.vs || []).reduce((a, v) => a + (v.w || []).length, 0), 0);
  const key = `${book.id}-${book.testament}-${(book.chapters || []).length}-${countSum}`;
  const cached = lruGet(bookOccCache, key);
  if (cached) return cached;
  const built = buildBookOccurrenceIndex(book);
  lruSet(bookOccCache, key, built, MAX_BOOK_CACHE);
  return built;
}

export async function loadMaculaBookAnnotations(bookId) {
  if (!bookId.startsWith('nt_')) return new Map();
  const cached = lruGet(maculaCache, bookId);
  if (cached) return cached;
  try {
    const json = await fetchJsonOrGz(`macula_nt/${bookId}.json.gz`);
    const out = new Map();
    for (const [cv, arr] of Object.entries(json || {})) {
      if (!Array.isArray(arr)) continue;
      out.set(
        cv,
        arr.map((t) => ({
          normalizedWord: t[0] || '',
          role: t[1] || '',
          frame: t[2] || '',
          louwNida: t[3] || '',
          subjRef: t[4] || ''
        }))
      );
    }
    lruSet(maculaCache, bookId, out, 6);
    return out;
  } catch {
    return new Map();
  }
}

export function matchMaculaForVerse(bookAnnotations, chapterKey, verseKey, words) {
  const verseItems = bookAnnotations?.get(`${chapterKey}:${verseKey}`);
  if (!verseItems || !verseItems.length || !words.length) return new Map();
  const result = new Map();
  let maculaCursor = 0;
  for (const word of words) {
    const wNorm = stripGreekDiacritics(word.greekForm)
      .replace(/ς/g, 'σ')
      .replace(/^[·.,;¶[\]()ʼ'" ]+|[·.,;¶[\]()ʼ'" ]+$/g, '');
    let matchedIdx = -1;
    const limit = Math.min(verseItems.length, maculaCursor + 4);
    for (let i = maculaCursor; i < limit; i++) {
      const mNorm = (verseItems[i].normalizedWord || '').replace(/ς/g, 'σ');
      if (mNorm === wNorm) {
        matchedIdx = i;
        break;
      }
    }
    if (matchedIdx >= 0) {
      result.set(word.id, verseItems[matchedIdx]);
      maculaCursor = matchedIdx + 1;
    }
  }
  return result;
}

export async function loadTflsjShard(shardId) {
  const cached = lruGet(tflsjCache, shardId);
  if (cached) return cached;
  const shard = await fetchJsonOrGz(`tflsj/shard_${shardId}.json`);
  lruSet(tflsjCache, shardId, shard, MAX_SHARD_CACHE);
  return shard;
}

async function loadConcordanceShard(relPath) {
  const cached = lruGet(concCache, relPath);
  if (cached) return cached;
  const shard = await fetchJsonOrGz(relPath);
  lruSet(concCache, relPath, shard, MAX_SHARD_CACHE);
  return shard;
}

export function normalizeConcordanceCode(raw) {
  if (!raw) return null;
  const m = /^([GH])0*(\d+)/i.exec(String(raw).trim().toUpperCase());
  if (!m) return null;
  const num = parseInt(m[2], 10);
  if (Number.isNaN(num)) return null;
  return `${m[1]}${num}`;
}

export async function loadWordConcordance(word, catalog) {
  if (!catalog || !catalog.length) return null;
  const isHebrew = word.corpusSource === 'HEB';
  const dir = isHebrew ? 'concordance_hebrew' : 'concordance_greek';
  const canonicalCode = normalizeConcordanceCode(word.strongsId);

  let rawRefs = null;
  if (canonicalCode) {
    const num = parseInt(canonicalCode.slice(1), 10);
    if (!Number.isNaN(num)) {
      const shard = await loadConcordanceShard(`${dir}/shard_${num % 20}.json`).catch(() => ({}));
      rawRefs = shard[canonicalCode] || null;
    }
    if (!rawRefs && word.lemma && word.lemma.trim()) {
      const uncoded = await loadConcordanceShard(`${dir}/uncoded.json`).catch(() => ({}));
      rawRefs = uncoded[word.lemma.trim()] || null;
    }
  } else if (word.lemma && word.lemma.trim()) {
    const uncoded = await loadConcordanceShard(`${dir}/uncoded.json`).catch(() => ({}));
    rawRefs = uncoded[word.lemma.trim()] || null;
  }

  const head = word.lemma || word.greekForm || '';
  const codeSuffix = canonicalCode
    ? ` · ${canonicalCode}`
    : (word.strongsId && word.strongsId !== 'sin dato' ? ` · ${word.strongsId}` : '');
  const queryLabel = `${head}${codeSuffix}`;

  if (!rawRefs || !rawRefs.length) {
    return {
      wordId: word.id,
      queryLabel,
      isHebrew,
      otVerseCount: 0,
      ntVerseCount: 0,
      bookCounts: [],
      references: []
    };
  }

  const refs = [];
  const countsByBookIdx = new Map();
  let otCount = 0;
  let ntCount = 0;

  for (const compact of rawRefs) {
    const parts = String(compact).split('|');
    if (parts.length < 3) continue;
    const bIdx = parseInt(parts[0], 10);
    const meta = catalog[bIdx];
    if (!meta) continue;
    const ch = parts[1];
    const vs = parts[2];
    const sp = parts[3];
    const baseRef = `${ch}:${vs}`;
    const refDisplay = sp && sp !== baseRef ? `${sp} (${isHebrew ? 'TM' : 'LXX'} ${baseRef})` : baseRef;
    const testament = meta.testament === 'NT' ? 'NT' : (isHebrew ? 'HEB' : 'LXX');
    refs.push({
      bookId: meta.id,
      bookNameEs: meta.nameEs,
      testament,
      chapterKey: ch,
      verseKey: vs,
      refDisplay
    });
    countsByBookIdx.set(bIdx, (countsByBookIdx.get(bIdx) || 0) + 1);
    if (testament === 'NT') ntCount++;
    else otCount++;
  }

  const bookCounts = [...countsByBookIdx.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([idx, count]) => [catalog[idx], count])
    .filter(([meta]) => Boolean(meta));

  return {
    wordId: word.id,
    queryLabel,
    isHebrew,
    otVerseCount: otCount,
    ntVerseCount: ntCount,
    bookCounts,
    references: refs
  };
}

function resolveVerseCandidates(chapter, verse, sp) {
  const candidates = [];
  const addCandidate = (c, v) => {
    if (!c || !v) return;
    candidates.push([c, v]);
    const numMatch = /^(\d+)[a-z]+$/i.exec(String(v).trim());
    if (numMatch) {
      candidates.push([c, numMatch[1]]);
    }
  };

  if (sp) {
    const spMatch = /^(\d+):(.+)$/.exec(String(sp).trim());
    if (spMatch) {
      addCandidate(spMatch[1], spMatch[2]);
    }
  }
  addCandidate(String(chapter || '').trim(), String(verse || '').trim());
  return candidates;
}

export async function loadParallelBook(bookId) {
  const cleanBook = String(bookId || '').trim();
  if (!cleanBook) return null;

  const cached = lruGet(parallelVerseCache, cleanBook);
  if (cached) return cached;

  const flightKey = `parallelBook:${cleanBook}`;
  if (inFlight.has(flightKey)) return inFlight.get(flightKey);

  const promise = fetchJsonOrGz(`parallel_books/${cleanBook}.json.gz`)
    .then((data) => {
      lruSet(parallelVerseCache, cleanBook, data, 6);
      inFlight.delete(flightKey);
      return data;
    })
    .catch((err) => {
      inFlight.delete(flightKey);
      throw err;
    });

  inFlight.set(flightKey, promise);
  return promise;
}

export async function fetchParallelVerseVersions(bookId, chapterKey, verseKey, spRef = '') {
  const cleanBook = String(bookId || '').trim();
  const cleanCh = String(chapterKey || '').trim();
  const cleanVs = String(verseKey || '').trim();
  const cleanSp = String(spRef || '').trim();
  if (!cleanBook || !cleanCh || !cleanVs) return null;

  const bookData = await loadParallelBook(cleanBook);
  if (!bookData) return null;

  const candidates = resolveVerseCandidates(cleanCh, cleanVs, cleanSp);
  let row = null;
  for (const [c, v] of candidates) {
    const hit = bookData.chapters?.[c]?.[v];
    if (hit) {
      row = hit;
      break;
    }
  }

  const versions = (bookData.versions || []).map((ver, idx) => {
    const cell = row ? row[idx] : null;
    const text = Array.isArray(cell) ? cell[0] : (cell || null);
    const span = Array.isArray(cell) ? cell[1] : null;
    return {
      id: ver.id,
      abbr: ver.abbr,
      title: ver.title,
      text,
      span
    };
  });

  const priorityRank = { TNM1987: 0, TNM2019: 1 };
  versions.sort((a, b) => {
    const ra = priorityRank[a.id] ?? 99;
    const rb = priorityRank[b.id] ?? 99;
    return ra - rb;
  });

  return {
    bookId: cleanBook,
    chapter: cleanCh,
    verse: cleanVs,
    versions
  };
}
