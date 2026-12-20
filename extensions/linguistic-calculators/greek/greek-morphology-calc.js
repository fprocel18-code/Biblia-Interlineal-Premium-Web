/**
 * Calculadora 1 (Griego Koiné): Análisis morfológico completo.
 * Reutiliza la salida de parseGreekMorphology / analyzeVerseExpert sin duplicar el motor.
 * Responde explícitamente las 5 preguntas pedagógicas en cada palabra.
 */
import { lookupStrongDictEntry } from '../core/calculator-adapter.js';
import { transliterateGreek } from '../core/transliteration.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

function buildFiveQuestions(w) {
  const posDesc = w.pos === 'unknown' ? 'categoría no determinada en el corpus' : w.pos;
  const featList = [
    w.case ? `caso ${w.case}` : null,
    w.gender ? `género ${w.gender}` : null,
    w.number ? `número ${w.number}` : null,
    w.tense ? `tiempo ${w.tense}` : null,
    w.aspect ? `aspecto ${w.aspect}` : null,
    w.voice ? `voz ${w.voice}` : null,
    w.mood ? `modo ${w.mood}` : null,
    w.person ? `${w.person}.ª persona` : null
  ].filter(Boolean);

  return {
    whatItMeans: w.case
      ? `«${w.original}» es una forma en caso ${w.case}${w.number ? ` ${w.number}` : ''}${w.gender ? ` ${w.gender}` : ''}, cuyo significado léxico base es «${w.glossEs}».`
      : w.tense
        ? `«${w.original}» es una forma verbal (${w.mood || w.pos}) en ${w.tense}${w.aspect ? ` (aspecto ${w.aspect})` : ''}${w.voice ? `, voz ${w.voice}` : ''}.`
        : `«${w.original}» funciona como ${posDesc} con glosa contextual «${w.glossEs}».`,
    howIdentified: `Etiqueta del corpus «${w.morphCode || 'sin código'}» (${w.source}).${w.declension ? ` Flexión: ${w.declension}.` : ''}${w.verbClass ? ` Clase verbal: ${w.verbClass}.` : ''}`,
    whatInfoItAdds: featList.length
      ? `Aporta rasgos formales verificables: ${featList.join(', ')}.`
      : 'Aporta la forma textual y el lema léxico; no hay flexión adicional codificada.',
    whatItCannotConclude: w.case === 'nominativo'
      ? 'El nominativo por sí solo no distingue si el término es sujeto, predicado nominal o aposición ni resuelve una disputa doctrinal.'
      : w.case === 'genitivo'
        ? 'El genitivo por sí solo no decide entre posesión, origen, partitivo, subjetivo u objetivo.'
        : w.tense === 'aoristo'
          ? 'El aoristo por sí solo no demuestra acción «de una vez por todas» ni tiempo pasado fuera del indicativo.'
          : 'La etiqueta morfológica describe la forma de la palabra; no reemplaza el contexto ni determina por sí sola la interpretación.',
    otherPossibleAnalyses: (w.alternatives || []).length
      ? w.alternatives.map((a) => `${a.label}: ${a.options.join(' / ')}`)
      : ['No se registran ambigüedades morfológicas explícitas en la etiqueta del corpus; aun así, su función semántica depende del contexto.']
  };
}

/**
 * Construye el análisis morfológico completo de un versículo griego.
 */
export function calculateGreekMorphology(expertReport, { strongDict = null, maculaMap = null } = {}) {
  const words = expertReport?.wordAnalyses || [];
  const items = words.map((w) => {
    const strongEntry = strongDict ? lookupStrongDictEntry(strongDict, w.strongsId) : null;
    const mac = maculaMap?.get?.(w.id) || null;
    const translit = strongEntry?.transliteration || transliterateGreek(w.original);
    const five = buildFiveQuestions(w);

    const missingFields = [];
    if (!w.morphCode) missingFields.push('código morfológico');
    if (!w.strongsId || w.strongsId === 'sin dato') missingFields.push('código Strong');
    if (!strongEntry) missingFields.push('entrada léxica Strong');

    return {
      id: w.id,
      position: w.position,
      original: w.original,
      transliteration: translit,
      lemma: w.lemma || 'no disponible',
      normalizedLemma: w.normalizedLemma || '',
      lexicalMeaning: strongEntry?.definition || w.glossEs || 'no disponible',
      glossEs: w.glossEs || 'no disponible',
      strongsId: w.strongsId && w.strongsId !== 'sin dato' ? w.strongsId : null,
      pos: w.pos,
      case: w.case,
      gender: w.gender,
      number: w.number,
      tense: w.tense,
      aspect: w.aspect,
      voice: w.voice,
      mood: w.mood,
      person: w.person,
      declension: w.declension,
      degree: w.degree,
      pronounType: w.pronounType,
      verbClass: w.verbClass,
      morphCode: w.morphCode || null,
      morphAnalysisEs: w.morphAnalysisEs || '',
      morphFunction: mac?.role ? `Rol anotado MACULA: ${mac.role}` : (w.dependencies?.map((d) => d.relation).join('; ') || 'determinable en contexto'),
      extraCorpusInfo: {
        source: w.source,
        maculaRole: mac?.role || null,
        maculaFrame: mac?.frame || null,
        louwNida: mac?.louwNida || null,
        isProper: Boolean(w.isProper),
        isCopulativeLemma: Boolean(w.isCopulativeLemma),
        isVoiceAmbiguous: Boolean(w.isVoiceAmbiguous)
      },
      alternatives: w.alternatives || [],
      missingFields,
      provenance: mac ? 'ANOTACION_LINGUISTICA' : 'ANOTACION_MORFOLOGICA',
      pedagogy: five,
      explanation: createLayeredBlock({
        simple: five.whatItMeans,
        intermediate: `${five.whatItMeans} ${five.whatInfoItAdds} ${five.whatItCannotConclude}`,
        technical: `${five.howIdentified} Strong=${w.strongsId || '—'}${mac?.louwNida ? ` | Louw-Nida=${mac.louwNida}` : ''}${missingFields.length ? ` | Datos ausentes: ${missingFields.join(', ')}` : ''}.`
      })
    };
  });

  return {
    calculatorId: 'calc_1_morph_greek',
    language: 'greek',
    verseId: expertReport?.verseId || 'unknown',
    totalWords: items.length,
    ambiguousCount: items.filter((i) => i.alternatives.length > 0).length,
    items,
    limitations: [
      'No se inventan etiquetas ausentes en el corpus original.',
      'La transliteración es automática (erasmiana simplificada) cuando el diccionario Strong no aporta una forma propia.'
    ]
  };
}
