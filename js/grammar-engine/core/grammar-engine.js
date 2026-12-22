import { ENGINE_VERSION, LANGUAGES } from './constants.js';
import { detectVerseLanguage } from './language-detector.js';
import { runGreekExpertAnalysis } from '../greek/greek-engine.js';
import { runHebrewExpertAnalysis } from '../hebrew/hebrew-engine.js';
import { getCachedAnalysis, setCachedAnalysis } from '../offline/offline-manager.js';

/**
 * Orquestador principal del Motor Gramatical Experto.
 * Selecciona el motor independiente (griego koiné o hebreo bíblico)
 * y mantiene compatibilidad con el resto de la aplicación.
 */
export function analyzeVerseExpert(words = [], options = {}) {
  const language = options.language || detectVerseLanguage(words);
  const verseId = options.verseId || 'unknown';
  const ctxTag = `${options.lexicon ? 'L1' : 'L0'}:${options.lemmaIndex ? 'I1' : 'I0'}:${Array.isArray(options.passageWords) ? options.passageWords.length : 0}`;
  const cacheKey = `${ENGINE_VERSION}|${language}|${verseId}|${ctxTag}|${words.map((w) => `${w.greekForm}:${w.morphCode}`).join('|')}`;

  if (options.useCache !== false) {
    const hit = getCachedAnalysis(cacheKey);
    if (hit) return hit;
  }

  let report;
  if (language === LANGUAGES.HEBREW) {
    report = runHebrewExpertAnalysis(words, { ...options, verseId });
  } else {
    report = runGreekExpertAnalysis(words, { ...options, verseId });
  }

  if (options.useCache !== false) {
    setCachedAnalysis(cacheKey, report);
  }
  return report;
}

export { ENGINE_VERSION, LANGUAGES };
