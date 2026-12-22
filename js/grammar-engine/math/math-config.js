/**
 * Configuración matemática del Motor de Razonamiento Lingüístico Determinista.
 * Todos los pesos son configurables, transparentes y suman lo debido.
 * IMPORTANTE: las puntuaciones resultantes son métricas internas de comparación
 * entre hipótesis gramaticalmente admisibles, NO probabilidades estadísticas calibradas.
 */

export const MATH_ENGINE_VERSION = '3.0.0-math-linguistic-local';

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
  WEAK_POSSIBLE: 'POSIBLE_PERO_DEBIL',
  COMPATIBLE_SUPPORTED: 'COMPATIBLE_Y_RESPALDADA',
  BEST_SUPPORTED: 'MEJOR_RESPALDADA'
});

/**
 * Pesos globales de T(H) = wm*M + ws*S + wl*L + wc*C + we*E - wx*X
 * Justificación inicial:
 * - Sintaxis (ws=0.28) y morfología (wm=0.25) aportan el anclaje formal principal (53%).
 * - Semántica/léxico (wl=0.17) y contexto (wc=0.15) desambiguan entre formas válidas (32%).
 * - Evidencia independiente adicional (we=0.15) recoge señales no duplicadas (p. ej. posición,
 *   marcadores discursivos o concordancias de corpus) (15%).
 * - Penalización por evidencias contrarias no absolutas (wx=0.25) reduce el soporte sin
 *   descartar una hipótesis gramaticalmente posible.
 * Estos pesos pueden reconfigurarse y recalibrarse sobre pasajes de referencia.
 */
export const DEFAULT_GLOBAL_WEIGHTS = Object.freeze({
  wm: 0.25,
  ws: 0.28,
  wl: 0.17,
  wc: 0.15,
  we: 0.15,
  wx: 0.25
});

/**
 * Pesos contextuales C(H) = ai*Ci + ap*Cp + aa*Ca  (ai + ap + aa = 1)
 */
export const DEFAULT_CONTEXT_WEIGHTS = Object.freeze({
  ai: 0.50, // contexto inmediato (palabras y cláusulas próximas)
  ap: 0.30, // contexto del pasaje (capítulo / oración / párrafo)
  aa: 0.20  // uso documentado del autor en el corpus disponible
});

/**
 * Pesos de evaluación participial griega PART(H) = aA + bV + cT + dF + eC
 */
export const DEFAULT_PARTICIPLE_WEIGHTS = Object.freeze({
  a: 0.25, // concordancia nominal
  b: 0.25, // relación con el verbo principal
  c: 0.15, // compatibilidad temporal y aspectual
  d: 0.20, // compatibilidad funcional (atributivo / sustantivado / circunstancial / suplementario)
  e: 0.15  // contexto
});

/**
 * Pesos de evaluación de infinitivo griego INF(H) = aR + bS + cV + dC
 */
export const DEFAULT_INFINITIVE_WEIGHTS = Object.freeze({
  a: 0.30, // régimen (preposición / artículo / verbo regente)
  b: 0.30, // estructura de la construcción
  c: 0.25, // relación con el verbo principal
  d: 0.15  // contexto
});

/**
 * Pesos morfológicos por rasgo (M(H) = Σ(wi*mi)/Σ(wi)).
 * Solo se exigen los rasgos pertinentes a la categoría gramatical (pos).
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
 * Parámetros de comparación e incertidumbre interna.
 * Estos umbrales son provisionales (pendientes de calibración con corpus anotado de referencia).
 */
export const DEFAULT_COMPARISON_CONFIG = Object.freeze({
  temperatureTau: 10.0,
  provisionalSeparationThresholds: Object.freeze({
    ambiguityBand: 4.0,     // D < 4 -> ambigüedad estrecha
    moderateBand: 10.0,     // 4 <= D < 10 -> ventaja moderada
    clearBand: 10.0         // D >= 10 -> separación clara (no certeza absoluta)
  }),
  calibrated: false,
  calibrationNote: 'Umbrales y temperatura τ son parámetros internos provisionales; no equivalen a probabilidades objetivas sin calibración estadística independiente.'
});

export function clamp(value, min = 0, max = 100) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  if (n < min) return min;
  if (n > max) return max;
  return n;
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
