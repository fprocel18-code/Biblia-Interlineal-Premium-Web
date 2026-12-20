/**
 * Interfaz complementaria (Estudio Gramatical Extendido).
 * Consume motores y corpus locales de Biblia Interlineal Premium en modo SOLO LECTURA.
 * Cero IA, cero APIs externas, cero modificación de archivos originales.
 */
import {
  fetchLocalData,
  buildMaculaLookupMap,
  matchMaculaTokens,
  extractWordsForVerse,
  runExistingExpertEngine,
  resolveParallelVerseRow,
  EXPLANATION_LEVELS
} from './engine/extension-adapter.js';
import {
  BUILTIN_PATTERNS,
  splitVerseIntoClauses,
  getDefaultClauseIndex,
  searchSimilarClausesInBooks
} from './engine/grammar-pattern-search.js';
import { comparePatterns } from './engine/pattern-comparison-engine.js';
import {
  buildVerseContextSnapshot,
  compareVerseContexts
} from './engine/context-comparison-engine.js';
import { buildGuidedStudy } from './engine/guided-study-engine.js';
import { buildEvidenceChain } from './engine/evidence-explorer.js';
import {
  buildReadOnlyRuleCatalog,
  queryRules,
  summarizeRuleCatalog
} from './engine/grammar-rule-explorer.js';
import {
  computeWordAndLemmaStats,
  computeMorphDistribution,
  computeConstructionDistribution
} from './engine/linguistic-statistics.js';
import { generateVerseExercises } from './learning/practice-generator.js';
import {
  loadLearningProgress,
  recordExerciseAttempt,
  markVerseStudied,
  markConceptReviewed,
  resetLearningProgress,
  getLearningSummary
} from './learning/learning-progress-extension.js';
import {
  buildWordLookup,
  enrichQuotedText,
  collectQuotedWordEntries,
  renderWordPronGlossChips,
  formatMatchedWordsLine,
  buildInterlinearReturnUrl,
  readVerseParamsFromUrl
} from './engine/word-display-helper.js';

const THEME_KEY = 'bip-ext-theme-v1';

const state = {
  catalog: [],
  ruleCatalog: [],
  greekConcepts: null,
  hebrewConcepts: null,
  bookCache: new Map(),
  maculaCache: new Map(),
  parallelCache: new Map(),

  bookId: 'nt_jhn',
  edition: 'NT_TAGNT', // LXX | HEBREW | NT_HGIB | NT_TAGNT
  chapterKey: '1',
  verseKey: '1',
  mode: 'CORPUS',
  ntMode: 'HGIB',
  originVerse: null,
  level: EXPLANATION_LEVELS.SIMPLE,
  tab: 'guided',

  currentBook: null,
  currentWords: [],
  currentReport: null,
  currentParallelVersions: [],
  currentContext: null,
  currentExercises: [],
  currentEvidence: null,

  // Estado de pestaña Buscador de patrones (por oración/cláusula)
  clauseIndex: null,
  patternId: 'AUTO_CLAUSE',
  patternScope: 'current', // 'current' | 'sample_nt' | 'sample_ot'
  patternSort: 'SCORE',
  patternResults: null,
  customCriteria: {
    language: 'greek',
    pos: '',
    case: '',
    tense: '',
    binyan: '',
    state: '',
    lemma: '',
    allowPartial: true
  },

  // Comparador
  compareTargetBookId: 'nt_jhn',
  compareTargetEdition: 'NT_TAGNT',
  compareTargetChapter: '1',
  compareTargetVerse: '2',
  compareSelectionA: null,
  compareSelectionB: null,
  compareResult: null,
  contextCompareResult: null,

  // Reglas y pedagogía
  ruleLanguageFilter: 'all',
  ruleSearch: '',
  ruleSourceFilter: 'all',

  // Estadísticas
  statsResult: null,
  statsScope: 'current',

  loading: false,
  error: null
};

const els = {};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBookMeta(bookId) {
  return state.catalog.find((b) => b.id === bookId) || null;
}

function isOtBook(bookId) {
  return String(bookId).startsWith('lxx_');
}

function defaultEditionForBook(bookId) {
  return isOtBook(bookId) ? 'LXX' : 'NT_TAGNT';
}

function activeLanguage() {
  if (isOtBook(state.bookId) && state.edition === 'HEBREW') return 'hebrew';
  return 'greek';
}

async function loadBookEdition(bookId, edition) {
  const key = `${bookId}:${edition}`;
  if (state.bookCache.has(key)) return state.bookCache.get(key);
  let relPath;
  if (isOtBook(bookId)) {
    relPath = edition === 'HEBREW' ? `hebrew_books/${bookId}.json.gz` : `books/${bookId}.json`;
  } else {
    relPath = edition === 'NT_HGIB' ? `nt_hgib_books/${bookId}.json.gz` : `books/${bookId}.json`;
  }
  const book = await fetchLocalData(relPath);
  state.bookCache.set(key, book);
  return book;
}

async function loadMacula(bookId) {
  if (!String(bookId).startsWith('nt_')) return new Map();
  if (state.maculaCache.has(bookId)) return state.maculaCache.get(bookId);
  try {
    const raw = await fetchLocalData(`macula_nt/${bookId}.json.gz`);
    const map = buildMaculaLookupMap(raw);
    state.maculaCache.set(bookId, map);
    return map;
  } catch {
    return new Map();
  }
}

async function loadParallelBook(bookId) {
  if (state.parallelCache.has(bookId)) return state.parallelCache.get(bookId);
  try {
    const p = await fetchLocalData(`parallel_books/${bookId}.json.gz`);
    state.parallelCache.set(bookId, p);
    return p;
  } catch {
    return null;
  }
}

function setStatus(message, kind = 'info') {
  els.statusBar.textContent = message;
  els.statusBar.className = 'ext-banner' + (kind === 'warn' ? ' ext-banner-warn' : kind === 'ok' ? ' ext-banner-neutral' : '');
}

function updateProgressFooter() {
  const summary = getLearningSummary();
  els.progressFooter.textContent = `Progreso local: ${summary.totalCorrect}/${summary.totalAttempted} aciertos · ${summary.visitedVersesCount} versículos visitados · ${summary.reviewedConceptsCount} conceptos revisados`;
}

function populateBookSelect() {
  const groups = new Map();
  for (const b of state.catalog) {
    const key = `${b.testament === 'LXX' ? 'AT' : 'NT'} · ${b.group}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(b);
  }
  let html = '';
  for (const [label, list] of groups.entries()) {
    html += `<optgroup label="${esc(label)}">`;
    for (const b of list) {
      html += `<option value="${esc(b.id)}"${b.id === state.bookId ? ' selected' : ''}>${esc(b.nameEs)}</option>`;
    }
    html += '</optgroup>';
  }
  els.bookSelect.innerHTML = html;
}

function syncEditionOptions() {
  const ot = isOtBook(state.bookId);
  const options = ot
    ? [
        { value: 'LXX', label: 'AT · LXX (Griego)' },
        { value: 'HEBREW', label: 'AT · Hebreo MT (hgib)' }
      ]
    : [
        { value: 'NT_TAGNT', label: 'NT · TAGNT (Griego)' },
        { value: 'NT_HGIB', label: 'NT · Interlineal (hgib)' }
      ];
  if (!options.some((o) => o.value === state.edition)) {
    state.edition = options[0].value;
  }
  els.editionSelect.innerHTML = options
    .map((o) => `<option value="${esc(o.value)}"${o.value === state.edition ? ' selected' : ''}>${esc(o.label)}</option>`)
    .join('');
}

function populateChapterVerseSelects() {
  const chapters = state.currentBook?.chapters || [];
  if (!chapters.length) return;
  if (!chapters.some((c) => String(c.c) === String(state.chapterKey))) {
    state.chapterKey = String(chapters[0].c);
  }
  els.chapterSelect.innerHTML = chapters
    .map((c) => `<option value="${esc(c.c)}"${String(c.c) === String(state.chapterKey) ? ' selected' : ''}>Cap. ${esc(c.c)}</option>`)
    .join('');

  const chObj = chapters.find((c) => String(c.c) === String(state.chapterKey)) || chapters[0];
  const verses = chObj?.vs || [];
  if (!verses.some((v) => String(v.v) === String(state.verseKey))) {
    state.verseKey = String(verses[0]?.v || '1');
  }
  els.verseSelect.innerHTML = verses
    .map((v) => `<option value="${esc(v.v)}"${String(v.v) === String(state.verseKey) ? ' selected' : ''}>v. ${esc(v.v)}</option>`)
    .join('');
}

async function loadActiveVerse() {
  state.loading = true;
  state.error = null;
  setStatus('Cargando libro y ejecutando análisis gramatical local (solo lectura)…');
  try {
    syncEditionOptions();
    const book = await loadBookEdition(state.bookId, state.edition);
    state.currentBook = book;
    populateChapterVerseSelects();

    const words = extractWordsForVerse(book, state.chapterKey, state.verseKey);
    state.currentWords = words;

    const maculaBook = !isOtBook(state.bookId) ? await loadMacula(state.bookId) : new Map();
    const maculaMap = matchMaculaTokens(maculaBook, state.chapterKey, state.verseKey, words);
    const verseId = `${state.bookId}:${state.edition}:${state.chapterKey}:${state.verseKey}`;

    const report = runExistingExpertEngine(words, { verseId, maculaMap });
    state.currentReport = report;

    const pBook = await loadParallelBook(state.bookId);
    state.currentParallelVersions = resolveParallelVerseRow(pBook, state.chapterKey, state.verseKey);
    state.currentContext = buildVerseContextSnapshot({
      book,
      chapterKey: state.chapterKey,
      verseKey: state.verseKey,
      words,
      radius: 1
    });

    const lang = activeLanguage();
    const verseClauses = splitVerseIntoClauses(words, lang);
    state.clauseIndex = getDefaultClauseIndex(verseClauses);
    // Asegurar que el patrón seleccionado sea AUTO_CLAUSE o coincida con el idioma activo
    if (state.patternId !== 'AUTO_CLAUSE' && !BUILTIN_PATTERNS.some((p) => p.id === state.patternId && p.language === lang)) {
      state.patternId = 'AUTO_CLAUSE';
    }
    state.customCriteria.language = lang;

    state.currentExercises = generateVerseExercises({
      words,
      language: lang,
      verseId,
      constructions: report.constructions || [],
      maxExercises: 5
    });

    const matchedRules = state.ruleCatalog.filter((r) =>
      (report.appliedRules || []).some((ar) => (ar.id || ar) === r.id)
    );
    state.currentEvidence = buildEvidenceChain(report, state.patternResults?.results || [], matchedRules);

    markVerseStudied(verseId);
    updateProgressFooter();

    const syntaxNotice = report.hasAnnotatedSyntaxCorpus
      ? `Corpus con anotación sintáctica: ${report.annotatedCorpusName}`
      : `Sin árboles sintácticos anotados para este corpus (${lang === 'hebrew' ? 'AT Hebreo hgib' : 'LXX griega'}); sintaxis inferida por reglas locales.`;
    setStatus(`Análisis local listo · ${syntaxNotice}`, report.hasAnnotatedSyntaxCorpus ? 'ok' : 'warn');
  } catch (err) {
    state.error = err.message || 'Error cargando recurso local.';
    setStatus(`Error: ${state.error}`, 'warn');
  } finally {
    state.loading = false;
    renderHero();
    renderActiveTab();
  }
}

function formatVerseRef(bookId, ch, v) {
  const meta = getBookMeta(bookId);
  return `${meta?.nameEs || bookId} ${ch}:${v}`;
}

function syncBackLinks() {
  if (!els.backLink) return;
  const origin = state.originVerse || {
    bookId: state.bookId,
    chapterKey: state.chapterKey,
    verseKey: state.verseKey,
    edition: state.edition,
    mode: state.mode || 'CORPUS',
    ntMode: state.ntMode || 'HGIB',
    refLabel: formatVerseRef(state.bookId, state.chapterKey, state.verseKey)
  };
  const backLabel = origin.refLabel || formatVerseRef(origin.bookId, origin.chapterKey, origin.verseKey);
  els.backLink.href = buildInterlinearReturnUrl('../index.html', origin);
  els.backLink.textContent = `← Volver a ${backLabel}`;

  if (els.openCurrentLink) {
    const movedAway = state.originVerse && (
      state.bookId !== state.originVerse.bookId ||
      String(state.chapterKey) !== String(state.originVerse.chapterKey) ||
      String(state.verseKey) !== String(state.originVerse.verseKey) ||
      state.edition !== state.originVerse.edition
    );
    if (movedAway) {
      els.openCurrentLink.style.display = '';
      els.openCurrentLink.href = buildInterlinearReturnUrl('../index.html', {
        bookId: state.bookId,
        chapterKey: state.chapterKey,
        verseKey: state.verseKey,
        edition: state.edition,
        mode: 'CORPUS',
        ntMode: state.ntMode || 'HGIB'
      });
      els.openCurrentLink.textContent = `Abrir ${formatVerseRef(state.bookId, state.chapterKey, state.verseKey)} en lector`;
    } else {
      els.openCurrentLink.style.display = 'none';
    }
  }
}

function renderHero() {
  syncBackLinks();
  if (!state.currentReport) {
    els.verseHero.innerHTML = `<div class="ext-empty">${state.error ? esc(state.error) : 'Selecciona un pasaje para comenzar.'}</div>`;
    return;
  }
  const meta = getBookMeta(state.bookId);
  const lang = state.currentReport.language;
  const isHeb = lang === 'hebrew';
  const dirClass = isHeb ? 'rtl' : '';
  const heroEntries = (state.currentWords || []).map((w) => ({
    id: w.id || '',
    form: w.greekForm || '',
    translit: w.transliteration || '',
    gloss: w.glossEs || ''
  })).filter((e) => e.form);
  const parallelHtml = state.currentParallelVersions.slice(0, 4).map((v) =>
    `<div class="ext-parallel-row">
      <span class="ext-parallel-abbr">${esc(v.abbr)}</span>
      <span>${v.text ? esc(v.text) : '<em>Sin texto en esta edición</em>'}</span>
    </div>`
  ).join('');

  els.verseHero.innerHTML = `
    <div class="ext-verse-ref">
      <h2>${esc(meta?.nameEs || state.bookId)} ${esc(state.chapterKey)}:${esc(state.verseKey)}</h2>
      <div>
        <span class="ext-tag ext-tag-primary">${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}</span>
        <span class="ext-tag">${esc(state.edition)}</span>
        <span class="ext-tag">${state.currentWords.length} palabras</span>
      </div>
    </div>
    <div class="ext-original-text ${dirClass}">${esc(state.currentReport.originalText)}</div>
    ${heroEntries.length ? `<div style="margin-top:8px;direction:${isHeb ? 'rtl' : 'ltr'}">${renderWordPronGlossChips(heroEntries, isHeb)}</div>` : ''}
    ${parallelHtml ? `<details><summary style="cursor:pointer;font-size:12.5px;color:var(--text-muted);margin-top:6px;">Ver traducciones paralelas (TNM 1987 y TNM 2019 primero)</summary><div style="margin-top:8px;">${parallelHtml}</div></details>` : ''}
  `;
}

function renderActiveTab() {
  for (const btn of document.querySelectorAll('.ext-tab')) {
    const isActive = btn.dataset.tab === state.tab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  }
  switch (state.tab) {
    case 'guided': renderGuidedTab(); break;
    case 'patterns': renderPatternsTab(); break;
    case 'compare': renderCompareTab(); break;
    case 'rules': renderRulesTab(); break;
    case 'stats': renderStatsTab(); break;
    case 'practice': renderPracticeTab(); break;
  }
}

function renderGuidedTab() {
  if (!state.currentReport) {
    els.panel.innerHTML = '<div class="ext-empty">No hay informe disponible para este versículo.</div>';
    return;
  }
  const matchedRules = state.ruleCatalog.filter((r) =>
    (state.currentReport.appliedRules || []).some((ar) => (ar.id || ar) === r.id)
  );
  const study = buildGuidedStudy({
    expertReport: state.currentReport,
    level: state.level,
    parallelMatches: state.patternResults?.results || [],
    parallelVersions: state.currentParallelVersions,
    contextSnapshot: state.currentContext,
    matchedRules,
    practiceExercises: state.currentExercises
  });

  const isHeb = study.language === 'hebrew';
  const lookup = buildWordLookup(state.currentWords, state.currentReport.wordAnalyses || []);
  const fmt = (txt) => enrichQuotedText(txt, lookup);
  const wordsByPos = new Map((state.currentWords || []).map((w, idx) => [String(w.position || idx + 1), w]));
  const wordsByForm = new Map((state.currentWords || []).map((w) => [String(w.greekForm || '').trim(), w]));

  const html = [
    `<div class="ext-banner"><strong>Nivel activo: ${esc(study.levelMeta.label)}</strong> — ${esc(study.levelMeta.description)} Cambiar de nivel modifica la claridad expositiva sin alterar hallazgos, reglas ni hipótesis.</div>`
  ];

  for (const sec of study.sections) {
    if (!sec.hasData) continue;
    if (sec.id === 'overview') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)}</h3>
        <p>${fmt(sec.body)}</p>
        ${sec.parallelVersions?.length ? `<h4>Traducciones paralelas (orden prioritario)</h4>${sec.parallelVersions.map((v) =>
          `<div class="ext-parallel-row"><span class="ext-parallel-abbr">${esc(v.abbr)}</span><span>${esc(v.text || '—')}</span></div>`
        ).join('')}` : ''}
      </article>`);
    } else if (sec.id === 'words') {
      const wordClass = isHeb ? 'ext-hebrew' : 'ext-greek';
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)} <span class="ext-tag">${sec.items.length} unidades</span></h3>
        <p>${esc(sec.intro)}</p>
        <div class="ext-table-wrap"><table class="ext-table">
          <thead><tr><th>#</th><th>Forma</th><th>Pronunciación</th><th>Traducción ES</th><th>Lema</th><th>Análisis (${esc(study.levelMeta.label)})</th></tr></thead>
          <tbody>
            ${sec.items.map((w) => {
              const src = wordsByPos.get(String(w.position)) || wordsByForm.get(String(w.form || '').trim());
              const translit = w.transliteration || src?.transliteration || '—';
              const gloss = w.glossEs || src?.glossEs || '—';
              return `<tr>
                <td class="ext-mono">${esc(w.position)}</td>
                <td class="${wordClass}">${esc(w.form)}</td>
                <td style="font-style:italic;color:var(--text-secondary)">${esc(translit)}</td>
                <td style="font-weight:600;color:var(--primary)">${esc(gloss)}</td>
                <td class="${wordClass}">${esc(w.lemma)}</td>
                <td>${fmt(w.summary)}${w.ambiguities?.length ? ` <span class="ext-tag ext-tag-warn">${w.ambiguities.length} ambig.</span>` : ''}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>
      </article>`);
    } else if (sec.id === 'syntax') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)}</h3>
        <div class="ext-banner ${state.currentReport.hasAnnotatedSyntaxCorpus ? '' : 'ext-banner-warn'}" style="margin-bottom:10px;">${esc(sec.annotationWarning)}</div>
        ${sec.contextHint ? `<p><strong>Perfil discursivo estimado:</strong> ${fmt(sec.contextHint)}</p>` : ''}
        ${sec.clauses.length ? `<h4>Cláusulas</h4><ul class="ext-list">${sec.clauses.map((c) => `<li><strong>${esc(c.type)}:</strong> ${fmt(c.label)}</li>`).join('')}</ul>` : ''}
        ${sec.constructions.length ? `<h4>Construcciones detectadas</h4><ul class="ext-list">${sec.constructions.map((cn) => `<li><strong>${fmt(cn.label)}</strong> <span class="ext-tag">${esc(cn.evidenceType)}</span><br>${fmt(cn.explanation)}</li>`).join('')}</ul>` : ''}
      </article>`);
    } else if (sec.id === 'interpretations') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)} <span class="ext-tag ext-tag-secondary">Neutralidad</span></h3>
        <p>${esc(sec.intro)}</p>
        ${sec.groups.map((g) => {
          const gEntries = collectQuotedWordEntries([g.topic || '', ...(g.alternatives || []).map((h) => h.proposal || '')], lookup);
          return `<div class="ext-step-block">
            <h4>${fmt(g.topic)} ${g.hasTie ? '<span class="ext-tag ext-tag-warn">Empate preservado</span>' : ''}</h4>
            ${renderWordPronGlossChips(gEntries, isHeb)}
            ${g.tieExplanation ? `<p>${fmt(g.tieExplanation)}</p>` : ''}
            ${g.alternatives.map((h) => `<div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;background:var(--bg);">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                <strong>${fmt(h.label)}</strong>
                <span class="ext-tag ${h.status === 'DESCARTADA' ? 'ext-tag-error' : h.status === 'RESPALDADA' ? 'ext-tag-secondary' : 'ext-tag-warn'}">${esc(h.neutralTag)} · ${esc(h.status)}</span>
              </div>
              <p>${fmt(h.proposal)}</p>
              ${h.favorableEvidence.length ? `<p><strong>Evidencia favorable:</strong> ${h.favorableEvidence.map((e) => fmt(typeof e === 'string' ? e : e.detail || e.summary || '')).join(' · ')}</p>` : ''}
              ${h.contraryEvidence.length ? `<p><strong>Evidencia contraria:</strong> ${h.contraryEvidence.map((e) => fmt(typeof e === 'string' ? e : e.detail || e.summary || '')).join(' · ')}</p>` : ''}
              ${h.translationImpact ? `<p><strong>Impacto en traducción:</strong> ${fmt(h.translationImpact)}</p>` : ''}
            </div>`).join('')}
          </div>`;
        }).join('')}
        <div class="ext-banner ext-banner-neutral"><strong>${esc(sec.theologicalBoundary.title)}:</strong> ${esc(sec.theologicalBoundary.content)}</div>
      </article>`);
    } else if (sec.id === 'parallels') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)} <span class="ext-tag">${sec.items.length}</span></h3>
        <p>${esc(sec.intro)}</p>
        <ul class="ext-list">${sec.items.map((m) => `<li><strong>${esc(m.ref)}</strong> <span class="ext-tag">${esc(m.matchClass)}</span> — ${(m.matchedWords || []).length ? formatMatchedWordsLine(m.matchedWords, m.language === 'hebrew') : esc(m.structureLabel)}</li>`).join('')}</ul>
      </article>`);
    } else if (sec.id === 'rules') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)}</h3>
        <ul class="ext-list">${sec.items.map((r) => `<li><strong>${esc(r.title)}</strong> <span class="ext-tag">${esc(r.category)}</span><br>${fmt(r.summary)}</li>`).join('')}</ul>
      </article>`);
    } else if (sec.id === 'evidence') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)} <span class="ext-tag ext-tag-primary">Cadena trazable</span></h3>
        <p>Traza determinística de 9 pasos que separa datos de corpus, morfología, sintaxis, inferencias e hipótesis.</p>
        ${sec.chain.steps.map((st) => `<details style="margin-bottom:6px;">
          <summary style="cursor:pointer;font-size:13px;font-weight:600;">${esc(st.label)} <span class="ext-tag">${esc(st.layer)}</span> (${st.count})</summary>
          <ul class="ext-list">${st.items.slice(0, 12).map((it) => `<li><strong>${fmt(it.label)}:</strong> ${fmt(it.detail)}</li>`).join('') || '<li>Sin elementos en este paso.</li>'}</ul>
        </details>`).join('')}
      </article>`);
    } else if (sec.id === 'technical') {
      html.push(`<article class="ext-card">
        <details${sec.isExpandedByDefault ? ' open' : ''}>
          <summary style="cursor:pointer;font-size:14px;font-weight:700;">${esc(sec.title)}</summary>
          <div style="margin-top:8px;font-size:12.5px;color:var(--text-secondary);">
            <p class="ext-mono">verseId: ${esc(sec.details.verseId)} · motor: ${esc(sec.details.engineVersion || '—')} · idioma: ${esc(sec.details.language)}</p>
            <p>Anotación sintáctica: ${sec.details.hasAnnotatedSyntaxCorpus ? esc(sec.details.annotatedCorpusName) : 'No disponible en este corpus (inferencia por reglas)'}</p>
            <p>Dependencias inferidas/anotadas: ${sec.details.dependenciesCount}</p>
            ${sec.details.limitations.length ? `<h4>Limitaciones declaradas</h4><ul class="ext-list">${sec.details.limitations.map((l) => `<li>${esc(typeof l === 'string' ? l : l.detail || l.message || JSON.stringify(l))}</li>`).join('')}</ul>` : ''}
          </div>
        </details>
      </article>`);
    } else if (sec.id === 'practice') {
      html.push(`<article class="ext-card">
        <h3>${esc(sec.title)}</h3>
        <p>Hay ${sec.exercises.length} ejercicio(s) contextual(es) opcional(es) generado(s) con datos reales de este versículo.</p>
        <button type="button" class="ext-btn ext-btn-primary" data-jump-tab="practice">Abrir ejercicios de este versículo</button>
      </article>`);
    }
  }

  els.panel.innerHTML = html.join('');
  for (const b of els.panel.querySelectorAll('[data-jump-tab]')) {
    b.addEventListener('click', () => {
      state.tab = b.dataset.jumpTab;
      renderActiveTab();
    });
  }
}

function renderPatternsTab() {
  const lang = activeLanguage();
  const isHeb = lang === 'hebrew';
  const clauses = splitVerseIntoClauses(state.currentWords, lang);
  const selectedClauseIdx = (state.clauseIndex !== null && state.clauseIndex >= 0 && state.clauseIndex < clauses.length)
    ? state.clauseIndex
    : getDefaultClauseIndex(clauses);
  state.clauseIndex = selectedClauseIdx;
  const activeClause = clauses[selectedClauseIdx] || null;
  const detectedInClause = activeClause?.detectedPatterns || [];
  const detectedIds = new Set(detectedInClause.map((d) => d.pattern.id));
  const availablePatterns = BUILTIN_PATTERNS.filter((p) => p.language === lang);
  const otherPatterns = availablePatterns.filter((p) => !detectedIds.has(p.id));
  const res = state.patternResults;

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Buscador de oraciones con la misma estructura (${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'})</h3>
      <p>Elige la <strong>oración (cláusula)</strong> concreta del versículo y busca otras oraciones con su misma estructura gramatical (sin sesgo doctrinal). Clasifica en EXACTA, ALTA, PARCIAL y CONTEXTUAL.</p>

      ${clauses.length ? `
        <div style="margin-bottom:10px;display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">1. Oración del versículo actual:</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${clauses.map((cl) => {
              const active = cl.index === selectedClauseIdx;
              return `
                <button type="button" data-studio-clause="${cl.index}"
                  style="text-align:left;cursor:pointer;padding:8px 10px;border-radius:10px;border:1.5px solid ${active ? 'var(--primary)' : 'var(--border)'};background:${active ? 'var(--primary-container)' : 'var(--bg)'};color:var(--text-primary);display:flex;flex-direction:column;gap:2px;">
                  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
                    <strong style="font-size:12.5px;color:${active ? 'var(--primary)' : 'var(--text-primary)'}">${esc(cl.label)}${active ? ' · Seleccionada' : ''}</strong>
                    <span class="ext-tag">${esc(cl.signature.shortTag)}</span>
                  </div>
                  <div class="${isHeb ? 'ext-hebrew' : 'ext-greek'}" style="font-size:15px;font-weight:600;direction:${isHeb ? 'rtl' : 'ltr'};">${esc(cl.originalText)}</div>
                  <div style="font-size:11.5px;color:var(--text-muted);">
                    ${cl.translitText ? `<span style="font-style:italic">${esc(cl.translitText)}</span>` : ''}
                    ${cl.translitText && cl.glossText ? ' · ' : ''}
                    ${cl.glossText ? `«${esc(cl.glossText)}»` : ''}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="ext-controls-bar" style="margin-bottom:10px;border:none;padding:0;background:transparent;">
        <div class="ext-field">
          <label for="pat-select">2. Estructura a buscar</label>
          <select id="pat-select" class="ext-select">
            <option value="AUTO_CLAUSE"${state.patternId === 'AUTO_CLAUSE' ? ' selected' : ''}>Estructura de esta oración: ${esc(activeClause?.signature?.summaryLabel || 'automática')}</option>
            ${detectedInClause.length ? `<optgroup label="Detectadas en esta oración">
              ${detectedInClause.map((d) => `<option value="${esc(d.pattern.id)}"${d.pattern.id === state.patternId ? ' selected' : ''}>${esc(d.pattern.label)}</option>`).join('')}
            </optgroup>` : ''}
            <optgroup label="Otros patrones (${isHeb ? 'hebreo' : 'griego'})">
              ${otherPatterns.map((p) => `<option value="${esc(p.id)}"${p.id === state.patternId ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}
            </optgroup>
          </select>
        </div>
        <div class="ext-field">
          <label for="pat-scope">Alcance</label>
          <select id="pat-scope" class="ext-select">
            <option value="current"${state.patternScope === 'current' ? ' selected' : ''}>Libro actual</option>
            ${lang === 'greek'
              ? `<option value="sample_nt"${state.patternScope === 'sample_nt' ? ' selected' : ''}>Muestra NT (Juan, Tito, Mateo, Romanos)</option>`
              : `<option value="sample_ot"${state.patternScope === 'sample_ot' ? ' selected' : ''}>Muestra AT hebreo (Génesis, Éxodo, Rut)</option>`}
          </select>
        </div>
        <div class="ext-field">
          <label for="pat-sort">Orden</label>
          <select id="pat-sort" class="ext-select">
            <option value="SCORE"${state.patternSort === 'SCORE' ? ' selected' : ''}>Clase de coincidencia</option>
            <option value="BOOK"${state.patternSort === 'BOOK' ? ' selected' : ''}>Orden bíblico (libro/cap/vers)</option>
          </select>
        </div>
        <div class="ext-field">
          <button type="button" id="pat-run-btn" class="ext-btn ext-btn-primary">Buscar oraciones</button>
        </div>
      </div>

      <details style="margin-top:8px;">
        <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--primary);">Búsqueda morfológica libre (${lang === 'hebrew' ? 'categorías hebreas' : 'categorías griegas'})</summary>
        <div class="ext-controls-bar" style="margin-top:8px;margin-bottom:8px;">
          <div class="ext-field">
            <label for="cc-pos">Categoría (POS)</label>
            <select id="cc-pos" class="ext-select">
              <option value="">(cualquiera)</option>
              <option value="noun">Sustantivo</option>
              <option value="verb">Verbo</option>
              <option value="adjective">Adjetivo</option>
              <option value="pronoun">Pronombre</option>
              <option value="preposition">Preposición</option>
              <option value="participle">Participio</option>
              ${lang === 'hebrew' ? '<option value="dir_obj_marker">Marcador אֵת</option>' : '<option value="article">Artículo</option><option value="infinitive">Infinitivo</option>'}
            </select>
          </div>
          ${lang === 'greek' ? `
            <div class="ext-field"><label for="cc-case">Caso</label>
              <select id="cc-case" class="ext-select">
                <option value="">(cualquiera)</option>
                <option value="nominativo">Nominativo</option>
                <option value="genitivo">Genitivo</option>
                <option value="dativo">Dativo</option>
                <option value="acusativo">Acusativo</option>
                <option value="vocativo">Vocativo</option>
              </select>
            </div>
            <div class="ext-field"><label for="cc-tense">Tiempo</label>
              <select id="cc-tense" class="ext-select">
                <option value="">(cualquiera)</option>
                <option value="presente">Presente</option>
                <option value="imperfecto">Imperfecto</option>
                <option value="aoristo">Aoristo</option>
                <option value="futuro">Futuro</option>
                <option value="perfecto">Perfecto</option>
              </select>
            </div>` : `
            <div class="ext-field"><label for="cc-binyan">Binyan</label>
              <select id="cc-binyan" class="ext-select">
                <option value="">(cualquiera)</option>
                <option value="Qal">Qal</option>
                <option value="Nifal">Nifal</option>
                <option value="Piel">Piel</option>
                <option value="Pual">Pual</option>
                <option value="Hifil">Hifil</option>
                <option value="Hofal">Hofal</option>
                <option value="Hitpael">Hitpael</option>
              </select>
            </div>
            <div class="ext-field"><label for="cc-state">Estado</label>
              <select id="cc-state" class="ext-select">
                <option value="">(cualquiera)</option>
                <option value="absoluto">Absoluto</option>
                <option value="constructo">Constructo</option>
              </select>
            </div>`}
          <div class="ext-field">
            <label for="cc-lemma">Lema exacto</label>
            <input id="cc-lemma" class="ext-input" type="text" placeholder="opcional" value="${esc(state.customCriteria.lemma)}">
          </div>
          <div class="ext-field">
            <button type="button" id="cc-run-btn" class="ext-btn">Ejecutar libre</button>
          </div>
        </div>
      </details>
    </div>

    ${res ? `<div class="ext-card">
      <h3>Resultados: ${res.totalMatches} oración(es) en ${res.totalScannedClauses || 0} oraciones analizadas (${res.totalScannedVerses} vers.)</h3>
      <p>${Object.entries(res.countsByClass || {}).map(([k, v]) => `<span class="ext-tag">${esc(k)}: ${v}</span>`).join(' ') || 'Sin coincidencias en el alcance seleccionado.'}</p>
      <div class="ext-table-wrap"><table class="ext-table">
        <thead><tr><th>Referencia y oración</th><th>Clase</th><th>Oración coincidente</th><th>Acciones</th></tr></thead>
        <tbody>
          ${res.results.slice(0, 60).map((r, i) => `<tr>
            <td><strong>${esc(r.ref)}</strong><br><small style="color:var(--text-muted);">${esc(r.clauseLabel || '')}</small></td>
            <td><span class="ext-tag ${r.matchClass === 'COINCIDENCIA_EXACTA' ? 'ext-tag-secondary' : ''}">${esc(r.matchClass)}</span></td>
            <td>
              <div class="${lang === 'hebrew' ? 'ext-hebrew' : 'ext-greek'}" style="font-weight:700;direction:${lang === 'hebrew' ? 'rtl' : 'ltr'};">${esc(r.clauseOriginal || r.originalText || r.structureLabel)}</div>
              <div style="font-size:11.5px;color:var(--text-secondary);">
                ${r.clauseTranslit ? `<span style="font-style:italic">${esc(r.clauseTranslit)}</span>` : ''}
                ${r.clauseTranslit && r.clauseGloss ? ' · ' : ''}
                ${r.clauseGloss ? `«${esc(r.clauseGloss)}»` : ''}
              </div>
              <div style="margin-top:3px;">
                ${(r.matchedWords || []).length
                  ? formatMatchedWordsLine(r.matchedWords, lang === 'hebrew')
                  : ''}
              </div>
              <small style="font-family:var(--font-sans);color:var(--text-muted);">Coincide: ${esc(r.sharedFeatures.join(' · '))}</small>
              ${(r.differences || []).length ? `<br><small style="font-family:var(--font-sans);color:var(--tertiary);">Diferencia: ${esc(r.differences.join(' · '))}</small>` : ''}
            </td>
            <td style="white-space:nowrap;">
              <button type="button" class="ext-btn ext-btn-sm" data-open-ref="${esc(r.bookId)}|${esc(r.chapterKey)}|${esc(r.verseKey)}">Ir</button>
              <button type="button" class="ext-btn ext-btn-sm" data-cmp-slot="A" data-res-idx="${i}">Fijar A</button>
              <button type="button" class="ext-btn ext-btn-sm" data-cmp-slot="B" data-res-idx="${i}">Fijar B</button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table></div>
      ${res.results.length ? '<div class="ext-banner ext-banner-warn" style="margin-top:10px;">Una semejanza estructural entre oraciones NO garantiza idéntico significado contextual. Verifica el contexto antes de sacar conclusiones.</div>' : ''}
    </div>` : '<div class="ext-empty">Selecciona una oración y pulsa «Buscar oraciones» para recorrer el corpus local.</div>'}
  `;

  for (const b of els.panel.querySelectorAll('[data-studio-clause]')) {
    b.addEventListener('click', () => {
      state.clauseIndex = Number(b.dataset.studioClause);
      state.patternId = 'AUTO_CLAUSE';
      state.patternResults = null;
      renderPatternsTab();
    });
  }
  document.getElementById('pat-select').addEventListener('change', (e) => { state.patternId = e.target.value; });
  document.getElementById('pat-scope').addEventListener('change', (e) => { state.patternScope = e.target.value; });
  document.getElementById('pat-sort').addEventListener('change', (e) => { state.patternSort = e.target.value; });
  document.getElementById('pat-run-btn').addEventListener('click', runPatternSearch);
  document.getElementById('cc-run-btn').addEventListener('click', runCustomSearch);

  for (const btn of els.panel.querySelectorAll('[data-open-ref]')) {
    btn.addEventListener('click', async () => {
      const [bookId, ch, v] = btn.dataset.openRef.split('|');
      state.bookId = bookId;
      state.edition = isOtBook(bookId) ? (lang === 'hebrew' ? 'HEBREW' : 'LXX') : state.edition;
      state.chapterKey = ch;
      state.verseKey = v;
      populateBookSelect();
      await loadActiveVerse();
    });
  }
  for (const btn of els.panel.querySelectorAll('[data-cmp-slot]')) {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.resIdx);
      const item = state.patternResults?.results?.[idx];
      if (!item) return;
      if (btn.dataset.cmpSlot === 'A') state.compareSelectionA = item;
      else state.compareSelectionB = item;
      if (state.compareSelectionA && state.compareSelectionB) {
        state.compareResult = comparePatterns(state.compareSelectionA, state.compareSelectionB);
      }
      setStatus(`Fijado ${item.ref} como construcción ${btn.dataset.cmpSlot} para comparar.`, 'ok');
    });
  }
}

async function getScopeBooks(scope, lang) {
  if (scope === 'current' && state.currentBook) return [state.currentBook];
  const ids = scope === 'sample_nt'
    ? ['nt_jhn', 'nt_tit', 'nt_mat', 'nt_rom']
    : scope === 'sample_ot'
      ? ['lxx_gen', 'lxx_exod', 'lxx_ruth']
      : [state.bookId];
  const out = [];
  for (const id of ids) {
    const ed = lang === 'hebrew' ? 'HEBREW' : (isOtBook(id) ? 'LXX' : 'NT_TAGNT');
    out.push(await loadBookEdition(id, ed));
  }
  return out;
}

async function runPatternSearch() {
  const lang = activeLanguage();
  setStatus('Segmentando y buscando oraciones con la misma estructura gramatical…');
  try {
    const books = await getScopeBooks(state.patternScope, lang);
    const clauses = splitVerseIntoClauses(state.currentWords, lang);
    const cIdx = (state.clauseIndex !== null && state.clauseIndex >= 0 && state.clauseIndex < clauses.length)
      ? state.clauseIndex
      : getDefaultClauseIndex(clauses);
    const targetClause = clauses[cIdx] || null;

    state.patternResults = searchSimilarClausesInBooks({
      books,
      targetClause,
      patternId: state.patternId || 'AUTO_CLAUSE',
      maxResults: 150,
      sortBy: state.patternSort,
      excludeClauseRef: targetClause ? {
        bookId: state.bookId,
        chapterKey: state.chapterKey,
        verseKey: state.verseKey,
        clauseIndex: targetClause.index
      } : null
    });
    if (state.patternResults.results.length >= 2 && !state.compareSelectionA && !state.compareSelectionB) {
      state.compareSelectionA = state.patternResults.results[0];
      state.compareSelectionB = state.patternResults.results[1];
      state.compareResult = comparePatterns(state.compareSelectionA, state.compareSelectionB);
    }
    setStatus(`Búsqueda completada: ${state.patternResults.totalMatches} oración(es) en ${state.patternResults.totalScannedClauses} oraciones (${state.patternResults.totalScannedVerses} vers.).`, 'ok');
  } catch (err) {
    setStatus(`Error en búsqueda de oraciones: ${err.message}`, 'warn');
  }
  renderPatternsTab();
}

async function runCustomSearch() {
  const lang = activeLanguage();
  const criteria = {
    language: lang,
    pos: document.getElementById('cc-pos')?.value || '',
    case: document.getElementById('cc-case')?.value || '',
    tense: document.getElementById('cc-tense')?.value || '',
    binyan: document.getElementById('cc-binyan')?.value || '',
    state: document.getElementById('cc-state')?.value || '',
    lemma: (document.getElementById('cc-lemma')?.value || '').trim(),
    allowPartial: true
  };
  state.customCriteria = criteria;
  setStatus('Ejecutando búsqueda morfológica libre por oración…');
  try {
    const books = await getScopeBooks(state.patternScope, lang);
    state.patternResults = searchSimilarClausesInBooks({
      books,
      customCriteria: criteria,
      maxResults: 150,
      sortBy: state.patternSort
    });
    setStatus(`Búsqueda libre completada: ${state.patternResults.totalMatches} coincidencia(s).`, 'ok');
  } catch (err) {
    setStatus(`Error en búsqueda libre: ${err.message}`, 'warn');
  }
  renderPatternsTab();
}

function renderCompareTab() {
  const pCmp = state.compareResult;
  const cCmp = state.contextCompareResult;
  const lang = activeLanguage();
  const sameLangBooks = state.catalog.filter((b) => (lang === 'hebrew' ? isOtBook(b.id) : true));

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Comparador de contexto entre el pasaje actual y otro versículo</h3>
      <p>Compara versículos vecinos, lemas/Strong compartidos y diferencias de perfil clausal usando datos reales del corpus.</p>
      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:8px;">
        <div class="ext-field">
          <label for="cmp-book">Libro destino</label>
          <select id="cmp-book" class="ext-select">
            ${sameLangBooks.map((b) => `<option value="${esc(b.id)}"${b.id === state.compareTargetBookId ? ' selected' : ''}>${esc(b.nameEs)}</option>`).join('')}
          </select>
        </div>
        <div class="ext-field">
          <label for="cmp-ch">Capítulo</label>
          <input id="cmp-ch" class="ext-input" type="number" min="1" value="${esc(state.compareTargetChapter)}">
        </div>
        <div class="ext-field">
          <label for="cmp-vs">Versículo</label>
          <input id="cmp-vs" class="ext-input" type="number" min="1" value="${esc(state.compareTargetVerse)}">
        </div>
        <div class="ext-field">
          <button type="button" id="cmp-ctx-btn" class="ext-btn ext-btn-primary">Comparar contextos</button>
        </div>
      </div>
      ${cCmp?.valid ? `<div class="ext-grid" style="margin-top:12px;">
        <div class="ext-step-block">
          <h4>Origen: ${esc(cCmp.sourceRef)}</h4>
          <p><strong>Perfil:</strong> ${esc(cCmp.sourceProfile.discourseHint)}</p>
          <p><strong>Verbos finitos:</strong> ${cCmp.sourceProfile.finiteVerbs} · <strong>Participios:</strong> ${cCmp.sourceProfile.participles} · <strong>Preposiciones:</strong> ${cCmp.sourceProfile.prepositions}</p>
          <p><strong>Vecinos:</strong> ${cCmp.sourceNeighbors.prev.map((n) => esc(n.ref)).join(', ') || '—'} / ${cCmp.sourceNeighbors.next.map((n) => esc(n.ref)).join(', ') || '—'}</p>
        </div>
        <div class="ext-step-block">
          <h4>Destino: ${esc(cCmp.targetRef)}</h4>
          <p><strong>Perfil:</strong> ${esc(cCmp.targetProfile.discourseHint)}</p>
          <p><strong>Verbos finitos:</strong> ${cCmp.targetProfile.finiteVerbs} · <strong>Participios:</strong> ${cCmp.targetProfile.participles} · <strong>Preposiciones:</strong> ${cCmp.targetProfile.prepositions}</p>
          <p><strong>Vecinos:</strong> ${cCmp.targetNeighbors.prev.map((n) => esc(n.ref)).join(', ') || '—'} / ${cCmp.targetNeighbors.next.map((n) => esc(n.ref)).join(', ') || '—'}</p>
        </div>
      </div>
      <p style="margin-top:8px;"><strong>Lemas compartidos:</strong> ${esc(cCmp.sharedLemmas.join(', ') || 'ninguno')} · <strong>Strong compartidos:</strong> ${esc(cCmp.sharedStrongs.join(', ') || 'ninguno')}</p>
      ${cCmp.structuralDifferences.length ? `<h4>Diferencias estructurales</h4><ul class="ext-list">${cCmp.structuralDifferences.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '<p>Sin diferencias estructurales destacadas en el perfil básico.</p>'}
      <div class="ext-banner ext-banner-warn" style="margin-top:8px;">${esc(cCmp.limitations.join(' '))}</div>` : ''}
    </div>

    <div class="ext-card">
      <h3>Comparación estructural de dos patrones fijados (A y B)</h3>
      <p>Fija dos coincidencias desde la pestaña «Buscador de patrones» con los botones «Fijar A» y «Fijar B».</p>
      ${pCmp?.valid ? `
        <div class="ext-grid">
          <div class="ext-step-block"><h4>A: ${esc(pCmp.refA)}</h4><p>${esc(pCmp.structureA)}</p><p class="ext-mono">Orden POS: ${esc(pCmp.posOrderA.join(' → '))}</p></div>
          <div class="ext-step-block"><h4>B: ${esc(pCmp.refB)}</h4><p>${esc(pCmp.structureB)}</p><p class="ext-mono">Orden POS: ${esc(pCmp.posOrderB.join(' → '))}</p></div>
        </div>
        <p style="margin-top:8px;"><strong>Métrica transparente:</strong> ${esc(pCmp.transparencyMetric.name)} = <strong>${pCmp.transparencyMetric.ratio}</strong> (${pCmp.transparencyMetric.sharedCount}/${pCmp.transparencyMetric.unionCount}, fórmula: <code>${esc(pCmp.transparencyMetric.formula)}</code>)</p>
        <p><strong>Rasgos compartidos:</strong> ${esc(pCmp.sharedFeatures.join(' · ') || 'ninguno')}</p>
        <p><strong>Solo en A:</strong> ${esc(pCmp.onlyInA.join(' · ') || '—')} · <strong>Solo en B:</strong> ${esc(pCmp.onlyInB.join(' · ') || '—')}</p>
        <h4>Conclusiones permitidas</h4>
        <ul class="ext-list">${pCmp.conclusionsPermitted.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <h4>Conclusiones NO justificadas</h4>
        <ul class="ext-list">${pCmp.conclusionsNotJustified.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="ext-banner ext-banner-warn">${esc(pCmp.transparencyMetric.warning)}</div>
      ` : '<div class="ext-empty">Aún no se han fijado dos construcciones para comparar.</div>'}
    </div>
  `;

  document.getElementById('cmp-ctx-btn').addEventListener('click', async () => {
    const bId = document.getElementById('cmp-book').value;
    const ch = document.getElementById('cmp-ch').value.trim();
    const vs = document.getElementById('cmp-vs').value.trim();
    state.compareTargetBookId = bId;
    state.compareTargetChapter = ch;
    state.compareTargetVerse = vs;
    try {
      const ed = isOtBook(bId) ? (lang === 'hebrew' ? 'HEBREW' : 'LXX') : 'NT_TAGNT';
      const targetBook = await loadBookEdition(bId, ed);
      const targetWords = extractWordsForVerse(targetBook, ch, vs);
      if (!targetWords.length) {
        setStatus(`El pasaje destino ${bId} ${ch}:${vs} no existe en esa edición.`, 'warn');
        return;
      }
      const targetCtx = buildVerseContextSnapshot({ book: targetBook, chapterKey: ch, verseKey: vs, words: targetWords, radius: 1 });
      state.contextCompareResult = compareVerseContexts(state.currentContext, targetCtx);
      setStatus(`Contextos comparados: ${state.currentContext.ref} vs. ${targetCtx.ref}.`, 'ok');
    } catch (err) {
      setStatus(`No se pudo cargar el pasaje destino: ${err.message}`, 'warn');
    }
    renderCompareTab();
  });
}

function renderRulesTab() {
  const summary = summarizeRuleCatalog(state.ruleCatalog);
  const filtered = queryRules(state.ruleCatalog, {
    language: state.ruleLanguageFilter,
    sourceType: state.ruleSourceFilter,
    search: state.ruleSearch
  });
  const conceptsObj = activeLanguage() === 'hebrew' ? state.hebrewConcepts : state.greekConcepts;
  const progress = loadLearningProgress();

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Explorador de reglas gramaticales (solo lectura) <span class="ext-tag">${summary.total} reglas</span></h3>
      <p>Griego: ${summary.byLanguage.greek || 0} · Hebreo: ${summary.byLanguage.hebrew || 0}. Combina <code>data/greek_grammar_rules.json</code> y las bases de conocimiento del motor experto sin alterarlas.</p>
      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:10px;">
        <div class="ext-field">
          <label for="rl-lang">Idioma</label>
          <select id="rl-lang" class="ext-select">
            <option value="all"${state.ruleLanguageFilter === 'all' ? ' selected' : ''}>Todos</option>
            <option value="greek"${state.ruleLanguageFilter === 'greek' ? ' selected' : ''}>Griego Koiné</option>
            <option value="hebrew"${state.ruleLanguageFilter === 'hebrew' ? ' selected' : ''}>Hebreo Bíblico</option>
          </select>
        </div>
        <div class="ext-field">
          <label for="rl-src">Fuente</label>
          <select id="rl-src" class="ext-select">
            <option value="all"${state.ruleSourceFilter === 'all' ? ' selected' : ''}>Todas</option>
            ${Object.keys(summary.bySource).map((s) => `<option value="${esc(s)}"${state.ruleSourceFilter === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="ext-field">
          <label for="rl-search">Filtrar</label>
          <input id="rl-search" class="ext-input" type="text" placeholder="Ej. genitivo, binyan, artículo…" value="${esc(state.ruleSearch)}">
        </div>
      </div>
      ${filtered.slice(0, 30).map((r) => `<details style="margin-bottom:6px;border:1px solid var(--border);border-radius:8px;padding:8px 12px;background:var(--bg);">
        <summary style="cursor:pointer;font-size:13px;font-weight:600;">${esc(r.title)} <span class="ext-tag">${esc(r.language)}</span> <span class="ext-tag">${esc(r.sourceType)}</span></summary>
        <p style="margin-top:6px;">${esc(state.level === 'SIMPLE' ? (r.simpleSummary || r.detailedExplanation) : state.level === 'TECHNICAL' ? (r.rigorNote || r.detailedExplanation) : (r.detailedExplanation || r.simpleSummary))}</p>
        ${r.exceptions?.length ? `<p><strong>Excepciones / rigor:</strong> ${esc(r.exceptions.join(' · '))}</p>` : ''}
        <p><strong>Cuándo NO aplicar:</strong> ${esc(r.nonMatchingGuidance)}</p>
        <p><strong>Limitaciones:</strong> ${esc(r.limitations)}</p>
      </details>`).join('') || '<div class="ext-empty">No hay reglas que coincidan con el filtro.</div>'}
    </div>

    ${conceptsObj ? `<div class="ext-card">
      <h3>${esc(conceptsObj.title)} <span class="ext-tag ext-tag-primary">${conceptsObj.language === 'hebrew' ? 'Independiente (sin casos griegos)' : 'Griego Koiné'}</span></h3>
      <p>${esc(conceptsObj.note)}</p>
      <div class="ext-grid">
        ${conceptsObj.concepts.map((c) => {
          const text = state.level === 'SIMPLE' ? c.simple : state.level === 'TECHNICAL' ? c.technical : c.intermediate;
          const reviewed = Boolean(progress.reviewedConcepts[c.id]);
          return `<div style="border:1px solid var(--border);border-radius:10px;padding:12px;background:var(--bg);">
            <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">
              <strong>${esc(c.title)}</strong>
              <button type="button" class="ext-btn ext-btn-sm" data-review-concept="${esc(c.id)}">${reviewed ? 'Revisado ✓' : 'Marcar'}</button>
            </div>
            <p style="margin-top:6px;">${esc(text)}</p>
            ${c.examples?.length ? `<p class="${conceptsObj.language === 'hebrew' ? 'ext-hebrew' : 'ext-greek'}" style="font-size:14px;">${esc(c.examples[0].text)} <small style="font-family:var(--font-sans);color:var(--text-muted);">(${esc(c.examples[0].ref)})</small></p>` : ''}
            <p style="font-size:12px;color:var(--text-muted);"><strong>Límite:</strong> ${esc(c.limitations)}</p>
          </div>`;
        }).join('')}
      </div>
    </div>` : ''}
  `;

  document.getElementById('rl-lang').addEventListener('change', (e) => { state.ruleLanguageFilter = e.target.value; renderRulesTab(); });
  document.getElementById('rl-src').addEventListener('change', (e) => { state.ruleSourceFilter = e.target.value; renderRulesTab(); });
  document.getElementById('rl-search').addEventListener('input', (e) => { state.ruleSearch = e.target.value; renderRulesTab(); });
  for (const b of els.panel.querySelectorAll('[data-review-concept]')) {
    b.addEventListener('click', () => {
      markConceptReviewed(b.dataset.reviewConcept);
      updateProgressFooter();
      renderRulesTab();
    });
  }
}

function renderBars(entries, maxItems = 10, labelClass = '') {
  const slice = (entries || []).slice(0, maxItems);
  const maxVal = slice.reduce((m, x) => Math.max(m, x.count), 1);
  return slice.map((e) => {
    const pct = Math.max(2, Math.round((e.count / maxVal) * 100));
    return `<div class="ext-bar-row">
      <span class="${labelClass}">${esc(e.key)}</span>
      <div class="ext-bar-track"><div class="ext-bar-fill" style="width:${pct}%"></div></div>
      <span class="ext-mono" style="text-align:right;">${e.count}</span>
    </div>`;
  }).join('');
}

function renderStatsTab() {
  const lang = activeLanguage();
  const s = state.statsResult;

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Estadísticas lingüísticas reales del corpus (${lang === 'hebrew' ? 'Hebreo Bíblico' : 'Griego Koiné'})</h3>
      <p>Calculadas directamente sobre los libros locales cargados. Nunca se inventan cifras ni se confunde frecuencia con corrección gramatical.</p>
      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:8px;">
        <div class="ext-field">
          <label for="st-scope">Alcance</label>
          <select id="st-scope" class="ext-select">
            <option value="current"${state.statsScope === 'current' ? ' selected' : ''}>Libro actual</option>
            ${lang === 'greek'
              ? `<option value="sample_nt"${state.statsScope === 'sample_nt' ? ' selected' : ''}>Muestra NT (Juan, Tito, Mateo, Romanos)</option>`
              : `<option value="sample_ot"${state.statsScope === 'sample_ot' ? ' selected' : ''}>Muestra AT hebreo (Génesis, Éxodo, Rut)</option>`}
          </select>
        </div>
        <div class="ext-field">
          <button type="button" id="st-run-btn" class="ext-btn ext-btn-primary">Calcular estadísticas</button>
        </div>
      </div>
    </div>

    ${s ? `
      <div class="ext-banner ext-banner-warn">${esc(s.lex.warning)}</div>
      <div class="ext-grid">
        <div class="ext-card">
          <h3>Resumen del alcance</h3>
          <p><strong>Libros:</strong> ${s.lex.scannedBooks} · <strong>Versículos:</strong> ${s.lex.scannedVerses}</p>
          <p><strong>Tokens totales:</strong> ${s.lex.totalTokens}</p>
          <p><strong>Formas únicas:</strong> ${s.lex.uniqueForms} · <strong>Lemas únicos:</strong> ${s.lex.uniqueLemmas}</p>
          <h4>Tokens por libro</h4>
          ${renderBars(s.lex.tokensByBook, 12)}
        </div>
        <div class="ext-card">
          <h3>Categorías gramaticales (POS)</h3>
          ${renderBars(s.morph.pos, 12)}
        </div>
        <div class="ext-card">
          <h3>Lemas más frecuentes</h3>
          ${renderBars(s.lex.topLemmas, 12, lang === 'hebrew' ? 'ext-hebrew' : 'ext-greek')}
        </div>
        <div class="ext-card">
          <h3>${lang === 'hebrew' ? 'Distribución por binyan' : 'Distribución por caso'}</h3>
          ${renderBars(lang === 'hebrew' ? s.morph.distributions.binyan : s.morph.distributions.case, 10)}
          <h4>${lang === 'hebrew' ? 'Conjugaciones verbales' : 'Tiempos verbales'}</h4>
          ${renderBars(lang === 'hebrew' ? s.morph.distributions.conjugation : s.morph.distributions.tense, 10)}
        </div>
      </div>
      <div class="ext-card">
        <h3>Frecuencia de construcciones predefinidas</h3>
        <div class="ext-table-wrap"><table class="ext-table">
          <thead><tr><th>Construcción</th><th>Categoría</th><th>Total</th><th>Desglose</th></tr></thead>
          <tbody>
            ${s.constructions.patterns.map((p) => `<tr>
              <td>${esc(p.label)}</td>
              <td><span class="ext-tag">${esc(p.category)}</span></td>
              <td class="ext-mono"><strong>${p.totalMatches}</strong></td>
              <td>${Object.entries(p.countsByClass || {}).map(([k, v]) => `<span class="ext-tag">${esc(k)}: ${v}</span>`).join(' ') || '—'}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>
    ` : '<div class="ext-empty">Pulsa «Calcular estadísticas» para procesar el corpus real en memoria.</div>'}
  `;

  document.getElementById('st-scope').addEventListener('change', (e) => { state.statsScope = e.target.value; });
  document.getElementById('st-run-btn').addEventListener('click', async () => {
    setStatus('Calculando estadísticas reales sobre el corpus local…');
    try {
      const books = await getScopeBooks(state.statsScope, lang);
      state.statsResult = {
        lex: computeWordAndLemmaStats(books, lang, 15),
        morph: computeMorphDistribution(books, lang),
        constructions: computeConstructionDistribution(books, lang)
      };
      setStatus(`Estadísticas calculadas sobre ${state.statsResult.lex.scannedVerses} versículo(s) (${state.statsResult.lex.totalTokens} palabras).`, 'ok');
    } catch (err) {
      setStatus(`Error calculando estadísticas: ${err.message}`, 'warn');
    }
    renderStatsTab();
  });
}

function renderPracticeTab() {
  const progress = loadLearningProgress();
  const summary = getLearningSummary(progress);
  const exercises = state.currentExercises || [];

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Práctica contextual opcional <span class="ext-tag ext-tag-primary">100 % local</span></h3>
      <p>Ejercicios generados únicamente a partir de los datos verificables del versículo actual. Tu progreso se guarda en <code>localStorage</code> del navegador.</p>
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span><strong>Resumen:</strong> ${summary.totalCorrect}/${summary.totalAttempted} correctas (${summary.accuracyPercent}%) · ${summary.visitedVersesCount} versículos visitados</span>
        <button type="button" id="prac-reset-btn" class="ext-btn ext-btn-sm">Reiniciar progreso local</button>
      </div>
    </div>

    ${exercises.length ? exercises.map((ex, idx) => {
      const saved = progress.completedExercises[ex.id];
      return `<article class="ext-card">
        <h3>Ejercicio ${idx + 1}: ${esc(ex.kind.replace(/_/g, ' '))}</h3>
        <p>${esc(ex.prompt)}</p>
        <div>
          ${ex.options.map((opt) => {
            let cls = 'ext-option-btn';
            if (saved) {
              if (opt === ex.correctAnswer) cls += ' correct';
              else if (opt === saved.chosen && !saved.correct) cls += ' wrong';
            }
            return `<button type="button" class="${cls}" data-ex-id="${esc(ex.id)}" data-opt="${esc(opt)}">${esc(opt)}</button>`;
          }).join('')}
        </div>
        ${saved ? `<div class="ext-banner ${saved.correct ? 'ext-banner-neutral' : 'ext-banner-warn'}" style="margin-top:8px;">
          <strong>${saved.correct ? 'Correcto.' : `Respuesta registrada: ${esc(saved.chosen)}.`}</strong> ${esc(ex.explanation)}
          <br><small>Fuente: ${esc(ex.evidence.layer)}${ex.evidence.morphCode ? ` · código ${esc(ex.evidence.morphCode)}` : ''}</small>
        </div>` : ''}
      </article>`;
    }).join('') : '<div class="ext-empty">No hay suficientes datos morfológicos para generar ejercicios confiables en este versículo.</div>'}
  `;

  document.getElementById('prac-reset-btn').addEventListener('click', () => {
    resetLearningProgress();
    updateProgressFooter();
    renderPracticeTab();
  });

  for (const btn of els.panel.querySelectorAll('[data-ex-id]')) {
    btn.addEventListener('click', () => {
      const ex = exercises.find((e) => e.id === btn.dataset.exId);
      if (!ex) return;
      recordExerciseAttempt({
        exerciseId: ex.id,
        verseId: ex.verseId,
        language: ex.language,
        chosen: btn.dataset.opt,
        correctAnswer: ex.correctAnswer
      });
      updateProgressFooter();
      renderPracticeTab();
    });
  }
}

function initTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem(THEME_KEY) || 'light'; } catch { /* noop */ }
  document.body.classList.toggle('dark', saved === 'dark');
  els.themeToggle.textContent = saved === 'dark' ? 'Modo claro' : 'Modo oscuro';
}

function toggleTheme() {
  const isDark = document.body.classList.toggle('dark');
  try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch { /* noop */ }
  els.themeToggle.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
}

async function bootstrap() {
  els.bookSelect = document.getElementById('ext-book-select');
  els.editionSelect = document.getElementById('ext-edition-select');
  els.chapterSelect = document.getElementById('ext-chapter-select');
  els.verseSelect = document.getElementById('ext-verse-select');
  els.statusBar = document.getElementById('ext-status-bar');
  els.verseHero = document.getElementById('ext-verse-hero');
  els.panel = document.getElementById('ext-panel');
  els.themeToggle = document.getElementById('ext-theme-toggle');
  els.progressFooter = document.getElementById('ext-progress-footer');
  els.backLink = document.getElementById('ext-back-link');
  els.openCurrentLink = document.getElementById('ext-open-current-link');

  // Restaurar el versículo exacto enviado desde el lector principal
  const urlParams = readVerseParamsFromUrl();
  if (urlParams?.bookId) {
    state.bookId = urlParams.bookId;
    state.chapterKey = urlParams.chapterKey || '1';
    state.verseKey = urlParams.verseKey || '1';
    state.edition = urlParams.edition || defaultEditionForBook(state.bookId);
    state.mode = urlParams.mode || 'CORPUS';
    state.ntMode = urlParams.ntMode || 'HGIB';
    state.originVerse = {
      bookId: state.bookId,
      chapterKey: state.chapterKey,
      verseKey: state.verseKey,
      edition: state.edition,
      mode: state.mode,
      ntMode: state.ntMode,
      refLabel: urlParams.refLabel || ''
    };
  }

  initTheme();
  els.themeToggle.addEventListener('click', toggleTheme);

  for (const btn of document.querySelectorAll('.ext-level-btn')) {
    btn.addEventListener('click', () => {
      state.level = btn.dataset.level;
      for (const b of document.querySelectorAll('.ext-level-btn')) {
        b.classList.toggle('active', b === btn);
      }
      renderActiveTab();
    });
  }

  for (const btn of document.querySelectorAll('.ext-tab')) {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      renderActiveTab();
    });
  }

  els.bookSelect.addEventListener('change', async () => {
    state.bookId = els.bookSelect.value;
    state.edition = defaultEditionForBook(state.bookId);
    state.chapterKey = '1';
    state.verseKey = '1';
    state.patternResults = null;
    state.statsResult = null;
    await loadActiveVerse();
  });

  els.editionSelect.addEventListener('change', async () => {
    state.edition = els.editionSelect.value;
    state.patternResults = null;
    state.statsResult = null;
    await loadActiveVerse();
  });

  els.chapterSelect.addEventListener('change', async () => {
    state.chapterKey = els.chapterSelect.value;
    state.verseKey = '1';
    await loadActiveVerse();
  });

  els.verseSelect.addEventListener('change', async () => {
    state.verseKey = els.verseSelect.value;
    await loadActiveVerse();
  });

  try {
    const [catalog, rawRules, greekConcepts, hebrewConcepts] = await Promise.all([
      fetchLocalData('bible_catalog.json'),
      fetchLocalData('greek_grammar_rules.json').catch(() => []),
      fetch('./pedagogy/greek-concepts.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('./pedagogy/hebrew-concepts.json').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    ]);
    state.catalog = catalog;
    state.ruleCatalog = buildReadOnlyRuleCatalog(rawRules);
    state.greekConcepts = greekConcepts;
    state.hebrewConcepts = hebrewConcepts;
    populateBookSelect();
    await loadActiveVerse();
  } catch (err) {
    setStatus(`Error inicializando la extensión: ${err.message}`, 'warn');
  }
}

bootstrap();
