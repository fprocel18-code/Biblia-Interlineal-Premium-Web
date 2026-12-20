/**
 * Cliente web unificado para las 9 Calculadoras Lingüísticas y el Árbol Sintáctico Interactivo.
 * 100 % local, solo lectura sobre el proyecto original y extensiones previas.
 */
import {
  fetchCalcData,
  buildMaculaLookupMap,
  matchMaculaTokens,
  extractWordsForVerse,
  runExistingExpertEngine,
  resolveParallelVerseRow,
  EXPLANATION_LEVELS,
  BUILTIN_PATTERNS,
  splitVerseIntoClauses,
  getDefaultClauseIndex,
  buildNeutralComparisonReport,
  buildEvidenceChain,
  buildReadOnlyRuleCatalog,
  queryRules,
  summarizeRuleCatalog,
  generateVerseExercises,
  loadLearningProgress,
  recordExerciseAttempt,
  markVerseStudied,
  getLearningSummary,
  getConcordanceShardPath,
  normalizeStrongCode
} from '../core/calculator-adapter.js';
import { pickLayeredText, LEVEL_META, buildProvenanceBadge } from '../core/layered-explanation.js';
import { calculateGreekMorphology } from '../greek/greek-morphology-calc.js';
import { calculateGreekVerbs } from '../greek/greek-verb-calc.js';
import { calculateGreekCasesAndPreps } from '../greek/greek-case-prep-calc.js';
import { calculateHebrewMorphology } from '../hebrew/hebrew-morphology-calc.js';
import { calculateHebrewVerbs } from '../hebrew/hebrew-verb-calc.js';
import { calculateHebrewRelations } from '../hebrew/hebrew-relations-calc.js';
import { analyzeSentenceStructure } from '../syntax/structure-analyzer.js';
import { buildInteractiveSyntaxTree } from '../syntax/syntax-tree-builder.js';
import { searchRootAndLemma } from '../concordance/root-lemma-explorer.js';
import { buildConcordanceReport, buildCorpusStatsBundle } from '../concordance/frequency-concordance-calc.js';
import { compareStructuralSimilarity } from '../comparison/structural-similarity-calc.js';
import { buildBalancedConstructionComparison } from '../comparison/construction-context-calc.js';
import { buildTranslationComparison } from '../comparison/translation-comparator-calc.js';
import { buildTwelveStepGuidedFlow } from '../pedagogy/calculator-guided-flow.js';
import {
  buildWordLookup,
  enrichQuotedText,
  collectQuotedWordEntries,
  renderWordPronGlossChips,
  formatMatchedWordsLine,
  buildInterlinearReturnUrl,
  buildExtensionVerseUrl,
  readVerseParamsFromUrl
} from '../../engine/word-display-helper.js';

const THEME_KEY = 'bip-lc-theme-v1';

const state = {
  catalog: [],
  ruleCatalog: [],
  greekDict: null,
  hebrewDict: null,
  greekLemmaIndex: null,
  hebrewLemmaIndex: null,
  bookCache: new Map(),
  maculaCache: new Map(),
  parallelCache: new Map(),
  shardCache: new Map(),

  bookId: 'nt_jhn',
  edition: 'NT_TAGNT',
  chapterKey: '1',
  verseKey: '1',
  mode: 'CORPUS',
  ntMode: 'HGIB',
  originVerse: null,
  level: EXPLANATION_LEVELS.SIMPLE,
  tool: 'morph',

  currentBook: null,
  currentWords: [],
  currentReport: null,
  currentMaculaMap: new Map(),
  currentParallelVersions: [],

  // Calculadoras derivadas del versículo activo
  morphCalc: null,
  verbCalc: null,
  relCalc: null,
  structureCalc: null,
  syntaxTree: null,
  translationCalc: null,
  neutralReport: null,
  evidenceChain: null,
  exercises: [],

  // Estado UI interactivo
  selectedTreeNodeId: null,
  rootQuery: '',
  rootResult: null,
  concQueryStrong: 'G3056',
  concBookFilter: 'all',
  concTestamentFilter: 'all',
  concResult: null,
  statsScope: 'current',
  statsResult: null,
  clauseIndex: null,
  patternId: 'AUTO_CLAUSE',
  patternScope: 'current',
  balancedResult: null,
  simSlotA: null,
  simSlotB: null,
  simResult: null,
  ruleSearch: '',
  ruleLangFilter: 'all'
};

const els = {};

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isOtBook(bookId) {
  return String(bookId).startsWith('lxx_');
}

function activeLanguage() {
  return isOtBook(state.bookId) && state.edition === 'HEBREW' ? 'hebrew' : 'greek';
}

function getBookMeta(bookId) {
  return state.catalog.find((b) => b.id === bookId) || null;
}

function setStatus(msg, kind = 'info') {
  els.statusBar.textContent = msg;
  els.statusBar.className = 'ext-banner' + (kind === 'warn' ? ' ext-banner-warn' : kind === 'ok' ? ' ext-banner-neutral' : '');
}

function updateProgressFooter() {
  const s = getLearningSummary();
  els.progressFooter.textContent = `Progreso local: ${s.totalCorrect}/${s.totalAttempted} aciertos · ${s.visitedVersesCount} versículos visitados`;
}

async function loadBook(bookId, edition) {
  const key = `${bookId}:${edition}`;
  if (state.bookCache.has(key)) return state.bookCache.get(key);
  let relPath;
  if (isOtBook(bookId)) {
    relPath = edition === 'HEBREW' ? `hebrew_books/${bookId}.json.gz` : `books/${bookId}.json`;
  } else {
    relPath = edition === 'NT_HGIB' ? `nt_hgib_books/${bookId}.json.gz` : `books/${bookId}.json`;
  }
  const book = await fetchCalcData(relPath);
  state.bookCache.set(key, book);
  return book;
}

async function loadMacula(bookId) {
  if (!String(bookId).startsWith('nt_')) return new Map();
  if (state.maculaCache.has(bookId)) return state.maculaCache.get(bookId);
  try {
    const raw = await fetchCalcData(`macula_nt/${bookId}.json.gz`);
    const map = buildMaculaLookupMap(raw);
    state.maculaCache.set(bookId, map);
    return map;
  } catch {
    return new Map();
  }
}

async function loadParallel(bookId) {
  if (state.parallelCache.has(bookId)) return state.parallelCache.get(bookId);
  try {
    const p = await fetchCalcData(`parallel_books/${bookId}.json.gz`);
    state.parallelCache.set(bookId, p);
    return p;
  } catch {
    return null;
  }
}

async function ensureDictAndIndexes(lang) {
  if (lang === 'hebrew') {
    if (!state.hebrewDict) state.hebrewDict = await fetchCalcData('diccionario_hebreo_strong.json').catch(() => []);
    if (!state.hebrewLemmaIndex) state.hebrewLemmaIndex = await fetchCalcData('hebrew_lemma_index.json.gz').catch(() => []);
  } else {
    if (!state.greekDict) state.greekDict = await fetchCalcData('diccionario_griego_strong.json').catch(() => []);
    if (!state.greekLemmaIndex) state.greekLemmaIndex = await fetchCalcData('lemma_index.json').catch(() => []);
  }
}

async function loadShardForStrong(strongCode, lang) {
  const relPath = getConcordanceShardPath(strongCode, lang);
  if (state.shardCache.has(relPath)) return state.shardCache.get(relPath);
  const shard = await fetchCalcData(relPath).catch(() => ({}));
  state.shardCache.set(relPath, shard);
  return shard;
}

function populateBookSelect() {
  const groups = new Map();
  for (const b of state.catalog) {
    const label = `${b.testament === 'LXX' ? 'AT' : 'NT'} · ${b.group}`;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(b);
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

function syncEditionSelect() {
  const ot = isOtBook(state.bookId);
  const opts = ot
    ? [{ v: 'LXX', l: 'AT · LXX (Griego)' }, { v: 'HEBREW', l: 'AT · Hebreo MT (hgib)' }]
    : [{ v: 'NT_TAGNT', l: 'NT · TAGNT (Griego)' }, { v: 'NT_HGIB', l: 'NT · Interlineal (hgib)' }];
  if (!opts.some((o) => o.v === state.edition)) state.edition = opts[0].v;
  els.editionSelect.innerHTML = opts.map((o) => `<option value="${o.v}"${o.v === state.edition ? ' selected' : ''}>${esc(o.l)}</option>`).join('');
}

function populateChapterVerse() {
  const chapters = state.currentBook?.chapters || [];
  if (!chapters.length) return;
  if (!chapters.some((c) => String(c.c) === String(state.chapterKey))) state.chapterKey = String(chapters[0].c);
  els.chapterSelect.innerHTML = chapters.map((c) => `<option value="${esc(c.c)}"${String(c.c) === String(state.chapterKey) ? ' selected' : ''}>Cap. ${esc(c.c)}</option>`).join('');
  const chObj = chapters.find((c) => String(c.c) === String(state.chapterKey)) || chapters[0];
  const verses = chObj?.vs || [];
  if (!verses.some((v) => String(v.v) === String(state.verseKey))) state.verseKey = String(verses[0]?.v || '1');
  els.verseSelect.innerHTML = verses.map((v) => `<option value="${esc(v.v)}"${String(v.v) === String(state.verseKey) ? ' selected' : ''}>v. ${esc(v.v)}</option>`).join('');
}

async function loadActiveVerse() {
  setStatus('Analizando pasaje con los motores locales de solo lectura…');
  try {
    syncEditionSelect();
    const lang = activeLanguage();
    await ensureDictAndIndexes(lang);
    const book = await loadBook(state.bookId, state.edition);
    state.currentBook = book;
    populateChapterVerse();

    const words = extractWordsForVerse(book, state.chapterKey, state.verseKey);
    state.currentWords = words;

    const macBook = !isOtBook(state.bookId) ? await loadMacula(state.bookId) : new Map();
    const macMap = matchMaculaTokens(macBook, state.chapterKey, state.verseKey, words);
    state.currentMaculaMap = macMap;

    const verseId = `${state.bookId}:${state.edition}:${state.chapterKey}:${state.verseKey}`;
    const report = runExistingExpertEngine(words, { verseId, maculaMap: macMap });
    state.currentReport = report;

    const pBook = await loadParallel(state.bookId);
    state.currentParallelVersions = resolveParallelVerseRow(pBook, state.chapterKey, state.verseKey);

    if (lang === 'hebrew') {
      state.morphCalc = calculateHebrewMorphology(report, { strongDict: state.hebrewDict });
      state.verbCalc = calculateHebrewVerbs(report, { strongDict: state.hebrewDict });
      state.relCalc = calculateHebrewRelations(report);
    } else {
      state.morphCalc = calculateGreekMorphology(report, { strongDict: state.greekDict, maculaMap: macMap });
      state.verbCalc = calculateGreekVerbs(report);
      state.relCalc = calculateGreekCasesAndPreps(report);
    }

    state.structureCalc = analyzeSentenceStructure(report);
    state.syntaxTree = buildInteractiveSyntaxTree(report);
    state.selectedTreeNodeId = state.syntaxTree?.clauses?.[0]?.root?.id || null;
    state.translationCalc = buildTranslationComparison({
      expertReport: report,
      parallelVersions: state.currentParallelVersions,
      chapterKey: state.chapterKey,
      verseKey: state.verseKey
    });
    state.neutralReport = buildNeutralComparisonReport(report, state.balancedResult?.supportingMatches || []);
    const matchedRules = state.ruleCatalog.filter((r) => (report.rulesApplied || []).some((ar) => (ar.id || ar) === r.id));
    state.evidenceChain = buildEvidenceChain(report, state.balancedResult?.supportingMatches || [], matchedRules);
    state.exercises = generateVerseExercises({
      words,
      language: lang,
      verseId,
      constructions: report.constructions || [],
      maxExercises: 5
    });

    const verseClauses = splitVerseIntoClauses(words, lang);
    state.clauseIndex = getDefaultClauseIndex(verseClauses);
    if (state.patternId !== 'AUTO_CLAUSE' && !BUILTIN_PATTERNS.some((p) => p.id === state.patternId && p.language === lang)) {
      state.patternId = 'AUTO_CLAUSE';
    }

    const firstStrong = words.find((w) => normalizeStrongCode(w.strongsId))?.strongsId;
    if (firstStrong) state.concQueryStrong = normalizeStrongCode(firstStrong);

    markVerseStudied(verseId);
    updateProgressFooter();

    const syntaxNotice = report.hasAnnotatedSyntaxCorpus
      ? `Corpus con anotación sintáctica: ${report.annotatedCorpusName}`
      : `Sin árboles sintácticos anotados (${lang === 'hebrew' ? 'AT Hebreo hgib' : 'LXX griega'}); sintaxis inferida por reglas locales.`;
    setStatus(`Listo · ${syntaxNotice}`, report.hasAnnotatedSyntaxCorpus ? 'ok' : 'warn');
  } catch (err) {
    setStatus(`Error cargando datos locales: ${err.message}`, 'warn');
  }
  renderHero();
  renderTool();
}

function formatVerseRef(bookId, ch, v) {
  const meta = getBookMeta(bookId);
  return `${meta?.nameEs || bookId} ${ch}:${v}`;
}

function syncHeaderLinks() {
  const origin = state.originVerse || {
    bookId: state.bookId,
    chapterKey: state.chapterKey,
    verseKey: state.verseKey,
    edition: state.edition,
    mode: state.mode || 'CORPUS',
    ntMode: state.ntMode || 'HGIB',
    refLabel: formatVerseRef(state.bookId, state.chapterKey, state.verseKey)
  };
  if (els.backLink) {
    const lbl = origin.refLabel || formatVerseRef(origin.bookId, origin.chapterKey, origin.verseKey);
    els.backLink.href = buildInterlinearReturnUrl('../../../index.html', origin);
    els.backLink.textContent = `← Volver a ${lbl}`;
  }
  if (els.studioLink) {
    els.studioLink.href = buildExtensionVerseUrl('../../studio.html', {
      bookId: state.bookId,
      chapterKey: state.chapterKey,
      verseKey: state.verseKey,
      edition: state.edition,
      mode: state.mode || 'CORPUS',
      ntMode: state.ntMode || 'HGIB',
      refLabel: formatVerseRef(state.bookId, state.chapterKey, state.verseKey)
    });
  }
}

function renderHero() {
  syncHeaderLinks();
  if (!state.currentReport) {
    els.verseHero.innerHTML = '<div class="ext-empty">Selecciona un pasaje bíblico para comenzar.</div>';
    return;
  }
  const meta = getBookMeta(state.bookId);
  const lang = state.currentReport.language;
  const isHeb = lang === 'hebrew';
  const heroEntries = (state.currentWords || []).map((w) => ({
    id: w.id || '',
    form: w.greekForm || '',
    translit: w.transliteration || '',
    gloss: w.glossEs || ''
  })).filter((e) => e.form);
  els.verseHero.innerHTML = `
    <div class="ext-verse-ref">
      <h2>${esc(meta?.nameEs || state.bookId)} ${esc(state.chapterKey)}:${esc(state.verseKey)}</h2>
      <div>
        <span class="ext-tag ext-tag-primary">${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}</span>
        <span class="ext-tag">${esc(state.edition)}</span>
        <span class="ext-tag">${state.currentWords.length} palabras</span>
        <span class="ext-tag">${esc(LEVEL_META[state.level].label)}</span>
      </div>
    </div>
    <div class="ext-original-text ${isHeb ? 'rtl' : ''}">${esc(state.currentReport.originalText)}</div>
    ${heroEntries.length ? `<div style="margin-top:8px;direction:${isHeb ? 'rtl' : 'ltr'}">${renderWordPronGlossChips(heroEntries, isHeb)}</div>` : ''}
  `;
}

function renderTool() {
  for (const btn of document.querySelectorAll('.lc-tool-btn')) {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  }
  switch (state.tool) {
    case 'morph': renderMorphTool(); break;
    case 'verbs': renderVerbsTool(); break;
    case 'relations': renderRelationsTool(); break;
    case 'structure': renderStructureTool(); break;
    case 'tree': renderTreeTool(); break;
    case 'roots': renderRootsTool(); break;
    case 'concordance': renderConcordanceTool(); break;
    case 'similarity': renderSimilarityTool(); break;
    case 'context_compare': renderContextCompareTool(); break;
    case 'translations': renderTranslationsTool(); break;
    case 'guided': renderGuidedFlowTool(); break;
    case 'rules_evidence': renderRulesEvidenceTool(); break;
    case 'practice': renderPracticeTool(); break;
  }
}

function badgeHtml(prov) {
  const b = buildProvenanceBadge(prov);
  const cls = b.tone === 'primary' ? 'ext-tag-primary' : b.tone === 'secondary' ? 'ext-tag-secondary' : b.tone === 'warn' ? 'ext-tag-warn' : '';
  return `<span class="ext-tag ${cls}">${esc(b.label)}</span>`;
}

function renderMorphTool() {
  const m = state.morphCalc;
  if (!m) { els.panel.innerHTML = '<div class="ext-empty">Sin análisis morfológico.</div>'; return; }
  const isHeb = m.language === 'hebrew';
  const wordCls = isHeb ? 'ext-hebrew' : 'ext-greek';
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 1 · Análisis morfológico completo (${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}) <span class="ext-tag">${m.totalWords} palabras · ${m.ambiguousCount} con ambig.</span></h3>
      <p>Cada palabra incluye transliteración, lema/raíz, significado léxico y las 5 respuestas pedagógicas obligatorias. Nivel activo: <strong>${esc(LEVEL_META[state.level].label)}</strong>.</p>
      ${m.items.map((it) => `
        <details style="margin-bottom:8px;border:1px solid var(--border);border-radius:10px;padding:10px 12px;background:var(--bg);">
          <summary style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span><strong class="ext-mono">#${it.position}</strong> <span class="${wordCls}" style="font-size:18px;font-weight:700;">${esc(it.original)}</span> <small style="color:var(--text-muted);">(${esc(it.transliteration)})</small> — «${esc(it.glossEs)}»</span>
            <span>${badgeHtml(it.provenance)} ${it.alternatives.length ? '<span class="ext-tag ext-tag-warn">Ambigüedad</span>' : ''}</span>
          </summary>
          <p style="margin-top:8px;">${esc(pickLayeredText(it.explanation, state.level))}</p>
          <div class="ext-table-wrap" style="margin-top:6px;"><table class="ext-table"><tbody>
            <tr><th>Lema / Raíz</th><td class="${wordCls}">${esc(it.lemma)}${it.rootHint ? ` · Raíz: ${esc(it.rootHint)}` : ''}</td><th>Strong</th><td class="ext-mono">${esc(it.strongsId || 'sin dato')}</td></tr>
            <tr><th>Categoría</th><td>${esc(it.pos)}</td><th>Código</th><td class="ext-mono">${esc(it.morphCode || 'sin código')}</td></tr>
            ${isHeb
              ? `<tr><th>Binyan / Conj.</th><td>${esc(it.binyan || '—')} / ${esc(it.conjugation || '—')}</td><th>Estado / PGN</th><td>${esc(it.state || '—')} · ${esc([it.person ? it.person + '.ª' : '', it.gender || '', it.number || ''].filter(Boolean).join(' ') || '—')}</td></tr>
                 <tr><th>Prefijo / Sufijo</th><td colspan="3">${esc(it.prefixInfo || '—')} · ${esc(it.suffixInfo || '—')}</td></tr>`
              : `<tr><th>Caso / Género / Núm.</th><td>${esc([it.case, it.gender, it.number].filter(Boolean).join(' · ') || '—')}</td><th>Verbal (T/A/V/M)</th><td>${esc([it.tense, it.aspect, it.voice, it.mood].filter(Boolean).join(' · ') || '—')}</td></tr>`}
            <tr><th>Significado léxico</th><td colspan="3">${esc(it.lexicalMeaning)}</td></tr>
          </tbody></table></div>
          <div class="lc-qa-grid">
            <div class="lc-qa-item"><strong>1. ¿Qué significa?</strong>${esc(it.pedagogy.whatItMeans)}</div>
            <div class="lc-qa-item"><strong>2. ¿Cómo se identifica?</strong>${esc(it.pedagogy.howIdentified)}</div>
            <div class="lc-qa-item"><strong>3. ¿Qué información aporta?</strong>${esc(it.pedagogy.whatInfoItAdds)}</div>
            <div class="lc-qa-item"><strong>4. ¿Qué NO permite concluir?</strong>${esc(it.pedagogy.whatItCannotConclude)}</div>
            <div class="lc-qa-item" style="grid-column:1 / -1;"><strong>5. Otras posibilidades</strong>${esc(it.pedagogy.otherPossibleAnalyses.join(' | '))}</div>
          </div>
          ${it.missingFields.length ? `<p style="font-size:12px;color:var(--text-muted);margin-top:6px;">Datos ausentes en el corpus: ${esc(it.missingFields.join(', '))}</p>` : ''}
        </details>
      `).join('')}
      <div class="ext-banner ext-banner-warn" style="margin-top:10px;">${esc(m.limitations.join(' '))}</div>
    </div>
  `;
}

function renderVerbsTool() {
  const v = state.verbCalc;
  if (!v) return;
  const isHeb = v.language === 'hebrew';
  const wordCls = isHeb ? 'ext-hebrew' : 'ext-greek';
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 2 · Analizador de formas verbales (${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}) <span class="ext-tag">${v.totalVerbalForms} forma(s)</span></h3>
      ${isHeb
        ? `<p>Wayyiqtol: <strong>${v.wayyiqtolCount}</strong> · Qatal: <strong>${v.qatalCount}</strong> · Yiqtol: <strong>${v.yiqtolCount}</strong> · No finitos: <strong>${v.nonFiniteCount}</strong></p>`
        : `<p>Verbos finitos: <strong>${v.finiteCount}</strong> · Participios: <strong>${v.participleCount}</strong> · Infinitivos: <strong>${v.infinitiveCount}</strong></p>`}
      ${v.items.length ? v.items.map((it) => `
        <div class="ext-step-block" style="padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg);margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span><span class="${wordCls}" style="font-size:19px;font-weight:700;">${esc(it.original)}</span> (${esc(it.transliteration)}) — «${esc(it.glossEs)}»</span>
            ${badgeHtml(it.provenance)}
          </div>
          <p style="margin-top:6px;">${esc(pickLayeredText(it.explanation, state.level))}</p>
          ${isHeb
            ? `<p style="font-size:12.5px;"><strong>Binyan:</strong> ${esc(it.binyan || '—')} (${esc(it.binyanGuide)})<br><strong>Conjugación:</strong> ${esc(it.conjugation || '—')} (${esc(it.conjugationGuide)})<br><strong>Raíz/Strong:</strong> <span class="${wordCls}">${esc(it.rootOrStrong)}</span> ${esc(it.strongsId || '')}</p>
               <div class="ext-banner ext-banner-warn" style="margin-top:6px;">${esc(it.contextualNote)}</div>`
            : `<p style="font-size:12.5px;"><strong>Formación/Desinencia:</strong> ${esc(it.endingNote)}<br><strong>Matiz aspectual:</strong> ${esc(it.aspectCaveat)}<br><strong>Desambiguación contextual:</strong> ${esc(it.contextualDisambiguation)}</p>`}
          <p style="font-size:12px;color:var(--text-muted);"><strong>Opciones de análisis:</strong> ${esc(it.possibleAnalyses.join(' | '))}</p>
        </div>
      `).join('') : '<div class="ext-empty">No se detectaron formas verbales en este versículo.</div>'}
      <div class="ext-banner ext-banner-warn">${esc(v.limitations.join(' '))}</div>
    </div>
  `;
}

function renderRelationsTool() {
  const r = state.relCalc;
  if (!r) return;
  if (r.language === 'hebrew') {
    els.panel.innerHTML = `
      <div class="ext-card">
        <h3>Calculadora 3 · Relaciones gramaticales hebreas (sin casos griegos)</h3>
        <p>Cadenas constructas: <strong>${r.constructChains.length}</strong> · Preposiciones/partículas/אֵת: <strong>${r.prepositionsAndParticles.length}</strong> · Sufijos pronominales: <strong>${r.suffixes.length}</strong></p>
        <h4>Cadenas en estado constructo (סְמִיכוּת)</h4>
        ${r.constructChains.length ? r.constructChains.map((c) => `
          <div style="border:1px solid var(--border);border-radius:8px;padding:9px 12px;margin-bottom:8px;background:var(--bg);">
            <strong class="ext-hebrew">${esc(c.label)}</strong> ${badgeHtml(c.provenance)}
            <p>${esc(pickLayeredText(c.explanation, state.level))}</p>
          </div>`).join('') : '<p>Sin cadenas constructas en este versículo.</p>'}
        <h4>Preposiciones, artículo הַ, conjunciones y marcador אֵת</h4>
        <div class="ext-table-wrap"><table class="ext-table">
          <thead><tr><th>Forma</th><th>Tipo</th><th>Explicación (${esc(LEVEL_META[state.level].label)})</th><th>Origen</th></tr></thead>
          <tbody>${r.prepositionsAndParticles.map((p) => `<tr>
            <td class="ext-hebrew">${esc(p.original)}</td>
            <td>${esc(p.kind)}</td>
            <td>${esc(pickLayeredText(p.explanation, state.level))}</td>
            <td>${badgeHtml(p.provenance)}</td>
          </tr>`).join('') || '<tr><td colspan="4">Sin elementos.</td></tr>'}</tbody>
        </table></div>
        ${r.suffixes.length ? `<h4>Sufijos pronominales</h4><ul class="ext-list">${r.suffixes.map((s) => `<li><span class="ext-hebrew">${esc(s.original)}</span> — ${esc(pickLayeredText(s.explanation, state.level))}</li>`).join('')}</ul>` : ''}
        <div class="ext-banner ext-banner-warn" style="margin-top:10px;">${esc(r.limitations.join(' '))}</div>
      </div>
    `;
  } else {
    els.panel.innerHTML = `
      <div class="ext-card">
        <h3>Calculadora 3 · Casos y preposiciones (Griego Koiné)</h3>
        <p>${Object.entries(r.caseCounts).map(([k, val]) => `<span class="ext-tag">${esc(k)}: ${val}</span>`).join(' ')}</p>
        <h4>Sintagmas preposicionales</h4>
        ${r.prepPhrases.length ? r.prepPhrases.map((p) => `
          <div style="border:1px solid var(--border);border-radius:8px;padding:9px 12px;margin-bottom:8px;background:var(--bg);">
            <strong class="ext-greek">${esc(p.preposition)}${p.governedWord ? ` … ${esc(p.governedWord)}` : ''}</strong> ${badgeHtml(p.provenance)}
            <p>${esc(pickLayeredText(p.explanation, state.level))}</p>
          </div>`).join('') : '<p>Sin preposiciones en este versículo.</p>'}
        <h4>Palabras con caso morfológico</h4>
        <div class="ext-table-wrap"><table class="ext-table">
          <thead><tr><th>Forma</th><th>Caso</th><th>Explicación (${esc(LEVEL_META[state.level].label)})</th><th>Origen</th></tr></thead>
          <tbody>${r.casedItems.map((it) => `<tr>
            <td class="ext-greek">${esc(it.original)}</td>
            <td><span class="ext-tag">${esc(it.case)}</span></td>
            <td>${esc(pickLayeredText(it.explanation, state.level))}</td>
            <td>${badgeHtml(it.provenance)}</td>
          </tr>`).join('')}</tbody>
        </table></div>
        <div class="ext-banner ext-banner-warn" style="margin-top:10px;">${esc(r.limitations.join(' '))}</div>
      </div>
    `;
  }
}

function renderStructureTool() {
  const s = state.structureCalc;
  if (!s) return;
  const wordCls = s.language === 'hebrew' ? 'ext-hebrew' : 'ext-greek';
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 4 · Analizador de estructuras gramaticales</h3>
      <div class="ext-banner ${s.hasAnnotatedSyntaxCorpus ? 'ext-banner-neutral' : 'ext-banner-warn'}">
        ${s.hasAnnotatedSyntaxCorpus
          ? `Anotación sintáctica apoyada en ${esc(s.annotatedCorpusName)} (${s.summaryCounts.annotatedDependencies} dep. anotadas, ${s.summaryCounts.inferredDependencies} inferidas).`
          : `Sin corpus sintáctico anotado: ${s.summaryCounts.inferredDependencies} relación(es) inferida(s) mediante reglas locales.`}
      </div>
      <p>Cláusulas: <strong>${s.summaryCounts.clauses}</strong> · Subordinadas: <strong>${s.summaryCounts.subordinateClauses}</strong> · Nominales: <strong>${s.summaryCounts.nominalClauses}</strong> · Construcciones: <strong>${s.summaryCounts.constructions}</strong></p>
      ${s.clauses.map((cl) => `
        <div style="border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-bottom:10px;background:var(--bg);">
          <h4>${esc(cl.index)}. ${esc(cl.type)} ${cl.hasCorpusSyntaxSupport ? '<span class="ext-tag ext-tag-secondary">MACULA</span>' : '<span class="ext-tag ext-tag-warn">Inferida</span>'}</h4>
          <p class="${wordCls}">${esc(cl.text)}</p>
          <p>${esc(pickLayeredText(cl.explanation, state.level))}</p>
          <p style="font-size:12.5px;">
            <strong>Verbo núcleo:</strong> ${esc(cl.roles.mainVerb?.text || '∅ (nominal)')} ·
            <strong>Sujeto:</strong> ${esc(cl.roles.subject?.text || '—')} ·
            <strong>Objeto:</strong> ${esc(cl.roles.object?.text || '—')} ·
            <strong>Predicado:</strong> ${esc(cl.roles.predicate?.text || '—')}
          </p>
        </div>
      `).join('')}
      <h4>Dependencias palabra por palabra</h4>
      <div class="ext-table-wrap"><table class="ext-table">
        <thead><tr><th>Palabra</th><th>Depende de</th><th>Modifica / Rige</th><th>Origen</th></tr></thead>
        <tbody>${s.wordRoles.map((w) => `<tr>
          <td class="${wordCls}">${esc(w.original)}<br><small style="font-family:var(--font-sans);color:var(--text-muted);">${esc(w.glossEs)}</small></td>
          <td>${w.dependsOn.map((d) => `${esc(d.relation)} → <span class="${wordCls}">${esc(d.headText)}</span>`).join('<br>') || '—'}</td>
          <td>${w.modifiesOrGoverns.map((d) => `${esc(d.relation)}: <span class="${wordCls}">${esc(d.dependentText)}</span>`).join('<br>') || '—'}</td>
          <td>${badgeHtml(w.provenance)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>
  `;
}

function renderTreeTool() {
  const tree = state.syntaxTree;
  if (!tree || !tree.clauses.length) {
    els.panel.innerHTML = '<div class="ext-empty">No hay árbol sintáctico disponible para este versículo.</div>';
    return;
  }
  const wordCls = tree.language === 'hebrew' ? 'ext-hebrew' : 'ext-greek';
  const allNodes = [];
  for (const cl of tree.clauses) {
    allNodes.push(cl.root);
    for (const c of cl.children) allNodes.push(c);
  }
  const selected = allNodes.find((n) => n.id === state.selectedTreeNodeId) || allNodes[0];

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Árbol sintáctico interactivo <span class="ext-tag">${tree.clauses.length} cláusula(s)</span></h3>
      <div class="lc-tree-legend">
        ${tree.legend.map((l) => {
          const dotCls = l.code === 'DATO_DE_CORPUS' ? 'lc-dot-corpus' : l.code === 'ANOTACION_LINGUISTICA' ? 'lc-dot-annot' : l.code === 'INFERENCIA' ? 'lc-dot-infer' : 'lc-dot-hyp';
          return `<span class="lc-legend-item" title="${esc(l.description)}"><span class="lc-dot ${dotCls}"></span>${esc(l.label)} (${tree.provenanceCounts[l.code] || 0})</span>`;
        }).join('')}
      </div>
      <div class="lc-tree-layout">
        <div class="lc-tree-canvas">
          ${tree.clauses.map((cl) => `
            <div class="lc-clause-box">
              <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:8px;">${esc(cl.label)}</div>
              <div class="lc-tree-root-wrap">
                <button type="button" class="lc-tree-node lc-prov-${esc(cl.root.provenance)}${selected?.id === cl.root.id ? ' selected' : ''}" data-node-id="${esc(cl.root.id)}">
                  <div class="lc-node-word ${wordCls}">${esc(cl.root.text)}</div>
                  <div class="lc-node-gloss">${esc(cl.root.gloss)}</div>
                  <div class="lc-node-role">${esc(cl.root.role)}</div>
                </button>
              </div>
              <div class="lc-tree-branches">
                ${cl.children.map((ch) => `
                  <button type="button" class="lc-tree-node lc-prov-${esc(ch.provenance)}${selected?.id === ch.id ? ' selected' : ''}" data-node-id="${esc(ch.id)}">
                    <div class="lc-node-word ${wordCls}">${esc(ch.text)}</div>
                    <div class="lc-node-gloss">${esc(ch.gloss)}</div>
                    <div class="lc-node-role">${esc(ch.role)}</div>
                  </button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        <aside class="lc-tree-inspector">
          <h4>Inspector de nodo seleccionado</h4>
          ${selected ? `
            <div class="lc-node-word ${wordCls}" style="font-size:22px;margin-bottom:4px;">${esc(selected.text)}</div>
            <p>${badgeHtml(selected.provenance)}</p>
            <p><strong>Lema:</strong> <span class="${wordCls}">${esc(selected.lemma)}</span></p>
            <p><strong>Morfología:</strong> <span class="ext-mono">${esc(selected.morphCode)}</span> — ${esc(selected.morphSummary)}</p>
            <p><strong>Función:</strong> ${esc(selected.role)}</p>
            <p><strong>Dependencia:</strong> ${esc(selected.dependsOn)}</p>
            <p><strong>Regla aplicable:</strong> ${esc(selected.applicableRule)}</p>
            <p><strong>Evidencia:</strong> ${esc(selected.evidence)}</p>
            ${selected.alternatives?.length ? `<p><strong>Alternativas:</strong> ${esc(selected.alternatives.join(' · '))}</p>` : ''}
          ` : '<p>Pulsa cualquier nodo del árbol para inspeccionarlo.</p>'}
        </aside>
      </div>
    </div>
  `;

  for (const btn of els.panel.querySelectorAll('[data-node-id]')) {
    btn.addEventListener('click', () => {
      state.selectedTreeNodeId = btn.dataset.nodeId;
      renderTreeTool();
    });
  }
}

function renderRootsTool() {
  const lang = activeLanguage();
  const res = state.rootResult;
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 5 · Explorador de raíces y lemas (${lang === 'hebrew' ? 'Hebreo AT' : 'Griego LXX + NT'})</h3>
      <p>Reutiliza <code>${lang === 'hebrew' ? 'data/hebrew_lemma_index.json.gz' : 'data/lemma_index.json'}</code> y el diccionario Strong local.</p>
      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:10px;">
        <div class="ext-field" style="grid-column:span 2;">
          <label for="rt-input">Forma, lema, raíz consonántica o código Strong</label>
          <input id="rt-input" class="ext-input" type="text" value="${esc(state.rootQuery)}" placeholder="${lang === 'hebrew' ? 'Ej. H4191, ברא, אלהים' : 'Ej. G3056, λόγος, θεός'}">
        </div>
        <div class="ext-field">
          <button type="button" id="rt-search-btn" class="ext-btn ext-btn-primary">Explorar índice</button>
        </div>
      </div>
      ${res ? `
        <div class="ext-banner ext-banner-warn">${esc(res.warning)}</div>
        <p>${esc(pickLayeredText(res.explanation, state.level))}</p>
        <div class="ext-table-wrap"><table class="ext-table">
          <thead><tr><th>Strong</th><th>Lema / Raíz</th><th>Apariciones</th><th>Definición / Razón</th><th>Concord.</th></tr></thead>
          <tbody>${res.results.map((r) => `<tr>
            <td class="ext-mono">${esc(r.strongsId || '—')}</td>
            <td class="${lang === 'hebrew' ? 'ext-hebrew' : 'ext-greek'}">${esc(r.lemma)}<br><small style="font-family:var(--font-sans);color:var(--text-muted);">${esc(r.transliteration || '')}</small></td>
            <td class="ext-mono"><strong>${r.totalOccurrencesInIndex}</strong>${lang === 'greek' ? `<br><small>LXX:${r.lxxCount} NT:${r.ntCount}</small>` : ''}</td>
            <td>${esc((r.lexicalDefinition || r.glossEs || '—').slice(0, 180))}<br><small style="color:var(--text-muted);">${esc(r.matchReason)} · Libros: ${r.books.length}</small></td>
            <td>${r.strongsId ? `<button type="button" class="ext-btn ext-btn-sm" data-open-conc="${esc(r.strongsId)}">Ver</button>` : '—'}</td>
          </tr>`).join('') || '<tr><td colspan="5">Sin resultados en el índice local.</td></tr>'}</tbody>
        </table></div>
      ` : '<div class="ext-empty">Introduce un término o pulsa «Explorar índice».</div>'}
    </div>
  `;

  const runSearch = async () => {
    state.rootQuery = document.getElementById('rt-input').value.trim();
    await ensureDictAndIndexes(lang);
    state.rootResult = searchRootAndLemma({
      query: state.rootQuery,
      language: lang,
      lemmaIndex: state.greekLemmaIndex || [],
      hebrewLemmaIndex: state.hebrewLemmaIndex || [],
      strongDict: lang === 'hebrew' ? state.hebrewDict : state.greekDict
    });
    renderRootsTool();
  };
  document.getElementById('rt-search-btn').addEventListener('click', runSearch);
  for (const btn of els.panel.querySelectorAll('[data-open-conc]')) {
    btn.addEventListener('click', async () => {
      state.concQueryStrong = btn.dataset.openConc;
      state.tool = 'concordance';
      await runConcordanceLookup();
    });
  }
}

async function runConcordanceLookup() {
  const lang = activeLanguage();
  setStatus(`Consultando shard local de concordancia para ${state.concQueryStrong}…`);
  try {
    const shard = await loadShardForStrong(state.concQueryStrong, lang);
    state.concResult = buildConcordanceReport({
      strongCode: state.concQueryStrong,
      language: lang,
      shardData: shard,
      catalog: state.catalog,
      filterBookId: state.concBookFilter,
      filterTestament: state.concTestamentFilter
    });
    setStatus(`Concordancia cargada: ${state.concResult.filteredVerseCount} versículo(s) en ${state.concResult.shardSource}.`, 'ok');
  } catch (err) {
    setStatus(`Error cargando shard: ${err.message}`, 'warn');
  }
  renderConcordanceTool();
}

function renderBarsLocal(entries, maxItems = 10) {
  const slice = (entries || []).slice(0, maxItems);
  const maxVal = slice.reduce((m, x) => Math.max(m, x.count), 1);
  return slice.map((e) => `
    <div class="ext-bar-row">
      <span>${esc(e.key)}</span>
      <div class="ext-bar-track"><div class="ext-bar-fill" style="width:${Math.max(2, Math.round((e.count / maxVal) * 100))}%"></div></div>
      <span class="ext-mono" style="text-align:right;">${e.count}</span>
    </div>`).join('');
}

function renderConcordanceTool() {
  const lang = activeLanguage();
  const c = state.concResult;
  const s = state.statsResult;
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 6 · Frecuencia y concordancia real (${lang === 'hebrew' ? 'Hebreo AT' : 'Griego LXX + NT'})</h3>
      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:8px;">
        <div class="ext-field">
          <label for="cn-strong">Código Strong</label>
          <input id="cn-strong" class="ext-input" type="text" value="${esc(state.concQueryStrong)}" placeholder="${lang === 'hebrew' ? 'H4191' : 'G3056'}">
        </div>
        <div class="ext-field">
          <label for="cn-test">Corpus</label>
          <select id="cn-test" class="ext-select">
            <option value="all"${state.concTestamentFilter === 'all' ? ' selected' : ''}>Todos</option>
            ${lang === 'hebrew'
              ? `<option value="HEB"${state.concTestamentFilter === 'HEB' ? ' selected' : ''}>AT Hebreo</option>`
              : `<option value="LXX"${state.concTestamentFilter === 'LXX' ? ' selected' : ''}>AT LXX</option><option value="NT"${state.concTestamentFilter === 'NT' ? ' selected' : ''}>NT</option>`}
          </select>
        </div>
        <div class="ext-field">
          <label for="cn-book">Libro</label>
          <select id="cn-book" class="ext-select">
            <option value="all">Todos</option>
            ${state.catalog.map((b) => `<option value="${esc(b.id)}"${state.concBookFilter === b.id ? ' selected' : ''}>${esc(b.nameEs)}</option>`).join('')}
          </select>
        </div>
        <div class="ext-field">
          <button type="button" id="cn-run-btn" class="ext-btn ext-btn-primary">Consultar shard</button>
        </div>
      </div>
      ${c ? `
        <div class="ext-banner ext-banner-warn">${esc(c.warning)}</div>
        <p><strong>Fuente:</strong> <code>${esc(c.shardSource)}</code> · Versículos en shard: <strong>${c.totalVersesInShard}</strong> · Filtrados: <strong>${c.filteredVerseCount}</strong></p>
        <div class="ext-grid">
          <div><h4>Distribución por libro</h4>${renderBarsLocal(c.distributionByBook, 10) || '<p>Sin datos.</p>'}</div>
          <div><h4>Capítulos principales</h4>${renderBarsLocal(c.distributionByChapter, 10) || '<p>Sin datos.</p>'}</div>
        </div>
        <h4>Referencias (primeras ${c.references.length})</h4>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${c.references.slice(0, 40).map((ref) => `<button type="button" class="ext-btn ext-btn-sm" data-goto-ref="${esc(ref.bookId)}|${esc(ref.chapterKey)}|${esc(ref.verseKey)}">${esc(ref.ref)}</button>`).join('')}
        </div>
      ` : '<div class="ext-empty">Pulsa «Consultar shard» para leer la concordancia real del código Strong.</div>'}
    </div>

    <div class="ext-card">
      <h3>Estadísticas morfológicas del libro actual</h3>
      <button type="button" id="cn-stats-btn" class="ext-btn">Calcular distribución de ${esc(getBookMeta(state.bookId)?.nameEs || state.bookId)}</button>
      ${s ? `<div class="ext-grid" style="margin-top:10px;">
        <div><h4>Categorías (POS)</h4>${renderBarsLocal(s.morph.pos, 10)}</div>
        <div><h4>${lang === 'hebrew' ? 'Binyanim' : 'Casos'}</h4>${renderBarsLocal(lang === 'hebrew' ? s.morph.distributions.binyan : s.morph.distributions.case, 10)}</div>
      </div>` : ''}
    </div>
  `;

  document.getElementById('cn-run-btn').addEventListener('click', async () => {
    state.concQueryStrong = document.getElementById('cn-strong').value.trim();
    state.concTestamentFilter = document.getElementById('cn-test').value;
    state.concBookFilter = document.getElementById('cn-book').value;
    await runConcordanceLookup();
  });
  document.getElementById('cn-stats-btn').addEventListener('click', () => {
    if (!state.currentBook) return;
    state.statsResult = buildCorpusStatsBundle([state.currentBook], lang, 12);
    renderConcordanceTool();
  });
  for (const btn of els.panel.querySelectorAll('[data-goto-ref]')) {
    btn.addEventListener('click', async () => {
      const [bId, ch, v] = btn.dataset.gotoRef.split('|');
      state.bookId = bId;
      state.edition = isOtBook(bId) ? (lang === 'hebrew' ? 'HEBREW' : 'LXX') : 'NT_TAGNT';
      state.chapterKey = ch;
      state.verseKey = v;
      populateBookSelect();
      await loadActiveVerse();
    });
  }
}

function renderSimilarityTool() {
  const s = state.simResult;
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 7 · Comparador de semejanzas estructurales</h3>
      <p>Compara dos construcciones gramaticales aunque utilicen palabras completamente distintas. Primero ejecuta una búsqueda en «Construc. / Contexto (8)» y fija las construcciones A y B.</p>
      ${s?.valid ? `
        <div class="ext-grid">
          <div class="ext-step-block"><h4>A: ${esc(s.refA)}</h4><p>${esc(s.structureA)}</p><p class="ext-mono">POS: ${esc(s.posOrderA.join(' → '))}</p></div>
          <div class="ext-step-block"><h4>B: ${esc(s.refB)}</h4><p>${esc(s.structureB)}</p><p class="ext-mono">POS: ${esc(s.posOrderB.join(' → '))}</p></div>
        </div>
        <p style="margin-top:8px;">${esc(pickLayeredText(s.explanation, state.level))}</p>
        <p><strong>Trans-léxico (palabras distintas):</strong> ${s.isCrossLexical ? 'Sí' : 'No (comparten lema)'} · <strong>Jaccard:</strong> ${s.transparencyMetric.ratio} (${s.transparencyMetric.sharedCount}/${s.transparencyMetric.unionCount}) · <strong>Alineación POS:</strong> ${s.posOrderMetric.ratio}</p>
        <h4>Elementos coincidentes</h4>
        <ul class="ext-list">${s.sharedFeatures.map((f) => `<li>${esc(f)}</li>`).join('') || '<li>Ninguno.</li>'}</ul>
        <h4>Diferencias que impiden equiparar las estructuras</h4>
        <ul class="ext-list">${s.reasonsAgainstEquivalence.map((d) => `<li>${esc(d)}</li>`).join('') || '<li>Sin diferencias formales registradas; verifica igualmente el contexto.</li>'}</ul>
        <div class="ext-banner ext-banner-warn">${esc(s.transparencyMetric.warning)} ${esc(s.posOrderMetric.warning)}</div>
      ` : '<div class="ext-empty">Aún no se han fijado dos construcciones (A y B). Usa «Construc. / Contexto (8)» para elegirlas.</div>'}
    </div>
  `;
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
    out.push(await loadBook(id, ed));
  }
  return out;
}

function renderContextCompareTool() {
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
  const patterns = BUILTIN_PATTERNS.filter((p) => p.language === lang);
  const otherPatterns = patterns.filter((p) => !detectedIds.has(p.id));
  const b = state.balancedResult;

  const renderMatchItem = (m, idx, grp) => `
    <li style="margin-bottom:8px;">
      <div>
        <strong>${esc(m.ref)}</strong>
        ${m.clauseLabel ? `<span class="ext-tag">${esc(m.clauseLabel)}</span>` : ''}
        <button type="button" class="ext-btn ext-btn-sm" data-sim-pick="${grp}|${idx}|A">A</button>
        <button type="button" class="ext-btn ext-btn-sm" data-sim-pick="${grp}|${idx}|B">B</button>
      </div>
      <div style="margin-top:2px;direction:${m.language === 'hebrew' ? 'rtl' : 'ltr'};">
        <span class="${m.language === 'hebrew' ? 'ext-hebrew' : 'ext-greek'}" style="font-weight:700;">${esc(m.clauseOriginal || m.originalText || m.structureLabel)}</span>
      </div>
      <div style="font-size:11.5px;color:var(--text-secondary);">
        ${m.clauseTranslit ? `<span style="font-style:italic">${esc(m.clauseTranslit)}</span>` : ''}
        ${m.clauseTranslit && m.clauseGloss ? ' · ' : ''}
        ${m.clauseGloss ? `«${esc(m.clauseGloss)}»` : ''}
      </div>
      ${(m.matchedWords || []).length ? `<div style="margin-top:2px;">${formatMatchedWordsLine(m.matchedWords, m.language === 'hebrew')}</div>` : ''}
      <small style="color:var(--text-muted);">${esc(m.selectionReason)}</small>
    </li>`;

  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 8 · Comparador equilibrado de oraciones y contextos</h3>
      <p>Elige una <strong>oración (cláusula)</strong> concreta del versículo actual y compárala contra otras oraciones del corpus, mostrando tanto coincidencias exactas como casos con diferencias para evitar sesgo de confirmación.</p>

      ${clauses.length ? `
        <div style="margin-bottom:10px;display:flex;flex-direction:column;gap:5px;">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">1. Oración del versículo actual:</div>
          ${clauses.map((cl) => {
            const active = cl.index === selectedClauseIdx;
            return `
              <button type="button" data-bc-clause="${cl.index}"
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
      ` : ''}

      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:10px;">
        <div class="ext-field">
          <label for="bc-pat">2. Estructura a comparar</label>
          <select id="bc-pat" class="ext-select">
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
          <label for="bc-scope">Alcance</label>
          <select id="bc-scope" class="ext-select">
            <option value="current"${state.patternScope === 'current' ? ' selected' : ''}>Libro actual</option>
            ${lang === 'greek'
              ? `<option value="sample_nt"${state.patternScope === 'sample_nt' ? ' selected' : ''}>Muestra NT (Juan, Tito, Mateo, Romanos)</option>`
              : `<option value="sample_ot"${state.patternScope === 'sample_ot' ? ' selected' : ''}>Muestra AT hebreo (Génesis, Éxodo, Rut)</option>`}
          </select>
        </div>
        <div class="ext-field">
          <button type="button" id="bc-run-btn" class="ext-btn ext-btn-primary">Comparar oraciones</button>
        </div>
      </div>
      ${b ? `
        <div class="ext-banner ext-banner-neutral">${esc(b.antiBiasNote)}</div>
        <p>${esc(pickLayeredText(b.explanation, state.level))}</p>
        <h4>Oraciones exactas sin diferencias (${b.supportingMatches.length})</h4>
        <ul class="ext-list">${b.supportingMatches.map((m, idx) => renderMatchItem(m, idx, 'sup')).join('') || '<li>Sin coincidencias exactas sin diferencias en este alcance.</li>'}</ul>
        <h4>Oraciones coincidentes con diferencias o excepciones (${b.challengingMatches.length})</h4>
        <ul class="ext-list">${b.challengingMatches.map((m, idx) => renderMatchItem(m, idx, 'cha')).join('') || '<li>Sin casos parciales o con diferencias en este alcance.</li>'}</ul>
        ${(b.otherMatches || []).length ? `<h4>Otras coincidencias cercanas (${b.otherMatches.length})</h4><ul class="ext-list">${b.otherMatches.map((m, idx) => renderMatchItem(m, idx, 'oth')).join('')}</ul>` : ''}
      ` : '<div class="ext-empty">Selecciona una oración y pulsa «Comparar oraciones» para obtener una comparación equilibrada.</div>'}
    </div>
  `;

  for (const btn of els.panel.querySelectorAll('[data-bc-clause]')) {
    btn.addEventListener('click', () => {
      state.clauseIndex = Number(btn.dataset.bcClause);
      state.patternId = 'AUTO_CLAUSE';
      state.balancedResult = null;
      renderContextCompareTool();
    });
  }
  document.getElementById('bc-pat').addEventListener('change', (e) => { state.patternId = e.target.value; });
  document.getElementById('bc-scope').addEventListener('change', (e) => { state.patternScope = e.target.value; });
  document.getElementById('bc-run-btn').addEventListener('click', async () => {
    setStatus('Ejecutando comparación equilibrada de oraciones…');
    const books = await getScopeBooks(state.patternScope, lang);
    const clausesNow = splitVerseIntoClauses(state.currentWords, lang);
    const cIdx = (state.clauseIndex !== null && state.clauseIndex >= 0 && state.clauseIndex < clausesNow.length)
      ? state.clauseIndex
      : getDefaultClauseIndex(clausesNow);
    const targetClause = clausesNow[cIdx] || null;
    state.balancedResult = buildBalancedConstructionComparison({
      sourceBook: state.currentBook,
      sourceChapter: state.chapterKey,
      sourceVerse: state.verseKey,
      searchBooks: books,
      patternId: state.patternId || 'AUTO_CLAUSE',
      targetClause,
      maxPerGroup: 15
    });
    const pairPool = [
      ...(state.balancedResult.supportingMatches || []),
      ...(state.balancedResult.challengingMatches || []),
      ...(state.balancedResult.otherMatches || [])
    ];
    if (pairPool.length >= 2) {
      state.simSlotA = pairPool[0];
      state.simSlotB = pairPool[1];
      state.simResult = compareStructuralSimilarity(state.simSlotA, state.simSlotB);
    }
    setStatus(`Comparación lista: ${state.balancedResult.totalMatches} oración(es) en ${state.balancedResult.totalScannedClauses} analizadas.`, 'ok');
    renderContextCompareTool();
  });
  for (const btn of els.panel.querySelectorAll('[data-sim-pick]')) {
    btn.addEventListener('click', () => {
      const [group, idxStr, slot] = btn.dataset.simPick.split('|');
      const arr = group === 'sup'
        ? state.balancedResult.supportingMatches
        : (group === 'cha' ? state.balancedResult.challengingMatches : state.balancedResult.otherMatches);
      const item = arr?.[Number(idxStr)];
      if (!item) return;
      if (slot === 'A') state.simSlotA = item;
      else state.simSlotB = item;
      if (state.simSlotA && state.simSlotB) state.simResult = compareStructuralSimilarity(state.simSlotA, state.simSlotB);
      setStatus(`Fijado ${item.ref} (${item.clauseLabel || ''}) en ranura ${slot} para Calculadora 7.`, 'ok');
    });
  }
}

function renderTranslationsTool() {
  const t = state.translationCalc;
  if (!t) return;
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Calculadora 9 · Comparador de traducciones paralelas</h3>
      <div class="ext-banner ext-banner-neutral">${esc(t.priorityPolicy)}</div>
      <p>${esc(pickLayeredText(t.explanation, state.level))}</p>
      <div class="lc-qa-grid" style="margin-bottom:12px;">
        <div class="lc-qa-item"><strong>1. Forma original</strong><span class="${t.language === 'hebrew' ? 'ext-hebrew' : 'ext-greek'}">${esc(t.fourLevelSeparation.originalForm)}</span></div>
        <div class="lc-qa-item"><strong>2. Qué permite la gramática</strong>${esc(t.fourLevelSeparation.grammarPermits.join(' · '))}</div>
        <div class="lc-qa-item"><strong>3. Elección del traductor</strong>${esc(t.fourLevelSeparation.translatorChoices)}</div>
        <div class="lc-qa-item"><strong>4. Explicación interpretativa</strong>${esc(t.fourLevelSeparation.interpretiveExplanation.join(' · '))}</div>
      </div>
      ${t.versions.map((v) => `
        <div class="${v.isPriority ? 'lc-priority-row' : 'ext-parallel-row'}" style="display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:start;">
          <div>
            <span class="ext-parallel-abbr">#${v.rank} ${esc(v.abbr)}</span>
            ${v.isPriority ? '<br><span class="ext-tag ext-tag-primary">Prioritaria</span>' : ''}
          </div>
          <div>
            <div>${v.text ? esc(v.text) : '<em>Sin texto en esta versión</em>'}</div>
            ${v.lexicalOverlapWithFirst !== null && v.rank > 1 ? `<small style="color:var(--text-muted);">Solapamiento léxico con #1: ${v.lexicalOverlapWithFirst}${v.distinctiveTermsSample.length ? ` · Términos distintos: ${esc(v.distinctiveTermsSample.join(', '))}` : ''}</small>` : ''}
          </div>
        </div>
      `).join('')}
      <div class="ext-banner ext-banner-warn" style="margin-top:10px;">${esc(t.neutralityNotice)}</div>
    </div>
  `;
}

function renderGuidedFlowTool() {
  const flow = buildTwelveStepGuidedFlow({
    expertReport: state.currentReport,
    level: state.level,
    morphCalc: state.morphCalc,
    verbCalc: state.verbCalc,
    relCalc: state.relCalc,
    structureCalc: state.structureCalc,
    syntaxTree: state.syntaxTree,
    constructionCompare: state.balancedResult,
    translationCalc: state.translationCalc,
    neutralReport: state.neutralReport,
    evidenceChain: state.evidenceChain,
    exercises: state.exercises
  });
  if (!flow) return;
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Estudio guiado opcional en 12 pasos <span class="ext-tag ext-tag-primary">${esc(flow.levelMeta.label)}</span></h3>
      <p>${esc(flow.optionalPolicy)}</p>
      <div class="lc-steps-grid">
        ${flow.steps.map((st) => `
          <div class="lc-step-card">
            <div>
              <h4>${esc(st.title)}</h4>
              <p>${esc(st.summary)}</p>
            </div>
            <button type="button" class="ext-btn ext-btn-sm ${st.available ? 'ext-btn-primary' : ''}" data-flow-target="${esc(st.targetTab)}">Abrir</button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  for (const btn of els.panel.querySelectorAll('[data-flow-target]')) {
    btn.addEventListener('click', () => {
      state.tool = btn.dataset.flowTarget;
      renderTool();
    });
  }
}

function renderRulesEvidenceTool() {
  const summary = summarizeRuleCatalog(state.ruleCatalog);
  const filtered = queryRules(state.ruleCatalog, { language: state.ruleLangFilter, search: state.ruleSearch });
  const chain = state.evidenceChain;
  const nr = state.neutralReport;
  const isHeb = activeLanguage() === 'hebrew';
  const lookup = buildWordLookup(state.currentWords, state.currentReport?.wordAnalyses || []);
  const fmt = (txt) => enrichQuotedText(txt, lookup);

  els.panel.innerHTML = `
    ${chain ? `<div class="ext-card">
      <h3>Cadena trazable de evidencias (9 pasos)</h3>
      ${chain.steps.map((st) => `<details style="margin-bottom:6px;">
        <summary style="cursor:pointer;font-size:13px;font-weight:600;">${esc(st.label)} ${badgeHtml(st.layer)} (${st.count})</summary>
        <ul class="ext-list">${st.items.slice(0, 12).map((it) => `<li><strong>${fmt(it.label)}:</strong> ${fmt(it.detail)}</li>`).join('') || '<li>Sin elementos.</li>'}</ul>
      </details>`).join('')}
    </div>` : ''}

    ${nr?.knowledgeLayers?.D_interpretacion_linguistica?.groups?.length ? `<div class="ext-card">
      <h3>Alternativas interpretativas (neutralidad estricta)</h3>
      ${nr.knowledgeLayers.D_interpretacion_linguistica.groups.map((g) => {
        const gEntries = collectQuotedWordEntries([g.topic || '', ...(g.alternatives || []).map((h) => h.proposal || '')], lookup);
        return `<div class="ext-step-block">
          <h4>${fmt(g.topic)} ${g.hasTie ? '<span class="ext-tag ext-tag-warn">Empate preservado</span>' : ''}</h4>
          ${renderWordPronGlossChips(gEntries, isHeb)}
          ${g.alternatives.map((h) => `<p><strong>${fmt(h.label)}</strong> (${esc(h.status)}): ${fmt(h.proposal)}</p>`).join('')}
        </div>`;
      }).join('')}
      <div class="ext-banner ext-banner-neutral"><strong>${esc(nr.knowledgeLayers.E_interpretacion_teologica.title)}:</strong> ${esc(nr.knowledgeLayers.E_interpretacion_teologica.content)}</div>
    </div>` : ''}

    <div class="ext-card">
      <h3>Reglas gramaticales (solo lectura: ${summary.total})</h3>
      <div class="ext-controls-bar" style="border:none;padding:0;background:transparent;margin-bottom:8px;">
        <div class="ext-field"><label for="lc-rl-lang">Idioma</label>
          <select id="lc-rl-lang" class="ext-select">
            <option value="all"${state.ruleLangFilter === 'all' ? ' selected' : ''}>Todos</option>
            <option value="greek"${state.ruleLangFilter === 'greek' ? ' selected' : ''}>Griego</option>
            <option value="hebrew"${state.ruleLangFilter === 'hebrew' ? ' selected' : ''}>Hebreo</option>
          </select>
        </div>
        <div class="ext-field"><label for="lc-rl-q">Filtrar</label><input id="lc-rl-q" class="ext-input" type="text" value="${esc(state.ruleSearch)}" placeholder="genitivo, binyan…"></div>
      </div>
      ${filtered.slice(0, 25).map((r) => `<details style="margin-bottom:5px;">
        <summary style="cursor:pointer;font-size:13px;font-weight:600;">${esc(r.title)} <span class="ext-tag">${esc(r.language)}</span></summary>
        <p>${esc(state.level === 'SIMPLE' ? (r.simpleSummary || r.detailedExplanation) : state.level === 'TECHNICAL' ? (r.rigorNote || r.detailedExplanation) : (r.detailedExplanation || r.simpleSummary))}</p>
      </details>`).join('')}
    </div>
  `;
  document.getElementById('lc-rl-lang').addEventListener('change', (e) => { state.ruleLangFilter = e.target.value; renderRulesEvidenceTool(); });
  document.getElementById('lc-rl-q').addEventListener('input', (e) => { state.ruleSearch = e.target.value; renderRulesEvidenceTool(); });
}

function renderPracticeTool() {
  const progress = loadLearningProgress();
  const exercises = state.exercises || [];
  els.panel.innerHTML = `
    <div class="ext-card">
      <h3>Práctica contextual opcional <span class="ext-tag ext-tag-primary">100 % local</span></h3>
      <p>Generada con los datos reales de este versículo (sin preguntas inventadas).</p>
      ${exercises.length ? exercises.map((ex, i) => {
        const saved = progress.completedExercises[ex.id];
        return `<div style="border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-bottom:10px;background:var(--bg);">
          <strong>${i + 1}. ${esc(ex.prompt)}</strong>
          <div style="margin-top:6px;">
            ${ex.options.map((opt) => {
              let cls = 'ext-option-btn';
              if (saved) {
                if (opt === ex.correctAnswer) cls += ' correct';
                else if (opt === saved.chosen && !saved.correct) cls += ' wrong';
              }
              return `<button type="button" class="${cls}" data-ex="${esc(ex.id)}" data-opt="${esc(opt)}">${esc(opt)}</button>`;
            }).join('')}
          </div>
          ${saved ? `<p style="font-size:12.5px;margin-top:6px;"><strong>${saved.correct ? 'Correcto.' : 'Registrado.'}</strong> ${esc(ex.explanation)}</p>` : ''}
        </div>`;
      }).join('') : '<div class="ext-empty">No hay suficientes datos morfológicos para generar ejercicios en este versículo.</div>'}
    </div>
  `;
  for (const btn of els.panel.querySelectorAll('[data-ex]')) {
    btn.addEventListener('click', () => {
      const ex = exercises.find((e) => e.id === btn.dataset.ex);
      if (!ex) return;
      recordExerciseAttempt({ exerciseId: ex.id, verseId: ex.verseId, language: ex.language, chosen: btn.dataset.opt, correctAnswer: ex.correctAnswer });
      updateProgressFooter();
      renderPracticeTool();
    });
  }
}

function initTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem(THEME_KEY) || 'light'; } catch { /* noop */ }
  document.body.classList.toggle('dark', saved === 'dark');
  els.themeToggle.textContent = saved === 'dark' ? 'Modo claro' : 'Modo oscuro';
}

async function bootstrap() {
  els.bookSelect = document.getElementById('lc-book-select');
  els.editionSelect = document.getElementById('lc-edition-select');
  els.chapterSelect = document.getElementById('lc-chapter-select');
  els.verseSelect = document.getElementById('lc-verse-select');
  els.statusBar = document.getElementById('lc-status-bar');
  els.verseHero = document.getElementById('lc-verse-hero');
  els.panel = document.getElementById('lc-panel');
  els.themeToggle = document.getElementById('lc-theme-toggle');
  els.progressFooter = document.getElementById('lc-progress-footer');
  els.backLink = document.getElementById('lc-back-link');
  els.studioLink = document.getElementById('lc-studio-link');

  const urlParams = readVerseParamsFromUrl();
  if (urlParams?.bookId) {
    state.bookId = urlParams.bookId;
    state.chapterKey = urlParams.chapterKey || '1';
    state.verseKey = urlParams.verseKey || '1';
    state.edition = urlParams.edition || (isOtBook(state.bookId) ? 'LXX' : 'NT_TAGNT');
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
  els.themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch { /* noop */ }
    els.themeToggle.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
  });

  for (const btn of document.querySelectorAll('.ext-level-btn')) {
    btn.addEventListener('click', () => {
      state.level = btn.dataset.level;
      for (const b of document.querySelectorAll('.ext-level-btn')) b.classList.toggle('active', b === btn);
      renderHero();
      renderTool();
    });
  }

  for (const btn of document.querySelectorAll('.lc-tool-btn')) {
    btn.addEventListener('click', () => {
      state.tool = btn.dataset.tool;
      renderTool();
    });
  }

  els.bookSelect.addEventListener('change', async () => {
    state.bookId = els.bookSelect.value;
    state.edition = isOtBook(state.bookId) ? 'LXX' : 'NT_TAGNT';
    state.chapterKey = '1';
    state.verseKey = '1';
    state.statsResult = null;
    state.balancedResult = null;
    await loadActiveVerse();
  });
  els.editionSelect.addEventListener('change', async () => {
    state.edition = els.editionSelect.value;
    state.statsResult = null;
    state.balancedResult = null;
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
    const [catalog, rawRules] = await Promise.all([
      fetchCalcData('bible_catalog.json'),
      fetchCalcData('greek_grammar_rules.json').catch(() => [])
    ]);
    state.catalog = catalog;
    state.ruleCatalog = buildReadOnlyRuleCatalog(rawRules);
    populateBookSelect();
    await loadActiveVerse();
  } catch (err) {
    setStatus(`Error inicializando Calculadoras Lingüísticas: ${err.message}`, 'warn');
  }
}

bootstrap();
