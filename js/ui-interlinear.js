import { esc, formatIntEs, ICONS, showToast } from './utils.js';
import {
  state,
  setState,
  getBookMeta,
  setOtEdition,
  setNtFilterMode,
  setInterlinearMode,
  loadBookById,
  navigateInBook,
  jumpToBookVerse,
  selectWord,
  computeActiveVerseDisplayRef,
  openGrammarLibrary,
  addStudyNote,
  loadParallelVersionsForActiveVerse,
  loadBatch1ParallelForVerse,
  pushVerseReturnPoint,
  returnToPreviousVerse,
  clearVerseReturnStack
} from './store.js';
import { openBookPickerDialog, openNumberPickerDialog, openNoteEditorDialog } from './ui-dialogs.js';
import { MACULA_ROLE_DESCRIPTIONS, getMaculaGlossaryEntries } from './macula-repo.js';

function getFilteredCatalog() {
  if (state.testamentFilter === 'LXX') return state.catalog.filter((b) => b.testament === 'LXX');
  if (state.testamentFilter === 'NT') return state.catalog.filter((b) => b.testament === 'NT');
  return state.catalog;
}

function renderWordTile(word, isSelected) {
  const isHeb = word.corpusSource === 'HEB';
  const mark = word.editionTag && !word.editionTag.includes('NKO') && !word.editionTag.includes('HGIB')
    ? (word.editionTag === 'NA28' ? ' *' : word.editionTag === 'TR' ? ' +' : ' †')
    : '';
  const markColor = word.editionTag === 'NA28' ? 'var(--primary)' : word.editionTag === 'TR' ? 'var(--tertiary)' : 'var(--text-secondary)';
  const formHtml = isHeb
    ? `<span class="word-hebrew">${esc(word.greekForm)}</span>`
    : `<span class="word-greek">${esc(word.greekForm)}</span>${mark ? `<span class="word-mark" style="color:${markColor}">${esc(mark)}</span>` : ''}`;

  return `
    <button type="button" class="word-tile ${isSelected ? 'selected' : ''}" data-word-id="${esc(word.id)}">
      <span class="word-form-row">${formHtml}</span>
      ${state.showTranslit && word.transliteration ? `<span class="word-translit">${esc(word.transliteration)}</span>` : ''}
      ${state.showGloss ? `<span class="word-gloss">${esc(word.glossEs || 'sin dato')}</span>` : ''}
      ${state.showMorph && word.morphCode ? `<span class="word-morph">${esc(word.morphCode)}</span>` : ''}
    </button>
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

function renderMaculaMiniInterlinear(tokens, isHebrew, truncated = false, fallbackText = '', fallbackTranslit = '', fallbackGloss = '') {
  const fontClass = isHebrew ? 'hebrew-font' : 'greek-font';
  const dirClass = isHebrew ? ' rtl' : '';
  const dirAttr = isHebrew ? ' dir="rtl"' : '';

  if (Array.isArray(tokens) && tokens.length > 0) {
    return `
      <div class="macula-mini-flow${dirClass}">
        ${tokens.map((t) => `
          <span class="macula-mini-tile">
            <span class="${fontClass} macula-mini-form">${esc(t.form || '')}</span>
            ${t.translit ? `<span class="macula-mini-translit">${esc(t.translit)}</span>` : ''}
            ${t.gloss ? `<span class="macula-mini-gloss">${esc(t.gloss)}</span>` : ''}
          </span>
        `).join('')}
        ${truncated ? `<span class="muted" style="align-self:center;font-size:12px">…</span>` : ''}
      </div>
      ${fallbackGloss ? `<div class="macula-gloss-line">«${esc(fallbackGloss)}${truncated ? '…' : ''}»</div>` : ''}
    `;
  }

  return `
    ${fallbackText ? `<div class="${fontClass}"${dirAttr} style="font-size:14px;line-height:1.5">${esc(fallbackText)}</div>` : ''}
    ${fallbackTranslit ? `<div class="macula-mini-translit" style="font-size:11px">${esc(fallbackTranslit)}</div>` : ''}
    ${fallbackGloss ? `<div class="macula-gloss-line">«${esc(fallbackGloss)}»</div>` : ''}
  `;
}

function renderClauseConstituents(constituents, isHebrew, glossLine = '', truncated = false) {
  const fontClass = isHebrew ? 'hebrew-font' : 'greek-font';
  const dirClass = isHebrew ? ' rtl' : '';
  return `
    <div class="macula-constituents-row${dirClass}">
      ${constituents.map((c) => {
        const roleKey = String(c.role || 'other').toLowerCase().replace(/[^a-z0-9]/g, '');
        return `
          <div class="macula-constituent role-${esc(roleKey)}">
            <span class="macula-role-label">${esc(c.roleEs)}</span>
            <span class="${fontClass} macula-const-form">${esc(c.text)}${c.truncated ? '…' : ''}</span>
            ${c.translit ? `<span class="macula-const-translit">${esc(c.translit)}</span>` : ''}
            ${c.glossEs ? `<span class="macula-const-gloss">${esc(c.glossEs)}</span>` : ''}
          </div>
        `;
      }).join('')}
    </div>
    ${glossLine ? `<div class="macula-gloss-line">«${esc(glossLine)}${truncated ? '…' : ''}»</div>` : ''}
  `;
}

function renderVerseMaculaSyntaxAccordion(summary, isOpen) {
  if (!summary) return '';
  const roleOrder = [
    ['s', 'Sujeto'],
    ['v', 'Verbo principal'],
    ['vc', 'Verbo copulativo'],
    ['p', 'Predicado nominal'],
    ['o', 'Objeto directo'],
    ['o2', 'Segundo objeto'],
    ['io', 'Objeto indirecto'],
    ['adv', 'Adverbial'],
    ['pp', 'Preposicional']
  ];
  const nonEmptyRoles = roleOrder
    .map(([code, label]) => [code, label, MACULA_ROLE_DESCRIPTIONS[code] || '', summary.roleBuckets?.[code] || []])
    .filter(([, , , items]) => items.length > 0);
  const posEntries = Object.entries(summary.posCounts || {}).sort((a, b) => b[1] - a[1]);
  const posDescriptions = summary.posDescriptions || {};
  const isHeb = Boolean(summary.isHebrew);
  const allClauses = summary.clauses || [];
  // Filter out pure multi-clause coordination containers (like Conj3CL) when their actual clauses are listed right below
  const displayClauses = allClauses.some((c) => !c.isContainerOnly && c.hasAlignedConstituents)
    ? allClauses.filter((c) => !c.isContainerOnly)
    : allClauses;
  const clauseCount = displayClauses.length;
  const glossary = getMaculaGlossaryEntries();

  return `
    <div class="accordion-section">
      <button type="button" class="accordion-trigger" id="btnToggleVerseMaculaSyntax">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="accordion-title">Análisis sintáctico MACULA (datos directos del corpus)</span>
            <span class="tag-badge">${esc(summary.edition === 'Nestle1904' ? 'Nestle 1904' : summary.edition)}</span>
          </div>
          <div class="accordion-subtitle">
            ${summary.wordCount} palabras${summary.hasSyntaxTree ? ` · ${clauseCount} cláusula${clauseCount === 1 ? '' : 's'} propia${clauseCount === 1 ? '' : 's'} del versículo` : ' · respaldo léxico-sintáctico'}
          </div>
        </div>
        <span>${isOpen ? ICONS.expandLess : ICONS.expandMore}</span>
      </button>

      ${isOpen ? `
        <div class="accordion-body">
          <div class="muted" style="font-size:11px">
            Datos directos de MACULA con roles alineados, pronunciación y traducción palabra por palabra. Fuente: ${esc(summary.attribution || summary.edition)}.
          </div>

          ${summary.versificationNote ? `
            <div class="subtle-box" style="font-size:12px;line-height:1.4">
              <strong>Numeración hebrea:</strong> ${esc(summary.versificationNote)}
            </div>
          ` : ''}

          ${summary.parentContextNote ? `
            <div class="subtle-box" style="font-size:12px;line-height:1.45">
              <strong>Contexto del versículo:</strong> ${esc(summary.parentContextNote)}
            </div>
          ` : ''}

          ${posEntries.length ? `
            <div class="subtle-box">
              <div style="font-size:11px;font-weight:700;margin-bottom:4px">Categorías gramaticales presentes</div>
              <div class="flow-row">
                ${posEntries.map(([label, cnt]) => {
                  const desc = posDescriptions[label] || '';
                  return `<span class="tag-badge" title="${esc(desc)}">${esc(label)}: ${cnt}</span>`;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${displayClauses.length ? `
            <div class="scholar-card compact">
              <div style="font-size:12px;font-weight:700">Estructura de cláusulas (roles alineados)</div>
              ${displayClauses.slice(0, 8).map((cl, idx) => {
                const title = displayClauses.length > 1
                  ? `${idx + 1}. ${cl.ruleLabelEs || cl.clauseTypeEs || 'Cláusula'}`
                  : (cl.ruleLabelEs || cl.clauseTypeEs || 'Cláusula');
                const extraParts = [
                  cl.clauseTypeEs || '',
                  cl.roleEs ? `Funciona como: ${cl.roleEs.toLowerCase()}` : '',
                  cl.predicationEs || '',
                  cl.junctionEs || ''
                ].filter(Boolean);
                return `
                  <div class="subtle-box" style="display:flex;flex-direction:column;gap:4px">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
                      <strong style="font-size:12px">${esc(title)}</strong>
                      ${cl.rule ? `<span class="mono-font muted" style="font-size:10px">${esc(cl.rule)}</span>` : ''}
                    </div>
                    ${cl.ruleExplainEs ? `<div class="muted" style="font-size:11px;line-height:1.4">${esc(cl.ruleExplainEs)}</div>` : ''}
                    ${extraParts.length ? `<div class="muted" style="font-size:11px;line-height:1.35">${esc(extraParts.join(' · '))}</div>` : ''}
                    ${cl.hasAlignedConstituents && cl.constituents?.length
                      ? renderClauseConstituents(cl.constituents, isHeb, cl.glossEs || '', Boolean(cl.truncated))
                      : renderMaculaMiniInterlinear(
                          cl.tokens,
                          isHeb,
                          Boolean(cl.truncated),
                          cl.preview,
                          cl.translit || '',
                          cl.glossEs || ''
                        )}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${nonEmptyRoles.length ? `
            <div class="scholar-card compact">
              <div style="font-size:12px;font-weight:700">Resumen por rol sintáctico</div>
              ${nonEmptyRoles.map(([, label, desc, items]) => `
                <div class="subtle-box">
                  <div style="font-size:12px;font-weight:700">${esc(label)}</div>
                  ${desc ? `<div class="muted" style="font-size:11px;margin-top:2px;line-height:1.35">${esc(desc)}</div>` : ''}
                  <div style="display:flex;flex-direction:column;gap:6px;margin-top:5px">
                    ${items.slice(0, 6).map((item) => `
                      <div style="padding:4px 0${items.length > 1 ? ';border-top:1px solid var(--border)' : ''}">
                        ${renderMaculaMiniInterlinear(
                          item.tokens,
                          isHeb,
                          Boolean(item.truncated),
                          item.text,
                          item.translit || '',
                          item.tokens?.length > 1 ? (item.glossEs || '') : ''
                        )}
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <details class="subtle-box" style="font-size:11px">
            <summary style="cursor:pointer;font-weight:700;padding:2px 0">Guía rápida de etiquetas MACULA</summary>
            <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;line-height:1.4">
              ${glossary.map(([term, def]) => `
                <div><strong>${esc(term)}:</strong> <span class="muted">${esc(def)}</span></div>
              `).join('')}
            </div>
          </details>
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

        <div class="accordion-section">
          <button type="button" class="accordion-trigger" data-toggle-batch-note="${v.verseGreek}">
            <div>
              <div class="accordion-title" style="font-size:12px">Notas filológicas LXX, paralelo hebreo y crítica textual</div>
              <div class="accordion-subtitle">${(v.syntaxNotes || []).length} notas · ${(v.lxxFeatures || []).length} rasgos LXX · crítica textual</div>
            </div>
            <span>${notesOpen ? ICONS.expandLess : ICONS.expandMore}</span>
          </button>
          ${notesOpen ? `
            <div class="accordion-body">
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

      ${renderParallelVersionsAccordion({
        isOpen: state.showParallelVersions,
        parallelState: state.parallelVerseState,
        refLabel: verseDisplayRef,
        triggerAttr: 'id="btnToggleParallelVersions"',
        retryAttr: 'id="btnRetryParallelVersions"'
      })}

      ${renderVerseMaculaSyntaxAccordion(state.activeVerseMaculaSyntax, Boolean(state.showVerseMaculaSyntax))}

      ${activeBook.testament === 'LXX' ? `
        <div class="subtle-box" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px">
          <span class="muted">El análisis sintáctico <strong>MACULA WLC</strong> del Antiguo Testamento se muestra en la edición <strong>Hebreo</strong> (no en la Septuaginta griega LXX).</span>
          <button type="button" class="btn-text" id="btnSwitchOtHebrewForMacula" style="padding:2px 8px">Ver en Hebreo (WLC)</button>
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
        const reasonText = `Llegaste aquí desde ${prev.refLabel}`;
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

  container.querySelector('#btnToggleVerseMaculaSyntax')?.addEventListener('click', () => {
    setState({ showVerseMaculaSyntax: !state.showVerseMaculaSyntax });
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
  container.querySelector('#btnSwitchOtHebrewForMacula')?.addEventListener('click', () => setOtEdition('HEBREW'));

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
}
