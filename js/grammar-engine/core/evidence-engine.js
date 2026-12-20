import { EVIDENCE_TYPE } from './constants.js';

/**
 * Motor de evidencias y trazabilidad verificable.
 * Distingue datos registrados, morfología, reglas, inferencias, excepciones,
 * contradicciones e información insuficiente.
 */
export function createEvidence({
  type = EVIDENCE_TYPE.RULE,
  label,
  detail,
  source = 'Regla interna del motor',
  polarity = 'FAVOR', // 'FAVOR' | 'CONTRA' | 'NEUTRAL'
  ruleId = null,
  wordIds = []
}) {
  return {
    id: `ev_${Math.random().toString(36).slice(2, 9)}`,
    type,
    label: String(label || '').trim(),
    detail: String(detail || '').trim(),
    source: String(source || 'Regla interna del motor').trim(),
    polarity,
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
