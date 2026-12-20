/**
 * Calculadora 9: Comparador de traducciones paralelas.
 * Respeta estrictamente el orden prioritario existente:
 *   #1 TNM 1987 (TNM1987)
 *   #2 TNM 2019 (TNM2019)
 *   #3+ demás versiones locales del corpus.
 * Distingue: (1) forma original, (2) qué permite la gramática, (3) elección de cada
 * traducción y (4) explicación interpretativa, sin declarar correcta/incorrecta a ninguna.
 */
import { resolveParallelVerseRow } from '../core/calculator-adapter.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

function tokenizeSpanishSimple(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9ñ\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
}

export function buildTranslationComparison({
  expertReport,
  parallelBook = null,
  parallelVersions = null,
  chapterKey = '1',
  verseKey = '1'
}) {
  if (!expertReport) return null;
  let versions = Array.isArray(parallelVersions)
    ? parallelVersions.slice()
    : resolveParallelVerseRow(parallelBook, chapterKey, verseKey);

  // Garantizar orden prioritario TNM 1987 #1 y TNM 2019 #2 siempre
  const priorityRank = { TNM1987: 0, TNM2019: 1 };
  versions.sort((a, b) => (priorityRank[a.id] ?? 99) - (priorityRank[b.id] ?? 99));

  const validVersions = versions.filter((v) => v && v.text);
  const reference = validVersions[0] || null;
  const refTokens = reference ? tokenizeSpanishSimple(reference.text) : new Set();

  const versionsAnnotated = versions.map((v, idx) => {
    const tokens = tokenizeSpanishSimple(v.text);
    const shared = [...tokens].filter((t) => refTokens.has(t));
    const uniqueToVersion = [...tokens].filter((t) => !refTokens.has(t)).slice(0, 10);
    return {
      rank: idx + 1,
      id: v.id,
      abbr: v.abbr,
      title: v.title,
      isPriority: v.id === 'TNM1987' || v.id === 'TNM2019',
      text: v.text || null,
      lexicalOverlapWithFirst: refTokens.size > 0 && v.text ? Number((shared.length / refTokens.size).toFixed(2)) : null,
      distinctiveTermsSample: idx === 0 ? [] : uniqueToVersion
    };
  });

  // Extraer construcciones y decisiones de traducción posibles
  const relevantConstructions = (expertReport.constructions || []).map((cn) => ({
    id: cn.id,
    label: cn.label || cn.type,
    grammarPermits: cn.explanations?.INTERMEDIATE || cn.summary || cn.description || 'Admite evaluación contextual.'
  }));

  const translationImpacts = (expertReport.hypothesisGroups || []).flatMap((g) =>
    (g.hypotheses || []).map((h) => ({
      topic: g.topic,
      hypothesis: h.label,
      status: h.status,
      translationImpact: h.translationImpact || 'Sin impacto explícito registrado.'
    }))
  );

  return {
    calculatorId: 'calc_9_translations',
    verseId: expertReport.verseId,
    language: expertReport.language,
    priorityPolicy: 'Orden prioritario preservado: TNM 1987 (#1), TNM 2019 (#2) y demás traducciones locales.',
    fourLevelSeparation: {
      originalForm: expertReport.originalText || '',
      grammarPermits: relevantConstructions.length
        ? relevantConstructions.map((c) => `${c.label}: ${c.grammarPermits}`)
        : ['Revisa la morfología y la sintaxis de las palabras del versículo; la gramática define márgenes de posibilidad, no una redacción española única.'],
      translatorChoices: 'Cada traducción elige equivalentes léxicos, orden sintáctico y nivel de literalidad según su metodología (formal, funcional o dinámica).',
      interpretiveExplanation: translationImpacts.length
        ? translationImpacts.map((t) => `${t.topic} → ${t.hypothesis}: ${t.translationImpact}`)
        : ['No hay hipótesis interpretativas especiales registradas por el motor experto en este versículo.']
    },
    versions: versionsAnnotated,
    relevantConstructions,
    translationImpacts,
    neutralityNotice: 'Esta herramienta NO declara automáticamente correcta o incorrecta ninguna traducción por diferir de otra; documenta qué permite la forma original y cómo la expresó cada versión.',
    explanation: createLayeredBlock({
      simple: `Se comparan ${validVersions.length} traducción(es) paralela(s) manteniendo primero TNM 1987 y TNM 2019.`,
      intermediate: `Separa el texto original, las opciones que permite la gramática (${relevantConstructions.length} construcción/es destacada/s) y las elecciones léxicas de cada traductor.`,
      technical: `Prioridad={TNM1987:0, TNM2019:1} | VersionesConTexto=${validVersions.length}/${versions.length} | ImpactosRegistrados=${translationImpacts.length}.`
    })
  };
}
