import { normalizeGreekWord } from '../core/normalization-engine.js';
import { EVIDENCE_TYPE } from '../core/constants.js';
import { createEvidence } from '../core/evidence-engine.js';
import { evaluateMorphologyScore, buildTokenMorphFeatureScores } from '../math/morphology-evaluator.js';

const CASE_CODES = { N: 'nominativo', G: 'genitivo', D: 'dativo', A: 'acusativo', V: 'vocativo' };
const NUM_CODES = { S: 'singular', D: 'dual', P: 'plural' };
const GEN_CODES = { M: 'masculino', F: 'femenino', N: 'neutro' };

function extractFeature(lower, list) {
  for (const [needle, value] of list) {
    if (lower.includes(needle)) return value;
  }
  return null;
}

/**
 * Extrae rasgos morfológicos estructurados de una palabra griega SIN inventar datos.
 * Conserva explícitamente las ambigüedades morfológicas (p. ej. voz media/pasiva,
 * deponente, declinación indeclinable, neutro nom./acus. sin desambiguar).
 */
export function parseGreekMorphology(word) {
  const analysis = String(word.morphAnalysisEs || '');
  const lower = analysis.toLowerCase();
  const code = String(word.morphCode || '').trim();
  const norm = normalizeGreekWord(word.greekForm);
  const normLemma = normalizeGreekWord(word.lemma);

  let pos = 'unknown';
  if (lower.includes('participio')) pos = 'participle';
  else if (lower.includes('infinitivo')) pos = 'infinitive';
  else if (lower.includes('verbo')) pos = 'verb';
  else if (lower.includes('artículo')) pos = 'article';
  else if (lower.includes('sustantivo')) pos = 'noun';
  else if (lower.includes('adjetivo')) pos = 'adjective';
  else if (lower.includes('pronombre')) pos = 'pronoun';
  else if (lower.includes('preposición')) pos = 'preposition';
  else if (lower.includes('conjunción')) pos = 'conjunction';
  else if (lower.includes('partícula')) pos = 'particle';
  else if (lower.includes('adverbio')) pos = 'adverb';
  else if (lower.includes('interjección')) pos = 'interjection';
  else if (lower.includes('numeral')) pos = 'numeral';
  else if (lower.includes('hebrea') || lower.includes('aramea')) pos = 'transliterated';

  const kase = extractFeature(lower, [
    ['nominativo', 'nominativo'],
    ['genitivo', 'genitivo'],
    ['dativo', 'dativo'],
    ['acusativo', 'acusativo'],
    ['vocativo', 'vocativo']
  ]);
  const number = extractFeature(lower, [
    ['singular', 'singular'],
    ['plural', 'plural'],
    ['dual', 'dual']
  ]);
  const gender = extractFeature(lower, [
    ['masculino', 'masculino'],
    ['femenino', 'femenino'],
    ['neutro', 'neutro']
  ]);
  const person = extractFeature(lower, [
    ['1.ª', '1'],
    ['2.ª', '2'],
    ['3.ª', '3']
  ]);
  const tense = extractFeature(lower, [
    ['pluscuamperfecto', 'pluscuamperfecto'],
    ['perfecto', 'perfecto'],
    ['imperfecto', 'imperfecto'],
    ['presente', 'presente'],
    ['aoristo', 'aoristo'],
    ['futuro', 'futuro']
  ]);
  const mood = extractFeature(lower, [
    ['indicativo', 'indicativo'],
    ['subjuntivo', 'subjuntivo'],
    ['imperativo', 'imperativo'],
    ['optativo', 'optativo'],
    ['participio', 'participio'],
    ['infinitivo', 'infinitivo']
  ]);

  let voice = null;
  let isVoiceAmbiguous = false;
  if (lower.includes('deponente pasivo')) voice = 'deponente pasivo';
  else if (lower.includes('deponente medio/pasivo') || lower.includes('deponente')) voice = 'deponente';
  else if (lower.includes('media o pasiva') || lower.includes('media/pasiva')) {
    voice = 'media/pasiva';
    isVoiceAmbiguous = true;
  } else if (lower.includes('media')) {
    voice = 'media';
  } else if (lower.includes('pasiva')) {
    voice = 'pasiva';
  } else if (lower.includes('activa')) {
    voice = 'activa';
  }

  let aspect = null;
  if (tense === 'presente' || tense === 'imperfecto') aspect = 'imperfectivo';
  else if (tense === 'aoristo') aspect = 'perfectivo';
  else if (tense === 'perfecto' || tense === 'pluscuamperfecto') aspect = 'estativo';
  else if (tense === 'futuro') aspect = 'expectativa';

  let declension = null;
  if (code.startsWith('N1')) declension = '1.ª declinación';
  else if (code.startsWith('N2')) declension = '2.ª declinación';
  else if (code.startsWith('N3')) declension = '3.ª declinación';
  else if (code === 'N' || code.endsWith('-PRI') || lower.includes('indeclinable')) declension = 'indeclinable';

  const isProper = lower.includes('nombre propio') || lower.includes('(lugar)') || code.endsWith('-P') || code.endsWith('-L') ||
    (/^[Α-Ω]/.test(word.lemma || '') && pos === 'noun');

  const pronounType = pos === 'pronoun'
    ? extractFeature(lower, [
        ['reflexivo', 'reflexivo'],
        ['recíproco', 'recíproco'],
        ['demostrativo', 'demostrativo'],
        ['relativo indefinido', 'relativo indefinido'],
        ['relativo', 'relativo'],
        ['interrogativo/indefinido', 'interrogativo/indefinido'],
        ['interrogativo', 'interrogativo'],
        ['indefinido', 'indefinido'],
        ['posesivo', 'posesivo'],
        ['personal', 'personal']
      ])
    : null;

  const degree = lower.includes('superlativo')
    ? 'superlativo'
    : lower.includes('comparativo')
    ? 'comparativo'
    : (pos === 'adjective' ? 'positivo' : null);

  const verbClass = (() => {
    if (!code.startsWith('V')) return null;
    if (code.startsWith('V2')) return 'contracto en -έω';
    if (code.startsWith('V3')) return 'contracto en -άω';
    if (code.startsWith('V4')) return 'contracto en -όω';
    if (/^V[5678]/.test(code)) return 'verbo en -μι';
    if (code.startsWith('V9')) return 'verbo irregular εἰμί / εἶμι';
    if (code.includes('-2') || code.startsWith('VB') || code.startsWith('VZ') || lower.includes('(2.º)')) return 'aoristo 2.º';
    return null;
  })();

  const copVerbForms = [
    'ην', 'ησ', 'ησθα', 'ημην', 'ημεν', 'ητε', 'ησαν',
    'εστιν', 'εστι', 'ειμι', 'ει', 'εσμεν', 'εστε', 'εισιν', 'εισι',
    'εσται', 'εσομαι', 'εση', 'εσομεθα', 'εσεσθε', 'εσονται',
    'ειναι', 'ων', 'ουσα', 'ον',
    'η', 'ω', 'ωμεν', 'ωσιν', 'ωσι',
    'γεγονεν', 'εγενετο', 'εγενοντο', 'γενηται', 'γινεται', 'γινομαι', 'γινονται',
    'υπαρχει', 'υπαρχω', 'υπαρχουσιν', 'υπαρχουσι', 'υπαρχοντες', 'υπαρχων'
  ];
  const isCopulativeLemma = ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι', 'ὑπάρχω'].includes(normLemma.normalizedKey) ||
    ['εἰμί', 'γίγνομαι', 'γίνομαι', 'ὑπάρχω'].includes(word.lemma) ||
    (pos === 'verb' && copVerbForms.includes(norm.normalizedKey));

  // Detectar sincretismo morfológico medio/pasivo REAL en griego koiné
  // (independiente de si el corpus etiqueta solo 'pasiva' o solo 'media'):
  // En presente e imperfecto (y también en perfecto/pluscuamperfecto), las terminaciones
  // medias y pasivas son morfológicamente idénticas.
  const isSyncreticTense = ['presente', 'imperfecto', 'perfecto', 'pluscuamperfecto'].includes(tense);
  const isMPForm = voice === 'media' || voice === 'pasiva' || voice === 'media/pasiva';
  const hasVoiceSyncretism = isSyncreticTense && isMPForm && (pos === 'verb' || pos === 'participle' || pos === 'infinitive');

  // Detectar ambigüedades morfológicas reales que deben preservarse
  const alternatives = [];
  if (isVoiceAmbiguous || hasVoiceSyncretism) {
    alternatives.push({
      dimension: 'voz',
      label: 'Sincretismo morfológico: voz media vs. voz pasiva',
      detail: isVoiceAmbiguous
        ? `La forma «${word.greekForm}» (${code}) comparte terminación para voz media y pasiva. Solo el contexto (agente con ὑπό, transitividad, sentido del verbo) permite orientar una u otra.`
        : `Aunque el corpus etiqueta «${word.greekForm}» (${code}) como voz ${voice}, morfológicamente en ${tense} las terminaciones media y pasiva son idénticas en griego koiné. La etiqueta del corpus refleja una decisión editorial/contextual, no una marca formal exclusiva.`,
      options: ['media (interés/participación del sujeto)', 'pasiva (el sujeto recibe la acción)'],
      corpusAnnotatedVoice: voice
    });
  }
  if (voice === 'deponente') {
    alternatives.push({
      dimension: 'voz',
      label: 'Deponente vs. voz media auténtica',
      detail: 'Algunos verbos catalogados tradicionalmente como deponentes conservan matiz de voz media (participación del sujeto).',
      options: ['sentido activo (lexicográfico)', 'matiz medio de afectación del sujeto']
    });
  }
  if (gender === 'neutro' && (kase === 'nominativo' || kase === 'acusativo')) {
    alternatives.push({
      dimension: 'caso',
      label: 'Sincretismo morfológico neutro (Nominativo / Acusativo)',
      detail: 'En griego los sustantivos, artículos, adjetivos y pronombres neutros tienen la misma forma en nominativo y acusativo; la etiqueta del corpus resuelve por sintaxis, pero conviene comprobar el verbo.',
      options: ['nominativo (sujeto/predicado)', 'acusativo (objeto directo/extensión)']
    });
  }
  if (pronounType === 'interrogativo/indefinido') {
    alternatives.push({
      dimension: 'pronombre',
      label: 'Interrogativo (τίς) vs. indefinido (τις)',
      detail: 'Se distinguen por el acento y la posición en la cláusula; conviene verificar la acentuación en el texto original.',
      options: ['interrogativo («¿quién/qué?»)', 'indefinido («alguien/algo/cierto»)']
    });
  }
  if (declension === 'indeclinable') {
    alternatives.push({
      dimension: 'caso',
      label: 'Forma indeclinable sin marca de caso propia',
      detail: 'El caso no se lee en la terminación de esta palabra; debe determinarse por el artículo, la preposición o la relación sintáctica.',
      options: ['función fijada por artículo/preposición', 'indeterminado si carece de determinante']
    });
  }
  if (pos === 'unknown' || !code) {
    alternatives.push({
      dimension: 'morfología',
      label: 'Análisis morfológico insuficiente',
      detail: 'El corpus no aporta etiqueta morfológica completa para esta unidad.',
      options: ['indeterminado']
    });
  }

  const morphSource = word.corpusSource === 'NT'
    ? ((word.editionTag || '').toUpperCase().includes('HGIB') || word.betaCode?.includes('TAGNT') ? 'STEPBible TAGNT / HGIB' : 'STEPBible TAGNT')
    : 'CCAT/CATSS lxxmorph';

  const evidence = [
    createEvidence({
      type: EVIDENCE_TYPE.MORPHOLOGY,
      label: `Etiqueta morfológica: ${code || 'sin código'}`,
      detail: `${analysis || 'sin dato'} (lema: ${word.lemma || 'sin dato'}).`,
      source: morphSource,
      wordIds: [word.id]
    })
  ];

  const baseToken = {
    id: word.id,
    position: word.position,
    original: norm.original,
    normalized: norm.normalizedKey,
    lemma: word.lemma || '',
    normalizedLemma: normLemma.normalizedKey,
    glossEs: word.glossEs || 'sin dato',
    strongsId: word.strongsId || 'sin dato',
    morphCode: code,
    morphAnalysisEs: analysis,
    source: morphSource,
    pos,
    case: kase,
    number,
    gender,
    person,
    tense,
    aspect,
    voice,
    mood,
    declension,
    degree,
    pronounType,
    verbClass,
    isProper,
    isCopulativeLemma,
    isFiniteVerb: pos === 'verb',
    isVoiceAmbiguous,
    hasVoiceSyncretism,
    corpusAnnotatedVoice: voice,
    features: norm.features,
    alternatives,
    evidence
  };

  const { featureScores, featureNotes } = buildTokenMorphFeatureScores(baseToken, 'greek');
  baseToken.morphMath = evaluateMorphologyScore({
    language: 'greek',
    pos: baseToken.pos,
    featureScores,
    featureNotes
  });

  return baseToken;
}

export function decodeGreekCaseFromCode(ch) {
  return CASE_CODES[ch] || null;
}

export function decodeGreekNumberFromCode(ch) {
  return NUM_CODES[ch] || null;
}

export function decodeGreekGenderFromCode(ch) {
  return GEN_CODES[ch] || null;
}
