/**
 * Explorador determinístico de evidencias.
 * Traza la cadena completa:
 *   pasaje → palabras → morfología → sintaxis → reglas → evidencias → hipótesis → paralelos → limitaciones
 * Distingue explícitamente entre DATO_DE_CORPUS, ANOTACION_MORFOLOGICA,
 * ANOTACION_SINTACTICA, INFERENCIA e HIPOTESIS.
 */
export const TRACE_LAYERS = Object.freeze({
  CORPUS_DATA: 'DATO_DE_CORPUS',
  MORPH_ANNOTATION: 'ANOTACION_MORFOLOGICA',
  SYNTAX_ANNOTATION: 'ANOTACION_SINTACTICA',
  INFERENCE: 'INFERENCIA',
  HYPOTHESIS: 'HIPOTESIS'
});

export function buildEvidenceChain(expertReport, parallelMatches = [], matchedRules = []) {
  if (!expertReport) {
    return { verseId: null, steps: [], summaryCounts: {} };
  }

  const words = expertReport.wordAnalyses || [];
  const clauses = expertReport.clauses || [];
  const dependencies = expertReport.dependencies || [];
  const constructions = expertReport.constructions || [];
  const appliedRules = expertReport.appliedRules || [];
  const hypothesisGroups = expertReport.hypothesisGroups || [];
  const limitations = expertReport.limitations || [];

  const allRules = [
    ...appliedRules.map((r) => (typeof r === 'string' ? { id: r, title: r } : r)),
    ...matchedRules.filter((mr) => !appliedRules.some((ar) => (ar.id || ar) === mr.id))
  ];

  const evidenceNodes = [];
  for (const g of hypothesisGroups) {
    for (const h of g.hypotheses || []) {
      for (const ev of h.favorableEvidence || []) {
        evidenceNodes.push({
          id: `ev:fav:${h.id}:${evidenceNodes.length}`,
          polarity: 'FAVORABLE',
          hypothesisId: h.id,
          text: typeof ev === 'string' ? ev : (ev.detail || ev.summary || JSON.stringify(ev)),
          layer: (typeof ev === 'object' && ev.type === 'DATO_DE_CORPUS')
            ? TRACE_LAYERS.CORPUS_DATA
            : TRACE_LAYERS.INFERENCE
        });
      }
      for (const ct of h.contradictions || []) {
        evidenceNodes.push({
          id: `ev:con:${h.id}:${evidenceNodes.length}`,
          polarity: 'CONTRARIA',
          hypothesisId: h.id,
          text: typeof ct === 'string' ? ct : (ct.detail || ct.summary || JSON.stringify(ct)),
          layer: TRACE_LAYERS.INFERENCE
        });
      }
    }
  }

  const steps = [
    {
      stepIndex: 1,
      key: 'pasaje',
      label: '1. Pasaje original',
      layer: TRACE_LAYERS.CORPUS_DATA,
      count: expertReport.originalText ? 1 : 0,
      items: [{
        id: `node:pasaje:${expertReport.verseId}`,
        label: expertReport.verseId,
        detail: expertReport.originalText || 'Sin texto',
        normalized: expertReport.normalizedText || ''
      }]
    },
    {
      stepIndex: 2,
      key: 'palabras',
      label: '2. Palabras del versículo',
      layer: TRACE_LAYERS.CORPUS_DATA,
      count: words.length,
      items: words.map((w) => ({
        id: `node:word:${expertReport.verseId}:${w.position}`,
        label: w.original,
        detail: `Lema: ${w.lemma || '—'} · Glosa: ${w.glossEs || '—'} · Posición: ${w.position}`
      }))
    },
    {
      stepIndex: 3,
      key: 'morfologia',
      label: '3. Morfología',
      layer: TRACE_LAYERS.MORPH_ANNOTATION,
      count: words.length,
      items: words.map((w) => ({
        id: `node:morph:${expertReport.verseId}:${w.position}`,
        label: `${w.original} [${w.morphCode || '—'}]`,
        detail: `${w.posLabel || w.pos || '—'} · Fuente: ${w.source || 'corpus local'}${(w.alternatives || []).length ? ` · Ambigüedades: ${w.alternatives.length}` : ''}`
      }))
    },
    {
      stepIndex: 4,
      key: 'sintaxis',
      label: '4. Sintaxis y construcciones',
      layer: expertReport.hasAnnotatedSyntaxCorpus ? TRACE_LAYERS.SYNTAX_ANNOTATION : TRACE_LAYERS.INFERENCE,
      count: clauses.length + constructions.length + dependencies.length,
      items: [
        ...clauses.map((c, idx) => ({
          id: `node:clause:${expertReport.verseId}:${idx}`,
          label: `Cláusula: ${c.type || c.label || idx + 1}`,
          detail: c.explanations?.INTERMEDIATE || c.label || 'Inferencia clausal'
        })),
        ...constructions.map((cn, idx) => ({
          id: `node:const:${expertReport.verseId}:${cn.id || idx}`,
          label: `Construcción: ${cn.label || cn.type}`,
          detail: cn.explanations?.INTERMEDIATE || cn.summary || ''
        })),
        ...dependencies.slice(0, 20).map((d, idx) => ({
          id: `node:dep:${expertReport.verseId}:${idx}`,
          label: `Dependencia: ${d.relation || d.role || 'relación'}`,
          detail: `${d.head || d.from || '—'} → ${d.dependent || d.to || '—'}`
        }))
      ]
    },
    {
      stepIndex: 5,
      key: 'reglas',
      label: '5. Reglas gramaticales consultadas',
      layer: TRACE_LAYERS.INFERENCE,
      count: allRules.length,
      items: allRules.map((r) => ({
        id: `node:rule:${r.id}`,
        label: r.title || r.id,
        detail: r.category ? `${r.category}${r.origin ? ` (${r.origin})` : ''}` : (r.origin || 'Regla del motor local')
      }))
    },
    {
      stepIndex: 6,
      key: 'evidencias',
      label: '6. Evidencias favorables y contrarias',
      layer: TRACE_LAYERS.INFERENCE,
      count: evidenceNodes.length,
      items: evidenceNodes.map((e) => ({
        id: e.id,
        label: `[${e.polarity}] ${e.hypothesisId}`,
        detail: e.text,
        layer: e.layer
      }))
    },
    {
      stepIndex: 7,
      key: 'hipotesis',
      label: '7. Hipótesis lingüísticas abiertas',
      layer: TRACE_LAYERS.HYPOTHESIS,
      count: hypothesisGroups.reduce((acc, g) => acc + (g.hypotheses?.length || 0), 0),
      items: hypothesisGroups.flatMap((g) =>
        (g.hypotheses || []).map((h) => ({
          id: `node:hyp:${h.id}`,
          label: `${g.topic} → ${h.label} (${h.status})`,
          detail: h.proposal || ''
        }))
      )
    },
    {
      stepIndex: 8,
      key: 'paralelos',
      label: '8. Paralelos del corpus',
      layer: TRACE_LAYERS.INFERENCE,
      count: parallelMatches.length,
      items: parallelMatches.slice(0, 15).map((m) => ({
        id: `node:par:${m.id}`,
        label: `${m.ref} [${m.matchClass}]`,
        detail: m.structureLabel || ''
      }))
    },
    {
      stepIndex: 9,
      key: 'limitaciones',
      label: '9. Limitaciones y ausencias de datos',
      layer: TRACE_LAYERS.CORPUS_DATA,
      count: limitations.length + (expertReport.hasAnnotatedSyntaxCorpus ? 0 : 1),
      items: [
        ...(!expertReport.hasAnnotatedSyntaxCorpus ? [{
          id: `node:lim:nosyntax:${expertReport.verseId}`,
          label: 'Sin corpus de árboles sintácticos anotados',
          detail: expertReport.language === 'hebrew'
            ? 'El corpus hebreo AT (hgib) aporta morfología, no árboles sintácticos anotados (equivalente ETCBC/BHSA).'
            : 'Este libro griego (LXX) no dispone de corpus sintáctico anotado como MACULA NT.'
        }] : []),
        ...limitations.map((l, idx) => ({
          id: `node:lim:${expertReport.verseId}:${idx}`,
          label: `Limitación ${idx + 1}`,
          detail: typeof l === 'string' ? l : (l.detail || l.message || JSON.stringify(l))
        }))
      ]
    }
  ];

  const summaryCounts = {
    [TRACE_LAYERS.CORPUS_DATA]: 0,
    [TRACE_LAYERS.MORPH_ANNOTATION]: 0,
    [TRACE_LAYERS.SYNTAX_ANNOTATION]: 0,
    [TRACE_LAYERS.INFERENCE]: 0,
    [TRACE_LAYERS.HYPOTHESIS]: 0
  };
  for (const s of steps) {
    summaryCounts[s.layer] = (summaryCounts[s.layer] || 0) + s.count;
  }

  return {
    verseId: expertReport.verseId,
    language: expertReport.language,
    chainId: `chain:${expertReport.verseId}`,
    steps,
    summaryCounts
  };
}
