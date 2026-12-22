import { EVIDENCE_TYPE } from './constants.js';
import { deterministicHash, EPISTEMIC_LAYERS } from '../math/math-config.js';

/**
 * Motor de evidencias y trazabilidad verificable (100% determinístico, sin Math.random).
 * Distingue datos registrados, morfología, reglas, inferencias, excepciones,
 * contradicciones e información insuficiente.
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
  evidenceKey = null,
  epistemicLayer = null,
  strength = null
}) {
  const normLabel = String(label || '').trim();
  const normDetail = String(detail || '').trim();
  const sortedIds = (wordIds || []).slice().sort().join(',');
  const canonicalKey = evidenceKey || `${type}|${ruleId || ''}|${sortedIds}|${normLabel.toLowerCase()}`;
  const id = `ev_${deterministicHash(`${canonicalKey}|${normDetail}`)}`;
  return {
    id,
    evidenceKey: canonicalKey,
    epistemicLayer: epistemicLayer || inferEpistemicLayer(type),
    type,
    label: normLabel,
    detail: normDetail,
    source: String(source || 'Regla interna del motor').trim(),
    polarity,
    strength: Number.isFinite(Number(strength)) ? Number(strength) : (polarity === 'CONTRA' ? 0.45 : 0.55),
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
