/**
 * Motor comparativo de contexto inmediato (versículo anterior/posterior, reutilización
 * léxica y diferencias de estructura clausal) entre un pasaje origen y sus paralelos.
 * 100 % local, determinístico, reproducible y doctrinalmente neutral.
 */
import { getNeighborVerses, normalizeTokenForLanguage } from './extension-adapter.js';
import { buildMorphToken } from './grammar-pattern-search.js';

function tokenizeNormalizedLemmas(words, language) {
  const lemmas = new Set();
  const strongs = new Set();
  const posCounts = {};
  for (const w of words || []) {
    const tok = buildMorphToken(w, language);
    const normLemma = normalizeTokenForLanguage(tok.lemma || w.lemma || w.greekForm || '', language);
    if (normLemma && normLemma.length > 1) lemmas.add(normLemma);
    if (tok.strongsId && tok.strongsId !== 'sin dato') strongs.add(tok.strongsId);
    const p = tok.pos || 'unknown';
    posCounts[p] = (posCounts[p] || 0) + 1;
  }
  return { lemmas, strongs, posCounts };
}

function summarizeClauseProfile(words, language) {
  const tokens = (words || []).map((w) => buildMorphToken(w, language));
  let finiteVerbs = 0;
  let participles = 0;
  let infinitives = 0;
  let nominals = 0;
  let prepositions = 0;
  let conjunctions = 0;
  let questions = 0;
  let hasCopulative = false;
  let hasDirObjMarker = false;
  let hasWayyiqtol = false;
  let hasConstruct = false;

  for (const t of tokens) {
    if (language === 'hebrew') {
      if (t.pos === 'verb') {
        if (t.conjugation === 'participio') participles++;
        else if (t.conjugation === 'infinitivo constructo' || t.conjugation === 'infinitivo absoluto') infinitives++;
        else finiteVerbs++;
        if (t.conjugation === 'wayyiqtol') hasWayyiqtol = true;
      }
      if (t.pos === 'dir_obj_marker') hasDirObjMarker = true;
      if (t.state === 'constructo') hasConstruct = true;
    } else {
      if (t.isFiniteVerb) finiteVerbs++;
      if (t.pos === 'participle') participles++;
      if (t.pos === 'infinitive') infinitives++;
      if (t.isCopulativeLemma) hasCopulative = true;
    }
    if (t.pos === 'noun' || t.pos === 'pronoun' || t.pos === 'adjective') nominals++;
    if (t.pos === 'preposition') prepositions++;
    if (t.pos === 'conjunction') conjunctions++;
    if (/[;?]/.test(String(t.original || ''))) questions++;
  }

  let discourseHint = 'Declarativa o descriptiva (inferencia superficial)';
  if (questions > 0) discourseHint = 'Posible interrogativa (puntuación presente en el corpus)';
  else if (language === 'hebrew' && hasWayyiqtol) discourseHint = 'Secuencia narrativa con wayyiqtol';
  else if (finiteVerbs === 0 && nominals >= 2) discourseHint = 'Cláusula nominal / encabezamiento sin verbo finito explícito';
  else if (finiteVerbs >= 2 && conjunctions >= 1) discourseHint = 'Oración compuesta con múltiples cláusulas';

  return {
    tokenCount: tokens.length,
    finiteVerbs,
    participles,
    infinitives,
    nominals,
    prepositions,
    conjunctions,
    hasCopulative,
    hasDirObjMarker,
    hasWayyiqtol,
    hasConstruct,
    discourseHint
  };
}

/**
 * Construye el resumen contextual de un único versículo usando sus vecinos reales del libro.
 */
export function buildVerseContextSnapshot({ book, chapterKey, verseKey, words, radius = 1 }) {
  const language = book?.testament === 'HEB' ? 'hebrew' : 'greek';
  const neighbors = book ? getNeighborVerses(book, chapterKey, verseKey, radius) : { prev: [], next: [] };
  const targetLex = tokenizeNormalizedLemmas(words, language);

  const neighborLexWords = [
    ...neighbors.prev.flatMap((n) => n.words || []),
    ...neighbors.next.flatMap((n) => n.words || [])
  ];
  const neighborLex = tokenizeNormalizedLemmas(neighborLexWords, language);

  const localLexicalContinuity = [...targetLex.lemmas].filter((l) => neighborLex.lemmas.has(l)).sort();
  const profile = summarizeClauseProfile(words, language);

  return {
    id: `ctx:${book?.id || 'unk'}:${chapterKey}:${verseKey}`,
    ref: `${book?.nameEs || book?.id || 'Pasaje'} ${chapterKey}:${verseKey}`,
    bookId: book?.id || 'unknown',
    chapterKey: String(chapterKey),
    verseKey: String(verseKey),
    language,
    profile,
    prev: neighbors.prev.map((n) => ({ ref: n.ref, chapterKey: String(n.chapterKey), verseKey: String(n.verseKey), text: n.text })),
    next: neighbors.next.map((n) => ({ ref: n.ref, chapterKey: String(n.chapterKey), verseKey: String(n.verseKey), text: n.text })),
    localLexicalContinuity,
    lemmas: [...targetLex.lemmas].sort(),
    strongs: [...targetLex.strongs].sort()
  };
}

/**
 * Compara el contexto inmediato de un versículo origen contra un versículo paralelo
 * (y opcionalmente calcula el mismo análisis sobre una lista de paralelos).
 */
export function compareVerseContexts(sourceContext, targetContext) {
  if (!sourceContext || !targetContext) {
    return { valid: false, reason: 'Se requieren dos instantáneas de contexto para comparar.' };
  }

  const sameLanguage = sourceContext.language === targetContext.language;
  const srcLemmas = new Set(sourceContext.lemmas || []);
  const tgtLemmas = new Set(targetContext.lemmas || []);
  const sharedLemmas = [...srcLemmas].filter((l) => tgtLemmas.has(l)).sort();

  const srcStrongs = new Set(sourceContext.strongs || []);
  const tgtStrongs = new Set(targetContext.strongs || []);
  const sharedStrongs = [...srcStrongs].filter((s) => tgtStrongs.has(s)).sort();

  const pA = sourceContext.profile;
  const pB = targetContext.profile;
  const structuralDiffs = [];

  if (pA.discourseHint !== pB.discourseHint) {
    structuralDiffs.push(`Perfil discursivo distinto: "${pA.discourseHint}" vs. "${pB.discourseHint}".`);
  }
  if (Math.abs(pA.finiteVerbs - pB.finiteVerbs) > 0) {
    structuralDiffs.push(`Verbos finitos: ${pA.finiteVerbs} vs. ${pB.finiteVerbs}.`);
  }
  if (Math.abs(pA.participles - pB.participles) > 0) {
    structuralDiffs.push(`Participios: ${pA.participles} vs. ${pB.participles}.`);
  }
  if (Math.abs(pA.prepositions - pB.prepositions) > 0) {
    structuralDiffs.push(`Preposiciones: ${pA.prepositions} vs. ${pB.prepositions}.`);
  }
  if (sourceContext.language === 'hebrew' && targetContext.language === 'hebrew') {
    if (pA.hasWayyiqtol !== pB.hasWayyiqtol) {
      structuralDiffs.push('Presencia asimétrica de secuencia narrativa wayyiqtol.');
    }
    if (pA.hasDirObjMarker !== pB.hasDirObjMarker) {
      structuralDiffs.push('Presencia asimétrica del marcador de objeto definido אֵת.');
    }
    if (pA.hasConstruct !== pB.hasConstruct) {
      structuralDiffs.push('Presencia asimétrica de cadena en estado constructo.');
    }
  } else if (sourceContext.language === 'greek' && targetContext.language === 'greek') {
    if (pA.hasCopulative !== pB.hasCopulative) {
      structuralDiffs.push('Presencia asimétrica de verbo copulativo (εἰμί / γίγνομαι / ὑπάρχω).');
    }
  }

  return {
    valid: true,
    id: `ctxcmp:${sourceContext.id}=>${targetContext.id}`,
    sameLanguage,
    sameBook: sourceContext.bookId === targetContext.bookId,
    sourceRef: sourceContext.ref,
    targetRef: targetContext.ref,
    sourceProfile: pA,
    targetProfile: pB,
    sourceNeighbors: { prev: sourceContext.prev, next: sourceContext.next },
    targetNeighbors: { prev: targetContext.prev, next: targetContext.next },
    sharedLemmas,
    sharedStrongs,
    lexicalContinuitySource: sourceContext.localLexicalContinuity || [],
    lexicalContinuityTarget: targetContext.localLexicalContinuity || [],
    structuralDifferences: structuralDiffs,
    limitations: [
      'La comparación contextual se basa únicamente en el entorno inmediato (versículos adyacentes) y etiquetas del corpus local.',
      'Una semejanza gramatical o léxica NO implica automáticamente identidad de sentido ni equivalencia doctrinal.',
      'No incluye análisis pragmático externo, historia de la recepción ni árboles sintácticos de corpus ausentes (AT hebreo / LXX).'
    ]
  };
}
