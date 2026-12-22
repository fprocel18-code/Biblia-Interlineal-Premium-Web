/**
 * Capa de transformación obligatoria en tres etapas:
 *   InternalResult  →  LinguisticResult  →  UIResult
 *
 * Propósito:
 * - El motor matemático (InternalResult) ejecuta todas las fórmulas internamente.
 * - El motor de interpretación lingüística (LinguisticResult) convierte las
 *   evaluaciones internas en conclusiones justificadas en lenguaje natural.
 * - El presentador (UIResult) garantiza estructuralmente que la interfaz de
 *   usuario NO reciba fórmulas, ecuaciones, pesos, puntuaciones, porcentajes,
 *   entropía, diferencias numéricas, grafos matemáticos ni trazas de cálculo.
 */

const FORBIDDEN_UI_PATTERNS = [
  /\bT\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bQ\*?\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bP\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bR\(H\)\s*=\s*[01]\b/gi,
  /\bPART\([^)]*\)\s*=\s*[^\s,;)]+/gi,
  /\bINF\([^)]*\)\s*=\s*[^\s,;)]+/gi,
  /\bM\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bS\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bL\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bC\(H\)\s*=\s*[^\s,;)]+/gi,
  /\bCM\s*=\s*[\d.,]+%?/gi,
  /\bU\s*=\s*[\d.,]+\s*(?:bits)?/gi,
  /\bΔ\s*=\s*[\d.,]+/g,
  /\bD\s*=\s*[\d.,]+(?:\s*puntos?)?/gi,
  /G\s*=\s*\(\s*\d+\s*V\s*,\s*\d+\s*E\s*\)/gi,
  /\[(?:T|M|S|L|C|R|CM|base|caso|forma|construcción|verbo|contexto)=[^\]]*\]/gi,
  /\bEvaluación matemática[^.]*\.?/gi,
  /\bBase y penalización[^.]*\.?/gi
];

/**
 * Limpia cualquier fragmento accidental de notación matemática en textos visibles.
 */
export function sanitizeNaturalText(input) {
  let out = String(input ?? '');
  if (!out) return '';
  for (const re of FORBIDDEN_UI_PATTERNS) {
    out = out.replace(re, '');
  }
  return out
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function describeSupportTier(tier, status) {
  if (status === 'DESCARTADA' || tier === 'DESCARTADA_POR_CONTRADICCION') {
    return 'Descartada por una restricción gramatical obligatoria.';
  }
  if (tier === 'MEJOR_RESPALDADA') {
    return 'Es la lectura con mayor respaldo lingüístico relativo en esta construcción.';
  }
  if (tier === 'COMPATIBLE_Y_RESPALDADA') {
    return 'Es gramaticalmente compatible y cuenta con respaldo en la construcción analizada.';
  }
  if (tier === 'POSIBLE_PERO_DEBIL') {
    return 'Es gramaticalmente posible, pero cuenta con menos indicios locales que otras alternativas.';
  }
  if (tier === 'DATOS_INSUFICIENTES') {
    return 'No hay datos suficientes para evaluar esta lectura con firmeza.';
  }
  return '';
}

function describeUncertaintyState(comparison) {
  if (!comparison) return '';
  if (comparison.isExactTie) {
    return 'La forma gramatical permite ambas interpretaciones. Los datos disponibles no permiten distinguirlas con suficiente seguridad.';
  }
  if (comparison.isCompetitive) {
    return 'Ambas lecturas son compatibles y competitivas según los indicios locales; el contexto amplio del pasaje debe ayudar a elegir.';
  }
  if (comparison.uncertaintyState === 'VENTAJA_MODERADA') {
    return 'Una interpretación muestra cierto respaldo adicional, aunque las alternativas compatibles siguen siendo relevantes.';
  }
  if (comparison.uncertaintyState === 'VENTAJA_CLARA') {
    return 'Una interpretación presenta mayor respaldo lingüístico en esta construcción, sin eliminar la revisión del contexto amplio.';
  }
  return comparison.uncertaintyNote ? sanitizeNaturalText(comparison.uncertaintyNote) : '';
}

function sanitizeEvidenceItem(ev) {
  if (!ev) return null;
  return {
    type: ev.type || '',
    epistemicLayer: ev.epistemicLayer || '',
    label: sanitizeNaturalText(ev.label),
    detail: sanitizeNaturalText(ev.detail),
    source: sanitizeNaturalText(ev.source),
    ruleId: ev.ruleId || null,
    wordIds: Array.isArray(ev.wordIds) ? [...ev.wordIds] : []
  };
}

function sanitizeHypothesisForLinguistic(h) {
  if (!h) return null;
  return {
    id: h.id,
    scope: h.scope,
    category: h.category,
    topic: sanitizeNaturalText(h.topic),
    label: sanitizeNaturalText(h.label),
    proposal: sanitizeNaturalText(h.proposal),
    targetWordIds: Array.isArray(h.targetWordIds) ? [...h.targetWordIds] : [],
    supportingRules: Array.isArray(h.supportingRules) ? [...h.supportingRules] : [],
    favorableEvidence: (h.favorableEvidence || []).map(sanitizeEvidenceItem).filter(Boolean),
    difficulties: (h.difficulties || []).map(sanitizeNaturalText).filter(Boolean),
    contradictions: (h.contradictions || []).map((c) => ({
      examinedInterpretation: sanitizeNaturalText(c.examinedInterpretation),
      whyItSeemedPossible: sanitizeNaturalText(c.whyItSeemedPossible),
      conditionFailed: sanitizeNaturalText(c.conditionFailed),
      whyItMatters: sanitizeNaturalText(c.whyItMatters),
      remainingAlternatives: (c.remainingAlternatives || []).map(sanitizeNaturalText).filter(Boolean)
    })),
    missingInfo: (h.missingInfo || []).map(sanitizeNaturalText).filter(Boolean),
    translationImpact: sanitizeNaturalText(h.translationImpact),
    status: h.status,
    linguisticAssessment: describeSupportTier(h.rankingTier, h.status)
  };
}

function sanitizeGroupForLinguistic(g) {
  if (!g) return null;
  const uncertaintySummary = describeUncertaintyState(g.mathComparison);
  return {
    topic: sanitizeNaturalText(g.topic),
    total: g.total,
    activeCount: g.activeCount,
    supportedCount: g.supportedCount,
    possibleCount: g.possibleCount,
    indeterminateCount: g.indeterminateCount,
    discardedCount: g.discardedCount,
    hasCompetitiveAlternatives: Boolean(g.hasTie),
    hasTie: Boolean(g.hasTie),
    ambiguityNote: g.hasTie
      ? sanitizeNaturalText(g.tieExplanation || uncertaintySummary)
      : '',
    uncertaintySummary,
    bestSupportedLabel: g.hasTie ? null : (g.bestSupportedLabel ? sanitizeNaturalText(g.bestSupportedLabel) : null),
    hypotheses: (g.hypotheses || []).map(sanitizeHypothesisForLinguistic).filter(Boolean)
  };
}

function sanitizeWordForUI(w) {
  if (!w) return null;
  const { morphMath, ...rest } = w;
  return {
    ...rest,
    dependencies: Array.isArray(w.dependencies)
      ? w.dependencies.map(({ compatibility, weight, ...depRest }) => depRest)
      : []
  };
}

function sanitizeClauseAnalysisForLinguistic(ca) {
  if (!ca) return null;
  return {
    clauseId: ca.clauseId,
    index: ca.index,
    totalClauses: ca.totalClauses,
    type: ca.type,
    connector: ca.connector,
    originalText: ca.originalText,
    wordIds: Array.isArray(ca.wordIds) ? [...ca.wordIds] : [],
    hasMaculaSupport: Boolean(ca.hasMaculaSupport),
    root: ca.root ? { ...ca.root } : null,
    children: Array.isArray(ca.children) ? ca.children.map((c) => ({ ...c })) : [],
    prepositionalPhrases: Array.isArray(ca.prepositionalPhrases) ? ca.prepositionalPhrases.map((p) => ({ ...p })) : [],
    constructions: Array.isArray(ca.constructions) ? ca.constructions.map((c) => ({ ...c })) : [],
    hypothesisGroups: (ca.hypothesisGroups || []).map(sanitizeGroupForLinguistic).filter(Boolean),
    activeAltCount: ca.activeAltCount || 0,
    discardedCount: ca.discardedCount || 0,
    hasTie: Boolean(ca.hasTie),
    summaryByLevel: ca.summaryByLevel
      ? Object.fromEntries(Object.entries(ca.summaryByLevel).map(([k, v]) => [k, sanitizeNaturalText(v)]))
      : {},
    translations: ca.translations
      ? {
          orientativa: ca.translations.orientativa || '',
          orderNote: sanitizeNaturalText(ca.translations.orderNote || ''),
          variants: (ca.translations.variants || []).map((v) => ({
            status: v.status,
            topic: sanitizeNaturalText(v.topic),
            label: sanitizeNaturalText(v.label),
            effect: sanitizeNaturalText(v.effect)
          }))
        }
      : { orientativa: '', orderNote: '', variants: [] }
  };
}

/**
 * Capa B: InternalResult → LinguisticResult
 * Traduce las decisiones del motor matemático a conclusiones lingüísticas
 * justificadas, separando los hechos del corpus de las inferencias.
 */
export function buildLinguisticResult(internalReport) {
  if (!internalReport) return null;
  if (internalReport.__layer === 'LINGUISTIC_RESULT') return internalReport;
  if (internalReport.__layer === 'UI_RESULT') return internalReport;

  const hypothesisGroups = (internalReport.hypothesisGroups || []).map(sanitizeGroupForLinguistic).filter(Boolean);
  const verseLevelHypothesisGroups = (internalReport.verseLevelHypothesisGroups || []).map(sanitizeGroupForLinguistic).filter(Boolean);
  const clauseAnalyses = (internalReport.clauseAnalyses || []).map(sanitizeClauseAnalysisForLinguistic).filter(Boolean);

  const summaryExplanations = internalReport.summaryExplanations
    ? Object.fromEntries(
        Object.entries(internalReport.summaryExplanations).map(([k, v]) => [k, sanitizeNaturalText(v)])
      )
    : {};

  return {
    __layer: 'LINGUISTIC_RESULT',
    verseId: internalReport.verseId,
    language: internalReport.language,
    originalText: internalReport.originalText,
    normalizedText: internalReport.normalizedText,
    vocalizedNoCant: internalReport.vocalizedNoCant,
    hasAnnotatedSyntaxCorpus: Boolean(internalReport.hasAnnotatedSyntaxCorpus),
    annotatedCorpusName: internalReport.annotatedCorpusName || null,
    wordAnalyses: (internalReport.wordAnalyses || []).map(sanitizeWordForUI).filter(Boolean),
    clauses: (internalReport.clauses || []).map((cl) => ({
      id: cl.id,
      index: cl.index,
      type: cl.type,
      connector: cl.connector,
      text: cl.text,
      wordIds: cl.wordIds,
      label: cl.label,
      mainVerbId: cl.mainVerbId,
      hasMaculaSupport: Boolean(cl.hasMaculaSupport)
    })),
    clauseAnalyses,
    dependencies: (internalReport.dependencies || []).map(({ compatibility, weight, ...rest }) => rest),
    syntaxTree: internalReport.syntaxTree || [],
    constructions: (internalReport.constructions || []).map((c) => ({ ...c })),
    correlativePairs: (internalReport.correlativePairs || []).map((p) => ({
      type: p.type,
      label: p.label,
      firstIndex: p.firstIndex,
      secondIndex: p.secondIndex
    })),
    hypothesisGroups,
    verseLevelHypothesisGroups,
    missingDataNotices: (internalReport.missingDataNotices || []).map((m) => ({
      category: m.category,
      missingItem: sanitizeNaturalText(m.missingItem),
      whatCannotBeDetermined: sanitizeNaturalText(m.whatCannotBeDetermined),
      openAlternatives: (m.openAlternatives || []).map(sanitizeNaturalText),
      howToImprove: sanitizeNaturalText(m.howToImprove)
    })),
    ruleConflicts: (internalReport.ruleConflicts || []).map((c) => ({
      ...c,
      explanation: sanitizeNaturalText(c.explanation)
    })),
    rulesAppliedCount: (internalReport.rulesApplied || []).length,
    summaryExplanations,
    translations: internalReport.translations || { orientativa: '', variants: [] },
    observations: {
      hasOpenAlternatives: hypothesisGroups.some((g) => g.activeCount >= 2),
      hasCompetitiveReadings: hypothesisGroups.some((g) => g.hasTie),
      hebrewParallelismDetected: Boolean(internalReport.hebrewParallelism?.detected),
      corpusNotice: internalReport.hasAnnotatedSyntaxCorpus
        ? `La estructura principal se apoya en ${internalReport.annotatedCorpusName} junto con reglas gramaticales locales.`
        : 'Las relaciones sintácticas se infieren localmente a partir de la morfología y las reglas gramaticales disponibles.'
    }
  };
}

/**
 * Capa C: LinguisticResult → UIResult
 * Elimina estructuralmente cualquier rastro de maquinaria matemática interna
 * antes de entregar el objeto a los componentes de pantalla o de copia.
 */
export function buildUIResult(linguisticOrInternalReport) {
  if (!linguisticOrInternalReport) return null;
  if (linguisticOrInternalReport.__layer === 'UI_RESULT') return linguisticOrInternalReport;

  const ling = linguisticOrInternalReport.__layer === 'LINGUISTIC_RESULT'
    ? linguisticOrInternalReport
    : buildLinguisticResult(linguisticOrInternalReport);

  return {
    __layer: 'UI_RESULT',
    verseId: ling.verseId,
    language: ling.language,
    originalText: ling.originalText,
    normalizedText: ling.normalizedText,
    vocalizedNoCant: ling.vocalizedNoCant,
    hasAnnotatedSyntaxCorpus: ling.hasAnnotatedSyntaxCorpus,
    annotatedCorpusName: ling.annotatedCorpusName,
    wordAnalyses: ling.wordAnalyses,
    clauses: ling.clauses,
    clauseAnalyses: ling.clauseAnalyses,
    dependencies: ling.dependencies,
    syntaxTree: ling.syntaxTree,
    constructions: ling.constructions,
    correlativePairs: ling.correlativePairs,
    hypothesisGroups: ling.hypothesisGroups,
    verseLevelHypothesisGroups: ling.verseLevelHypothesisGroups,
    missingDataNotices: ling.missingDataNotices,
    ruleConflicts: ling.ruleConflicts,
    rulesAppliedCount: ling.rulesAppliedCount,
    summaryExplanations: ling.summaryExplanations,
    translations: ling.translations,
    observations: ling.observations
  };
}

/**
 * Garantiza que cualquier consumidor de interfaz reciba únicamente UIResult.
 */
export function ensureUIResult(report) {
  return buildUIResult(report);
}
