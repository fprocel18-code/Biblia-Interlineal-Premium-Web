/**
 * Calculadora 2 (Hebreo Bíblico): Analizador especializado de formas verbales.
 * Examina raíz/Strong, 7 binyanim, conjugación (qatal, yiqtol, wayyiqtol, weqatal,
 * infinitivos, participios), PGN, prefijos y sufijos pronominales.
 */
import { lookupStrongDictEntry } from '../core/calculator-adapter.js';
import { transliterateHebrew } from '../core/transliteration.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

const BINYAN_GUIDE = {
  Qal: 'Patrón simple y activo (acción básica del verbo).',
  Niphal: 'Patrón simple pasivo o reflexivo (a veces incoativo).',
  Piel: 'Patrón intensivo, factitivo o denominativo (no siempre implica «intensidad» literal).',
  Pual: 'Patrón pasivo correspondiente al Piel.',
  Hiphil: 'Patrón causativo activo («hacer que alguien haga…»).',
  Hophal: 'Patrón causativo pasivo.',
  Hithpael: 'Patrón reflexivo, recíproco o iterativo.'
};

const CONJUGATION_GUIDE = {
  qatal: 'Conjugación sufijada (perfecto): suele expresar evento completado o estado; en discurso directo/poesía puede cubrir otros tiempos.',
  yiqtol: 'Conjugación prefijada (imperfecto): suele expresar acción no completada, habitual, futura o modal.',
  wayyiqtol: 'Vav consecutiva + imperfecto: secuencia vertebral de la narrativa clásica hebrea.',
  weqatal: 'Vav + perfecto: frecuente en instrucciones, leyes, profecía y secuencias futuras.',
  imperativo: 'Orden, ruego o instrucción directa (2.ª persona).',
  'infinitivo constructo': 'Nombre verbal subordinado; suele combinarse con preposiciones (בְּ, לְ, כְּ) o sufijos.',
  'infinitivo absoluto': 'Forma no conjugada independiente; antepuesta a un verbo de la misma raíz suele reforzar/enfatizar la acción.',
  participio: 'Forma verbal adjetival/nominal; expresa acción continua, característica o sujeto que realiza la acción.',
  'participio pasivo': 'Participio Qal pasivo que suele describir un estado resultante.'
};

export function calculateHebrewVerbs(expertReport, { strongDict = null } = {}) {
  const verbs = (expertReport?.wordAnalyses || []).filter((w) => w.pos === 'verb');
  const clauses = expertReport?.clauses || [];

  const items = verbs.map((v) => {
    const strongEntry = strongDict ? lookupStrongDictEntry(strongDict, v.strongsId) : null;
    const clause = clauses.find((c) => (c.wordIds || []).includes(v.id)) || null;
    const isMainVerb = clause?.mainVerbId === v.id;
    const binyanInfo = BINYAN_GUIDE[v.binyan] || 'Binyan no especificado en la etiqueta hgib.';
    const conjInfo = CONJUGATION_GUIDE[v.conjugation] || 'Conjugación no especificada; revisa el código hgib.';
    const possibleAnalyses = (v.alternatives || []).map((a) => `${a.label}: ${a.options.join(' / ')}`);

    return {
      id: v.id,
      position: v.position,
      original: v.original,
      consonantal: v.consonantal || '',
      transliteration: transliterateHebrew(v.withoutCantillation || v.original),
      rootOrStrong: strongEntry?.lexicalForm || v.consonantalLemma || '—',
      strongsId: v.strongsId && v.strongsId !== 'sin dato' ? v.strongsId : null,
      glossEs: v.glossEs || '—',
      morphCode: v.morphCode || null,
      binyan: v.binyan || null,
      binyanGuide: binyanInfo,
      conjugation: v.conjugation || null,
      conjugationGuide: conjInfo,
      volitive: v.volitive || null,
      person: v.person || null,
      gender: v.gender || null,
      number: v.number || null,
      suffixPronoun: v.suffixPronoun ? `${v.suffixPronounEs || v.suffixPronoun} (${v.suffixPronoun})` : null,
      isInseparablePrefix: Boolean(v.isInseparablePrefix),
      clauseContext: clause ? {
        clauseId: clause.id,
        type: clause.type,
        isMainVerb,
        label: clause.label
      } : null,
      possibleAnalyses: possibleAnalyses.length ? possibleAnalyses : ['Etiqueta única en hgib; el valor temporal o discursivo exacto se confirma con el género literario y las cláusulas vecinas.'],
      contextualNote: 'En hebreo bíblico no debe traducirse mecánicamente qatal=pasado o yiqtol=futuro sin comprobar si el pasaje es narrativa, discurso directo o poesía.',
      provenance: 'ANOTACION_MORFOLOGICA',
      explanation: createLayeredBlock({
        simple: `«${v.original}» («${v.glossEs}») es un verbo hebreo${v.binyan ? ` del grupo ${v.binyan}` : ''}${v.conjugation ? ` en forma ${v.conjugation}` : ''}. ${conjInfo}`,
        intermediate: `Binyan ${v.binyan || '—'}: ${binyanInfo} Conjugación ${v.conjugation || '—'}: ${conjInfo}${v.person ? ` (${v.person}.ª ${v.gender || ''} ${v.number || ''})` : ''}${v.suffixPronoun ? ` + sufijo ${v.suffixPronounEs || v.suffixPronoun}` : ''}.`,
        technical: `Código hgib: ${v.morphCode || '—'} · Strong: ${v.strongsId || '—'} · Consonantes: ${v.consonantal || '—'} · Cláusula: ${clause?.id || '—'} (${clause?.type || '—'}), núcleo=${isMainVerb}.`
      })
    };
  });

  return {
    calculatorId: 'calc_2_verbs_hebrew',
    language: 'hebrew',
    verseId: expertReport?.verseId || 'unknown',
    totalVerbalForms: items.length,
    wayyiqtolCount: items.filter((i) => i.conjugation === 'wayyiqtol').length,
    qatalCount: items.filter((i) => i.conjugation === 'qatal').length,
    yiqtolCount: items.filter((i) => i.conjugation === 'yiqtol').length,
    nonFiniteCount: items.filter((i) => ['participio', 'participio pasivo', 'infinitivo constructo', 'infinitivo absoluto'].includes(i.conjugation)).length,
    items,
    limitations: [
      'La relación exacta de un binyan (p. ej. Piel o Hiphil) puede ser léxico-convencional y no predecible de manera mecánica.',
      'El corpus hgib no incluye árboles sintácticos ni segmentación derivativa explícita de afijos consonánticos internos.'
    ]
  };
}
