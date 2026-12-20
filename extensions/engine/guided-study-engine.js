/**
 * Motor de estudio guiado en 3 niveles (SIMPLE, INTERMEDIATE, TECHNICAL) aplicable
 * a cualquier versículo cargado.
 * Principio clave: cambiar el nivel modifica la claridad y profundidad expositiva,
 * NUNCA altera los hallazgos, las reglas aplicadas ni las hipótesis activas.
 */
import { EXPLANATION_LEVELS } from '../../js/grammar-engine/core/constants.js';
import { buildNeutralComparisonReport } from './interpretation-comparison-engine.js';
import { buildEvidenceChain } from './evidence-explorer.js';

function normalizeLevel(level) {
  if (level === EXPLANATION_LEVELS.SIMPLE || level === EXPLANATION_LEVELS.INTERMEDIATE || level === EXPLANATION_LEVELS.TECHNICAL) {
    return level;
  }
  return EXPLANATION_LEVELS.SIMPLE;
}

function getLevelText(level, { simple, intermediate, technical }) {
  if (level === EXPLANATION_LEVELS.TECHNICAL) return technical || intermediate || simple;
  if (level === EXPLANATION_LEVELS.INTERMEDIATE) return intermediate || simple || technical;
  return simple || intermediate || technical;
}

function describeWordByLevel(w, language, level) {
  const baseGloss = w.glossEs && w.glossEs !== 'sin glosa' ? w.glossEs : '(sin glosa directa)';
  if (language === 'hebrew') {
    const simpleParts = [`"${w.original}"`, `se traduce aproximadamente «${baseGloss}»`];
    if (w.posLabel || w.pos) simpleParts.push(`y funciona como ${w.posLabel || w.pos}`);
    const interParts = [
      w.posLabel || w.pos,
      w.binyan ? `binyan ${w.binyan}` : '',
      w.conjugation || '',
      w.state ? `estado ${w.state}` : '',
      w.gender || '',
      w.number || ''
    ].filter(Boolean);
    const techParts = [
      `código: ${w.morphCode || '—'}`,
      `lema: ${w.lemma || '—'}`,
      w.strongsId ? `Strong: ${w.strongsId}` : '',
      w.root ? `raíz: ${w.root}` : '',
      w.source ? `fuente: ${w.source}` : ''
    ].filter(Boolean);
    return {
      position: w.position,
      form: w.original,
      lemma: w.lemma || '—',
      gloss: baseGloss,
      morphCode: w.morphCode || '—',
      summary: getLevelText(level, {
        simple: simpleParts.join(' '),
        intermediate: `${baseGloss} — ${interParts.join(', ')}`,
        technical: `${baseGloss} — ${interParts.join(', ')} | ${techParts.join(' · ')}`
      }),
      ambiguities: w.alternatives || []
    };
  }

  const simpleParts = [`"${w.original}"`, `se traduce aproximadamente «${baseGloss}»`];
  if (w.case) simpleParts.push(`(función de caso ${w.case})`);
  else if (w.tense) simpleParts.push(`(forma verbal en ${w.tense})`);
  const interParts = [
    w.posLabel || w.pos,
    w.case || '',
    w.gender || '',
    w.number || '',
    w.tense || '',
    w.voice || '',
    w.mood || ''
  ].filter(Boolean);
  const techParts = [
    `código: ${w.morphCode || '—'}`,
    `lema: ${w.lemma || '—'}`,
    w.strongsId ? `Strong: ${w.strongsId}` : '',
    w.source ? `fuente: ${w.source}` : ''
  ].filter(Boolean);
  return {
    position: w.position,
    form: w.original,
    lemma: w.lemma || '—',
    gloss: baseGloss,
    morphCode: w.morphCode || '—',
    summary: getLevelText(level, {
      simple: simpleParts.join(' '),
      intermediate: `${baseGloss} — ${interParts.join(', ')}`,
      technical: `${baseGloss} — ${interParts.join(', ')} | ${techParts.join(' · ')}`
    }),
    ambiguities: w.alternatives || []
  };
}

/**
 * Genera un estudio guiado completo a partir de los resultados reales del motor experto.
 * Omite limpiamente cualquier sección sin datos reales (no inventa contenido).
 */
export function buildGuidedStudy({
  expertReport,
  level = EXPLANATION_LEVELS.SIMPLE,
  parallelMatches = [],
  parallelVersions = [],
  contextSnapshot = null,
  matchedRules = [],
  practiceExercises = []
}) {
  if (!expertReport) return null;
  const activeLevel = normalizeLevel(level);
  const language = expertReport.language || 'greek';
  const neutralReport = buildNeutralComparisonReport(expertReport, parallelMatches);
  const evidenceChain = buildEvidenceChain(expertReport, parallelMatches, matchedRules);

  const wordItems = (expertReport.wordAnalyses || []).map((w) => describeWordByLevel(w, language, activeLevel));
  const constructions = expertReport.constructions || [];
  const clauses = expertReport.clauses || [];
  const hypothesisGroups = expertReport.hypothesisGroups || [];
  const rulesUsed = expertReport.appliedRules || [];

  const levelMeta = {
    [EXPLANATION_LEVELS.SIMPLE]: {
      label: 'Sencillo',
      description: 'Explicaciones claras en lenguaje cotidiano, sin exigir conocimientos previos de gramática.'
    },
    [EXPLANATION_LEVELS.INTERMEDIATE]: {
      label: 'Intermedio',
      description: 'Terminología gramatical básica con foco en la función de cada palabra y construcción.'
    },
    [EXPLANATION_LEVELS.TECHNICAL]: {
      label: 'Técnico',
      description: 'Códigos morfológicos, trazabilidad de fuentes, reglas aplicadas, excepciones y límites del corpus.'
    }
  }[activeLevel];

  const sections = [];

  // 1. Comprende el versículo
  sections.push({
    id: 'overview',
    title: 'Comprende el versículo',
    hasData: true,
    body: getLevelText(activeLevel, {
      simple: `Estás leyendo un pasaje en ${language === 'hebrew' ? 'hebreo bíblico' : 'griego koiné'} con ${wordItems.length} palabra(s) analizada(s). ${parallelVersions.length ? `Se muestran además ${parallelVersions.length} traducción(es) paralela(s) para comparar cómo distintos traductores expresaron el texto.` : ''}`,
      intermediate: `Pasaje en ${language === 'hebrew' ? 'hebreo bíblico (orden de lectura derecha → izquierda)' : 'griego koiné (izquierda → derecha)'} compuesto por ${wordItems.length} unidades morfológicas, ${clauses.length} cláusula(s) detectada(s) y ${constructions.length} construcción(es) destacada(s).`,
      technical: `Versículo ${expertReport.verseId} · Idioma: ${language} · Fuente sintáctica: ${expertReport.hasAnnotatedSyntaxCorpus ? expertReport.annotatedCorpusName : 'inferencia local basada en reglas (sin árbol sintáctico anotado)'} · Unidades: ${wordItems.length} · Cláusulas: ${clauses.length} · Construcciones: ${constructions.length} · Temas de hipótesis: ${hypothesisGroups.length}.`
    }),
    originalText: expertReport.originalText,
    normalizedText: expertReport.normalizedText,
    parallelVersions: parallelVersions.slice(0, 6)
  });

  // 2. Descubre cada palabra
  if (wordItems.length > 0) {
    sections.push({
      id: 'words',
      title: 'Descubre cada palabra',
      hasData: true,
      intro: getLevelText(activeLevel, {
        simple: 'Cada palabra del texto original cumple una función distinta. Aquí ves su significado básico y su papel en la frase.',
        intermediate: 'Desglose morfológico de cada unidad léxica según las etiquetas del corpus local.',
        technical: 'Análisis token a token con lema, código morfológico, fuente del corpus y ambigüedades detectadas.'
      }),
      items: wordItems
    });
  }

  // 3. Cómo se construye la oración
  if (clauses.length > 0 || constructions.length > 0) {
    sections.push({
      id: 'syntax',
      title: 'Cómo se construye la oración',
      hasData: true,
      annotationWarning: expertReport.hasAnnotatedSyntaxCorpus
        ? `Anotación sintáctica apoyada en ${expertReport.annotatedCorpusName} + reglas locales.`
        : 'Este corpus no incluye árboles sintácticos anotados; las relaciones mostradas son inferencias por reglas explícitas.',
      clauses: clauses.map((c) => ({
        id: c.id || `${c.type}`,
        label: getLevelText(activeLevel, {
          simple: c.explanations?.SIMPLE || c.label || c.type,
          intermediate: c.explanations?.INTERMEDIATE || c.label || c.type,
          technical: c.explanations?.TECHNICAL || c.label || c.type
        }),
        type: c.type || 'cláusula'
      })),
      constructions: constructions.map((cn) => ({
        id: cn.id,
        label: cn.label || cn.type,
        type: cn.type || 'construcción',
        explanation: getLevelText(activeLevel, {
          simple: cn.explanations?.SIMPLE || cn.summary || cn.description || '',
          intermediate: cn.explanations?.INTERMEDIATE || cn.summary || cn.description || '',
          technical: cn.explanations?.TECHNICAL || cn.summary || cn.description || ''
        }),
        evidenceType: cn.evidenceType || 'RELACION_SINTACTICA_INFERIDA'
      })),
      contextHint: contextSnapshot?.profile?.discourseHint || null
    });
  }

  // 4. Otras interpretaciones posibles
  if (hypothesisGroups.length > 0) {
    sections.push({
      id: 'interpretations',
      title: 'Otras interpretaciones posibles',
      hasData: true,
      intro: getLevelText(activeLevel, {
        simple: 'Cuando la gramática admite más de una manera de entender un pasaje, aquí se muestran todas con total neutralidad, sin obligarte a elegir una.',
        intermediate: 'Hipótesis lingüísticas activas evaluadas con evidencia favorable, evidencia contraria e impacto en la traducción.',
        technical: 'Matriz completa de hipótesis conservando empates (policy: preserveTies=true) y separando nivel lingüístico (D) de interpretaciones teológicas (E).'
      }),
      groups: neutralReport.knowledgeLayers.D_interpretacion_linguistica.groups,
      theologicalBoundary: neutralReport.knowledgeLayers.E_interpretacion_teologica
    });
  }

  // 5. Construcciones semejantes
  if (parallelMatches.length > 0) {
    sections.push({
      id: 'parallels',
      title: 'Construcciones semejantes',
      hasData: true,
      intro: getLevelText(activeLevel, {
        simple: 'Estos versículos contienen una estructura gramatical parecida. Recuerda: parecerse en la forma no siempre significa decir exactamente lo mismo.',
        intermediate: 'Paralelos detectados en el corpus local, clasificados según coincidencia estructural (exacta, alta, parcial o contextual).',
        technical: 'Resultados determinísticos ordenados por rango estructural con rasgos compartidos y diferencias explícitas.'
      }),
      items: parallelMatches.slice(0, 12)
    });
  }

  // 6. Reglas gramaticales
  if (rulesUsed.length > 0 || matchedRules.length > 0) {
    sections.push({
      id: 'rules',
      title: 'Reglas gramaticales',
      hasData: true,
      items: (rulesUsed.length > 0 ? rulesUsed : matchedRules).map((r) => ({
        id: r.id,
        title: r.title || r.name || r.id,
        category: r.category || language,
        summary: getLevelText(activeLevel, {
          simple: r.simpleSummary || r.dummiesExplanation || r.description || '',
          intermediate: r.detailedExplanation || r.description || r.simpleSummary || '',
          technical: r.rigorNote || r.detailedExplanation || r.description || ''
        }),
        exceptions: r.exceptions || []
      }))
    });
  }

  // 7. Evidencias (cadena determinística)
  if (evidenceChain && evidenceChain.steps.length > 0) {
    sections.push({
      id: 'evidence',
      title: 'Evidencias',
      hasData: true,
      chain: evidenceChain
    });
  }

  // 8. Análisis técnico (visible con mayor detalle en TECHNICAL, siempre verificable)
  sections.push({
    id: 'technical',
    title: 'Análisis técnico',
    hasData: true,
    isExpandedByDefault: activeLevel === EXPLANATION_LEVELS.TECHNICAL,
    details: {
      verseId: expertReport.verseId,
      engineVersion: expertReport.engineVersion,
      language,
      hasAnnotatedSyntaxCorpus: Boolean(expertReport.hasAnnotatedSyntaxCorpus),
      annotatedCorpusName: expertReport.annotatedCorpusName || 'Ninguno (solo morfología + reglas locales)',
      limitations: expertReport.limitations || [],
      dependenciesCount: (expertReport.dependencies || []).length,
      appliedRuleIds: rulesUsed.map((r) => r.id || r)
    }
  });

  // 9. Practica lo aprendido (solo si existen ejercicios reales derivados del versículo)
  if (practiceExercises.length > 0) {
    sections.push({
      id: 'practice',
      title: 'Practica lo aprendido',
      hasData: true,
      exercises: practiceExercises
    });
  }

  return {
    id: `guided:${expertReport.verseId}:${activeLevel}`,
    verseId: expertReport.verseId,
    language,
    level: activeLevel,
    levelMeta,
    // Invariante verificable: las claves de hallazgos no dependen del nivel expositivo
    invariantSignature: {
      wordCount: wordItems.length,
      clauseCount: clauses.length,
      constructionCount: constructions.length,
      hypothesisGroupIds: hypothesisGroups.map((g) => g.topic),
      activeHypothesisIds: hypothesisGroups.flatMap((g) => (g.hypotheses || []).map((h) => h.id)).sort(),
      appliedRuleIds: rulesUsed.map((r) => r.id || r).sort()
    },
    neutralReport,
    sections
  };
}
