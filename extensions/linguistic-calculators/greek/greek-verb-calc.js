/**
 * Calculadora 2 (Griego Koiné): Analizador especializado de formas verbales.
 * Incluye verbos finitos, participios e infinitivos. Distingue estrictamente
 * morfología (tiempo/aspecto/voz/modo) de interpretación temporal o doctrinal.
 */
import { transliterateGreek } from '../core/transliteration.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

function guessGreekEndingNote(form, w) {
  const clean = String(form || '').replace(/[·.,;¶[\]()ʼ'"«»]/g, '');
  if (!clean) return 'sin desinencia visible';
  if (w.mood === 'infinitive') {
    if (clean.endsWith('ειν')) return 'terminación -ειν (típica de infinitivo presente/futuro activo)';
    if (clean.endsWith('σαι') || clean.endsWith('αι')) return 'terminación -(σ)αι (típica de infinitivo aoristo activo o medio/pasivo en -σθαι)';
    if (clean.endsWith('σθαι')) return 'terminación -σθαι (típica de infinitivo medio/pasivo)';
    if (clean.endsWith('ναι')) return 'terminación -ναι (típica de infinitivo perfecto activo, aoristo pasivo o verbos en -μι)';
  }
  if (w.mood === 'indicativo' && w.voice === 'activa') {
    if (clean.endsWith('ω') || clean.endsWith('μι')) return 'desinencia -ω / -μι (1.ª singular presente/futuro)';
    if (clean.endsWith('ει')) return 'desinencia -ει (3.ª singular presente/futuro activo)';
    if (clean.endsWith('εν') || clean.endsWith('ε')) return 'desinencia -ε(ν) (3.ª singular imperfecto/aoristo/perfecto activo)';
    if (clean.endsWith('ουσιν') || clean.endsWith('ουσι')) return 'desinencia -ουσι(ν) (3.ª plural presente/futuro activo)';
    if (clean.endsWith('αν')) return 'desinencia -αν (3.ª plural aoristo 1.º / perfecto)';
  }
  if (clean.endsWith('ται')) return 'desinencia primaria -ται (3.ª singular media/pasiva)';
  if (clean.endsWith('νται')) return 'desinencia primaria -νται (3.ª plural media/pasiva)';
  if (clean.endsWith('το')) return 'desinencia secundaria -το (3.ª singular media/pasiva)';
  if (clean.endsWith('ντο')) return 'desinencia secundaria -ντο (3.ª plural media/pasiva)';
  if (w.pos === 'participle') {
    return 'morfema participial declinable (combina rasgos verbales de tiempo/voz con caso, género y número)';
  }
  return 'terminación propia de su conjugación (verificar código morfológico del corpus)';
}

function buildAspectCaveat(tense, mood) {
  if (!tense) return 'Sin tema temporal codificado en el corpus.';
  if (mood && mood !== 'indicativo') {
    return `En modo ${mood} (fuera del indicativo), el «${tense}» codifica principalmente aspecto (cómo se presenta la acción), NO tiempo cronológico absoluto.`;
  }
  if (tense === 'aoristo') {
    return 'El aoristo presenta la acción de forma global o perfectiva; por sí solo no prueba que ocurra una sola vez ni que sea irreversible.';
  }
  if (tense === 'presente') {
    return 'El presente tiene aspecto imperfectivo (proceso, costumbre o presentación en curso); en narrativa puede usarse como «presente histórico».';
  }
  if (tense === 'imperfecto') {
    return 'El imperfecto combina aspecto imperfectivo con referencia pasada en indicativo (acción continua, repetida o de trasfondo).';
  }
  if (tense === 'perfecto') {
    return 'El perfecto tiene aspecto estativo: enfoca un estado resultante, aunque su alcance concreto depende del léxico del verbo y del contexto.';
  }
  if (tense === 'futuro') {
    return 'El futuro suele indicar expectativa o proyección posterior; no codifica un aspecto tan marcado como presente/aoristo.';
  }
  return 'Verifica la relación entre tiempo morfológico, léxico verbal (Aktionsart) y discurso contextual.';
}

export function calculateGreekVerbs(expertReport) {
  const verbs = (expertReport?.wordAnalyses || []).filter(
    (w) => w.pos === 'verb' || w.pos === 'participle' || w.pos === 'infinitive'
  );
  const clauses = expertReport?.clauses || [];

  const items = verbs.map((v) => {
    const clause = clauses.find((c) => (c.wordIds || []).includes(v.id)) || null;
    const isMainVerb = clause?.mainVerbId === v.id;
    const endingNote = guessGreekEndingNote(v.original, v);
    const aspectCaveat = buildAspectCaveat(v.tense, v.mood);
    const possibleAnalyses = (v.alternatives || []).map((a) => `${a.label}: ${a.options.join(' / ')}`);

    return {
      id: v.id,
      position: v.position,
      original: v.original,
      transliteration: transliterateGreek(v.original),
      lemma: v.lemma || '—',
      glossEs: v.glossEs || '—',
      strongsId: v.strongsId && v.strongsId !== 'sin dato' ? v.strongsId : null,
      morphCode: v.morphCode || null,
      kind: v.pos === 'participle' ? 'participio' : v.pos === 'infinitive' ? 'infinitivo' : 'verbo finito',
      tense: v.tense,
      aspect: v.aspect,
      voice: v.voice,
      mood: v.mood,
      person: v.person,
      number: v.number,
      case: v.case || null,
      gender: v.gender || null,
      verbClass: v.verbClass,
      isCopulativeLemma: Boolean(v.isCopulativeLemma),
      isVoiceAmbiguous: Boolean(v.isVoiceAmbiguous),
      endingNote,
      aspectCaveat,
      clauseContext: clause ? {
        clauseId: clause.id,
        type: clause.type,
        isMainVerb,
        label: clause.label
      } : null,
      possibleAnalyses: possibleAnalyses.length ? possibleAnalyses : ['Análisis morfológico único en etiqueta del corpus; el matiz temporal/aspectual exacto depende del contexto.'],
      contextualDisambiguation: v.isVoiceAmbiguous
        ? 'Busca un complemento agente (ὑπό + genitivo) o comprueba si el verbo suele usarse con sentido medio o pasivo en el libro.'
        : v.pos === 'participle'
          ? 'Revisa si lleva artículo (atributivo o sustantivado) o si es anartro (circunstancial: temporal, causal, modal o concesivo).'
          : 'Contrasta el verbo con conjunciones cercanas, adverbios temporales y el tipo de cláusula.',
      provenance: 'ANOTACION_MORFOLOGICA',
      explanation: createLayeredBlock({
        simple: `«${v.original}» («${v.glossEs}») es un ${v.pos === 'participle' ? 'participio (verbo con forma de adjetivo)' : v.pos === 'infinitive' ? 'infinitivo (verbo en forma básica)' : 'verbo conjugado'}${v.tense ? ` en ${v.tense}` : ''}. ${isMainVerb ? 'Actúa como núcleo de su cláusula.' : ''}`,
        intermediate: `Lema: ${v.lemma}. ${v.tense || '—'} · Aspecto: ${v.aspect || '—'} · Voz: ${v.voice || '—'} · Modo: ${v.mood || '—'}${v.person ? ` · ${v.person}.ª ${v.number || ''}` : ''}. ${endingNote}. ${aspectCaveat}`,
        technical: `Código ${v.morphCode || '—'} (${v.source}). Clase: ${v.verbClass || 'regular/no especificada'}. Cláusula: ${clause?.id || '—'} (${clause?.type || '—'}), núcleo=${isMainVerb}. ${aspectCaveat}`
      })
    };
  });

  return {
    calculatorId: 'calc_2_verbs_greek',
    language: 'greek',
    verseId: expertReport?.verseId || 'unknown',
    totalVerbalForms: items.length,
    finiteCount: items.filter((i) => i.kind === 'verbo finito').length,
    participleCount: items.filter((i) => i.kind === 'participio').length,
    infinitiveCount: items.filter((i) => i.kind === 'infinitivo').length,
    items,
    limitations: [
      'La explicación de desinencias es una guía morfológica general sobre la forma superficial, no un analizador derivativo exhaustivo de raíces proto-griegas.',
      'Morfología y significado temporal/contextual se mantienen explícitamente separados.'
    ]
  };
}
