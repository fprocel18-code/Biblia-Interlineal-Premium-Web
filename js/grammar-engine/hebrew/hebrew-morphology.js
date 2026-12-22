import { normalizeHebrewWord } from '../core/normalization-engine.js';
import { EVIDENCE_TYPE } from '../core/constants.js';
import { createEvidence } from '../core/evidence-engine.js';
import { parseHebrewMorph } from '../../hebrew-morph.js';
import { evaluateMorphologyScore, buildTokenMorphFeatureScores } from '../math/morphology-evaluator.js';

const BINYAN_SET = new Set(['Qal', 'Niphal', 'Piel', 'Pual', 'Hiphil', 'Hophal', 'Hithpael', 'Nithpael', 'Tiphil']);

/**
 * Analizador morfológico estructurado independiente para hebreo bíblico.
 * NO aplica categorías griegas (no inventa casos nominativo/genitivo/dativo/acusativo).
 * Preserva el texto original con niqqud, dagesh, shewa, cantilación, maqaf y sof pasuq.
 */
export function parseHebrewMorphology(word) {
  const norm = normalizeHebrewWord(word.greekForm);
  const normLemma = normalizeHebrewWord(word.lemma);
  const code = String(word.morphCode || '').trim();
  const parsed = parseHebrewMorph(code);

  const [mainRaw = '', suffixRaw = ''] = code.split('|');
  const main = mainRaw.trim();
  const parts = main.split('-');
  const head = parts[0] || '';

  let pos = 'unknown';
  if (head === 'V') pos = 'verb';
  else if (head === 'N') pos = 'noun';
  else if (head === 'Art') pos = 'article';
  else if (head === 'DirObjM') pos = 'dir_obj_marker';
  else if (head === 'Prep') pos = 'preposition';
  else if (head === 'Cj') pos = 'conjunction';
  else if (head === 'Adj') pos = 'adjective';
  else if (head === 'Pro') pos = 'pronoun';
  else if (head === 'Number') pos = 'numeral';
  else if (head === 'Adv') pos = 'adverb';
  else if (head === 'IntPrtcl' || head === 'Int') pos = 'interrogative';
  else if (head === 'Interj') pos = 'interjection';

  // Género / Número / Persona / Estado (categorías propias del hebreo)
  let gender = null;
  let number = null;
  let person = null;
  let state = null;
  let binyan = null;
  let conjugation = null;
  let volitive = null;
  let isProper = false;
  let isInseparablePrefix = false;
  let prefixKind = null;
  const suffixPronoun = suffixRaw.trim() || null;

  if (head === 'Prep' && ['b', 'l', 'k', 'm'].includes(parts[1])) {
    isInseparablePrefix = true;
    prefixKind = parts[1];
  } else if (head === 'Cj' && parts[1] === 'w') {
    isInseparablePrefix = true;
    prefixKind = 'w';
  } else if (head === 'Art') {
    isInseparablePrefix = true;
    prefixKind = 'h';
  }

  if (head === 'N') {
    isProper = parts[1] === 'proper';
    const tag = isProper ? (parts[2] || '') : (parts[1] || '');
    const m = /^([mfc])([spd])([cd])?$/.exec(tag);
    if (m) {
      gender = m[1] === 'm' ? 'masculino' : m[1] === 'f' ? 'femenino' : 'común';
      number = m[2] === 's' ? 'singular' : m[2] === 'p' ? 'plural' : 'dual';
      state = m[3] === 'c' ? 'constructo' : m[3] === 'd' ? 'direccional/determinado' : 'absoluto';
    } else {
      state = 'indeterminado';
    }
  } else if (head === 'Adj' || head === 'Number') {
    const rawTag = (parts[1] || '').replace(/^o/, '');
    const m = /^([mfc])([spd])([cd])?$/.exec(rawTag);
    if (m) {
      gender = m[1] === 'm' ? 'masculino' : m[1] === 'f' ? 'femenino' : 'común';
      number = m[2] === 's' ? 'singular' : m[2] === 'p' ? 'plural' : 'dual';
      state = m[3] === 'c' ? 'constructo' : 'absoluto';
    }
  } else if (head === 'V') {
    if (parts[1] && BINYAN_SET.has(parts[1])) binyan = parts[1];
    const rest = parts.slice(2);
    if (rest[0] === 'CsI') conjugation = 'wayyiqtol';
    else if (rest[0] === 'CjP') conjugation = 'weqatal';
    else if (rest[0] === 'CjI') conjugation = 'imperfecto conjuntivo';
    else if (rest[0] === 'P') conjugation = 'qatal';
    else if (rest[0] === 'I') conjugation = 'yiqtol';
    else if (rest[0] === 'Imp') conjugation = 'imperativo';
    else if (rest[0] === 'Inf') conjugation = 'infinitivo constructo';
    else if (rest[0] === 'InfAbs') conjugation = 'infinitivo absoluto';
    else if (rest[0] === 'Prtcpl') conjugation = 'participio';
    else if (rest[0] === 'QalPassPrtcpl') conjugation = 'participio pasivo';

    if (rest.includes('Cohort')) volitive = 'cohortativo';
    else if (rest.includes('Jus')) volitive = 'yusivo';

    const pgnToken = rest[rest.length - 1] || '';
    const pm = /^([123])?([mfc])([spd])([cd])?$/.exec(pgnToken);
    if (pm) {
      if (pm[1]) person = pm[1];
      gender = pm[2] === 'm' ? 'masculino' : pm[2] === 'f' ? 'femenino' : 'común';
      number = pm[3] === 's' ? 'singular' : pm[3] === 'p' ? 'plural' : 'dual';
      if (pm[4] === 'c') state = 'constructo';
    }
  }

  const isElohimLikePlural = normLemma.consonantal === 'אלהים' && number === 'plural';
  const isRelativeAsher = normLemma.consonantal === 'אשר' || (head === 'Pro' && parts[1] === 'r');

  // Alternativas morfológicas reales en hebreo bíblico
  const alternatives = [];
  if (pos === 'verb' && (conjugation === 'qatal' || conjugation === 'yiqtol')) {
    alternatives.push({
      dimension: 'conjugación',
      label: conjugation === 'qatal' ? 'Valor de Qatal (perfectivo / pasado / estativo / constatativo)' : 'Valor de Yiqtol (imperfectivo / futuro / habitual / modal)',
      detail: 'En hebreo bíblico la conjugación no equivale automáticamente a un único tiempo cronológico; interactúan aspecto, modalidad y secuencia discursiva.',
      options: conjugation === 'qatal'
        ? ['pasado / evento completado', 'estado presente (en verbos estativos)', 'constatación general / profético']
        : ['futuro', 'acción habitual o continua', 'modalidad («puede/debe»)']
    });
  }
  if (pos === 'noun' && !norm.features.hasVocalization) {
    alternatives.push({
      dimension: 'vocalización',
      label: 'Forma sin vocalización (niqqud)',
      detail: 'Sin puntos vocálicos, algunas consonantes hebreas pueden corresponder a distintos lemas o estados (absoluto vs constructo).',
      options: ['estado absoluto', 'estado constructo', 'revisar contexto y vocalización masorética']
    });
  }
  if (pos === 'noun' && state === 'absoluto' && number === 'plural' && isElohimLikePlural) {
    alternatives.push({
      dimension: 'número',
      label: 'Plural morfológico («אֱלֹהִים»)',
      detail: 'Morfológicamente plural (-ִים). Cuando va con verbo/adjetivo singular suele analizarse como plural gramatical de majestad/intensidad (referente singular); cuando va con plural puede referir a pluralidad de dioses/seres.',
      options: ['referente singular (si concuerda con verbo/adjetivo singular)', 'referente plural (si concuerda con plural o contexto)']
    });
  }
  if (pos === 'noun' && normLemma.consonantal === 'את' && !code.startsWith('DirObjM')) {
    alternatives.push({
      dimension: 'homografía',
      label: 'Homógrafo אֵת (marcador de objeto vs. preposición «con»)',
      detail: 'En hebreo אֵת puede marcar objeto directo definido o ser la preposición «con». La etiqueta del corpus distingue ambas.',
      options: ['marcador de objeto directo (sin traducción)', 'preposición «con»']
    });
  }
  if (pos === 'unknown' || !code) {
    alternatives.push({
      dimension: 'morfología',
      label: 'Análisis morfológico insuficiente',
      detail: 'El corpus no proporciona etiqueta morfológica completa para esta unidad.',
      options: ['indeterminado']
    });
  }

  const baseToken = {
    id: word.id,
    position: word.position,
    original: norm.original,
    withoutCantillation: norm.withoutCantillation,
    consonantal: norm.consonantal,
    normalized: norm.normalizedKey,
    lemma: word.lemma || '',
    consonantalLemma: normLemma.consonantal,
    glossEs: word.glossEs || 'sin dato',
    strongsId: word.strongsId || 'sin dato',
    morphCode: code,
    morphAnalysisEs: parsed.summaryEs,
    source: 'Interlineal Hebreo AT (hgib)',
    pos,
    gender,
    number,
    person,
    state,
    binyan,
    conjugation,
    volitive,
    isProper,
    isInseparablePrefix,
    prefixKind,
    suffixPronoun,
    suffixPronounEs: parsed.suffixPronoun || null,
    isElohimLikePlural,
    isRelativeAsher,
    features: norm.features,
    alternatives,
    evidence: [
      createEvidence({
        type: EVIDENCE_TYPE.MORPHOLOGY,
        label: `Etiqueta hebrea: ${code || 'sin código'}`,
        detail: `${parsed.summaryEs} (consonantes: ${norm.consonantal || '—'}, vocalización: ${norm.features.hasVocalization ? 'presente' : 'ausente'}).`,
        source: 'Interlineal Hebreo AT (hgib)',
        wordIds: [word.id]
      })
    ]
  };

  const { featureScores, featureNotes } = buildTokenMorphFeatureScores(baseToken, 'hebrew');
  baseToken.morphMath = evaluateMorphologyScore({
    language: 'hebrew',
    pos: baseToken.pos,
    featureScores,
    featureNotes
  });

  return baseToken;
}
