/**
 * Configuración matemática centralizada del Motor de Razonamiento Lingüístico Determinista.
 *
 * Convenciones obligatorias:
 * - Todas las variables comparables se normalizan al intervalo [0, 1].
 * - Los pesos globales de Q(H) = wm·M + ws·S + wl·L + wc·C + we·E satisfacen:
 *     wm + ws + wl + wc + we = 1  y  wi >= 0.
 * - Q*(H) = R(H) × Q(H) donde R(H) ∈ {0, 1} es la compuerta de restricciones obligatorias.
 * - La puntuación Q NO es una probabilidad estadística calibrada; ordena compatibilidad relativa.
 * - No se utiliza softmax ni entropía para fabricar probabilidades no calibradas.
 */

export const MATH_ENGINE_VERSION = '3.1.0-math-linguistic-normalized';

export const RULE_STRENGTH = Object.freeze({
  MANDATORY_CONSTRAINT: 'RESTRICCION_OBLIGATORIA',
  GRAMMATICAL_PREFERENCE: 'PREFERENCIA_GRAMATICAL',
  USAGE_TENDENCY: 'TENDENCIA_DE_USO',
  DOCUMENTED_EXCEPTION: 'EXCEPCION_DOCUMENTADA'
});

export const EPISTEMIC_LAYERS = Object.freeze({
  MORPHOLOGICAL_DATA: 'DATOS_MORFOLOGICOS',
  CORPUS_DATA: 'DATOS_DEL_CORPUS',
  GRAMMATICAL_RULES: 'REGLAS_GRAMATICALES',
  SYNTACTIC_INFERENCES: 'INFERENCIAS_SINTACTICAS',
  SEMANTIC_INFERENCES: 'INFERENCIAS_SEMANTICAS',
  CONTEXTUAL_CONCLUSIONS: 'CONCLUSIONES_CONTEXTUALES'
});

export const RANKING_TIERS = Object.freeze({
  DISCARDED: 'DESCARTADA_POR_CONTRADICCION',
  INSUFFICIENT: 'DATOS_INSUFICIENTES',
  WEAK_POSSIBLE: 'POSIBLE_PERO_DEBIL',
  COMPATIBLE_SUPPORTED: 'COMPATIBLE_Y_RESPALDADA',
  BEST_SUPPORTED: 'MEJOR_RESPALDADA'
});

/**
 * Pesos globales de Q(H) = wm·M + ws·S + wl·L + wc·C + we·E
 * Suma exacta verificada: 0.24 + 0.26 + 0.17 + 0.15 + 0.18 = 1.00.
 *
 * Justificación:
 * - Sintaxis (ws=0.26) y morfología (wm=0.24) constituyen el núcleo formal (50%).
 * - Semántica/léxico (wl=0.17) y contexto (wc=0.15) desambiguan construcciones válidas (32%).
 * - Evidencia adicional independiente (we=0.18) recoge pruebas documentadas no duplicadas (18%).
 * - Las restricciones obligatorias R(H) ∈ {0,1} actúan por multiplicación Q*(H) = R(H)·Q(H),
 *   sin término sustractivo externo que distorsione el rango [0, 1].
 */
export const DEFAULT_GLOBAL_WEIGHTS = Object.freeze({
  wm: 0.24,
  ws: 0.26,
  wl: 0.17,
  wc: 0.15,
  we: 0.18
});

/**
 * Fiabilidad documental base r(e) ∈ (0, 1] por tipo de fuente.
 * Ninguna anotación de corpus recibe automáticamente fiabilidad máxima (1.0):
 * son datos de referencia, no autoridad infalible.
 */
export const DEFAULT_SOURCE_RELIABILITY = Object.freeze({
  DATO_DE_CORPUS: 0.86,
  ANOTACION_SINTACTICA: 0.84,
  ANALISIS_MORFOLOGICO: 0.90,
  REGLA_APLICADA: 0.85,
  REGLA_ESTRICTA: 0.92,
  RELACION_SINTACTICA_INFERIDA: 0.72,
  DATO_LEXICO: 0.80,
  CONTEXTO_INMEDIATO: 0.74,
  EXCEPCION_DOCUMENTADA: 0.88,
  DEFAULT: 0.70
});

/**
 * Pesos contextuales jerárquicos C(H) = α·C1 + β·C2 + γ·C3
 * Suma exacta: 0.50 + 0.30 + 0.20 = 1.00.
 */
export const DEFAULT_CONTEXT_WEIGHTS = Object.freeze({
  alpha: 0.50, // C1: contexto sintáctico inmediato
  beta: 0.30,  // C2: contexto de la oración y del pasaje
  gamma: 0.20  // C3: uso documentado del autor en corpus disponible
});

/**
 * Pesos de evaluación participial griega PART(H) = aA + bV + cT + dF + eC (suma = 1.00).
 */
export const DEFAULT_PARTICIPLE_WEIGHTS = Object.freeze({
  a: 0.25, // concordancia nominal
  b: 0.25, // relación con el verbo principal
  c: 0.15, // aspecto y referencia temporal
  d: 0.20, // función sintáctica (artículo, posición, caso)
  e: 0.15  // contexto
});

/**
 * Pesos de evaluación de infinitivo griego INF(H) = aR + bS + cV + dC (suma = 1.00).
 */
export const DEFAULT_INFINITIVE_WEIGHTS = Object.freeze({
  a: 0.30, // régimen de la construcción
  b: 0.30, // relación sintáctica
  c: 0.25, // semántica del verbo principal
  d: 0.15  // contexto
});

/**
 * Pesos morfológicos internos por rasgo (Q_m = Σ(aj·wj·xj) / Σ(aj·wj)).
 */
export const GREEK_MORPH_FEATURE_WEIGHTS = Object.freeze({
  lemma: 1.0,
  case: 2.0,
  gender: 1.2,
  number: 1.5,
  person: 1.3,
  tense: 1.4,
  aspect: 1.4,
  voice: 1.5,
  mood: 1.6,
  verbForm: 1.2,
  ending: 1.0,
  agreement: 2.0
});

export const HEBREW_MORPH_FEATURE_WEIGHTS = Object.freeze({
  lemma: 1.0,
  root: 1.2,
  binyan: 1.7,
  person: 1.3,
  gender: 1.2,
  number: 1.5,
  state: 1.8,
  suffixPronoun: 1.2,
  prefix: 1.3,
  conjugation: 1.8,
  verbForm: 1.2,
  morphFunction: 1.5
});

export const SYNTACTIC_RELATION_WEIGHTS = Object.freeze({
  agreement: 2.0,
  subject_predicate: 1.8,
  noun_adjective: 1.4,
  verbal_regimen: 1.8,
  prepositional_regimen: 1.8,
  complement: 1.5,
  dependency: 1.2,
  coordination: 1.3,
  subordination: 1.5,
  participle_function: 1.6,
  infinitive_function: 1.6,
  correlative_pair: 1.7,
  construct_chain: 1.9,
  direct_object_marker: 2.0
});

/**
 * Parámetros de comparación por diferencia Δ = Q*(H1) − Q*(H2) en escala [0, 1].
 * Sin softmax ni probabilidades no calibradas.
 * Los umbrales son parámetros provisionales de clasificación comparativa.
 */
export const DEFAULT_COMPARISON_CONFIG = Object.freeze({
  exactTieEpsilon: 1e-9,
  provisionalDeltaBands: Object.freeze({
    competitiveBand: 0.04, // 0 < Δ < 0.04 -> alternativas competitivas
    moderateBand: 0.10     // 0.04 <= Δ < 0.10 -> respaldo moderadamente mayor; Δ >= 0.10 -> mayor respaldo relativo
  }),
  calibrated: false,
  calibrationNote: 'Los umbrales de Δ ordenan compatibilidad relativa entre hipótesis; no constituyen probabilidades calibradas.'
});

/**
 * Acota un número real al intervalo [min, max].
 */
export function clamp(value, min = 0, max = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

/**
 * Normalización min-max segura al intervalo [0, 1]:
 *   N(x) = (x - x_min) / (x_max - x_min)
 * Controla x_max === x_min para evitar división por cero.
 * Preserva null/undefined/no-numérico como null (dato ausente).
 */
export function normalizeMinMax(value, min, max, fallbackWhenConstant = 0.5) {
  if (value === null || value === undefined || value === '') return null;
  const x = Number(value);
  const lo = Number(min);
  const hi = Number(max);
  if (!Number.isFinite(x) || !Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  if (hi < lo) {
    throw new Error(`normalizeMinMax: rango inválido (x_max=${hi} < x_min=${lo}).`);
  }
  if (hi === lo) {
    return clamp(fallbackWhenConstant, 0, 1);
  }
  return clamp((x - lo) / (hi - lo), 0, 1);
}

/**
 * Valida una máscara de pesos no negativos cuya suma debe ser 1.0 (tolerancia 1e-6).
 */
export function validateNormalizedWeights(weights, keys, tolerance = 1e-6) {
  const resolved = validatePositiveWeights(weights, keys);
  const sum = keys.reduce((acc, k) => acc + resolved[k], 0);
  if (Math.abs(sum - 1) > tolerance) {
    throw new Error(`Los pesos [${keys.join(', ')}] deben sumar 1 (suma actual: ${sum}).`);
  }
  return resolved;
}

export function round2(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

export function round4(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10000) / 10000;
}

export function validatePositiveWeights(weights, keys) {
  const resolved = {};
  for (const k of keys) {
    const raw = Number(weights?.[k]);
    if (!Number.isFinite(raw) || raw < 0) {
      throw new Error(`Peso inválido para «${k}»: se esperaba un número >= 0 (recibido: ${weights?.[k]}).`);
    }
    resolved[k] = raw;
  }
  return resolved;
}

/**
 * Calcula una media ponderada con máscara de disponibilidad aj ∈ {0, 1}:
 *   Q_d = Σ(aj · wj · xj) / Σ(aj · wj)
 * Si el denominador es 0, devuelve score = null y evaluable = false.
 */
export function computeMaskedWeightedMean(items = []) {
  let weightedSum = 0;
  let weightTotal = 0;
  let evaluatedCount = 0;
  const totalCount = items.length;

  for (const item of items) {
    if (!item) continue;
    const w = Number(item.weight);
    if (!Number.isFinite(w) || w < 0) continue;
    const xRaw = item.value;
    const available = item.available !== false &&
      xRaw !== null &&
      xRaw !== undefined &&
      xRaw !== '' &&
      xRaw !== 'UNKNOWN' &&
      Number.isFinite(Number(xRaw));
    if (!available) continue;

    const x = clamp(Number(xRaw), 0, 1);
    weightedSum += w * x;
    weightTotal += w;
    evaluatedCount++;
  }

  const totalWeightPossible = items.reduce((acc, it) => {
    const w = Number(it?.weight);
    return acc + (Number.isFinite(w) && w >= 0 ? w : 0);
  }, 0);

  if (weightTotal <= 0) {
    return {
      score: null,
      available: false,
      coverage: 0,
      evaluatedCount: 0,
      totalCount,
      weightedSum: 0,
      weightTotal: 0
    };
  }

  return {
    score: round4(clamp(weightedSum / weightTotal, 0, 1)),
    available: true,
    coverage: totalWeightPossible > 0 ? round4(clamp(weightTotal / totalWeightPossible, 0, 1)) : 0,
    evaluatedCount,
    totalCount,
    weightedSum: round4(weightedSum),
    weightTotal: round4(weightTotal)
  };
}

/**
 * Hash determinístico FNV-1a (32-bit hex) para generar identificadores reproducibles sin aleatoriedad.
 */
export function deterministicHash(input) {
  const str = String(input || '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
