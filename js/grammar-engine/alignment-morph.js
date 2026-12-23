/**
 * Motores A y B: Integridad/Alineación textual y Análisis Morfológico Pedagógico.
 *
 * Reutiliza sin duplicar:
 * - js/macula-repo.js (datos MACULA WLC / Nestle 1904 / SBLGNT)
 * - js/syntax-analyzer.js (decodificador morfológico griego / TEGMC)
 * - js/hebrew-morph.js (decodificador morfológico hebreo)
 */
import { EVIDENCE_TYPES, createEvidenceRecord } from './evidence.js';
import { getFeaturePedagogy } from './pedagogy.js';

export const ALIGNMENT_STATES = Object.freeze({
  EXACT: 'exact',
  PROBABLE: 'probable',
  UNCONFIRMED: 'unconfirmed'
});

export const ALIGNMENT_META = Object.freeze({
  [ALIGNMENT_STATES.EXACT]: {
    state: ALIGNMENT_STATES.EXACT,
    label: 'Correspondencia exacta',
    shortLabel: 'Exacta',
    description: 'El token del interlineal coincide directamente con la entrada MACULA por posición, forma o lema.'
  },
  [ALIGNMENT_STATES.PROBABLE]: {
    state: ALIGNMENT_STATES.PROBABLE,
    label: 'Correspondencia probable',
    shortLabel: 'Probable',
    description: 'La alineación se realizó mediante coincidencia de lema/forma o ajuste de versificación masorética.'
  },
  [ALIGNMENT_STATES.UNCONFIRMED]: {
    state: ALIGNMENT_STATES.UNCONFIRMED,
    label: 'Correspondencia no confirmada',
    shortLabel: 'No confirmada',
    description: 'No existe un token MACULA verificado para esta palabra en esta edición.'
  }
});

function normalizeGreekBasic(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}]/gu, '')
    .replace(/ς/g, 'σ');
}

function normalizeHebrewBasic(s) {
  return String(s || '')
    .normalize('NFC')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[^\p{L}]/gu, '');
}

/**
 * Motor A: evalúa la correspondencia de una palabra individual entre el texto
 * interlineal actual y su entrada MACULA correspondiente.
 */
export function evaluateWordAlignment(word, macula, verseSummary = null) {
  const isHeb = word?.corpusSource === 'HEB';
  const norm = isHeb ? normalizeHebrewBasic : normalizeGreekBasic;

  if (!macula) {
    let reason = 'No se encontró un token correspondiente en el archivo MACULA cargado para este versículo.';
    if (word?.corpusSource === 'LXX') {
      reason = word?.ntBridge
        ? 'La Septuaginta griega (LXX) no tiene árbol MACULA propio (MACULA AT cubre WLC); esta palabra usa respaldo léxico y morfológico compartido del NT griego.'
        : 'El texto actual es la Septuaginta griega (LXX); el árbol sintáctico MACULA AT cubre el texto hebreo masorético (WLC).';
    }
    return {
      ...ALIGNMENT_META[ALIGNMENT_STATES.UNCONFIRMED],
      reasons: [reason],
      editionDiff: null,
      trace: {
        wordId: word?.id || null,
        strongsId: word?.strongsId || null,
        maculaId: null,
        maculaRef: null,
        maculaEdition: null
      },
      evidence: createEvidenceRecord({
        type: EVIDENCE_TYPES.UNDETERMINED,
        source: word?.editionTag || word?.corpusSource || 'Interlineal',
        summary: reason,
        factors: [
          'Sin token MACULA vinculado',
          ...(word?.ntBridge ? ['Respaldo léxico compartido desde el NT griego (Nestle 1904 / Strong / TEGMC)'] : [])
        ]
      })
    };
  }

  const wForm = norm(word?.greekForm || '');
  const mForm = norm(macula?.text || macula?.unicode || macula?.normalized || '');
  const wLemma = norm(word?.lemma || '');
  const mLemma = norm(macula?.lemma || '');
  const hasVersificationShift = Boolean(verseSummary?.versificationNote);
  const isFallbackEdition = macula?.sourceKind === 'SBLGNT_FALLBACK';

  const sameForm = Boolean(wForm && mForm && wForm === mForm);
  const sameLemma = Boolean(wLemma && mLemma && wLemma === mLemma);
  const formContained = Boolean(wForm && mForm && (wForm.includes(mForm) || mForm.includes(wForm)));
  const sameStrong = Boolean(
    word?.strongsId &&
    macula?.strong &&
    String(word.strongsId).replace(/\D/g, '') === String(macula.strong).replace(/\D/g, '')
  );

  const reasons = [];
  let state = ALIGNMENT_STATES.PROBABLE;
  let editionDiff = null;

  if ((sameForm || sameLemma) && !hasVersificationShift && !isFallbackEdition) {
    state = ALIGNMENT_STATES.EXACT;
    if (sameForm) reasons.push('Forma superficial coincidente tras normalización de diacríticos.');
    if (sameLemma) reasons.push('Lema coincidente con el corpus MACULA.');
    if (sameStrong) reasons.push(`Número Strong consistente (${word.strongsId}).`);
  } else if (sameForm || sameLemma || formContained || sameStrong) {
    state = ALIGNMENT_STATES.PROBABLE;
    if (sameForm) reasons.push('Forma superficial coincidente.');
    else if (formContained) reasons.push('Coincidencia parcial de forma (posible prefijo/sufijo o segmentación).');
    if (sameLemma) reasons.push('Lema coincidente.');
    if (sameStrong) reasons.push(`Strong compatible (${word.strongsId}).`);
    if (hasVersificationShift) {
      editionDiff = verseSummary.versificationNote;
      reasons.push('Correspondencia realizada con ajuste de numeración masorética.');
    }
    if (isFallbackEdition) {
      editionDiff = 'Se utiliza el respaldo compacto SBLGNT (sin árbol wg completo).';
      reasons.push('Procede del respaldo SBLGNT.');
    }
  } else {
    state = ALIGNMENT_STATES.UNCONFIRMED;
    reasons.push('La forma y el lema difieren entre la edición interlineal y el token MACULA asignado por posición.');
    if (word?.editionTag && macula?.edition && word.editionTag !== macula.edition) {
      editionDiff = `Posible diferencia textual entre ${word.editionTag} y ${macula.edition}.`;
    }
  }

  const evidenceType = state === ALIGNMENT_STATES.EXACT
    ? EVIDENCE_TYPES.DIRECT
    : state === ALIGNMENT_STATES.PROBABLE
      ? EVIDENCE_TYPES.GROUNDED
      : EVIDENCE_TYPES.UNDETERMINED;

  return {
    ...ALIGNMENT_META[state],
    reasons,
    editionDiff,
    trace: {
      wordId: word?.id || null,
      strongsId: word?.strongsId || null,
      maculaId: macula?.id || null,
      maculaRef: macula?.reference || null,
      maculaEdition: macula?.edition || null
    },
    evidence: createEvidenceRecord({
      type: evidenceType,
      source: `MACULA ${macula.edition || ''} · ${macula.reference || macula.id || ''}`.trim(),
      summary: reasons.join(' '),
      factors: reasons
    })
  };
}

/**
 * Motor A (nivel versículo): resume la integridad de alineación de todo el versículo.
 */
export function evaluateVerseAlignment(words = [], wordAlignments = new Map(), verseSummary = null) {
  const counts = { exact: 0, probable: 0, unconfirmed: 0, total: words.length };
  for (const w of words) {
    const al = wordAlignments.get(w.id);
    if (!al) counts.unconfirmed++;
    else counts[al.state] = (counts[al.state] || 0) + 1;
  }
  const hasMacula = Boolean(verseSummary);
  let statusLabel = 'Alineación completa verificada';
  let tone = 'direct';
  if (!hasMacula) {
    if (words[0]?.corpusSource === 'LXX') {
      const ntBacked = words.filter((w) => Boolean(w.ntBridge)).length;
      statusLabel = ntBacked > 0
        ? `Modo LXX · respaldo léxico NT (${ntBacked}/${words.length}) · MACULA en WLC`
        : 'Modo LXX (sin alineación MACULA WLC)';
      tone = ntBacked > 0 ? 'grounded' : 'undetermined';
    } else {
      statusLabel = 'Sin alineación MACULA para este versículo';
      tone = 'undetermined';
    }
  } else if (counts.unconfirmed > 0) {
    statusLabel = `${counts.exact} exacta(s) · ${counts.probable} probable(s) · ${counts.unconfirmed} no confirmada(s)`;
    tone = counts.exact + counts.probable > 0 ? 'grounded' : 'undetermined';
  } else if (counts.probable > 0) {
    statusLabel = `${counts.exact} exacta(s) · ${counts.probable} probable(s)`;
    tone = 'grounded';
  }

  return {
    ...counts,
    hasMacula,
    statusLabel,
    tone,
    maculaWordCount: verseSummary?.wordCount || 0,
    versificationNote: verseSummary?.versificationNote || '',
    edition: verseSummary?.edition || null,
    countMismatch: hasMacula && verseSummary.wordCount !== words.length
      ? `El interlineal muestra ${words.length} elemento(s) y MACULA registra ${verseSummary.wordCount} token(s) (posible segmentación distinta de prefijos, clíticos o variantes textuales).`
      : null
  };
}

function inferGreekAspect(tenseEs) {
  const t = String(tenseEs || '').toLowerCase();
  if (!t) return null;
  if (t.includes('presente') || t.includes('imperfecto')) {
    return { label: 'Imperfectivo (proceso, continuidad o repetición)', key: 'imperfective' };
  }
  if (t.includes('aoristo')) {
    return { label: 'Perfectivo / global (acción vista en conjunto)', key: 'perfective' };
  }
  if (t.includes('perfecto') || t.includes('pluscuamperfecto')) {
    return { label: 'Estativo (resultado vigente)', key: 'stative' };
  }
  if (t.includes('futuro')) {
    return { label: 'Prospectivo / posterior (expectativa o mandato)', key: 'future' };
  }
  return null;
}

/**
 * Motor B: construye el análisis morfológico estructurado con explicaciones
 * pedagógicas de dos niveles para cada característica presente.
 * Nunca inventa atributos que no consten en los datos.
 */
export function buildEnrichedMorphAnalysis(word, morphDetail = null, macula = null) {
  const isHeb = word?.corpusSource === 'HEB';
  const lang = isHeb ? 'hebrew' : 'greek';
  const rawFields = Array.isArray(morphDetail?.fields) ? morphDetail.fields : [];
  const fieldMap = new Map();
  for (const [k, v] of rawFields) {
    if (k && v) fieldMap.set(k.toLowerCase(), String(v));
  }

  const features = [];
  const pushFeature = (label, value, featureKey, source, evidenceType = EVIDENCE_TYPES.DIRECT, extraNote = '') => {
    const cleanVal = String(value || '').trim();
    if (!cleanVal) return;
    const ped = getFeaturePedagogy(featureKey, cleanVal, lang);
    features.push({
      label,
      value: cleanVal,
      featureKey,
      source,
      evidenceType,
      extraNote,
      simple: ped?.simple || '',
      technical: ped?.technical || '',
      whyItMatters: ped?.whyItMatters || '',
      commonMistake: ped?.commonMistake || '',
      example: ped?.example || null,
      relatedRuleIds: ped?.relatedRuleIds || []
    });
  };

  if (isHeb) {
    const pos = macula?.classEs || morphDetail?.posLabel || '';
    pushFeature('Categoría gramatical', pos, 'pos', macula?.classEs ? 'MACULA WLC' : 'Morfología AT', EVIDENCE_TYPES.DIRECT);
    pushFeature('Binyan (tema verbal)', macula?.stemEs || fieldMap.get('binyan (tema verbal)') || '', 'binyan', macula?.stemEs ? 'MACULA WLC' : 'Morfología AT');
    pushFeature('Conjugación / aspecto', fieldMap.get('conjugación / aspecto') || '', 'heb_conj', 'Morfología AT');
    pushFeature('Estado nominal', macula?.stateEs || fieldMap.get('estado') || '', 'state', macula?.stateEs ? 'MACULA WLC' : 'Morfología AT');
    pushFeature('Persona', macula?.personEs || '', 'person', 'MACULA WLC');
    pushFeature('Género', macula?.genderEs || '', 'gender', 'MACULA WLC');
    pushFeature('Número', macula?.numberEs || '', 'number', 'MACULA WLC');
    if (!macula?.personEs && !macula?.genderEs && !macula?.numberEs && fieldMap.get('persona / género / número')) {
      pushFeature('Persona / Género / Número', fieldMap.get('persona / género / número'), 'pgn', 'Morfología AT');
    }
    pushFeature('Prefijo inseparable', fieldMap.get('prefijo inseparable') || '', 'heb_prefix', 'Morfología AT');
    pushFeature('Sufijo pronominal', fieldMap.get('sufijo pronominal') || '', 'heb_suffix', 'Morfología AT');
  } else {
    const pos = macula?.classEs || morphDetail?.posLabel || '';
    const caseVal = macula?.caseEs || fieldMap.get('caso') || '';
    const genderVal = macula?.genderEs || fieldMap.get('género') || '';
    const numberVal = macula?.numberEs || fieldMap.get('número') || '';
    const personVal = macula?.personEs || fieldMap.get('persona') || '';
    const tenseVal = macula?.tenseEs || fieldMap.get('tiempo') || '';
    const voiceVal = macula?.voiceEs || fieldMap.get('voz') || '';
    const moodVal = macula?.moodEs || fieldMap.get('modo') || '';
    const degreeVal = macula?.degreeEs || fieldMap.get('grado') || '';

    pushFeature('Categoría gramatical', pos, 'pos', macula?.classEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'Morfología'), EVIDENCE_TYPES.DIRECT);
    pushFeature('Caso', caseVal, 'case', macula?.caseEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    pushFeature('Género', genderVal, 'gender', macula?.genderEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    pushFeature('Número', numberVal, 'number', macula?.numberEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    pushFeature('Persona', personVal, 'person', macula?.personEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    pushFeature('Tiempo verbal', tenseVal, 'tense', macula?.tenseEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    if (tenseVal) {
      const asp = inferGreekAspect(tenseVal);
      if (asp) {
        pushFeature(
          'Aspecto verbal (derivado)',
          asp.label,
          'aspect',
          'Regla lingüística estándar (aspecto verbal koiné)',
          EVIDENCE_TYPES.GROUNDED,
          'El aspecto no siempre aparece como campo separado en el corpus; se deriva del tema temporal documentado.'
        );
      }
    }
    pushFeature('Voz', voiceVal, 'voice', macula?.voiceEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    pushFeature('Modo', moodVal, 'mood', macula?.moodEs ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'CCAT/TAGNT'));
    pushFeature('Grado', degreeVal, 'degree', macula?.degreeEs ? `MACULA ${macula.edition}` : 'Morfología');
  }

  const lemma = (!isHeb && macula?.lemma) ? macula.lemma : (word?.lemma || '');
  const morphCode = macula?.morph || word?.morphCode || '';
  const hasMorphData = features.length > 0;

  return {
    language: lang,
    surfaceForm: word?.greekForm || '',
    lemma,
    morphCode,
    sourceLabel: macula?.sourceKind === 'FULL_MACULA'
      ? `MACULA ${macula.edition} + ${morphDetail?.sourceLabel || 'decodificador'}`
      : (morphDetail?.sourceLabel || (hasMorphData ? 'Morfología local' : 'Sin datos morfológicos')),
    features,
    hasMorphData,
    evidence: createEvidenceRecord({
      type: hasMorphData ? EVIDENCE_TYPES.DIRECT : EVIDENCE_TYPES.UNDETERMINED,
      source: macula?.edition ? `MACULA ${macula.edition}` : (morphDetail?.sourceLabel || 'Interlineal'),
      summary: hasMorphData
        ? `${features.length} característica(s) morfológica(s) documentada(s).`
        : 'No se encontraron rasgos morfológicos detallados para esta palabra.',
      factors: hasMorphData ? [`Código morfológico: ${morphCode || 'presente'}`] : ['Código morfológico ausente']
    })
  };
}
