/**
 * Constructor de Árbol Sintáctico Interactivo.
 * Reutiliza `expertReport.syntaxTree` generado por greek-syntax.js / hebrew-syntax.js
 * y lo enriquece con metadatos clicables por nodo y una leyenda obligatoria de procedencia:
 *   - DATO_DE_CORPUS (texto y token original)
 *   - ANOTACION_LINGUISTICA (rol anotado directamente en el corpus, p. ej. MACULA NT)
 *   - INFERENCIA (relación deducida por reglas del motor)
 *   - HIPOTESIS (interpretación alternativa abierta)
 */
import { extractAppliedRules } from '../core/calculator-adapter.js';

export const TREE_PROVENANCE_LEGEND = Object.freeze([
  {
    code: 'DATO_DE_CORPUS',
    label: 'Dato del corpus',
    description: 'Forma escrita y posición original tomadas directamente del texto local.'
  },
  {
    code: 'ANOTACION_LINGUISTICA',
    label: 'Anotación lingüística existente',
    description: 'Rol sintáctico registrado por una fuente externa empaquetada (p. ej. MACULA Greek en NT).'
  },
  {
    code: 'INFERENCIA',
    label: 'Inferencia del motor',
    description: 'Relación sintáctica deducida por reglas explícitas sobre etiquetas morfológicas.'
  },
  {
    code: 'HIPOTESIS',
    label: 'Interpretación posible',
    description: 'Alternativa sintáctica o semántica abierta que depende del contexto.'
  }
]);

export function buildInteractiveSyntaxTree(expertReport) {
  if (!expertReport) return { clauses: [], legend: TREE_PROVENANCE_LEGEND, hasAnnotatedSyntaxCorpus: false };

  const language = expertReport.language || 'greek';
  const words = expertReport.wordAnalyses || [];
  const wordById = new Map(words.map((w) => [w.id, w]));
  const dependencies = expertReport.dependencies || [];
  const rulesApplied = extractAppliedRules(expertReport);
  const hypothesisGroups = expertReport.hypothesisGroups || [];

  const rawTrees = expertReport.syntaxTree || [];

  const enrichedClauses = rawTrees.map((clTree) => {
    const rootWord = clTree.root?.id ? wordById.get(clTree.root.id) : null;
    const rootNode = {
      id: clTree.root?.id || `virtual_root_${clTree.clauseId}`,
      isVirtual: !clTree.root?.id,
      text: clTree.root?.text || '∅',
      gloss: clTree.root?.gloss || 'sin verbo finito',
      role: clTree.root?.role || 'Núcleo clausal',
      lemma: rootWord?.lemma || '—',
      morphCode: rootWord?.morphCode || '—',
      morphSummary: rootWord?.morphAnalysisEs || '—',
      dependsOn: 'Raíz de la cláusula',
      headId: null,
      provenance: rootWord ? 'DATO_DE_CORPUS' : 'INFERENCIA',
      applicableRule: rootWord?.pos === 'verb' ? (language === 'hebrew' ? 'Núcleo verbal / secuencia clausal hebrea' : 'Núcleo verbal griego') : 'Cláusula nominal (sin verbo finito explícito)',
      evidence: rootWord ? `Forma «${rootWord.original}» (${rootWord.morphCode || '—'})` : 'Ausencia de verbo finito en el segmento.',
      alternatives: rootWord?.alternatives?.map((a) => `${a.label}: ${a.options.join(' / ')}`) || []
    };

    const children = (clTree.children || []).map((ch) => {
      const w = wordById.get(ch.id);
      const dep = dependencies.find((d) => d.dependentId === ch.id);
      const relatedHypotheses = hypothesisGroups
        .filter((g) => (g.hypotheses || []).some((h) => String(h.proposal || '').includes(ch.text) || String(h.evidence || '').includes(ch.text)))
        .map((g) => `${g.topic} (${g.hypotheses.length} alternativa(s))`);

      const provenance = ch.sourceType === 'DATO_DE_CORPUS'
        ? (dep ? 'ANOTACION_LINGUISTICA' : 'DATO_DE_CORPUS')
        : dep
          ? 'INFERENCIA'
          : relatedHypotheses.length
            ? 'HIPOTESIS'
            : 'DATO_DE_CORPUS';

      const matchingRule = dep?.rule
        || rulesApplied.find((r) => String(r.title || r.id || '').toLowerCase().includes(String(w?.pos || '').toLowerCase()))?.title
        || 'Sin regla específica asignada';

      return {
        id: ch.id,
        text: ch.text,
        gloss: ch.gloss,
        role: ch.role,
        lemma: w?.lemma || '—',
        morphCode: w?.morphCode || '—',
        morphSummary: w?.morphAnalysisEs || '—',
        dependsOn: dep ? `${dep.headText} (${dep.relation})` : (rootNode.isVirtual ? 'Cláusula nominal' : `${rootNode.text} (miembro de cláusula)`),
        headId: dep?.headId || rootNode.id,
        provenance,
        applicableRule: matchingRule,
        evidence: dep?.evidence || (w ? `Etiqueta morfológica local: ${w.morphCode || 'sin código'}` : 'Elemento de cláusula.'),
        alternatives: [
          ...(dep?.alternatives || []),
          ...(w?.alternatives?.map((a) => a.label) || []),
          ...relatedHypotheses
        ]
      };
    });

    return {
      clauseId: clTree.clauseId,
      label: clTree.label,
      type: clTree.type,
      connector: clTree.connector || null,
      root: rootNode,
      children,
      nodeCount: 1 + children.length
    };
  });

  const provenanceCounts = {
    DATO_DE_CORPUS: 0,
    ANOTACION_LINGUISTICA: 0,
    INFERENCIA: 0,
    HIPOTESIS: 0
  };
  for (const cl of enrichedClauses) {
    provenanceCounts[cl.root.provenance] = (provenanceCounts[cl.root.provenance] || 0) + 1;
    for (const c of cl.children) {
      provenanceCounts[c.provenance] = (provenanceCounts[c.provenance] || 0) + 1;
    }
  }

  return {
    verseId: expertReport.verseId,
    language,
    hasAnnotatedSyntaxCorpus: Boolean(expertReport.hasAnnotatedSyntaxCorpus),
    annotatedCorpusName: expertReport.annotatedCorpusName || null,
    legend: TREE_PROVENANCE_LEGEND,
    provenanceCounts,
    clauses: enrichedClauses
  };
}
