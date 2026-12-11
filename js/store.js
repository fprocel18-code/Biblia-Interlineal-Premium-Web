import {
  loadCatalog,
  loadBatch1,
  loadTbesgAll,
  loadNtGlossMap,
  loadLemmaIndex,
  loadHebrewLemmaIndex,
  loadGrammarRules,
  loadCourseModules,
  loadBook,
  getOrBuildBookOccurrences,
  loadMaculaBookAnnotations,
  matchMaculaForVerse,
  loadTflsjShard,
  loadWordConcordance,
  lookupTegmc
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
  buildWordMorphDetail,
  buildWordSyntaxDetail,
  analyzeVerseSyntax,
  recommendRulesForWord
} from './syntax-analyzer.js';
import { showToast } from './utils.js';

const THEME_STORAGE_KEY = 'bip-theme';
const NOTES_STORAGE_KEY = 'bip-study-notes-v1';
const LEGACY_NOTES_KEY = 'bip-notes';
const COURSE_ANSWERS_KEY = 'bip-course-answers-v1';

const subscribers = new Set();
let bookLoadSeq = 0;
let wordSelectSeq = 0;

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

function readCourseAnswers() {
  try {
    const raw = localStorage.getItem(COURSE_ANSWERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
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

  // Interlinear UI Toggles
  showTranslit: true,
  showGloss: true,
  showMorph: true,
  showBeginnerTags: false,
  showOptionsPanel: false,
  showVerseSyntaxHelper: false,
  expandedBatchNotes: { 1: true },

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
  activeVerseSyntaxReport: null,
  activeWordMorphDetail: null,
  activeWordSyntaxDetail: null,
  activeWordRecommendedRules: [],
  activeWordLemmaConcordance: null,
  activeWordConcordance: null,
  loadingConcordance: false,
  resolvedTflsjKey: null,
  resolvedTflsjText: null,
  resolvedOpenStrongsKey: null,
  resolvedOpenStrongsEntry: null,
  openStrongsStatus: getStrongsStatus(),

  // Grammar Library & Course
  showGrammarSheet: false,
  grammarSheetTab: 0, // 0: Reglas, 1: Curso, 2: Glosario
  grammarSearchQuery: '',
  grammarCategory: 'Todas',
  selectedGrammarRuleId: null,
  selectedCourseModule: 1,
  grammarRules: [],
  courseModules: [],
  courseAnswers: readCourseAnswers(),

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
    state.activeVerseSyntaxReport = analyzeVerseSyntax(built.words, activeMaculaVerseMap);

    if (built.words.length) {
      const firstWord = built.words[0];
      const refStr = computeActiveVerseDisplayRef(book, built.chapterKey, built.verseKey);
      await selectWord(firstWord, refStr, built.words, false);
    } else {
      state.selectedWord = null;
      notify();
    }
  } catch (err) {
    if (seq !== bookLoadSeq) return;
    state.loadingBook = false;
    state.corpusError = `Error cargando ${bookId}: ${err.message}`;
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
  state.activeVerseSyntaxReport = analyzeVerseSyntax(built.words, activeMaculaVerseMap);

  const refStr = computeActiveVerseDisplayRef(book, built.chapterKey, built.verseKey);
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

export async function selectWord(word, verseRefDisplay = '', verseWordsContext = null, openSheetOnCompact = true) {
  if (!word) return;
  const seq = ++wordSelectSeq;

  const isBatch1Word = state.interlinearMode === 'BATCH1' && state.batch1?.verses?.some(
    (v) => v.words?.some((w) => w.id === word.id)
  );
  let verseWords = verseWordsContext;
  if (!verseWords) {
    if (isBatch1Word) {
      const vObj = state.batch1.verses.find((v) => v.words?.some((w) => w.id === word.id));
      verseWords = vObj?.words || state.activeCorpusWords;
    } else {
      verseWords = state.activeCorpusWords;
    }
  }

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

  const macula = activeMaculaVerseMap.get(normalizedWord.id) || null;
  state.activeWordMorphDetail = buildWordMorphDetail(normalizedWord, null);
  state.activeWordSyntaxDetail = buildWordSyntaxDetail(normalizedWord, verseWords || [normalizedWord], macula);
  state.activeWordRecommendedRules = resolveRecommendedRules(normalizedWord, verseWords || [normalizedWord]);

  // Synchronous lemma concordance lookup if already loaded
  state.activeWordLemmaConcordance = findLemmaConcordanceEntry(normalizedWord);
  state.activeWordConcordance = null;
  state.loadingConcordance = true;
  state.resolvedTflsjKey = null;
  state.resolvedTflsjText = null;
  state.resolvedOpenStrongsKey = null;
  state.resolvedOpenStrongsEntry = null;
  notify();

  // Asynchronous enrichments in parallel: Strongs, Whole-Bible Concordance, TFLSJ, TEGMC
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

  // 4. TFLSJ full Greek lexicon shard
  if (!isHeb) {
    tasks.push(resolveTflsjForWord(normalizedWord, seq));
  } else {
    state.resolvedTflsjKey = targetWordId;
    state.resolvedTflsjText = 'Diccionario Strong Hebreo integrado (español).';
  }

  await Promise.allSettled(tasks);
}

async function resolveTflsjForWord(word, seq) {
  const m = /G0*(\d+)/i.exec(String(word.strongsId || '').trim());
  if (!m) {
    if (seq === wordSelectSeq && state.selectedWord?.id === word.id) {
      state.resolvedTflsjKey = word.id;
      state.resolvedTflsjText = 'sin dato en TFLSJ (código Strong no disponible para este lema)';
      notify();
    }
    return;
  }
  const num = parseInt(m[1], 10);
  const shardId = num % 20;
  const cleanStrongs = `G${String(num).padStart(4, '0')}`;
  try {
    const shard = await loadTflsjShard(shardId);
    const hit = shard[word.strongsId] || shard[cleanStrongs];
    let text;
    if (hit) {
      const parts = [];
      if (hit.g) parts.push(`${hit.g}${hit.gl ? ` — [${hit.gl}]` : ''}`);
      else if (hit.gl) parts.push(`[${hit.gl}]`);
      if (hit.d) parts.push(hit.d);
      text = parts.join('\n\n');
    } else {
      text = `sin dato en TFLSJ para ${word.strongsId}`;
    }
    if (seq === wordSelectSeq && state.selectedWord?.id === word.id) {
      state.resolvedTflsjKey = word.id;
      state.resolvedTflsjText = text;
      notify();
    }
  } catch (err) {
    if (seq === wordSelectSeq && state.selectedWord?.id === word.id) {
      state.resolvedTflsjKey = word.id;
      state.resolvedTflsjText = `Error cargando TFLSJ: ${err.message}`;
      notify();
    }
  }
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

function resolveRecommendedRules(word, verseWords) {
  if (!state.grammarRules.length) return [];
  const ids = recommendRulesForWord(word, verseWords);
  const byId = new Map(state.grammarRules.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 4);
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

export function openGrammarRule(ruleId) {
  state.showGrammarSheet = true;
  state.grammarSheetTab = 0;
  state.selectedGrammarRuleId = ruleId;
  notify();
}

export function openGrammarCourseModule(moduleNumber) {
  state.showGrammarSheet = true;
  state.grammarSheetTab = 1;
  state.selectedCourseModule = moduleNumber;
  notify();
}

export function closeGrammarLibrary() {
  state.showGrammarSheet = false;
  notify();
}

export function setCourseAnswer(exerciseId, optionIndex) {
  state.courseAnswers = { ...state.courseAnswers, [exerciseId]: optionIndex };
  try {
    localStorage.setItem(COURSE_ANSWERS_KEY, JSON.stringify(state.courseAnswers));
  } catch {
    // ignore
  }
  notify();
}

export function resetCourseAnswers() {
  state.courseAnswers = {};
  try {
    localStorage.removeItem(COURSE_ANSWERS_KEY);
  } catch {
    // ignore
  }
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
  // Phase 1: load critical catalog and Batch 1 immediately so Home + Batch 1 work without waiting
  try {
    const [catalog, batch1] = await Promise.all([
      loadCatalog(),
      loadBatch1()
    ]);
    state.catalog = catalog;
    state.batch1 = batch1;
    if (batch1?.verses?.[0]?.words?.[0]) {
      const v1 = batch1.verses[0];
      await selectWord(v1.words[0], v1.refDisplay, v1.words, false);
    } else {
      notify();
    }
  } catch (err) {
    state.corpusError = `No se pudieron cargar los datos bíblicos locales: ${err.message}`;
    notify();
  }

  // Phase 2: Background preload dictionaries, gloss maps, grammar, course, and Genesis corpus
  try {
    const [tbesg, ntGloss, grammarRules, courseModules] = await Promise.all([
      loadTbesgAll().catch(() => null),
      loadNtGlossMap().catch(() => null),
      loadGrammarRules().catch(() => []),
      loadCourseModules().catch(() => [])
    ]);
    if (tbesg) state.tbesgAll = tbesg;
    if (ntGloss) state.ntGlossMap = ntGloss;
    if (grammarRules?.length) state.grammarRules = grammarRules;
    if (courseModules?.length) state.courseModules = courseModules;

    if (state.selectedWord) {
      state.activeWordRecommendedRules = resolveRecommendedRules(state.selectedWord, [state.selectedWord]);
    }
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

  // Load initial book (lxx_gen) in background so Corpus mode & Genesis chapters are ready
  loadBookById(state.activeBookId, { chapterKey: state.activeChapterKey, verseKey: state.activeVerseKey })
    .catch(() => {});

  // Defer lemma index slightly so initial UI remains silky smooth
  setTimeout(() => {
    ensureSearchIndexesLoaded();
  }, 500);
}
