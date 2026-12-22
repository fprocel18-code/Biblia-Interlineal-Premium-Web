import {
  DEFAULT_CONTEXT_WEIGHTS,
  clamp,
  round4
} from './math-config.js';

/**
 * Evaluador contextual jerárquico en tres niveles (rango [0, 1]):
 *   C(H) = α·C1 + β·C2 + γ·C3   donde  α + β + γ = 1
 *
 * Niveles:
 * - C1: contexto sintáctico inmediato (palabras y cláusulas próximas).
 * - C2: contexto de la oración y del pasaje (capítulo/sección cargada localmente).
 * - C3: contexto del escritor y sus usos lingüísticos documentados en corpus.
 *
 * Cuando no hay datos reales para un nivel, se excluye del denominador (aj = 0),
 * se redistribuyen pesos proporcionalmente y se informa la cobertura reducida.
 * No utiliza criterios doctrinales, confesionales ni teológicos.
 */

export function evaluateContextScore({
  immediateScore = null,     // C1 ∈ [0, 1] | null
  passageScore = null,       // C2 ∈ [0, 1] | null
  authorScore = null,        // C3 ∈ [0, 1] | null
  immediateNote = '',
  passageNote = '',
  authorNote = '',
  weights = DEFAULT_CONTEXT_WEIGHTS
}) {
  const alpha = Number(weights?.alpha ?? weights?.ai ?? DEFAULT_CONTEXT_WEIGHTS.alpha);
  const beta = Number(weights?.beta ?? weights?.ap ?? DEFAULT_CONTEXT_WEIGHTS.beta);
  const gamma = Number(weights?.gamma ?? weights?.aa ?? DEFAULT_CONTEXT_WEIGHTS.gamma);

  if (![alpha, beta, gamma].every((v) => Number.isFinite(v) && v >= 0)) {
    throw new Error('Los pesos contextuales α, β, γ deben ser números >= 0.');
  }
  const baseSum = alpha + beta + gamma;
  if (Math.abs(baseSum - 1) > 1e-6) {
    throw new Error(`Los pesos contextuales deben sumar 1 (α+β+γ=${baseSum}).`);
  }

  const levels = [
    { key: 'C1', label: 'Contexto sintáctico inmediato', baseWeight: alpha, value: immediateScore, note: immediateNote },
    { key: 'C2', label: 'Contexto de la oración y el pasaje', baseWeight: beta, value: passageScore, note: passageNote },
    { key: 'C3', label: 'Usos lingüísticos documentados del autor', baseWeight: gamma, value: authorScore, note: authorNote }
  ];

  const active = levels.filter((lv) => lv.value !== null && lv.value !== undefined && lv.value !== '' && Number.isFinite(Number(lv.value)));
  const activeWeightSum = active.reduce((acc, lv) => acc + lv.baseWeight, 0);
  const coverage = round4(clamp(activeWeightSum, 0, 1));
  const available = activeWeightSum > 0;

  let score = null;
  const breakdown = [];
  if (available) {
    let weighted = 0;
    for (const lv of levels) {
      if (lv.value !== null && lv.value !== undefined && lv.value !== '' && Number.isFinite(Number(lv.value))) {
        const normVal = clamp(Number(lv.value), 0, 1);
        const effWeight = lv.baseWeight / activeWeightSum;
        weighted += effWeight * normVal;
        breakdown.push({
          level: lv.key,
          label: lv.label,
          available: 1,
          baseWeight: round4(lv.baseWeight),
          effectiveWeight: round4(effWeight),
          value: round4(normVal),
          status: 'AVAILABLE',
          note: lv.note || ''
        });
      } else {
        breakdown.push({
          level: lv.key,
          label: lv.label,
          available: 0,
          baseWeight: round4(lv.baseWeight),
          effectiveWeight: 0,
          value: null,
          status: 'NO_DISPONIBLE',
          note: lv.note || 'Sin datos documentados para este nivel; excluido del denominador.'
        });
      }
    }
    score = round4(clamp(weighted, 0, 1));
  } else {
    for (const lv of levels) {
      breakdown.push({
        level: lv.key,
        label: lv.label,
        available: 0,
        baseWeight: round4(lv.baseWeight),
        effectiveWeight: 0,
        value: null,
        status: 'NO_DISPONIBLE',
        note: lv.note || 'Sin datos contextuales disponibles.'
      });
    }
  }

  return {
    formula: 'C(H) = α·C1 + β·C2 + γ·C3 (α + β + γ = 1)',
    available,
    score,
    coverage,
    redistributed: available && activeWeightSum < 0.9999,
    baseWeights: { alpha: round4(alpha), beta: round4(beta), gamma: round4(gamma) },
    breakdown,
    explanation: available
      ? `C = ${score} [0,1] (cobertura contextual ${round4(coverage)}${activeWeightSum < 0.9999 ? '; pesos redistribuidos por niveles no disponibles' : ''}).`
      : 'C no evaluable: no hay niveles contextuales con datos verificables.'
  };
}

/**
 * Extrae estadísticas reales de un lema dentro de un corpus de pasaje/capítulo opcional.
 */
export function computePassageLemmaPattern(targetLemma, targetNorm, passageWords = []) {
  if (!Array.isArray(passageWords) || passageWords.length === 0) {
    return { available: false, count: 0, totalWords: 0 };
  }
  const needle = String(targetNorm || targetLemma || '').trim().toLowerCase();
  if (!needle) return { available: false, count: 0, totalWords: passageWords.length };

  let count = 0;
  for (const w of passageWords) {
    const wl = String(w.normalizedLemma || w.consonantalLemma || w.lemma || '').trim().toLowerCase();
    if (wl && wl === needle) count++;
  }
  return {
    available: true,
    count,
    totalWords: passageWords.length,
    relativeFrequency: round4(count / passageWords.length)
  };
}
