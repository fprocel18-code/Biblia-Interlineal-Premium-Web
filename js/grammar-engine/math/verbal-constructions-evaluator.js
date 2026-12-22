import {
  DEFAULT_PARTICIPLE_WEIGHTS,
  DEFAULT_INFINITIVE_WEIGHTS,
  clamp,
  round4,
  validateNormalizedWeights
} from './math-config.js';

/**
 * Evaluadores especializados del motor griego, normalizados estrictamente a [0, 1]:
 * - Dativos:     D(H)    = f(caso, lema, animacidad, semántica, verbo, relación sintáctica, contexto)
 * - Participios: PART(H) = aA + bV + cT + dF + eC
 * - Infinitivos: INF(H)  = aR + bS + cV + dC
 * - Voz M/P:     VOICE(H)= f(sincretismo, valencia, semántica, complementos, agente, contexto)
 */

const ANIMATE_GREEK_LEMMAS = new Set([
  'θεος', 'χριστος', 'κυριος', 'ιησους', 'ανθρωπος', 'υιος', 'πατηρ', 'μητηρ',
  'αδελφος', 'ανηρ', 'γυνη', 'τεκνον', 'λαος', 'αγγελος', 'μαθητης', 'εγω',
  'συ', 'αυτος', 'τις', 'ουτος', 'εκεινος', 'πνευμα', 'βασιλευς', 'προφητης',
  'αποστολος', 'δουλος', 'ιερευς'
]);

const MEANS_OR_TOOL_LEMMAS = new Set([
  'ποιημα', 'λογος', 'δυναμις', 'χειρ', 'πιστις', 'μαχαιρα', 'αιμα', 'υδωρ',
  'πυρ', 'εργον', 'χαρις', 'ονομα', 'φωνη', 'γραφη', 'νομος', 'πνευμα'
]);

const LOCATIVE_SPHERE_LEMMAS = new Set([
  'κοσμος', 'ουρανος', 'γη', 'πολις', 'οικος', 'ναος', 'τοπος', 'καρδια',
  'σαρξ', 'σκοτος', 'φως', 'οδος', 'αληθεια', 'αγαπη', 'ημερα', 'καιρος', 'ωρα'
]);

const TRANSITIVE_IO_VERBS = new Set([
  'διδωμι', 'λεγω', 'ειπον', 'αποκρινομαι', 'γραφω', 'πεμπω', 'αποστελλω',
  'φερει', 'φερω', 'δεικνυμι', 'χαριζομαι', 'αποδιδωμι', 'λαλεω', 'μαρτυρεω',
  'ευαγγελιζω', 'παραδιδωμι', 'πιστευω', 'υπακουω', 'προσκυνεω'
]);

const CAUSE_EMOTION_VERBS = new Set([
  'χαιρω', 'λυπεω', 'φοβεομαι', 'αποθνησκω', 'πασχω', 'θαυμαζω', 'αγαλλιαω'
]);

const STATIVE_PERCEPTUAL_VERBS = new Set([
  'καθοραω', 'οραω', 'νοεω', 'φαινω', 'γινομαι', 'ειμι', 'ακουω', 'γινωσκω'
]);

const INTENTIONAL_VERBS = new Set([
  'ερχομαι', 'πορευομαι', 'πεμπω', 'αποστελλω', 'διδωμι', 'καλεω', 'βουλομαι',
  'θελω', 'σπευδω', 'παρακαλεω', 'ποιεω', 'αγω'
]);

function normGreek(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[ʼ’'᾽]/g, '');
}

/**
 * Evaluador especializado de dativos griegos:
 *   D = f(caso, lema, animacidad, semántica, verbo, relación sintáctica, contexto)
 * Distingue 9 funciones: instrumental, medio, locativo, esfera, destinatario,
 * objeto indirecto, ventaja/perjuicio, causa y modo.
 */
export function evaluateGreekDativeFunction({
  token,
  mainVerb = null,
  hasPreposition = false,
  contextScore = 0.65
}) {
  const lemma = normGreek(token?.normalizedLemma || token?.lemma);
  const vLemma = normGreek(mainVerb?.normalizedLemma || mainVerb?.lemma);
  const isAnimate = ANIMATE_GREEK_LEMMAS.has(lemma);
  const isToolOrAction = MEANS_OR_TOOL_LEMMAS.has(lemma);
  const isLocOrSphere = LOCATIVE_SPHERE_LEMMAS.has(lemma);
  const verbTakesIO = TRANSITIVE_IO_VERBS.has(vLemma);
  const verbIsEmotion = CAUSE_EMOTION_VERBS.has(vLemma);
  const verbIsPassiveOrPercept = mainVerb?.voice === 'pasiva' || mainVerb?.hasVoiceSyncretism || STATIVE_PERCEPTUAL_VERBS.has(vLemma);
  const caseScore = token?.case === 'dativo' ? 1.0 : 0.0;
  const ctx = clamp(contextScore, 0, 1);

  const defs = [
    {
      id: 'instrumental',
      label: 'instrumento («con / mediante»)',
      anim: isAnimate ? 0.35 : (isToolOrAction ? 0.90 : 0.65),
      sem: isToolOrAction ? 0.92 : 0.58,
      verb: verbIsPassiveOrPercept ? 0.86 : 0.66,
      syn: hasPreposition ? 0.52 : 0.84,
      reason: 'Los sustantivos de cosas, obras o medios sin preposición suelen señalar el instrumento mediante el cual se realiza o percibe la acción.'
    },
    {
      id: 'means',
      label: 'medio («por medio de»)',
      anim: isAnimate ? 0.40 : (isToolOrAction ? 0.88 : 0.64),
      sem: isToolOrAction ? 0.90 : 0.58,
      verb: verbIsPassiveOrPercept ? 0.88 : 0.65,
      syn: hasPreposition ? 0.50 : 0.82,
      reason: 'Indica el medio concreto o perceptible a través del cual se hace evidente o se lleva a cabo el verbo.'
    },
    {
      id: 'locative',
      label: 'ubicación («en»)',
      anim: isAnimate ? 0.30 : (isLocOrSphere ? 0.90 : 0.58),
      sem: isLocOrSphere ? 0.90 : 0.54,
      verb: 0.64,
      syn: hasPreposition ? 0.85 : 0.66,
      reason: 'Sitúa la acción en un lugar físico o momento concreto.'
    },
    {
      id: 'sphere',
      label: 'esfera o ámbito («en el ámbito de»)',
      anim: isAnimate ? 0.42 : (isLocOrSphere || isToolOrAction ? 0.78 : 0.60),
      sem: isLocOrSphere ? 0.82 : (isToolOrAction ? 0.72 : 0.58),
      verb: verbIsPassiveOrPercept ? 0.72 : 0.62,
      syn: hasPreposition ? 0.78 : 0.70,
      reason: 'Delimita el ámbito conceptual o realidad dentro de la cual tiene sentido la acción verbal.'
    },
    {
      id: 'recipient',
      label: 'destinatario («a / hacia»)',
      anim: isAnimate ? 0.90 : 0.35,
      sem: isAnimate ? 0.88 : 0.40,
      verb: verbTakesIO ? 0.90 : 0.52,
      syn: hasPreposition ? 0.40 : 0.78,
      reason: 'Suele aparecer con personas o seres animados que reciben el contenido de un verbo de comunicación o entrega.'
    },
    {
      id: 'indirect_object',
      label: 'objeto indirecto («a / para»)',
      anim: isAnimate ? 0.92 : 0.32,
      sem: isAnimate ? 0.90 : 0.38,
      verb: verbTakesIO ? 0.92 : 0.48,
      syn: hasPreposition ? 0.35 : 0.80,
      reason: 'Completa verbos que requieren un receptor directo de la acción.'
    },
    {
      id: 'advantage_disadvantage',
      label: 'ventaja o perjuicio («para bien / en contra de»)',
      anim: isAnimate ? 0.86 : 0.38,
      sem: isAnimate ? 0.82 : 0.42,
      verb: 0.60,
      syn: hasPreposition ? 0.40 : 0.68,
      reason: 'Expresa quién resulta beneficiado o perjudicado por la acción.'
    },
    {
      id: 'cause',
      label: 'causa («a causa de / por»)',
      anim: isAnimate ? 0.35 : 0.60,
      sem: ['πιστις', 'αμαρτια', 'χαρις', 'φοβος', 'χαρα', 'λυπη'].includes(lemma) ? 0.88 : 0.50,
      verb: verbIsEmotion ? 0.88 : 0.50,
      syn: hasPreposition ? 0.45 : 0.66,
      reason: 'Explica el motivo o razón interna que desencadena el estado o acción verbal.'
    },
    {
      id: 'manner',
      label: 'modo («de manera / con»)',
      anim: isAnimate ? 0.25 : 0.56,
      sem: ['αληθεια', 'ειρηνη', 'χαρα', 'πιστις', 'δυναμις', 'παρρησια'].includes(lemma) ? 0.84 : 0.50,
      verb: 0.58,
      syn: hasPreposition ? 0.55 : 0.64,
      reason: 'Describe cómo o en qué disposición se realiza la acción.'
    }
  ];

  const candidates = defs.map((d) => {
    const score = round4(clamp(
      caseScore * (
        0.20 * d.anim +
        0.24 * d.sem +
        0.24 * d.verb +
        0.18 * d.syn +
        0.14 * ctx
      ),
      0,
      1
    ));
    return {
      functionId: d.id,
      label: d.label,
      score,
      reason: d.reason,
      factors: {
        case: caseScore,
        animacy: round4(d.anim),
        semantics: round4(d.sem),
        verb: round4(d.verb),
        syntax: round4(d.syn),
        context: round4(ctx)
      }
    };
  }).sort((a, b) => b.score - a.score || a.functionId.localeCompare(b.functionId));

  return {
    formula: 'D = f(caso, lema, animacidad, semántica, verbo, relación sintáctica, contexto)',
    tokenLemma: lemma,
    isAnimate,
    candidates
  };
}

/**
 * Evaluador especializado de voz verbal griega ante sincretismo medio/pasivo.
 * Considera valencia, semántica del lema, complementos, presencia/ausencia de agente
 * (sin descartar nunca la voz pasiva por faltar agente expreso) y contexto.
 */
export function evaluateGreekVoiceFunction({
  token,
  hasHupoGenAgent = false,
  hasInstrumentalDative = false,
  hasDirectObjectAcc = false,
  contextScore = 0.65
}) {
  const lemma = normGreek(token?.normalizedLemma || token?.lemma);
  const corpusTag = token?.corpusAnnotatedVoice || token?.voice || null;
  const isSyncretic = Boolean(token?.hasVoiceSyncretism || token?.isVoiceAmbiguous);
  const ctx = clamp(contextScore, 0, 1);

  const typicallyPassiveVerbs = new Set(['καθοραω', 'οραω', 'νοεω', 'γραφω', 'καλεω', 'βαπτιζω', 'δικαιοω', 'κτιζω', 'σωζω', 'πεμπω', 'αποστελλω', 'διδωμι']);
  const typicallyMiddleVerbs = new Set(['ερχομαι', 'πορευομαι', 'γινομαι', 'αποκρινομαι', 'βουλομαι', 'προσευχομαι', 'αρχω', 'δεχομαι', 'αιτεω']);

  // Voz media: favorecida si tiene objeto directo acusativo o lema típicamente medio
  const midValence = hasDirectObjectAcc ? 0.84 : (hasHupoGenAgent ? 0.42 : 0.68);
  const midSemantics = typicallyMiddleVerbs.has(lemma) ? 0.86 : (typicallyPassiveVerbs.has(lemma) ? 0.54 : 0.68);
  const midAgent = hasHupoGenAgent ? 0.35 : 0.72;
  const midComplement = hasInstrumentalDative ? 0.66 : 0.70;

  // Voz pasiva: favorecida con agente ὑπό + genitivo o dativo instrumental, sin descartar cuando no hay agente expreso
  const pasValence = hasDirectObjectAcc ? 0.48 : 0.78;
  const pasSemantics = typicallyPassiveVerbs.has(lemma) ? 0.84 : (typicallyMiddleVerbs.has(lemma) ? 0.48 : 0.68);
  const pasAgent = hasHupoGenAgent ? 0.94 : 0.70; // ausencia de agente NO descarta pasiva
  const pasComplement = hasInstrumentalDative ? 0.82 : 0.70;

  const middleScore = round4(clamp(
    0.26 * midValence + 0.26 * midSemantics + 0.18 * midAgent + 0.16 * midComplement + 0.14 * ctx,
    0,
    1
  ));
  const passiveScore = round4(clamp(
    0.26 * pasValence + 0.26 * pasSemantics + 0.18 * pasAgent + 0.16 * pasComplement + 0.14 * ctx,
    0,
    1
  ));

  return {
    formula: 'VOICE(H) = f(sincretismo, valencia, semántica, complementos, agente, contexto)',
    isSyncretic,
    corpusAnnotatedVoice: corpusTag,
    hasExplicitAgent: hasHupoGenAgent,
    middle: {
      voiceId: 'middle',
      label: 'voz media (participación o interés del sujeto)',
      score: middleScore,
      factors: { valence: round4(midValence), semantics: round4(midSemantics), agent: round4(midAgent), complement: round4(midComplement), context: round4(ctx) }
    },
    passive: {
      voiceId: 'passive',
      label: 'voz pasiva (el sujeto recibe la acción)',
      score: passiveScore,
      factors: { valence: round4(pasValence), semantics: round4(pasSemantics), agent: round4(pasAgent), complement: round4(pasComplement), context: round4(ctx) }
    }
  };
}

/**
 * Evaluador participial griego PART(H) = aA + bV + cT + dF + eC ∈ [0, 1].
 * Cubre las 9 categorías: atributivo, predicativo, sustantivado, temporal,
 * causal, condicional, concesivo, final y modal.
 */
export function evaluateGreekParticipleFunction({
  participle,
  headNoun = null,
  mainVerb = null,
  hasArticle = false,
  functionCandidate = 'circumstantial',
  circumstantialSubType = null,
  contextScore = 0.65,
  weights = DEFAULT_PARTICIPLE_WEIGHTS
}) {
  const w = validateNormalizedWeights(weights, ['a', 'b', 'c', 'd', 'e']);

  let A = 0.65;
  if (headNoun && participle) {
    const cMatch = !participle.case || !headNoun.case || participle.case === headNoun.case;
    const nMatch = !participle.number || !headNoun.number || participle.number === headNoun.number;
    const gMatch = !participle.gender || !headNoun.gender || participle.gender === headNoun.gender;
    if (cMatch && nMatch && gMatch) A = 0.94;
    else if (cMatch) A = 0.60;
    else A = 0.25;
  } else if (functionCandidate === 'substantival' && hasArticle) {
    A = 0.90;
  } else if (functionCandidate === 'attributive' && !headNoun) {
    A = 0.30;
  }

  let V = 0.65;
  if (mainVerb) {
    const sameSubjectCase = participle?.case === 'nominativo';
    if (functionCandidate === 'circumstantial') {
      V = sameSubjectCase ? 0.86 : (participle?.case === 'genitivo' ? 0.82 : 0.70);
    } else if (functionCandidate === 'predicative') {
      V = sameSubjectCase && mainVerb.isCopulativeLemma ? 0.86 : (sameSubjectCase ? 0.72 : 0.56);
    } else if (functionCandidate === 'attributive') {
      V = headNoun ? 0.74 : 0.44;
    } else {
      V = hasArticle ? 0.80 : 0.44;
    }
  }

  let T = 0.70;
  if (participle?.tense === 'presente') {
    if (circumstantialSubType === 'temporal' || circumstantialSubType === 'modal') T = 0.85;
    else if (circumstantialSubType === 'causal' || circumstantialSubType === 'concessive') T = 0.76;
    else if (circumstantialSubType === 'conditional' || circumstantialSubType === 'final') T = 0.64;
    else T = 0.76;
  } else if (participle?.tense === 'aoristo') {
    if (circumstantialSubType === 'temporal' || circumstantialSubType === 'causal') T = 0.86;
    else if (circumstantialSubType === 'conditional') T = 0.72;
    else if (circumstantialSubType === 'final') T = 0.55;
    else T = 0.74;
  } else if (participle?.tense === 'futuro') {
    T = circumstantialSubType === 'final' ? 0.92 : 0.60;
  } else if (participle?.tense === 'perfecto') {
    if (circumstantialSubType === 'causal' || circumstantialSubType === 'concessive') T = 0.82;
    else T = 0.74;
  }

  let F = 0.60;
  if (functionCandidate === 'attributive') {
    F = hasArticle && headNoun ? 0.90 : headNoun ? 0.62 : 0.28;
  } else if (functionCandidate === 'predicative') {
    F = !hasArticle && headNoun ? 0.80 : 0.46;
  } else if (functionCandidate === 'substantival') {
    F = hasArticle ? 0.92 : 0.34;
  } else if (functionCandidate === 'circumstantial') {
    F = !hasArticle ? 0.86 : 0.42;
  }

  const C = clamp(contextScore, 0, 1);
  const score = round4(clamp(w.a * A + w.b * V + w.c * T + w.d * F + w.e * C, 0, 1));

  return {
    formula: 'PART(H) = aA + bV + cT + dF + eC',
    candidate: circumstantialSubType ? `${functionCandidate}:${circumstantialSubType}` : functionCandidate,
    score,
    factors: { A: round4(A), V: round4(V), T: round4(T), F: round4(F), C: round4(C) },
    weights: w
  };
}

/**
 * Evaluador de infinitivos griegos INF(H) = aR + bS + cV + dC ∈ [0, 1].
 * Distingue: propósito, resultado, complemento verbal, referencia, sustantivado,
 * temporal y causal.
 */
export function evaluateGreekInfinitiveFunction({
  infinitive,
  prep = null,
  hasArticle = false,
  mainVerb = null,
  functionCandidate = 'purpose',
  contextScore = 0.65,
  weights = DEFAULT_INFINITIVE_WEIGHTS
}) {
  const w = validateNormalizedWeights(weights, ['a', 'b', 'c', 'd']);
  const prepKey = normGreek(prep?.normalizedLemma || prep?.lemma);
  const isArticular = Boolean(hasArticle);

  let R = 0.60;
  if (isArticular && prepKey === 'εισ') {
    if (functionCandidate === 'purpose') R = 0.88;
    else if (functionCandidate === 'result') R = 0.86;
    else if (functionCandidate === 'reference') R = 0.62;
    else if (functionCandidate === 'temporal' || functionCandidate === 'causal') R = 0.25;
    else R = 0.44;
  } else if (isArticular && prepKey === 'εν') {
    R = functionCandidate === 'temporal' ? 0.92 : 0.38;
  } else if (isArticular && prepKey === 'δια') {
    R = functionCandidate === 'causal' ? 0.92 : 0.34;
  } else if (isArticular && prepKey === 'προ') {
    R = functionCandidate === 'temporal' ? 0.92 : 0.30;
  } else if (isArticular && !prepKey) {
    R = functionCandidate === 'substantival' ? 0.90 : 0.50;
  } else if (!isArticular) {
    if (functionCandidate === 'complementary') R = 0.86;
    else if (functionCandidate === 'purpose') R = 0.72;
    else if (functionCandidate === 'result') R = 0.64;
    else if (functionCandidate === 'reference') R = 0.62;
    else R = 0.46;
  }

  let S = isArticular ? 0.84 : 0.70;
  if (isArticular && prepKey === 'εισ' && (functionCandidate === 'purpose' || functionCandidate === 'result')) {
    S = 0.88;
  }

  let V = 0.68;
  const vLemma = normGreek(mainVerb?.normalizedLemma || mainVerb?.lemma);
  const isStativeOrPerceptual = mainVerb?.voice === 'pasiva' || mainVerb?.hasVoiceSyncretism || STATIVE_PERCEPTUAL_VERBS.has(vLemma);
  const isIntentionalVerb = INTENTIONAL_VERBS.has(vLemma);

  if (prepKey === 'εισ') {
    if (functionCandidate === 'result' && isStativeOrPerceptual) V = 0.88;
    else if (functionCandidate === 'purpose' && isIntentionalVerb) V = 0.90;
    else if (functionCandidate === 'purpose' && isStativeOrPerceptual) V = 0.76;
    else if (functionCandidate === 'result' && isIntentionalVerb) V = 0.70;
  } else if (functionCandidate === 'complementary' && ['δυναμαι', 'θελω', 'βουλομαι', 'μελλω', 'οφειλω', 'αρχω'].includes(vLemma)) {
    V = 0.92;
  }

  const C = clamp(contextScore, 0, 1);
  const score = round4(clamp(w.a * R + w.b * S + w.c * V + w.d * C, 0, 1));

  return {
    formula: 'INF(H) = aR + bS + cV + dC',
    candidate: functionCandidate,
    score,
    factors: { R: round4(R), S: round4(S), V: round4(V), C: round4(C) },
    weights: w
  };
}
