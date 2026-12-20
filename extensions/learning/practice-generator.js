/**
 * Generador determinístico de ejercicios contextuales a partir de los datos reales
 * del versículo activo.
 * - Solo genera preguntas cuando existe evidencia verificable en el corpus.
 * - Nunca inventa formas, paradigmas ni distractores engañosos fuera de categoría.
 * - No usa Math.random(): el orden y los IDs son 100 % reproducibles.
 */
import { buildMorphToken, BUILTIN_PATTERNS } from '../engine/grammar-pattern-search.js';

const GREEK_CASES = ['nominativo', 'genitivo', 'dativo', 'acusativo', 'vocativo'];
const GREEK_TENSES = ['presente', 'imperfecto', 'aoristo', 'futuro', 'perfecto', 'pluscuamperfecto'];
const HEBREW_BINYANIM = ['Qal', 'Nifal', 'Piel', 'Pual', 'Hifil', 'Hofal', 'Hitpael'];
const HEBREW_STATES = ['absoluto', 'constructo'];

function rotatePick(pool, correctValue, seed, count = 4) {
  const unique = [...new Set(pool.filter(Boolean))];
  const others = unique.filter((v) => v !== correctValue);
  if (others.length < 1) return [correctValue];
  const chosen = [correctValue];
  let idx = seed % others.length;
  let guard = 0;
  while (chosen.length < Math.min(count, unique.length) && guard < others.length * 2) {
    const candidate = others[(idx + guard) % others.length];
    if (!chosen.includes(candidate)) chosen.push(candidate);
    guard++;
  }
  // Orden alfabético determinístico para no revelar la respuesta por posición
  return chosen.sort((a, b) => a.localeCompare(b, 'es'));
}

/**
 * Genera hasta `maxExercises` ejercicios contextuales reales para un versículo.
 */
export function generateVerseExercises({ words = [], language = 'greek', verseId = 'unknown', constructions = [], maxExercises = 5 }) {
  if (!Array.isArray(words) || words.length === 0) return [];
  const tokens = words.map((w) => buildMorphToken(w, language));
  const exercises = [];

  if (language === 'greek') {
    // 1. Identificar caso griego de un sustantivo/adjetivo/pronombre real
    const casedToken = tokens.find((t) => (t.pos === 'noun' || t.pos === 'adjective') && GREEK_CASES.includes(t.case));
    if (casedToken) {
      const options = rotatePick(GREEK_CASES, casedToken.case, casedToken.position + verseId.length, 4);
      exercises.push({
        id: `ex:${verseId}:gr_case:${casedToken.position}`,
        verseId,
        language: 'greek',
        kind: 'CASO_GRIEGO',
        prompt: `En este versículo, ¿qué caso gramatical tiene la forma «${casedToken.original}»?`,
        options,
        correctAnswer: casedToken.case,
        explanation: `En la anotación morfológica del corpus local (${casedToken.morphCode || 'sin código'}), «${casedToken.original}» (lema ${casedToken.lemma || '—'}) está etiquetado en caso ${casedToken.case}.`,
        evidence: {
          layer: 'ANOTACION_MORFOLOGICA',
          token: casedToken.original,
          morphCode: casedToken.morphCode || '—',
          position: casedToken.position
        }
      });
    }

    // 2. Identificar tiempo verbal griego
    const verbToken = tokens.find((t) => (t.pos === 'verb' || t.pos === 'participle' || t.pos === 'infinitive') && GREEK_TENSES.includes(t.tense));
    if (verbToken) {
      const options = rotatePick(GREEK_TENSES, verbToken.tense, verbToken.position * 3 + 1, 4);
      exercises.push({
        id: `ex:${verseId}:gr_tense:${verbToken.position}`,
        verseId,
        language: 'greek',
        kind: 'TIEMPO_GRIEGO',
        prompt: `Según la morfología del versículo, ¿en qué tiempo está la forma verbal «${verbToken.original}»?`,
        options,
        correctAnswer: verbToken.tense,
        explanation: `La forma «${verbToken.original}» (código ${verbToken.morphCode || '—'}) pertenece al tema temporal de ${verbToken.tense}${verbToken.voice ? `, voz ${verbToken.voice}` : ''}${verbToken.mood ? `, modo ${verbToken.mood}` : ''}. Recuerda que en griego koiné el tiempo verbal comunica sobre todo aspecto, no solo tiempo cronológico.`,
        evidence: {
          layer: 'ANOTACION_MORFOLOGICA',
          token: verbToken.original,
          morphCode: verbToken.morphCode || '—',
          position: verbToken.position
        }
      });
    }

    // 3. Identificar qué palabra es una preposición o artículo real
    const fnToken = tokens.find((t) => t.pos === 'preposition');
    if (fnToken) {
      const distractorTokens = tokens.filter((t) => t.pos !== 'preposition' && t.original !== fnToken.original).slice(0, 3).map((t) => t.original);
      if (distractorTokens.length >= 2) {
        const options = [...new Set([fnToken.original, ...distractorTokens])].sort((a, b) => a.localeCompare(b));
        exercises.push({
          id: `ex:${verseId}:gr_prep:${fnToken.position}`,
          verseId,
          language: 'greek',
          kind: 'IDENTIFICAR_PREPOSICION',
          prompt: '¿Cuál de las siguientes palabras de este versículo funciona como preposición?',
          options,
          correctAnswer: fnToken.original,
          explanation: `«${fnToken.original}» (lema ${fnToken.lemma || '—'}) está anotada como preposición y rige el caso del término nominal siguiente en el sintagma preposicional.`,
          evidence: {
            layer: 'ANOTACION_MORFOLOGICA',
            token: fnToken.original,
            morphCode: fnToken.morphCode || '—',
            position: fnToken.position
          }
        });
      }
    }
  } else {
    // HEBREO BÍBLICO — categorías propias, NUNCA casos griegos
    // 1. Identificar binyan verbal
    const hebVerb = tokens.find((t) => t.pos === 'verb' && t.binyan && HEBREW_BINYANIM.some((b) => b.toLowerCase() === String(t.binyan).toLowerCase()));
    if (hebVerb) {
      const canonical = HEBREW_BINYANIM.find((b) => b.toLowerCase() === String(hebVerb.binyan).toLowerCase()) || hebVerb.binyan;
      const options = rotatePick(HEBREW_BINYANIM, canonical, hebVerb.position + verseId.length, 4);
      exercises.push({
        id: `ex:${verseId}:heb_binyan:${hebVerb.position}`,
        verseId,
        language: 'hebrew',
        kind: 'BINYAN_HEBREO',
        prompt: `En este versículo hebreo, ¿a qué binyan (patrón verbal) pertenece «${hebVerb.original}»?`,
        options,
        correctAnswer: canonical,
        explanation: `Según la etiqueta morfológica hgib (${hebVerb.morphCode || 'sin código'}), «${hebVerb.original}» se analiza en el binyan ${canonical}${hebVerb.conjugation ? `, conjugación ${hebVerb.conjugation}` : ''}.`,
        evidence: {
          layer: 'ANOTACION_MORFOLOGICA',
          token: hebVerb.original,
          morphCode: hebVerb.morphCode || '—',
          position: hebVerb.position
        }
      });
    }

    // 2. Identificar estado absoluto vs constructo
    const stateNoun = tokens.find((t) => t.pos === 'noun' && HEBREW_STATES.includes(t.state));
    if (stateNoun) {
      exercises.push({
        id: `ex:${verseId}:heb_state:${stateNoun.position}`,
        verseId,
        language: 'hebrew',
        kind: 'ESTADO_HEBREO',
        prompt: `En la morfología del sustantivo hebreo «${stateNoun.original}», ¿cuál es su estado?`,
        options: ['absoluto', 'constructo'],
        correctAnswer: stateNoun.state,
        explanation: stateNoun.state === 'constructo'
          ? `«${stateNoun.original}» (${stateNoun.morphCode || '—'}) está en estado constructo (סְמִיכוּת), por lo que depende prosódica y sintácticamente del término que lo sigue.`
          : `«${stateNoun.original}» (${stateNoun.morphCode || '—'}) está en estado absoluto, forma independiente que no inicia una cadena constructa.`,
        evidence: {
          layer: 'ANOTACION_MORFOLOGICA',
          token: stateNoun.original,
          morphCode: stateNoun.morphCode || '—',
          position: stateNoun.position
        }
      });
    }

    // 3. Reconocer marcador de objeto directo definido אֵת
    const etToken = tokens.find((t) => t.pos === 'dir_obj_marker');
    if (etToken) {
      const distractors = tokens.filter((t) => t.pos !== 'dir_obj_marker' && t.original !== etToken.original).slice(0, 3).map((t) => t.original);
      if (distractors.length >= 2) {
        const options = [...new Set([etToken.original, ...distractors])].sort((a, b) => a.localeCompare(b));
        exercises.push({
          id: `ex:${verseId}:heb_et:${etToken.position}`,
          verseId,
          language: 'hebrew',
          kind: 'MARCADOR_ET',
          prompt: '¿Cuál de estas formas hebreas actúa como marcador de objeto directo definido (DirObjM)?',
          options,
          correctAnswer: etToken.original,
          explanation: `«${etToken.original}» (${etToken.morphCode || '—'}) señala habitualmente que el sintagma nominal siguiente es el objeto directo definido de un verbo transitivo y no suele traducirse literalmente al español.`,
          evidence: {
            layer: 'ANOTACION_MORFOLOGICA',
            token: etToken.original,
            morphCode: etToken.morphCode || '—',
            position: etToken.position
          }
        });
      }
    }
  }

  // 4. Pregunta sobre construcción estructural detectada en el propio versículo (ambos idiomas)
  const matchingBuiltins = BUILTIN_PATTERNS.filter((p) => p.language === language && p.matcher(tokens).length > 0);
  if (matchingBuiltins.length > 0) {
    const correctPattern = matchingBuiltins[0];
    const otherLabels = BUILTIN_PATTERNS
      .filter((p) => p.language === language && !matchingBuiltins.some((m) => m.id === p.id))
      .map((p) => p.label);
    if (otherLabels.length >= 2) {
      const options = rotatePick(otherLabels, correctPattern.label, verseId.length + matchingBuiltins.length, 3);
      exercises.push({
        id: `ex:${verseId}:pattern:${correctPattern.id}`,
        verseId,
        language,
        kind: 'CONSTRUCCION_DETECTADA',
        prompt: '¿Cuál de las siguientes construcciones estructurales está presente en este versículo?',
        options,
        correctAnswer: correctPattern.label,
        explanation: `El buscador determinístico identificó el patrón «${correctPattern.label}»: ${correctPattern.description}`,
        evidence: {
          layer: 'INFERENCIA',
          patternId: correctPattern.id,
          constructionsCount: constructions.length
        }
      });
    }
  }

  return exercises.slice(0, maxExercises);
}
