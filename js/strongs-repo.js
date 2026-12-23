import { fetchJsonOrGz } from './data-loader.js';
import {
  normalizeStrongCode,
  stripGreekDiacritics,
  normalizeGreekKey,
  expandGreekCandidates
} from './ccat-parser.js';
import { stripHebrewMarks } from './hebrew-morph.js';

let greekEntries = [];
let hebrewEntries = [];
let byCode = new Map();
let byGreekLemma = new Map();
let byHebrewLemma = new Map();
let greekStrongGlosses = {};
let greekLemmaToStrongs = {};
let loadPromise = null;
let loadedReady = false;
let loadError = null;

function cleanField(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

export function extractConciseSpanishGloss(definition, usage = '') {
  const raw = (definition || '').trim() || (usage || '').trim();
  if (!raw || raw === '-') return '';
  let head = raw.split('--')[0].split(';')[0].trim();
  if (head.includes(',')) head = head.split(',')[0].trim();
  if (head.length > 36) head = `${head.slice(0, 33).trimEnd()}…`;
  return head.replace(/\.+$/, '');
}

export function formatStrongEntrySpanish(entry) {
  if (!entry) return '';
  const blocks = [];
  const metaParts = [];
  if (entry.partOfSpeech && entry.partOfSpeech !== '-') {
    metaParts.push(`Categoría: ${entry.partOfSpeech.trim()}`);
  }
  if (entry.pronunciation && entry.pronunciation !== '-') {
    metaParts.push(`Pronunciación: ${entry.pronunciation.trim()}`);
  }
  if (metaParts.length) blocks.push(metaParts.join(' · '));
  if (entry.strongsDef && entry.strongsDef !== '-') {
    blocks.push(`Definición: ${entry.strongsDef.trim()}`);
  }
  if (entry.kjvDef && entry.kjvDef !== '-') {
    blocks.push(`Uso / traducción: ${entry.kjvDef.trim()}`);
  }
  if (entry.derivation && entry.derivation !== '-') {
    blocks.push(`Origen: ${entry.derivation.trim()}`);
  }
  return blocks.join('\n\n');
}

function normalizeRawItem(raw, defaultPrefix) {
  const code = normalizeStrongCode(raw.id, defaultPrefix) || String(raw.id || '').trim().toUpperCase();
  if (!code) return null;
  const entry = {
    code,
    testament: defaultPrefix,
    lemma: String(raw.lexical_form || '').trim(),
    translit: String(raw.transliterated_lexical_form || '').trim(),
    pronunciation: String(raw.phonetic_spelling || '').trim(),
    partOfSpeech: String(raw.part_of_speech || '').trim(),
    derivation: cleanField(raw.origin),
    strongsDef: cleanField(raw.definition),
    kjvDef: cleanField(raw.usage)
  };
  entry._searchBlob = [
    entry.code,
    entry.lemma,
    defaultPrefix === 'H' ? stripHebrewMarks(entry.lemma) : stripGreekDiacritics(entry.lemma),
    entry.translit,
    entry.strongsDef,
    entry.kjvDef
  ].join(' ').toLowerCase();
  return entry;
}

export function getStrongsStatus() {
  return {
    isReady: loadedReady,
    isDownloading: Boolean(loadPromise) && !loadedReady,
    greekCount: greekEntries.length,
    hebrewCount: hebrewEntries.length,
    error: loadError
  };
}

export function getGreekMaps() {
  return { greekStrongGlosses, greekLemmaToStrongs };
}

export async function ensureStrongsLoaded() {
  if (loadedReady) return getStrongsStatus();
  if (loadPromise) return loadPromise;

  loadError = null;
  loadPromise = (async () => {
    try {
      const [rawGreek, rawHebrew] = await Promise.all([
        fetchJsonOrGz('diccionario_griego_strong.json'),
        fetchJsonOrGz('diccionario_hebreo_strong.json')
      ]);

      const nextByCode = new Map();
      const nextGrLemma = new Map();
      const nextHebLemma = new Map();
      const nextGrGlosses = {};
      const nextGrLemmaMap = {};
      const nextGr = [];
      const nextHeb = [];

      for (const item of rawGreek || []) {
        const entry = normalizeRawItem(item, 'G');
        if (!entry) continue;
        nextGr.push(entry);
        nextByCode.set(entry.code, entry);
        if (entry.lemma) {
          if (!nextGrLemma.has(entry.lemma)) nextGrLemma.set(entry.lemma, entry);
          const stripped = stripGreekDiacritics(entry.lemma);
          if (stripped && !nextGrLemma.has(stripped)) nextGrLemma.set(stripped, entry);
          const normK = normalizeGreekKey(entry.lemma);
          if (normK && !nextGrLemma.has(normK)) nextGrLemma.set(normK, entry);
          if (!nextGrLemmaMap[entry.lemma]) nextGrLemmaMap[entry.lemma] = entry.code;
          if (normK && !nextGrLemmaMap[normK]) nextGrLemmaMap[normK] = entry.code;
        }
        const concise = extractConciseSpanishGloss(entry.strongsDef, entry.kjvDef);
        if (concise) nextGrGlosses[entry.code] = concise;
      }

      for (const item of rawHebrew || []) {
        const entry = normalizeRawItem(item, 'H');
        if (!entry) continue;
        nextHeb.push(entry);
        nextByCode.set(entry.code, entry);
        if (entry.lemma) {
          if (!nextHebLemma.has(entry.lemma)) nextHebLemma.set(entry.lemma, entry);
          const stripped = stripHebrewMarks(entry.lemma);
          if (stripped && !nextHebLemma.has(stripped)) nextHebLemma.set(stripped, entry);
        }
      }

      greekEntries = nextGr;
      hebrewEntries = nextHeb;
      byCode = nextByCode;
      byGreekLemma = nextGrLemma;
      byHebrewLemma = nextHebLemma;
      greekStrongGlosses = nextGrGlosses;
      greekLemmaToStrongs = nextGrLemmaMap;
      loadedReady = true;
      loadError = null;
      return getStrongsStatus();
    } catch (err) {
      loadError = err?.message || 'No se pudieron indexar los diccionarios Strong.';
      loadPromise = null;
      throw err;
    }
  })();

  return loadPromise;
}

function buildLookupCandidates(raw, defaultPrefix = null) {
  const upper = String(raw || '').trim().toUpperCase();
  const m = /^([GH])?0*(\d+)([A-Z])?$/.exec(upper);
  if (!m) return [upper];
  const prefix = m[1] || defaultPrefix || '';
  const num = parseInt(m[2], 10);
  if (Number.isNaN(num)) return [upper];
  const suffix = m[3] || '';
  const set = new Set();
  if (prefix) {
    if (suffix) set.add(`${prefix}${num}${suffix}`);
    set.add(`${prefix}${num}`);
    set.add(upper);
  } else {
    set.add(`G${num}${suffix}`);
    set.add(`H${num}${suffix}`);
    set.add(`G${num}`);
    set.add(`H${num}`);
  }
  return [...set];
}

export async function lookupStrong(strongCode, fallbackLemma = '', isHebrew = false) {
  await ensureStrongsLoaded().catch(() => null);
  if (!loadedReady) return null;

  const defaultPrefix = isHebrew ? 'H' : 'G';
  if (strongCode && strongCode !== 'sin dato') {
    const candidates = buildLookupCandidates(strongCode, defaultPrefix);
    for (const c of candidates) {
      if (byCode.has(c)) return byCode.get(c);
    }
  }

  const cleanLemma = String(fallbackLemma || '').trim();
  if (cleanLemma) {
    if (isHebrew) {
      return byHebrewLemma.get(cleanLemma) || byHebrewLemma.get(stripHebrewMarks(cleanLemma)) || null;
    }
    const direct = byGreekLemma.get(cleanLemma) || byGreekLemma.get(stripGreekDiacritics(cleanLemma));
    if (direct) return direct;
    for (const cand of expandGreekCandidates(cleanLemma, { includeVoicePairs: true })) {
      if (byGreekLemma.has(cand)) return byGreekLemma.get(cand);
    }
    return null;
  }
  return null;
}

export async function searchStrong(query, limit = 50) {
  await ensureStrongsLoaded().catch(() => null);
  if (!loadedReady) return [];
  const q = String(query || '').trim();
  if (q.length < 2) return [];

  const out = [];
  const seen = new Set();

  if (/^[GHgh]?\d+[A-Za-z]?$/.test(q)) {
    const exactCandidates = buildLookupCandidates(q);
    for (const c of exactCandidates) {
      const hit = byCode.get(c);
      if (hit && !seen.has(hit.code)) {
        seen.add(hit.code);
        out.push(hit);
        if (out.length >= limit) return out;
      }
    }
  }

  const qLower = q.toLowerCase();
  const qGrNorm = stripGreekDiacritics(q);
  const qHebNorm = stripHebrewMarks(q);
  const all = [...greekEntries, ...hebrewEntries];

  for (const e of all) {
    if (seen.has(e.code)) continue;
    if (
      e._searchBlob.includes(qLower) ||
      (qGrNorm.length >= 2 && e._searchBlob.includes(qGrNorm)) ||
      (qHebNorm.length >= 2 && e._searchBlob.includes(qHebNorm))
    ) {
      seen.add(e.code);
      out.push(e);
      if (out.length >= limit) break;
    }
  }
  return out;
}
