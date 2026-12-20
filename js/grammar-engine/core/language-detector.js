import { LANGUAGES } from './constants.js';
import { isHebrewMorphCode } from '../../hebrew-morph.js';

const HEBREW_CHAR_RX = /[\u0590-\u05FF]/;
const GREEK_CHAR_RX = /[\u0370-\u03FF\u1F00-\u1FFF]/;

/**
 * Detecta de forma independiente el idioma lingüístico de una palabra o versículo.
 * Nunca mezcla reglas griegas y hebreas.
 */
export function detectWordLanguage(word) {
  if (!word) return LANGUAGES.UNKNOWN;
  if (word.corpusSource === 'HEB') return LANGUAGES.HEBREW;
  if (word.corpusSource === 'LXX' || word.corpusSource === 'NT') return LANGUAGES.GREEK;
  if (isHebrewMorphCode(word.morphCode)) return LANGUAGES.HEBREW;
  const text = `${word.greekForm || ''} ${word.lemma || ''}`;
  if (HEBREW_CHAR_RX.test(text)) return LANGUAGES.HEBREW;
  if (GREEK_CHAR_RX.test(text)) return LANGUAGES.GREEK;
  return LANGUAGES.UNKNOWN;
}

export function detectVerseLanguage(words = []) {
  if (!Array.isArray(words) || !words.length) return LANGUAGES.UNKNOWN;
  let greekCount = 0;
  let hebrewCount = 0;
  for (const w of words) {
    const lang = detectWordLanguage(w);
    if (lang === LANGUAGES.HEBREW) hebrewCount++;
    else if (lang === LANGUAGES.GREEK) greekCount++;
  }
  if (hebrewCount > 0 && hebrewCount >= greekCount) return LANGUAGES.HEBREW;
  if (greekCount > 0) return LANGUAGES.GREEK;
  return LANGUAGES.UNKNOWN;
}
