/**
 * Calculadora 4: Analizador de estructuras gramaticales de la oración.
 * Identifica sujeto, predicado, verbo principal, complementos, objetos, modificadores,
 * genitivos/constructos, participios, infinitivos, cláusulas subordinadas y relaciones.
 * Distingue explícitamente anotación directa del corpus frente a inferencia por reglas.
 */
import { createLayeredBlock } from '../core/layered-explanation.js';
import { extractLimitations } from '../core/calculator-adapter.js';

export function analyzeSentenceStructure(expertReport) {
  if (!expertReport) return null;
  const language = expertReport.language || 'greek';
  const words = expertReport.wordAnalyses || [];
  const clauses = expertReport.clauses || [];
  const dependencies = expertReport.dependencies || [];
  const constructions = expertReport.constructions || [];
  const wordById = new Map(words.map((w) => [w.id, w]));

  const annotatedDepsCount = dependencies.filter((d) => d.sourceType === 'DATO_DE_CORPUS').length;
  const inferredDepsCount = dependencies.length - annotatedDepsCount;

  const clauseDetails = clauses.map((cl) => {
    const clWords = (cl.wordIds || []).map((id) => wordById.get(id)).filter(Boolean);
    const mainVerb = cl.mainVerbId ? wordById.get(cl.mainVerbId) : null;
    const subj = cl.subjectId ? wordById.get(cl.subjectId) : null;
    const obj = cl.objectId ? wordById.get(cl.objectId) : null;
    const pred = cl.predicateId ? wordById.get(cl.predicateId) : null;

    const clDeps = dependencies.filter((d) =>
      (cl.wordIds || []).includes(d.dependentId) || (cl.wordIds || []).includes(d.headId)
    );
    const modifiers = clDeps
      .filter((d) => /genitivo|cadena constructa|determinante|adjetivo|régimen preposicional/i.test(d.relation))
      .map((d) => ({
        dependent: d.dependentText,
        head: d.headText,
        relation: d.relation,
        provenance: d.sourceType === 'DATO_DE_CORPUS' ? 'ANOTACION_LINGUISTICA' : 'INFERENCIA',
        rule: d.rule,
        alternatives: d.alternatives || []
      }));

    const participles = clWords.filter((w) => language === 'hebrew' ? (w.pos === 'verb' && String(w.conjugation || '').includes('participio')) : w.pos === 'participle');
    const infinitives = clWords.filter((w) => language === 'hebrew' ? (w.pos === 'verb' && String(w.conjugation || '').includes('infinitivo')) : w.pos === 'infinitive');

    const rolesSummary = {
      mainVerb: mainVerb ? { id: mainVerb.id, text: mainVerb.original, gloss: mainVerb.glossEs, provenance: 'DATO_DE_CORPUS' } : null,
      subject: subj ? { id: subj.id, text: subj.original, gloss: subj.glossEs, provenance: cl.hasMaculaSupport ? 'ANOTACION_LINGUISTICA' : 'INFERENCIA' } : null,
      object: obj ? { id: obj.id, text: obj.original, gloss: obj.glossEs, provenance: cl.hasMaculaSupport ? 'ANOTACION_LINGUISTICA' : 'INFERENCIA' } : null,
      predicate: pred ? { id: pred.id, text: pred.original, gloss: pred.glossEs, provenance: cl.hasMaculaSupport ? 'ANOTACION_LINGUISTICA' : 'INFERENCIA' } : null
    };

    const isSubordinate = /relativa|final|consecutiva|condicional|completiva|temporal|causal/i.test(String(cl.type || ''));
    const isNominal = /nominal/i.test(String(cl.type || '')) || !mainVerb;

    return {
      clauseId: cl.id,
      index: cl.index,
      type: cl.type,
      connector: cl.connector || null,
      isSubordinate,
      isNominal,
      text: cl.text,
      hasCorpusSyntaxSupport: Boolean(cl.hasMaculaSupport),
      roles: rolesSummary,
      modifiers,
      participles: participles.map((p) => ({ id: p.id, text: p.original, gloss: p.glossEs })),
      infinitives: infinitives.map((inf) => ({ id: inf.id, text: inf.original, gloss: inf.glossEs })),
      wordCount: clWords.length,
      explanation: createLayeredBlock({
        simple: cl.summarySimple || cl.label,
        intermediate: `${cl.label}. ${isNominal ? 'Cláusula nominal (sin verbo finito explícito).' : isSubordinate ? 'Cláusula subordinada/conectada.' : 'Cláusula principal.'} Modificadores detectados: ${modifiers.length}.`,
        technical: `ID=${cl.id} · Tipo=${cl.type} · SoporteMACULA=${Boolean(cl.hasMaculaSupport)} · Dependencias=${clDeps.length} · Participios=${participles.length} · Infinitivos=${infinitives.length}.`
      })
    };
  });

  // Inspección por palabra para saber de qué depende y qué modifica
  const wordRoles = words.map((w) => {
    const incoming = dependencies.filter((d) => d.dependentId === w.id);
    const outgoing = dependencies.filter((d) => d.headId === w.id);
    return {
      id: w.id,
      position: w.position,
      original: w.original,
      lemma: w.lemma || '—',
      glossEs: w.glossEs || '—',
      pos: w.pos,
      morphCode: w.morphCode || null,
      dependsOn: incoming.map((d) => ({
        headId: d.headId,
        headText: d.headText,
        relation: d.relation,
        rule: d.rule,
        evidence: d.evidence,
        provenance: d.sourceType === 'DATO_DE_CORPUS' ? 'ANOTACION_LINGUISTICA' : 'INFERENCIA',
        alternatives: d.alternatives || []
      })),
      modifiesOrGoverns: outgoing.map((d) => ({
        dependentId: d.dependentId,
        dependentText: d.dependentText,
        relation: d.relation,
        provenance: d.sourceType === 'DATO_DE_CORPUS' ? 'ANOTACION_LINGUISTICA' : 'INFERENCIA'
      })),
      provenance: incoming.some((d) => d.sourceType === 'DATO_DE_CORPUS')
        ? 'ANOTACION_LINGUISTICA'
        : incoming.length ? 'INFERENCIA' : 'DATO_DE_CORPUS'
    };
  });

  return {
    calculatorId: 'calc_4_structure',
    language,
    verseId: expertReport.verseId,
    hasAnnotatedSyntaxCorpus: Boolean(expertReport.hasAnnotatedSyntaxCorpus),
    annotatedCorpusName: expertReport.annotatedCorpusName || null,
    summaryCounts: {
      clauses: clauses.length,
      subordinateClauses: clauseDetails.filter((c) => c.isSubordinate).length,
      nominalClauses: clauseDetails.filter((c) => c.isNominal).length,
      constructions: constructions.length,
      annotatedDependencies: annotatedDepsCount,
      inferredDependencies: inferredDepsCount
    },
    clauses: clauseDetails,
    constructions: constructions.map((cn) => ({
      id: cn.id,
      label: cn.label || cn.type,
      type: cn.type,
      explanation: cn.explanations?.SIMPLE || cn.summary || cn.description || '',
      provenance: cn.evidenceType || 'INFERENCIA'
    })),
    wordRoles,
    limitations: [
      expertReport.hasAnnotatedSyntaxCorpus
        ? `Las relaciones marcadas como ANOTACION_LINGUISTICA proceden de ${expertReport.annotatedCorpusName}; las demás son inferencias explícitas por reglas.`
        : `Este corpus (${language === 'hebrew' ? 'AT Hebreo hgib' : 'LXX griega'}) no incluye árboles sintácticos anotados; todas las dependencias son inferencias basadas en reglas morfosintácticas.`,
      ...extractLimitations(expertReport).map((l) => (typeof l === 'string' ? l : l.detail || l.message || JSON.stringify(l)))
    ]
  };
}
