import {
  DEFAULT_CONTEXT_WEIGHTS,
  clamp,
  round2,
  round4
} from './math-config.js';

/**
 * Evaluador contextual en tres niveles:
 *   C(H) = ai × Ci + ap × Cp + aa × Ca   donde  ai + ap + aa = 1
 *
 * Niveles:
 * 1. Ci: contexto inmediato (palabras y cláusulas próximas dentro del versículo).
 * 2. Cp: contexto del pasaje (oraciones vecinas / capítulo cargado localmente).
 * 3. Ca: uso lingüístico documentado del autor en el corpus disponible.
 *
 * Cuando no hay datos reales para un nivel (p. ej. no se cargó corpus del autor),
 * ese nivel queda marcado como NO_DISPONIBLE, se redistribuyen pesos sobre los niveles
 * activos y se informa explícitamente la cobertura reducida. NUNCA se inventan datos.
 */

export function evaluateContextScore({
  immediateScore = null,     // Ci ∈ [0, 1] | null
  passageScore = null,       // Cp ∈ [0, 1] | null
  authorScore = null,        // Ca ∈ [0, 1] | null
  immediateNote = '',
  passageNote = '',
  authorNote = '',
  weights = DEFAULT_CONTEXT_WEIGHTS
}) {
  const ai = Number.isFinite(weights.ai) ? weights.ai : DEFAULT_CONTEXT_WEIGHTS.ai;
  const ap = Number.isFinite(weights.ap) ? weights.ap : DEFAULT_CONTEXT_WEIGHTS.ap;
  const aa = Number.isFinite(weights.aa) ? weights.aa : DEFAULT_CONTEXT_WEIGHTS.aa;

  const baseSum = ai + ap + aa;
  if (Math.abs(baseSum - 1) > 0.001) {
    throw new Error(`Los pesos contextuales deben sumar 1 (ai+ap+aa=${baseSum}).`);
  }

  const levels = [
    { key: 'Ci', label: 'Contexto inmediato', baseWeight: ai, value: immediateScore, note: immediateNote },
    { key: 'Cp', label: 'Contexto del pasaje', baseWeight: ap, value: passageScore, note: passageNote },
    { key: 'Ca', label: 'Uso del autor (corpus)', baseWeight: aa, value: authorScore, note: authorNote }
  ];

  const active = levels.filter((lv) => lv.value !== null && lv.value !== undefined && Number.isFinite(Number(lv.value)));
  const activeWeightSum = active.reduce((acc, lv) => acc + lv.baseWeight, 0);
  const coverage = round4(activeWeightSum);

  let score = null;
  const breakdown = [];
  if (activeWeightSum > 0) {
    let weighted = 0;
    for (const lv of levels) {
      if (lv.value !== null && lv.value !== undefined && Number.isFinite(Number(lv.value))) {
        const normVal = clamp(Number(lv.value), 0, 1);
        const effWeight = lv.baseWeight / activeWeightSum;
        weighted += effWeight * normVal;
        breakdown.push({
          level: lv.key,
          label: lv.label,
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
          baseWeight: round4(lv.baseWeight),
          effectiveWeight: 0,
          value: null,
          status: 'NO_DISPONIBLE',
          note: lv.note || 'Sin datos documentados para este nivel; peso redistribuido y cobertura reducida.'
        });
      }
    }
    score = round2(clamp(weighted * 100, 0, 100));
  } else {
    for (const lv of levels) {
      breakdown.push({
        level: lv.key,
        label: lv.label,
        baseWeight: round4(lv.baseWeight),
        effectiveWeight: 0,
        value: null,
        status: 'NO_DISPONIBLE',
        note: lv.note || 'Sin datos contextuales disponibles.'
      });
    }
  }

  return {
    formula: 'C(H) = ai·Ci + ap·Cp + aa·Ca (ai + ap + aa = 1)',
    score,
    coverage,
    redistributed: activeWeightSum > 0 && activeWeightSum < 0.999,
    baseWeights: { ai: round4(ai), ap: round4(ap), aa: round4(aa) },
    breakdown,
    explanation: score !== null
      ? `C(H) = ${score}/100 (cobertura contextual ${round2(coverage * 100)}%${activeWeightSum < 0.999 ? '; pesos redistribuidos por falta de corpus en niveles superiores' : ''}).`
      : 'C(H) indeterminado: no hay datos contextuales evaluables.'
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
