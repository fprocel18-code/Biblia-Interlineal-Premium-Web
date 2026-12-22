import { EVIDENCE_TYPE } from './constants.js';
import {
  deterministicHash,
  EPISTEMIC_LAYERS,
  DEFAULT_SOURCE_RELIABILITY,
  clamp,
  round4
} from '../math/math-config.js';

/**
 * Motor de evidencias y trazabilidad verificable (100% determinístico).
 * Cada evidencia registra identificador único, tipo, fuente, regla relacionada,
 * dirección del efecto, fiabilidad r(e), pertinencia q(e) y dependencias.
 */
function inferEpistemicLayer(type) {
  switch (type) {
    case EVIDENCE_TYPE.MORPHOLOGY: return EPISTEMIC_LAYERS.MORPHOLOGICAL_DATA;
    case EVIDENCE_TYPE.CORPUS_DATA: return EPISTEMIC_LAYERS.CORPUS_DATA;
    case EVIDENCE_TYPE.RULE:
    case EVIDENCE_TYPE.EXCEPTION:
    case EVIDENCE_TYPE.CONTRADICTION: return EPISTEMIC_LAYERS.GRAMMATICAL_RULES;
    case EVIDENCE_TYPE.INFERRED_SYNTAX: return EPISTEMIC_LAYERS.SYNTACTIC_INFERENCES;
    case EVIDENCE_TYPE.LEXICON: return EPISTEMIC_LAYERS.SEMANTIC_INFERENCES;
    case EVIDENCE_TYPE.CONTEXT: return EPISTEMIC_LAYERS.CONTEXTUAL_CONCLUSIONS;
    default: return EPISTEMIC_LAYERS.GRAMMATICAL_RULES;
  }
}

export function createEvidence({
  type = EVIDENCE_TYPE.RULE,
  label,
  detail,
  source = 'Regla interna del motor',
  polarity = 'FAVOR', // 'FAVOR' | 'CONTRA' | 'NEUTRAL'
  ruleId = null,
  wordIds = [],
  hypothesisId = null,
  evidenceKey = null,
  epistemicLayer = null,
  reliability = null,
  relevance = null,
  dependence = null,
  dependsOn = [],
  strength = null
}) {
  const normLabel = String(label || '').trim();
  const normDetail = String(detail || '').trim();
  const sortedIds = (wordIds || []).slice().sort().join(',');
  const canonicalKey = evidenceKey || `${type}|${ruleId || ''}|${sortedIds}|${normLabel.toLowerCase()}`;
  const id = `ev_${deterministicHash(`${canonicalKey}|${normDetail}`)}`;

  const r = Number.isFinite(Number(reliability)) && Number(reliability) > 0
    ? round4(clamp(Number(reliability), 0.05, 1.0))
    : (DEFAULT_SOURCE_RELIABILITY[type] ?? DEFAULT_SOURCE_RELIABILITY.DEFAULT);

  const q = Number.isFinite(Number(relevance))
    ? round4(clamp(Number(relevance), 0, 1))
    : (Number.isFinite(Number(strength)) ? round4(clamp(Number(strength), 0, 1)) : (polarity === 'CONTRA' ? 0.50 : 0.60));

  const d = Number.isFinite(Number(dependence)) && Number(dependence) > 0
    ? round4(clamp(Number(dependence), 0.1, 1.0))
    : 1.0;

  return {
    id,
    evidenceKey: canonicalKey,
    epistemicLayer: epistemicLayer || inferEpistemicLayer(type),
    type,
    label: normLabel,
    detail: normDetail,
    source: String(source || 'Regla interna del motor').trim(),
    polarity,
    direction: polarity === 'CONTRA' ? 'CONTRA' : polarity === 'NEUTRAL' ? 'NEUTRAL' : 'FAVOR',
    hypothesisId,
    reliability: r,
    relevance: q,
    dependence: d,
    dependsOn: Array.isArray(dependsOn) ? [...new Set(dependsOn)].sort() : [],
    strength: q,
    ruleId,
    wordIds
  };
}

export function createContradiction({
  hypothesisId,
  ruleId = null,
  examinedInterpretation,
  whyItSeemedPossible,
  conditionFailed,
  whyItMatters,
  remainingAlternatives = []
}) {
  return {
    hypothesisId,
    ruleId,
    examinedInterpretation,
    whyItSeemedPossible,
    conditionFailed,
    whyItMatters,
    remainingAlternatives
  };
}

export function createMissingDataNotice({
  category,
  missingItem,
  whatCannotBeDetermined,
  openAlternatives = [],
  howToImprove
}) {
  return {
    category,
    missingItem,
    whatCannotBeDetermined,
    openAlternatives,
    howToImprove
  };
}
