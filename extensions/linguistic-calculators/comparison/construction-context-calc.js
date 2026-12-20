/**
 * Calculadora 8: Comparador equilibrado de construcciones y contextos.
 * Reutiliza `searchPatternsInBooks`, `buildVerseContextSnapshot` y `compareVerseContexts`.
 * Incluye explícitamente TANTO coincidencias cercanas (EXACTA/ALTA) como casos
 * que presentan diferencias o matices (PARCIAL / excepciones) para evitar sesgo de confirmación.
 */
import {
  searchPatternsInBooks,
  buildVerseContextSnapshot,
  compareVerseContexts,
  extractWordsForVerse,
  MATCH_CLASSES
} from '../core/calculator-adapter.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

export function buildBalancedConstructionComparison({
  sourceBook,
  sourceChapter,
  sourceVerse,
  searchBooks = [],
  patternId = null,
  customCriteria = null,
  maxPerGroup = 10
}) {
  if (!sourceBook) return null;
  const sourceWords = extractWordsForVerse(sourceBook, sourceChapter, sourceVerse);
  const sourceCtx = buildVerseContextSnapshot({
    book: sourceBook,
    chapterKey: sourceChapter,
    verseKey: sourceVerse,
    words: sourceWords,
    radius: 1
  });

  const searchRes = searchPatternsInBooks({
    books: searchBooks.length ? searchBooks : [sourceBook],
    patternId,
    customCriteria,
    maxResults: 300,
    sortBy: 'SCORE'
  });

  const bookMap = new Map((searchBooks.length ? searchBooks : [sourceBook]).map((b) => [b.id, b]));
  const excludeKey = `${sourceBook.id}:${sourceChapter}:${sourceVerse}`;

  const candidates = searchRes.results.filter((r) => `${r.bookId}:${r.chapterKey}:${r.verseKey}` !== excludeKey);
  const supporting = candidates.filter((r) => r.matchClass === MATCH_CLASSES.EXACT && (r.differences || []).length === 0).slice(0, maxPerGroup);
  const challenging = candidates.filter((r) => r.matchClass === MATCH_CLASSES.PARTIAL || (r.differences || []).length > 0).slice(0, maxPerGroup);
  const neutralOther = candidates.filter((r) => !supporting.includes(r) && !challenging.includes(r)).slice(0, maxPerGroup);

  const enrich = (item, balanceRole) => {
    const tBook = bookMap.get(item.bookId);
    const tWords = tBook ? extractWordsForVerse(tBook, item.chapterKey, item.verseKey) : [];
    const tCtx = tBook ? buildVerseContextSnapshot({ book: tBook, chapterKey: item.chapterKey, verseKey: item.verseKey, words: tWords, radius: 1 }) : null;
    const ctxDiff = tCtx ? compareVerseContexts(sourceCtx, tCtx) : null;
    return {
      ...item,
      balanceRole, // 'COINCIDENCIA_CERCANA' | 'CON_DIFERENCIAS_O_EXCEPCIONES' | 'OTRA_COINCIDENCIA'
      selectionReason: balanceRole === 'COINCIDENCIA_CERCANA'
        ? 'Cumple todos los rasgos requeridos sin diferencias registradas en el patrón.'
        : balanceRole === 'CON_DIFERENCIAS_O_EXCEPCIONES'
          ? `Presenta diferencias o excepciones estructurales: ${(item.differences || ['coincidencia parcial']).join(' · ')}`
          : 'Comparte parte de la estructura base, con perfil contextual comparable.',
      sharedLemmasWithSource: ctxDiff?.sharedLemmas || [],
      contextDifferences: ctxDiff?.structuralDifferences || []
    };
  };

  return {
    calculatorId: 'calc_8_construction_context',
    sourceRef: sourceCtx.ref,
    query: searchRes.query,
    totalScannedVerses: searchRes.totalScannedVerses,
    totalMatches: searchRes.totalMatches,
    countsByClass: searchRes.countsByClass,
    supportingMatches: supporting.map((m) => enrich(m, 'COINCIDENCIA_CERCANA')),
    challengingMatches: challenging.map((m) => enrich(m, 'CON_DIFERENCIAS_O_EXCEPCIONES')),
    otherMatches: neutralOther.map((m) => enrich(m, 'OTRA_COINCIDENCIA')),
    antiBiasNote: 'Por política de neutralidad, esta calculadora muestra tanto paralelos cercanos como casos parciales o con excepciones para evitar seleccionar únicamente ejemplos favorables.',
    explanation: createLayeredBlock({
      simple: `Desde ${sourceCtx.ref} encontramos ${candidates.length} otro(s) pasaje(s) comparable(s): ${supporting.length} cercano(s) y ${challenging.length} con diferencias o excepciones visibles.`,
      intermediate: `Búsqueda objetiva sobre ${searchRes.totalScannedVerses} versículos sin filtrar por afinidad doctrinal. Se incluyen paralelos que respaldan y casos que matizan o dificultan una generalización.`,
      technical: `Patrón=${searchRes.query?.id || 'custom'} · ExactosSinDiff=${supporting.length} · Parciales/ConDiff=${challenging.length} · Otros=${neutralOther.length}.`
    })
  };
}
