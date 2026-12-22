import {
  DEFAULT_GLOBAL_WEIGHTS,
  DEFAULT_COMPARISON_CONFIG,
  EPISTEMIC_LAYERS,
  RANKING_TIERS,
  clamp,
  round2,
  round4,
  validatePositiveWeights
} from './math-config.js';
import { evaluateConstraints } from './constraint-engine.js';

/**
 * Evaluador global de hipótesis:
 *   T(H) = wm·M + ws·S + wl·L + wc·C + we·E - wx·X   (escala 0–100)
 *
 * Incluye:
 * - Compuerta de restricciones obligatorias R(H) = ∏ ri ANTES de puntuar.
 * - Deduplicación de evidencias para no contar dos veces la misma señal en M/S/E.
 * - Diferencia de separación D = T(H1) - T(H2) (NO probabilidad).
 * - Medida interna de incertidumbre por entropía:
 *     p(H) = exp(T(H)/τ) / Σ exp(T(Hj)/τ)
 *     U    = -Σ p(H) log2(p(H))
 *   (claramente etiquetada como comparación interna NO calibrada).
 */

export function deduplicateEvidences(items = []) {
  const seen = new Set();
  const unique = [];
  const duplicatesRemoved = [];

  for (const item of items) {
    if (!item) continue;
    const key = item.evidenceKey ||
      `${item.type || 'GEN'}|${item.ruleId || ''}|${(item.wordIds || []).slice().sort().join(',')}|${String(item.label || '').trim().toLowerCase()}`;
    if (seen.has(key)) {
      duplicatesRemoved.push(key);
      continue;
    }
    seen.add(key);
    unique.push({ ...item, evidenceKey: key });
  }

  return { unique, duplicatesRemoved };
}

/**
 * Calcula T(H) para una hipótesis individual.
 * @param {Object} params
 * @param {Array} params.constraints - Restricciones obligatorias y preferencias.
 * @param {number|null} params.M - Puntuación morfológica (0–100) o null si desconocida.
 * @param {number} [params.morphCoverage=1] - CM(H) ∈ [0, 1].
 * @param {number|null} params.S - Puntuación sintáctica (0–100) o null.
 * @param {number|null} params.L - Puntuación semántica/léxica (0–100) o null.
 * @param {number|null} params.C - Puntuación contextual (0–100) o null.
 * @param {Array<Object>} [params.additionalEvidence=[]] - Señales E independientes (no duplicadas en M/S/L/C).
 * @param {Array<Object>} [params.counterEvidence=[]] - Contradicciones NO absolutas X.
 * @param {Object} [params.weights=DEFAULT_GLOBAL_WEIGHTS]
 */
export function scoreHypothesis({
  constraints = [],
  M = null,
  morphCoverage = 1,
  S = null,
  L = null,
  C = null,
  additionalEvidence = [],
  counterEvidence = [],
  usedEvidenceKeys = new Set(),
  weights = DEFAULT_GLOBAL_WEIGHTS
}) {
  const w = validatePositiveWeights(weights, ['wm', 'ws', 'wl', 'wc', 'we', 'wx']);

  // 1. COMPUERTA DE RESTRICCIONES OBLIGATORIAS (siempre antes de puntuar)
  const constraintResult = evaluateConstraints(constraints);
  if (!constraintResult.admissible) {
    return {
      formula: 'T(H) = wm·M + ws·S + wl·L + wc·C + we·E - wx·X',
      R: 0,
      disqualified: true,
      eligibleForRanking: false,
      totalScore: 0,
      rawScore: 0,
      tier: RANKING_TIERS.DISCARDED,
      dimensions: { M: round2(M ?? 0), S: round2(S ?? 0), L: round2(L ?? 0), C: round2(C ?? 0), E: 0, X: 0 },
      morphCoverage: round4(clamp(morphCoverage, 0, 1)),
      weights: w,
      constraints: constraintResult,
      deduplication: { uniqueE: 0, duplicatesSkipped: 0, skippedKeys: [] },
      epistemicSeparation: {
        layer: EPISTEMIC_LAYERS.GRAMMATICAL_RULES,
        note: 'Descartada por restricción gramatical obligatoria R(H)=0.'
      },
      explanation: `Hipótesis descartada antes de puntuar: ${constraintResult.explanation}`
    };
  }

  // 2. Deduplicar evidencias adicionales E para evitar doble conteo con M/S/L/C
  const { unique: uniqueAdd, duplicatesRemoved: dupWithin } = deduplicateEvidences(additionalEvidence);
  const filteredE = [];
  const crossDupKeys = [...dupWithin];
  for (const ev of uniqueAdd) {
    if (usedEvidenceKeys.has(ev.evidenceKey)) {
      crossDupKeys.push(ev.evidenceKey);
      continue;
    }
    filteredE.push(ev);
  }
  const { unique: uniqueX } = deduplicateEvidences(counterEvidence);

  // E: puntuación de evidencias adicionales independientes (0–100)
  // Cada señal independiente con strength ∈ [0,1] (por defecto 0.5) aporta con saturación logarítmica/asintótica
  const eSum = filteredE.reduce((acc, ev) => acc + clamp(Number(ev.strength ?? 0.5), 0, 1), 0);
  const E = filteredE.length ? clamp((1 - Math.exp(-eSum * 0.9)) * 100, 0, 100) : 0;

  // X: penalización por contradicciones NO absolutas / dificultades reales (0–100)
  const xSum = uniqueX.reduce((acc, ev) => acc + clamp(Number(ev.strength ?? 0.45), 0, 1), 0);
  const X = uniqueX.length ? clamp((1 - Math.exp(-xSum * 0.85)) * 100, 0, 100) : 0;

  // 3. Normalizar dimensiones presentes sin inflar artificialmente dimensiones desconocidas
  const dimDefs = [
    { key: 'M', val: M, weight: w.wm },
    { key: 'S', val: S, weight: w.ws },
    { key: 'L', val: L, weight: w.wl },
    { key: 'C', val: C, weight: w.wc },
    { key: 'E', val: filteredE.length > 0 ? E : null, weight: w.we }
  ];

  let posWeighted = 0;
  let posWeightTotal = 0;
  const presentDims = [];
  const missingDims = [];
  for (const d of dimDefs) {
    if (d.val !== null && d.val !== undefined && Number.isFinite(Number(d.val))) {
      const clampedVal = clamp(Number(d.val), 0, 100);
      posWeighted += d.weight * clampedVal;
      posWeightTotal += d.weight;
      presentDims.push(d.key);
    } else {
      missingDims.push(d.key);
    }
  }

  const positiveBase = posWeightTotal > 0 ? (posWeighted / posWeightTotal) : 0;
  const penalty = w.wx * X;
  const rawScore = positiveBase - penalty;
  const totalScore = round2(clamp(rawScore, 0, 100));

  // Cobertura global considerando también cobertura morfológica CM(H)
  const totalMaxPosWeight = w.wm + w.ws + w.wl + w.wc + w.we;
  const evidenceCoverage = round4(totalMaxPosWeight > 0 ? posWeightTotal / totalMaxPosWeight : 0);

  let tier = RANKING_TIERS.WEAK_POSSIBLE;
  if (totalScore >= 60 && evidenceCoverage >= 0.55) {
    tier = RANKING_TIERS.COMPATIBLE_SUPPORTED;
  }

  return {
    formula: 'T(H) = wm·M + ws·S + wl·L + wc·C + we·E - wx·X',
    R: 1,
    disqualified: false,
    eligibleForRanking: true,
    totalScore,
    rawScore: round2(rawScore),
    positiveBase: round2(positiveBase),
    penalty: round2(penalty),
    tier,
    dimensions: {
      M: M !== null && Number.isFinite(Number(M)) ? round2(clamp(M, 0, 100)) : null,
      S: S !== null && Number.isFinite(Number(S)) ? round2(clamp(S, 0, 100)) : null,
      L: L !== null && Number.isFinite(Number(L)) ? round2(clamp(L, 0, 100)) : null,
      C: C !== null && Number.isFinite(Number(C)) ? round2(clamp(C, 0, 100)) : null,
      E: round2(E),
      X: round2(X)
    },
    morphCoverage: round4(clamp(morphCoverage, 0, 1)),
    evidenceCoverage,
    presentDimensions: presentDims,
    missingDimensions: missingDims,
    weights: w,
    constraints: constraintResult,
    deduplication: {
      uniqueE: filteredE.length,
      duplicatesSkipped: crossDupKeys.length,
      skippedKeys: crossDupKeys
    },
    isCalibratedProbability: false,
    explanation: `T(H) = ${totalScore}/100 [base=${round2(positiveBase)} (M=${M !== null ? round2(M) : '∅'}, S=${S !== null ? round2(S) : '∅'}, L=${L !== null ? round2(L) : '∅'}, C=${C !== null ? round2(C) : '∅'}, E=${round2(E)}) − wx·X=${round2(penalty)}] | R(H)=1 | cobertura=${round2(evidenceCoverage * 100)}%, CM=${round2(morphCoverage * 100)}% (métrica interna no calibrada).`
  };
}

/**
 * Compara un grupo de hipótesis supervivientes (R(H)=1), ordena H1, H2, H3…,
 * calcula D = T(H1) - T(H2) y entropía interna U = -Σ p(H) log2(p(H)).
 */
export function compareScoredHypotheses(hypotheses = [], config = DEFAULT_COMPARISON_CONFIG) {
  const tau = Math.max(0.5, Number(config?.temperatureTau) || DEFAULT_COMPARISON_CONFIG.temperatureTau);
  const ambiguityBand = Number(config?.provisionalSeparationThresholds?.ambiguityBand ?? 4.0);

  const discarded = hypotheses.filter((h) => h.mathEval?.disqualified || h.status === 'DESCARTADA');
  const surviving = hypotheses
    .filter((h) => !(h.mathEval?.disqualified || h.status === 'DESCARTADA'))
    .slice()
    .sort((a, b) => (b.mathEval?.totalScore ?? 0) - (a.mathEval?.totalScore ?? 0));

  const n = surviving.length;
  if (n === 0) {
    return {
      survivingCount: 0,
      discardedCount: discarded.length,
      topHypothesisId: null,
      separationD: null,
      ambiguityLevel: 'SIN_ALTERNATIVAS_ACTIVAS',
      entropyU: 0,
      maxEntropyU: 0,
      normalizedEntropy: 0,
      temperatureTau: tau,
      isCalibratedProbability: false,
      distribution: [],
      hasTie: false,
      decisiveFactors: [],
      explanation: 'Todas las hipótesis evaluadas fueron descartadas por restricciones obligatorias.'
    };
  }

  // Softmax estable numéricamente (para comparación interna, NO probabilidad real)
  const scores = surviving.map((h) => h.mathEval?.totalScore ?? 0);
  const maxS = Math.max(...scores);
  const exps = scores.map((s) => Math.exp((s - maxS) / tau));
  const sumExps = exps.reduce((a, b) => a + b, 0) || 1;
  const probs = exps.map((e) => e / sumExps);

  // Entropía U = -Σ p(H) log2(p(H))
  let entropyU = 0;
  for (const p of probs) {
    if (p > 0) entropyU -= p * Math.log2(p);
  }
  const maxEntropyU = n > 1 ? Math.log2(n) : 0;
  const normalizedEntropy = maxEntropyU > 0 ? entropyU / maxEntropyU : 0;

  const distribution = surviving.map((h, i) => ({
    rank: i + 1,
    hypothesisId: h.id,
    label: h.label,
    score: round2(scores[i]),
    internalWeight: round4(probs[i])
  }));

  const separationD = n >= 2 ? round2(scores[0] - scores[1]) : null;
  const hasTie = n >= 2 && separationD < ambiguityBand;

  // Asignar rango final (MEJOR_RESPALDADA solo cuando hay separación suficiente)
  for (let i = 0; i < surviving.length; i++) {
    const h = surviving[i];
    if (!h.mathEval) continue;
    if (i === 0 && (n === 1 || separationD >= ambiguityBand) && scores[0] >= 55) {
      h.mathEval.tier = RANKING_TIERS.BEST_SUPPORTED;
    } else if (scores[i] >= 55 && (h.mathEval.evidenceCoverage ?? 0) >= 0.5) {
      h.mathEval.tier = RANKING_TIERS.COMPATIBLE_SUPPORTED;
    } else {
      h.mathEval.tier = RANKING_TIERS.WEAK_POSSIBLE;
    }
  }

  // Factores determinantes de la diferencia entre H1 y H2
  const decisiveFactors = [];
  if (n >= 2) {
    const d1 = surviving[0].mathEval?.dimensions || {};
    const d2 = surviving[1].mathEval?.dimensions || {};
    for (const key of ['M', 'S', 'L', 'C', 'E', 'X']) {
      const v1 = d1[key];
      const v2 = d2[key];
      if (Number.isFinite(v1) && Number.isFinite(v2)) {
        const diff = round2(v1 - v2);
        if (Math.abs(diff) >= 2) {
          decisiveFactors.push({
            dimension: key,
            topValue: v1,
            secondValue: v2,
            delta: diff,
            favors: key === 'X' ? (diff < 0 ? 'H1' : 'H2') : (diff > 0 ? 'H1' : 'H2')
          });
        }
      }
    }
  }

  let ambiguityLevel = 'SIN_COMPETENCIA';
  if (n >= 2) {
    if (separationD < ambiguityBand) ambiguityLevel = 'AMBIGUEDAD_ESTRECHA';
    else if (separationD < 10) ambiguityLevel = 'VENTAJA_MODERADA';
    else ambiguityLevel = 'SEPARACION_CLARA';
  }

  const explanation = n >= 2
    ? `D = T(H1) − T(H2) = ${separationD} puntos (banda provisional de ambigüedad: ${ambiguityBand}); entropía interna U = ${round4(entropyU)} bits (máx. ${round4(maxEntropyU)}, norm. ${round2(normalizedEntropy * 100)}%). ${hasTie ? 'Permanece ambigüedad real entre las mejores opciones.' : `«${surviving[0].label}» presenta mayor respaldo comparativo.`} Valores de comparación interna, NO probabilidades calibradas.`
    : `Única hipótesis superviviente tras restricciones obligatorias (T(H1) = ${round2(scores[0])}/100).`;

  return {
    survivingCount: n,
    discardedCount: discarded.length,
    topHypothesisId: surviving[0].id,
    separationD,
    ambiguityLevel,
    entropyU: round4(entropyU),
    maxEntropyU: round4(maxEntropyU),
    normalizedEntropy: round4(normalizedEntropy),
    temperatureTau: tau,
    isCalibratedProbability: false,
    calibrationNote: config?.calibrationNote || DEFAULT_COMPARISON_CONFIG.calibrationNote,
    distribution,
    hasTie,
    decisiveFactors,
    explanation
  };
}
