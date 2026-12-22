import { RULE_STRENGTH } from './math-config.js';

/**
 * Motor independiente de restricciones gramaticales obligatorias:
 *   R(H) = ∏ ri
 * Donde:
 *   ri = 1 si se cumple una restricción obligatoria.
 *   ri = 0 si se viola una restricción obligatoria (descarta H antes de puntuar).
 *
 * Distingue explícitamente 4 clases de reglas:
 * - RESTRICCION_OBLIGATORIA (ri ∈ {0, 1})
 * - PREFERENCIA_GRAMATICAL (no descarta; alimenta puntuación)
 * - TENDENCIA_DE_USO (no descarta; alimenta puntuación)
 * - EXCEPCION_DOCUMENTADA (evita falsos descartes en construcciones excepcionales)
 */

export const CONSTRAINT_TYPES = Object.freeze({
  CASE_INCOMPATIBILITY: 'INCOMPATIBILIDAD_DE_CASO',
  GENDER_NUMBER_INCOMPATIBILITY: 'INCOMPATIBILIDAD_DE_GENERO_O_NUMERO',
  AGREEMENT_INCOMPATIBILITY: 'INCOMPATIBILIDAD_DE_CONCORDANCIA',
  PREPOSITIONAL_REGIMEN: 'INCOMPATIBILIDAD_DE_REGIMEN_PREPOSICIONAL',
  SYNTACTIC_STRUCTURE: 'INCOMPATIBILIDAD_DE_ESTRUCTURA_SINTACTICA',
  VERBAL_FUNCTION: 'INCOMPATIBILIDAD_DE_FUNCION_VERBAL',
  ESTABLISHED_RELATION_CONTRADICTION: 'CONTRADICCION_CON_RELACION_ESTABLECIDA'
});

/**
 * Evalúa un conjunto de restricciones sobre una hipótesis.
 * @param {Array<Object>} constraints - Cada elemento: { id, type, strength, passed, ruleId, label, reason, evidence, isException? }
 * @returns {{
 *   formula: string,
 *   R: 0|1,
 *   admissible: boolean,
 *   mandatoryPassed: Array,
 *   mandatoryFailed: Array,
 *   preferences: Array,
 *   tendencies: Array,
 *   exceptions: Array,
 *   explanation: string
 * }}
 */
export function evaluateConstraints(constraints = []) {
  if (!Array.isArray(constraints)) {
    throw new Error('evaluateConstraints: constraints debe ser un arreglo.');
  }

  let R = 1;
  const mandatoryPassed = [];
  const mandatoryFailed = [];
  const preferences = [];
  const tendencies = [];
  const exceptions = [];

  for (const c of constraints) {
    if (!c || typeof c !== 'object') continue;
    const strength = c.strength || RULE_STRENGTH.MANDATORY_CONSTRAINT;
    const entry = {
      id: c.id || c.ruleId || 'constraint_unnamed',
      type: c.type || CONSTRAINT_TYPES.SYNTACTIC_STRUCTURE,
      strength,
      ruleId: c.ruleId || null,
      label: String(c.label || ''),
      passed: Boolean(c.passed),
      ri: strength === RULE_STRENGTH.MANDATORY_CONSTRAINT ? (c.passed ? 1 : 0) : null,
      reason: String(c.reason || ''),
      evidence: c.evidence || null
    };

    if (strength === RULE_STRENGTH.DOCUMENTED_EXCEPTION) {
      exceptions.push(entry);
      continue;
    }
    if (strength === RULE_STRENGTH.GRAMMATICAL_PREFERENCE) {
      preferences.push(entry);
      continue;
    }
    if (strength === RULE_STRENGTH.USAGE_TENDENCY) {
      tendencies.push(entry);
      continue;
    }

    // Restricción obligatoria: afecta directamente el producto R(H) = ∏ ri
    if (entry.passed) {
      mandatoryPassed.push(entry);
    } else {
      mandatoryFailed.push(entry);
      R = 0;
    }
  }

  const admissible = R === 1;
  const explanation = admissible
    ? `R(H) = 1: cumple ${mandatoryPassed.length} restricción(es) obligatoria(s)${exceptions.length ? ` (con ${exceptions.length} excepción(es) documentada(s) preservada(s))` : ''}. Hipótesis admisible para evaluación matemática.`
    : `R(H) = 0: descartada por violar ${mandatoryFailed.length} restricción(es) obligatoria(s): ${mandatoryFailed.map((f) => `${f.label || f.id} (${f.reason})`).join('; ')}. Ninguna puntuación semántica o contextual puede compensar este descarte.`;

  return {
    formula: 'R(H) = ∏ ri',
    R,
    admissible,
    mandatoryPassed,
    mandatoryFailed,
    preferences,
    tendencies,
    exceptions,
    explanation
  };
}

/**
 * Verificadores de restricciones gramaticales concretas reutilizables en griego y hebreo.
 */

const GREEK_PREP_ALLOWED_CASES = {
  εν: ['dativo'],
  συν: ['dativo'],
  εισ: ['acusativo'],
  προσ: ['acusativo', 'genitivo', 'dativo'],
  εκ: ['genitivo'],
  εξ: ['genitivo'],
  απο: ['genitivo'],
  προ: ['genitivo'],
  αντι: ['genitivo'],
  ενεκεν: ['genitivo'],
  ενεκα: ['genitivo'],
  δια: ['genitivo', 'acusativo'],
  κατα: ['genitivo', 'acusativo'],
  υπο: ['genitivo', 'acusativo'],
  μετα: ['genitivo', 'acusativo'],
  περι: ['genitivo', 'acusativo'],
  υπερ: ['genitivo', 'acusativo'],
  επι: ['genitivo', 'dativo', 'acusativo'],
  παρα: ['genitivo', 'dativo', 'acusativo']
};

function normGreekPrep(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[ʼ’'᾽]/g, '');
}

export function checkGreekPrepCaseConstraint(prepLemma, governedCase, ruleId = 'constraint_gr_prep_case') {
  const key = normGreekPrep(prepLemma);
  const allowed = GREEK_PREP_ALLOWED_CASES[key];
  if (!allowed || !governedCase) {
    return {
      id: `prep_case_${key || 'unk'}`,
      type: CONSTRAINT_TYPES.PREPOSITIONAL_REGIMEN,
      strength: RULE_STRENGTH.DOCUMENTED_EXCEPTION,
      ruleId,
      label: `Régimen de «${prepLemma}»`,
      passed: true,
      reason: 'Caso o preposición no cubiertos por tabla de régimen obligatorio; se mantiene abierto.'
    };
  }
  const ok = allowed.includes(governedCase);
  return {
    id: `prep_case_${key}_${governedCase}`,
    type: CONSTRAINT_TYPES.PREPOSITIONAL_REGIMEN,
    strength: RULE_STRENGTH.MANDATORY_CONSTRAINT,
    ruleId,
    label: `Régimen de «${prepLemma}» con ${governedCase}`,
    passed: ok,
    reason: ok
      ? `En griego koiné «${prepLemma}» rige legítimamente ${allowed.join('/')}.`
      : `Incompatibilidad de régimen: «${prepLemma}» solo rige ${allowed.join('/')}, no ${governedCase}.`
  };
}

export function checkAgreementConstraint(tokA, tokB, { requireCase = true, ruleId = 'constraint_agreement' } = {}) {
  if (!tokA || !tokB) {
    return {
      id: 'agr_missing',
      type: CONSTRAINT_TYPES.AGREEMENT_INCOMPATIBILITY,
      strength: RULE_STRENGTH.DOCUMENTED_EXCEPTION,
      ruleId,
      label: 'Concordancia',
      passed: true,
      reason: 'Falta uno de los términos para verificar concordancia obligatoria.'
    };
  }
  const failures = [];
  if (requireCase && tokA.case && tokB.case && tokA.case !== tokB.case) {
    failures.push(`caso distinto (${tokA.case} ≠ ${tokB.case})`);
  }
  if (tokA.number && tokB.number && tokA.number !== tokB.number) {
    // Excepción clásica griega: neutro plural + verbo 3.ª singular (constructio ad sensum)
    const isNeuterPluralAdSensum =
      ((tokA.gender === 'neutro' && tokA.number === 'plural' && tokB.isFiniteVerb && tokB.number === 'singular') ||
       (tokB.gender === 'neutro' && tokB.number === 'plural' && tokA.isFiniteVerb && tokA.number === 'singular'));
    if (isNeuterPluralAdSensum) {
      return {
        id: `agr_exc_neut_${tokA.id}_${tokB.id}`,
        type: CONSTRAINT_TYPES.AGREEMENT_INCOMPATIBILITY,
        strength: RULE_STRENGTH.DOCUMENTED_EXCEPTION,
        ruleId: 'gr_neuter_plural_singular_verb',
        label: `Concordancia ad sensum («${tokA.original}» ↔ «${tokB.original}»)`,
        passed: true,
        reason: 'Excepción documentada: sujeto neutro plural puede concordar con verbo en 3.ª singular en griego.'
      };
    }
    failures.push(`número distinto (${tokA.number} ≠ ${tokB.number})`);
  }
  if (tokA.gender && tokB.gender && tokA.gender !== tokB.gender && tokA.gender !== 'común' && tokB.gender !== 'común') {
    failures.push(`género distinto (${tokA.gender} ≠ ${tokB.gender})`);
  }

  return {
    id: `agr_${tokA.id}_${tokB.id}`,
    type: failures.some((f) => f.startsWith('caso'))
      ? CONSTRAINT_TYPES.CASE_INCOMPATIBILITY
      : CONSTRAINT_TYPES.GENDER_NUMBER_INCOMPATIBILITY,
    strength: RULE_STRENGTH.MANDATORY_CONSTRAINT,
    ruleId,
    label: `Concordancia entre «${tokA.original}» y «${tokB.original}»`,
    passed: failures.length === 0,
    reason: failures.length === 0
      ? 'Concordancia morfológica verificada.'
      : `Incompatibilidad morfológica: ${failures.join(', ')}.`
  };
}
