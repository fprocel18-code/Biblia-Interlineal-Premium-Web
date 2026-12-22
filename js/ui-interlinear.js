import { esc, formatIntEs, ICONS, showToast } from './utils.js';
import {
  state,
  setState,
  getBookMeta,
  getGrammarRuleById,
  setOtEdition,
  setNtFilterMode,
  setInterlinearMode,
  loadBookById,
  navigateInBook,
  jumpToBookVerse,
  selectWord,
  computeActiveVerseDisplayRef,
  openGrammarLibrary,
  openGrammarRule,
  addStudyNote,
  loadParallelVersionsForActiveVerse,
  loadBatch1ParallelForVerse,
  pushVerseReturnPoint,
  returnToPreviousVerse,
  clearVerseReturnStack
} from './store.js';
import { buildPedagogicalGuide } from './ccat-parser.js';
import { analyzeVerseSyntax } from './syntax-analyzer.js';
import { analyzeVerseExpert } from './grammar-engine/core/grammar-engine.js';
import { renderExpertAnalysisSection, getExpertCopyTextByScope } from './ui-expert-panel.js';
import { openBookPickerDialog, openNumberPickerDialog, openNoteEditorDialog } from './ui-dialogs.js';
import { loadBook } from './data-loader.js';
import {
  BUILTIN_PATTERNS,
  splitVerseIntoClauses,
  getDefaultClauseIndex,
  searchSimilarClausesInBooks
} from '../extensions/engine/grammar-pattern-search.js';
import {
  buildWordLookup,
  enrichQuotedText,
  enrichSnippetText,
  formatMatchedWordsLine,
  buildExtensionVerseUrl
} from '../extensions/engine/word-display-helper.js';

const SAME_STRUCT_SAMPLES = {
  NT: { label: 'Muestra NT (Jn, Tit, Mt, Rom)', ids: ['nt_jhn', 'nt_tit', 'nt_mat', 'nt_rom'] },
  LXX: { label: 'Muestra LXX (Gn, Éx, Rut)', ids: ['lxx_gen', 'lxx_exod', 'lxx_ruth'] },
  HEBREW: { label: 'Muestra AT hebreo (Gn, Éx, Rut)', ids: ['lxx_gen', 'lxx_exod', 'lxx_ruth'] }
};

const MATCH_CLASS_META = {
  COINCIDENCIA_EXACTA: { label: 'Exacta', color: 'var(--secondary)' },
  COINCIDENCIA_ALTA: { label: 'Alta', color: 'var(--primary)' },
  COINCIDENCIA_PARCIAL: { label: 'Parcial', color: 'var(--tertiary)' },
  PARALELO_CONTEXTUAL: { label: 'Contextual', color: 'var(--text-secondary)' }
};

const sameStructureStates = new Map();
const sameStructureMeta = new Map();

function getSameStructureState(structKey) {
  if (!sameStructureStates.has(structKey)) {
    sameStructureStates.set(structKey, {
      open: false,
      clauseIndex: null,
      patternId: 'AUTO_CLAUSE',
      scope: 'CURRENT', // 'CURRENT' | 'SAMPLE'
      loading: false,
      error: null,
      result: null,
      searchedPatternId: null,
      searchedClauseIndex: null,
      searchedScope: null
    });
  }
  return sameStructureStates.get(structKey);
}

function getSampleConfig(bookId, isHeb) {
  if (isHeb) return SAME_STRUCT_SAMPLES.HEBREW;
  if (String(bookId || '').startsWith('nt_')) return SAME_STRUCT_SAMPLES.NT;
  return SAME_STRUCT_SAMPLES.LXX;
}

function renderSameStructureSection({
  structKey,
  bookId,
  chapterKey,
  verseKey,
  words,
  isHeb,
  refLabel
}) {
  const lang = isHeb ? 'hebrew' : 'greek';
  const clauses = splitVerseIntoClauses(words, lang);
  const ss = getSameStructureState(structKey);

  const defaultClauseIdx = getDefaultClauseIndex(clauses);
  const selectedClauseIdx = (ss.clauseIndex !== null && ss.clauseIndex >= 0 && ss.clauseIndex < clauses.length)
    ? ss.clauseIndex
    : defaultClauseIdx;
  ss.clauseIndex = selectedClauseIdx;
  const activeClause = clauses[selectedClauseIdx] || null;

  const detected = activeClause?.detectedPatterns || [];
  const detectedIds = new Set(detected.map((d) => d.pattern.id));
  const allLangPatterns = BUILTIN_PATTERNS.filter((p) => p.language === lang);
  const otherPatterns = allLangPatterns.filter((p) => !detectedIds.has(p.id));

  const selectedPatternId = ss.patternId === 'AUTO_CLAUSE' || (ss.patternId && allLangPatterns.some((p) => p.id === ss.patternId))
    ? ss.patternId
    : 'AUTO_CLAUSE';
  ss.patternId = selectedPatternId;

  sameStructureMeta.set(structKey, {
    bookId,
    chapterKey: String(chapterKey),
    verseKey: String(verseKey),
    isHeb,
    lang,
    refLabel,
    clauses,
    clauseIndex: selectedClauseIdx,
    activeClause,
    patternId: selectedPatternId
  });

  const sampleCfg = getSampleConfig(bookId, isHeb);
  const selectedPattern = selectedPatternId === 'AUTO_CLAUSE'
    ? (detected[0]?.pattern || null)
    : (allLangPatterns.find((p) => p.id === selectedPatternId) || null);
  const currentBookName = getBookMeta(bookId)?.nameEs || bookId;
  const dir = isHeb ? 'rtl' : 'ltr';
  const scriptCls = isHeb ? 'hebrew-font' : 'greek-font';

  const subtitle = activeClause
    ? `${clauses.length} oración${clauses.length === 1 ? '' : 'es'} en ${refLabel} · Seleccionada: «${activeClause.originalText}» (${activeClause.signature.summaryLabel})`
    : `Selecciona una oración de ${refLabel} para buscar estructuras paralelas.`;

  const res = ss.result;
  const displayResults = res?.filteredResults || [];
  const counts = res?.countsByClass || {};

  return `
    <div class="accordion-section" data-same-struct-box="${esc(structKey)}">
      <button type="button" class="accordion-trigger" data-toggle-same-struct="${esc(structKey)}">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="accordion-title">Buscar oraciones con la misma estructura gramatical</span>
            ${clauses.length > 1 ? `<span class="parallel-count-pill">${clauses.length} oraciones</span>` : ''}
          </div>
          <div class="accordion-subtitle parallel-subtitle-clamp">${esc(subtitle)}</div>
        </div>
        <span>${ss.open ? ICONS.expandLess : ICONS.expandMore}</span>
      </button>

      ${!ss.open ? `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:0 12px 10px 12px">
          ${clauses.slice(0, 4).map((cl) => `
            <button type="button" class="pill-btn ${cl.index === selectedClauseIdx ? 'active-primary' : ''}" data-quick-same-clause="${esc(structKey)}" data-clause-idx="${cl.index}" title="${esc(cl.glossText || cl.signature.summaryLabel)}" style="text-align:left">
              <strong>${esc(cl.shortLabel)}:</strong> <span class="${scriptCls}">${esc(cl.originalText)}</span>
            </button>
          `).join('')}
          <a class="pill-btn" href="${esc(buildExtensionVerseUrl('extensions/studio.html', {
            bookId,
            chapterKey,
            verseKey,
            isHeb,
            mode: structKey.startsWith('batch1:') ? 'BATCH1' : state.interlinearMode,
            ntMode: state.ntTextFilterMode,
            refLabel
          }))}" style="text-decoration:none">Estudio extendido</a>
          <a class="pill-btn" href="${esc(buildExtensionVerseUrl('extensions/linguistic-calculators/ui/calculators.html', {
            bookId,
            chapterKey,
            verseKey,
            isHeb,
            mode: structKey.startsWith('batch1:') ? 'BATCH1' : state.interlinearMode,
            ntMode: state.ntTextFilterMode,
            refLabel
          }))}" style="text-decoration:none">Calculadoras</a>
        </div>
      ` : ''}

      ${ss.open ? `
        <div class="accordion-body">
          ${clauses.length ? `
            <div style="display:flex;flex-direction:column;gap:6px">
              <span class="muted" style="font-size:11px;font-weight:700">1. Elige la oración del versículo cuya estructura quieres buscar:</span>
              <div style="display:flex;flex-direction:column;gap:5px">
                ${clauses.map((cl) => {
                  const isActive = cl.index === selectedClauseIdx;
                  return `
                    <button type="button" data-select-struct-clause="${esc(structKey)}" data-clause-idx="${cl.index}"
                      style="text-align:left;cursor:pointer;width:100%;padding:8px 10px;border-radius:10px;border:1.5px solid ${isActive ? 'var(--primary)' : 'var(--border)'};background:${isActive ? 'var(--primary-container)' : 'var(--surface)'};color:var(--text-primary);display:flex;flex-direction:column;gap:2px">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                        <strong style="font-size:12px;color:${isActive ? 'var(--primary)' : 'var(--text-primary)'}">${esc(cl.label)}${isActive ? ' · Seleccionada' : ''}</strong>
                        <span class="mono-font" style="font-size:10px;color:${isActive ? 'var(--primary)' : 'var(--text-secondary)'}">${esc(cl.signature.shortTag)}</span>
                      </div>
                      <div class="${scriptCls}" style="font-size:15px;font-weight:600;direction:${dir}">${esc(cl.originalText)}</div>
                      <div class="muted" style="font-size:11px;line-height:15px">
                        ${cl.translitText ? `<span style="font-style:italic">${esc(cl.translitText)}</span>` : ''}
                        ${cl.translitText && cl.glossText ? ' · ' : ''}
                        ${cl.glossText ? `<span>«${esc(cl.glossText)}»</span>` : ''}
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="flow-row" style="align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px">
            <label style="display:flex;flex-direction:column;gap:3px;min-width:210px;flex:2">
              <span class="muted" style="font-size:11px;font-weight:600">2. Qué comparar en otras oraciones</span>
              <select data-struct-pattern="${esc(structKey)}" style="padding:7px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text-primary);font-size:12px">
                <option value="AUTO_CLAUSE" ${selectedPatternId === 'AUTO_CLAUSE' ? 'selected' : ''}>
                  Estructura de esta oración: ${esc(activeClause?.signature?.summaryLabel || 'automática')}
                </option>
                ${detected.length ? `
                  <optgroup label="Patrones detectados en ${esc(activeClause?.shortLabel || 'esta oración')}">
                    ${detected.map((d) => `
                      <option value="${esc(d.pattern.id)}" ${d.pattern.id === selectedPatternId ? 'selected' : ''}>
                        ${esc(d.pattern.label)} (${d.count})
                      </option>
                    `).join('')}
                  </optgroup>
                ` : ''}
                ${otherPatterns.length ? `
                  <optgroup label="Otros patrones (${lang === 'hebrew' ? 'hebreo' : 'griego'})">
                    ${otherPatterns.map((p) => `
                      <option value="${esc(p.id)}" ${p.id === selectedPatternId ? 'selected' : ''}>
                        ${esc(p.label)}
                      </option>
                    `).join('')}
                  </optgroup>
                ` : ''}
              </select>
            </label>

            <label style="display:flex;flex-direction:column;gap:3px;min-width:170px;flex:1">
              <span class="muted" style="font-size:11px;font-weight:600">3. Alcance</span>
              <select data-struct-scope="${esc(structKey)}" style="padding:7px 8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text-primary);font-size:12px">
                <option value="CURRENT" ${ss.scope === 'CURRENT' ? 'selected' : ''}>Libro actual (${esc(currentBookName)})</option>
                <option value="SAMPLE" ${ss.scope === 'SAMPLE' ? 'selected' : ''}>${esc(sampleCfg.label)}</option>
              </select>
            </label>

            <button type="button" class="control-chip active-primary" data-run-same-struct="${esc(structKey)}" ${ss.loading ? 'disabled' : ''} style="align-self:flex-end;padding:8px 14px">
              ${ss.loading ? 'Buscando…' : 'Buscar oraciones'}
            </button>
          </div>

          ${selectedPattern ? `
            <div class="muted" style="font-size:11px;line-height:16px">
              Criterio activo: <strong>${esc(selectedPattern.label)}</strong> — ${esc(selectedPattern.description)}
            </div>
          ` : ''}

          ${ss.loading ? `
            <div class="progress-bar"><div></div></div>
            <div class="muted" style="font-size:12px">Segmentando y comparando oraciones del corpus seleccionado…</div>
          ` : ss.error ? `
            <div class="error-banner" style="margin-top:0">${esc(ss.error)}</div>
          ` : res ? `
            <div class="subtle-box" style="display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <strong style="font-size:12px">${displayResults.length} oración(es) coincidente(s) (${res.totalScannedClauses || 0} oraciones analizadas en ${res.totalScannedVerses} vers.)</strong>
                <div class="flow-row" style="gap:4px">
                  ${Object.entries(counts).map(([cls, n]) => {
                    const meta = MATCH_CLASS_META[cls] || { label: cls, color: 'var(--text-secondary)' };
                    return `<span class="mono-font" style="font-size:10px;padding:2px 6px;border-radius:999px;border:1px solid ${meta.color};color:${meta.color}">${esc(meta.label)}: ${n}</span>`;
                  }).join('')}
                </div>
              </div>
              <div class="muted" style="font-size:11px">
                Nota: Una semejanza estructural entre oraciones no garantiza idéntico significado contextual; verifica siempre el contexto.
              </div>
            </div>

            ${displayResults.length ? `
              <div style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto;padding-right:2px">
                ${displayResults.slice(0, 60).map((r) => {
                  const meta = MATCH_CLASS_META[r.matchClass] || { label: r.matchClass, color: 'var(--text-secondary)' };
                  const rIsHeb = r.language === 'hebrew';
                  const rScriptCls = rIsHeb ? 'hebrew-font' : 'greek-font';
                  return `
                    <button type="button" class="scholar-card compact" data-jump-struct="${esc(r.bookId)}|${esc(r.chapterKey)}|${esc(r.verseKey)}|${esc(r.language)}" data-origin-key="${esc(structKey)}" style="text-align:left;cursor:pointer;width:100%;display:flex;flex-direction:column;gap:4px">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                          <strong style="font-size:13px;color:var(--primary)">${esc(r.ref)}</strong>
                          <span class="muted" style="font-size:11px">${esc(r.clauseLabel || '')}</span>
                        </div>
                        <span class="mono-font" style="font-size:10px;padding:1px 6px;border-radius:999px;border:1px solid ${meta.color};color:${meta.color}">${esc(meta.label)}</span>
                      </div>
                      <div style="padding:5px 8px;border-radius:6px;background:var(--surface-variant);direction:${rIsHeb ? 'rtl' : 'ltr'}">
                        <div class="${rScriptCls}" style="font-size:15px;font-weight:700;color:var(--text-primary)">${esc(r.clauseOriginal || r.originalText || r.structureLabel)}</div>
                        <div style="font-size:11px;color:var(--text-secondary);direction:ltr;text-align:left">
                          ${r.clauseTranslit ? `<span style="font-style:italic">${esc(r.clauseTranslit)}</span>` : ''}
                          ${r.clauseTranslit && r.clauseGloss ? ' · ' : ''}
                          ${r.clauseGloss ? `<span>«${esc(r.clauseGloss)}»</span>` : ''}
                        </div>
                      </div>
                      <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:2px;direction:${rIsHeb ? 'rtl' : 'ltr'}">
                        ${(r.matchedWords || []).length
                          ? formatMatchedWordsLine(r.matchedWords, rIsHeb)
                          : `<span class="${rScriptCls}" style="font-size:13px;font-weight:600;color:var(--text-primary)">${esc(r.structureLabel)}</span>`}
                      </div>
                      ${(r.sharedFeatures || []).length ? `<div class="muted" style="font-size:11px">Coincide: ${esc(r.sharedFeatures.join(' · '))}</div>` : ''}
                      ${(r.differences || []).length ? `<div style="font-size:11px;color:var(--tertiary)">Diferencia: ${esc(r.differences.join(' · '))}</div>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
              ${displayResults.length > 60 ? `<div class="muted" style="font-size:11px">Mostrando las primeras 60 de ${displayResults.length} oraciones ordenadas por cercanía estructural.</div>` : ''}
            ` : `
              <div class="muted" style="font-size:12px">No se encontraron otras oraciones con esta estructura en el alcance seleccionado. Prueba con «${esc(sampleCfg.label)}».</div>
            `}
          ` : `
            <div class="muted" style="font-size:12px">Elige una oración arriba y pulsa «Buscar oraciones» para localizar otras oraciones con la misma estructura gramatical.</div>
          `}

          <div class="flow-row" style="gap:6px;padding-top:2px">
            <a class="pill-btn" href="${esc(buildExtensionVerseUrl('extensions/studio.html', {
              bookId,
              chapterKey,
              verseKey,
              isHeb,
              mode: structKey.startsWith('batch1:') ? 'BATCH1' : state.interlinearMode,
              ntMode: state.ntTextFilterMode,
              refLabel
            }))}" style="text-decoration:none">Abrir Estudio Extendido</a>
            <a class="pill-btn" href="${esc(buildExtensionVerseUrl('extensions/linguistic-calculators/ui/calculators.html', {
              bookId,
              chapterKey,
              verseKey,
              isHeb,
              mode: structKey.startsWith('batch1:') ? 'BATCH1' : state.interlinearMode,
              ntMode: state.ntTextFilterMode,
              refLabel
            }))}" style="text-decoration:none">Abrir Calculadoras Lingüísticas</a>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

async function runSameStructureSearch(structKey) {
  const meta = sameStructureMeta.get(structKey);
  if (!meta) return;
  const ss = getSameStructureState(structKey);
  const patternId = ss.patternId || 'AUTO_CLAUSE';

  ss.open = true;
  ss.loading = true;
  ss.error = null;
  setState({});

  try {
    let books = [];
    const expectedTestament = meta.isHeb ? 'HEB' : (meta.bookId.startsWith('nt_') ? 'NT' : 'LXX');
    const reuseActiveBook = (bId, expTest) => (
      state.activeBook && state.activeBook.id === bId && state.activeBook.testament === expTest
        ? state.activeBook
        : null
    );

    if (ss.scope === 'CURRENT') {
      const reused = reuseActiveBook(meta.bookId, expectedTestament);
      if (reused) {
        books = [reused];
      } else {
        const otEd = meta.isHeb ? 'HEBREW' : 'LXX';
        const ntMode = meta.bookId.startsWith('nt_') ? (state.ntTextFilterMode || 'HGIB') : 'TAGNT';
        const loaded = await loadBook(meta.bookId, ntMode, otEd);
        books = [loaded];
      }
    } else {
      const sampleCfg = getSampleConfig(meta.bookId, meta.isHeb);
      const isNtSample = sampleCfg === SAME_STRUCT_SAMPLES.NT;
      const otEd = meta.isHeb ? 'HEBREW' : 'LXX';
      const ntMode = state.ntTextFilterMode || 'HGIB';
      books = await Promise.all(
        sampleCfg.ids.map((bId) => {
          const exp = meta.isHeb ? 'HEB' : (isNtSample ? 'NT' : 'LXX');
          return reuseActiveBook(bId, exp) || loadBook(bId, ntMode, otEd);
        })
      );
    }

    const chosenClauseIdx = (ss.clauseIndex !== null && ss.clauseIndex >= 0 && ss.clauseIndex < (meta.clauses?.length || 0))
      ? ss.clauseIndex
      : meta.clauseIndex;
    const targetClause = meta.clauses?.[chosenClauseIdx] || meta.activeClause || null;

    const excludeClauseRef = {
      bookId: meta.bookId,
      chapterKey: meta.chapterKey,
      verseKey: meta.verseKey,
      clauseIndex: chosenClauseIdx
    };

    const raw = searchSimilarClausesInBooks({
      books,
      targetClause,
      patternId,
      maxResults: 150,
      sortBy: 'SCORE',
      excludeClauseRef
    });

    const filteredResults = raw.results || [];
    const countsByClass = raw.countsByClass || {};

    ss.loading = false;
    ss.searchedPatternId = patternId;
    ss.searchedClauseIndex = meta.clauseIndex;
    ss.searchedScope = ss.scope;
    ss.result = {
      ...raw,
      filteredResults,
      countsByClass
    };
    setState({});
  } catch (err) {
    ss.loading = false;
    ss.error = `Error al buscar oraciones: ${err?.message || err}`;
    setState({});
  }
}

function getFilteredCatalog() {
  if (state.testamentFilter === 'LXX') return state.catalog.filter((b) => b.testament === 'LXX');
  if (state.testamentFilter === 'NT') return state.catalog.filter((b) => b.testament === 'NT');
  return state.catalog;
}

function posTagInfo(guide) {
  if (guide.posCategory === 'VERB') return ['Verbo', 'verb'];
  if (guide.posCategory === 'NOUN') return ['Sust·Art', 'noun'];
  if (guide.posCategory === 'ADJ') return ['Adj·Pron', 'adj'];
  return ['Conector', 'conn'];
}

function renderWordTile(word, isSelected) {
  const isHeb = word.corpusSource === 'HEB';
  const guide = buildPedagogicalGuide(word);
  const [tagLabel, tagCls] = posTagInfo(guide);
  const mark = word.editionTag && !word.editionTag.includes('NKO') && !word.editionTag.includes('HGIB')
    ? (word.editionTag === 'NA28' ? ' *' : word.editionTag === 'TR' ? ' +' : ' †')
    : '';
  const markColor = word.editionTag === 'NA28' ? 'var(--primary)' : word.editionTag === 'TR' ? 'var(--tertiary)' : 'var(--text-secondary)';
  const formHtml = isHeb
    ? `<span class="word-hebrew">${esc(word.greekForm)}</span>`
    : `<span class="word-greek">${esc(word.greekForm)}</span>${mark ? `<span class="word-mark" style="color:${markColor}">${esc(mark)}</span>` : ''}`;

  return `
    <button type="button" class="word-tile ${isSelected ? 'selected' : ''}" data-word-id="${esc(word.id)}">
      ${state.showBeginnerTags ? `<span class="word-pos-tag ${tagCls}">${esc(tagLabel)}</span>` : ''}
      <span class="word-form-row">${formHtml}</span>
      ${state.showTranslit && word.transliteration ? `<span class="word-translit">${esc(word.transliteration)}</span>` : ''}
      ${state.showGloss ? `<span class="word-gloss" style="color:${word.isLoadedTerm ? 'var(--tertiary)' : 'var(--text-primary)'}">${esc(word.glossEs || 'sin dato')}</span>` : ''}
      ${state.showMorph && word.morphCode ? `<span class="word-morph">${esc(word.morphCode)}</span>` : ''}
    </button>
  `;
}

function renderConstructionBreakdown(syntaxReport, words, isHeb, expertReport = null, scopeId = 'corpus', refLabel = '') {
  if (!syntaxReport && !expertReport) return '';
  const appliedRules = (syntaxReport?.appliedRuleIds || [])
    .map((id) => getGrammarRuleById(id))
    .filter(Boolean);

  // Deduplicated parallel references discovered by syntax-analyzer
  const parallelMap = new Map();
  for (const item of syntaxReport?.items || []) {
    for (const p of item.parallelRefs || []) {
      const key = `${p.bookId}|${p.chapterKey}|${p.verseKey}`;
      if (!parallelMap.has(key)) parallelMap.set(key, p);
    }
  }
  const parallelRefs = [...parallelMap.values()];

  return `
    <div class="accordion-body">
      ${expertReport ? renderExpertAnalysisSection({
        expertReport,
        words,
        refLabel,
        libraryRuleTitles: appliedRules.map((r) => r.title),
        showTrace: state.showExpertTrace,
        showAlternatives: state.showExpertAlternatives,
        showGuide: state.showExpertGuide,
        guideDepth: state.expertGuideDepth,
        appState: state,
        scopeId
      }) : (syntaxReport ? (() => {
        const cbLookup = buildWordLookup(words, []);
        const fmtCb = (txt) => enrichQuotedText(txt, cbLookup);
        return `
          ${syntaxReport.constructionSkeleton ? `
            <div class="primary-box">
              <strong style="font-size:12px;color:var(--on-primary-container)">Estructura de la oración</strong>
              <div style="font-size:13px;font-weight:600;color:var(--text-primary)">${fmtCb(syntaxReport.constructionSkeleton)}</div>
              ${syntaxReport.constructionDummies ? `
                <div style="font-size:12px;line-height:18px;color:var(--text-secondary)">
                  <strong>Con peras y manzanas:</strong> ${fmtCb(syntaxReport.constructionDummies)}
                </div>
              ` : ''}
            </div>
          ` : ''}
          ${(syntaxReport.items || []).map((item) => {
            const linkedRule = item.ruleId ? getGrammarRuleById(item.ruleId) : null;
            const snippetHint = item.greekSnippet ? enrichSnippetText(item.greekSnippet, cbLookup) : '';
            return `
              <div class="scholar-card compact" style="background:${item.isConfirmedSource ? 'var(--surface-variant)' : 'var(--surface)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong style="font-size:13px">${fmtCb(item.title)}</strong>
                  <span class="mono-font" style="font-size:10px;color:${item.isConfirmedSource ? 'var(--secondary)' : 'var(--tertiary)'}">
                    ${item.isConfirmedSource ? 'Biblioteca + Morfología' : 'Inferencia contextual'}
                  </span>
                </div>
                ${item.greekSnippet ? `
                  <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
                    <span class="${isHeb ? 'hebrew-font' : 'greek-font'} text-primary" style="font-size:15px;font-weight:700">${esc(item.greekSnippet)}</span>
                    ${snippetHint}
                  </div>
                ` : ''}
                <div style="font-size:12px;line-height:18px">${fmtCb(item.description)}</div>
                <div class="flow-row">
                  ${item.ruleId ? `<button type="button" class="pill-btn" data-open-rule="${esc(item.ruleId)}">${linkedRule ? esc(linkedRule.title) : 'Ver regla gramatical'}</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        `;
      })() : '')}

      ${(appliedRules.length || parallelRefs.length) ? `
        <div class="subtle-box" style="display:flex;flex-direction:column;gap:6px">
          ${appliedRules.length ? `
            <div>
              <strong style="font-size:11px;color:var(--primary);display:block;margin-bottom:4px">Reglas de la biblioteca detectadas en este versículo</strong>
              <div class="flow-row">
                ${appliedRules.map((r) => `
                  <button type="button" class="pill-btn" data-open-rule="${esc(r.id)}">${esc(r.title)}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${parallelRefs.length ? `
            <div>
              <strong style="font-size:11px;color:var(--secondary);display:block;margin-bottom:4px">Ejemplos paralelos relacionados</strong>
              <div class="flow-row">
                ${parallelRefs.map((p) => `
                  <button type="button" class="pill-btn" data-jump-parallel="${esc(p.bookId)}|${esc(p.chapterKey)}|${esc(p.verseKey)}">${esc(p.label)}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

function renderParallelVersionsAccordion({
  isOpen,
  parallelState,
  refLabel,
  triggerAttr,
  retryAttr
}) {
  const versions = parallelState?.versions || [];
  const loading = Boolean(parallelState?.loading);
  const error = parallelState?.error || null;
  const availableVersions = versions.filter((v) => v.text);
  const preview = availableVersions[0];

  let subtitle = `Comparación paralela de ${refLabel}`;
  if (loading) {
    subtitle = 'Cargando traducciones disponibles…';
  } else if (error) {
    subtitle = 'No se pudieron cargar las traducciones.';
  } else if (!isOpen && preview) {
    subtitle = `${preview.abbr}: «${preview.text}»`;
  } else if (versions.length) {
    subtitle = `${availableVersions.length} de ${versions.length} traducciones disponibles para ${refLabel}`;
  }

  return `
    <div class="accordion-section parallel-accordion-section">
      <button type="button" class="accordion-trigger" ${triggerAttr}>
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="accordion-title">Versiones bíblicas en paralelo</span>
            ${versions.length ? `<span class="parallel-count-pill">${availableVersions.length} versiones</span>` : ''}
          </div>
          <div class="accordion-subtitle parallel-subtitle-clamp">${esc(subtitle)}</div>
        </div>
        <span>${isOpen ? ICONS.expandLess : ICONS.expandMore}</span>
      </button>

      ${isOpen ? `
        <div class="accordion-body">
          ${loading ? `
            <div class="progress-bar"><div></div></div>
            <div class="muted" style="font-size:12px">Consultando traducciones paralelas para ${esc(refLabel)}…</div>
          ` : error ? `
            <div class="error-banner" style="margin-top:0;display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span>${esc(error)}</span>
              <button type="button" class="pill-btn" ${retryAttr}>Reintentar</button>
            </div>
          ` : versions.length ? `
            <div class="parallel-versions-grid">
              ${versions.map((ver) => `
                <div class="parallel-version-card">
                  <div class="parallel-version-head">
                    <span class="parallel-version-abbr">${esc(ver.abbr)}</span>
                    <span class="parallel-version-title" title="${esc(ver.title)}">${esc(ver.title)}</span>
                    ${ver.span ? `<span class="parallel-version-span">vv. ${esc(ver.span)}</span>` : ''}
                  </div>
                  ${ver.text
                    ? `<div class="parallel-version-text">${esc(ver.text)}</div>`
                    : `<div class="parallel-version-empty">Versículo no incluido en esta edición.</div>`}
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="muted" style="font-size:12px">No hay traducciones paralelas disponibles para esta referencia.</div>
          `}
        </div>
      ` : ''}
    </div>
  `;
}

function renderBatch1Verses() {
  const verses = state.batch1?.verses || [];
  if (!verses.length) {
    return `<div class="scholar-card"><p class="muted">Cargando Tanda 1 (Génesis 1:1–5)…</p></div>`;
  }
  return verses.map((v) => {
    const notesOpen = Boolean(state.expandedBatchNotes[v.verseGreek]);
    const parallelOpen = Boolean(state.expandedBatchParallel[v.verseGreek]);
    const parallelState = state.batchParallelStates[String(v.verseGreek)] || null;
    const hasHebrew = (v.hebrewComparison?.hebrewSegment || '').length > 0;
    const batchSyntax = analyzeVerseSyntax(v.words || []);
    const batchExpert = analyzeVerseExpert(v.words || [], {
      verseId: `batch1:gen:1:${v.verseGreek}`,
      existingLiteral: v.continuousTranslationEs || null
    });
    return `
      <article class="scholar-card" data-batch-verse="${esc(v.verseGreek)}">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap">
            <strong style="font-size:16px">${esc(v.refDisplay)}</strong>
            <span class="greek-font muted" style="font-size:13px">${esc(v.bookGreek)} · Rahlfs LXX</span>
          </div>
          <span class="mono-font muted" style="font-size:11px">${(v.words || []).length} palabras</span>
        </div>
        <div class="muted" style="font-size:11px">${esc(v.tvtmsNote)}</div>

        <div class="word-flow">
          ${(v.words || []).map((w) => renderWordTile(w, state.selectedWord?.id === w.id)).join('')}
        </div>

        <div class="subtle-box">
          <div class="muted" style="font-size:12px;font-weight:600">Traducción continua literal (desde el griego)</div>
          <div style="font-size:16px;line-height:23px">${esc(v.continuousTranslationEs)}</div>
        </div>

        ${renderParallelVersionsAccordion({
          isOpen: parallelOpen,
          parallelState,
          refLabel: v.refDisplay || `Génesis 1:${v.verseGreek}`,
          triggerAttr: `data-toggle-batch-parallel="${v.verseGreek}"`,
          retryAttr: `data-retry-batch-parallel="${v.verseGreek}"`
        })}

        ${renderSameStructureSection({
          structKey: `batch1:lxx_gen:1:${v.verseGreek}`,
          bookId: 'lxx_gen',
          chapterKey: '1',
          verseKey: String(v.verseGreek),
          words: v.words || [],
          isHeb: false,
          refLabel: v.refDisplay || `Génesis 1:${v.verseGreek}`
        })}

        <div class="accordion-section">
          <button type="button" class="accordion-trigger" data-toggle-batch-note="${v.verseGreek}">
            <div>
              <div class="accordion-title" style="font-size:12px">Construcción gramatical, sintaxis, rasgos LXX, paralelo hebreo y crítica textual</div>
              <div class="accordion-subtitle">${esc(batchSyntax.clauseSummary)}</div>
            </div>
            <span>${notesOpen ? ICONS.expandLess : ICONS.expandMore}</span>
          </button>
          ${notesOpen ? `
            <div class="accordion-body">
              ${renderConstructionBreakdown(batchSyntax, v.words || [], false, batchExpert, `batch_${v.verseGreek}`, v.refDisplay || `Génesis 1:${v.verseGreek}`)}
              ${(v.syntaxNotes || []).length ? `
                <div>
                  <div style="font-size:12px;font-weight:700;margin-bottom:3px">Notas filológicas del versículo</div>
                  ${v.syntaxNotes.map((s) => `<div style="font-size:13px;margin-bottom:2px">• ${esc(s)}</div>`).join('')}
                </div>
              ` : ''}
              ${(v.lxxFeatures || []).length ? `
                <div>
                  <div style="font-size:12px;font-weight:700;margin-bottom:3px">Rasgos propios de la Septuaginta</div>
                  ${v.lxxFeatures.map((s) => `<div style="font-size:13px;margin-bottom:2px">• ${esc(s)}</div>`).join('')}
                </div>
              ` : ''}
              ${hasHebrew ? `
                <div class="scholar-card compact" style="background:var(--surface)">
                  <div style="font-size:12px;font-weight:700">Comparación con el Texto Masorético (información aparte, sin juicio)</div>
                  <div class="muted" style="font-size:12px">${esc(v.hebrewComparison.parallelSource)}</div>
                  <div class="hebrew-font" style="font-size:19px;line-height:28px;font-weight:600">${esc(v.hebrewComparison.hebrewSegment)}</div>
                  <div class="muted" style="font-size:12px;font-style:italic">${esc(v.hebrewComparison.hebrewTranslit)}</div>
                  <div style="font-size:12px">${esc(v.hebrewComparison.notes)}</div>
                </div>
              ` : ''}
              <div>
                <div style="font-size:12px;font-weight:700;margin-bottom:2px">Crítica textual (testigos principales)</div>
                <div class="muted" style="font-size:12px">${esc(v.textualCriticismSummary)}</div>
              </div>
            </div>
          ` : ''}
        </div>
      </article>
    `;
  }).join('');
}

function renderCorpusVerse(activeBook, currentChapterObj, currentVerseRaw) {
  const activeMeta = getBookMeta(state.activeBookId);
  if (state.loadingBook || !activeBook || !currentVerseRaw) {
    return `
      <article class="scholar-card">
        <div class="progress-bar"><div></div></div>
        <p class="muted" style="margin:0">Cargando texto morfológico y léxico de ${esc(activeMeta?.nameEs || state.activeBookId)}…</p>
      </article>
    `;
  }

  const words = state.activeCorpusWords || [];
  const isHeb = activeBook.testament === 'HEB';
  const verseDisplayRef = computeActiveVerseDisplayRef(activeBook, currentChapterObj?.c, currentVerseRaw.v);
  const isBatch1Eligible = state.activeBookId === 'lxx_gen' &&
    state.otTextEdition !== 'HEBREW' &&
    state.activeChapterKey === '1' &&
    ['1', '2', '3', '4', '5'].includes(state.activeVerseKey);

  const verbs = words.filter((w) => buildPedagogicalGuide(w).posCategory === 'VERB');
  const nounsCount = words.filter((w) => buildPedagogicalGuide(w).posCategory === 'NOUN').length;
  const connCount = words.filter((w) => buildPedagogicalGuide(w).posCategory === 'CONN').length;
  const syntaxReport = state.activeVerseSyntaxReport;

  return `
    <article class="scholar-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
        <div>
          <div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap">
            <strong style="font-size:17px">${esc(verseDisplayRef)}</strong>
            <span class="greek-font muted" style="font-size:13px">${esc(activeBook.nameGreek)} · ${esc(activeBook.source)}</span>
          </div>
          ${currentVerseRaw.sp && currentVerseRaw.gr && currentVerseRaw.sp !== currentVerseRaw.gr ? `
            <div class="text-primary" style="font-size:11px">TVTMS: Biblia ES ${esc(currentVerseRaw.sp)} ↔ LXX ${esc(currentVerseRaw.gr)}</div>
          ` : ''}
        </div>
        <button type="button" class="btn-text" id="btnAddVerseNote">+ Nota</button>
      </div>

      ${isBatch1Eligible ? `
        <div class="info-banner">
          <span>Génesis 1:1–5 tiene aparato filológico completo en «Tanda 1».</span>
          <button type="button" class="btn-text" id="btnSwitchBatch1" style="padding:2px 6px">Ver Tanda 1</button>
        </div>
      ` : ''}

      <div class="word-flow ${isHeb ? 'rtl' : ''}">
        ${words.map((w) => renderWordTile(w, state.selectedWord?.id === w.id)).join('')}
      </div>

      ${state.showBeginnerTags && words.length ? `
        <div class="subtle-box">
          <div class="text-secondary" style="font-size:12px;font-weight:700">Mapa rápido del versículo (para principiantes)</div>
          <div style="font-size:12px;color:var(--text-secondary)">
            • ${verbs.length} verbo(s) · ${nounsCount} sustantivos/artículos · ${connCount} conectores/partículas.
            ${verbs.length ? `<br>• Verbos clave: ${verbs.slice(0, 4).map((v) => `«${esc(v.greekForm)}» (${esc(v.glossEs)})`).join(', ')}` : ''}
          </div>
        </div>
      ` : ''}

      ${renderParallelVersionsAccordion({
        isOpen: state.showParallelVersions,
        parallelState: state.parallelVerseState,
        refLabel: verseDisplayRef,
        triggerAttr: 'id="btnToggleParallelVersions"',
        retryAttr: 'id="btnRetryParallelVersions"'
      })}

      ${renderSameStructureSection({
        structKey: `corpus:${activeBook.id}:${isHeb ? 'HEB' : 'GR'}:${currentChapterObj?.c || state.activeChapterKey}:${currentVerseRaw.v}`,
        bookId: activeBook.id,
        chapterKey: currentChapterObj?.c || state.activeChapterKey,
        verseKey: currentVerseRaw.v,
        words,
        isHeb,
        refLabel: verseDisplayRef
      })}

      ${syntaxReport ? `
        <div class="accordion-section">
          <button type="button" class="accordion-trigger" id="btnToggleVerseSyntax">
            <div>
              <div class="accordion-title">Construcción gramatical del versículo (paso a paso)</div>
              <div class="accordion-subtitle">${esc(syntaxReport.clauseSummary)}</div>
            </div>
            <span>${state.showVerseSyntaxHelper ? ICONS.expandLess : ICONS.expandMore}</span>
          </button>

          ${state.showVerseSyntaxHelper ? renderConstructionBreakdown(syntaxReport, words, isHeb, state.activeVerseExpertReport, 'corpus', verseDisplayRef) : ''}
        </div>
      ` : ''}
    </article>
  `;
}

export function renderInterlinearScreen(container) {
  const filteredCatalog = getFilteredCatalog();
  const activeBookMeta = getBookMeta(state.activeBookId);
  const activeBook = state.activeBook;
  const chapters = activeBook?.chapters || [];
  const safeChIdx = Math.max(0, chapters.findIndex((c) => c.c === state.activeChapterKey));
  const currentChapterObj = chapters[safeChIdx] || null;
  const versesInChapter = currentChapterObj?.vs || [];
  const safeVsIdx = Math.max(0, versesInChapter.findIndex((v) => v.v === state.activeVerseKey));
  const currentVerseRaw = versesInChapter[safeVsIdx] || null;
  const isAtFirstVerse = safeChIdx === 0 && safeVsIdx === 0;
  const isAtLastVerse = safeChIdx === chapters.length - 1 && safeVsIdx === versesInChapter.length - 1;

  const isOtContext = activeBookMeta?.testament === 'LXX' || state.interlinearMode === 'BATCH1';
  const isNtContext = activeBookMeta?.testament === 'NT';

  const ntModeLabels = [
    ['NA28', 'Crítico (NA28)'],
    ['TR', 'Textus Receptus (TR)'],
    ['TAGNT', 'Combinado (TAGNT)'],
    ['HGIB', 'Interlineal Español (hgib)']
  ];

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:24px">
      <!-- Toolbar Card -->
      <section class="scholar-card compact">
        <!-- Row 1: Book / Chapter / Verse Selectors + Prev/Next -->
        <div class="flow-row">
          <button type="button" class="selector-btn" id="btnPickBook">
            <span>${esc(activeBookMeta?.nameEs || state.activeBookId)}</span>
            ${ICONS.dropdown}
          </button>

          ${state.interlinearMode === 'CORPUS' && currentChapterObj ? `
            <button type="button" class="selector-btn" id="btnPickChapter">
              <span>${currentChapterObj.c === 'Prolog' ? 'Pról.' : `Cap. ${esc(currentChapterObj.c)}`}</span>
              ${ICONS.dropdown}
            </button>
          ` : ''}

          ${state.interlinearMode === 'CORPUS' && currentVerseRaw ? `
            <button type="button" class="selector-btn" id="btnPickVerse">
              <span>v. ${esc(currentVerseRaw.v)}</span>
              ${ICONS.dropdown}
            </button>
            <button type="button" class="nav-arrow-btn" id="btnPrevVerse" ${isAtFirstVerse ? 'disabled' : ''} aria-label="Versículo anterior">${ICONS.prev}</button>
            <button type="button" class="nav-arrow-btn" id="btnNextVerse" ${isAtLastVerse ? 'disabled' : ''} aria-label="Versículo siguiente">${ICONS.next}</button>
          ` : ''}

          ${state.interlinearMode === 'BATCH1' ? `
            <button type="button" class="selector-btn" id="btnExitBatch1">
              <span>Tanda 1: Gn 1:1–5</span>
            </button>
          ` : ''}
        </div>

        <!-- Row 2: Display toggles + Grammar Library + Options -->
        <div class="flow-row">
          <button type="button" class="toggle-chip ${state.showTranslit ? 'active' : ''}" id="tglTranslit">Translit.</button>
          <button type="button" class="toggle-chip ${state.showGloss ? 'active' : ''}" id="tglGloss">Glosa</button>
          <button type="button" class="toggle-chip ${state.showMorph ? 'active' : ''}" id="tglMorph">Morf.</button>
          <button type="button" class="toggle-chip secondary-accent ${state.showBeginnerTags ? 'active' : ''}" id="tglBeginner">Guía</button>
          <button type="button" class="toggle-chip" id="btnOpenGrammar">
            <span style="color:var(--primary);display:inline-flex">${ICONS.school}</span>
            <span>Reglas y Glosario</span>
          </button>
          <button type="button" class="toggle-chip ${state.showOptionsPanel ? 'active' : ''}" id="tglOptions">
            ${state.showOptionsPanel ? 'Opciones ▲' : 'Opciones ▾'}
          </button>
        </div>

        <!-- Quick OT Edition Switcher -->
        ${isOtContext ? `
          <div class="edition-switcher-row">
            <button type="button" class="edition-btn ${state.otTextEdition === 'LXX' ? 'active' : ''}" data-ot-ed="LXX">
              AT: Septuaginta LXX
            </button>
            <button type="button" class="edition-btn ${state.otTextEdition === 'HEBREW' ? 'active' : ''}" data-ot-ed="HEBREW">
              AT: Hebreo (Interlineal)
            </button>
          </div>
        ` : ''}

        <!-- Quick NT Edition Switcher (visible when Options is closed) -->
        ${isNtContext && !state.showOptionsPanel ? `
          <div class="edition-switcher-row">
            <button type="button" class="edition-btn ${state.ntTextFilterMode === 'HGIB' ? 'active' : ''}" data-nt-quick="HGIB">
              NT: Interlineal ES (HGIB)
            </button>
            <button type="button" class="edition-btn ${state.ntTextFilterMode === 'NA28' ? 'active' : ''}" data-nt-quick="NA28">
              NT: Crítico NA28
            </button>
          </div>
        ` : ''}

        <!-- Collapsible Options Panel -->
        ${state.showOptionsPanel ? `
          <div class="options-box">
            <div class="flow-row">
              <span class="muted" style="font-size:12px;font-weight:600">Modo:</span>
              <button type="button" class="control-chip ${state.interlinearMode === 'BATCH1' ? 'active-dark' : ''}" data-set-mode="BATCH1">Tanda 1 (Gn 1:1–5)</button>
              <button type="button" class="control-chip ${state.interlinearMode === 'CORPUS' ? 'active-dark' : ''}" data-set-mode="CORPUS">Corpus (${formatIntEs(state.catalog.length || 66)} libros)</button>
            </div>
            <div class="flow-row">
              <span class="muted" style="font-size:12px;font-weight:600">Texto:</span>
              <button type="button" class="control-chip ${state.testamentFilter === 'ALL' ? 'active-primary' : ''}" data-test-filter="ALL">Todo</button>
              <button type="button" class="control-chip ${state.testamentFilter === 'LXX' ? 'active-primary' : ''}" data-test-filter="LXX">AT Septuaginta (39)</button>
              <button type="button" class="control-chip ${state.testamentFilter === 'NT' ? 'active-primary' : ''}" data-test-filter="NT">NT Griego (27)</button>
            </div>
            ${isNtContext ? `
              <div class="flow-row">
                <span class="muted" style="font-size:12px;font-weight:600">NT:</span>
                ${ntModeLabels.map(([code, lbl]) => `
                  <button type="button" class="control-chip ${state.ntTextFilterMode === code ? 'active-primary' : ''}" data-nt-mode="${code}">${esc(lbl)}</button>
                `).join('')}
              </div>
              <div class="muted" style="font-size:11px">
                ${state.ntTextFilterMode === 'HGIB'
                  ? 'Interlineal español completo palabra por palabra (fuente hgib).'
                  : 'Leyenda TAGNT: * solo NA28 · + solo Textus Receptus · † variantes bizantinas / WH.'}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </section>

      <!-- Return-to-Origin Banner -->
      ${state.verseReturnStack?.length ? (() => {
        const stack = state.verseReturnStack;
        const prev = stack[stack.length - 1];
        const first = stack[0];
        const showOriginShortcut = stack.length > 1;
        const reasonText = prev.reason === 'same-structure'
          ? `Abierto desde coincidencia gramatical de ${prev.refLabel}`
          : `Llegaste aquí desde ${prev.refLabel}`;
        return `
          <section class="scholar-card compact" id="verseReturnBanner" style="background:var(--primary-container);border:1px solid var(--primary);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;flex:1">
              <button type="button" class="control-chip active-primary" id="btnReturnPrevVerse" style="display:inline-flex;align-items:center;gap:5px;padding:7px 12px">
                <span style="display:inline-flex">${ICONS.back}</span>
                <span>Regresar a ${esc(prev.refLabel)}</span>
              </button>
              ${showOriginShortcut ? `
                <button type="button" class="pill-btn" id="btnReturnOriginVerse" style="background:var(--surface)">
                  Inicio: ${esc(first.refLabel)}
                </button>
              ` : ''}
              <span class="muted" style="font-size:11px;color:var(--on-primary-container)">${esc(reasonText)}</span>
            </div>
            <button type="button" class="btn-text" id="btnDismissReturnStack" aria-label="Ocultar botón regresar" title="Ocultar botón regresar" style="padding:4px 6px;min-width:auto">${ICONS.close}</button>
          </section>
        `;
      })() : ''}

      <!-- Reading Content -->
      ${state.interlinearMode === 'BATCH1'
        ? renderBatch1Verses()
        : renderCorpusVerse(activeBook, currentChapterObj, currentVerseRaw)}
    </div>
  `;

  // Bind Toolbar events
  container.querySelector('#btnPickBook')?.addEventListener('click', () => {
    openBookPickerDialog({
      books: filteredCatalog,
      selectedBookId: state.activeBookId,
      onSelect: (bookId, chKey) => {
        state.interlinearMode = 'CORPUS';
        loadBookById(bookId, { chapterKey: chKey, verseKey: '1' });
      }
    });
  });

  container.querySelector('#btnPickChapter')?.addEventListener('click', () => {
    openNumberPickerDialog({
      title: `${activeBook?.nameEs || ''} · Capítulos`,
      items: chapters.map((c) => c.c),
      selectedItem: currentChapterObj?.c,
      labelFormatter: (c) => (c === 'Prolog' ? 'Pról.' : c),
      onSelect: (ch) => navigateInBook(ch, '1')
    });
  });

  container.querySelector('#btnPickVerse')?.addEventListener('click', () => {
    openNumberPickerDialog({
      title: `${activeBook?.nameEs || ''} ${currentChapterObj?.c || ''} · Versículos`,
      items: versesInChapter.map((v) => v.v),
      selectedItem: currentVerseRaw?.v,
      onSelect: (v) => navigateInBook(currentChapterObj.c, v)
    });
  });

  container.querySelector('#btnPrevVerse')?.addEventListener('click', () => {
    if (safeVsIdx > 0) {
      navigateInBook(currentChapterObj.c, versesInChapter[safeVsIdx - 1].v);
    } else if (safeChIdx > 0) {
      const prevCh = chapters[safeChIdx - 1];
      const lastV = prevCh.vs?.[prevCh.vs.length - 1];
      if (lastV) navigateInBook(prevCh.c, lastV.v);
    }
  });

  container.querySelector('#btnNextVerse')?.addEventListener('click', () => {
    if (safeVsIdx < versesInChapter.length - 1) {
      navigateInBook(currentChapterObj.c, versesInChapter[safeVsIdx + 1].v);
    } else if (safeChIdx < chapters.length - 1) {
      const nextCh = chapters[safeChIdx + 1];
      const firstV = nextCh.vs?.[0];
      if (firstV) navigateInBook(nextCh.c, firstV.v);
    }
  });

  container.querySelector('#btnExitBatch1')?.addEventListener('click', () => setInterlinearMode('CORPUS'));
  container.querySelector('#tglTranslit')?.addEventListener('click', () => setState({ showTranslit: !state.showTranslit }));
  container.querySelector('#tglGloss')?.addEventListener('click', () => setState({ showGloss: !state.showGloss }));
  container.querySelector('#tglMorph')?.addEventListener('click', () => setState({ showMorph: !state.showMorph }));
  container.querySelector('#tglBeginner')?.addEventListener('click', () => setState({ showBeginnerTags: !state.showBeginnerTags }));
  container.querySelector('#tglOptions')?.addEventListener('click', () => setState({ showOptionsPanel: !state.showOptionsPanel }));
  container.querySelector('#btnOpenGrammar')?.addEventListener('click', () => openGrammarLibrary(0));

  container.querySelectorAll('[data-ot-ed]').forEach((btn) => {
    btn.addEventListener('click', () => setOtEdition(btn.getAttribute('data-ot-ed')));
  });
  container.querySelectorAll('[data-nt-quick]').forEach((btn) => {
    btn.addEventListener('click', () => setNtFilterMode(btn.getAttribute('data-nt-quick')));
  });
  container.querySelectorAll('[data-nt-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setNtFilterMode(btn.getAttribute('data-nt-mode')));
  });
  container.querySelectorAll('[data-set-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setInterlinearMode(btn.getAttribute('data-set-mode')));
  });
  container.querySelectorAll('[data-test-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-test-filter');
      state.testamentFilter = next;
      const list = getFilteredCatalog();
      if (list.length && !list.some((b) => b.id === state.activeBookId)) {
        state.interlinearMode = 'CORPUS';
        loadBookById(list[0].id);
      } else {
        setState({});
      }
    });
  });

  // Word clicks (tiles or construction map)
  container.querySelectorAll('[data-word-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wId = btn.getAttribute('data-word-id');
      if (state.interlinearMode === 'BATCH1') {
        for (const v of state.batch1?.verses || []) {
          const hit = (v.words || []).find((w) => w.id === wId);
          if (hit) {
            selectWord(hit, v.refDisplay, v.words, true);
            return;
          }
        }
      } else {
        const hit = (state.activeCorpusWords || []).find((w) => w.id === wId);
        if (hit) {
          selectWord(hit, computeActiveVerseDisplayRef(), state.activeCorpusWords, true);
        }
      }
    });
  });

  // Batch1 expandable parallel versions
  container.querySelectorAll('[data-toggle-batch-parallel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vg = Number(btn.getAttribute('data-toggle-batch-parallel'));
      const nextOpen = !state.expandedBatchParallel[vg];
      state.expandedBatchParallel = {
        ...state.expandedBatchParallel,
        [vg]: nextOpen
      };
      if (nextOpen) {
        loadBatch1ParallelForVerse(vg);
      }
      setState({});
    });
  });

  container.querySelectorAll('[data-retry-batch-parallel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vg = Number(btn.getAttribute('data-retry-batch-parallel'));
      const copy = { ...state.batchParallelStates };
      delete copy[String(vg)];
      state.batchParallelStates = copy;
      loadBatch1ParallelForVerse(vg);
    });
  });

  container.querySelector('#btnToggleParallelVersions')?.addEventListener('click', () => {
    const next = !state.showParallelVersions;
    setState({ showParallelVersions: next });
  });

  container.querySelector('#btnRetryParallelVersions')?.addEventListener('click', () => {
    loadParallelVersionsForActiveVerse();
  });

  // Batch1 expandable notes
  container.querySelectorAll('[data-toggle-batch-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vg = Number(btn.getAttribute('data-toggle-batch-note'));
      state.expandedBatchNotes = {
        ...state.expandedBatchNotes,
        [vg]: !state.expandedBatchNotes[vg]
      };
      setState({});
    });
  });

  container.querySelector('#btnSwitchBatch1')?.addEventListener('click', () => setInterlinearMode('BATCH1'));

  container.querySelector('#btnAddVerseNote')?.addEventListener('click', () => {
    const ref = computeActiveVerseDisplayRef();
    openNoteEditorDialog({
      catalog: state.catalog,
      initialNote: { bookId: state.activeBookId, verseRef: ref },
      onSave: (payload) => {
        addStudyNote(payload);
        showToast('Nota de estudio guardada');
      }
    });
  });

  container.querySelector('#btnToggleVerseSyntax')?.addEventListener('click', () => {
    setState({ showVerseSyntaxHelper: !state.showVerseSyntaxHelper });
  });
  container.querySelectorAll('[data-toggle-expert-alts]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ showExpertAlternatives: !state.showExpertAlternatives }));
  });
  container.querySelectorAll('[data-toggle-expert-trace]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ showExpertTrace: !state.showExpertTrace }));
  });
  container.querySelectorAll('[data-toggle-expert-guide]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ showExpertGuide: !state.showExpertGuide }));
  });
  container.querySelectorAll('[data-expert-guide-depth]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextDepth = Number(btn.getAttribute('data-expert-guide-depth'));
      if (nextDepth === 1 || nextDepth === 2 || nextDepth === 3) {
        setState({ expertGuideDepth: nextDepth, showExpertGuide: true });
      }
    });
  });
  container.querySelectorAll('[data-scroll-expert-clause]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-scroll-expert-clause');
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });
  container.querySelectorAll('[data-copy-expert]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scopeId = btn.getAttribute('data-copy-expert');
      const text = getExpertCopyTextByScope(scopeId);
      if (!text) {
        showToast('No hay análisis disponible para copiar.');
        return;
      }
      const okMsg = 'Análisis y prompt copiados al portapapeles';
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          ta.style.pointerEvents = 'none';
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          showToast(ok ? okMsg : 'No se pudo copiar automáticamente');
        } catch {
          showToast('No se pudo copiar automáticamente');
        }
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(okMsg), fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  });

  container.querySelectorAll('[data-open-rule]').forEach((btn) => {
    btn.addEventListener('click', () => openGrammarRule(btn.getAttribute('data-open-rule')));
  });
  container.querySelector('#btnReturnPrevVerse')?.addEventListener('click', () => {
    const target = returnToPreviousVerse({ toOrigin: false });
    if (target) {
      requestAnimationFrame(() => {
        if (target.interlinearMode === 'BATCH1') {
          document.querySelector(`[data-batch-verse="${target.verseKey}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  });

  container.querySelector('#btnReturnOriginVerse')?.addEventListener('click', () => {
    const target = returnToPreviousVerse({ toOrigin: true });
    if (target) {
      requestAnimationFrame(() => {
        if (target.interlinearMode === 'BATCH1') {
          document.querySelector(`[data-batch-verse="${target.verseKey}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  });

  container.querySelector('#btnDismissReturnStack')?.addEventListener('click', () => {
    clearVerseReturnStack();
  });

  container.querySelectorAll('[data-jump-parallel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, ch, vs] = btn.getAttribute('data-jump-parallel').split('|');
      const originRef = state.interlinearMode === 'BATCH1'
        ? `Génesis 1:${state.activeVerseKey || '1'}`
        : (computeActiveVerseDisplayRef() || `${getBookMeta(state.activeBookId)?.nameEs || state.activeBookId} ${state.activeChapterKey}:${state.activeVerseKey}`);
      pushVerseReturnPoint({
        bookId: state.interlinearMode === 'BATCH1' ? 'lxx_gen' : state.activeBookId,
        chapterKey: state.interlinearMode === 'BATCH1' ? '1' : state.activeChapterKey,
        verseKey: state.activeVerseKey,
        interlinearMode: state.interlinearMode,
        otTextEdition: state.otTextEdition,
        ntTextFilterMode: state.ntTextFilterMode,
        refLabel: originRef,
        reason: 'parallel'
      });
      try {
        window.history.pushState({ bipVerseJump: true }, '');
      } catch {
        // ignore history restrictions in embedded frames
      }
      jumpToBookVerse(bId, ch, vs);
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    });
  });

  // Same grammatical structure search bindings
  container.querySelectorAll('[data-toggle-same-struct]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-toggle-same-struct');
      const ss = getSameStructureState(key);
      ss.open = !ss.open;
      setState({});
    });
  });

  container.querySelectorAll('[data-quick-same-clause]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-quick-same-clause');
      const idx = Number(btn.getAttribute('data-clause-idx'));
      const ss = getSameStructureState(key);
      ss.clauseIndex = Number.isNaN(idx) ? 0 : idx;
      ss.patternId = 'AUTO_CLAUSE';
      ss.open = true;
      runSameStructureSearch(key);
    });
  });

  container.querySelectorAll('[data-select-struct-clause]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-select-struct-clause');
      const idx = Number(btn.getAttribute('data-clause-idx'));
      const ss = getSameStructureState(key);
      ss.clauseIndex = Number.isNaN(idx) ? 0 : idx;
      ss.patternId = 'AUTO_CLAUSE';
      ss.result = null;
      ss.error = null;
      setState({});
    });
  });

  container.querySelectorAll('[data-struct-pattern]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const key = sel.getAttribute('data-struct-pattern');
      const ss = getSameStructureState(key);
      ss.patternId = sel.value;
      setState({});
    });
  });

  container.querySelectorAll('[data-struct-scope]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const key = sel.getAttribute('data-struct-scope');
      const ss = getSameStructureState(key);
      ss.scope = sel.value;
      setState({});
    });
  });

  container.querySelectorAll('[data-run-same-struct]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-run-same-struct');
      runSameStructureSearch(key);
    });
  });

  container.querySelectorAll('[data-jump-struct]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, ch, vs, lang] = btn.getAttribute('data-jump-struct').split('|');
      const originKey = btn.getAttribute('data-origin-key');
      const originMeta = originKey ? sameStructureMeta.get(originKey) : null;
      const originMode = originKey && originKey.startsWith('batch1:') ? 'BATCH1' : state.interlinearMode;
      pushVerseReturnPoint({
        bookId: originMeta?.bookId || state.activeBookId,
        chapterKey: originMeta?.chapterKey || state.activeChapterKey,
        verseKey: originMeta?.verseKey || state.activeVerseKey,
        interlinearMode: originMode,
        otTextEdition: originMeta ? (originMeta.isHeb ? 'HEBREW' : 'LXX') : state.otTextEdition,
        ntTextFilterMode: state.ntTextFilterMode,
        refLabel: originMeta?.refLabel || computeActiveVerseDisplayRef() || `${getBookMeta(state.activeBookId)?.nameEs || state.activeBookId} ${state.activeChapterKey}:${state.activeVerseKey}`,
        reason: 'same-structure'
      });
      try {
        window.history.pushState({ bipVerseJump: true }, '');
      } catch {
        // ignore history restrictions in embedded frames
      }
      if (bId.startsWith('lxx_')) {
        state.otTextEdition = lang === 'hebrew' ? 'HEBREW' : 'LXX';
      }
      jumpToBookVerse(bId, ch, vs);
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    });
  });
}
