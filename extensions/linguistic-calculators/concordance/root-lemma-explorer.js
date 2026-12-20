/**
 * Calculadora 5: Explorador de raíces y lemas.
 * Reutiliza los índices locales existentes:
 *   - data/lemma_index.json (Griego LXX + NT)
 *   - data/hebrew_lemma_index.json.gz (Hebreo AT)
 *   - data/diccionario_griego_strong.json / diccionario_hebreo_strong.json
 *   - data/concordance_greek/shard_*.json y concordance_hebrew/shard_*.json
 * Advierte que compartir raíz NO equivale automáticamente a idéntico significado contextual.
 */
import {
  normalizeStrongCode,
  normalizeTokenForLanguage,
  lookupStrongDictEntry
} from '../core/calculator-adapter.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

/**
 * Busca coincidencias de forma, lema, raíz o código Strong en los índices locales.
 */
export function searchRootAndLemma({
  query = '',
  language = 'greek',
  lemmaIndex = [],
  hebrewLemmaIndex = [],
  strongDict = [],
  maxResults = 25
}) {
  const clean = String(query || '').trim();
  if (!clean) {
    return {
      calculatorId: 'calc_5_root_lemma',
      language,
      query: '',
      totalMatches: 0,
      results: [],
      warning: 'Introduce una forma original, lema, raíz consonántica, glosa o código Strong (ej. G3056, λόγος, H4191, ברא).'
    };
  }

  const strongQuery = normalizeStrongCode(clean);
  const normQuery = normalizeTokenForLanguage(clean, language);
  const lowerQuery = clean.toLowerCase();

  const rawResults = [];

  if (language === 'hebrew') {
    for (const entry of (Array.isArray(hebrewLemmaIndex) ? hebrewLemmaIndex : [])) {
      const code = normalizeStrongCode(entry.s);
      const cons = String(entry.c || '');
      const form = String(entry.f || '');
      const tr = String(entry.t || '').toLowerCase();
      const gloss = String(entry.g || '').toLowerCase();
      let matchReason = null;

      if (strongQuery && code === strongQuery) matchReason = `Coincidencia exacta de código Strong (${code})`;
      else if (normQuery && cons === normQuery) matchReason = 'Coincidencia exacta de raíz/forma consonántica';
      else if (normQuery && cons.includes(normQuery)) matchReason = 'Coincidencia parcial consonántica';
      else if (form.includes(clean)) matchReason = 'Coincidencia en forma vocalizada';
      else if (lowerQuery.length >= 2 && (tr.includes(lowerQuery) || gloss.includes(lowerQuery))) matchReason = 'Coincidencia en transliteración o glosa';

      if (matchReason) {
        const dict = lookupStrongDictEntry(strongDict, code);
        rawResults.push({
          strongsId: code,
          lemma: form || cons,
          consonantal: cons,
          transliteration: entry.t || dict?.transliteration || '',
          glossEs: entry.g || '',
          lexicalDefinition: dict?.definition || null,
          lexicalOrigin: dict?.origin || null,
          totalOccurrencesInIndex: Number(entry.cnt || 0),
          books: Array.isArray(entry.books) ? entry.books : [],
          matchReason,
          rank: matchReason.includes('exacta') ? 3 : 1
        });
      }
    }
  } else {
    for (const entry of (Array.isArray(lemmaIndex) ? lemmaIndex : [])) {
      const code = normalizeStrongCode(entry.s);
      const lem = String(entry.l || '');
      const normLem = normalizeTokenForLanguage(lem, 'greek');
      let matchReason = null;

      if (strongQuery && code === strongQuery) matchReason = `Coincidencia exacta de código Strong (${code})`;
      else if (normQuery && normLem === normQuery) matchReason = 'Coincidencia exacta de lema normalizado';
      else if (normQuery && normLem.includes(normQuery)) matchReason = 'Coincidencia parcial de lema';
      else if (lem.toLowerCase().includes(lowerQuery)) matchReason = 'Coincidencia en forma griega';

      if (matchReason) {
        const dict = lookupStrongDictEntry(strongDict, code);
        rawResults.push({
          strongsId: code,
          lemma: lem,
          transliteration: dict?.transliteration || '',
          glossEs: dict?.partOfSpeech || '',
          lexicalDefinition: dict?.definition || null,
          lexicalOrigin: dict?.origin || null,
          lxxCount: Number(entry.lxx || 0),
          ntCount: Number(entry.nt || 0),
          totalOccurrencesInIndex: Number(entry.lxx || 0) + Number(entry.nt || 0),
          books: Array.isArray(entry.books) ? entry.books : [],
          matchReason,
          rank: matchReason.includes('exacta') ? 3 : 1
        });
      }
    }
  }

  rawResults.sort((a, b) => b.rank - a.rank || b.totalOccurrencesInIndex - a.totalOccurrencesInIndex);
  const sliced = rawResults.slice(0, maxResults);

  return {
    calculatorId: 'calc_5_root_lemma',
    language,
    query: clean,
    totalMatches: rawResults.length,
    results: sliced,
    warning: 'Advertencia semántica: que dos palabras compartan raíz o código Strong NO implica automáticamente que tengan el mismo significado en todos los contextos (evita la falacia etimológica).',
    explanation: createLayeredBlock({
      simple: `Se encontraron ${rawResults.length} entrada(s) en el índice local de ${language === 'hebrew' ? 'hebreo bíblico' : 'griego koiné'} para «${clean}».`,
      intermediate: `Búsqueda ejecutada sobre ${language === 'hebrew' ? 'data/hebrew_lemma_index.json.gz' : 'data/lemma_index.json'} y el diccionario Strong local (${rawResults.length} coincidencias, mostrando hasta ${maxResults}).`,
      technical: `Query="${clean}" | StrongNormalizado=${strongQuery || 'N/A'} | ClaveNormalizada="${normQuery}" | Reutiliza índices locales sin duplicar corpus.`
    })
  };
}
