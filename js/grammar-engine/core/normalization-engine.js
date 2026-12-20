/**
 * Normalización no destructiva para griego koiné y hebreo bíblico.
 * Preserva SIEMPRE el texto original y los diacríticos en campos separados.
 */

const GREEK_COMBINING_RX = /[\u0300-\u036f]/g;
const GREEK_PUNCT_RX = /[·.,;:!?¶[\]()ʼ'"«»“”]/g;

// Unicode bíblico hebreo:
// U+0591–U+05AF: acentos de cantilación (te'amim)
// U+05B0–U+05BD, U+05BF, U+05C1–U+05C2, U+05C4–U+05C5, U+05C7: niqqud / dagesh / shewa / shin-sin dots
// U+05BE: maqaf (־)
// U+05C0: paseq
// U+05C3: sof pasuq (׃)
// U+05C6: nun hafukha
const HEBREW_CANTILLATION_RX = /[\u0591-\u05AF\u05C0\u05C6]/g;
const HEBREW_NIQQUD_RX = /[\u05B0-\u05BD\u05BF\u05C1-\u05C2\u05C4-\u05C5\u05C7]/g;
const HEBREW_ALL_MARKS_RX = /[\u0591-\u05C7]/g;
const HEBREW_DAGESH_RX = /\u05BC/;
const HEBREW_SHEWA_RX = /\u05B0/;
const HEBREW_MAQAF = '\u05BE';
const HEBREW_SOF_PASUQ = '\u05C3';

export function normalizeGreekWord(rawForm) {
  const original = String(rawForm || '');
  const nfc = original.normalize('NFC');
  const nfd = original.normalize('NFD');
  const stripped = nfd.replace(GREEK_COMBINING_RX, '').toLowerCase();
  const normalizedKey = stripped.replace(/ς/g, 'σ').replace(GREEK_PUNCT_RX, '').trim();
  const hasElision = /[ʼ'’]$/.test(nfc.trim());
  const hasIotaSubscript = /[\u0345]/.test(nfd) || /[ᾳῃῳᾼῌῼ]/.test(nfc);
  const hasRoughBreathing = /\u0314/.test(nfd);
  const hasSmoothBreathing = /\u0313/.test(nfd);
  return {
    original,
    nfc,
    stripped,
    normalizedKey,
    features: {
      hasElision,
      hasIotaSubscript,
      hasRoughBreathing,
      hasSmoothBreathing,
      isPunctuated: GREEK_PUNCT_RX.test(original)
    }
  };
}

export function normalizeHebrewWord(rawForm) {
  const original = String(rawForm || '');
  const nfc = original.normalize('NFC');
  const withoutCantillation = nfc.replace(HEBREW_CANTILLATION_RX, '');
  const consonantal = nfc
    .replace(HEBREW_ALL_MARKS_RX, '')
    .replace(/\u05BE/g, '')
    .replace(/\u05C3/g, '')
    .trim();
  const niqqudMarks = nfc.match(HEBREW_NIQQUD_RX) || [];
  const cantillationMarks = nfc.match(HEBREW_CANTILLATION_RX) || [];
  const hasDagesh = HEBREW_DAGESH_RX.test(nfc);
  const hasShewa = HEBREW_SHEWA_RX.test(nfc);
  const hasMaqaf = nfc.includes(HEBREW_MAQAF);
  const hasSofPasuq = nfc.includes(HEBREW_SOF_PASUQ);
  const hasVocalization = niqqudMarks.length > 0;
  return {
    original,
    nfc,
    withoutCantillation: withoutCantillation.replace(/\u05C3/g, '').trim(),
    consonantal,
    normalizedKey: consonantal,
    features: {
      hasVocalization,
      niqqudCount: niqqudMarks.length,
      cantillationCount: cantillationMarks.length,
      hasDagesh,
      hasShewa,
      hasMaqaf,
      hasSofPasuq
    }
  };
}

export function normalizeVerseTexts(words = [], language = 'greek') {
  const originalText = words.map((w) => w.greekForm || '').join(' ').trim();
  if (language === 'hebrew') {
    const vocalizedNoCant = words.map((w) => normalizeHebrewWord(w.greekForm).withoutCantillation).filter(Boolean).join(' ');
    const consonantalText = words.map((w) => normalizeHebrewWord(w.greekForm).consonantal).filter(Boolean).join(' ');
    return { originalText, vocalizedNoCant, normalizedText: consonantalText };
  }
  const normalizedText = words.map((w) => normalizeGreekWord(w.greekForm).normalizedKey).filter(Boolean).join(' ');
  return { originalText, normalizedText };
}
