/**
 * Motor neutral de comparación de interpretaciones.
 * Separa estrictamente 5 niveles de conocimiento:
 *   A. Texto original
 *   B. Morfología
 *   C. Sintaxis
 *   D. Interpretación lingüística
 *   E. Interpretación teológica (delimitada, nunca presentada como hecho morfológico)
 */
import { HYPOTHESIS_STATUS } from '../../js/grammar-engine/core/constants.js';

export const NEUTRAL_LABELS = Object.freeze({
  OBSERVED_DATA: 'Dato observado',
  FAVORABLE_EVIDENCE: 'Evidencia favorable',
  CONTRARY_EVIDENCE: 'Evidencia contraria',
  INFERENCE: 'Inferencia',
  HYPOTHESIS: 'Hipótesis',
  ALTERNATIVE: 'Alternativa',
  LIMITATION: 'Limitación',
  DISPUTED_ISSUE: 'Cuestión discutida'
});

export function buildNeutralComparisonReport(expertReport, parallelMatches = []) {
  if (!expertReport) return null;

  const knowledgeLayers = {
    A_texto_original: {
      title: 'A. Texto original (dato observado)',
      tag: NEUTRAL_LABELS.OBSERVED_DATA,
      content: expertReport.originalText || 'Sin texto cargado.',
      detail: expertReport.language === 'hebrew'
        ? `Texto masorético vocalizado preservado. Forma consonántica: ${expertReport.normalizedText || '—'}`
        : `Texto griego original preservado. Forma normalizada: ${expertReport.normalizedText || '—'}`
    },
    B_morfologia: {
      title: 'B. Morfología (etiquetas del corpus)',
      tag: NEUTRAL_LABELS.OBSERVED_DATA,
      items: (expertReport.wordAnalyses || []).map((w) => ({
        form: w.original,
        lemma: w.lemma,
        code: w.morphCode,
        source: w.source,
        ambiguities: w.alternatives || []
      }))
    },
    C_sintaxis: {
      title: expertReport.hasAnnotatedSyntaxCorpus
        ? `C. Sintaxis (${expertReport.annotatedCorpusName} + reglas)`
        : 'C. Sintaxis (inferencia basada en reglas)',
      tag: expertReport.hasAnnotatedSyntaxCorpus ? NEUTRAL_LABELS.OBSERVED_DATA : NEUTRAL_LABELS.INFERENCE,
      clauses: expertReport.clauses || [],
      dependencies: expertReport.dependencies || [],
      constructions: expertReport.constructions || []
    },
    D_interpretacion_linguistica: {
      title: 'D. Interpretación lingüística (hipótesis abiertas)',
      tag: NEUTRAL_LABELS.HYPOTHESIS,
      groups: (expertReport.hypothesisGroups || []).map((g) => ({
        topic: g.topic,
        hasTie: g.hasTie,
        tieExplanation: g.tieExplanation,
        alternatives: g.hypotheses.map((h) => ({
          id: h.id,
          label: h.label,
          neutralTag: h.status === HYPOTHESIS_STATUS.DISCARDED
            ? NEUTRAL_LABELS.CONTRARY_EVIDENCE
            : g.activeCount > 1 ? NEUTRAL_LABELS.ALTERNATIVE : NEUTRAL_LABELS.HYPOTHESIS,
          status: h.status,
          proposal: h.proposal,
          favorableEvidence: h.favorableEvidence || [],
          contraryEvidence: h.contradictions || [],
          difficulties: h.difficulties || [],
          rules: h.supportingRules || [],
          translationImpact: h.translationImpact || '',
          limitations: h.missingInfo || [],
          parallelRefs: parallelMatches.slice(0, 5).map((m) => m.ref)
        }))
      }))
    },
    E_interpretacion_teologica: {
      title: 'E. Interpretación teológica (fuera del alcance gramatical)',
      tag: NEUTRAL_LABELS.LIMITATION,
      content: 'Esta herramienta NO emite veredictos doctrinales ni confesionales. Las conclusiones teológicas que distintas tradiciones extraen de un pasaje pertenecen a un nivel distinto de la morfología y la sintaxis.',
      guidance: 'Revisa los niveles A–D y las traducciones paralelas para formar tu propia evaluación documentada.'
    }
  };

  return {
    verseId: expertReport.verseId,
    language: expertReport.language,
    neutralityPolicy: 'Sin postura doctrinal predeterminada; se conservan todas las hipótesis lingüísticamente defendibles.',
    totalTopics: knowledgeLayers.D_interpretacion_linguistica.groups.length,
    knowledgeLayers
  };
}
