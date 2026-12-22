/**
 * Constantes globales del Motor Gramatical Experto (Griego Koiné y Hebreo Bíblico).
 * 100 % local, basado en reglas explícitas y trazables. Sin IA externa ni APIs.
 */

export const ENGINE_VERSION = '3.1.0-math-linguistic-normalized';
export const DATA_SCHEMA_VERSION = '1.2.0';

/**
 * Política obligatoria global: nunca forzar una interpretación única cuando
 * existan dos o más interpretaciones gramaticalmente admisibles.
 */
export const MULTIPLE_VALID_INTERPRETATIONS_POLICY = Object.freeze({
  enabled: true,
  maxAlternatives: null, // Sin límite artificial
  preserveTies: true,
  neverEliminateByFrequencyAlone: true,
  neverEliminateByTraditionalTranslation: true,
  neverPresentInferenceAsFact: true,
  requireVerifiableJustificationForRejection: true
});

export const HYPOTHESIS_STATUS = Object.freeze({
  SUPPORTED: 'RESPALDADA',
  POSSIBLE: 'POSIBLE',
  INDETERMINATE: 'INDETERMINADA',
  DISCARDED: 'DESCARTADA'
});

export const HYPOTHESIS_STATUS_META = Object.freeze({
  [HYPOTHESIS_STATUS.SUPPORTED]: {
    label: 'Respaldada',
    description: 'Dispone de evidencias favorables y no presenta contradicciones relevantes.'
  },
  [HYPOTHESIS_STATUS.POSSIBLE]: {
    label: 'Posible',
    description: 'Gramaticalmente admisible con las evidencias disponibles, aunque con menor respaldo directo.'
  },
  [HYPOTHESIS_STATUS.INDETERMINATE]: {
    label: 'Indeterminada',
    description: 'No hay información suficiente en el corpus o contexto para resolverla.'
  },
  [HYPOTHESIS_STATUS.DISCARDED]: {
    label: 'Descartada',
    description: 'Existe una contradicción demostrable con reglas o datos morfológicos aplicables.'
  }
});

export const EXPLANATION_LEVELS = Object.freeze({
  SIMPLE: 'SIMPLE',
  INTERMEDIATE: 'INTERMEDIATE',
  TECHNICAL: 'TECHNICAL'
});

export const EVIDENCE_TYPE = Object.freeze({
  CORPUS_DATA: 'DATO_DE_CORPUS',
  MORPHOLOGY: 'ANALISIS_MORFOLOGICO',
  LEXICON: 'DATO_LEXICO',
  RULE: 'REGLA_APLICADA',
  INFERRED_SYNTAX: 'RELACION_SINTACTICA_INFERIDA',
  CONTEXT: 'CONTEXTO_INMEDIATO',
  EXCEPTION: 'EXCEPCION_DOCUMENTADA',
  CONTRADICTION: 'CONTRADICCION',
  MISSING_DATA: 'INFORMACION_INSUFICIENTE'
});

export const LANGUAGES = Object.freeze({
  GREEK: 'greek',
  HEBREW: 'hebrew',
  UNKNOWN: 'unknown'
});
