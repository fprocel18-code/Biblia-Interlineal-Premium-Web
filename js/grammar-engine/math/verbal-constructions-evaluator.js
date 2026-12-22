import {
  DEFAULT_PARTICIPLE_WEIGHTS,
  DEFAULT_INFINITIVE_WEIGHTS,
  clamp,
  round2,
  round4,
  validatePositiveWeights
} from './math-config.js';

/**
 * Evaluadores matemáticos para participios e infinitivos griegos.
 * Participios: PART(H) = aA + bV + cT + dF + eC
 * Infinitivos: INF(H)  = aR + bS + cV + dC
 *
 * Nunca seleccionan una función por una única señal aislada.
 */

export function evaluateGreekParticipleFunction({
  participle,
  headNoun = null,
  mainVerb = null,
  hasArticle = false,
  functionCandidate = 'circumstantial', // 'attributive' | 'substantival' | 'circumstantial' | 'supplementary'
  circumstantialSubType = null,         // 'temporal' | 'causal' | 'conditional' | 'concessive' | 'instrumental' | 'manner'
  contextScore = 0.65,
  weights = DEFAULT_PARTICIPLE_WEIGHTS
}) {
  const w = validatePositiveWeights(weights, ['a', 'b', 'c', 'd', 'e']);
  const wSum = w.a + w.b + w.c + w.d + w.e || 1;

  // A: concordancia con sustantivo
  let A = 0.65;
  if (headNoun && participle) {
    const cMatch = !participle.case || !headNoun.case || participle.case === headNoun.case;
    const nMatch = !participle.number || !headNoun.number || participle.number === headNoun.number;
    const gMatch = !participle.gender || !headNoun.gender || participle.gender === headNoun.gender;
    if (cMatch && nMatch && gMatch) A = 0.95;
    else if (cMatch) A = 0.60;
    else A = 0.25;
  } else if (functionCandidate === 'substantival' && hasArticle) {
    A = 0.90;
  } else if (functionCandidate === 'attributive' && !headNoun) {
    A = 0.30;
  }

  // V: relación con el verbo principal
  let V = 0.65;
  if (mainVerb) {
    const sameSubjectCase = participle?.case === 'nominativo';
    if (functionCandidate === 'circumstantial') {
      V = sameSubjectCase ? 0.88 : (participle?.case === 'genitivo' ? 0.82 : 0.70);
    } else if (functionCandidate === 'supplementary') {
      V = sameSubjectCase && mainVerb.isCopulativeLemma ? 0.86 : 0.58;
    } else if (functionCandidate === 'attributive') {
      V = headNoun ? 0.75 : 0.45;
    } else {
      V = hasArticle ? 0.80 : 0.45;
    }
  }

  // T: compatibilidad temporal y aspectual
  let T = 0.70;
  if (participle?.tense === 'presente') {
    if (circumstantialSubType === 'temporal' || circumstantialSubType === 'manner' || circumstantialSubType === 'instrumental') T = 0.85;
    else if (circumstantialSubType === 'causal' || circumstantialSubType === 'concessive') T = 0.76;
    else T = 0.78;
  } else if (participle?.tense === 'aoristo') {
    if (circumstantialSubType === 'temporal' || circumstantialSubType === 'causal') T = 0.86;
    else if (circumstantialSubType === 'instrumental') T = 0.74;
    else T = 0.76;
  } else if (participle?.tense === 'perfecto') {
    if (circumstantialSubType === 'causal' || circumstantialSubType === 'concessive') T = 0.82;
    else T = 0.75;
  }

  // F: compatibilidad funcional (artículo, posición, caso)
  let F = 0.60;
  if (functionCandidate === 'attributive') {
    F = hasArticle && headNoun ? 0.90 : headNoun ? 0.62 : 0.28;
  } else if (functionCandidate === 'substantival') {
    F = hasArticle ? 0.92 : 0.35;
  } else if (functionCandidate === 'circumstantial') {
    F = !hasArticle ? 0.86 : 0.42;
  } else if (functionCandidate === 'supplementary') {
    F = !hasArticle && mainVerb?.isCopulativeLemma ? 0.82 : 0.48;
  }

  const C = clamp(contextScore, 0, 1);
  const raw = (w.a * A + w.b * V + w.c * T + w.d * F + w.e * C) / wSum;
  const score = round2(clamp(raw * 100, 0, 100));

  return {
    formula: 'PART(H) = aA + bV + cT + dF + eC',
    candidate: circumstantialSubType ? `${functionCandidate}:${circumstantialSubType}` : functionCandidate,
    score,
    factors: {
      A: round4(A),
      V: round4(V),
      T: round4(T),
      F: round4(F),
      C: round4(C)
    },
    weights: w,
    explanation: `PART(${circumstantialSubType || functionCandidate}) = ${score}/100 [A=${round2(A)}, V=${round2(V)}, T=${round2(T)}, F=${round2(F)}, C=${round2(C)}].`
  };
}

export function evaluateGreekInfinitiveFunction({
  infinitive,
  prep = null,
  hasArticle = false,
  mainVerb = null,
  functionCandidate = 'purpose', // 'purpose' | 'result' | 'temporal' | 'causal' | 'complementary' | 'substantival'
  contextScore = 0.65,
  weights = DEFAULT_INFINITIVE_WEIGHTS
}) {
  const w = validatePositiveWeights(weights, ['a', 'b', 'c', 'd']);
  const wSum = w.a + w.b + w.c + w.d || 1;

  const prepKey = String(prep?.normalizedLemma || prep?.lemma || '').toLowerCase().replace(/ς/g, 'σ');
  const isArticular = Boolean(hasArticle);

  // R: régimen (preposición + artículo neutro)
  let R = 0.60;
  if (isArticular && prepKey === 'εισ') {
    if (functionCandidate === 'purpose') R = 0.90;
    else if (functionCandidate === 'result') R = 0.86;
    else if (functionCandidate === 'temporal' || functionCandidate === 'causal') R = 0.25;
    else R = 0.45;
  } else if (isArticular && prepKey === 'εν') {
    R = functionCandidate === 'temporal' ? 0.92 : 0.40;
  } else if (isArticular && prepKey === 'δια') {
    R = functionCandidate === 'causal' ? 0.94 : 0.35;
  } else if (isArticular && prepKey === 'προ') {
    R = functionCandidate === 'temporal' ? 0.94 : 0.30;
  } else if (isArticular && !prepKey) {
    R = functionCandidate === 'substantival' ? 0.90 : 0.50;
  } else if (!isArticular) {
    if (functionCandidate === 'complementary') R = 0.86;
    else if (functionCandidate === 'purpose') R = 0.72;
    else if (functionCandidate === 'result') R = 0.65;
    else R = 0.48;
  }

  // S: estructura de la construcción (p. ej. presencia de sujeto acusativo con infinitivo)
  let S = isArticular ? 0.85 : 0.70;
  if (isArticular && prepKey === 'εισ' && (functionCandidate === 'purpose' || functionCandidate === 'result')) {
    S = 0.88;
  }

  // V: relación con el verbo principal (volitivo/intencional favorece propósito; estativo/observacional permite resultado)
  let V = 0.68;
  const vLemma = String(mainVerb?.normalizedLemma || mainVerb?.lemma || '').toLowerCase();
  const isStativeOrPerceptual = mainVerb?.voice === 'pasiva' || mainVerb?.hasVoiceSyncretism ||
    ['καθοραω', 'οραω', 'νοεω', 'φαινω', 'γινομαι', 'ειμι'].includes(vLemma);
  const isIntentionalVerb = ['ερχομαι', 'πεμπω', 'αποστελλω', 'διδωμι', 'καλεω', 'βουλομαι', 'θελω', 'σπευδω', 'παρακαλεω'].includes(vLemma);

  if (prepKey === 'εισ') {
    if (functionCandidate === 'result' && isStativeOrPerceptual) V = 0.88;
    else if (functionCandidate === 'purpose' && isIntentionalVerb) V = 0.90;
    else if (functionCandidate === 'purpose' && isStativeOrPerceptual) V = 0.74;
    else if (functionCandidate === 'result' && isIntentionalVerb) V = 0.70;
  }

  const C = clamp(contextScore, 0, 1);
  const raw = (w.a * R + w.b * S + w.c * V + w.d * C) / wSum;
  const score = round2(clamp(raw * 100, 0, 100));

  return {
    formula: 'INF(H) = aR + bS + cV + dC',
    candidate: functionCandidate,
    score,
    factors: {
      R: round4(R),
      S: round4(S),
      V: round4(V),
      C: round4(C)
    },
    weights: w,
    explanation: `INF(${functionCandidate}) = ${score}/100 [R=${round2(R)}, S=${round2(S)}, V=${round2(V)}, C=${round2(C)}].`
  };
}
