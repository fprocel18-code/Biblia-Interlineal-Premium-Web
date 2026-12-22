import {
  HYPOTHESIS_STATUS,
  MULTIPLE_VALID_INTERPRETATIONS_POLICY
} from './constants.js';
import { scoreHypothesis, compareScoredHypotheses } from '../math/hypothesis-scorer.js';
import { RANKING_TIERS } from '../math/math-config.js';

/**
 * Motor interno de hipótesis y comparación de interpretaciones alternativas.
 *
 * Representa cada hipótesis internamente mediante:
 *   Hᵢ = (Mᵢ, Sᵢ, Lᵢ, Cᵢ, Rᵢ, Eᵢ)  con valores en [0, 1]
 *   Q*(Hᵢ) = R(Hᵢ) × Q(Hᵢ)
 *   Δ = Q*(H₁) − Q*(H₂)
 *
 * Las explicaciones visibles para el usuario se redactan en lenguaje natural,
 * sin exponer fórmulas, pesos ni puntuaciones numéricas internas.
 */
export function createHypothesis({
  id,
  scope = 'VERSE',
  category = 'SINTAXIS',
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

  // Normalizar si alguna entrada heredada viniera en escala > 1
  const to01 = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n)) return null;
    return n > 1 ? n / 100 : n;
  };

  const defaultM = mathInputs?.M !== undefined ? to01(mathInputs.M) : (favorableEvidence.some((e) => e.type === 'ANALISIS_MORFOLOGICO') ? 0.78 : null);
  const defaultS = mathInputs?.S !== undefined ? to01(mathInputs.S) : (favorableEvidence.some((e) => e.type === 'REGLA_APLICADA' || e.type === 'RELACION_SINTACTICA_INFERIDA') ? 0.74 : null);
  const defaultL = mathInputs?.L !== undefined ? to01(mathInputs.L) : (favorableEvidence.some((e) => e.type === 'DATO_LEXICO') ? 0.72 : null);
  const defaultC = mathInputs?.C !== undefined ? to01(mathInputs.C) : (favorableEvidence.some((e) => e.type === 'CONTEXTO_INMEDIATO') ? 0.68 : null);

  const additionalE = Array.isArray(mathInputs?.additionalEvidence)
    ? mathInputs.additionalEvidence
    : favorableEvidence.map((ev) => ({
        id: ev.id,
        evidenceKey: ev.evidenceKey,
        type: ev.type,
        ruleId: ev.ruleId,
        wordIds: ev.wordIds,
        hypothesisId: id,
        label: ev.label,
        direction: 'FAVOR',
        reliability: ev.reliability,
        relevance: ev.relevance ?? ev.strength ?? 0.55,
        dependence: ev.dependence,
        dependsOn: ev.dependsOn
      }));

  const counterX = Array.isArray(mathInputs?.counterEvidence)
    ? mathInputs.counterEvidence
    : difficulties.map((d, idx) => ({
        evidenceKey: `diff|${id}|${idx}|${String(d).slice(0, 40).toLowerCase()}`,
        type: 'CONTEXTO_INMEDIATO',
        hypothesisId: id,
        label: String(d),
        direction: 'CONTRA',
        reliability: 0.72,
        relevance: 0.42
      }));

  const mathEval = scoreHypothesis({
    constraints: effectiveConstraints,
    M: defaultM,
    morphCoverage: mathInputs?.morphCoverage ?? (defaultM !== null ? 0.75 : 0),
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
    score: mathEval.QStar,
    rankingTier: status === HYPOTHESIS_STATUS.DISCARDED ? RANKING_TIERS.DISCARDED : mathEval.tier,
    evaluationSummary: {
      supportCount,
      difficultyCount,
      contradictionCount: contradictions.length,
      missingInfoCount: missingInfo.length
    }
  };
}

/**
 * Agrupa hipótesis por tema, evalúa Δ = Q*(H1) - Q*(H2) internamente y redacta
 * explicaciones naturales de ambigüedad sin filtrar maquinaria matemática.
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
    for (const h of list) {
      if (h.status === HYPOTHESIS_STATUS.DISCARDED) h.rankingTier = RANKING_TIERS.DISCARDED;
      else if (h.mathEval?.tier) h.rankingTier = h.mathEval.tier;
    }

    let hasTie = false;
    let tieExplanation = null;
    if (MULTIPLE_VALID_INTERPRETATIONS_POLICY.preserveTies && active.length >= 2) {
      if (mathComparison.isExactTie) {
        hasTie = true;
        tieExplanation = `La forma gramatical de «${topic}» permite ambas interpretaciones por igual. Los datos disponibles no bastan para distinguirlas con seguridad; conviene revisar el contexto amplio del pasaje.`;
      } else if (mathComparison.isCompetitive) {
        hasTie = true;
        tieExplanation = `Existen varias lecturas gramaticalmente compatibles para «${topic}» con respaldo cercano. En lugar de forzar una sola respuesta, se mantienen abiertas para que puedan evaluarse junto con el contexto del pasaje.`;
      } else if (supported.length === 0 && possible.length >= 2) {
        const netScores = possible.map((h) => h.evaluationSummary.supportCount - h.evaluationSummary.difficultyCount);
        const top = Math.max(...netScores);
        const topCount = netScores.filter((s) => s === top).length;
        if (topCount >= 2 && (mathComparison.delta === null || mathComparison.delta < 0.06)) {
          hasTie = true;
          tieExplanation = `Varias lecturas posibles para «${topic}» mantienen un respaldo parecido. Los datos locales de esta frase por sí solos no obligan a descartar ninguna de ellas.`;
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
      bestSupportedId: hasTie ? null : (bestSupportedHypothesis?.id || null),
      bestSupportedLabel: hasTie ? null : (bestSupportedHypothesis?.label || null),
      hypotheses: list
    });
  }

  return groups;
}
