/**
 * Persistencia estrictamente LOCAL (localStorage) del progreso de estudio y práctica.
 * Sin cuentas, sin servidor, sin red externa.
 */
const STORAGE_KEY = 'bip-ext-learning-progress-v1';

function createEmptyState() {
  return {
    version: 1,
    completedExercises: {}, // { [exerciseId]: { chosen, correct, attempts, verseId, language } }
    visitedVerses: [],      // últimos 100 verseId estudiados
    reviewedConcepts: {}    // { [conceptId]: true }
  };
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  } catch {
    return null;
  }
  return null;
}

export function loadLearningProgress() {
  const storage = getStorage();
  if (!storage) return createEmptyState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyState();
    return {
      version: 1,
      completedExercises: parsed.completedExercises && typeof parsed.completedExercises === 'object' ? parsed.completedExercises : {},
      visitedVerses: Array.isArray(parsed.visitedVerses) ? parsed.visitedVerses : [],
      reviewedConcepts: parsed.reviewedConcepts && typeof parsed.reviewedConcepts === 'object' ? parsed.reviewedConcepts : {}
    };
  } catch {
    return createEmptyState();
  }
}

function saveLearningProgress(state) {
  const storage = getStorage();
  if (!storage) return state;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Cuota agotada o almacenamiento bloqueado: no romper la experiencia.
  }
  return state;
}

export function recordExerciseAttempt({ exerciseId, verseId, language, chosen, correctAnswer }) {
  const state = loadLearningProgress();
  const prev = state.completedExercises[exerciseId] || { attempts: 0 };
  state.completedExercises[exerciseId] = {
    chosen,
    correct: chosen === correctAnswer,
    attempts: prev.attempts + 1,
    verseId,
    language
  };
  return saveLearningProgress(state);
}

export function markVerseStudied(verseId) {
  if (!verseId) return loadLearningProgress();
  const state = loadLearningProgress();
  const filtered = state.visitedVerses.filter((v) => v !== verseId);
  filtered.unshift(verseId);
  state.visitedVerses = filtered.slice(0, 100);
  return saveLearningProgress(state);
}

export function markConceptReviewed(conceptId) {
  if (!conceptId) return loadLearningProgress();
  const state = loadLearningProgress();
  state.reviewedConcepts[conceptId] = true;
  return saveLearningProgress(state);
}

export function resetLearningProgress() {
  return saveLearningProgress(createEmptyState());
}

export function getLearningSummary(state = loadLearningProgress()) {
  const entries = Object.values(state.completedExercises || {});
  const totalAttempted = entries.length;
  const totalCorrect = entries.filter((e) => e.correct).length;
  return {
    totalAttempted,
    totalCorrect,
    accuracyPercent: totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0,
    visitedVersesCount: (state.visitedVerses || []).length,
    reviewedConceptsCount: Object.keys(state.reviewedConcepts || {}).length
  };
}
