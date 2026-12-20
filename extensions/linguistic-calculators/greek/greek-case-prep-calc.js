/**
 * Calculadora 3 (Griego Koiné): Analizador de casos y preposiciones.
 * Examina nominativo, genitivo, dativo, acusativo, vocativo y régimen preposicional
 * reutilizando las dependencias calculadas por js/grammar-engine/greek/greek-syntax.js.
 */
import { createLayeredBlock } from '../core/layered-explanation.js';

const CASE_FUNCTIONS = {
  nominativo: {
    simple: 'Suele marcar quién realiza la acción (sujeto) o qué se dice de él (predicado nominal).',
    alternatives: ['sujeto principal', 'predicado nominal (con verbo copulativo)', 'aposición', 'nominativo absoluto/exclamativo']
  },
  genitivo: {
    simple: 'Suele enlazarse con «de / desde» para expresar pertenencia, origen, relación o parte de un todo.',
    alternatives: ['posesión / pertenencia', 'origen / fuente', 'partitivo', 'genitivo objetivo vs. subjetivo', 'cualidad / descripción', 'genitivo absoluto (con participio)']
  },
  dativo: {
    simple: 'Suele corresponder a «a / para» (receptor), «con» (instrumento) o «en» (lugar/esfera).',
    alternatives: ['objeto indirecto / destinatario', 'interés (ventaja o desventaja)', 'instrumental / medio', 'locativo / esfera', 'temporal', 'causa / modo']
  },
  acusativo: {
    simple: 'Normalmente indica qué recibe la acción del verbo (objeto directo) o dirección tras una preposición.',
    alternatives: ['objeto directo', 'doble acusativo', 'extensión de tiempo o espacio', 'acusativo de referencia / relación', 'sujeto de infinitivo']
  },
  vocativo: {
    simple: 'Sirve para llamar o dirigirse directamente a una persona o grupo.',
    alternatives: ['apelación directa']
  }
};

export function calculateGreekCasesAndPreps(expertReport) {
  const words = expertReport?.wordAnalyses || [];
  const deps = expertReport?.dependencies || [];

  const caseCounts = { nominativo: 0, genitivo: 0, dativo: 0, acusativo: 0, vocativo: 0 };
  const casedItems = [];
  const prepPhrases = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.case && caseCounts[w.case] !== undefined) {
      caseCounts[w.case]++;
      const incoming = deps.filter((d) => d.dependentId === w.id);
      const govPrep = incoming.find((d) => d.rule === 'Preposición + caso regido') || null;
      const meta = CASE_FUNCTIONS[w.case];
      casedItems.push({
        id: w.id,
        position: w.position,
        original: w.original,
        lemma: w.lemma || '—',
        glossEs: w.glossEs || '—',
        pos: w.pos,
        case: w.case,
        number: w.number,
        gender: w.gender,
        governedByPrep: govPrep ? govPrep.headText : null,
        syntacticRelations: incoming.map((d) => ({
          relation: d.relation,
          headText: d.headText,
          sourceType: d.sourceType,
          evidence: d.evidence,
          alternatives: d.alternatives || []
        })),
        possibleFunctions: govPrep
          ? [`Régimen de la preposición «${govPrep.headText}»`, ...(govPrep.alternatives || [])]
          : meta.alternatives,
        provenance: incoming.some((d) => d.sourceType === 'DATO_DE_CORPUS') ? 'ANOTACION_LINGUISTICA' : 'ANOTACION_MORFOLOGICA',
        explanation: createLayeredBlock({
          simple: `«${w.original}» (${w.glossEs}) está en caso ${w.case}. ${govPrep ? `Va regido por la preposición «${govPrep.headText}».` : meta.simple}`,
          intermediate: `Caso ${w.case} (${w.gender || '—'} ${w.number || '—'}). ${incoming.length ? `Relación: ${incoming.map((d) => `${d.relation} → «${d.headText}»`).join('; ')}.` : 'Sin relación directa inferida en esta cláusula.'} Funciones posibles: ${(govPrep ? govPrep.alternatives : meta.alternatives).slice(0, 4).join(', ')}.`,
          technical: `Código ${w.morphCode || '—'}. Evidencia: ${incoming.length ? incoming.map((d) => `${d.rule} [${d.sourceType}]`).join(' | ') : 'solo etiqueta morfológica'}.`
        })
      });
    }

    if (w.pos === 'preposition') {
      const govDep = deps.find((d) => d.headId === w.id && d.rule === 'Preposición + caso regido');
      const governedWord = govDep ? words.find((x) => x.id === govDep.dependentId) : null;
      const between = governedWord ? words.slice(i + 1, words.indexOf(governedWord)) : [];
      const hasArticle = between.some((x) => x.pos === 'article');
      prepPhrases.push({
        id: `prep:${w.id}`,
        preposition: w.original,
        lemma: w.lemma || '—',
        glossEs: w.glossEs || '—',
        governedWord: governedWord?.original || null,
        governedCase: governedWord?.case || null,
        isAnarthrous: governedWord ? !hasArticle : null,
        possibleSenses: govDep?.alternatives || ['El sentido preciso depende del caso regido y del verbo rector.'],
        evidence: govDep?.evidence || `Preposición «${w.original}» detectada sin término regido inmediato dentro de la ventana local.`,
        provenance: govDep ? 'INFERENCIA' : 'DATO_DE_CORPUS',
        explanation: createLayeredBlock({
          simple: governedWord
            ? `La preposición «${w.original}» («${w.glossEs}») forma un grupo con «${governedWord.original}» (${governedWord.glossEs}) en caso ${governedWord.case || 'infinitivo'}.`
            : `Preposición «${w.original}» («${w.glossEs}»); revisa el término siguiente en el texto.`,
          intermediate: governedWord
            ? `Régimen: ${w.original} + ${governedWord.case || 'infinitivo'} (${hasArticle ? 'con artículo' : 'anartro'}). Sentidos posibles: ${(govDep?.alternatives || []).join(' / ') || 'depende del contexto'}.`
            : `No se halló un sustantivo/pronombre regido inmediato en los siguientes 3 tokens.`,
          technical: `Lema=${w.lemma} | Código=${w.morphCode || '—'} | Anartro=${governedWord ? !hasArticle : 'N/A'} | Fuente=${govDep?.sourceType || 'DATO_DE_CORPUS'}.`
        })
      });
    }
  }

  return {
    calculatorId: 'calc_3_cases_preps_greek',
    language: 'greek',
    verseId: expertReport?.verseId || 'unknown',
    caseCounts,
    casedItems,
    prepPhrases,
    limitations: [
      'Una frase preposicional anartra (sin artículo) es común en griego koiné y NO implica indefinitud automática.',
      'La función semántica exacta de un genitivo o dativo requiere contexto discursivo; las etiquetas del corpus indican caso morfológico.'
    ]
  };
}
