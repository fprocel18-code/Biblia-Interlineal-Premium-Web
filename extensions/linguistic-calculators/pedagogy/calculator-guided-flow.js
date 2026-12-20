/**
 * Flujo opcional de Estudio Guiado en 12 pasos por versículo que enlaza las
 * 9 calculadoras lingüísticas, el árbol sintáctico interactivo, las reglas,
 * evidencias, alternativas y práctica opcional sin imponer un curso obligatorio.
 */
import { normalizeExplanationLevel, pickLayeredText, LEVEL_META } from '../core/layered-explanation.js';

export function buildTwelveStepGuidedFlow({
  expertReport,
  level = 'SIMPLE',
  morphCalc = null,
  verbCalc = null,
  relCalc = null,
  structureCalc = null,
  syntaxTree = null,
  constructionCompare = null,
  translationCalc = null,
  neutralReport = null,
  evidenceChain = null,
  exercises = []
}) {
  if (!expertReport) return null;
  const activeLevel = normalizeExplanationLevel(level);
  const steps = [
    {
      index: 1,
      key: 'overview',
      title: '1. Comprende el versículo',
      targetTab: 'guided',
      available: Boolean(expertReport.originalText),
      summary: `Texto original en ${expertReport.language === 'hebrew' ? 'hebreo bíblico' : 'griego koiné'} con ${expertReport.wordAnalyses?.length || 0} unidad(es) analizada(s).`
    },
    {
      index: 2,
      key: 'words',
      title: '2. Descubre cada palabra',
      targetTab: 'morph',
      available: Boolean(morphCalc?.totalWords),
      summary: `${morphCalc?.totalWords || 0} palabra(s) con transliteración, lema y 5 respuestas pedagógicas.`
    },
    {
      index: 3,
      key: 'morphology',
      title: '3. Examina su morfología y verbos',
      targetTab: 'verbs',
      available: Boolean(morphCalc?.totalWords),
      summary: `${morphCalc?.ambiguousCount || 0} palabra(s) con ambigüedad morfológica · ${verbCalc?.totalVerbalForms || 0} forma(s) verbal(es).`
    },
    {
      index: 4,
      key: 'cases_rels',
      title: expertReport.language === 'hebrew' ? '4. Construcciones hebreas y relaciones' : '4. Casos, preposiciones y relaciones',
      targetTab: 'relations',
      available: Boolean(relCalc),
      summary: expertReport.language === 'hebrew'
        ? `${relCalc?.constructChains?.length || 0} cadena(s) constructa(s) · ${relCalc?.prepositionsAndParticles?.length || 0} preposición/partícula(s).`
        : `${relCalc?.prepPhrases?.length || 0} sintagma(s) preposicional(es) · ${relCalc?.casedItems?.length || 0} forma(s) con caso.`
    },
    {
      index: 5,
      key: 'structure',
      title: '5. Comprende cómo se construye la oración',
      targetTab: 'structure',
      available: Boolean(structureCalc),
      summary: `${structureCalc?.summaryCounts?.clauses || 0} cláusula(s) (${structureCalc?.summaryCounts?.annotatedDependencies || 0} dep. anotadas, ${structureCalc?.summaryCounts?.inferredDependencies || 0} inferidas).`
    },
    {
      index: 6,
      key: 'tree',
      title: '6. Observa el árbol sintáctico interactivo',
      targetTab: 'tree',
      available: Boolean(syntaxTree?.clauses?.length),
      summary: `${syntaxTree?.clauses?.length || 0} árbol(es) clausal(es) con leyenda de procedencia.`
    },
    {
      index: 7,
      key: 'constructions',
      title: '7. Explora las construcciones y contextos',
      targetTab: 'context_compare',
      available: true,
      summary: constructionCompare
        ? `${constructionCompare.supportingMatches?.length || 0} paralelo(s) cercano(s) y ${constructionCompare.challengingMatches?.length || 0} con diferencias.`
        : 'Ejecuta la comparación equilibrada en «Comparar».'
    },
    {
      index: 8,
      key: 'translations',
      title: '8. Examina las traducciones paralelas',
      targetTab: 'translations',
      available: Boolean(translationCalc?.versions?.length),
      summary: `${translationCalc?.versions?.filter((v) => v.text).length || 0} traducción(es) con TNM 1987 y TNM 2019 en primer lugar.`
    },
    {
      index: 9,
      key: 'rules_evidence',
      title: '9. Consulta reglas y evidencias',
      targetTab: 'rules_evidence',
      available: Boolean(evidenceChain?.steps?.length),
      summary: `Cadena trazable de ${evidenceChain?.steps?.length || 0} pasos verificables.`
    },
    {
      index: 10,
      key: 'alternatives',
      title: '10. Explora las alternativas interpretativas',
      targetTab: 'rules_evidence',
      available: Boolean(neutralReport?.knowledgeLayers?.D_interpretacion_linguistica?.groups?.length),
      summary: `${neutralReport?.knowledgeLayers?.D_interpretacion_linguistica?.groups?.length || 0} tema(s) lingüístico(s) abiertos (sin postura doctrinal impuesta).`
    },
    {
      index: 11,
      key: 'technical',
      title: '11. Profundiza en el análisis técnico',
      targetTab: 'structure',
      available: true,
      summary: pickLayeredText(structureCalc?.clauses?.[0]?.explanation, 'TECHNICAL') || 'Etiquetas morfológicas, fuentes y limitaciones del corpus.'
    },
    {
      index: 12,
      key: 'practice',
      title: '12. Realiza una práctica opcional',
      targetTab: 'practice',
      available: (exercises || []).length > 0,
      summary: (exercises || []).length > 0
        ? `${exercises.length} ejercicio(s) contextual(es) opcional(es) generado(s) con datos reales.`
        : 'No hay suficientes datos morfológicos para generar ejercicios en este versículo.'
    }
  ];

  return {
    verseId: expertReport.verseId,
    level: activeLevel,
    levelMeta: LEVEL_META[activeLevel],
    optionalPolicy: 'Recorrido completamente opcional: puedes saltar directamente a cualquier calculadora sin completar pasos previos.',
    steps
  };
}
