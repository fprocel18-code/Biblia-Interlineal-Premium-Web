import {
  GREEK_MORPH_FEATURE_WEIGHTS,
  HEBREW_MORPH_FEATURE_WEIGHTS,
  clamp,
  round2,
  round4
} from './math-config.js';

/**
 * Evaluador matemático de morfología normalizado al intervalo [0, 1]:
 *   M(H)  = Σ(aj · wj · xj) / Σ(aj · wj)   ∈ [0, 1] (null si denominador = 0)
 *   CM(H) = rasgos evaluados / rasgos aplicables  ∈ [0, 1]
 *
 * Principios obligatorios:
 * - Solo exige las características pertinentes a cada categoría gramatical.
 * - Un rasgo desconocido se marca como UNKNOWN (aj = 0): se excluye del denominador,
 *   no suma como acierto ni resta como error, y se refleja reduciendo CM(H).
 * - Conserva intactos los valores originales y su procedencia.
 */

const GREEK_APPLICABLE_FEATURES = {
  noun: ['lemma', 'case', 'gender', 'number', 'ending', 'agreement'],
  adjective: ['lemma', 'case', 'gender', 'number', 'ending', 'agreement'],
  article: ['lemma', 'case', 'gender', 'number', 'agreement'],
  pronoun: ['lemma', 'case', 'gender', 'number', 'agreement'],
  numeral: ['lemma', 'case', 'gender', 'number'],
  verb: ['lemma', 'person', 'number', 'tense', 'aspect', 'voice', 'mood', 'verbForm', 'ending'],
  participle: ['lemma', 'case', 'gender', 'number', 'tense', 'aspect', 'voice', 'mood', 'verbForm', 'agreement'],
  infinitive: ['lemma', 'tense', 'aspect', 'voice', 'mood', 'verbForm'],
  preposition: ['lemma'],
  conjunction: ['lemma'],
  particle: ['lemma'],
  adverb: ['lemma'],
  interjection: ['lemma'],
  transliterated: ['lemma'],
  unknown: ['lemma']
};

const HEBREW_APPLICABLE_FEATURES = {
  noun: ['lemma', 'root', 'gender', 'number', 'state', 'suffixPronoun', 'morphFunction'],
  adjective: ['lemma', 'root', 'gender', 'number', 'state', 'morphFunction'],
  numeral: ['lemma', 'gender', 'number', 'state', 'morphFunction'],
  verb: ['lemma', 'root', 'binyan', 'conjugation', 'person', 'gender', 'number', 'verbForm', 'morphFunction'],
  pronoun: ['lemma', 'person', 'gender', 'number', 'morphFunction'],
  preposition: ['lemma', 'prefix', 'suffixPronoun', 'morphFunction'],
  conjunction: ['lemma', 'prefix', 'morphFunction'],
  article: ['lemma', 'prefix', 'morphFunction'],
  dir_obj_marker: ['lemma', 'morphFunction'],
  adverb: ['lemma', 'morphFunction'],
  interrogative: ['lemma', 'morphFunction'],
  interjection: ['lemma', 'morphFunction'],
  unknown: ['lemma']
};

export function getApplicableMorphFeatures(pos, language = 'greek') {
  const table = language === 'hebrew' ? HEBREW_APPLICABLE_FEATURES : GREEK_APPLICABLE_FEATURES;
  return table[pos] || table.unknown;
}

export function evaluateMorphologyScore({
  language = 'greek',
  pos = 'unknown',
  featureScores = {},
  featureNotes = {},
  weights = null,
  applicableOverride = null
}) {
  const defaultWeights = language === 'hebrew' ? HEBREW_MORPH_FEATURE_WEIGHTS : GREEK_MORPH_FEATURE_WEIGHTS;
  const wMap = weights ? { ...defaultWeights, ...weights } : defaultWeights;
  const applicable = Array.isArray(applicableOverride) && applicableOverride.length
    ? [...new Set(applicableOverride)]
    : getApplicableMorphFeatures(pos, language);

  let weightedSum = 0;
  let weightTotal = 0;
  let evaluatedCount = 0;
  const unknownFeatures = [];
  const breakdown = [];

  for (const feat of applicable) {
    const w = Number.isFinite(wMap[feat]) && wMap[feat] >= 0 ? wMap[feat] : 1.0;
    const rawVal = featureScores[feat];
    if (rawVal === null || rawVal === undefined || rawVal === '' || rawVal === 'UNKNOWN' || !Number.isFinite(Number(rawVal))) {
      unknownFeatures.push(feat);
      breakdown.push({
        feature: feat,
        weight: round2(w),
        available: 0,
        compatibility: null,
        status: 'UNKNOWN',
        note: featureNotes[feat] || 'Rasgo no disponible en los datos locales; excluido del denominador.'
      });
      continue;
    }
    const mi = clamp(Number(rawVal), 0, 1);
    weightedSum += w * mi;
    weightTotal += w;
    evaluatedCount++;
    breakdown.push({
      feature: feat,
      weight: round2(w),
      available: 1,
      compatibility: round4(mi),
      contribution: round4(w * mi),
      status: mi >= 0.8 ? 'MATCH' : mi >= 0.4 ? 'PARTIAL' : 'MISMATCH',
      note: featureNotes[feat] || ''
    });
  }

  const applicableCount = applicable.length;
  const coverage = applicableCount > 0 ? round4(evaluatedCount / applicableCount) : 0;
  const available = weightTotal > 0;
  const score = available ? round4(clamp(weightedSum / weightTotal, 0, 1)) : null;

  const explanation = available
    ? `M = ${score} [0,1] (Σaj·wj·xj=${round4(weightedSum)}, Σaj·wj=${round4(weightTotal)}), cobertura CM = ${round4(coverage)} (${evaluatedCount}/${applicableCount}${unknownFeatures.length ? `; no evaluables: ${unknownFeatures.join(', ')}` : ''}).`
    : `M no evaluable: ninguno de los ${applicableCount} rasgos aplicables para «${pos}» dispone de dato verificable (CM = 0).`;

  return {
    formula: 'M(H) = Σ(aj × wj × xj) / Σ(aj × wj)',
    coverageFormula: 'CM(H) = rasgos evaluados / rasgos aplicables',
    language,
    pos,
    available,
    score,
    coverage,
    evaluatedCount,
    applicableCount,
    unknownFeatures,
    weightedSum: round4(weightedSum),
    weightTotal: round4(weightTotal),
    breakdown,
    explanation
  };
}

export function buildTokenMorphFeatureScores(token, language = 'greek', context = {}) {
  if (!token) return { featureScores: {}, featureNotes: {} };
  const scores = {};
  const notes = {};

  if (language === 'hebrew') {
    scores.lemma = token.lemma ? 1 : null;
    notes.lemma = token.lemma ? `Lema documentado: ${token.lemma}` : 'Lema ausente';

    scores.root = token.consonantalLemma ? 1 : null;
    notes.root = token.consonantalLemma ? `Base consonántica: ${token.consonantalLemma}` : 'Sin base consonántica';

    scores.binyan = token.binyan ? 1 : null;
    scores.conjugation = token.conjugation ? (token.conjugation === 'qatal' || token.conjugation === 'yiqtol' ? 0.85 : 1) : null;
    if (token.conjugation === 'qatal' || token.conjugation === 'yiqtol') {
      notes.conjugation = `Conjugación ${token.conjugation} identificada; valor temporal/aspectual abierto al contexto.`;
    }
    scores.person = token.person ? 1 : null;
    scores.gender = token.gender ? 1 : null;
    scores.number = token.isElohimLikePlural ? 0.75 : (token.number ? 1 : null);
    if (token.isElohimLikePlural) {
      notes.number = 'Plural morfológico cuya concordancia con verbo singular admite lectura de intensidad o majestad.';
    }
    scores.state = token.state && token.state !== 'indeterminado'
      ? (token.features?.hasVocalization ? 1 : 0.65)
      : null;
    if (token.state && !token.features?.hasVocalization) {
      notes.state = 'Sin vocalización: el estado absoluto/constructo requiere confirmación contextual.';
    }
    scores.suffixPronoun = token.suffixPronoun ? 1 : null;
    scores.prefix = token.isInseparablePrefix ? 1 : (token.pos === 'preposition' || token.pos === 'conjunction' || token.pos === 'article' ? 0.8 : null);
    scores.verbForm = token.pos === 'verb' && token.conjugation ? 1 : null;
    scores.morphFunction = token.pos && token.pos !== 'unknown' ? 1 : null;
    if (context.agreement !== undefined) scores.agreement = context.agreement;
    return { featureScores: scores, featureNotes: notes };
  }

  scores.lemma = token.lemma ? 1 : null;
  notes.lemma = token.lemma ? `Lema documentado: ${token.lemma}` : 'Lema ausente';

  const isNeutSyncretic = token.gender === 'neutro' && (token.case === 'nominativo' || token.case === 'acusativo');
  const isIndeclinable = token.declension === 'indeclinable';
  scores.case = token.case
    ? (isIndeclinable ? 0.4 : isNeutSyncretic ? 0.75 : 1)
    : null;
  if (isNeutSyncretic) {
    notes.case = 'Sincretismo morfológico neutro (nominativo y acusativo comparten forma).';
  } else if (isIndeclinable) {
    notes.case = 'Forma indeclinable: el caso no se deduce de la terminación propia.';
  }

  scores.gender = token.gender ? 1 : null;
  scores.number = token.number ? 1 : null;
  scores.person = token.person ? 1 : null;
  scores.tense = token.tense ? 1 : null;
  scores.aspect = token.aspect ? 1 : null;

  const voiceSyncretic = Boolean(token.isVoiceAmbiguous || token.hasVoiceSyncretism);
  scores.voice = token.voice
    ? (voiceSyncretic ? 0.55 : token.voice === 'deponente' ? 0.75 : 1)
    : null;
  if (voiceSyncretic) {
    notes.voice = 'Sincretismo morfológico medio/pasivo: la misma terminación admite ambas voces.';
  } else if (token.voice === 'deponente') {
    notes.voice = 'Forma catalogada como deponente; conviene contrastar matiz medio y activo.';
  }

  scores.mood = token.mood ? 1 : null;
  scores.verbForm = (token.isFiniteVerb || token.pos === 'participle' || token.pos === 'infinitive') ? 1 : null;
  scores.ending = token.morphCode ? (isIndeclinable ? 0.4 : voiceSyncretic || isNeutSyncretic ? 0.7 : 1) : null;
  scores.agreement = context.agreement !== undefined ? context.agreement : null;
  if (context.agreementNote) notes.agreement = context.agreementNote;

  return { featureScores: scores, featureNotes: notes };
}
