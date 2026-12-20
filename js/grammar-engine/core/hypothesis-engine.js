import {
  HYPOTHESIS_STATUS,
  MULTIPLE_VALID_INTERPRETATIONS_POLICY
} from './constants.js';

/**
 * Motor de hipótesis y comparación de interpretaciones alternativas.
 * Implementa de forma estricta MULTIPLE_VALID_INTERPRETATIONS_POLICY:
 * - Nunca impone una interpretación única cuando varias son válidas.
 * - No aplica límite artificial de alternativas.
 * - En caso de empate, conserva todas las empatadas sin elegir ganadora.
 * - Solo marca DESCARTADA si existe una contradicción demostrable.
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
  strengthNote = ''
}) {
  let status = statusOverride;
  if (!status) {
    if (contradictions.length > 0 && MULTIPLE_VALID_INTERPRETATIONS_POLICY.requireVerifiableJustificationForRejection) {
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

  // Peso interno puramente orientativo para detectar empates — NO para suprimir alternativas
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
    evaluationSummary: {
      supportCount,
      difficultyCount,
      contradictionCount: contradictions.length,
      missingInfoCount: missingInfo.length
    }
  };
}

/**
 * Agrupa hipótesis por tema (`topic`) y detecta empates objetivos sin eliminar ninguna.
 */
export function compareHypothesisGroups(hypotheses = []) {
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

    const numWord = (n) => {
      const words = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
      return words[n] || String(n);
    };

    let hasTie = false;
    let tieExplanation = null;
    if (MULTIPLE_VALID_INTERPRETATIONS_POLICY.preserveTies && active.length >= 2) {
      // Si hay >=2 respaldadas o >=2 activas con mismo balance favorable/dificultad
      if (supported.length >= 2) {
        hasTie = true;
        tieExplanation = `Aquí hay ${numWord(supported.length)} formas distintas de entender «${topic}», y todas cuentan con un respaldo parecido en la gramática. Piensa en una frase que, por cómo está escrita, encaja bien con más de una lectura: en lugar de forzar una sola respuesta ganadora, las dejamos todas abiertas para que puedas mirarlas con calma junto con el resto del pasaje.`;
      } else if (supported.length === 0 && possible.length >= 2) {
        const netScores = possible.map((h) => h.evaluationSummary.supportCount - h.evaluationSummary.difficultyCount);
        const top = Math.max(...netScores);
        const topCount = netScores.filter((s) => s === top).length;
        if (topCount >= 2) {
          hasTie = true;
          tieExplanation = `Aquí hay ${numWord(topCount)} lecturas posibles para «${topic}» que tienen una fuerza parecida. Ninguna gana por sí sola únicamente con las letras de esta frase, así que te mostramos todas lado a lado y te explicamos qué pistas del resto del capítulo ayudarían a inclinar la balanza.`;
        }
      }
    }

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
      hypotheses: list
    });
  }

  return groups;
}
