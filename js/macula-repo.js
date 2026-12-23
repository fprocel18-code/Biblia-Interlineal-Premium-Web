import { fetchJsonOrGz } from './data-loader.js';
import { stripGreekDiacritics } from './ccat-parser.js';
import { stripHebrewMarks } from './hebrew-morph.js';

const MACULA_IDB_NAME = 'bip-macula-cache-v1';
const MACULA_IDB_VERSION = 1;
const MACULA_STORE_BOOKS = 'books';
const MAX_MEMORY_BOOKS = 4;

let indexPromise = null;
let indexData = null;
let idbPromise = null;
const memoryBookCache = new Map();
const inFlightBooks = new Map();

// Technical label maps (exact descriptive Spanish labels for MACULA codes — never inventing lexical meanings)
export const MACULA_ROLE_LABELS = {
  s: 'Sujeto',
  v: 'Verbo principal / núcleo',
  vc: 'Verbo copulativo',
  p: 'Predicado nominal / atributo',
  o: 'Objeto directo',
  o2: 'Segundo objeto / complemento',
  io: 'Objeto indirecto',
  adv: 'Modificador adverbial',
  aux: 'Auxiliar verbal',
  pp: 'Complemento preposicional'
};

export const MACULA_CLASS_LABELS = {
  noun: 'Sustantivo',
  verb: 'Verbo',
  adj: 'Adjetivo',
  adv: 'Adverbio',
  pron: 'Pronombre',
  prep: 'Preposición',
  conj: 'Conjunción',
  cj: 'Conjunción',
  det: 'Artículo / determinante',
  art: 'Artículo determinado',
  ptcl: 'Partícula',
  part: 'Partícula',
  num: 'Numeral',
  intj: 'Interjección',
  cl: 'Cláusula',
  np: 'Sintagma nominal',
  pp: 'Sintagma preposicional',
  vp: 'Sintagma verbal',
  ap: 'Sintagma adjetival',
  advp: 'Sintagma adverbial',
  cp: 'Sintagma conjuntivo'
};

export const MACULA_FEATURE_LABELS = {
  case: {
    nominative: 'Nominativo',
    genitive: 'Genitivo',
    dative: 'Dativo',
    accusative: 'Acusativo',
    vocative: 'Vocativo'
  },
  gender: {
    masculine: 'Masculino',
    feminine: 'Femenino',
    neuter: 'Neutro',
    both: 'Común / ambos',
    common: 'Común'
  },
  number: {
    singular: 'Singular',
    plural: 'Plural',
    dual: 'Dual'
  },
  person: {
    first: '1.ª persona',
    second: '2.ª persona',
    third: '3.ª persona'
  },
  tense: {
    present: 'Presente',
    imperfect: 'Imperfecto',
    future: 'Futuro',
    aorist: 'Aoristo',
    perfect: 'Perfecto',
    pluperfect: 'Pluscuamperfecto'
  },
  voice: {
    active: 'Activa',
    middle: 'Media',
    passive: 'Pasiva',
    middlepassive: 'Media/pasiva'
  },
  mood: {
    indicative: 'Indicativo',
    subjunctive: 'Subjuntivo',
    imperative: 'Imperativo',
    optative: 'Optativo',
    infinitive: 'Infinitivo',
    participle: 'Participio'
  },
  state: {
    absolute: 'Estado absoluto',
    construct: 'Estado constructo',
    determined: 'Estado determinado'
  },
  stem: {
    qal: 'Qal',
    niphal: 'Niphal',
    piel: 'Piel',
    pual: 'Pual',
    hiphil: 'Hiphil',
    hophal: 'Hophal',
    hithpael: 'Hithpael',
    peal: 'Peal (arameo)',
    pael: 'Pael (arameo)',
    haphel: 'Haphel (arameo)',
    ithpeel: 'Ithpeel (arameo)',
    ithpaal: 'Ithpaal (arameo)',
    aphel: 'Aphel (arameo)'
  },
  degree: {
    comparative: 'Comparativo',
    superlative: 'Superlativo'
  },
  junction: {
    apposition: 'Aposición',
    parataxis: 'Parataxis / coordinación',
    subordination: 'Subordinación'
  },
  clauseType: {
    nominalized: 'Nominalizada',
    relative: 'Relativa',
    verbless: 'Verbless / nominal',
    participial: 'Participial',
    infinitival: 'Infinitival',
    main: 'Principal',
    subordinate: 'Subordinada'
  },
  predication: {
    elided: 'Elidida',
    equative: 'Ecuativa',
    existential: 'Existencial'
  }
};

export function formatMaculaRoleEs(role) {
  const key = String(role || '').trim().toLowerCase();
  return MACULA_ROLE_LABELS[key] || (role ? String(role) : '');
}

export function formatMaculaClassEs(cls) {
  const key = String(cls || '').trim().toLowerCase();
  return MACULA_CLASS_LABELS[key] || (cls ? String(cls) : '');
}

export function formatMaculaFeatureEs(category, value) {
  if (!value) return '';
  const map = MACULA_FEATURE_LABELS[category];
  if (!map) return String(value);
  return map[String(value).trim().toLowerCase()] || String(value);
}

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

function openMaculaIdb() {
  if (idbPromise) return idbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(MACULA_IDB_NAME, MACULA_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MACULA_STORE_BOOKS)) {
          db.createObjectStore(MACULA_STORE_BOOKS, { keyPath: 'cacheKey' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

async function idbGetBook(cacheKey) {
  const db = await openMaculaIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MACULA_STORE_BOOKS, 'readonly');
      const req = tx.objectStore(MACULA_STORE_BOOKS).get(cacheKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutBook(cacheKey, sha256, rawPayload) {
  const db = await openMaculaIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MACULA_STORE_BOOKS, 'readwrite');
      tx.objectStore(MACULA_STORE_BOOKS).put({
        cacheKey,
        sha256: sha256 || null,
        storedAt: Date.now(),
        payload: rawPayload
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function clearMaculaMemoryCache() {
  memoryBookCache.clear();
}

export async function loadMaculaIndex() {
  if (indexData) return indexData;
  if (indexPromise) return indexPromise;
  indexPromise = fetchJsonOrGz('macula/index.json')
    .then((data) => {
      indexData = data;
      indexPromise = null;
      return data;
    })
    .catch(() => {
      indexPromise = null;
      return null;
    });
  return indexPromise;
}

export function getMaculaBookMetaSync(bookId) {
  return indexData?.books?.[bookId] || null;
}

export async function getMaculaBookMeta(bookId) {
  const idx = await loadMaculaIndex();
  return idx?.books?.[bookId] || null;
}

function parseRefChapterVerse(ref) {
  const m = /\s+(\d+):(\d+)$/.exec(String(ref || '').trim());
  if (!m) return null;
  return `${parseInt(m[1], 10)}:${parseInt(m[2], 10)}`;
}

function parseRefWordOrder(ref) {
  const m = /!(\d+)$/.exec(String(ref || '').trim());
  return m ? parseInt(m[1], 10) : 999999;
}

function indexWordAliases(byId, wordObj) {
  const id = wordObj?.attributes?.id;
  if (!id) return;
  byId.set(id, wordObj);
  // Hebrew MACULA frame/subjref/participantref omit the leading 'o' prefix
  if (id.startsWith('o')) {
    byId.set(id.slice(1), wordObj);
  }
}

function normalizeBookPayload(raw, meta) {
  const versesMap = new Map();
  const edition = raw?.edition || meta?.edition || '';
  const language = raw?.language || meta?.language || '';
  const isHebrew = language === 'hbo' || edition === 'WLC';

  for (const v of raw?.verses || []) {
    const cv = parseRefChapterVerse(v.reference);
    if (!cv) continue;

    // Canonical surface order: sort by ref !<tokenNum>, then id
    const sortedWords = [...(v.words || [])].sort((a, b) => {
      const oa = parseRefWordOrder(a?.attributes?.ref);
      const ob = parseRefWordOrder(b?.attributes?.ref);
      if (oa !== ob) return oa - ob;
      return String(a?.attributes?.id || '').localeCompare(String(b?.attributes?.id || ''));
    });

    const byId = new Map();
    for (const w of sortedWords) {
      indexWordAliases(byId, w);
    }

    // Build syntax path & parent-group metadata for every word leaf in the verse
    const syntaxPaths = new Map();
    const walkSyntax = (node, ancestors) => {
      if (!node) return;
      if (node.type === 'word') {
        const wid = node.attributes?.id;
        if (wid) {
          syntaxPaths.set(wid, ancestors);
        }
        return;
      }
      if (node.type === 'group') {
        const attrs = node.attributes || {};
        const groupInfo = {
          class: attrs.class || '',
          classEs: formatMaculaClassEs(attrs.class),
          role: attrs.role || '',
          roleEs: formatMaculaRoleEs(attrs.role),
          rule: attrs.rule || attrs.Rule || '',
          clauseType: attrs.clauseType || attrs.clausetype || '',
          clauseTypeEs: formatMaculaFeatureEs('clauseType', attrs.clauseType || attrs.clausetype),
          junction: attrs.junction || '',
          junctionEs: formatMaculaFeatureEs('junction', attrs.junction),
          predication: attrs.predication || '',
          predicationEs: formatMaculaFeatureEs('predication', attrs.predication),
          articular: attrs.articular === 'true',
          head: attrs.head === 'true',
          nodeId: attrs.nodeId || '',
          type: attrs.type || ''
        };
        const nextAnc = [...ancestors, groupInfo];
        for (const child of node.children || []) {
          walkSyntax(child, nextAnc);
        }
      }
    };
    for (const root of v.syntax || []) {
      walkSyntax(root, []);
    }

    versesMap.set(cv, {
      reference: v.reference,
      book: v.book || meta?.maculaCode || '',
      edition,
      language,
      isHebrew,
      wordCount: sortedWords.length,
      text: v.text || null,
      words: sortedWords,
      syntax: v.syntax || [],
      byId,
      syntaxPaths
    });
  }

  return {
    bookId: meta?.bookId || '',
    maculaCode: raw?.book || meta?.maculaCode || '',
    edition,
    language,
    isHebrew,
    sourceKind: 'FULL_MACULA',
    attribution: isHebrew
      ? 'MACULA Hebrew Linguistic Datasets (WLC)'
      : 'MACULA Greek Linguistic Datasets (Nestle 1904 · CC BY 4.0)',
    verses: versesMap
  };
}

const NT_BOOK_NUMBERS = {
  nt_mat: 40, nt_mrk: 41, nt_luk: 42, nt_jhn: 43, nt_act: 44,
  nt_rom: 45, nt_1co: 46, nt_2co: 47, nt_gal: 48, nt_eph: 49,
  nt_php: 50, nt_col: 51, nt_1th: 52, nt_2th: 53, nt_1ti: 54,
  nt_2ti: 55, nt_tit: 56, nt_phm: 57, nt_heb: 58, nt_jas: 59,
  nt_1pe: 60, nt_2pe: 61, nt_1jn: 62, nt_2jn: 63, nt_3jn: 64,
  nt_jud: 65, nt_rev: 66
};

export function parseMaculaNodeId(nodeId) {
  const m = /^[no]?(\d{2})(\d{3})(\d{3})(\d{3})/.exec(String(nodeId || '').trim());
  if (!m) return null;
  return {
    bookNum: parseInt(m[1], 10),
    chapter: parseInt(m[2], 10),
    verse: parseInt(m[3], 10),
    wordNum: parseInt(m[4], 10)
  };
}

function normalizeSblgntFallback(json, meta) {
  const versesMap = new Map();
  const bookNum = NT_BOOK_NUMBERS[meta?.bookId] || 0;
  for (const [cv, arr] of Object.entries(json || {})) {
    if (!Array.isArray(arr)) continue;
    const [chStr, vsStr] = String(cv).split(':');
    const chNum = parseInt(chStr, 10);
    const vsNum = parseInt(vsStr, 10);
    const words = arr.map((t, idx) => {
      const canonicalId = bookNum && Number.isFinite(chNum) && Number.isFinite(vsNum)
        ? `n${String(bookNum).padStart(2, '0')}${String(chNum).padStart(3, '0')}${String(vsNum).padStart(3, '0')}${String(idx + 1).padStart(3, '0')}`
        : `sbl_${meta.maculaCode}_${cv}_${idx + 1}`;
      return {
        type: 'word',
        text: t[0] || '',
        attributes: {
          id: canonicalId,
          ref: `${meta.maculaCode} ${cv}!${idx + 1}`,
          normalized: t[0] || '',
          role: t[1] || '',
          frame: t[2] || '',
          ln: t[3] || '',
          subjref: t[4] || ''
        }
      };
    });
    const byId = new Map();
    for (const w of words) {
      byId.set(w.attributes.id, w);
    }
    versesMap.set(cv, {
      reference: `${meta.maculaCode} ${cv}`,
      book: meta.maculaCode,
      edition: 'SBLGNT',
      language: 'grc',
      isHebrew: false,
      wordCount: words.length,
      text: null,
      words,
      syntax: [],
      byId,
      syntaxPaths: new Map()
    });
  }
  return {
    bookId: meta?.bookId || '',
    maculaCode: meta?.maculaCode || '',
    edition: 'SBLGNT',
    language: 'grc',
    isHebrew: false,
    sourceKind: 'SBLGNT_FALLBACK',
    attribution: 'MACULA Greek Linguistic Datasets (SBLGNT · CC BY 4.0)',
    verses: versesMap
  };
}

export async function loadMaculaBook(bookId) {
  const cleanId = String(bookId || '').trim();
  if (!cleanId) return null;

  const cached = lruGet(memoryBookCache, cleanId);
  if (cached !== undefined) return cached;

  if (inFlightBooks.has(cleanId)) return inFlightBooks.get(cleanId);

  const task = (async () => {
    const meta = await getMaculaBookMeta(cleanId);
    let result = null;

    if (meta?.available && meta.path) {
      const cacheKey = `${cleanId}:${meta.edition}`;
      let raw = null;
      const stored = await idbGetBook(cacheKey);
      if (stored && stored.payload && (!meta.sha256 || stored.sha256 === meta.sha256)) {
        raw = stored.payload;
      } else {
        raw = await fetchJsonOrGz(meta.path);
        // Save asynchronously to IndexedDB for fast offline reuse across sessions
        idbPutBook(cacheKey, meta.sha256, raw).catch(() => {});
      }
      result = normalizeBookPayload(raw, meta);
    } else if (meta?.fallbackPath) {
      const sbl = await fetchJsonOrGz(meta.fallbackPath);
      result = normalizeSblgntFallback(sbl, meta);
    }

    lruSet(memoryBookCache, cleanId, result, MAX_MEMORY_BOOKS);
    inFlightBooks.delete(cleanId);
    return result;
  })().catch(() => {
    inFlightBooks.delete(cleanId);
    return null;
  });

  inFlightBooks.set(cleanId, task);
  return task;
}

function normalizeTokenForMatch(rawText, isHebrew) {
  if (!rawText) return '';
  if (isHebrew) {
    return stripHebrewMarks(rawText)
      .replace(/[\u05BE\u05C0\u05C3\u05C6.,;:!?()[\]{}"'׳״\s]/g, '');
  }
  return stripGreekDiacritics(rawText)
    .replace(/ς/g, 'σ')
    .replace(/^[·.,;¶[\]()ʼ'"’\s]+|[·.,;¶[\]()ʼ'"’\s]+$/g, '');
}

function resolveIdList(rawIds, verseData, bookData = null, ilByMaculaId = null) {
  if (!rawIds) return [];
  const tokens = String(rawIds).split(/[;\s]+/).filter(Boolean);
  const out = [];
  const seen = new Set();
  for (const tok of tokens) {
    if (seen.has(tok)) continue;
    seen.add(tok);
    const bareTok = tok.replace(/^o/, '');
    const hit = verseData?.byId?.get(tok) || verseData?.byId?.get(bareTok);
    if (hit) {
      const hitId = hit.attributes?.id || tok;
      const ilHit = ilByMaculaId?.get(hitId) || ilByMaculaId?.get(hitId.replace(/^o/, ''));
      out.push({
        id: hitId,
        text: ilHit?.greekForm || hit.text || '',
        glossEs: ilHit?.glossEs || '',
        ref: hit.attributes?.ref || '',
        lemma: ilHit?.lemma || hit.attributes?.lemma || '',
        inVerse: true
      });
      continue;
    }

    // Try resolving cross-verse target within the same loaded book
    const parsed = parseMaculaNodeId(tok);
    let crossHit = null;
    if (parsed && bookData?.verses) {
      const targetVerse = bookData.verses.get(`${parsed.chapter}:${parsed.verse}`);
      if (targetVerse) {
        crossHit = targetVerse.byId?.get(tok) || targetVerse.byId?.get(bareTok) || null;
      }
    }
    if (crossHit) {
      out.push({
        id: crossHit.attributes?.id || tok,
        text: crossHit.text || '',
        glossEs: '',
        ref: crossHit.attributes?.ref || formatMaculaIdAsRef(tok),
        lemma: crossHit.attributes?.lemma || '',
        inVerse: false
      });
    } else {
      out.push({
        id: tok,
        text: '',
        glossEs: '',
        ref: formatMaculaIdAsRef(tok),
        lemma: '',
        inVerse: false
      });
    }
  }
  return out;
}

export function formatMaculaIdAsRef(nodeId) {
  // e.g. n45001019011 -> ch 1, v 19, w 11 | o080010010091 -> ch 1, v 1, w 9
  const parsed = parseMaculaNodeId(nodeId);
  if (!parsed) return String(nodeId || '');
  return `${parsed.chapter}:${parsed.verse}!${parsed.wordNum}`;
}

function parseFrameEntries(frameStr, verseData, bookData = null, ilByMaculaId = null) {
  if (!frameStr) return [];
  const parts = String(frameStr).trim().split(/\s+/).filter(Boolean);
  const out = [];
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const role = part.slice(0, colon);
    const targetsRaw = part.slice(colon + 1);
    const targets = resolveIdList(targetsRaw, verseData, bookData, ilByMaculaId);
    const roleLabelMap = {
      A0: 'Agente / Sujeto (A0)',
      A1: 'Paciente / Objeto (A1)',
      A2: 'Receptor / Destino (A2)',
      A3: 'Origen / Complemento (A3)',
      A4: 'Término (A4)'
    };
    out.push({
      code: role,
      label: roleLabelMap[role] || role,
      targets
    });
  }
  return out;
}

function enrichWordRecord(macWord, verseData, bookData, ilByMaculaId = null) {
  const a = macWord?.attributes || {};
  const id = a.id || '';
  const syntaxPath = verseData?.syntaxPaths?.get(id) || [];
  const nearestRoleGroup = [...syntaxPath].reverse().find((g) => g.role) || null;
  const effectiveRole = a.role || nearestRoleGroup?.role || '';
  const effectiveRoleSource = a.role ? 'direct' : (nearestRoleGroup ? 'group' : null);

  return {
    sourceKind: bookData.sourceKind,
    edition: bookData.edition,
    attribution: bookData.attribution,
    language: bookData.language,
    isHebrew: bookData.isHebrew,
    reference: a.ref || verseData.reference,
    id,
    text: macWord.text || '',
    normalized: a.normalized || a.unicode || macWord.text || '',
    unicode: a.unicode || '',
    lemma: a.lemma || '',
    stronglemma: a.stronglemma || '',
    transliteration: a.transliteration || '',
    strong: a.strong || '',
    strongnumberx: a.strongnumberx || '',
    morph: a.morph || '',
    pos: a.pos || '',
    class: a.class || '',
    classEs: formatMaculaClassEs(a.class || a.pos),
    type: a.type || '',
    case: a.case || '',
    caseEs: formatMaculaFeatureEs('case', a.case),
    gender: a.gender || '',
    genderEs: formatMaculaFeatureEs('gender', a.gender),
    number: a.number || '',
    numberEs: formatMaculaFeatureEs('number', a.number),
    person: a.person || '',
    personEs: formatMaculaFeatureEs('person', a.person),
    tense: a.tense || '',
    tenseEs: formatMaculaFeatureEs('tense', a.tense),
    voice: a.voice || '',
    voiceEs: formatMaculaFeatureEs('voice', a.voice),
    mood: a.mood || '',
    moodEs: formatMaculaFeatureEs('mood', a.mood),
    state: a.state || '',
    stateEs: formatMaculaFeatureEs('state', a.state),
    stem: a.stem || '',
    stemEs: formatMaculaFeatureEs('stem', a.stem),
    degree: a.degree || '',
    degreeEs: formatMaculaFeatureEs('degree', a.degree),
    role: a.role || '',
    roleEs: formatMaculaRoleEs(a.role),
    effectiveRole,
    effectiveRoleEs: formatMaculaRoleEs(effectiveRole),
    effectiveRoleSource,
    louwNida: a.ln || '',
    domain: a.domain || '',
    sdbh: a.sdbh || '',
    lexdomain: a.lexdomain || '',
    coredomain: a.coredomain || '',
    sensenumber: a.sensenumber || '',
    greekParallel: a.greek || '',
    greekStrongParallel: a.greekstrong || '',
    frame: a.frame || '',
    frameEntries: parseFrameEntries(a.frame, verseData, bookData, ilByMaculaId),
    subjRef: a.subjref || '',
    subjTargets: resolveIdList(a.subjref, verseData, bookData, ilByMaculaId),
    referent: a.referent || '',
    referentTargets: resolveIdList(a.referent, verseData, bookData, ilByMaculaId),
    participantRef: a.participantref || '',
    participantTargets: resolveIdList(a.participantref, verseData, bookData, ilByMaculaId),
    junction: a.junction || '',
    junctionEs: formatMaculaFeatureEs('junction', a.junction),
    discontinuous: a.discontinuous === 'true',
    rule: a.rule || '',
    gloss: a.gloss || a.english || a.englishgloss || '',
    syntaxPath,
    // Backward compatibility properties for existing code paths
    normalizedWord: a.normalized || macWord.text || '',
    subjRefRaw: a.subjref || ''
  };
}

export function matchMaculaVerse(bookData, chapterKey, verseKey, words) {
  const cv = `${parseInt(chapterKey, 10) || chapterKey}:${parseInt(verseKey, 10) || verseKey}`;
  const verseData = bookData?.verses?.get(cv) || bookData?.verses?.get(`${chapterKey}:${verseKey}`);
  const wordMap = new Map();

  if (!verseData || !verseData.words?.length) {
    return { wordMap, verseSummary: null };
  }

  const macWords = verseData.words;
  const matchedPairs = [];
  const ilByMaculaId = new Map();
  let cursor = 0;

  if (words && words.length) {
    for (const word of words) {
      const wNorm = normalizeTokenForMatch(word.greekForm, bookData.isHebrew);
      if (!wNorm) continue;

      let matchedIdx = -1;
      const limit = Math.min(macWords.length, cursor + 6);
      for (let i = cursor; i < limit; i++) {
        const candidateText = macWords[i].text || '';
        if (!candidateText) continue; // skip implicit empty-text morphemes in surface matching
        const mNorm = normalizeTokenForMatch(candidateText, bookData.isHebrew);
        if (mNorm === wNorm) {
          matchedIdx = i;
          break;
        }
      }
      // Fallback: check slightly wider window for Hebrew maqaf variations
      if (matchedIdx < 0 && bookData.isHebrew) {
        const wideLimit = Math.min(macWords.length, cursor + 10);
        for (let i = cursor; i < wideLimit; i++) {
          const candidateText = macWords[i].text || '';
          if (!candidateText) continue;
          const mNorm = normalizeTokenForMatch(candidateText, true);
          if (mNorm && (mNorm.includes(wNorm) || wNorm.includes(mNorm))) {
            matchedIdx = i;
            break;
          }
        }
      }

      if (matchedIdx >= 0) {
        const mw = macWords[matchedIdx];
        const mid = mw?.attributes?.id || '';
        if (mid) {
          ilByMaculaId.set(mid, word);
          if (mid.startsWith('o')) ilByMaculaId.set(mid.slice(1), word);
        }
        matchedPairs.push([word.id, mw]);
        cursor = matchedIdx + 1;
      }
    }
  }

  for (const [wordId, mw] of matchedPairs) {
    wordMap.set(wordId, enrichWordRecord(mw, verseData, bookData, ilByMaculaId));
  }

  const verseSummary = buildVerseMaculaSyntaxSummary(verseData, bookData);
  return { wordMap, verseSummary };
}

function collectGroupTokens(node) {
  if (!node) return [];
  if (node.type === 'word') {
    return node.text ? [node.text] : [];
  }
  const out = [];
  for (const child of node.children || []) {
    out.push(...collectGroupTokens(child));
  }
  return out;
}

export function buildVerseMaculaSyntaxSummary(verseData, bookData) {
  if (!verseData) return null;

  const roleBuckets = {
    v: [],
    vc: [],
    s: [],
    p: [],
    o: [],
    o2: [],
    io: [],
    adv: [],
    pp: []
  };
  const posCounts = {};

  for (const w of verseData.words) {
    const a = w.attributes || {};
    const cls = a.class || a.pos || 'other';
    const clsEs = formatMaculaClassEs(cls);
    posCounts[clsEs] = (posCounts[clsEs] || 0) + 1;

    if (a.role && roleBuckets[a.role]) {
      roleBuckets[a.role].push({
        id: a.id || '',
        text: w.text || '',
        lemma: a.lemma || '',
        ref: a.ref || '',
        role: a.role,
        roleEs: formatMaculaRoleEs(a.role)
      });
    }
  }

  // Also collect top-level phrase/clause role annotations from real wg syntax tree
  const clauses = [];
  const walkRoles = (node, depth = 0) => {
    if (!node || node.type !== 'group') return;
    const a = node.attributes || {};
    if (a.role && roleBuckets[a.role] && depth <= 5) {
      const phrase = collectGroupTokens(node).join(' ').trim();
      if (phrase && !roleBuckets[a.role].some((item) => item.text === phrase)) {
        roleBuckets[a.role].push({
          id: a.nodeId || '',
          text: phrase,
          lemma: '',
          ref: '',
          role: a.role,
          roleEs: formatMaculaRoleEs(a.role),
          isGroup: true,
          rule: a.rule || a.Rule || ''
        });
      }
    }
    if (a.class === 'cl') {
      clauses.push({
        clauseType: a.clauseType || a.clausetype || '',
        clauseTypeEs: formatMaculaFeatureEs('clauseType', a.clauseType || a.clausetype),
        rule: a.rule || a.Rule || '',
        role: a.role || '',
        predication: a.predication || '',
        depth,
        preview: collectGroupTokens(node).slice(0, 12).join(' ')
      });
    }
    for (const child of node.children || []) {
      walkRoles(child, depth + 1);
    }
  };
  for (const root of verseData.syntax || []) {
    walkRoles(root, 0);
  }

  return {
    reference: verseData.reference,
    edition: bookData.edition,
    sourceKind: bookData.sourceKind,
    attribution: bookData.attribution,
    language: bookData.language,
    isHebrew: bookData.isHebrew,
    wordCount: verseData.words.length,
    syntaxGroupCount: (verseData.syntax || []).length,
    hasSyntaxTree: (verseData.syntax || []).length > 0,
    posCounts,
    roleBuckets,
    clauses: clauses.slice(0, 16)
  };
}
