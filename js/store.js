import {
  loadCatalog,
  loadBatch1,
  loadTbesgAll,
  loadNtGlossMap,
  loadLemmaIndex,
  loadHebrewLemmaIndex,
  loadGrammarRules,
  loadBook,
  getOrBuildBookOccurrences,
  loadMaculaBookAnnotations,
  matchMaculaForVerse,
  loadWordConcordance,
  lookupTegmc,
  fetchParallelVerseVersions
} from './data-loader.js';
import {
  getCorpusGroupForSelection,
  resolveVerseAiExplanation,
  loadBookAiExplanations,
  requestAiVerseExplanation
} from './ai-explanations.js';
import {
  ensureStrongsLoaded,
  getStrongsStatus,
  getGreekMaps,
  lookupStrong
} from './strongs-repo.js';
import {
  buildVerseWordDataList,
  stripGreekDiacritics
} from './ccat-parser.js';
import {
  buildWordMorphDetail
} from './syntax-analyzer.js';
import { showToast } from './utils.js';

const THEME_STORAGE_KEY = 'bip-theme';
const NOTES_STORAGE_KEY = 'bip-study-notes-v1';
const LEGACY_NOTES_KEY = 'bip-notes';

const subscribers = new Set();
let bookLoadSeq = 0;
let wordSelectSeq = 0;
let parallelLoadSeq = 0;

function readInitialDarkMode() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function normalizeNoteTags(tags) {
  const list = Array.isArray(tags)
    ? tags
    : String(tags || '').split(',');
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const clean = String(raw || '').trim().slice(0, 40);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 20) break;
    }
  }
  return out;
}

function makeUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readInitialNotes() {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return sortNotes(parsed);
    }
    const legacy = localStorage.getItem(LEGACY_NOTES_KEY);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (Array.isArray(parsedLegacy) && parsedLegacy.length) {
        const now = Date.now();
        const migrated = parsedLegacy.map((n) => ({
          id: n.id || makeUuid(),
          title: String(n.title || n.ref || 'Nota de estudio').slice(0, 200),
          content: String(n.content || n.text || '').slice(0, 10000),
          bookId: String(n.bookId || 'lxx_gen').slice(0, 64),
          verseRef: String(n.verseRef || n.ref || '').slice(0, 64),
          tags: normalizeNoteTags(n.tags || []),
          createdAtMillis: Number(n.createdAtMillis) || now,
          updatedAtMillis: Number(n.updatedAtMillis) || now
        })).filter((n) => n.content);
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(migrated));
        return sortNotes(migrated);
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function sortNotes(list) {
  return [...list].sort((a, b) =>
    (b.updatedAtMillis || 0) - (a.updatedAtMillis || 0) ||
    (b.createdAtMillis || 0) - (a.createdAtMillis || 0)
  );
}

function persistNotes(notes) {
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // ignore quota errors
  }
}

export const state = {
  activeTab: 'home', // 'home' | 'interlinear' | 'search' | 'notes'
  darkMode: readInitialDarkMode(),

  // Home Drill-Down
  homeFilterQuery: '',
  homeChosenBookId: null,
  homeChosenChapterKey: null,
  homeBrowseBook: null,
  homeLoadingBook: false,

  // Interlinear & Corpus
  interlinearMode: 'BATCH1', // 'BATCH1' | 'CORPUS'
  activeBookId: 'lxx_gen',
  activeChapterKey: '1',
  activeVerseKey: '1',
  otTextEdition: 'LXX', // 'LXX' | 'HEBREW'
  ntTextFilterMode: 'HGIB', // 'NA28' | 'TR' | 'TAGNT' | 'HGIB'
  testamentFilter: 'ALL', // 'ALL' | 'LXX' | 'NT'
  verseReturnStack: [], // Stack of origin verse snapshots for "Regresar" navigation

  // Interlinear UI Toggles
  showTranslit: true,
  showGloss: true,
  showMorph: true,
  showOptionsPanel: false,
  showParallelVersions: true,
  parallelVersionsFilter: '',
  expandedBatchNotes: { 1: true },
  expandedBatchParallel: { 1: true },
  expandedBatchAi: { 1: true },
  showAiExplanation: true,
  parallelVerseState: { key: null, loading: false, error: null, versions: [] },
  batchParallelStates: {},

  // AI Grammatical Explanations (default persisted + IndexedDB + batch queue)
  aiExplanationsByBook: {},
  aiLoadingBooks: {},
  aiGeneratingKeys: {},
  aiVerseErrorByKey: {},
  aiBatchJob: {
    status: 'idle', // 'idle' | 'running' | 'paused' | 'done' | 'error' | 'cancelled'
    scope: null, // 'CHAPTER' | 'BOOK' | 'NT' | 'AT'
    scopeLabel: '',
    total: 0,
    completed: 0,
    generated: 0,
    skipped: 0,
    failed: 0,
    currentRef: '',
    lastError: null
  },

  // Data Collections
  catalog: [],
  batch1: null,
  activeBook: null,
  activeCorpusWords: [],
  loadingBook: true,
  tbesgAll: null,
  ntGlossMap: null,
  lemmaIndex: null,
  hebrewLemmaIndex: null,
  corpusError: null,

  // Selected Word & Inspector
  selectedWord: null,
  selectedVerseRef: 'Gn 1:1 (1:1)',
  showInspectorSheet: false,
  inspectorHiddenOnDesktop: false,
  activeWordMacula: null,
  activeWordMorphDetail: null,
  activeWordLemmaConcordance: null,
  activeWordConcordance: null,
  loadingConcordance: false,
  resolvedOpenStrongsKey: null,
  resolvedOpenStrongsEntry: null,
  openStrongsStatus: getStrongsStatus(),

  // Grammar Library & Glossary
  showGrammarSheet: false,
  grammarSheetTab: 0, // 0: Reglas, 1: Glosario
  grammarSearchQuery: '',
  grammarCategory: 'Todas',
  glossarySearchQuery: '',
  glossaryCategory: 'Todas',
  selectedGrammarRuleId: null,
  grammarRules: [],

  // Search Screen State
  searchScope: 'GLOBAL', // 'GLOBAL' | 'BOOK' | 'STRONG'
  globalCorpusLang: 'GREEK', // 'GREEK' | 'HEBREW'
  searchQuery: '',
  bookSearchMode: 'LEMMA', // 'LEMMA' | 'FORM' | 'MORPH'

  // Notes Screen State
  studyNotes: readInitialNotes(),
  notesSearchQuery: '',
  notesSelectedTag: null
};

let activeMaculaBook = { bookId: null, map: new Map() };
let activeMaculaVerseMap = new Map();

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function notify() {
  for (const fn of subscribers) {
    try {
      fn(state);
    } catch (err) {
      console.error('Error in subscriber:', err);
    }
  }
}

export function setState(patch) {
  Object.assign(state, patch);
  notify();
}

export function getBookMeta(bookId) {
  return state.catalog.find((b) => b.id === bookId) || null;
}

export function setActiveTab(tab) {
  state.activeTab = tab;
  if (tab === 'search') {
    ensureSearchIndexesLoaded();
  }
  notify();
}

export function toggleDarkMode() {
  state.darkMode = !state.darkMode;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, state.darkMode ? 'dark' : 'light');
  } catch {
    // ignore
  }
  notify();
}

export function setOtEdition(edition) {
  if (state.otTextEdition === edition) return;
  state.otTextEdition = edition;
  if (edition === 'HEBREW' && state.interlinearMode === 'BATCH1') {
    state.interlinearMode = 'CORPUS';
  }
  if (state.activeBookId.startsWith('lxx_')) {
    loadBookById(state.activeBookId, {
      chapterKey: state.activeChapterKey,
      verseKey: state.activeVerseKey
    });
  }
  if (state.homeChosenBookId && state.homeChosenBookId.startsWith('lxx_')) {
    loadHomeBrowseBook(state.homeChosenBookId);
  }
  notify();
}

export function setNtFilterMode(mode) {
  if (state.ntTextFilterMode === mode) return;
  state.ntTextFilterMode = mode;
  if (state.activeBookId.startsWith('nt_')) {
    loadBookById(state.activeBookId, {
      chapterKey: state.activeChapterKey,
      verseKey: state.activeVerseKey
    });
  }
  if (state.homeChosenBookId && state.homeChosenBookId.startsWith('nt_')) {
    loadHomeBrowseBook(state.homeChosenBookId);
  }
  notify();
}

export function setInterlinearMode(mode) {
  state.interlinearMode = mode;
  if (mode === 'BATCH1' && state.otTextEdition === 'HEBREW') {
    state.otTextEdition = 'LXX';
  }
  if (mode === 'BATCH1' && state.batch1?.verses?.length) {
    const v1 = state.batch1.verses[0];
    if (v1?.words?.[0]) {
      selectWord(v1.words[0], v1.refDisplay, v1.words, false);
      return;
    }
  } else if (mode === 'CORPUS' && state.activeCorpusWords?.length) {
    selectWord(state.activeCorpusWords[0], computeActiveVerseDisplayRef(), state.activeCorpusWords, false);
    return;
  }
  notify();
}

export async function loadHomeBrowseBook(bookId) {
  const meta = getBookMeta(bookId);
  const expectedTestament = meta?.testament === 'LXX' && state.otTextEdition === 'HEBREW'
    ? 'HEB'
    : meta?.testament;
  if (
    state.activeBook &&
    state.activeBook.id === bookId &&
    state.activeBook.testament === expectedTestament
  ) {
    state.homeBrowseBook = state.activeBook;
    state.homeLoadingBook = false;
    notify();
    return state.activeBook;
  }
  state.homeLoadingBook = true;
  notify();
  try {
    const book = await loadBook(bookId, state.ntTextFilterMode, state.otTextEdition);
    if (state.homeChosenBookId === bookId) {
      state.homeBrowseBook = book;
      state.homeLoadingBook = false;
      notify();
    }
    return book;
  } catch (err) {
    state.homeLoadingBook = false;
    state.corpusError = `Error cargando ${bookId}: ${err.message}`;
    notify();
    return null;
  }
}

export function computeActiveVerseDisplayRef(book = state.activeBook, chKey = state.activeChapterKey, vKey = state.activeVerseKey) {
  if (!book) return '';
  const ch = (book.chapters || []).find((c) => c.c === chKey) || book.chapters?.[0];
  const vs = (ch?.vs || []).find((v) => v.v === vKey) || ch?.vs?.[0];
  if (!vs) return '';
  const primaryRef = vs.sp && vs.sp.length ? vs.sp : `${ch?.c || chKey}:${vs.v}`;
  const lxxSuffix = vs.gr && vs.gr !== primaryRef ? ` (LXX ${vs.gr})` : '';
  return `${book.nameEs} ${primaryRef}${lxxSuffix}`;
}

function getVerseWordsList(book, chapterKey, verseKey) {
  if (!book || !book.chapters?.length) return { chapterKey, verseKey, words: [] };
  const ch = book.chapters.find((c) => c.c === chapterKey) || book.chapters[0];
  const vs = (ch.vs || []).find((v) => v.v === verseKey) || ch.vs?.[0];
  if (!vs) return { chapterKey: ch.c, verseKey, words: [] };

  const occ = getOrBuildBookOccurrences(book);
  const { greekStrongGlosses, greekLemmaToStrongs } = getGreekMaps();
  const words = buildVerseWordDataList({
    verse: vs,
    book,
    chapterKey: ch.c,
    verseKey: vs.v,
    tbesgAll: state.tbesgAll,
    occurrenceIndex: occ,
    ntGlossMap: state.ntGlossMap,
    greekStrongGlosses,
    greekLemmaToStrongs
  });
  return { chapterKey: ch.c, verseKey: vs.v, words };
}

export async function loadBookById(bookId, jumpTarget = null) {
  const seq = ++bookLoadSeq;
  state.activeBookId = bookId;
  state.loadingBook = true;
  state.corpusError = null;
  notify();

  try {
    const book = await loadBook(bookId, state.ntTextFilterMode, state.otTextEdition);
    if (seq !== bookLoadSeq) return;

    let macMap = new Map();
    if (book.testament === 'NT') {
      if (activeMaculaBook.bookId === bookId) {
        macMap = activeMaculaBook.map;
      } else {
        macMap = await loadMaculaBookAnnotations(bookId);
        if (seq !== bookLoadSeq) return;
        activeMaculaBook = { bookId, map: macMap };
      }
    } else {
      activeMaculaBook = { bookId: null, map: new Map() };
    }

    const reqCh = jumpTarget?.chapterKey || book.chapters?.[0]?.c || '1';
    const reqV = jumpTarget?.verseKey || '1';
    const built = getVerseWordsList(book, reqCh, reqV);

    state.activeBook = book;
    state.activeChapterKey = built.chapterKey;
    state.activeVerseKey = built.verseKey;
    state.activeCorpusWords = built.words;
    state.loadingBook = false;

    activeMaculaVerseMap = book.testament === 'NT'
      ? matchMaculaForVerse(macMap, built.chapterKey, built.verseKey, built.words)
      : new Map();

    if (built.words.length) {
      const firstWord = built.words[0];
      const refStr = computeActiveVerseDisplayRef(book, built.chapterKey, built.verseKey);
      loadParallelVersionsForActiveVerse(book, built.chapterKey, built.verseKey);
      ensureBookAiExplanationsLoaded(book.id).catch(() => {});
      await selectWord(firstWord, refStr, built.words, false);
    } else {
      state.selectedWord = null;
      loadParallelVersionsForActiveVerse(book, built.chapterKey, built.verseKey);
      ensureBookAiExplanationsLoaded(book.id).catch(() => {});
      notify();
    }
  } catch (err) {
    if (seq !== bookLoadSeq) return;
    state.loadingBook = false;
    state.corpusError = `Error cargando ${bookId}: ${err.message}`;
    notify();
  }
}

export async function loadParallelVersionsForActiveVerse(
  book = state.activeBook,
  chKey = state.activeChapterKey,
  vKey = state.activeVerseKey
) {
  if (!book || !book.chapters?.length) return;
  const ch = book.chapters.find((c) => c.c === chKey) || book.chapters[0];
  const vs = (ch?.vs || []).find((v) => v.v === vKey) || ch?.vs?.[0];
  if (!ch || !vs) return;

  const sp = vs.sp ? String(vs.sp) : '';
  const reqKey = `${book.id}|${ch.c}|${vs.v}|${sp}`;
  const seq = ++parallelLoadSeq;

  state.parallelVerseState = { key: reqKey, loading: true, error: null, versions: [] };
  notify();

  try {
    const data = await fetchParallelVerseVersions(book.id, ch.c, vs.v, sp);
    if (seq !== parallelLoadSeq) return;
    state.parallelVerseState = {
      key: reqKey,
      loading: false,
      error: null,
      versions: data?.versions || []
    };
    notify();
  } catch (err) {
    if (seq !== parallelLoadSeq) return;
    state.parallelVerseState = {
      key: reqKey,
      loading: false,
      error: err?.message || 'No se pudieron cargar las versiones paralelas.',
      versions: []
    };
    notify();
  }
}

export async function loadBatch1ParallelForVerse(verseGreekNum) {
  const vNum = String(verseGreekNum || '').trim();
  if (!vNum) return;
  const current = state.batchParallelStates[vNum];
  if (current && (current.loading || current.versions?.length)) return;

  state.batchParallelStates = {
    ...state.batchParallelStates,
    [vNum]: { loading: true, error: null, versions: [] }
  };
  notify();

  try {
    const data = await fetchParallelVerseVersions('lxx_gen', '1', vNum, `1:${vNum}`);
    state.batchParallelStates = {
      ...state.batchParallelStates,
      [vNum]: { loading: false, error: null, versions: data?.versions || [] }
    };
    notify();
  } catch (err) {
    state.batchParallelStates = {
      ...state.batchParallelStates,
      [vNum]: { loading: false, error: err?.message || 'Error al cargar versiones.', versions: [] }
    };
    notify();
  }
}

export function navigateInBook(chapterKey, verseKey) {
  const book = state.activeBook;
  if (!book) return;
  const built = getVerseWordsList(book, chapterKey, verseKey);
  state.activeChapterKey = built.chapterKey;
  state.activeVerseKey = built.verseKey;
  state.activeCorpusWords = built.words;

  activeMaculaVerseMap = book.testament === 'NT'
    ? matchMaculaForVerse(activeMaculaBook.map, built.chapterKey, built.verseKey, built.words)
    : new Map();

  const refStr = computeActiveVerseDisplayRef(book, built.chapterKey, built.verseKey);
  loadParallelVersionsForActiveVerse(book, built.chapterKey, built.verseKey);
  if (!state.aiExplanationsByBook[book.id]) {
    ensureBookAiExplanationsLoaded(book.id).catch(() => {});
  }
  if (built.words.length) {
    selectWord(built.words[0], refStr, built.words, false);
  } else {
    notify();
  }
}

export function jumpToBookVerse(bookId, chapterKey = '1', verseKey = '1') {
  state.activeTab = 'interlinear';
  state.interlinearMode = 'CORPUS';
  if (state.activeBook?.id === bookId) {
    const expectedTestament = bookId.startsWith('lxx_') && state.otTextEdition === 'HEBREW'
      ? 'HEB'
      : bookId.startsWith('lxx_') ? 'LXX' : 'NT';
    if (state.activeBook.testament === expectedTestament) {
      navigateInBook(chapterKey, verseKey);
      return;
    }
  }
  loadBookById(bookId, { chapterKey, verseKey });
}

export function pushVerseReturnPoint(snapshot) {
  if (!snapshot || !snapshot.bookId) return;
  const normalized = {
    bookId: String(snapshot.bookId),
    chapterKey: String(snapshot.chapterKey || '1'),
    verseKey: String(snapshot.verseKey || '1'),
    interlinearMode: snapshot.interlinearMode === 'BATCH1' ? 'BATCH1' : 'CORPUS',
    otTextEdition: snapshot.otTextEdition === 'HEBREW' ? 'HEBREW' : 'LXX',
    ntTextFilterMode: snapshot.ntTextFilterMode || state.ntTextFilterMode || 'HGIB',
    refLabel: String(snapshot.refLabel || `${snapshot.bookId} ${snapshot.chapterKey}:${snapshot.verseKey}`),
    reason: snapshot.reason || 'parallel'
  };
  const top = state.verseReturnStack[state.verseReturnStack.length - 1];
  if (
    top &&
    top.bookId === normalized.bookId &&
    top.chapterKey === normalized.chapterKey &&
    top.verseKey === normalized.verseKey &&
    top.interlinearMode === normalized.interlinearMode &&
    top.otTextEdition === normalized.otTextEdition &&
    top.ntTextFilterMode === normalized.ntTextFilterMode
  ) {
    return;
  }
  state.verseReturnStack = [...state.verseReturnStack, normalized].slice(-20);
}

export function returnToPreviousVerse({ toOrigin = false } = {}) {
  if (!state.verseReturnStack.length) return false;
  const target = toOrigin
    ? state.verseReturnStack[0]
    : state.verseReturnStack[state.verseReturnStack.length - 1];
  state.verseReturnStack = toOrigin
    ? []
    : state.verseReturnStack.slice(0, -1);

  state.activeTab = 'interlinear';
  state.otTextEdition = target.otTextEdition || state.otTextEdition;
  state.ntTextFilterMode = target.ntTextFilterMode || state.ntTextFilterMode;
  state.interlinearMode = target.interlinearMode || 'CORPUS';

  if (target.interlinearMode === 'BATCH1') {
    state.activeBookId = target.bookId || 'lxx_gen';
    state.activeChapterKey = target.chapterKey || '1';
    state.activeVerseKey = target.verseKey || '1';
    notify();
    return target;
  }

  const expectedTestament = target.bookId.startsWith('lxx_')
    ? (state.otTextEdition === 'HEBREW' ? 'HEB' : 'LXX')
    : 'NT';
  if (state.activeBook?.id === target.bookId && state.activeBook.testament === expectedTestament) {
    navigateInBook(target.chapterKey, target.verseKey);
  } else {
    loadBookById(target.bookId, { chapterKey: target.chapterKey, verseKey: target.verseKey });
  }
  return target;
}

export function clearVerseReturnStack() {
  if (!state.verseReturnStack.length) return;
  state.verseReturnStack = [];
  notify();
}

export function jumpFromRefString(refString) {
  const text = String(refString || '');
  const parenMatch = /\((?:LXX\s+)?(Prolog|\d+):([0-9]+[a-z]?)\)/.exec(text);
  const directMatch = /(Prolog|\d+):([0-9]+[a-z]?)/.exec(text);
  const match = parenMatch || directMatch;
  if (!match) return false;
  const chKey = match[1];
  const vKey = match[2];
  state.interlinearMode = 'CORPUS';
  state.showInspectorSheet = false;
  navigateInBook(chKey, vKey);
  return true;
}

export async function selectWord(word, verseRefDisplay = '', _verseWordsContext = null, openSheetOnCompact = true) {
  if (!word) return;
  const seq = ++wordSelectSeq;

  const isBatch1Word = state.interlinearMode === 'BATCH1' && state.batch1?.verses?.some(
    (v) => v.words?.some((w) => w.id === word.id)
  );

  const normalizedWord = {
    ...word,
    corpusSource: word.corpusSource || (state.activeBookId.startsWith('nt_') ? 'NT' : 'LXX')
  };

  state.selectedWord = normalizedWord;
  if (verseRefDisplay) state.selectedVerseRef = verseRefDisplay;
  state.inspectorHiddenOnDesktop = false;
  if (openSheetOnCompact && window.innerWidth < 840) {
    state.showInspectorSheet = true;
  }

  state.activeWordMacula = !isBatch1Word && state.interlinearMode !== 'BATCH1'
    ? (activeMaculaVerseMap.get(normalizedWord.id) || null)
    : null;
  state.activeWordMorphDetail = buildWordMorphDetail(normalizedWord, null);

  // Synchronous lemma concordance lookup if already loaded
  state.activeWordLemmaConcordance = findLemmaConcordanceEntry(normalizedWord);
  state.activeWordConcordance = null;
  state.loadingConcordance = true;
  state.resolvedOpenStrongsKey = null;
  state.resolvedOpenStrongsEntry = null;
  notify();

  // Asynchronous enrichments in parallel: Strongs, Whole-Bible Concordance, TEGMC
  const targetWordId = normalizedWord.id;
  const isHeb = normalizedWord.corpusSource === 'HEB';

  const tasks = [];

  // 1. TEGMC enrichment for Greek
  if (!isHeb && normalizedWord.morphCode) {
    tasks.push(
      lookupTegmc(normalizedWord.morphCode).then((tegmc) => {
        if (seq === wordSelectSeq && state.selectedWord?.id === targetWordId && tegmc) {
          state.activeWordMorphDetail = buildWordMorphDetail(normalizedWord, tegmc);
          notify();
        }
      }).catch(() => {})
    );
  }

  // 2. Integrated Strong Dictionary (Greek & Hebrew)
  tasks.push(
    lookupStrong(normalizedWord.strongsId, normalizedWord.lemma, isHeb).then((entry) => {
      if (seq === wordSelectSeq && state.selectedWord?.id === targetWordId) {
        state.resolvedOpenStrongsKey = targetWordId;
        state.resolvedOpenStrongsEntry = entry;
        state.openStrongsStatus = getStrongsStatus();
        notify();
      }
    }).catch(() => {
      if (seq === wordSelectSeq) {
        state.openStrongsStatus = getStrongsStatus();
        notify();
      }
    })
  );

  // 3. Whole-Bible Concordance (Greek & Hebrew shards)
  tasks.push(
    loadWordConcordance(normalizedWord, state.catalog).then((report) => {
      if (seq === wordSelectSeq && state.selectedWord?.id === targetWordId) {
        state.activeWordConcordance = report;
        state.loadingConcordance = false;
        notify();
      }
    }).catch(() => {
      if (seq === wordSelectSeq && state.selectedWord?.id === targetWordId) {
        state.loadingConcordance = false;
        notify();
      }
    })
  );

  await Promise.allSettled(tasks);
}

function findLemmaConcordanceEntry(word) {
  if (!state.lemmaIndex || !word || word.corpusSource === 'HEB') return null;
  const norm = stripGreekDiacritics(word.lemma);
  const strongMatch = word.strongsId && word.strongsId !== 'sin dato'
    ? state.lemmaIndex.find((e) => e.s === word.strongsId)
    : null;
  return (
    strongMatch ||
    state.lemmaIndex.find((e) => e.l === word.lemma) ||
    state.lemmaIndex.find((e) => stripGreekDiacritics(e.l) === norm) ||
    null
  );
}

export async function ensureSearchIndexesLoaded() {
  try {
    const [li, hi] = await Promise.all([
      state.lemmaIndex ? Promise.resolve(state.lemmaIndex) : loadLemmaIndex().catch(() => null),
      state.hebrewLemmaIndex ? Promise.resolve(state.hebrewLemmaIndex) : loadHebrewLemmaIndex().catch(() => null)
    ]);
    let changed = false;
    if (li && !state.lemmaIndex) {
      state.lemmaIndex = li;
      changed = true;
    }
    if (hi && !state.hebrewLemmaIndex) {
      state.hebrewLemmaIndex = hi;
      changed = true;
    }
    if (changed) notify();
  } catch {
    // ignore
  }
}

export function openLemmaInBookSearch(lemmaQuery, bookId = state.activeBookId) {
  state.searchScope = 'BOOK';
  state.bookSearchMode = 'LEMMA';
  state.searchQuery = lemmaQuery;
  state.showInspectorSheet = false;
  state.activeTab = 'search';
  if (bookId && bookId !== state.activeBookId) {
    loadBookById(bookId);
  }
  notify();
}

export function openGrammarLibrary(tab = 0) {
  state.showGrammarSheet = true;
  state.grammarSheetTab = tab;
  notify();
}

export function closeGrammarLibrary() {
  state.showGrammarSheet = false;
  notify();
}

// Study Notes CRUD + Backup Export/Import (Android-compatible JSON format)
export function addStudyNote({ title, content, bookId, verseRef, tags }) {
  const cleanTitle = String(title || '').trim().slice(0, 200);
  const cleanContent = String(content || '').trim().slice(0, 10000);
  if (!cleanTitle || !cleanContent) {
    throw new Error('El título y el contenido de la nota no pueden estar vacíos.');
  }
  const now = Date.now();
  const note = {
    id: makeUuid(),
    title: cleanTitle,
    content: cleanContent,
    bookId: String(bookId || 'lxx_gen').trim().slice(0, 64),
    verseRef: String(verseRef || '').trim().slice(0, 64),
    tags: normalizeNoteTags(tags),
    createdAtMillis: now,
    updatedAtMillis: now
  };
  state.studyNotes = sortNotes([note, ...state.studyNotes]);
  persistNotes(state.studyNotes);
  notify();
  return note;
}

export function updateStudyNote(noteId, { title, content, bookId, verseRef, tags }) {
  const cleanTitle = String(title || '').trim().slice(0, 200);
  const cleanContent = String(content || '').trim().slice(0, 10000);
  if (!cleanTitle || !cleanContent) {
    throw new Error('El título y el contenido de la nota no pueden estar vacíos.');
  }
  const now = Date.now();
  state.studyNotes = sortNotes(
    state.studyNotes.map((n) =>
      n.id === noteId
        ? {
            ...n,
            title: cleanTitle,
            content: cleanContent,
            bookId: String(bookId || 'lxx_gen').trim().slice(0, 64),
            verseRef: String(verseRef || '').trim().slice(0, 64),
            tags: normalizeNoteTags(tags),
            updatedAtMillis: now
          }
        : n
    )
  );
  persistNotes(state.studyNotes);
  notify();
}

export function deleteStudyNote(noteId) {
  state.studyNotes = state.studyNotes.filter((n) => n.id !== noteId);
  persistNotes(state.studyNotes);
  notify();
}

export function formatNotesBackupJson() {
  const notes = state.studyNotes;
  return JSON.stringify(
    {
      app: 'Biblia Interlineal Premium',
      formatVersion: 1,
      exportedAtMillis: Date.now(),
      notesCount: notes.length,
      notes
    },
    null,
    2
  );
}

export function parseNotesBackupJson(rawJson) {
  const parsed = JSON.parse(rawJson);
  const list = Array.isArray(parsed)
    ? parsed
    : (Array.isArray(parsed?.notes) ? parsed.notes : null);
  if (!list) {
    throw new Error('El archivo no contiene una estructura válida de notas.');
  }
  const now = Date.now();
  const valid = list
    .map((item) => {
      const cleanTitle = String(item?.title || '').trim().slice(0, 200);
      const cleanContent = String(item?.content || '').trim().slice(0, 10000);
      if (!cleanTitle && !cleanContent) return null;
      const created = Number(item?.createdAtMillis) > 0 ? Number(item.createdAtMillis) : now;
      const updated = Number(item?.updatedAtMillis) > 0 ? Number(item.updatedAtMillis) : created;
      return {
        id: String(item?.id || '').trim() || makeUuid(),
        title: cleanTitle || 'Nota sin título',
        content: cleanContent || cleanTitle,
        bookId: String(item?.bookId || 'lxx_gen').trim().slice(0, 64),
        verseRef: String(item?.verseRef || '').trim().slice(0, 64),
        tags: normalizeNoteTags(item?.tags || []),
        createdAtMillis: created,
        updatedAtMillis: updated
      };
    })
    .filter(Boolean);
  if (!valid.length) {
    throw new Error('El archivo no contiene notas válidas para restaurar.');
  }
  return valid;
}

export function importNotesBackup(parsedNotes, mode = 'MERGE') {
  if (mode === 'REPLACE') {
    state.studyNotes = sortNotes(parsedNotes);
  } else {
    const byId = new Map(state.studyNotes.map((n) => [n.id, n]));
    for (const item of parsedNotes) {
      byId.set(item.id, item);
    }
    state.studyNotes = sortNotes([...byId.values()]);
  }
  persistNotes(state.studyNotes);
  notify();
  return {
    importedCount: parsedNotes.length,
    totalAfterImport: state.studyNotes.length
  };
}

export function retryStrongsLoad() {
  ensureStrongsLoaded()
    .then((status) => {
      state.openStrongsStatus = status;
      if (state.selectedWord) {
        selectWord(state.selectedWord, state.selectedVerseRef, null, false);
      } else {
        notify();
      }
    })
    .catch(() => {
      state.openStrongsStatus = getStrongsStatus();
      notify();
    });
}

export async function initializeApp() {
  // Restore exact verse when deep-linked via URL query params
  let returnTarget = null;
  if (typeof window !== 'undefined' && window.location?.search) {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'interlinear' && params.get('book')) {
        returnTarget = {
          bookId: params.get('book'),
          chapterKey: params.get('ch') || '1',
          verseKey: params.get('v') || '1',
          otEd: params.get('otEd') === 'HEBREW' ? 'HEBREW' : 'LXX',
          ntMode: params.get('ntMode') || '',
          mode: params.get('mode') === 'BATCH1' ? 'BATCH1' : 'CORPUS'
        };
        state.activeTab = 'interlinear';
        state.interlinearMode = returnTarget.mode;
        state.activeBookId = returnTarget.bookId;
        state.activeChapterKey = returnTarget.chapterKey;
        state.activeVerseKey = returnTarget.verseKey;
        state.otTextEdition = returnTarget.otEd;
        if (returnTarget.ntMode) state.ntTextFilterMode = returnTarget.ntMode;
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // ignore URL parsing errors
    }
  }

  // Phase 1: load critical catalog and Batch 1 immediately so Home + Batch 1 work without waiting
  try {
    const [catalog, batch1] = await Promise.all([
      loadCatalog(),
      loadBatch1()
    ]);
    state.catalog = catalog;
    state.batch1 = batch1;
    loadBatch1ParallelForVerse(1);
    ensureBookAiExplanationsLoaded('lxx_gen').catch(() => {});
    if (state.interlinearMode === 'BATCH1' && batch1?.verses?.[0]?.words?.[0]) {
      const targetV = returnTarget?.mode === 'BATCH1'
        ? (batch1.verses.find((x) => String(x.verseGreek) === String(returnTarget.verseKey)) || batch1.verses[0])
        : batch1.verses[0];
      await selectWord(targetV.words[0], targetV.refDisplay, targetV.words, false);
      if (returnTarget?.mode === 'BATCH1' && typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(() => {
          document.querySelector(`[data-batch-verse="${returnTarget.verseKey}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    } else {
      notify();
    }
  } catch (err) {
    state.corpusError = `No se pudieron cargar los datos bíblicos locales: ${err.message}`;
    notify();
  }

  // Phase 2: Background preload dictionaries, gloss maps, grammar rules, and Genesis corpus
  try {
    const [tbesg, ntGloss, grammarRules] = await Promise.all([
      loadTbesgAll().catch(() => null),
      loadNtGlossMap().catch(() => null),
      loadGrammarRules().catch(() => [])
    ]);
    if (tbesg) state.tbesgAll = tbesg;
    if (ntGloss) state.ntGlossMap = ntGloss;
    if (grammarRules?.length) state.grammarRules = grammarRules;
    notify();
  } catch {
    // non-fatal
  }

  // Phase 3: Index Greek & Hebrew Strong dictionaries and active book silently
  ensureStrongsLoaded()
    .then((status) => {
      state.openStrongsStatus = status;
      if (state.selectedWord) {
        selectWord(state.selectedWord, state.selectedVerseRef, null, false);
      } else {
        notify();
      }
    })
    .catch(() => {
      state.openStrongsStatus = getStrongsStatus();
      notify();
    });

  // Load initial/returned book so Corpus mode & target verse are ready immediately
  loadBookById(state.activeBookId, { chapterKey: state.activeChapterKey, verseKey: state.activeVerseKey })
    .catch(() => {});

  // Defer lemma index slightly so initial UI remains silky smooth
  setTimeout(() => {
    ensureSearchIndexesLoaded();
  }, 500);
}

// ============================================================================
// AI Grammatical Explanations: Default Book Loading, Single Verse & Batch Queue
// ============================================================================

const aiBookLoadInFlight = new Map();
const aiBatchControl = {
  active: false,
  paused: false,
  cancelled: false,
  abortController: null,
  resumeResolver: null
};

export function makeAiVerseBusyKey(bookId, corpusGroup, chapterKey, verseKey) {
  return `${bookId}|${corpusGroup}|${chapterKey}|${verseKey}`;
}

export function getAiExplanationForVerse({
  bookId,
  chapterKey,
  verseKey,
  otEdition = state.otTextEdition
}) {
  const entries = state.aiExplanationsByBook[bookId];
  if (!entries) return null;
  const corpusGroup = getCorpusGroupForSelection(bookId, otEdition);
  return resolveVerseAiExplanation(entries, { chapterKey, verseKey, corpusGroup });
}

export async function ensureBookAiExplanationsLoaded(bookId, { forceRefresh = false } = {}) {
  const cleanBook = String(bookId || '').trim();
  if (!cleanBook) return {};
  if (!forceRefresh && state.aiExplanationsByBook[cleanBook]) {
    return state.aiExplanationsByBook[cleanBook];
  }
  if (!forceRefresh && aiBookLoadInFlight.has(cleanBook)) {
    return aiBookLoadInFlight.get(cleanBook);
  }

  state.aiLoadingBooks = { ...state.aiLoadingBooks, [cleanBook]: true };
  notify();

  const p = loadBookAiExplanations(cleanBook)
    .then((entries) => {
      state.aiExplanationsByBook = {
        ...state.aiExplanationsByBook,
        [cleanBook]: entries
      };
      const nextLoading = { ...state.aiLoadingBooks };
      delete nextLoading[cleanBook];
      state.aiLoadingBooks = nextLoading;
      aiBookLoadInFlight.delete(cleanBook);
      notify();
      return entries;
    })
    .catch(() => {
      const nextLoading = { ...state.aiLoadingBooks };
      delete nextLoading[cleanBook];
      state.aiLoadingBooks = nextLoading;
      aiBookLoadInFlight.delete(cleanBook);
      notify();
      return {};
    });

  aiBookLoadInFlight.set(cleanBook, p);
  return p;
}

export async function generateSingleVerseAiExplanation({
  bookId,
  chapterKey,
  verseKey,
  otEdition = state.otTextEdition,
  ntMode = state.ntTextFilterMode,
  force = false
}) {
  const corpusGroup = getCorpusGroupForSelection(bookId, otEdition);
  const busyKey = makeAiVerseBusyKey(bookId, corpusGroup, chapterKey, verseKey);
  if (state.aiGeneratingKeys[busyKey]) return null;

  state.aiGeneratingKeys = { ...state.aiGeneratingKeys, [busyKey]: true };
  const prevErrs = { ...state.aiVerseErrorByKey };
  delete prevErrs[busyKey];
  state.aiVerseErrorByKey = prevErrs;
  notify();

  try {
    const res = await requestAiVerseExplanation({
      bookId,
      chapterKey,
      verseKey,
      otEdition,
      ntMode,
      force
    });
    const bookMap = { ...(state.aiExplanationsByBook[bookId] || {}), [res.key]: res.entry };
    state.aiExplanationsByBook = { ...state.aiExplanationsByBook, [bookId]: bookMap };
    const nextGen = { ...state.aiGeneratingKeys };
    delete nextGen[busyKey];
    state.aiGeneratingKeys = nextGen;
    notify();
    showToast(res.cached ? 'Explicación cargada del historial' : 'Explicación gramatical generada y guardada');
    return res.entry;
  } catch (err) {
    const nextGen = { ...state.aiGeneratingKeys };
    delete nextGen[busyKey];
    state.aiGeneratingKeys = nextGen;
    state.aiVerseErrorByKey = {
      ...state.aiVerseErrorByKey,
      [busyKey]: err?.message || 'No se pudo generar la explicación.'
    };
    notify();
    return null;
  }
}

export function pauseAiBatchGeneration() {
  if (!aiBatchControl.active || aiBatchControl.paused) return;
  aiBatchControl.paused = true;
  state.aiBatchJob = { ...state.aiBatchJob, status: 'paused' };
  notify();
}

export function resumeAiBatchGeneration() {
  if (!aiBatchControl.active || !aiBatchControl.paused) return;
  aiBatchControl.paused = false;
  state.aiBatchJob = { ...state.aiBatchJob, status: 'running' };
  if (aiBatchControl.resumeResolver) {
    const fn = aiBatchControl.resumeResolver;
    aiBatchControl.resumeResolver = null;
    fn();
  }
  notify();
}

export function cancelAiBatchGeneration() {
  if (!aiBatchControl.active) return;
  aiBatchControl.cancelled = true;
  aiBatchControl.paused = false;
  try {
    aiBatchControl.abortController?.abort();
  } catch {
    // ignore
  }
  if (aiBatchControl.resumeResolver) {
    const fn = aiBatchControl.resumeResolver;
    aiBatchControl.resumeResolver = null;
    fn();
  }
  state.aiBatchJob = { ...state.aiBatchJob, status: 'cancelled' };
  notify();
}

async function waitIfBatchPaused() {
  while (aiBatchControl.paused && !aiBatchControl.cancelled) {
    await new Promise((resolve) => {
      aiBatchControl.resumeResolver = resolve;
    });
  }
}

function isFatalAiBatchError(msg) {
  const lower = String(msg || '').toLowerCase();
  return (
    lower.includes('gemini_api_key') ||
    lower.includes('servidor de ia') ||
    lower.includes('no hay conexión con el servidor')
  );
}

export async function startAiBatchGeneration(scope) {
  if (aiBatchControl.active) {
    showToast('Ya hay una generación masiva en curso');
    return;
  }
  if (!state.catalog?.length) {
    showToast('Catálogo bíblico aún cargando…');
    return;
  }

  const isBatch1 = state.interlinearMode === 'BATCH1';
  const currentBookId = isBatch1 ? 'lxx_gen' : state.activeBookId;
  const currentChapterKey = isBatch1 ? '1' : state.activeChapterKey;
  const effectiveOtEd = isBatch1 ? 'LXX' : state.otTextEdition;
  const effectiveNtMode = state.ntTextFilterMode || 'HGIB';

  let targetBooks = [];
  let scopeLabel = '';
  let estimatedTotal = 0;

  if (scope === 'CHAPTER') {
    const meta = getBookMeta(currentBookId);
    if (!meta) return;
    const book = await loadBook(currentBookId, effectiveNtMode, effectiveOtEd);
    const ch = (book.chapters || []).find((c) => String(c.c) === String(currentChapterKey)) || book.chapters?.[0];
    if (!ch) return;
    targetBooks = [{ meta, book, onlyChapterKey: ch.c }];
    estimatedTotal = (ch.vs || []).length;
    scopeLabel = `${meta.nameEs} · Capítulo ${ch.c === 'Prolog' ? 'Prólogo' : ch.c}`;
  } else if (scope === 'BOOK') {
    const meta = getBookMeta(currentBookId);
    if (!meta) return;
    const book = await loadBook(currentBookId, effectiveNtMode, effectiveOtEd);
    targetBooks = [{ meta, book, onlyChapterKey: null }];
    estimatedTotal = (book.chapters || []).reduce((acc, c) => acc + (c.vs || []).length, 0);
    scopeLabel = `Libro completo: ${meta.nameEs}`;
  } else if (scope === 'NT') {
    const ntList = state.catalog.filter((b) => b.testament === 'NT');
    targetBooks = ntList.map((meta) => ({ meta, book: null, onlyChapterKey: null }));
    estimatedTotal = ntList.reduce((acc, b) => acc + (Number(b.versesCount) || 0), 0);
    scopeLabel = 'Todo el Nuevo Testamento (27 libros)';
  } else if (scope === 'AT') {
    const otList = state.catalog.filter((b) => b.testament === 'LXX');
    targetBooks = otList.map((meta) => ({ meta, book: null, onlyChapterKey: null }));
    estimatedTotal = otList.reduce((acc, b) => acc + (Number(b.versesCount) || 0), 0);
    scopeLabel = `Todo el Antiguo Testamento (${effectiveOtEd === 'HEBREW' ? 'Hebreo TM' : 'Septuaginta LXX'})`;
  } else {
    return;
  }

  aiBatchControl.active = true;
  aiBatchControl.paused = false;
  aiBatchControl.cancelled = false;
  aiBatchControl.abortController = new AbortController();

  state.aiBatchJob = {
    status: 'running',
    scope,
    scopeLabel,
    total: estimatedTotal,
    completed: 0,
    generated: 0,
    skipped: 0,
    failed: 0,
    currentRef: 'Preparando versículos…',
    lastError: null
  };
  notify();

  try {
    for (const item of targetBooks) {
      if (aiBatchControl.cancelled) break;
      await waitIfBatchPaused();
      if (aiBatchControl.cancelled) break;

      const meta = item.meta;
      const otForBook = meta.testament === 'LXX' ? effectiveOtEd : 'LXX';
      const corpusGroup = getCorpusGroupForSelection(meta.id, otForBook);

      const [book, existingMap] = await Promise.all([
        item.book ? Promise.resolve(item.book) : loadBook(meta.id, effectiveNtMode, otForBook),
        ensureBookAiExplanationsLoaded(meta.id)
      ]);

      const chapters = item.onlyChapterKey
        ? (book.chapters || []).filter((c) => String(c.c) === String(item.onlyChapterKey))
        : (book.chapters || []);

      const currentBookMap = { ...(existingMap || {}) };

      for (const ch of chapters) {
        for (const vs of (ch.vs || [])) {
          if (aiBatchControl.cancelled) break;
          await waitIfBatchPaused();
          if (aiBatchControl.cancelled) break;

          const refLabel = `${meta.nameEs} ${ch.c}:${vs.v}`;
          const exactKey = `${corpusGroup}:${ch.c}:${vs.v}`;

          if (currentBookMap[exactKey]?.text) {
            state.aiBatchJob = {
              ...state.aiBatchJob,
              completed: state.aiBatchJob.completed + 1,
              skipped: state.aiBatchJob.skipped + 1,
              currentRef: refLabel
            };
            continue;
          }

          state.aiBatchJob = {
            ...state.aiBatchJob,
            currentRef: refLabel
          };
          notify();

          try {
            const res = await requestAiVerseExplanation({
              bookId: meta.id,
              chapterKey: ch.c,
              verseKey: vs.v,
              otEdition: otForBook,
              ntMode: effectiveNtMode,
              force: false,
              signal: aiBatchControl.abortController.signal
            });
            currentBookMap[res.key] = res.entry;
            state.aiExplanationsByBook = {
              ...state.aiExplanationsByBook,
              [meta.id]: { ...currentBookMap }
            };
            state.aiBatchJob = {
              ...state.aiBatchJob,
              completed: state.aiBatchJob.completed + 1,
              generated: res.cached ? state.aiBatchJob.generated : state.aiBatchJob.generated + 1,
              skipped: res.cached ? state.aiBatchJob.skipped + 1 : state.aiBatchJob.skipped,
              currentRef: refLabel
            };
            notify();
            // Polite pacing between fresh API generations
            if (!res.cached && !aiBatchControl.cancelled) {
              await new Promise((r) => setTimeout(r, 180));
            }
          } catch (err) {
            if (err?.name === 'AbortError' || aiBatchControl.cancelled) break;
            const errMsg = err?.message || 'Error al generar versículo.';
            state.aiBatchJob = {
              ...state.aiBatchJob,
              completed: state.aiBatchJob.completed + 1,
              failed: state.aiBatchJob.failed + 1,
              lastError: `${refLabel}: ${errMsg}`
            };
            notify();
            if (isFatalAiBatchError(errMsg)) {
              aiBatchControl.cancelled = true;
              state.aiBatchJob = { ...state.aiBatchJob, status: 'error' };
              break;
            }
            await new Promise((r) => setTimeout(r, 500));
          }
        }
        if (aiBatchControl.cancelled) break;
      }
      // Refresh UI after skipping through a book cleanly
      notify();
    }

    if (state.aiBatchJob.status === 'running') {
      state.aiBatchJob = {
        ...state.aiBatchJob,
        status: 'done',
        currentRef: ''
      };
      showToast(`Explicaciones listas: ${state.aiBatchJob.generated} generadas, ${state.aiBatchJob.skipped} ya guardadas`);
    }
  } catch (err) {
    if (!aiBatchControl.cancelled) {
      state.aiBatchJob = {
        ...state.aiBatchJob,
        status: 'error',
        lastError: err?.message || 'Error inesperado durante la generación.'
      };
    }
  } finally {
    aiBatchControl.active = false;
    aiBatchControl.paused = false;
    aiBatchControl.abortController = null;
    aiBatchControl.resumeResolver = null;
    notify();
  }
}
