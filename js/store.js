import {
  loadCatalog,
  loadBatch1,
  loadTbesgAll,
  loadNtGlossMap,
  loadNtLxxBridge,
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
import {
  loadMaculaIndex,
  loadMaculaBook,
  matchMaculaVerse,
  getMaculaBookMetaSync
} from './macula-repo.js';
import {
  analyzeVerseComplete,
  analyzeWordComplete
} from './grammar-engine/index.js';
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
  interlinearMode: 'CORPUS', // 'BATCH1' | 'CORPUS'
  activeBookId: 'lxx_gen',
  activeChapterKey: '1',
  activeVerseKey: '1',
  otTextEdition: 'HEBREW', // 'HEBREW' | 'LXX'
  ntTextFilterMode: 'HGIB', // 'NA28' | 'TR' | 'TAGNT' | 'HGIB'
  testamentFilter: 'ALL', // 'ALL' | 'LXX' | 'NT'
  verseReturnStack: [], // Stack of origin verse snapshots for "Regresar" navigation

  // Interlinear UI Toggles
  showTranslit: true,
  showGloss: true,
  showMorph: true,
  showOptionsPanel: false,
  showParallelVersions: true,
  showVerseMaculaSyntax: false,
  showGrammarContextPanel: true,
  parallelVersionsFilter: '',
  expandedBatchNotes: { 1: true },
  expandedBatchParallel: { 1: true },
  parallelVerseState: { key: null, loading: false, error: null, versions: [] },
  batchParallelStates: {},

  // Data Collections
  catalog: [],
  batch1: null,
  activeBook: null,
  activeCorpusWords: [],
  loadingBook: true,
  tbesgAll: null,
  ntGlossMap: null,
  ntLxxBridge: null,
  lemmaIndex: null,
  hebrewLemmaIndex: null,
  corpusError: null,

  // Selected Word & Inspector
  selectedWord: null,
  selectedVerseRef: 'Gn 1:1 (1:1)',
  showInspectorSheet: false,
  inspectorHiddenOnDesktop: false,
  activeWordMacula: null,
  activeWordMaculaMeta: null,
  activeVerseMaculaSyntax: null,
  activeVerseGrammarAnalysis: null,
  activeWordGrammarAnalysis: null,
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

let activeMaculaBook = { bookId: null, testament: null, data: null };
let activeMaculaVerseMap = new Map();

function recomputeVerseGrammarAnalysis(selectedWordId = null) {
  const book = state.activeBook;
  if (!book || !state.activeCorpusWords?.length) {
    state.activeVerseGrammarAnalysis = null;
    return;
  }
  state.activeVerseGrammarAnalysis = analyzeVerseComplete({
    bookId: book.id,
    testament: book.testament,
    chapterKey: state.activeChapterKey,
    verseKey: state.activeVerseKey,
    words: state.activeCorpusWords,
    wordMap: activeMaculaVerseMap,
    verseSummary: state.activeVerseMaculaSyntax,
    selectedWordId,
    allRules: state.grammarRules || []
  });
}

function recomputeWordGrammarAnalysis() {
  if (!state.selectedWord) {
    state.activeWordGrammarAnalysis = null;
    return;
  }
  state.activeWordGrammarAnalysis = analyzeWordComplete({
    word: state.selectedWord,
    macula: state.activeWordMacula,
    morphDetail: state.activeWordMorphDetail,
    strongEntry: state.resolvedOpenStrongsKey === state.selectedWord.id ? state.resolvedOpenStrongsEntry : null,
    concReport: state.activeWordConcordance,
    verseAnalysis: state.activeVerseGrammarAnalysis,
    verseSummary: state.activeVerseMaculaSyntax,
    allRules: state.grammarRules || []
  });
}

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
    greekLemmaToStrongs,
    ntLxxBridge: state.ntLxxBridge
  });
  return { chapterKey: ch.c, verseKey: vs.v, words };
}

async function ensureLexiconResourcesForGreek() {
  const [tbesg, ntGloss, bridge] = await Promise.all([
    state.tbesgAll ? Promise.resolve(state.tbesgAll) : loadTbesgAll().catch(() => null),
    state.ntGlossMap ? Promise.resolve(state.ntGlossMap) : loadNtGlossMap().catch(() => null),
    state.ntLxxBridge ? Promise.resolve(state.ntLxxBridge) : loadNtLxxBridge().catch(() => null),
    ensureStrongsLoaded().catch(() => null)
  ]);
  if (tbesg && !state.tbesgAll) state.tbesgAll = tbesg;
  if (ntGloss && !state.ntGlossMap) state.ntGlossMap = ntGloss;
  if (bridge && !state.ntLxxBridge) state.ntLxxBridge = bridge;
  state.openStrongsStatus = getStrongsStatus();
}

function refreshActiveVerseLexicon() {
  if (!state.activeBook || state.interlinearMode === 'BATCH1') return;
  const built = getVerseWordsList(state.activeBook, state.activeChapterKey, state.activeVerseKey);
  state.activeCorpusWords = built.words;
  if (state.activeWordMaculaMeta && activeMaculaBook.data && activeMaculaBook.bookId === state.activeBook.id) {
    const matched = matchMaculaVerse(activeMaculaBook.data, built.chapterKey, built.verseKey, built.words);
    activeMaculaVerseMap = matched.wordMap;
    state.activeVerseMaculaSyntax = matched.verseSummary;
  }
  const prevId = state.selectedWord?.id;
  const updatedSel = built.words.find((w) => w.id === prevId) || built.words[0] || null;
  recomputeVerseGrammarAnalysis(updatedSel?.id || null);
  if (updatedSel) {
    selectWord(updatedSel, state.selectedVerseRef, built.words, false);
  } else {
    notify();
  }
}

export async function loadBookById(bookId, jumpTarget = null) {
  const seq = ++bookLoadSeq;
  state.activeBookId = bookId;
  state.loadingBook = true;
  state.corpusError = null;
  notify();

  try {
    const isGreekBook = !bookId.startsWith('lxx_') || state.otTextEdition !== 'HEBREW';
    const [book] = await Promise.all([
      loadBook(bookId, state.ntTextFilterMode, state.otTextEdition),
      isGreekBook ? ensureLexiconResourcesForGreek() : Promise.resolve()
    ]);
    if (seq !== bookLoadSeq) return;

    let macData = null;
    const usesMacula = book.testament === 'NT' || book.testament === 'HEB';
    if (usesMacula) {
      if (activeMaculaBook.bookId === bookId && activeMaculaBook.testament === book.testament && activeMaculaBook.data) {
        macData = activeMaculaBook.data;
      } else {
        macData = await loadMaculaBook(bookId);
        if (seq !== bookLoadSeq) return;
        activeMaculaBook = { bookId, testament: book.testament, data: macData };
      }
    } else {
      activeMaculaBook = { bookId: null, testament: null, data: null };
    }

    const reqCh = jumpTarget?.chapterKey || book.chapters?.[0]?.c || '1';
    const reqV = jumpTarget?.verseKey || '1';
    const built = getVerseWordsList(book, reqCh, reqV);

    state.activeBook = book;
    state.activeChapterKey = built.chapterKey;
    state.activeVerseKey = built.verseKey;
    state.activeCorpusWords = built.words;
    state.loadingBook = false;
    state.activeWordMaculaMeta = usesMacula ? getMaculaBookMetaSync(bookId) : null;

    if (usesMacula && macData) {
      const matched = matchMaculaVerse(macData, built.chapterKey, built.verseKey, built.words);
      activeMaculaVerseMap = matched.wordMap;
      state.activeVerseMaculaSyntax = matched.verseSummary;
    } else {
      activeMaculaVerseMap = new Map();
      state.activeVerseMaculaSyntax = null;
    }
    recomputeVerseGrammarAnalysis(built.words[0]?.id || null);

    if (built.words.length) {
      const firstWord = built.words[0];
      const refStr = computeActiveVerseDisplayRef(book, built.chapterKey, built.verseKey);
      loadParallelVersionsForActiveVerse(book, built.chapterKey, built.verseKey);
      await selectWord(firstWord, refStr, built.words, false);
    } else {
      state.selectedWord = null;
      state.activeWordGrammarAnalysis = null;
      loadParallelVersionsForActiveVerse(book, built.chapterKey, built.verseKey);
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

  const usesMacula = book.testament === 'NT' || book.testament === 'HEB';
  if (usesMacula && activeMaculaBook.data && activeMaculaBook.bookId === book.id && activeMaculaBook.testament === book.testament) {
    const matched = matchMaculaVerse(activeMaculaBook.data, built.chapterKey, built.verseKey, built.words);
    activeMaculaVerseMap = matched.wordMap;
    state.activeVerseMaculaSyntax = matched.verseSummary;
  } else {
    activeMaculaVerseMap = new Map();
    state.activeVerseMaculaSyntax = null;
  }
  recomputeVerseGrammarAnalysis(built.words[0]?.id || null);

  const refStr = computeActiveVerseDisplayRef(book, built.chapterKey, built.verseKey);
  loadParallelVersionsForActiveVerse(book, built.chapterKey, built.verseKey);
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
  state.activeWordMaculaMeta = !isBatch1Word && state.interlinearMode !== 'BATCH1' && (normalizedWord.corpusSource === 'NT' || normalizedWord.corpusSource === 'HEB')
    ? getMaculaBookMetaSync(state.activeBookId)
    : null;
  state.activeWordMorphDetail = buildWordMorphDetail(normalizedWord, null);

  // Synchronous lemma concordance lookup if already loaded
  state.activeWordLemmaConcordance = findLemmaConcordanceEntry(normalizedWord);
  state.activeWordConcordance = null;
  state.loadingConcordance = true;
  state.resolvedOpenStrongsKey = null;
  state.resolvedOpenStrongsEntry = null;
  if (!isBatch1Word && state.interlinearMode !== 'BATCH1') {
    recomputeVerseGrammarAnalysis(normalizedWord.id);
  }
  recomputeWordGrammarAnalysis();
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
          recomputeWordGrammarAnalysis();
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
        recomputeWordGrammarAnalysis();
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
        recomputeWordGrammarAnalysis();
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

export function openGrammarRuleById(ruleId) {
  if (!ruleId) {
    openGrammarLibrary(0);
    return;
  }
  state.showGrammarSheet = true;
  state.grammarSheetTab = 0;
  state.grammarCategory = 'Todas';
  state.grammarSearchQuery = '';
  state.selectedGrammarRuleId = String(ruleId);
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

  // Phase 2: Background preload dictionaries, gloss maps, NT→LXX bridge, grammar rules, and MACULA index
  try {
    const [tbesg, ntGloss, ntLxxBridge, grammarRules] = await Promise.all([
      loadTbesgAll().catch(() => null),
      loadNtGlossMap().catch(() => null),
      loadNtLxxBridge().catch(() => null),
      loadGrammarRules().catch(() => []),
      loadMaculaIndex().catch(() => null)
    ]);
    if (tbesg) state.tbesgAll = tbesg;
    if (ntGloss) state.ntGlossMap = ntGloss;
    if (ntLxxBridge) state.ntLxxBridge = ntLxxBridge;
    if (grammarRules?.length) state.grammarRules = grammarRules;
    notify();
  } catch {
    // non-fatal
  }

  // Phase 3: Index Greek & Hebrew Strong dictionaries and active book silently
  ensureStrongsLoaded()
    .then((status) => {
      state.openStrongsStatus = status;
      if (state.activeBook && state.interlinearMode !== 'BATCH1') {
        refreshActiveVerseLexicon();
      } else if (state.selectedWord) {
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
