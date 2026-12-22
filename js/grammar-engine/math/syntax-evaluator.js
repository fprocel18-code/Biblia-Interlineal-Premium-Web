import {
  SYNTACTIC_RELATION_WEIGHTS,
  clamp,
  round2,
  round4
} from './math-config.js';

/**
 * Evaluador sintáctico y constructor del grafo formal G = (V, E):
 *   S(H) = Σ(vj × sj) / Σ(vj)   (escala 0–100)
 *
 * Cada arista e ∈ E contiene:
 * - id, headId (origen/cabeza), dependentId (dependiente), relation (tipo),
 *   evidence, compatibility ∈ [0,1], sourceType, alternatives, weight (vj).
 */

export function buildFormalSyntaxGraph({
  tokens = [],
  clauses = [],
  dependencies = [],
  language = 'greek'
}) {
  const vertices = tokens.map((t) => ({
    id: t.id,
    kind: 'WORD',
    label: t.original,
    gloss: t.glossEs,
    pos: t.pos,
    case: language === 'greek' ? t.case || null : null,
    state: language === 'hebrew' ? t.state || null : null,
    number: t.number || null,
    gender: t.gender || null,
    morphCode: t.morphCode || ''
  }));

  for (const cl of clauses) {
    vertices.push({
      id: cl.id,
      kind: 'CLAUSE',
      label: cl.label,
      clauseType: cl.type,
      connector: cl.connector || null,
      wordIds: cl.wordIds || []
    });
  }

  const edges = dependencies.map((d, idx) => {
    const relType = classifyRelationWeightKey(d.relation, language);
    const weight = SYNTACTIC_RELATION_WEIGHTS[relType] || 1.2;
    const compatibility = Number.isFinite(Number(d.compatibility))
      ? clamp(Number(d.compatibility), 0, 1)
      : (d.sourceType === 'DATO_DE_CORPUS' ? 0.95 : 0.78);

    return {
      id: `edge_${idx + 1}_${d.headId}_${d.dependentId}`,
      headId: d.headId,
      headText: d.headText,
      dependentId: d.dependentId,
      dependentText: d.dependentText,
      relation: d.relation,
      relationClass: relType,
      rule: d.rule || '',
      evidence: d.evidence || '',
      sourceType: d.sourceType || 'INFERENCIA_MORFOLOGICA',
      compatibility: round4(compatibility),
      weight: round2(weight),
      alternatives: Array.isArray(d.alternatives) ? d.alternatives : []
    };
  });

  // Aristas de pertenencia cláusula -> verbo núcleo
  for (const cl of clauses) {
    if (cl.mainVerbId) {
      edges.push({
        id: `edge_cl_${cl.id}_${cl.mainVerbId}`,
        headId: cl.id,
        headText: cl.label,
        dependentId: cl.mainVerbId,
        dependentText: tokens.find((t) => t.id === cl.mainVerbId)?.original || '',
        relation: 'núcleo clausal',
        relationClass: 'subordination',
        rule: 'Estructura de cláusula',
        evidence: `Verbo núcleo asignado a ${cl.id}.`,
        sourceType: cl.hasMaculaSupport ? 'DATO_DE_CORPUS' : 'INFERENCIA_SINTACTICA',
        compatibility: cl.hasMaculaSupport ? 0.95 : 0.80,
        weight: round2(SYNTACTIC_RELATION_WEIGHTS.subject_predicate),
        alternatives: []
      });
    }
  }

  return {
    notation: 'G = (V, E)',
    language,
    vertexCount: vertices.length,
    edgeCount: edges.length,
    vertices,
    edges
  };
}

function classifyRelationWeightKey(relationStr = '', language = 'greek') {
  const r = String(relationStr || '').toLowerCase();
  if (r.includes('correlat')) return 'correlative_pair';
  if (r.includes('constructa')) return 'construct_chain';
  if (r.includes('objeto directo definido') || r.includes('אֵת')) return 'direct_object_marker';
  if (r.includes('preposicional') || r.includes('regido por preposición')) return 'prepositional_regimen';
  if (r.includes('sujeto') || r.includes('predicado')) return 'subject_predicate';
  if (r.includes('determinante') || r.includes('sustantivador') || r.includes('concord')) return 'agreement';
  if (r.includes('adjetiv')) return 'noun_adjective';
  if (r.includes('particip')) return 'participle_function';
  if (r.includes('infinit')) return 'infinitive_function';
  if (r.includes('coordin')) return 'coordination';
  if (r.includes('subordin') || r.includes('relativ')) return 'subordination';
  if (r.includes('objeto') || r.includes('complemento') || r.includes('dativo') || r.includes('indirect')) return 'complement';
  if (r.includes('genitivo')) return language === 'hebrew' ? 'construct_chain' : 'dependency';
  return 'dependency';
}

/**
 * Calcula S(H) = Σ(vj × sj) / Σ(vj) en escala 0–100.
 * @param {Array<Object>} relations - [{ key, label, compatibility (0..1 | null), weight?, note? }]
 */
export function evaluateSyntaxScore(relations = []) {
  let weightedSum = 0;
  let weightTotal = 0;
  let evaluatedCount = 0;
  const breakdown = [];

  for (const rel of relations) {
    if (!rel) continue;
    const vj = Number.isFinite(Number(rel.weight)) && Number(rel.weight) >= 0
      ? Number(rel.weight)
      : (SYNTACTIC_RELATION_WEIGHTS[rel.key] || 1.2);
    if (rel.compatibility === null || rel.compatibility === undefined || !Number.isFinite(Number(rel.compatibility))) {
      breakdown.push({
        relation: rel.key || 'dependency',
        label: rel.label || rel.key,
        weight: round2(vj),
        compatibility: null,
        status: 'UNKNOWN',
        note: rel.note || 'Relación no verificable con los datos disponibles.'
      });
      continue;
    }
    const sj = clamp(Number(rel.compatibility), 0, 1);
    weightedSum += vj * sj;
    weightTotal += vj;
    evaluatedCount++;
    breakdown.push({
      relation: rel.key || 'dependency',
      label: rel.label || rel.key,
      weight: round2(vj),
      compatibility: round4(sj),
      contribution: round4(vj * sj),
      status: sj >= 0.8 ? 'COMPATIBLE' : sj >= 0.45 ? 'PARTIAL' : 'TENSION',
      note: rel.note || ''
    });
  }

  const coverage = relations.length > 0 ? round4(evaluatedCount / relations.length) : 0;
  const score = weightTotal > 0 ? round2((weightedSum / weightTotal) * 100) : null;

  return {
    formula: 'S(H) = Σ(vj × sj) / Σ(vj)',
    score,
    coverage,
    evaluatedCount,
    totalRelations: relations.length,
    weightedSum: round4(weightedSum),
    weightTotal: round4(weightTotal),
    breakdown,
    explanation: weightTotal > 0
      ? `S(H) = ${score}/100 (Σvj·sj=${round2(weightedSum)}, Σvj=${round2(weightTotal)}) sobre ${evaluatedCount}/${relations.length} relación(es) sintáctica(s).`
      : 'S(H) indeterminado: no hay relaciones sintácticas evaluables.'
  };
}
