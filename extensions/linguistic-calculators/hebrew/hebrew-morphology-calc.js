/**
 * Calculadora 1 (Hebreo Bíblico): Análisis morfológico completo.
 * Utiliza exclusivamente categorías propias del hebreo (estado, binyan, conjugación,
 * prefijos inseparables, sufijos pronominales, raíz/Strong). NO aplica casos griegos.
 */
import { lookupStrongDictEntry } from '../core/calculator-adapter.js';
import { transliterateHebrew } from '../core/transliteration.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

const PREFIX_DESC = {
  b: 'prefijo inseparable בְּ («en / con / por medio de»)',
  l: 'prefijo inseparable לְ («a / para / respecto a»)',
  k: 'prefijo inseparable כְּ («como / conforme a»)',
  m: 'prefijo inseparable מִן («de / desde / más que»)',
  w: 'conjunción prefijada וְ («y / pero / entonces»)',
  h: 'artículo definido prefijado הַ («el / la / los / las»)'
};

function buildHebrewFiveQuestions(w) {
  const feats = [
    w.binyan ? `binyan ${w.binyan}` : null,
    w.conjugation ? `conjugación ${w.conjugation}` : null,
    w.state ? `estado ${w.state}` : null,
    w.person ? `${w.person}.ª persona` : null,
    w.gender ? `género ${w.gender}` : null,
    w.number ? `número ${w.number}` : null,
    w.isInseparablePrefix ? (PREFIX_DESC[w.prefixKind] || 'prefijo inseparable') : null,
    w.suffixPronoun ? `sufijo pronominal (${w.suffixPronounEs || w.suffixPronoun})` : null
  ].filter(Boolean);

  return {
    whatItMeans: w.pos === 'dir_obj_marker'
      ? `«${w.original}» es el marcador de objeto directo definido (אֵת). Normalmente no se traduce literalmente al español.`
      : w.pos === 'verb'
        ? `«${w.original}» es un verbo hebreo${w.binyan ? ` en binyan ${w.binyan}` : ''}${w.conjugation ? ` (${w.conjugation})` : ''} con glosa «${w.glossEs}».`
        : w.state === 'constructo'
          ? `«${w.original}» es una palabra en estado constructo (unida estrechamente a la siguiente, similar a «${w.glossEs} de…»).`
          : `«${w.original}» funciona como ${w.pos} con glosa contextual «${w.glossEs}».`,
    howIdentified: `Etiqueta hgib «${w.morphCode || 'sin código'}» (${w.source}). Consonantes: ${w.consonantal || '—'}. Vocalización (niqqud): ${w.features?.hasVocalization ? 'presente' : 'ausente'}.`,
    whatInfoItAdds: feats.length
      ? `Rasgos propios del hebreo bíblico: ${feats.join(', ')}.`
      : 'Aporta la forma consonántica/vocalizada y su categoría básica.',
    whatItCannotConclude: w.isElohimLikePlural
      ? 'La terminación plural (-ִים) de אֱלֹהִים por sí sola no determina una conclusión doctrinal; debe contrastarse con el verbo o adjetivo concordante.'
      : w.conjugation === 'qatal' || w.conjugation === 'yiqtol'
        ? 'Qatal y yiqtol no equivalen mecánicamente a pasado y futuro en todos los géneros literarios (narrativa vs. poesía).'
        : 'La etiqueta morfológica describe la forma del texto masorético; no reemplaza el contexto ni aporta árboles sintácticos anotados.',
    otherPossibleAnalyses: (w.alternatives || []).length
      ? w.alternatives.map((a) => `${a.label}: ${a.options.join(' / ')}`)
      : ['No se registran ambigüedades explícitas en la etiqueta hgib; verifica siempre la relación con palabras vecinas y sufijos.']
  };
}

export function calculateHebrewMorphology(expertReport, { strongDict = null } = {}) {
  const words = expertReport?.wordAnalyses || [];
  const items = words.map((w) => {
    const strongEntry = strongDict ? lookupStrongDictEntry(strongDict, w.strongsId) : null;
    const translit = strongEntry?.transliteration || transliterateHebrew(w.withoutCantillation || w.original);
    const five = buildHebrewFiveQuestions(w);

    const missingFields = [];
    if (!w.morphCode) missingFields.push('código morfológico hgib');
    if (!w.strongsId || w.strongsId === 'sin dato') missingFields.push('código Strong');
    if (!strongEntry) missingFields.push('entrada léxica Strong');

    return {
      id: w.id,
      position: w.position,
      original: w.original,
      withoutCantillation: w.withoutCantillation || w.original,
      consonantal: w.consonantal || '',
      transliteration: translit,
      lemma: w.lemma || 'no disponible',
      consonantalLemma: w.consonantalLemma || '',
      rootHint: strongEntry?.lexicalForm || w.consonantalLemma || 'no disponible',
      lexicalMeaning: strongEntry?.definition || w.glossEs || 'no disponible',
      glossEs: w.glossEs || 'no disponible',
      strongsId: w.strongsId && w.strongsId !== 'sin dato' ? w.strongsId : null,
      pos: w.pos,
      binyan: w.binyan,
      conjugation: w.conjugation,
      volitive: w.volitive || null,
      person: w.person,
      gender: w.gender,
      number: w.number,
      state: w.state,
      prefixInfo: w.isInseparablePrefix ? (PREFIX_DESC[w.prefixKind] || w.prefixKind) : null,
      suffixInfo: w.suffixPronoun ? `${w.suffixPronounEs || w.suffixPronoun} (${w.suffixPronoun})` : null,
      morphCode: w.morphCode || null,
      morphAnalysisEs: w.morphAnalysisEs || '',
      morphFunction: w.dependencies?.map((d) => d.relation).join('; ') || 'determinable en contexto',
      extraCorpusInfo: {
        source: w.source,
        hasVocalization: Boolean(w.features?.hasVocalization),
        isProper: Boolean(w.isProper),
        isElohimLikePlural: Boolean(w.isElohimLikePlural),
        isRelativeAsher: Boolean(w.isRelativeAsher)
      },
      alternatives: w.alternatives || [],
      missingFields,
      provenance: 'ANOTACION_MORFOLOGICA',
      pedagogy: five,
      explanation: createLayeredBlock({
        simple: five.whatItMeans,
        intermediate: `${five.whatItMeans} ${five.whatInfoItAdds} ${five.whatItCannotConclude}`,
        technical: `${five.howIdentified} Strong=${w.strongsId || '—'}${missingFields.length ? ` | Datos ausentes: ${missingFields.join(', ')}` : ''}.`
      })
    };
  });

  return {
    calculatorId: 'calc_1_morph_hebrew',
    language: 'hebrew',
    verseId: expertReport?.verseId || 'unknown',
    totalWords: items.length,
    ambiguousCount: items.filter((i) => i.alternatives.length > 0).length,
    items,
    limitations: [
      'El hebreo bíblico NO emplea casos griegos (nominativo, genitivo, dativo, acusativo, vocativo).',
      'En el corpus hgib, `l` almacena la forma superficial vocalizada; la identificación léxica/raíz se apoya en Strong y forma consonántica.',
      'No existe corpus de árboles sintácticos anotados para AT hebreo (BHSA/ETCBC).'
    ]
  };
}
