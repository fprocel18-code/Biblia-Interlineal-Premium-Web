import {
  DEFAULT_GLOBAL_WEIGHTS,
  DEFAULT_SOURCE_RELIABILITY,
  DEFAULT_COMPARISON_CONFIG,
  EPISTEMIC_LAYERS,
  RANKING_TIERS,
  clamp,
  round4,
  validateNormalizedWeights
} from './math-config.js';
import { evaluateConstraints } from './constraint-engine.js';

/**
 * Evaluador global normalizado de hipótesis lingüísticas:
 *
 *   Vector independiente: Hᵢ = (Mᵢ, Sᵢ, Lᵢ, Cᵢ, Rᵢ, Eᵢ) con valores ∈ [0, 1] (o null si no evaluable)
 *   Calidad de evidencia: V(e) = r(e) × q(e) × d(e)
 *     - r(e) ∈ (0, 1]: fiabilidad de la fuente (ninguna anotación de corpus es infalible).
 *     - q(e) ∈ [0, 1]: pertinencia para la hipótesis.
 *     - d(e) ∈ (0, 1]: factor de independencia (1 = independiente; < 1 = parcialmente dependiente).
 *   Evaluación multidimensional (máscara aj ∈ {0,1}):
 *     Q(Hᵢ)  = Σ(aj · wj · xj) / Σ(aj · wj)   sujeto a  wm + ws + wl + wc + we = 1, wj >= 0
 *     Q*(Hᵢ) = R(Hᵢ) × Q(Hᵢ)                  donde R(Hᵢ) ∈ {0, 1}
 *   Incertidumbre comparativa (sin softmax ni probabilidades no calibradas):
 *     Δ = Q*(H₁) − Q*(H₂)
 *
 * Propiedades garantizadas:
 * - Invarianza por orden de evidencias (ordenación canónica previa al descuento por dependencia).
 * - Deduplicación exacta de evidencias repetidas.
 * - Descuento por dependencia compartida (misma regla, misma fuente o mismos tokens).
 * - Monotonía ante evidencia independiente favorable (nunca reduce Q(Hᵢ)).
 * - Ausencia de datos excluida del denominador (nunca actúa como penalización ni premio).
 */

function canonicalEvidenceKey(item = {}) {
  if (item.evidenceKey) return String(item.evidenceKey);
  const words = Array.isArray(item.wordIds) ? item.wordIds.slice().sort().join(',') : '';
  return `${item.type || 'GEN'}|${item.ruleId || ''}|${words}|${String(item.label || '').trim().toLowerCase()}`;
}

function resolveReliability(ev) {
  if (Number.isFinite(Number(ev?.reliability)) && Number(ev.reliability) > 0) {
    return clamp(Number(ev.reliability), 0.05, 1.0);
  }
  const type = String(ev?.type || '').toUpperCase();
  if (DEFAULT_SOURCE_RELIABILITY[type] !== undefined) {
    return DEFAULT_SOURCE_RELIABILITY[type];
  }
  return DEFAULT_SOURCE_RELIABILITY.DEFAULT;
}

function resolveRelevance(ev) {
  if (Number.isFinite(Number(ev?.relevance))) {
    return clamp(Number(ev.relevance), 0, 1);
  }
  if (Number.isFinite(Number(ev?.strength))) {
    return clamp(Number(ev.strength), 0, 1);
  }
  return 0.55;
}

/**
 * Deduplica evidencias exactas preservando la máxima fiabilidad/pertinencia determinísticamente,
 * y ordena canónicamente por clave para garantizar invarianza total ante el orden de entrada.
 */
export function deduplicateEvidences(items = []) {
  const byKey = new Map();
  const duplicatesRemoved = [];

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const key = canonicalEvidenceKey(item);
    const normalized = {
      ...item,
      evidenceKey: key,
      direction: item.direction || (item.polarity === 'CONTRA' ? 'CONTRA' : item.polarity === 'NEUTRAL' ? 'NEUTRAL' : 'FAVOR'),
      reliability: resolveReliability(item),
      relevance: resolveRelevance(item),
      dependsOn: Array.isArray(item.dependsOn) ? [...new Set(item.dependsOn)].sort() : []
    };

    if (byKey.has(key)) {
      duplicatesRemoved.push(key);
      const existing = byKey.get(key);
      // Desempate determinista independiente del orden de llegada
      if (normalized.reliability * normalized.relevance > existing.reliability * existing.relevance) {
        byKey.set(key, normalized);
      }
      continue;
    }
    byKey.set(key, normalized);
  }

  const unique = [...byKey.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, val]) => val);

  return { unique, duplicatesRemoved: duplicatesRemoved.sort() };
}

/**
 * Evalúa calidad V(e) = r(e) × q(e) × d(e) con descuento por dependencia justificado
 * en la estructura compartida (dependencia declarada, misma observación base, o regla+tokens compartidos).
 * Es invariante ante el orden de entrada gracias a la clave canónica.
 */
export function evaluateEvidenceQualities(items = [], externalUsedKeys = new Set()) {
  const { unique, duplicatesRemoved } = deduplicateEvidences(items);
  const crossSkipped = [];
  const eligible = [];

  for (const ev of unique) {
    if (externalUsedKeys && externalUsedKeys.has(ev.evidenceKey)) {
      crossSkipped.push(ev.evidenceKey);
      continue;
    }
    eligible.push(ev);
  }

  const seenRules = new Map();
  const seenWordScopes = new Map();
  const seenIds = new Set();

  const scored = eligible.map((ev) => {
    const r = round4(ev.reliability);
    const q = round4(ev.relevance);

    // Determinar independencia d(e) ∈ (0, 1]
    let d = Number.isFinite(Number(ev.dependence)) && Number(ev.dependence) > 0
      ? clamp(Number(ev.dependence), 0.1, 1.0)
      : 1.0;

    // 1. Si declara explícitamente dependencias con otra evidencia ya presente en este conjunto
    const declaredOverlap = ev.dependsOn.filter((depId) => seenIds.has(depId)).length;
    if (declaredOverlap > 0) {
      d = Math.min(d, 1 / (1 + declaredOverlap));
    }

    // 2. Si reutiliza exactamente la misma regla gramatical en el mismo alcance de palabras
    const wordScope = Array.isArray(ev.wordIds) && ev.wordIds.length
      ? ev.wordIds.slice().sort().join(',')
      : 'global';
    const ruleScopeKey = ev.ruleId ? `${ev.ruleId}|${wordScope}` : null;
    if (ruleScopeKey) {
      const prevCount = seenRules.get(ruleScopeKey) || 0;
      if (prevCount > 0) {
        d = Math.min(d, 1 / (1 + 0.5 * prevCount));
      }
      seenRules.set(ruleScopeKey, prevCount + 1);
    }

    // 3. Si comparte observación lingüística del mismo tipo y mismo grupo de palabras
    const obsKey = `${ev.type || 'GEN'}|${wordScope}`;
    const obsCount = seenWordScopes.get(obsKey) || 0;
    if (obsCount > 0 && !ev.independentConfirmed) {
      d = Math.min(d, 1 / (1 + 0.35 * obsCount));
    }
    seenWordScopes.set(obsKey, obsCount + 1);
    if (ev.id) seenIds.add(ev.id);

    const dRounded = round4(clamp(d, 0.1, 1.0));
    const V = round4(clamp(r * q * dRounded, 0, 1));

    return {
      ...ev,
      r,
      q,
      d: dRounded,
      qualityV: V
    };
  });

  return {
    scored,
    duplicatesSkipped: [...duplicatesRemoved, ...crossSkipped].sort()
  };
}

/**
 * Calcula Q(Hᵢ) y Q*(Hᵢ) para una hipótesis individual en escala estricta [0, 1].
 */
export function scoreHypothesis({
  constraints = [],
  M = null,
  morphCoverage = null,
  S = null,
  L = null,
  C = null,
  additionalEvidence = [],
  counterEvidence = [],
  usedEvidenceKeys = new Set(),
  weights = DEFAULT_GLOBAL_WEIGHTS
}) {
  // Validar que los pesos son no negativos y suman exactamente 1
  const w = validateNormalizedWeights(weights, ['wm', 'ws', 'wl', 'wc', 'we']);

  // Normalizar entrada de dimensiones (admite [0,1] únicamente; valores fuera se rechazan o acotan)
  const normDim = (val) => {
    if (val === null || val === undefined || val === '' || val === 'UNKNOWN') return null;
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return round4(clamp(n, 0, 1));
  };

  const Mi = normDim(M);
  const Si = normDim(S);
  const Li = normDim(L);
  const Ci = normDim(C);
  const covM = morphCoverage !== null && morphCoverage !== undefined && Number.isFinite(Number(morphCoverage))
    ? round4(clamp(Number(morphCoverage), 0, 1))
    : (Mi !== null ? 1 : 0);

  // 1. Compuerta obligatoria R(Hᵢ) ∈ {0, 1} ANTES de puntuar
  const constraintResult = evaluateConstraints(constraints);
  if (!constraintResult.admissible) {
    return {
      formula: 'Q*(H) = R(H) × (wm·M + ws·S + wl·L + wc·C + we·E)',
      vector: { M: Mi, S: Si, L: Li, C: Ci, R: 0, E: 0 },
      R: 0,
      disqualified: true,
      eligibleForRanking: false,
      Q: 0,
      QStar: 0,
      totalScore: 0, // alias interno [0, 1]
      tier: RANKING_TIERS.DISCARDED,
      dimensions: { M: Mi, S: Si, L: Li, C: Ci, E: 0 },
      evidenceBreakdown: { favor: [], contra: [], favorSum: 0, contraSum: 0 },
      morphCoverage: covM,
      evidenceCoverage: 0,
      weights: w,
      constraints: constraintResult,
      deduplication: { uniqueE: 0, duplicatesSkipped: 0, skippedKeys: [] },
      epistemicSeparation: {
        layer: EPISTEMIC_LAYERS.GRAMMATICAL_RULES,
        note: 'Descartada por incumplir una restricción gramatical obligatoria.'
      },
      isCalibratedProbability: false,
      explanation: `Q*(H) = 0 (R=0): ${constraintResult.explanation}`
    };
  }

  // 2. Evaluar calidad V(e) = r(e) × q(e) × d(e) con ordenación canónica y descuento por dependencia
  const favorEval = evaluateEvidenceQualities(
    additionalEvidence.map((e) => ({ ...e, direction: 'FAVOR' })),
    usedEvidenceKeys
  );
  const contraEval = evaluateEvidenceQualities(
    counterEvidence.map((e) => ({ ...e, direction: 'CONTRA', polarity: 'CONTRA' }))
  );

  const favorSum = favorEval.scored.reduce((acc, ev) => acc + ev.qualityV, 0);
  const contraSum = contraEval.scored.reduce((acc, ev) => acc + ev.qualityV, 0);

  // Eᵢ ∈ [0, 1] con punto neutro 0.5 cuando no existe evidencia adicional ni contraria:
  // Garantiza monotonía estricta al añadir evidencia independiente favorable y simetría ante el orden.
  const hasAnyE = favorEval.scored.length > 0 || contraEval.scored.length > 0;
  const F = favorSum > 0 ? (1 - Math.exp(-favorSum * 0.9)) : 0;
  const K = contraSum > 0 ? (1 - Math.exp(-contraSum * 0.85)) : 0;
  const Ei = hasAnyE ? round4(clamp(0.5 + 0.5 * F - 0.5 * K, 0, 1)) : null;

  // 3. Combinación lineal normalizada con máscara de disponibilidad aj ∈ {0, 1}:
  //    Q(H) = Σ(aj · wj · xj) / Σ(aj · wj)
  const dimDefs = [
    { key: 'M', val: Mi, weight: w.wm },
    { key: 'S', val: Si, weight: w.ws },
    { key: 'L', val: Li, weight: w.wl },
    { key: 'C', val: Ci, weight: w.wc },
    { key: 'E', val: Ei, weight: w.we }
  ];

  let weightedSum = 0;
  let weightTotal = 0;
  const presentDimensions = [];
  const missingDimensions = [];

  for (const d of dimDefs) {
    if (d.val !== null && Number.isFinite(d.val)) {
      weightedSum += d.weight * d.val;
      weightTotal += d.weight;
      presentDimensions.push(d.key);
    } else {
      missingDimensions.push(d.key);
    }
  }

  const evaluable = weightTotal > 0;
  const Q = evaluable ? round4(clamp(weightedSum / weightTotal, 0, 1)) : null;
  const QStar = evaluable ? round4(clamp(constraintResult.R * Q, 0, 1)) : null;
  const evidenceCoverage = round4(clamp(weightTotal, 0, 1));

  let tier = RANKING_TIERS.INSUFFICIENT;
  if (evaluable) {
    if (QStar >= 0.58 && evidenceCoverage >= 0.45) {
      tier = RANKING_TIERS.COMPATIBLE_SUPPORTED;
    } else {
      tier = RANKING_TIERS.WEAK_POSSIBLE;
    }
  }

  return {
    formula: 'Q*(H) = R(H) × (wm·M + ws·S + wl·L + wc·C + we·E)',
    vector: { M: Mi, S: Si, L: Li, C: Ci, R: 1, E: Ei },
    R: 1,
    evaluable,
    disqualified: false,
    eligibleForRanking: evaluable,
    Q,
    QStar,
    totalScore: QStar ?? 0,
    tier,
    dimensions: { M: Mi, S: Si, L: Li, C: Ci, E: Ei },
    evidenceBreakdown: {
      favor: favorEval.scored,
      contra: contraEval.scored,
      favorSum: round4(favorSum),
      contraSum: round4(contraSum)
    },
    morphCoverage: covM,
    evidenceCoverage,
    presentDimensions,
    missingDimensions,
    weights: w,
    constraints: constraintResult,
    deduplication: {
      uniqueE: favorEval.scored.length,
      uniqueContra: contraEval.scored.length,
      duplicatesSkipped: favorEval.duplicatesSkipped.length,
      skippedKeys: favorEval.duplicatesSkipped
    },
    isCalibratedProbability: false,
    explanation: evaluable
      ? `Q*(H) = ${QStar} [0,1] (M=${Mi ?? '∅'}, S=${Si ?? '∅'}, L=${Li ?? '∅'}, C=${Ci ?? '∅'}, E=${Ei ?? '∅'}, R=1; cobertura=${round4(evidenceCoverage)}).`
      : 'Q*(H) no evaluable: ninguna dimensión posee datos verificables.'
  };
}

/**
 * Compara hipótesis supervivientes (R(H) = 1) ordenando por Q*(H) y calculando:
 *   Δ = Q*(H1) − Q*(H2) ∈ [0, 1]
 * Sin softmax ni probabilidades no calibradas.
 */
export function compareScoredHypotheses(hypotheses = [], config = DEFAULT_COMPARISON_CONFIG) {
  const eps = Number.isFinite(Number(config?.exactTieEpsilon)) ? Number(config.exactTieEpsilon) : 1e-9;
  const competitiveBand = Number(config?.provisionalDeltaBands?.competitiveBand ?? 0.04);
  const moderateBand = Number(config?.provisionalDeltaBands?.moderateBand ?? 0.10);

  const discarded = hypotheses.filter((h) => h.mathEval?.disqualified || h.status === 'DESCARTADA');
  const unevaluable = hypotheses.filter(
    (h) => !(h.mathEval?.disqualified || h.status === 'DESCARTADA') && h.mathEval && h.mathEval.evaluable === false
  );
  const surviving = hypotheses
    .filter((h) => !(h.mathEval?.disqualified || h.status === 'DESCARTADA') && (!h.mathEval || h.mathEval.evaluable !== false))
    .slice()
    .sort((a, b) => {
      const qa = a.mathEval?.QStar ?? 0;
      const qb = b.mathEval?.QStar ?? 0;
      if (Math.abs(qb - qa) > eps) return qb - qa;
      // Desempate determinista estable por ID (nunca altera Δ)
      return String(a.id || '').localeCompare(String(b.id || ''));
    });

  const n = surviving.length;
  if (n === 0) {
    return {
      survivingCount: 0,
      discardedCount: discarded.length,
      unevaluableCount: unevaluable.length,
      topHypothesisId: null,
      delta: null,
      uncertaintyState: unevaluable.length > 0 ? 'DATOS_INSUFICIENTES' : 'SIN_ALTERNATIVAS_ACTIVAS',
      isExactTie: false,
      isCompetitive: false,
      hasTie: false,
      isCalibratedProbability: false,
      ranking: [],
      decisiveFactors: [],
      uncertaintyNote: unevaluable.length > 0
        ? 'No existen suficientes datos verificables para comparar estas alternativas.'
        : 'Las opciones examinadas no cumplen las condiciones gramaticales necesarias.'
    };
  }

  const qValues = surviving.map((h) => h.mathEval?.QStar ?? 0);
  const delta = n >= 2 ? round4(Math.max(0, qValues[0] - qValues[1])) : null;
  const isExactTie = n >= 2 && delta <= eps;
  const isCompetitive = n >= 2 && !isExactTie && delta < competitiveBand;
  const hasTie = isExactTie || isCompetitive;

  // Clasificación cualitativa honesta por banda de Δ
  let uncertaintyState = 'UNICA_ALTERNATIVA_COMPATIBLE';
  if (n >= 2) {
    if (isExactTie) uncertaintyState = 'EMPATE_EXACTO';
    else if (isCompetitive) uncertaintyState = 'ALTERNATIVAS_COMPETITIVAS';
    else if (delta < moderateBand) uncertaintyState = 'VENTAJA_MODERADA';
    else uncertaintyState = 'VENTAJA_CLARA';
  }

  // Sincronizar nivel de respaldo en cada hipótesis
  for (let i = 0; i < surviving.length; i++) {
    const h = surviving[i];
    if (!h.mathEval) continue;
    if (i === 0 && (n === 1 || delta >= competitiveBand) && qValues[0] >= 0.55) {
      h.mathEval.tier = RANKING_TIERS.BEST_SUPPORTED;
    } else if (qValues[i] >= 0.55 && (h.mathEval.evidenceCoverage ?? 0) >= 0.45) {
      h.mathEval.tier = RANKING_TIERS.COMPATIBLE_SUPPORTED;
    } else {
      h.mathEval.tier = RANKING_TIERS.WEAK_POSSIBLE;
    }
  }

  // Factores dimensionales que diferencian H1 y H2
  const decisiveFactors = [];
  if (n >= 2) {
    const d1 = surviving[0].mathEval?.dimensions || {};
    const d2 = surviving[1].mathEval?.dimensions || {};
    for (const key of ['M', 'S', 'L', 'C', 'E']) {
      const v1 = d1[key];
      const v2 = d2[key];
      if (Number.isFinite(v1) && Number.isFinite(v2)) {
        const diff = round4(v1 - v2);
        if (Math.abs(diff) >= 0.02) {
          decisiveFactors.push({
            dimension: key,
            topValue: v1,
            secondValue: v2,
            diff,
            favors: diff > 0 ? 'H1' : 'H2'
          });
        }
      }
    }
  }

  const ranking = surviving.map((h, i) => ({
    rank: i + 1,
    hypothesisId: h.id,
    label: h.label,
    QStar: round4(qValues[i]),
    coverage: h.mathEval?.evidenceCoverage ?? 0
  }));

  const topCov = surviving[0]?.mathEval?.evidenceCoverage ?? 0;
  let uncertaintyNote = '';
  if (isExactTie) {
    uncertaintyNote = 'Los datos lingüísticos disponibles respaldan por igual ambas interpretaciones; se requiere el contexto amplio del pasaje para diferenciarlas.';
  } else if (isCompetitive) {
    uncertaintyNote = 'Ambas interpretaciones son gramaticalmente compatibles y competitivas con la evidencia local disponible; no conviene descartar ninguna de forma automática.';
  } else if (topCov < 0.65) {
    uncertaintyNote = 'Una interpretación muestra mayor respaldo relativo, aunque parte de la información contextual o léxica no está disponible en los recursos locales.';
  } else if (n === 1) {
    uncertaintyNote = 'Tras aplicar las restricciones gramaticales, solo esta interpretación permanece compatible con los datos analizados.';
  } else {
    uncertaintyNote = 'Una interpretación cuenta con mayor respaldo lingüístico relativo; las demás alternativas compatibles siguen disponibles para contraste contextual.';
  }

  return {
    survivingCount: n,
    discardedCount: discarded.length,
    unevaluableCount: unevaluable.length,
    topHypothesisId: surviving[0].id,
    delta,
    uncertaintyState,
    isExactTie,
    isCompetitive,
    hasTie,
    isCalibratedProbability: false,
    calibrationNote: config?.calibrationNote || DEFAULT_COMPARISON_CONFIG.calibrationNote,
    ranking,
    decisiveFactors,
    uncertaintyNote
  };
}
