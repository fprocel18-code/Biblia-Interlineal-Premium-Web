const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const MAX_EXPLANATION_CHARS = 5000;
const DEFAULT_GEMINI_MODEL = 'gemini-helium';

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const AI_DIR = path.join(DATA_DIR, 'ai_explanations');
const AI_INDEX_PATH = path.join(AI_DIR, 'index.json');
const CATALOG_PATH = path.join(DATA_DIR, 'bible_catalog.json');

const SAFE_KEY_RE = /^[A-Za-z0-9_.-]{1,24}$/;

let catalogMapCache = null;
let tegmcMapCache = null;
let genaiClientPromise = null;
const bookJsonCache = new Map();
const writeQueues = new Map();

function ensureAiDir() {
  fs.mkdirSync(AI_DIR, { recursive: true });
}

function getCatalogMap() {
  if (catalogMapCache) return catalogMapCache;
  const raw = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const map = new Map();
  for (const b of raw) {
    if (b && b.id) map.set(b.id, b);
  }
  catalogMapCache = map;
  return map;
}

function getTegmcMap() {
  if (tegmcMapCache) return tegmcMapCache;
  try {
    tegmcMapCache = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'stepbible_tegmc.json'), 'utf8'));
  } catch {
    tegmcMapCache = {};
  }
  return tegmcMapCache;
}

function readJsonOrGz(relPath) {
  const safeRel = String(relPath || '').replace(/^\/+/, '');
  const full = path.resolve(DATA_DIR, safeRel);
  if (!full.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Ruta fuera de data/');
  }
  if (!fs.existsSync(full)) return null;
  const buf = fs.readFileSync(full);
  if (full.endsWith('.gz')) {
    return JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
  }
  return JSON.parse(buf.toString('utf8'));
}

function getCachedBookData(cacheKey, relPath) {
  if (bookJsonCache.has(cacheKey)) return bookJsonCache.get(cacheKey);
  const data = readJsonOrGz(relPath);
  if (data) {
    if (bookJsonCache.size > 24) {
      const oldest = bookJsonCache.keys().next().value;
      bookJsonCache.delete(oldest);
    }
    bookJsonCache.set(cacheKey, data);
  }
  return data;
}

function resolveBookAiFilePath(bookId) {
  const catalog = getCatalogMap();
  if (!catalog.has(bookId)) {
    throw new Error(`Libro no válido: ${bookId}`);
  }
  const resolved = path.resolve(AI_DIR, `${bookId}.json`);
  if (!resolved.startsWith(AI_DIR + path.sep)) {
    throw new Error('Ruta de almacenamiento inválida');
  }
  return resolved;
}

function enqueueWrite(lockKey, taskFn) {
  const prev = writeQueues.get(lockKey) || Promise.resolve();
  const next = prev.then(taskFn, taskFn);
  writeQueues.set(lockKey, next.catch(() => {}));
  return next;
}

function atomicWriteJson(targetPath, obj) {
  ensureAiDir();
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmpPath, targetPath);
}

function readBookExplanations(bookId) {
  const filePath = resolveBookAiFilePath(bookId);
  if (!fs.existsSync(filePath)) {
    return { bookId, schemaVersion: 1, updatedAt: null, entries: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      bookId,
      schemaVersion: 1,
      updatedAt: parsed.updatedAt || null,
      entries: parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {}
    };
  } catch {
    return { bookId, schemaVersion: 1, updatedAt: null, entries: {} };
  }
}

async function saveVerseExplanationRecord(bookId, storageKey, record) {
  return enqueueWrite(`book:${bookId}`, async () => {
    const filePath = resolveBookAiFilePath(bookId);
    const current = readBookExplanations(bookId);
    const nowIso = new Date().toISOString();
    const nextDoc = {
      bookId,
      schemaVersion: 1,
      updatedAt: nowIso,
      entries: {
        ...current.entries,
        [storageKey]: record
      }
    };
    atomicWriteJson(filePath, nextDoc);

    await enqueueWrite('index', async () => {
      let idx = { schemaVersion: 1, books: {} };
      if (fs.existsSync(AI_INDEX_PATH)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(AI_INDEX_PATH, 'utf8'));
          if (parsed && typeof parsed.books === 'object') idx = parsed;
        } catch {
          // reset malformed index safely
        }
      }
      idx.schemaVersion = 1;
      idx.books = idx.books || {};
      idx.books[bookId] = {
        count: Object.keys(nextDoc.entries).length,
        updatedAt: nowIso
      };
      atomicWriteJson(AI_INDEX_PATH, idx);
    });

    return nextDoc;
  });
}

function normalizeEditionAndCorpus(bookMeta, otEdition, ntMode) {
  if (bookMeta.testament === 'NT') {
    const cleanNt = ['HGIB', 'NA28', 'TR', 'TAGNT'].includes(ntMode) ? ntMode : 'HGIB';
    return { corpusGroup: 'NT', effectiveEdition: cleanNt };
  }
  const cleanOt = otEdition === 'HEBREW' ? 'HEBREW' : 'LXX';
  return {
    corpusGroup: cleanOt === 'HEBREW' ? 'HEB' : 'LXX',
    effectiveEdition: cleanOt
  };
}

function findChapterAndVerse(bookData, chapterKey, verseKey) {
  if (!bookData || !Array.isArray(bookData.chapters)) return null;
  const ch = bookData.chapters.find((c) => String(c.c) === String(chapterKey));
  if (!ch || !Array.isArray(ch.vs)) return null;
  const vs = ch.vs.find((v) => String(v.v) === String(verseKey));
  if (!vs) return null;
  return { chapter: ch, verse: vs };
}

function collectVerseContext({ bookMeta, chapterKey, verseKey, corpusGroup, effectiveEdition }) {
  let primaryRel = `books/${bookMeta.id}.json`;
  if (corpusGroup === 'NT' && effectiveEdition === 'HGIB') {
    primaryRel = `nt_hgib_books/${bookMeta.id}.json.gz`;
  } else if (corpusGroup === 'HEB') {
    primaryRel = `hebrew_books/${bookMeta.id}.json.gz`;
  }

  let bookData = getCachedBookData(`${bookMeta.id}:${primaryRel}`, primaryRel);
  let hit = findChapterAndVerse(bookData, chapterKey, verseKey);

  // Fallback for OT if requested verse numbering differs slightly between HEB and LXX
  if (!hit && corpusGroup === 'NT' && primaryRel !== `books/${bookMeta.id}.json`) {
    bookData = getCachedBookData(`${bookMeta.id}:books`, `books/${bookMeta.id}.json`);
    hit = findChapterAndVerse(bookData, chapterKey, verseKey);
  }
  if (!hit) return null;

  const tegmcMap = getTegmcMap();
  const rawWords = Array.isArray(hit.verse.w) ? hit.verse.w : [];

  // Optional witness filtering for NA28/TR on NT
  const wordsFiltered = corpusGroup === 'NT' && (effectiveEdition === 'NA28' || effectiveEdition === 'TR')
    ? rawWords.filter((w) => {
        const wit = String(w.wit || '').trim();
        if (!wit) {
          const ed = String(w.ed || '').toUpperCase();
          return effectiveEdition === 'NA28' ? ed.includes('N') : ed.includes('K');
        }
        return wit.split(/[+«»\s]+/).includes(effectiveEdition);
      })
    : rawWords;

  const tokensSummary = wordsFiltered.slice(0, 120).map((w, idx) => {
    const morph = w.m || '';
    const tegmc = morph ? (tegmcMap[morph] || (morph.includes('=') ? tegmcMap[morph.slice(morph.lastIndexOf('=') + 1)] : null)) : null;
    const parts = [
      `${idx + 1}. "${w.f || ''}"`,
      w.l ? `lema=${w.l}` : '',
      w.s ? `Strong=${w.s}` : '',
      morph ? `morf=${morph}${tegmc?.d ? ` (${tegmc.d})` : ''}` : '',
      w.g ? `glosa="${w.g}"` : ''
    ].filter(Boolean);
    return parts.join(' | ');
  });

  // MACULA syntax annotations for NT
  let maculaSummary = [];
  if (corpusGroup === 'NT') {
    const macData = getCachedBookData(`macula:${bookMeta.id}`, `macula_nt/${bookMeta.id}.json.gz`);
    const vMac = macData?.[`${hit.chapter.c}:${hit.verse.v}`];
    if (Array.isArray(vMac) && vMac.length) {
      maculaSummary = vMac.slice(0, 100).map((item, idx) =>
        `${idx + 1}. ${item[0] || ''}: rol=${item[1] || '-'}, dominio=${item[3] || '-'}${item[2] ? `, marco=${item[2]}` : ''}`
      );
    }
  }

  // Parallel verse sample for translation alternatives awareness
  let parallelSamples = [];
  const parData = getCachedBookData(`parallel:${bookMeta.id}`, `parallel_books/${bookMeta.id}.json.gz`);
  if (parData?.chapters && Array.isArray(parData.versions)) {
    const sp = hit.verse.sp ? String(hit.verse.sp).trim() : '';
    let chLookup = String(hit.chapter.c);
    let vsLookup = String(hit.verse.v);
    const spMatch = /^(\d+):(.+)$/.exec(sp);
    if (spMatch) {
      chLookup = spMatch[1];
      vsLookup = spMatch[2];
    }
    const row = parData.chapters?.[chLookup]?.[vsLookup] || parData.chapters?.[String(hit.chapter.c)]?.[String(hit.verse.v)];
    if (Array.isArray(row)) {
      // Include a balanced set of versions so the model sees actual translation divergences without exceeding prompt size
      const priorityIds = new Set(['TNM2019', 'RVR1960', 'LBLA', 'NVI_ES', 'NTV', 'DHH94I']);
      for (let i = 0; i < parData.versions.length; i++) {
        const ver = parData.versions[i];
        if (!ver || !priorityIds.has(ver.id)) continue;
        const cell = row[i];
        const text = Array.isArray(cell) ? cell[0] : cell;
        if (text && typeof text === 'string') {
          parallelSamples.push(`- ${ver.abbr}: "${text.trim()}"`);
        }
      }
    }
  }

  // Companion OT text (if viewing LXX, mention MT Hebrew text lightly if present, and vice-versa)
  let companionLine = '';
  if (bookMeta.testament === 'LXX') {
    const otherRel = corpusGroup === 'HEB' ? `books/${bookMeta.id}.json` : `hebrew_books/${bookMeta.id}.json.gz`;
    const otherBook = getCachedBookData(`${bookMeta.id}:${otherRel}`, otherRel);
    const otherHit = findChapterAndVerse(otherBook, chapterKey, verseKey);
    if (otherHit?.verse?.w?.length) {
      const otherText = otherHit.verse.w.map((w) => w.f || '').join(' ').trim();
      if (otherText) {
        companionLine = corpusGroup === 'HEB'
          ? `Texto paralelo en Septuaginta (LXX): ${otherText}`
          : `Texto paralelo en Hebreo (TM): ${otherText}`;
      }
    }
  }

  const originalLine = wordsFiltered.map((w) => w.f || '').join(' ').trim();
  const primaryRef = hit.verse.sp && String(hit.verse.sp).trim()
    ? String(hit.verse.sp).trim()
    : `${hit.chapter.c}:${hit.verse.v}`;
  const verseRef = `${bookMeta.nameEs} ${primaryRef}`;
  const sourceLabel = corpusGroup === 'HEB'
    ? 'Texto Masorético (Hebreo bíblico)'
    : corpusGroup === 'LXX'
      ? 'Septuaginta (Griego LXX Rahlfs)'
      : `Nuevo Testamento Griego (${effectiveEdition})`;

  return {
    verseRef,
    sourceLabel,
    originalLine,
    companionLine,
    tokensSummary,
    maculaSummary,
    parallelSamples
  };
}

function clampExplanationLength(rawText, maxChars = MAX_EXPLANATION_CHARS) {
  const normalized = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalized.length <= maxChars) return normalized;

  const slice = normalized.slice(0, maxChars);
  const minCut = Math.floor(maxChars * 0.7);
  const lastParagraph = slice.lastIndexOf('\n\n');
  if (lastParagraph >= minCut) {
    return slice.slice(0, lastParagraph).trim();
  }
  const lastSentence = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('.\n'),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (lastSentence >= minCut) {
    return slice.slice(0, lastSentence + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  if (lastSpace >= minCut) {
    return `${slice.slice(0, lastSpace).trim()}…`;
  }
  return `${slice.slice(0, maxChars - 1).trim()}…`;
}

function buildPrompts(ctx) {
  const systemInstruction = [
    'Eres un especialista en griego koiné y hebreo bíblico que redacta explicaciones gramaticales claras y objetivas.',
    'REGLAS OBLIGATORIAS:',
    '1. CERO SESGOS TEOLÓGICOS: No defiendas ni ataques doctrinas, dogmas ni tradiciones religiosas. Limítate estrictamente a lo que dice la gramática, la morfología, el vocabulario y el contexto de la frase.',
    '2. LENGUAJE MUY SENCILLO Y COLOQUIAL: Escribe como si le explicaras el versículo a un amigo curioso que no sabe nada de griego, hebreo ni gramática técnica. Ve al grano, con frases claras, cotidianas y fáciles de entender al vuelo.',
    '3. CONTENIDO REQUERIDO:',
    '   - Estructura gramatical de la oración (quién hace qué, cómo se conectan las partes de la frase y el orden de las ideas).',
    '   - Significado contextual y morfológico (qué aporta la forma exacta de los verbos, sustantivos, casos, tiempos o partículas más importantes en este versículo concreto).',
    '   - Posibles traducciones (si la gramática o el vocabulario admiten más de una forma razonable de traducirlo, explícalo con total imparcialidad; si solo hay una lectura gramatical directa, dilo con sencillez).',
    '4. LÍMITE DE EXTENSIÓN: Máximo 5.000 caracteres en total (idealmente entre 1.400 y 3.600 caracteres).',
    '5. FORMATO LIMPIO: Texto plano con saltos de línea y secciones breves claras. No uses tablas, HTML ni etiquetas raras.'
  ].join('\n');

  const sections = [
    `Versículo objetivo: ${ctx.verseRef}`,
    `Edición analizada: ${ctx.sourceLabel}`,
    `Texto original: ${ctx.originalLine}`,
    ctx.companionLine || '',
    '',
    'Palabras y morfología del versículo:',
    ...ctx.tokensSummary
  ];

  if (ctx.maculaSummary.length) {
    sections.push('', 'Anotaciones sintácticas de referencia (MACULA):', ...ctx.maculaSummary);
  }
  if (ctx.parallelSamples.length) {
    sections.push('', 'Algunas traducciones al español existentes para comparar posibles matices:', ...ctx.parallelSamples);
  }

  sections.push(
    '',
    'Redacta ahora la explicación gramatical objetiva, sin sesgos teológicos, en lenguaje coloquial muy fácil de entender, sin superar los 5.000 caracteres.'
  );

  return {
    systemInstruction,
    userPrompt: sections.filter((line) => line !== undefined).join('\n')
  };
}

async function getGenAiClient() {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    const err = new Error('Falta la variable de entorno GEMINI_API_KEY en el servidor.');
    err.statusCode = 503;
    err.code = 'missing_api_key';
    throw err;
  }
  if (!genaiClientPromise) {
    genaiClientPromise = import('@google/genai').then(({ GoogleGenAI }) => new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    })).catch((err) => {
      genaiClientPromise = null;
      throw err;
    });
  }
  return genaiClientPromise;
}

function isRetryableStatus(status) {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function callGeminiWithRetry({ systemInstruction, userPrompt, clientOverride = null }) {
  const ai = clientOverride || await getGenAiClient();
  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: DEFAULT_GEMINI_MODEL,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false
      });

      const rawText = String(
        interaction?.output_text ||
        (Array.isArray(interaction?.outputs)
          ? interaction.outputs.map((o) => o?.text || '').join('\n')
          : '')
      ).trim();

      if (!rawText) {
        throw new Error('Gemini devolvió una respuesta vacía.');
      }

      return clampExplanationLength(rawText, MAX_EXPLANATION_CHARS);
    } catch (err) {
      lastError = err;
      const status = Number(err?.status || err?.statusCode || err?.cause?.status || 0);
      if (attempt < maxAttempts && isRetryableStatus(status)) {
        const waitMs = 1200 * Math.pow(2, attempt - 1);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('No se pudo obtener respuesta de Gemini.');
}

async function explainVerse({
  bookId,
  chapterKey,
  verseKey,
  otEdition = 'LXX',
  ntMode = 'HGIB',
  force = false,
  clientOverride = null
}) {
  const cleanBookId = String(bookId || '').trim();
  const cleanCh = String(chapterKey || '').trim();
  const cleanVs = String(verseKey || '').trim();

  if (!cleanBookId || !SAFE_KEY_RE.test(cleanBookId)) {
    const err = new Error('Identificador de libro inválido.');
    err.statusCode = 400;
    throw err;
  }
  if (!SAFE_KEY_RE.test(cleanCh) || !SAFE_KEY_RE.test(cleanVs)) {
    const err = new Error('Capítulo o versículo inválido.');
    err.statusCode = 400;
    throw err;
  }

  const catalog = getCatalogMap();
  const bookMeta = catalog.get(cleanBookId);
  if (!bookMeta) {
    const err = new Error(`Libro desconocido en el catálogo: ${cleanBookId}`);
    err.statusCode = 400;
    throw err;
  }

  const { corpusGroup, effectiveEdition } = normalizeEditionAndCorpus(bookMeta, otEdition, ntMode);
  const storageKey = `${corpusGroup}:${cleanCh}:${cleanVs}`;

  if (!force) {
    const existingBook = readBookExplanations(cleanBookId);
    const hit = existingBook.entries?.[storageKey];
    if (hit && hit.text) {
      return { cached: true, key: storageKey, entry: hit };
    }
  }

  const ctx = collectVerseContext({
    bookMeta,
    chapterKey: cleanCh,
    verseKey: cleanVs,
    corpusGroup,
    effectiveEdition
  });

  if (!ctx) {
    const err = new Error(`No se encontró ${bookMeta.nameEs} ${cleanCh}:${cleanVs} en el corpus local.`);
    err.statusCode = 404;
    throw err;
  }

  const { systemInstruction, userPrompt } = buildPrompts(ctx);
  const text = await callGeminiWithRetry({ systemInstruction, userPrompt, clientOverride });

  const entry = {
    bookId: cleanBookId,
    chapterKey: cleanCh,
    verseKey: cleanVs,
    corpusGroup,
    edition: effectiveEdition,
    verseRef: ctx.verseRef,
    sourceLabel: ctx.sourceLabel,
    text,
    charCount: text.length,
    model: DEFAULT_GEMINI_MODEL,
    updatedAt: new Date().toISOString()
  };

  await saveVerseExplanationRecord(cleanBookId, storageKey, entry);

  return { cached: false, key: storageKey, entry };
}

function getAiStatus() {
  return {
    available: Boolean(String(process.env.GEMINI_API_KEY || '').trim()),
    model: DEFAULT_GEMINI_MODEL,
    maxChars: MAX_EXPLANATION_CHARS
  };
}

module.exports = {
  MAX_EXPLANATION_CHARS,
  DEFAULT_GEMINI_MODEL,
  clampExplanationLength,
  resolveBookAiFilePath,
  readBookExplanations,
  explainVerse,
  getAiStatus
};
