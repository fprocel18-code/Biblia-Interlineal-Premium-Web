/**
 * Motor de estadísticas lingüísticas reales sobre los libros cargados en memoria.
 * No inventa cifras ni equipara frecuencia estadística con corrección gramatical o doctrinal.
 */
import { buildVerseWordDataList } from '../../js/ccat-parser.js';
import { buildMorphToken, searchPatternsInBooks, BUILTIN_PATTERNS } from './grammar-pattern-search.js';

const FREQUENCY_WARNING = 'Advertencia metodológica: la frecuencia de una forma, categoría o construcción describe el corpus analizado; NO demuestra por sí sola corrección gramatical, sentido único ni validez doctrinal.';

function sortedEntries(mapObj, limit = 25) {
  return Object.entries(mapObj)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

function iterTokensInBooks(books, targetLanguage) {
  const out = [];
  let scannedVerses = 0;
  for (const book of books || []) {
    const lang = book.testament === 'HEB' ? 'hebrew' : 'greek';
    if (targetLanguage && lang !== targetLanguage) continue;
    for (const ch of book.chapters || []) {
      for (const vs of ch.vs || []) {
        scannedVerses++;
        const words = buildVerseWordDataList({ verse: vs, book, chapterKey: ch.c, verseKey: vs.v });
        for (const w of words) {
          out.push({ bookId: book.id, bookNameEs: book.nameEs || book.id, ref: `${book.id}:${ch.c}:${vs.v}`, token: buildMorphToken(w, lang) });
        }
      }
    }
  }
  return { items: out, scannedVerses };
}

/**
 * Calcula frecuencias reales de palabras, lemas y códigos Strong sobre los libros cargados.
 */
export function computeWordAndLemmaStats(books = [], language = 'greek', topN = 20) {
  const { items, scannedVerses } = iterTokensInBooks(books, language);
  const forms = {};
  const lemmas = {};
  const strongs = {};
  const byBook = {};

  for (const { bookNameEs, token } of items) {
    const f = token.original || '—';
    const l = token.lemma || token.normalizedLemma || token.consonantalLemma || f;
    forms[f] = (forms[f] || 0) + 1;
    lemmas[l] = (lemmas[l] || 0) + 1;
    if (token.strongsId && token.strongsId !== 'sin dato') {
      strongs[token.strongsId] = (strongs[token.strongsId] || 0) + 1;
    }
    byBook[bookNameEs] = (byBook[bookNameEs] || 0) + 1;
  }

  return {
    language,
    scannedBooks: (books || []).filter((b) => (b.testament === 'HEB' ? 'hebrew' : 'greek') === language).length,
    scannedVerses,
    totalTokens: items.length,
    uniqueForms: Object.keys(forms).length,
    uniqueLemmas: Object.keys(lemmas).length,
    topForms: sortedEntries(forms, topN),
    topLemmas: sortedEntries(lemmas, topN),
    topStrongs: sortedEntries(strongs, topN),
    tokensByBook: sortedEntries(byBook, 66),
    warning: FREQUENCY_WARNING
  };
}

/**
 * Calcula la distribución morfológica separando estrictamente categorías griegas y hebreas.
 */
export function computeMorphDistribution(books = [], language = 'greek') {
  const { items, scannedVerses } = iterTokensInBooks(books, language);
  const pos = {};
  const distributions = {};

  if (language === 'hebrew') {
    const binyan = {};
    const conjugation = {};
    const state = {};
    const gender = {};
    const number = {};
    for (const { token } of items) {
      pos[token.pos || 'sin_dato'] = (pos[token.pos || 'sin_dato'] || 0) + 1;
      if (token.binyan) binyan[token.binyan] = (binyan[token.binyan] || 0) + 1;
      if (token.conjugation) conjugation[token.conjugation] = (conjugation[token.conjugation] || 0) + 1;
      if (token.state) state[token.state] = (state[token.state] || 0) + 1;
      if (token.gender) gender[token.gender] = (gender[token.gender] || 0) + 1;
      if (token.number) number[token.number] = (number[token.number] || 0) + 1;
    }
    distributions.binyan = sortedEntries(binyan, 20);
    distributions.conjugation = sortedEntries(conjugation, 20);
    distributions.state = sortedEntries(state, 10);
    distributions.gender = sortedEntries(gender, 10);
    distributions.number = sortedEntries(number, 10);
  } else {
    const cases = {};
    const tenses = {};
    const voices = {};
    const moods = {};
    const gender = {};
    const number = {};
    for (const { token } of items) {
      pos[token.pos || 'sin_dato'] = (pos[token.pos || 'sin_dato'] || 0) + 1;
      if (token.case) cases[token.case] = (cases[token.case] || 0) + 1;
      if (token.tense) tenses[token.tense] = (tenses[token.tense] || 0) + 1;
      if (token.voice) voices[token.voice] = (voices[token.voice] || 0) + 1;
      if (token.mood) moods[token.mood] = (moods[token.mood] || 0) + 1;
      if (token.gender) gender[token.gender] = (gender[token.gender] || 0) + 1;
      if (token.number) number[token.number] = (number[token.number] || 0) + 1;
    }
    distributions.case = sortedEntries(cases, 10);
    distributions.tense = sortedEntries(tenses, 15);
    distributions.voice = sortedEntries(voices, 10);
    distributions.mood = sortedEntries(moods, 10);
    distributions.gender = sortedEntries(gender, 10);
    distributions.number = sortedEntries(number, 10);
  }

  return {
    language,
    scannedVerses,
    totalTokens: items.length,
    pos: sortedEntries(pos, 25),
    distributions,
    warning: FREQUENCY_WARNING
  };
}

/**
 * Calcula la distribución de construcciones predefinidas por libro en los libros cargados.
 */
export function computeConstructionDistribution(books = [], language = 'greek') {
  const patterns = BUILTIN_PATTERNS.filter((p) => p.language === language);
  const rows = [];
  for (const p of patterns) {
    const res = searchPatternsInBooks({ books, patternId: p.id, maxResults: 5000, sortBy: 'BOOK' });
    const byBook = {};
    for (const r of res.results) {
      byBook[r.bookNameEs] = (byBook[r.bookNameEs] || 0) + 1;
    }
    rows.push({
      patternId: p.id,
      label: p.label,
      category: p.category,
      totalMatches: res.totalMatches,
      scannedVerses: res.totalScannedVerses,
      countsByClass: res.countsByClass,
      byBook: sortedEntries(byBook, 66)
    });
  }
  return {
    language,
    patterns: rows,
    warning: FREQUENCY_WARNING
  };
}

/**
 * Compara una métrica de semejanza estructural transparente entre dos listas de coincidencias.
 */
export function computePatternComparisonStats(patternMatchesA = [], patternMatchesB = []) {
  const refSetA = new Set(patternMatchesA.map((m) => m.ref));
  const refSetB = new Set(patternMatchesB.map((m) => m.ref));
  const overlapRefs = [...refSetA].filter((r) => refSetB.has(r)).sort();
  const unionSize = new Set([...refSetA, ...refSetB]).size;
  return {
    countA: patternMatchesA.length,
    countB: patternMatchesB.length,
    uniqueVersesA: refSetA.size,
    uniqueVersesB: refSetB.size,
    overlappingVerses: overlapRefs.length,
    overlapSample: overlapRefs.slice(0, 15),
    jaccardOverlap: unionSize > 0 ? Number((overlapRefs.length / unionSize).toFixed(3)) : 0,
    formula: 'versiculos_compartidos / versiculos_unicos_totales',
    warning: FREQUENCY_WARNING
  };
}
