import { esc, formatIntEs, ICONS } from './utils.js';
import {
  state,
  setState,
  getBookMeta,
  jumpToBookVerse,
  jumpFromRefString,
  openGrammarRule,
  openLemmaInBookSearch,
  retryStrongsLoad
} from './store.js';
import { buildPedagogicalGuide } from './ccat-parser.js';
import { pickExplanationLevel } from './grammar-engine/core/explanation-builder.js';
import { selectVerseLibraryExplanations, selectWordLibraryExplanation } from './grammar-engine/core/explanation-selector.js';
import { sanitizeNaturalText } from './grammar-engine/core/linguistic-presenter.js';
import { formatStrongEntrySpanish } from './strongs-repo.js';
import { openFullConcordanceDialog, copyTextWithToast } from './ui-dialogs.js';

const panelLocal = {
  wordId: null,
  expandLexicon: true,
  expandMorph: true,
  expandSyntax: true,
  expandPedagogy: true,
  expandOccurrences: false,
  expandVariants: false,
  showTegmcEn: false
};

function ensureWordPanelState(wordId) {
  if (panelLocal.wordId !== wordId) {
    panelLocal.wordId = wordId;
    panelLocal.expandLexicon = true;
    panelLocal.expandMorph = true;
    panelLocal.expandSyntax = true;
    panelLocal.expandPedagogy = true;
    panelLocal.expandOccurrences = false;
    panelLocal.expandVariants = false;
    panelLocal.showTegmcEn = false;
  }
}

function renderAccordionHeader(id, title, subtitle, isOpen) {
  return `
    <div class="accordion-section">
      <button type="button" class="accordion-trigger" data-insp-acc="${id}">
        <div style="flex:1;min-width:0">
          <div class="accordion-title">${esc(title)}</div>
          ${subtitle ? `<div class="accordion-subtitle">${esc(subtitle)}</div>` : ''}
        </div>
        <span>${isOpen ? ICONS.expandLess : ICONS.expandMore}</span>
      </button>
    </div>
  `;
}

export function renderWordInspector(container, { isSidebar = false } = {}) {
  const word = state.selectedWord;
  if (!word) {
    container.innerHTML = `
      <div class="scholar-card">
        <strong style="font-size:16px">Inspector filológico</strong>
        <p class="muted" style="margin:0">Toca cualquier palabra en el texto interlineal para ver (A) información léxica Strong en español, (B) análisis morfológico griego o hebreo, (C) análisis sintáctico y (D) explicación sencilla «con peras y manzanas» y reglas gramaticales aplicadas.</p>
      </div>
    `;
    return;
  }

  ensureWordPanelState(word.id);
  const guide = buildPedagogicalGuide(word);
  const isHeb = word.corpusSource === 'HEB';
  const activeBookMeta = getBookMeta(state.activeBookId);
  const activeBookName = activeBookMeta?.nameEs || state.activeBookId;
  const morphDetail = state.activeWordMorphDetail;
  const syntaxDetail = state.activeWordSyntaxDetail;
  const expertWord = state.activeWordExpertAnalysis;
  const concReport = state.activeWordConcordance;
  const strongEntry = state.resolvedOpenStrongsKey === word.id ? state.resolvedOpenStrongsEntry : null;

  const occTotal = concReport
    ? concReport.otVerseCount + concReport.ntVerseCount
    : (state.activeWordLemmaConcordance ? state.activeWordLemmaConcordance.lxx + state.activeWordLemmaConcordance.nt : 0);

  const html = `
    <div class="scholar-card" style="gap:10px">
      <!-- Header -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div style="flex:1;min-width:0">
          <div class="flow-row muted" style="font-size:12px">
            ${state.selectedVerseRef ? `<span>${esc(state.selectedVerseRef)}</span><span>·</span>` : ''}
            <span>Palabra ${word.position}</span>
            <span>·</span>
            <span class="mono-font text-primary" style="font-weight:700">${esc(word.strongsId)}</span>
          </div>
          <div class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:28px;line-height:34px;font-weight:700;margin-top:2px">
            ${esc(word.greekForm)}
          </div>
          <div class="muted" style="font-size:13px;font-style:italic">${esc(word.transliteration)}</div>
          <div style="font-size:13px;margin-top:2px">
            Lema: <strong class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:15px">${esc(word.lemma)}</strong>
          </div>
        </div>
        <button type="button" class="icon-btn" id="inspCloseBtn" aria-label="Cerrar inspector">${ICONS.close}</button>
      </div>

      <div class="primary-box">
        <div style="font-size:12px;font-weight:700;color:var(--on-primary-container)">Significado contextual</div>
        <div style="font-size:16px;font-weight:600;color:var(--text-primary)">«${esc(word.glossEs || 'sin dato')}»</div>
        ${morphDetail ? `<div class="muted" style="font-size:12px">${esc(morphDetail.posLabel)} · ${esc(word.morphAnalysisEs)}</div>` : ''}
      </div>

      ${syntaxDetail?.dummiesWordSummary ? `
        <div class="scholar-card compact" style="background:var(--secondary-container);border-color:var(--secondary)">
          <strong style="font-size:12px;color:var(--on-secondary-container)">¿Qué hace esta palabra aquí? (con peras y manzanas)</strong>
          <div style="font-size:13px;line-height:19px;color:var(--text-primary)">${esc(syntaxDetail.dummiesWordSummary)}</div>
        </div>
      ` : ''}

      ${word.isLoadedTerm && word.loadedTermNote ? `
        <div class="alert-tertiary-box">
          <div style="display:flex;align-items:center;gap:6px;font-weight:700;margin-bottom:4px">
            ${ICONS.warning}<span>Control de neutralidad léxica</span>
          </div>
          <div>${esc(word.loadedTermNote)}</div>
        </div>
      ` : ''}

      <!-- Section A: Lexicon & Concordance -->
      ${renderAccordionHeader('lexicon', 'A. Información léxica (Español)', `Strong ${word.strongsId} · ${occTotal > 0 ? `${formatIntEs(occTotal)} versículos en la Biblia` : 'Definición y concordancia'}`, panelLocal.expandLexicon)}
      ${panelLocal.expandLexicon ? `
        <div class="accordion-body">
          <!-- Integrated Strong Dictionary Card -->
          <div class="scholar-card compact" style="background:var(--surface-variant)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <strong class="text-primary" style="font-size:12px">Diccionario Strong ${isHeb ? 'Hebreo' : 'Griego'} integrado (español)</strong>
              ${strongEntry ? `<span class="mono-font muted" style="font-size:11px">${esc(strongEntry.code)}</span>` : ''}
            </div>
            ${state.openStrongsStatus.isDownloading ? `
              <div class="progress-bar"><div></div></div>
              <div class="muted" style="font-size:12px">Indexando diccionarios Strong…</div>
            ` : strongEntry ? `
              <div style="font-size:13px;font-weight:700">
                <span class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:16px">${esc(strongEntry.lemma)}</span>
                ${strongEntry.translit ? `<span class="muted" style="font-style:italic;font-weight:400"> · ${esc(strongEntry.translit)}</span>` : ''}
              </div>
              <div style="font-size:12px;line-height:18px;white-space:pre-line">${esc(formatStrongEntrySpanish(strongEntry))}</div>
            ` : state.openStrongsStatus.error ? `
              <div class="text-error" style="font-size:12px">${esc(state.openStrongsStatus.error)}</div>
              <button type="button" class="btn-outlined" id="inspRetryStrong">Reintentar carga Strong</button>
            ` : `
              <div class="muted" style="font-size:12px">No se encontró entrada directa en el diccionario Strong para ${esc(word.strongsId)}.</div>
            `}
          </div>

          <!-- Whole-Bible Concordance -->
          <div class="scholar-card compact">
            <div style="font-size:12px;font-weight:700">Concordancia en toda la Biblia</div>
            ${state.loadingConcordance ? `
              <div class="progress-bar"><div></div></div>
              <div class="muted" style="font-size:12px">Consultando apariciones en los 66 libros…</div>
            ` : concReport ? `
              <div style="font-size:12px">
                <strong>${formatIntEs(concReport.otVerseCount + concReport.ntVerseCount)}</strong> versículos
                (AT: ${formatIntEs(concReport.otVerseCount)} · NT: ${formatIntEs(concReport.ntVerseCount)})
              </div>
              ${concReport.bookCounts?.length ? `
                <div class="flow-row">
                  ${concReport.bookCounts.slice(0, 8).map(([meta, cnt]) => `
                    <span class="tag-badge">${esc(meta.nameEs)}: ${cnt}</span>
                  `).join('')}
                </div>
              ` : ''}
              ${concReport.references?.length ? `
                <div class="flow-row">
                  ${concReport.references.slice(0, 12).map((r) => `
                    <button type="button" class="pill-btn ${r.testament === 'NT' ? 'nt-accent' : ''}" data-conc-jump="${esc(r.bookId)}|${esc(r.chapterKey)}|${esc(r.verseKey)}">
                      ${esc(r.bookNameEs)} ${esc(r.refDisplay)}
                    </button>
                  `).join('')}
                </div>
                <button type="button" class="btn-outlined" id="inspOpenFullConc">
                  Abrir vista completa de concordancia (${formatIntEs(concReport.references.length)} citas)
                </button>
              ` : '<div class="muted" style="font-size:12px">Sin referencias indexadas para este término.</div>'}
            ` : ''}
          </div>
        </div>
      ` : ''}

      <!-- Section B: Morphology -->
      ${renderAccordionHeader('morph', 'B. Análisis morfológico', morphDetail ? `${morphDetail.posLabel} · ${word.morphCode}` : word.morphCode, panelLocal.expandMorph)}
      ${panelLocal.expandMorph ? `
        <div class="accordion-body">
          ${morphDetail ? `
            <div class="scholar-card compact">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span class="mono-font text-primary" style="font-size:12px;font-weight:700">${esc(morphDetail.morphCode)}</span>
                <span class="muted" style="font-size:11px">${esc(morphDetail.sourceLabel)}</span>
              </div>
              ${(morphDetail.fields || []).map(([k, v]) => `
                <div class="kv-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>
              `).join('')}
              <div class="divider-subtle"></div>
              <div class="muted" style="font-size:12px">${esc(word.decomposition)}</div>
              ${morphDetail.tegmcDescriptionEs ? `
                <div class="subtle-box" style="margin-top:4px">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <span style="font-size:11px;font-weight:700">STEPBible TEGMC (CC BY 4.0)</span>
                    <button type="button" class="btn-text" id="inspToggleTegmc" style="min-height:26px;padding:2px 6px">
                      ${panelLocal.showTegmcEn ? 'Ver ES' : 'Ver EN'}
                    </button>
                  </div>
                  <div style="font-size:12px">
                    ${esc(panelLocal.showTegmcEn ? (morphDetail.tegmcDescriptionEn || '') : morphDetail.tegmcDescriptionEs)}
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Section C: Syntax -->
      ${renderAccordionHeader('syntax', 'C. Análisis sintáctico', syntaxDetail?.contextualRole || '', panelLocal.expandSyntax)}
      ${panelLocal.expandSyntax && syntaxDetail ? `
        <div class="accordion-body">
          <div class="scholar-card compact">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:13px">${esc(syntaxDetail.contextualRole)}</strong>
              <span class="mono-font" style="font-size:10px;color:${syntaxDetail.confirmedSourceRole ? 'var(--secondary)' : 'var(--tertiary)'}">
                ${syntaxDetail.confirmedSourceName ? esc(syntaxDetail.confirmedSourceName) : 'Inferencia contextual'}
              </span>
            </div>
            <div style="font-size:12px;line-height:18px">${esc(syntaxDetail.contextualExplanation)}</div>
            ${syntaxDetail.louwNidaCode ? `
              <div class="muted mono-font" style="font-size:11px">Dominio semántico Louw-Nida: ${esc(syntaxDetail.louwNidaCode)}${syntaxDetail.semanticFrame ? ` · Marco: ${esc(syntaxDetail.semanticFrame)}` : ''}</div>
            ` : ''}
            ${(syntaxDetail.alternativeReadings || []).length ? `
              <div class="subtle-box">
                <div style="font-size:11px;font-weight:700">Lecturas o matices posibles</div>
                ${syntaxDetail.alternativeReadings.map((a) => `<div style="font-size:12px">• ${esc(a)}</div>`).join('')}
              </div>
            ` : ''}
            ${expertWord ? (() => {
              const verseGuide = state.activeVerseExpertReport
                ? selectVerseLibraryExplanations(state.activeVerseExpertReport, { depth: state.expertGuideDepth || 1 })
                : null;
              const wordLib = selectWordLibraryExplanation(expertWord, state.activeVerseExpertReport, {
                depth: state.expertGuideDepth || 2,
                excludeIds: verseGuide?.usedIds || []
              });
              return `
              <div class="subtle-box">
                <div style="font-size:11px;font-weight:700;color:var(--primary)">Explicación del motor experto (nivel ${esc(state.explanationLevel)})</div>
                <div style="font-size:12px;line-height:18px">${esc(sanitizeNaturalText(pickExplanationLevel(expertWord.explanations, state.explanationLevel)))}</div>
                ${wordLib?.templateText ? `
                  <div style="font-size:12px;line-height:18px;margin-top:4px">${esc(sanitizeNaturalText(wordLib.templateText))}</div>
                ` : ''}
                ${wordLib?.conceptNote ? `
                  <div style="font-size:11px;line-height:17px;margin-top:4px;color:var(--text-secondary)">
                    <strong>${esc(wordLib.conceptNote.title)}:</strong> ${esc(sanitizeNaturalText(wordLib.conceptNote.brief))}
                  </div>
                ` : (wordLib?.alreadyCoveredInVerse ? `
                  <div class="muted" style="font-size:10px;margin-top:4px">La explicación general de esta construcción ya está incluida en la «Guía lingüística aplicada» del versículo.</div>
                ` : '')}
                ${wordLib?.glossary?.length ? `
                  <div class="muted" style="font-size:10px;line-height:15px;margin-top:4px">
                    ${wordLib.glossary.slice(0, 2).map((g) => `<strong>${esc(g.term)}:</strong> ${esc(g.definition)}`).join(' · ')}
                  </div>
                ` : ''}
                ${expertWord.dependencies?.length ? `
                  <div style="font-size:11px;margin-top:4px">
                    <strong>Relaciones sintácticas:</strong>
                    ${expertWord.dependencies.slice(0, 5).map((d) => `
                      <div class="muted">• ${esc(d.dependentText)} → ${esc(d.headText)}: ${esc(d.relation)} (${esc(d.sourceType)})</div>
                    `).join('')}
                  </div>
                ` : ''}
                ${expertWord.alternatives?.length ? `
                  <div style="font-size:11px;margin-top:4px">
                    <strong>Ambigüedades / alternativas morfológicas conservadas:</strong>
                    ${expertWord.alternatives.map((a) => `
                      <div class="muted">• <strong>${esc(a.label)}:</strong> ${esc(sanitizeNaturalText(a.detail))}</div>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
              `;
            })() : ''}
          </div>
        </div>
      ` : ''}

      <!-- Section D: Pedagogical guide & rules with Dummies explanations -->
      ${renderAccordionHeader('pedagogy', 'D. Reglas gramaticales y explicación fácil', `${guide.posLabel} · ${(state.activeWordRecommendedRules || []).length} regla(s) aplicables`, panelLocal.expandPedagogy)}
      ${panelLocal.expandPedagogy ? `
        <div class="accordion-body">
          <div class="subtle-box">
            <div style="font-size:12px;line-height:18px">${esc(guide.roleExplanation)}</div>
            <div class="muted" style="font-size:12px;line-height:18px">${esc(guide.structureTip)}</div>
          </div>
          ${(state.activeWordRecommendedRules || []).map((rule) => `
            <div class="scholar-card compact">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:12px;flex:1">${esc(rule.title)}</strong>
                <button type="button" class="pill-btn" data-insp-rule="${esc(rule.id)}">Ver regla</button>
              </div>
              <div class="muted" style="font-size:12px">${esc(rule.simpleSummary)}</div>
              ${rule.dummiesExplanation ? `
                <div class="subtle-box" style="background:var(--secondary-container);border-color:var(--secondary)">
                  <strong style="font-size:11px;color:var(--on-secondary-container)">Con peras y manzanas</strong>
                  <div style="font-size:12px;line-height:18px;color:var(--text-primary);white-space:pre-line">${esc(rule.dummiesExplanation)}</div>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- Book Occurrences -->
      ${renderAccordionHeader('occurrences', `Ocurrencias en ${activeBookName}`, `${word.otherLxxUses?.totalInGenesis || 0} apariciones en este libro`, panelLocal.expandOccurrences)}
      ${panelLocal.expandOccurrences ? `
        <div class="accordion-body">
          <div class="muted" style="font-size:11px">${esc(word.otherLxxUses?.corpusNote || '')}</div>
          ${(word.otherLxxUses?.sampleRefs || []).map((sample) => `
            <button type="button" class="exercise-option" data-occ-jump="${esc(sample.ref)}" style="flex-direction:column;align-items:flex-start">
              <div style="display:flex;justify-content:space-between;width:100%">
                <strong class="text-primary">${esc(sample.ref)}</strong>
                <span class="${isHeb ? 'hebrew-font' : 'greek-font'}">${esc(sample.form)}</span>
              </div>
              <div class="${isHeb ? 'hebrew-font' : 'greek-font'} muted" style="font-size:12px">${esc(sample.context)}</div>
            </button>
          `).join('')}
          <button type="button" class="btn-outlined" id="inspSearchAllBook">
            Buscar todas en ${esc(activeBookName)}
          </button>
        </div>
      ` : ''}

      <!-- Textual Variants -->
      ${renderAccordionHeader('variants', 'Variantes textuales', word.variants ? `${word.variants.length} registro(s)` : word.variantStatus, panelLocal.expandVariants)}
      ${panelLocal.expandVariants ? `
        <div class="accordion-body">
          ${word.variants?.length ? word.variants.map((v) => `
            <div class="scholar-card compact">
              <div class="greek-font" style="font-size:14px;font-weight:700">${esc(v.baseReading)}</div>
              <div class="muted" style="font-size:11px">${esc(v.baseWitnesses)}</div>
              ${(v.readings || []).map((r) => `
                <div class="subtle-box">
                  <strong style="font-size:12px">${esc(r.readingGreek)}</strong>
                  <div class="muted" style="font-size:11px">${esc(r.witnesses)} · ${esc(r.classification)}</div>
                  <div style="font-size:12px">${esc(r.effectOnMeaning)}</div>
                </div>
              `).join('')}
            </div>
          `).join('') : `<div class="muted" style="font-size:12px">${esc(word.variantStatus)}</div>`}
        </div>
      ` : ''}

      <div style="display:flex;justify-content:flex-end;gap:6px">
        <button type="button" class="btn-text" id="inspCopyWord">Copiar lema y Strong</button>
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelector('#inspCloseBtn')?.addEventListener('click', () => {
    if (isSidebar) {
      setState({ inspectorHiddenOnDesktop: true });
    } else {
      setState({ showInspectorSheet: false });
    }
  });

  container.querySelectorAll('[data-insp-acc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-insp-acc');
      const map = {
        lexicon: 'expandLexicon',
        morph: 'expandMorph',
        syntax: 'expandSyntax',
        pedagogy: 'expandPedagogy',
        occurrences: 'expandOccurrences',
        variants: 'expandVariants'
      };
      const field = map[k];
      if (field) {
        panelLocal[field] = !panelLocal[field];
        renderWordInspector(container, { isSidebar });
      }
    });
  });

  container.querySelector('#inspRetryStrong')?.addEventListener('click', retryStrongsLoad);
  container.querySelector('#inspToggleTegmc')?.addEventListener('click', () => {
    panelLocal.showTegmcEn = !panelLocal.showTegmcEn;
    renderWordInspector(container, { isSidebar });
  });
  container.querySelectorAll('[data-insp-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setState({ showInspectorSheet: false });
      openGrammarRule(btn.getAttribute('data-insp-rule'));
    });
  });
  container.querySelectorAll('[data-conc-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, ch, vs] = btn.getAttribute('data-conc-jump').split('|');
      setState({ showInspectorSheet: false });
      jumpToBookVerse(bId, ch, vs);
    });
  });
  container.querySelector('#inspOpenFullConc')?.addEventListener('click', () => {
    openFullConcordanceDialog({
      report: concReport,
      onJumpToPassage: (bId, ch, vs) => {
        setState({ showInspectorSheet: false });
        jumpToBookVerse(bId, ch, vs);
      }
    });
  });
  container.querySelectorAll('[data-occ-jump]').forEach((btn) => {
    btn.addEventListener('click', () => jumpFromRefString(btn.getAttribute('data-occ-jump')));
  });
  container.querySelector('#inspSearchAllBook')?.addEventListener('click', () => {
    openLemmaInBookSearch(word.lemma, state.activeBookId);
  });
  container.querySelector('#inspCopyWord')?.addEventListener('click', () => {
    copyTextWithToast(`${word.greekForm} · ${word.lemma} (${word.strongsId}) — ${word.glossEs}`, 'Copiado');
  });
}
