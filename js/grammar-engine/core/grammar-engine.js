import { ENGINE_VERSION, LANGUAGES } from './constants.js';
import { detectVerseLanguage } from './language-detector.js';
import { runGreekExpertAnalysis } from '../greek/greek-engine.js';
import { runHebrewExpertAnalysis } from '../hebrew/hebrew-engine.js';
import { getCachedAnalysis, setCachedAnalysis } from '../offline/offline-manager.js';
import { buildLinguisticResult, buildUIResult } from './linguistic-presenter.js';

/**
 * Filtra estructuralmente cualquier opción doctrinal, confesional o teológica
 * para garantizar neutralidad verificable: dichas preferencias jamás entran
 * en la caché ni en el cálculo lingüístico.
 */
function stripNonLinguisticOptions(options = {}) {
  const {
    doctrinalPreference,
    denomination,
    userReligion,
    confessionalBias,
    theologicalPreference,
    preferredTranslation,
    apologeticGoal,
    ...linguisticOptions
  } = options || {};
  return linguisticOptions;
}

/**
 * Orquestador principal del Motor Lingüístico Interno (capa A: InternalResult).
 * Selecciona el motor independiente (griego koiné o hebreo bíblico).
 */
export function analyzeVerseExpert(words = [], options = {}) {
  const cleanOpts = stripNonLinguisticOptions(options);
  const language = cleanOpts.language || detectVerseLanguage(words);
  const verseId = cleanOpts.verseId || 'unknown';
  const ctxTag = `${cleanOpts.lexicon ? 'L1' : 'L0'}:${cleanOpts.lemmaIndex ? 'I1' : 'I0'}:${Array.isArray(cleanOpts.passageWords) ? cleanOpts.passageWords.length : 0}`;
  const cacheKey = `${ENGINE_VERSION}|${language}|${verseId}|${ctxTag}|${words.map((w) => `${w.greekForm}:${w.morphCode}`).join('|')}`;

  if (cleanOpts.useCache !== false) {
    const hit = getCachedAnalysis(cacheKey);
    if (hit) return hit;
  }

  let report;
  if (language === LANGUAGES.HEBREW) {
    report = runHebrewExpertAnalysis(words, { ...cleanOpts, verseId });
  } else {
    report = runGreekExpertAnalysis(words, { ...cleanOpts, verseId });
  }

  if (cleanOpts.useCache !== false) {
    setCachedAnalysis(cacheKey, report);
  }
  return report;
}

/**
 * Flujo completo de 3 capas para presentación segura:
 *   InternalResult → LinguisticResult → UIResult
 * La interfaz de usuario recibe únicamente UIResult (sin fórmulas ni puntuaciones).
 */
export function analyzeVerseForUI(words = [], options = {}) {
  const internalResult = analyzeVerseExpert(words, options);
  const linguisticResult = buildLinguisticResult(internalResult);
  return buildUIResult(linguisticResult);
}

export { ENGINE_VERSION, LANGUAGES, buildLinguisticResult, buildUIResult };
