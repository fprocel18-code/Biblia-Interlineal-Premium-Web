/**
 * Fachada unificada del Motor Gramatical, Morfológico, Sintáctico y de
 * Evaluación de Traducciones (Biblia Interlineal Premium Web).
 *
 * Incluye caché ligero en memoria (LRU sencillo) para mantener un rendimiento
 * fluido en dispositivos Android modestos y funcionamiento 100 % offline.
 */
export { EVIDENCE_TYPES, EVIDENCE_META, createEvidenceRecord, getEvidenceMeta } from './evidence.js';
export { ALIGNMENT_STATES, ALIGNMENT_META, evaluateWordAlignment, evaluateVerseAlignment, buildEnrichedMorphAnalysis } from './alignment-morph.js';
export { getFeaturePedagogy, recommendRulesForContext, buildProgressiveWordExplanation } from './pedagogy.js';
export { buildInteractiveSyntaxGraph, detectVerseConstructions, buildSemanticAnalysis } from './constructions-syntax.js';
export { TRANSLATION_GRADES, evaluateVerseTranslations } from './translation-evaluator.js';

import { evaluateWordAlignment, evaluateVerseAlignment, buildEnrichedMorphAnalysis } from './alignment-morph.js';
import { buildInteractiveSyntaxGraph, detectVerseConstructions, buildSemanticAnalysis } from './constructions-syntax.js';
import { evaluateVerseTranslations } from './translation-evaluator.js';
import { recommendRulesForContext, buildProgressiveWordExplanation } from './pedagogy.js';

const MAX_CACHE = 40;
const verseCache = new Map();

function makeVerseKey({ bookId, testament, chapterKey, verseKey, words, verseSummary }) {
  return `${bookId}|${testament}|${chapterKey}|${verseKey}|${words?.length || 0}|${verseSummary?.edition || 'none'}`;
}

/**
 * Ejecuta el análisis completo a nivel de versículo (Motores A, C, D y F)
 * y lo almacena brevemente en caché en memoria.
 */
export function analyzeVerseComplete({
  bookId = '',
  testament = '',
  chapterKey = '',
  verseKey = '',
  words = [],
  wordMap = new Map(),
  verseSummary = null,
  selectedWordId = null,
  allRules = []
} = {}) {
  const baseKey = makeVerseKey({ bookId, testament, chapterKey, verseKey, words, verseSummary });
  let cached = verseCache.get(baseKey);

  if (!cached) {
    const wordAlignments = new Map();
    for (const w of words || []) {
      wordAlignments.set(w.id, evaluateWordAlignment(w, wordMap.get(w.id) || null, verseSummary));
    }
    const verseAlignment = evaluateVerseAlignment(words, wordAlignments, verseSummary);
    const constructions = detectVerseConstructions({
      words,
      wordMap,
      verseSummary,
      bookId,
      chapterKey,
      verseKey
    });
    const translationComparisons = evaluateVerseTranslations({
      bookId,
      chapterKey,
      verseKey,
      words,
      wordMap,
      constructions
    });

    const verseRules = recommendRulesForContext({
      constructions,
      allRules,
      max: 6
    });

    cached = {
      wordAlignments,
      verseAlignment,
      constructions,
      translationComparisons,
      verseRules,
      language: words[0]?.corpusSource === 'HEB' ? 'hebrew' : 'greek',
      hasMacula: Boolean(verseSummary),
      edition: verseSummary?.edition || null
    };

    if (verseCache.size >= MAX_CACHE) {
      const oldest = verseCache.keys().next().value;
      if (oldest) verseCache.delete(oldest);
    }
    verseCache.set(baseKey, cached);
  }

  // Interactive graph updates cleanly with the currently selected word (fast O(N) on 1 verse)
  const syntaxGraph = buildInteractiveSyntaxGraph(words, wordMap, verseSummary, selectedWordId);

  return {
    ...cached,
    syntaxGraph
  };
}

/**
 * Ejecuta el análisis completo a nivel de palabra (Motores A, B, C, E, H).
 */
export function analyzeWordComplete({
  word,
  macula = null,
  morphDetail = null,
  strongEntry = null,
  concReport = null,
  verseAnalysis = null,
  verseSummary = null,
  allRules = []
} = {}) {
  if (!word) return null;

  const alignment = verseAnalysis?.wordAlignments?.get(word.id)
    || evaluateWordAlignment(word, macula, verseSummary);
  const morphAnalysis = buildEnrichedMorphAnalysis(word, morphDetail, macula);
  const semanticAnalysis = buildSemanticAnalysis({ word, macula, strongEntry, concReport });
  const constructions = verseAnalysis?.constructions || [];
  const translationComparisons = verseAnalysis?.translationComparisons || [];
  const recommendedRules = recommendRulesForContext({
    morphAnalysis,
    macula,
    constructions,
    allRules,
    max: 6
  });
  const progressiveSteps = buildProgressiveWordExplanation({
    word,
    macula,
    morphAnalysis,
    semanticAnalysis,
    syntaxGraph: verseAnalysis?.syntaxGraph || null,
    constructions,
    translationComparisons,
    recommendedRules
  });

  return {
    wordId: word.id,
    alignment,
    morphAnalysis,
    semanticAnalysis,
    recommendedRules,
    progressiveSteps
  };
}

export function clearGrammarEngineCache() {
  verseCache.clear();
}
