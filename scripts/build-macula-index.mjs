import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, 'data/bible_catalog.json');
const HEB_DIR = path.join(ROOT, 'data/macula/hebrew/wlc');
const GRC_DIR = path.join(ROOT, 'data/macula/greek/nestle1904');
const SBL_DIR = path.join(ROOT, 'data/macula_nt');
const OUT_INDEX = path.join(ROOT, 'data/macula/index.json');

// Exact mapping between MACULA WLC book codes and bible_catalog.json IDs
const HEB_CODE_TO_BOOK_ID = {
  '1CH': 'lxx_1chr',
  '1KI': 'lxx_1kgs',
  '1SA': 'lxx_1sam',
  '2CH': 'lxx_2chr',
  '2KI': 'lxx_2kgs',
  '2SA': 'lxx_2sam',
  'AMO': 'lxx_amos',
  'DAN': 'lxx_dan_th',
  'DEU': 'lxx_deut',
  'ECC': 'lxx_qoh',
  'EST': 'lxx_esth',
  'EXO': 'lxx_exod',
  'EZK': 'lxx_ezek',
  'EZR': 'lxx_ezra',
  'GEN': 'lxx_gen',
  'HAB': 'lxx_hab',
  'HAG': 'lxx_hag',
  'HOS': 'lxx_hos',
  'ISA': 'lxx_isa',
  'JDG': 'lxx_judg_b',
  'JER': 'lxx_jer',
  'JOB': 'lxx_job',
  'JOL': 'lxx_joel',
  'JON': 'lxx_jonah',
  'JOS': 'lxx_josh_b',
  'LAM': 'lxx_lam',
  'LEV': 'lxx_lev',
  'MAL': 'lxx_mal',
  'MIC': 'lxx_mic',
  'NAM': 'lxx_nah',
  'NEH': 'lxx_neh',
  'NUM': 'lxx_num',
  'OBA': 'lxx_obad',
  'PRO': 'lxx_prov',
  'PSA': 'lxx_ps',
  'RUT': 'lxx_ruth',
  'SNG': 'lxx_cant',
  'ZEC': 'lxx_zech',
  'ZEP': 'lxx_zeph'
};

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readJsonIfExists(p) {
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function resolveMaculaBookFile(dir, relPrefix, baseFile) {
  const gzName = baseFile.endsWith('.gz') ? baseFile : `${baseFile}.gz`;
  const gzPath = path.join(dir, gzName);
  if (fs.existsSync(gzPath) && fs.statSync(gzPath).isFile()) {
    return { exists: true, fullPath: gzPath, relPath: `${relPrefix}/${gzName}`, gzip: true };
  }
  const plainPath = path.join(dir, baseFile);
  if (fs.existsSync(plainPath) && fs.statSync(plainPath).isFile()) {
    return { exists: true, fullPath: plainPath, relPath: `${relPrefix}/${baseFile}`, gzip: false };
  }
  return { exists: false, fullPath: plainPath, relPath: `${relPrefix}/${baseFile}`, gzip: false };
}

function readMaculaBookBuffer(buf, isGzip) {
  const jsonBuf = isGzip ? zlib.gunzipSync(buf) : buf;
  return JSON.parse(jsonBuf.toString('utf8'));
}

const catalog = readJsonIfExists(CATALOG_PATH);
if (!Array.isArray(catalog)) {
  throw new Error('No se pudo leer data/bible_catalog.json');
}
const catalogById = new Map(catalog.map((b) => [b.id, b]));

const hebManifest = readJsonIfExists(path.join(HEB_DIR, 'manifest.json'));
const grcManifest = readJsonIfExists(path.join(GRC_DIR, 'manifest.json'));

if (!hebManifest?.books || !grcManifest?.books) {
  throw new Error('Faltan manifest.json en data/macula/hebrew/wlc o data/macula/greek/nestle1904');
}

const books = {};
const hebrewSummary = {
  manifestCount: hebManifest.books.length,
  availableCount: 0,
  missingCount: 0,
  availableVerses: 0,
  availableWords: 0,
  availableBytes: 0,
  availableBooks: [],
  missingBooks: []
};

for (const entry of hebManifest.books) {
  const code = String(entry.book).toUpperCase();
  const bookId = HEB_CODE_TO_BOOK_ID[code];
  if (!bookId || !catalogById.has(bookId)) {
    throw new Error(`Código hebreo sin correspondencia en catálogo: ${code}`);
  }
  const resolved = resolveMaculaBookFile(HEB_DIR, 'macula/hebrew/wlc', entry.file);
  const exists = resolved.exists;
  let actualBytes = entry.bytes || 0;
  let actualSha = null;
  let actualVerses = entry.verses || 0;
  let actualWords = entry.words || 0;
  let hasGlossFields = false;

  if (exists) {
    const buf = fs.readFileSync(resolved.fullPath);
    actualBytes = buf.length;
    actualSha = sha256(buf);
    const parsed = readMaculaBookBuffer(buf, resolved.gzip);
    actualVerses = (parsed.verses || []).length;
    actualWords = (parsed.verses || []).reduce((acc, v) => acc + (v.words || []).length, 0);
    const firstWordAttrs = parsed.verses?.[0]?.words?.[0]?.attributes || {};
    hasGlossFields = Boolean(firstWordAttrs.gloss || firstWordAttrs.english || firstWordAttrs.englishgloss);

    hebrewSummary.availableCount++;
    hebrewSummary.availableVerses += actualVerses;
    hebrewSummary.availableWords += actualWords;
    hebrewSummary.availableBytes += actualBytes;
    hebrewSummary.availableBooks.push(bookId);
  } else {
    hebrewSummary.missingCount++;
    hebrewSummary.missingBooks.push(bookId);
  }

  books[bookId] = {
    bookId,
    nameEs: catalogById.get(bookId).nameEs,
    maculaCode: code,
    testament: 'OT',
    language: 'hbo',
    edition: 'WLC',
    path: resolved.relPath,
    gzip: resolved.gzip,
    available: exists,
    verses: actualVerses,
    words: actualWords,
    bytes: actualBytes,
    sha256: actualSha,
    hasGlossFields,
    fallbackPath: null,
    fallbackEdition: null
  };
}

const greekSummary = {
  manifestCount: grcManifest.books.length,
  availableCount: 0,
  missingCount: 0,
  sblgntFallbackCount: 0,
  availableVerses: 0,
  availableWords: 0,
  availableBytes: 0,
  availableBooks: [],
  missingBooks: [],
  sblgntFallbackBooks: []
};

for (const entry of grcManifest.books) {
  const code = String(entry.book).toUpperCase();
  const bookId = `nt_${code.toLowerCase()}`;
  if (!catalogById.has(bookId)) {
    throw new Error(`Código griego sin correspondencia en catálogo: ${code} -> ${bookId}`);
  }
  const resolved = resolveMaculaBookFile(GRC_DIR, 'macula/greek/nestle1904', entry.file);
  const exists = resolved.exists;
  const sblRel = `macula_nt/${bookId}.json.gz`;
  const hasSbl = fs.existsSync(path.join(SBL_DIR, `${bookId}.json.gz`));

  let actualBytes = entry.bytes || 0;
  let actualSha = null;
  let actualVerses = entry.verses || 0;
  let actualWords = entry.words || 0;
  let hasGlossFields = false;

  if (exists) {
    const buf = fs.readFileSync(resolved.fullPath);
    actualBytes = buf.length;
    actualSha = sha256(buf);
    const parsed = readMaculaBookBuffer(buf, resolved.gzip);
    actualVerses = (parsed.verses || []).length;
    actualWords = (parsed.verses || []).reduce((acc, v) => acc + (v.words || []).length, 0);
    const firstWordAttrs = parsed.verses?.[0]?.words?.[0]?.attributes || {};
    hasGlossFields = Boolean(firstWordAttrs.gloss || firstWordAttrs.english || firstWordAttrs.englishgloss);

    greekSummary.availableCount++;
    greekSummary.availableVerses += actualVerses;
    greekSummary.availableWords += actualWords;
    greekSummary.availableBytes += actualBytes;
    greekSummary.availableBooks.push(bookId);
  } else {
    greekSummary.missingCount++;
    greekSummary.missingBooks.push(bookId);
    if (hasSbl) {
      greekSummary.sblgntFallbackCount++;
      greekSummary.sblgntFallbackBooks.push(bookId);
    }
  }

  books[bookId] = {
    bookId,
    nameEs: catalogById.get(bookId).nameEs,
    maculaCode: code,
    testament: 'NT',
    language: 'grc',
    edition: 'Nestle1904',
    path: resolved.relPath,
    gzip: resolved.gzip,
    available: exists,
    verses: actualVerses,
    words: actualWords,
    bytes: actualBytes,
    sha256: actualSha,
    hasGlossFields,
    fallbackPath: hasSbl ? sblRel : null,
    fallbackEdition: hasSbl ? 'SBLGNT' : null
  };
}

const indexPayload = {
  schemaVersion: '1.0',
  generatedAt: new Date().toISOString(),
  attribution: {
    hebrew: 'MACULA Hebrew Linguistic Datasets (WLC) — https://github.com/Clear-Bible/macula-hebrew/',
    greek: 'MACULA Greek Linguistic Datasets (Nestle 1904 / SBLGNT · CC BY 4.0) — https://github.com/Clear-Bible/macula-greek/'
  },
  corpora: {
    hebrew: hebrewSummary,
    greek: greekSummary
  },
  books
};

fs.mkdirSync(path.dirname(OUT_INDEX), { recursive: true });
fs.writeFileSync(OUT_INDEX, JSON.stringify(indexPayload, null, 2));

console.log(`Índice MACULA generado: data/macula/index.json`);
console.log(`  Hebreo WLC: ${hebrewSummary.availableCount}/${hebrewSummary.manifestCount} libros presentes (${hebrewSummary.availableVerses} versículos, ${hebrewSummary.availableWords} tokens, ${(hebrewSummary.availableBytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(`  Griego Nestle 1904: ${greekSummary.availableCount}/${greekSummary.manifestCount} libros presentes (${greekSummary.availableVerses} versículos, ${greekSummary.availableWords} tokens, ${(greekSummary.availableBytes / 1024 / 1024).toFixed(2)} MB)`);
console.log(`  Respaldo Griego SBLGNT (macula_nt): ${greekSummary.sblgntFallbackCount} libros cubren ausencias de Nestle 1904`);
console.log(`  Libros hebreos ausentes (${hebrewSummary.missingCount}): ${hebrewSummary.missingBooks.join(', ')}`);
console.log(`  Libros griegos ausentes en Nestle 1904 (${greekSummary.missingCount}): ${greekSummary.missingBooks.join(', ')}`);
