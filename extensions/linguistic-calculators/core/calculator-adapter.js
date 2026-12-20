/**
 * Adaptador central de SOLO LECTURA para Calculadoras Lingüísticas.
 * Reutiliza los motores originales de js/grammar-engine/ y las extensiones
 * previas de extensions/engine/ sin duplicar lógica ni modificar ningún archivo.
 */
import {
  fetchLocalData,
  buildMaculaLookupMap,
  matchMaculaTokens,
  extractWordsForVerse,
  getNeighborVerses,
  runExistingExpertEngine,
  getExistingExpertRules,
  normalizeTokenForLanguage,
  resolveParallelVerseRow,
  EXPLANATION_LEVELS,
  HYPOTHESIS_STATUS
} from '../../engine/extension-adapter.js';
import {
  MATCH_CLASSES,
  BUILTIN_PATTERNS,
  buildMorphToken,
  searchPatternsInBooks,
  splitVerseIntoClauses,
  getDefaultClauseIndex,
  searchSimilarClausesInBooks
} from '../../engine/grammar-pattern-search.js';
import { comparePatterns } from '../../engine/pattern-comparison-engine.js';
import { buildNeutralComparisonReport, NEUTRAL_LABELS } from '../../engine/interpretation-comparison-engine.js';
import { buildVerseContextSnapshot, compareVerseContexts } from '../../engine/context-comparison-engine.js';
import { buildEvidenceChain, TRACE_LAYERS } from '../../engine/evidence-explorer.js';
import { buildReadOnlyRuleCatalog, queryRules, summarizeRuleCatalog } from '../../engine/grammar-rule-explorer.js';
import {
  computeWordAndLemmaStats,
  computeMorphDistribution,
  computeConstructionDistribution,
  computePatternComparisonStats
} from '../../engine/linguistic-statistics.js';
import { generateVerseExercises } from '../../learning/practice-generator.js';
import {
  loadLearningProgress,
  recordExerciseAttempt,
  markVerseStudied,
  markConceptReviewed,
  getLearningSummary
} from '../../learning/learning-progress-extension.js';

const DEFAULT_DATA_BASE = '../../../data/';

/**
 * Normaliza un código Strong a formato canónico de shard (ej. "G00305" -> "G305", "h4191" -> "H4191").
 */
export function normalizeStrongCode(raw) {
  if (!raw) return null;
  const m = /^([GH])0*(\d+)/i.exec(String(raw).trim().toUpperCase());
  if (!m) return null;
  const num = parseInt(m[2], 10);
  if (Number.isNaN(num)) return null;
  return `${m[1]}${num}`;
}

/**
 * Calcula la ruta del shard de concordancia (misma convención num % 20 que js/data-loader.js).
 */
export function getConcordanceShardPath(strongCode, language) {
  const canon = normalizeStrongCode(strongCode);
  const dir = language === 'hebrew' ? 'concordance_hebrew' : 'concordance_greek';
  if (!canon) return `${dir}/uncoded.json`;
  const num = parseInt(canon.slice(1), 10);
  if (Number.isNaN(num)) return `${dir}/uncoded.json`;
  return `${dir}/shard_${num % 20}.json`;
}

/**
 * Busca una entrada en el diccionario Strong local cargado en memoria.
 */
export function lookupStrongDictEntry(dictArray, strongCode) {
  const canon = normalizeStrongCode(strongCode);
  if (!canon || !Array.isArray(dictArray)) return null;
  const targetId = canon.toLowerCase();
  const entry = dictArray.find((item) => String(item.id || '').toLowerCase() === targetId);
  if (!entry) return null;
  return {
    id: canon,
    lexicalForm: entry.lexical_form || '',
    transliteration: entry.transliterated_lexical_form || '',
    phonetic: entry.phonetic_spelling || '',
    partOfSpeech: entry.part_of_speech || '',
    definition: entry.definition || '',
    origin: entry.origin || '',
    usage: entry.usage || ''
  };
}

/**
 * Carga un archivo local desde ../../data/ por defecto (100 % offline).
 */
export async function fetchCalcData(relPath, dataBase = DEFAULT_DATA_BASE) {
  return fetchLocalData(relPath, dataBase);
}

/**
 * Obtiene la lista de reglas aplicadas compatible con la forma real de analyzeVerseExpert()
 * (`rulesApplied` en el motor actual).
 */
export function extractAppliedRules(expertReport) {
  if (!expertReport) return [];
  if (Array.isArray(expertReport.rulesApplied)) return expertReport.rulesApplied;
  if (Array.isArray(expertReport.appliedRules)) return expertReport.appliedRules;
  return [];
}

/**
 * Obtiene los avisos de datos ausentes/limitaciones del reporte del motor experto.
 */
export function extractLimitations(expertReport) {
  if (!expertReport) return [];
  if (Array.isArray(expertReport.missingDataNotices)) return expertReport.missingDataNotices;
  if (Array.isArray(expertReport.limitations)) return expertReport.limitations;
  return [];
}

export {
  fetchLocalData,
  buildMaculaLookupMap,
  matchMaculaTokens,
  extractWordsForVerse,
  getNeighborVerses,
  runExistingExpertEngine,
  getExistingExpertRules,
  normalizeTokenForLanguage,
  resolveParallelVerseRow,
  EXPLANATION_LEVELS,
  HYPOTHESIS_STATUS,
  MATCH_CLASSES,
  BUILTIN_PATTERNS,
  buildMorphToken,
  searchPatternsInBooks,
  splitVerseIntoClauses,
  getDefaultClauseIndex,
  searchSimilarClausesInBooks,
  comparePatterns,
  buildNeutralComparisonReport,
  NEUTRAL_LABELS,
  buildVerseContextSnapshot,
  compareVerseContexts,
  buildEvidenceChain,
  TRACE_LAYERS,
  buildReadOnlyRuleCatalog,
  queryRules,
  summarizeRuleCatalog,
  computeWordAndLemmaStats,
  computeMorphDistribution,
  computeConstructionDistribution,
  computePatternComparisonStats,
  generateVerseExercises,
  loadLearningProgress,
  recordExerciseAttempt,
  markVerseStudied,
  markConceptReviewed,
  getLearningSummary
};
