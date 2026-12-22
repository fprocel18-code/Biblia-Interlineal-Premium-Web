import {
  HYPOTHESIS_STATUS,
  MULTIPLE_VALID_INTERPRETATIONS_POLICY
} from './constants.js';
import { scoreHypothesis, compareScoredHypotheses } from '../math/hypothesis-scorer.js';
import { RANKING_TIERS } from '../math/math-config.js';

/**
 * Motor de hipótesis y comparación de interpretaciones alternativas.
 * Combina:
 * - Política estricta MULTIPLE_VALID_INTERPRETATIONS_POLICY (nunca suprime alternativas válidas).
 * - Restricciones obligatorias R(H) = ∏ ri ANTES de puntuar.
 * - Puntuación matemática T(H) = wm*M + ws*S + wl*L + wc*C + we*E - wx*X (0–100).
 * - Separación D = T(H1) - T(H2) y entropía interna U (NO probabilidades calibradas).
 */
export function createHypothesis({
  id,
  scope = 'VERSE', // 'WORD' | 'PHRASE' | 'CLAUSE' | 'VERSE'
  category = 'SINTAXIS', // 'MORFOLOGIA' | 'SINTAXIS' | 'CONSTRUCCION' | 'SEMANTICA_COMPATIBLE' | 'TRADUCCION'
  topic,
  label,
  proposal,
  targetWordIds = [],
  supportingRules = [],
  favorableEvidence = [],
  difficulties = [],
  contradictions = [],
  missingInfo = [],
  translationImpact = '',
  bibliographicRefs = [],
  statusOverride = null,
  strengthNote = '',
  mathInputs = null,
  constraints = [],
  usedEvidenceKeys = new Set()
}) {
  // Si se proporcionan contradicciones verificables y no hay restricción explícita previa,
  // traducirlas en una restricción obligatoria violada (R(H) = 0).
  const effectiveConstraints = Array.isArray(constraints) ? [...constraints] : [];
  if (contradictions.length > 0 && !effectiveConstraints.some((c) => c && c.passed === false)) {
    for (const contr of contradictions) {
      effectiveConstraints.push({
        id: `contr_${contr.ruleId || id}`,
        type: 'CONTRADICCION_CON_RELACION_ESTABLECIDA',
        strength: 'RESTRICCION_OBLIGATORIA',
        ruleId: contr.ruleId || null,
        label: contr.examinedInterpretation || label,
        passed: false,
        reason: contr.conditionFailed || 'Contradicción gramatical obligatoria.'
      });
    }
  }

  // Evaluar matemáticamente (si no se pasan dimensiones explícitas, estimarlas sin inventar datos)
  const defaultM = mathInputs?.M !== undefined ? mathInputs.M : (favorableEvidence.some((e) => e.type === 'ANALISIS_MORFOLOGICO') ? 76 : null);
  const defaultS = mathInputs?.S !== undefined ? mathInputs.S : (favorableEvidence.some((e) => e.type === 'REGLA_APLICADA' || e.type === 'RELACION_SINTACTICA_INFERIDA') ? 74 : null);
  const defaultL = mathInputs?.L !== undefined ? mathInputs.L : (favorableEvidence.some((e) => e.type === 'DATO_LEXICO') ? 72 : null);
  const defaultC = mathInputs?.C !== undefined ? mathInputs.C : (favorableEvidence.some((e) => e.type === 'CONTEXTO_INMEDIATO') ? 68 : null);
  const additionalE = Array.isArray(mathInputs?.additionalEvidence)
    ? mathInputs.additionalEvidence
    : favorableEvidence.map((ev) => ({
        evidenceKey: ev.evidenceKey,
        type: ev.type,
        ruleId: ev.ruleId,
        wordIds: ev.wordIds,
        label: ev.label,
        strength: ev.strength ?? 0.5
      }));
  const counterX = Array.isArray(mathInputs?.counterEvidence)
    ? mathInputs.counterEvidence
    : difficulties.map((d, idx) => ({
        evidenceKey: `diff|${id}|${idx}|${String(d).slice(0, 40).toLowerCase()}`,
        label: String(d),
        strength: 0.40
      }));

  const mathEval = scoreHypothesis({
    constraints: effectiveConstraints,
    M: defaultM,
    morphCoverage: mathInputs?.morphCoverage ?? (defaultM !== null ? 0.75 : 0.5),
    S: defaultS,
    L: defaultL,
    C: defaultC,
    additionalEvidence: additionalE,
    counterEvidence: counterX,
    usedEvidenceKeys,
    weights: mathInputs?.weights
  });

  let status = statusOverride;
  if (!status) {
    if (mathEval.disqualified || (contradictions.length > 0 && MULTIPLE_VALID_INTERPRETATIONS_POLICY.requireVerifiableJustificationForRejection)) {
      status = HYPOTHESIS_STATUS.DISCARDED;
    } else if (missingInfo.length > 0 && favorableEvidence.length === 0) {
      status = HYPOTHESIS_STATUS.INDETERMINATE;
    } else if (favorableEvidence.length > 0 && difficulties.length === 0) {
      status = HYPOTHESIS_STATUS.SUPPORTED;
    } else if (favorableEvidence.length > 0) {
      status = HYPOTHESIS_STATUS.POSSIBLE;
    } else {
      status = HYPOTHESIS_STATUS.INDETERMINATE;
    }
  }

  const supportCount = favorableEvidence.length + supportingRules.length;
  const difficultyCount = difficulties.length;

  return {
    id,
    scope,
    category,
    topic,
    label,
    proposal,
    targetWordIds,
    supportingRules: [...new Set(supportingRules)],
    favorableEvidence,
    difficulties,
    contradictions,
    missingInfo,
    translationImpact,
    bibliographicRefs,
    status,
    strengthNote,
    mathEval,
    constraintsApplied: mathEval.constraints,
    score: mathEval.totalScore,
    scoreExplanation: mathEval.explanation,
    rankingTier: status === HYPOTHESIS_STATUS.DISCARDED ? RANKING_TIERS.DISCARDED : mathEval.tier,
    evaluationSummary: {
      supportCount,
      difficultyCount,
      contradictionCount: contradictions.length,
      missingInfoCount: missingInfo.length,
      R: mathEval.R,
      totalScore: mathEval.totalScore,
      morphCoverage: mathEval.morphCoverage,
      evidenceCoverage: mathEval.evidenceCoverage,
      isCalibratedProbability: false
    }
  };
}

/**
 * Agrupa hipótesis por tema (`topic`), aplica comparación matemática T(H),
 * calcula D = T(H1) - T(H2) y entropía interna U, y detecta empates objetivos sin eliminar ninguna.
 */
export function compareHypothesisGroups(hypotheses = [], comparisonConfig = undefined) {
  const byTopic = new Map();
  for (const h of hypotheses) {
    const key = h.topic || h.category || 'General';
    if (!byTopic.has(key)) byTopic.set(key, []);
    byTopic.get(key).push(h);
  }

  const groups = [];
  for (const [topic, list] of byTopic.entries()) {
    const active = list.filter((h) => h.status !== HYPOTHESIS_STATUS.DISCARDED);
    const supported = list.filter((h) => h.status === HYPOTHESIS_STATUS.SUPPORTED);
    const possible = list.filter((h) => h.status === HYPOTHESIS_STATUS.POSSIBLE);
    const indeterminate = list.filter((h) => h.status === HYPOTHESIS_STATUS.INDETERMINATE);
    const discarded = list.filter((h) => h.status === HYPOTHESIS_STATUS.DISCARDED);

    const mathComparison = compareScoredHypotheses(list, comparisonConfig);
    // Sincronizar rankingTier tras comparar el grupo completo
    for (const h of list) {
      if (h.status === HYPOTHESIS_STATUS.DISCARDED) h.rankingTier = RANKING_TIERS.DISCARDED;
      else if (h.mathEval?.tier) h.rankingTier = h.mathEval.tier;
    }

    const numWord = (n) => {
      const words = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
      return words[n] || String(n);
    };

    let hasTie = false;
    let tieExplanation = null;
    if (MULTIPLE_VALID_INTERPRETATIONS_POLICY.preserveTies && active.length >= 2) {
      if (mathComparison.hasTie) {
        hasTie = true;
        tieExplanation = `Aquí hay ${numWord(Math.min(active.length, mathComparison.distribution.filter((d) => Math.abs((mathComparison.distribution[0]?.score ?? 0) - d.score) < 4).length || 2))} lecturas para «${topic}» con separación matemática mínima (D = ${mathComparison.separationD} puntos). Ninguna se descarta: revisa el contexto del pasaje para valorar qué pista inclina la balanza.`;
      } else if (supported.length >= 2 && mathComparison.separationD !== null && mathComparison.separationD < 4) {
        hasTie = true;
        tieExplanation = `Aquí hay ${numWord(supported.length)} formas distintas de entender «${topic}», y todas cuentan con un respaldo parecido en la gramática (D = ${mathComparison.separationD}). En lugar de forzar una sola respuesta ganadora, las dejamos todas abiertas para que puedas mirarlas junto con el resto del pasaje.`;
      } else if (supported.length === 0 && possible.length >= 2) {
        const netScores = possible.map((h) => h.evaluationSummary.supportCount - h.evaluationSummary.difficultyCount);
        const top = Math.max(...netScores);
        const topCount = netScores.filter((s) => s === top).length;
        if (topCount >= 2 && (mathComparison.separationD === null || mathComparison.separationD < 6)) {
          hasTie = true;
          tieExplanation = `Aquí hay ${numWord(topCount)} lecturas posibles para «${topic}» que tienen una fuerza parecida (D = ${mathComparison.separationD ?? 0}). Ninguna gana por sí sola únicamente con esta frase, así que te mostramos todas lado a lado y qué información del resto del capítulo ayudaría a resolver la ambigüedad.`;
        }
      }
    }

    const bestSupportedHypothesis = mathComparison.topHypothesisId
      ? list.find((h) => h.id === mathComparison.topHypothesisId) || null
      : null;

    groups.push({
      topic,
      total: list.length,
      activeCount: active.length,
      supportedCount: supported.length,
      possibleCount: possible.length,
      indeterminateCount: indeterminate.length,
      discardedCount: discarded.length,
      hasTie,
      tieExplanation,
      mathComparison,
      separationD: mathComparison.separationD,
      entropyU: mathComparison.entropyU,
      bestSupportedId: hasTie ? null : (bestSupportedHypothesis?.id || null),
      bestSupportedLabel: hasTie ? null : (bestSupportedHypothesis?.label || null),
      hypotheses: list
    });
  }

  return groups;
}
