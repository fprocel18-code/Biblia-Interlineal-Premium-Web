/**
 * Sistema unificado de explicaciones pedagógicas en 3 niveles:
 *   SIMPLE (por defecto), INTERMEDIATE, TECHNICAL.
 * Garantiza que cambiar el nivel SOLO modifica la exposición, nunca los datos,
 * reglas, alternativas ni conclusiones subyacentes.
 */
import { EXPLANATION_LEVELS } from './calculator-adapter.js';

export const LEVEL_ORDER = Object.freeze([
  EXPLANATION_LEVELS.SIMPLE,
  EXPLANATION_LEVELS.INTERMEDIATE,
  EXPLANATION_LEVELS.TECHNICAL
]);

export const LEVEL_META = Object.freeze({
  [EXPLANATION_LEVELS.SIMPLE]: {
    id: EXPLANATION_LEVELS.SIMPLE,
    label: 'Sencillo',
    shortDesc: 'Lenguaje claro sin exigir conocimientos previos de griego o hebreo.'
  },
  [EXPLANATION_LEVELS.INTERMEDIATE]: {
    id: EXPLANATION_LEVELS.INTERMEDIATE,
    label: 'Intermedio',
    shortDesc: 'Terminología gramatical básica, relaciones sintácticas y alternativas.'
  },
  [EXPLANATION_LEVELS.TECHNICAL]: {
    id: EXPLANATION_LEVELS.TECHNICAL,
    label: 'Técnico',
    shortDesc: 'Etiquetas morfológicas del corpus, reglas, criterios, evidencias y límites.'
  }
});

export function normalizeExplanationLevel(level) {
  if (level === EXPLANATION_LEVELS.INTERMEDIATE || level === EXPLANATION_LEVELS.TECHNICAL) {
    return level;
  }
  return EXPLANATION_LEVELS.SIMPLE;
}

export function pickLayeredText(layered, level = EXPLANATION_LEVELS.SIMPLE) {
  if (!layered) return '';
  if (typeof layered === 'string') return layered;
  const lvl = normalizeExplanationLevel(level);
  if (lvl === EXPLANATION_LEVELS.TECHNICAL) return layered.technical || layered.intermediate || layered.simple || '';
  if (lvl === EXPLANATION_LEVELS.INTERMEDIATE) return layered.intermediate || layered.simple || layered.technical || '';
  return layered.simple || layered.intermediate || layered.technical || '';
}

export function createLayeredBlock({ simple, intermediate, technical }) {
  return {
    simple: String(simple || ''),
    intermediate: String(intermediate || simple || ''),
    technical: String(technical || intermediate || simple || '')
  };
}

/**
 * Envuelve el resultado de cualquier calculadora con metadatos trazables y niveles explícitos.
 */
export function buildProvenanceBadge(sourceType) {
  const map = {
    DATO_DE_CORPUS: { label: 'Dato de corpus', code: 'DATO_DE_CORPUS', tone: 'primary' },
    ANOTACION_MORFOLOGICA: { label: 'Anotación morfológica', code: 'ANOTACION_MORFOLOGICA', tone: 'primary' },
    ANOTACION_LINGUISTICA: { label: 'Anotación sintáctica (corpus)', code: 'ANOTACION_LINGUISTICA', tone: 'secondary' },
    INFERENCIA_MORFOLOGICA: { label: 'Inferencia por reglas', code: 'INFERENCIA', tone: 'warn' },
    INFERENCIA: { label: 'Inferencia por reglas', code: 'INFERENCIA', tone: 'warn' },
    HIPOTESIS: { label: 'Hipótesis / alternativa', code: 'HIPOTESIS', tone: 'warn' }
  };
  return map[sourceType] || { label: String(sourceType || 'Dato local'), code: String(sourceType || 'LOCAL'), tone: 'neutral' };
}

export { EXPLANATION_LEVELS };
