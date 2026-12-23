/**
 * Motor G: Evidencia, confianza y trazabilidad lingüística.
 *
 * Principio fundamental: nunca confundir una puntuación informática
 * con una probabilidad lingüística real ni usar color verde para sugerir
 * que una interpretación doctrinal es «correcta».
 */

export const EVIDENCE_TYPES = Object.freeze({
  DIRECT: 'DATO_DIRECTO',
  GROUNDED: 'ANALISIS_FUNDAMENTADO',
  POSSIBILITY: 'POSIBILIDAD',
  UNDETERMINED: 'NO_DETERMINADO'
});

export const EVIDENCE_META = Object.freeze({
  [EVIDENCE_TYPES.DIRECT]: {
    code: EVIDENCE_TYPES.DIRECT,
    label: 'DATO DIRECTO',
    shortLabel: 'Directo',
    description: 'Aparece expresamente anotado en el corpus o diccionario fuente.',
    tone: 'direct'
  },
  [EVIDENCE_TYPES.GROUNDED]: {
    code: EVIDENCE_TYPES.GROUNDED,
    label: 'ANÁLISIS FUNDAMENTADO',
    shortLabel: 'Fundamentado',
    description: 'Conclusión estructurada a partir de datos directos y reglas gramaticales identificables.',
    tone: 'grounded'
  },
  [EVIDENCE_TYPES.POSSIBILITY]: {
    code: EVIDENCE_TYPES.POSSIBILITY,
    label: 'POSIBILIDAD',
    shortLabel: 'Posibilidad',
    description: 'Lectura o función compatible con la gramática, pero no demostrada como única opción.',
    tone: 'possibility'
  },
  [EVIDENCE_TYPES.UNDETERMINED]: {
    code: EVIDENCE_TYPES.UNDETERMINED,
    label: 'NO DETERMINADO',
    shortLabel: 'No det.',
    description: 'La información disponible no permite resolver la cuestión de forma concluyente.',
    tone: 'undetermined'
  }
});

/**
 * Construye una entrada trazable con procedencia y factores explícitos.
 */
export function createEvidenceRecord({
  type = EVIDENCE_TYPES.UNDETERMINED,
  source = 'Corpus local',
  summary = '',
  factors = []
} = {}) {
  const safeType = EVIDENCE_META[type] ? type : EVIDENCE_TYPES.UNDETERMINED;
  const meta = EVIDENCE_META[safeType];
  return {
    type: safeType,
    label: meta.label,
    shortLabel: meta.shortLabel,
    tone: meta.tone,
    typeDescription: meta.description,
    source: String(source || 'Corpus local'),
    summary: String(summary || ''),
    factors: Array.isArray(factors) ? factors.filter(Boolean).map(String) : []
  };
}

export function getEvidenceMeta(type) {
  return EVIDENCE_META[type] || EVIDENCE_META[EVIDENCE_TYPES.UNDETERMINED];
}
