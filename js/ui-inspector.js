import { esc, formatIntEs, ICONS } from './utils.js';
import {
  state,
  setState,
  getBookMeta,
  jumpToBookVerse,
  jumpFromRefString,
  openLemmaInBookSearch,
  retryStrongsLoad,
  openGrammarRuleById
} from './store.js';
import { formatStrongEntrySpanish } from './strongs-repo.js';
import { openFullConcordanceDialog, copyTextWithToast } from './ui-dialogs.js';

const panelLocal = {
  wordId: null,
  expandLexicon: true,
  expandMorph: true,
  expandMacula: true,
  expandOccurrences: false,
  expandVariants: false,
  showTegmcEn: false
};

function ensureWordPanelState(wordId) {
  if (panelLocal.wordId !== wordId) {
    panelLocal.wordId = wordId;
    panelLocal.expandLexicon = true;
    panelLocal.expandMorph = true;
    panelLocal.expandMacula = true;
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

function getMaculaSourceLabel(macula, meta) {
  const ed = macula?.edition || meta?.edition || '';
  if (ed === 'WLC') return 'MACULA WLC · AT';
  if (ed === 'Nestle1904') return 'MACULA Nestle 1904 · NT';
  if (ed === 'SBLGNT') return 'MACULA SBLGNT · NT';
  return 'MACULA';
}

function renderTargetChipList(targets, isHeb) {
  if (!targets || !targets.length) return '';
  return targets.map((t) => {
    const shortRef = t.ref ? t.ref.split(' ').pop() : '';
    let label = '';
    if (t.text) {
      const glossPart = t.glossEs ? ` · «${t.glossEs}»` : '';
      const suffix = shortRef ? ` (${shortRef}${t.inVerse ? '' : ' · vers. ant.'})` : '';
      label = `${t.text}${glossPart}${suffix}`;
    } else {
      label = `${shortRef || t.id}${t.inVerse ? '' : ' (otro vers.)'}`;
    }
    const fontCls = t.text ? (isHeb ? 'hebrew-font' : 'greek-font') : 'mono-font';
    return `<span class="tag-badge ${fontCls}">${esc(label)}</span>`;
  }).join('');
}

export function renderWordInspector(container, { isSidebar = false } = {}) {
  const word = state.selectedWord;
  if (!word) {
    container.innerHTML = `
      <div class="scholar-card">
        <strong style="font-size:16px">Inspector filológico</strong>
        <p class="muted" style="margin:0">Toca cualquier palabra en el texto interlineal para consultar (A) información léxica Strong y concordancia, (B) morfología (STEP Bible / CCAT / Hebreo / MACULA), (C) sintaxis y dependencias MACULA, (D) ocurrencias en el libro y (E) variantes textuales.</p>
      </div>
    `;
    return;
  }

  ensureWordPanelState(word.id);
  const isHeb = word.corpusSource === 'HEB';
  const activeBookMeta = getBookMeta(state.activeBookId);
  const activeBookName = activeBookMeta?.nameEs || state.activeBookId;
  const morphDetail = state.activeWordMorphDetail;
  const concReport = state.activeWordConcordance;
  const strongEntry = state.resolvedOpenStrongsKey === word.id ? state.resolvedOpenStrongsEntry : null;
  const macula = state.activeWordMacula;
  const macMeta = state.activeWordMaculaMeta;
  const wordAnalysis = state.activeWordGrammarAnalysis;
  const alignment = wordAnalysis?.alignment || null;
  const morphAnalysis = wordAnalysis?.morphAnalysis || null;
  const semanticAnalysis = wordAnalysis?.semanticAnalysis || null;
  const progressiveSteps = wordAnalysis?.progressiveSteps || [];

  const occTotal = concReport
    ? concReport.otVerseCount + concReport.ntVerseCount
    : (state.activeWordLemmaConcordance ? state.activeWordLemmaConcordance.lxx + state.activeWordLemmaConcordance.nt : 0);

  const maculaMorphRows = macula ? [
    ['Código morph', macula.morph],
    ['Clase / POS', macula.classEs || macula.pos],
    ['Tipo', macula.typeEs || macula.type],
    ['Tema verbal (stem)', macula.stemEs],
    ['Estado', macula.stateEs],
    ['Tiempo', macula.tenseEs],
    ['Voz', macula.voiceEs],
    ['Modo', macula.moodEs],
    ['Persona', macula.personEs],
    ['Género', macula.genderEs],
    ['Número', macula.numberEs],
    ['Caso', macula.caseEs],
    ['Grado', macula.degreeEs],
    ['Forma normalizada', macula.normalized && macula.normalized !== word.greekForm ? macula.normalized : '']
  ].filter(([, val]) => Boolean(val)) : [];

  const maculaSemanticRows = macula ? [
    ['SDBH', macula.sdbh],
    ['Dominio léxico', macula.lexdomain],
    ['Dominio central', macula.coredomain],
    ['Número de acepción', macula.sensenumber],
    ['Dominio (LN)', macula.domain],
    ['Louw-Nida', macula.louwNida],
    ['Paralelo griego (LXX)', macula.greekParallel],
    ['Strong griego paralelo', macula.greekStrongParallel]
  ].filter(([, val]) => Boolean(val)) : [];

  const maculaSourceLabel = getMaculaSourceLabel(macula, macMeta);
  const maculaSubtitle = macula
    ? `${maculaSourceLabel}${macula.effectiveRoleEs ? ` · ${macula.effectiveRoleEs}` : ''}`
    : (word.corpusSource === 'HEB' || word.corpusSource === 'NT')
      ? `${word.corpusSource === 'HEB' ? 'WLC' : 'Nestle 1904'} no disponible para este libro`
      : word.ntBridge
        ? 'LXX (CCAT) · respaldo léxico NT griego'
        : 'Solo AT hebreo (WLC) / NT griego';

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
            ${macula?.id ? `<span>·</span><span class="mono-font" style="font-size:11px" title="ID de token MACULA">${esc(macula.id)}</span>` : ''}
          </div>
          ${macula?.reference ? `<div class="mono-font muted" style="font-size:11px;margin-top:2px">MACULA ref: ${esc(macula.reference)}</div>` : ''}
          ${alignment ? `
            <div style="margin-top:4px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="align-chip ${esc(alignment.state)}" title="${esc(alignment.description)}">${esc(alignment.label)}</span>
              ${alignment.evidence ? `<span class="ev-badge ev-${esc(alignment.evidence.tone)}">${esc(alignment.evidence.label)}</span>` : ''}
            </div>
            ${alignment.editionDiff ? `<div class="muted" style="font-size:11px;margin-top:2px">${esc(alignment.editionDiff)}</div>` : ''}
          ` : ''}
          <div class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:28px;line-height:34px;font-weight:700;margin-top:2px">
            ${esc(word.greekForm)}
          </div>
          <div class="muted" style="font-size:13px;font-style:italic">${esc(word.transliteration)}</div>
          <div style="font-size:13px;margin-top:2px">
            Lema: <strong class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:15px">${esc((!isHeb && macula?.lemma) ? macula.lemma : word.lemma)}</strong>
          </div>
        </div>
        <button type="button" class="icon-btn" id="inspCloseBtn" aria-label="Cerrar inspector">${ICONS.close}</button>
      </div>

      <div class="primary-box">
        <div style="font-size:12px;font-weight:700;color:var(--on-primary-container)">Significado contextual</div>
        <div style="font-size:16px;font-weight:600;color:var(--text-primary)">«${esc(word.glossEs || 'sin dato')}»</div>
        ${morphDetail ? (() => {
          const analysis = String(word.morphAnalysisEs || '').trim();
          const pos = String(morphDetail.posLabel || '').trim();
          const summary = analysis.toLowerCase().startsWith(pos.toLowerCase()) ? analysis : [pos, analysis].filter(Boolean).join(' · ');
          return `<div class="muted" style="font-size:12px">${esc(summary)}</div>`;
        })() : ''}
      </div>

      ${progressiveSteps.length ? `
        <details class="construction-card">
          <summary>
            <strong style="font-size:12px">Explicación paso a paso para principiantes (7 preguntas)</strong>
            <span class="ev-badge ev-grounded">GUÍA</span>
          </summary>
          <div class="construction-body">
            ${progressiveSteps.map((step) => `
              <details class="prog-step">
                <summary>
                  <span>${esc(step.title)}</span>
                  <span class="muted" style="font-size:10px;font-weight:500">${esc(step.summary)}</span>
                </summary>
                <div class="prog-step-body">
                  <div>${esc(step.body)}</div>
                  ${(step.extraItems || []).map((line) => `<div class="muted" style="font-size:11px">• ${esc(line)}</div>`).join('')}
                  ${(step.ruleIds || []).length ? `
                    <div class="flow-row" style="margin-top:3px">
                      ${step.ruleIds.slice(0, 3).map((rid) => `
                        <button type="button" class="pill-btn" data-insp-open-rule="${esc(rid)}">Ver regla</button>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>
              </details>
            `).join('')}
          </div>
        </details>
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

          ${word.ntBridge ? `
            <div class="subtle-box" style="display:flex;flex-direction:column;gap:4px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <strong style="font-size:12px">Puente léxico desde el NT griego</strong>
                <span class="ev-badge ev-grounded">REFERENCIA NT</span>
              </div>
              ${word.ntBridge.ntOccCount > 0 ? `
                <div style="font-size:12px">
                  <strong>En el NT griego (Nestle 1904):</strong> ${formatIntEs(word.ntBridge.ntOccCount)} ocurrencia(s)
                  ${word.ntBridge.ntSample?.ref ? ` · Ej. <strong>${esc(word.ntBridge.ntSample.ref)}</strong>: <span class="greek-font">${esc(word.ntBridge.ntSample.form)}</span> («${esc(word.ntBridge.ntSample.gloss)}»)` : ''}
                </div>
              ` : ''}
              ${word.ntBridge.rootBridge ? `
                <div style="font-size:12px">
                  <strong>Raíz compartida en el NT/Strong:</strong>
                  <span class="greek-font">${esc(word.ntBridge.rootBridge.root)}</span>
                  (<span class="mono-font">${esc(word.ntBridge.rootBridge.strongsId)}</span>${word.ntBridge.rootBridge.glossEs ? ` · «${esc(word.ntBridge.rootBridge.glossEs)}»` : ''})
                </div>
              ` : ''}
              ${word.ntBridge.hebrewProperStrong ? `
                <div style="font-size:12px">
                  <strong>Paralelo hebreo de nombre propio (AT):</strong>
                  <span class="mono-font">${esc(word.ntBridge.hebrewProperStrong)}</span>
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${semanticAnalysis ? `
            <div class="subtle-box" style="display:flex;flex-direction:column;gap:4px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <strong style="font-size:12px">Semántica: diccionario vs contexto</strong>
                <span class="ev-badge ev-${esc(semanticAnalysis.evidence.tone)}">${esc(semanticAnalysis.evidence.label)}</span>
              </div>
              <div style="font-size:12px"><strong>En este versículo:</strong> «${esc(semanticAnalysis.contextualGloss)}»</div>
              ${semanticAnalysis.lexicalSummary ? `<div style="font-size:12px"><strong>En el diccionario (gama general):</strong> ${esc(semanticAnalysis.lexicalSummary)}</div>` : ''}
              ${(semanticAnalysis.semanticDomains || []).length && !macula ? `
                <div class="flow-row" style="margin-top:2px">
                  ${semanticAnalysis.semanticDomains.map((d) => `<span class="tag-badge">${esc(d.label)}: ${esc(d.value)}</span>`).join('')}
                </div>
              ` : ''}
              <div class="muted" style="font-size:11px">${esc(semanticAnalysis.warning)}</div>
            </div>
          ` : ''}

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
                  ${morphDetail.tegmcSummaryEs ? `<div style="font-size:12px;font-weight:600">${esc(morphDetail.tegmcSummaryEs)}</div>` : ''}
                  <div style="font-size:12px">
                    ${esc(panelLocal.showTegmcEn ? (morphDetail.tegmcDescriptionEn || '') : morphDetail.tegmcDescriptionEs)}
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${morphAnalysis?.features?.some((f) => f.simple || f.technical) ? `
            <div class="scholar-card compact">
              <div style="font-size:12px;font-weight:700">¿Qué significa cada rasgo morfológico? (toca para explicar)</div>
              <div style="display:flex;flex-direction:column;gap:5px">
                ${morphAnalysis.features.filter((f) => f.simple || f.technical).map((f) => `
                  <details class="morph-feature-details">
                    <summary>
                      <span><strong>${esc(f.label)}:</strong> ${esc(f.value)}</span>
                      <span class="ev-badge ev-${esc(f.evidenceType === 'DATO_DIRECTO' ? 'direct' : 'grounded')}">${f.evidenceType === 'DATO_DIRECTO' ? 'Directo' : 'Regla'}</span>
                    </summary>
                    <div class="morph-feature-body">
                      ${f.simple ? `<div><strong>Explicación sencilla:</strong> ${esc(f.simple)}</div>` : ''}
                      ${f.technical ? `<div><strong>Explicación técnica:</strong> ${esc(f.technical)}</div>` : ''}
                      ${f.whyItMatters ? `<div><strong>Por qué importa:</strong> ${esc(f.whyItMatters)}</div>` : ''}
                      ${f.commonMistake ? `<div class="muted"><strong>Error frecuente:</strong> ${esc(f.commonMistake)}</div>` : ''}
                      ${f.extraNote ? `<div class="muted" style="font-size:11px">${esc(f.extraNote)}</div>` : ''}
                      ${f.example ? `<div class="muted" style="font-size:11px">Ejemplo bíblico: <span class="${isHeb ? 'hebrew-font' : 'greek-font'}">${esc(f.example.text)}</span> (${esc(f.example.ref)}) — ${esc(f.example.note)}</div>` : ''}
                      ${(f.relatedRuleIds || []).length ? `
                        <div class="flow-row">
                          ${f.relatedRuleIds.slice(0, 2).map((rid) => `<button type="button" class="pill-btn" data-insp-open-rule="${esc(rid)}">Ver regla completa</button>`).join('')}
                        </div>
                      ` : ''}
                    </div>
                  </details>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${macula?.sourceKind === 'FULL_MACULA' && maculaMorphRows.length ? `
            <div class="scholar-card compact">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <strong style="font-size:12px">Atributos morfológicos directos (${esc(maculaSourceLabel)})</strong>
                <span class="tag-badge">${esc(macula.language || '')}</span>
              </div>
              ${maculaMorphRows.map(([k, v]) => `
                <div class="kv-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Section C: MACULA Syntax & Dependencies -->
      ${renderAccordionHeader('macula', 'C. Sintaxis y dependencias (MACULA)', maculaSubtitle, panelLocal.expandMacula)}
      ${panelLocal.expandMacula ? `
        <div class="accordion-body">
          ${macula ? `
            <div class="scholar-card compact">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <strong style="font-size:12px">${esc(macula.attribution || maculaSourceLabel)}</strong>
                <span class="tag-badge">${esc(macula.sourceKind === 'SBLGNT_FALLBACK' ? 'Respaldo SBLGNT' : macula.edition)}</span>
              </div>

              ${macula.effectiveRoleEs ? `
                <div class="kv-row">
                  <span>Función anotada${macula.effectiveRoleSource === 'group' ? ' (heredada de grupo)' : ' (directa)'}</span>
                  <span>${esc(macula.effectiveRoleEs)} <span class="mono-font muted">(${esc(macula.effectiveRole)})</span></span>
                </div>
                ${macula.effectiveRoleDescEs ? `<div class="muted" style="font-size:11px;margin-top:-2px">${esc(macula.effectiveRoleDescEs)}</div>` : ''}
              ` : `<div class="muted" style="font-size:12px">Este token no tiene un atributo directo de rol sintáctico en el árbol.</div>`}

              ${macula.junctionEs ? `<div class="kv-row"><span>Articulación</span><span>${esc(macula.junctionEs)}</span></div>` : ''}
              ${macula.discontinuous ? `<div class="kv-row"><span>Discontinuidad</span><span>Sí (palabras separadas en el texto)</span></div>` : ''}
              ${macula.rule ? `
                <div class="kv-row">
                  <span>Regla sintáctica</span>
                  <span>${esc(macula.ruleLabelEs || macula.rule)} <span class="mono-font muted">(${esc(macula.rule)})</span></span>
                </div>
                ${macula.ruleExplainEs ? `<div class="muted" style="font-size:11px;margin-top:-2px">${esc(macula.ruleExplainEs)}</div>` : ''}
              ` : ''}

              ${macula.frameEntries?.length ? `
                <div class="divider-subtle"></div>
                <div style="font-size:12px;font-weight:700">Marco argumental (frame)</div>
                ${macula.frameEntries.map((fe) => `
                  <div class="subtle-box">
                    <div style="font-size:11px;font-weight:700">${esc(fe.label)}</div>
                    <div class="flow-row" style="margin-top:3px">
                      ${renderTargetChipList(fe.targets, isHeb)}
                    </div>
                  </div>
                `).join('')}
              ` : ''}

              ${macula.subjTargets?.length ? `
                <div class="divider-subtle"></div>
                <div style="font-size:12px;font-weight:700">Referencia de sujeto (subjref)</div>
                <div class="flow-row">${renderTargetChipList(macula.subjTargets, isHeb)}</div>
              ` : ''}

              ${macula.referentTargets?.length ? `
                <div class="divider-subtle"></div>
                <div style="font-size:12px;font-weight:700">Referente (referent)</div>
                <div class="flow-row">${renderTargetChipList(macula.referentTargets, isHeb)}</div>
              ` : ''}

              ${macula.participantTargets?.length ? `
                <div class="divider-subtle"></div>
                <div style="font-size:12px;font-weight:700">Participante (participantref)</div>
                <div class="flow-row">${renderTargetChipList(macula.participantTargets, isHeb)}</div>
              ` : ''}

              ${macula.syntaxPath?.length ? (() => {
                // Show innermost (closest to this word) layers first so every box relates directly to the selected word
                const layers = [...macula.syntaxPath].reverse();
                const primaryLayers = layers.slice(0, 3);
                const outerLayers = layers.slice(3);
                const fontCls = isHeb ? 'hebrew-font' : 'greek-font';
                const dirAttr = isHeb ? ' dir="rtl"' : '';
                const renderLayerCard = (g, idx) => {
                  const heading = [
                    `${idx + 1}. ${g.ruleLabelEs || g.classEs || g.class}`,
                    g.roleEs ? `· ${g.roleEs}` : ''
                  ].filter(Boolean).join(' ');
                  const meta = [
                    g.clauseTypeEs || '',
                    g.junctionEs || '',
                    g.predicationEs || '',
                    g.articular ? 'Con artículo definido' : ''
                  ].filter(Boolean).join(' · ');
                  const dirClass = isHeb ? ' rtl' : '';
                  const miniHtml = Array.isArray(g.tokens) && g.tokens.length
                    ? `
                      <div class="macula-mini-flow${dirClass}">
                        ${g.tokens.map((t) => `
                          <span class="macula-mini-tile">
                            <span class="${fontCls} macula-mini-form">${esc(t.form || '')}</span>
                            ${t.translit ? `<span class="macula-mini-translit">${esc(t.translit)}</span>` : ''}
                            ${t.gloss ? `<span class="macula-mini-gloss">${esc(t.gloss)}</span>` : ''}
                          </span>
                        `).join('')}
                        ${g.truncated ? `<span class="muted" style="align-self:center;font-size:12px">…</span>` : ''}
                      </div>
                      ${g.glossSummary ? `<div class="macula-gloss-line">«${esc(g.glossSummary)}${g.truncated ? '…' : ''}»</div>` : ''}
                    `
                    : (g.preview ? `<div class="${fontCls}"${dirAttr} style="font-size:13px;line-height:1.45">${esc(g.preview)}</div>` : '');
                  return `
                    <div class="subtle-box" style="padding:7px 9px;display:flex;flex-direction:column;gap:3px">
                      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap">
                        <strong style="font-size:11px">${esc(heading)}</strong>
                        ${g.rule ? `<span class="mono-font muted" style="font-size:10px">${esc(g.rule)}</span>` : ''}
                      </div>
                      ${miniHtml}
                      ${g.ruleExplainEs ? `<div class="muted" style="font-size:11px;line-height:1.35">${esc(g.ruleExplainEs)}</div>` : ''}
                      ${meta ? `<div class="muted" style="font-size:10px">${esc(meta)}</div>` : ''}
                    </div>
                  `;
                };
                return `
                  <div class="divider-subtle"></div>
                  <div style="font-size:12px;font-weight:700">Grupos gramaticales que contienen esta palabra</div>
                  <div class="muted" style="font-size:11px">De la unidad más cercana hacia la oración completa.</div>
                  <div style="display:flex;flex-direction:column;gap:5px;margin-top:4px">
                    ${primaryLayers.map((g, i) => renderLayerCard(g, i)).join('')}
                  </div>
                  ${outerLayers.length ? `
                    <details class="subtle-box" style="margin-top:6px;padding:6px 8px">
                      <summary style="cursor:pointer;font-size:11px;font-weight:700">Ver ${outerLayers.length} capa${outerLayers.length === 1 ? '' : 's'} más amplia${outerLayers.length === 1 ? '' : 's'} del versículo</summary>
                      <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">
                        ${outerLayers.map((g, i) => renderLayerCard(g, i + primaryLayers.length)).join('')}
                      </div>
                    </details>
                  ` : ''}
                `;
              })() : ''}

              ${maculaSemanticRows.length ? `
                <div class="divider-subtle"></div>
                <div style="font-size:12px;font-weight:700">Códigos semánticos y paralelos</div>
                ${maculaSemanticRows.map(([k, v]) => `
                  <div class="kv-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>
                `).join('')}
              ` : ''}

              ${macula.sourceKind === 'SBLGNT_FALLBACK' ? `
                <div class="subtle-box">
                  <div class="muted" style="font-size:11px">
                    Este libro aún no tiene el JSON completo de Nestle 1904 en <code>data/macula/greek/nestle1904/</code>; se muestran los roles, marcos argumentales y códigos Louw-Nida del respaldo compacto SBLGNT (sin árbol sintáctico <code>wg</code>).
                  </div>
                </div>
              ` : ''}

              <div class="muted" style="font-size:11px;margin-top:4px">
                Los códigos y relaciones proceden directamente de MACULA; las etiquetas en español son únicamente descripciones técnicas de esos códigos.
              </div>
            </div>
          ` : (word.corpusSource === 'HEB' || word.corpusSource === 'NT') ? `
            <div class="subtle-box">
              <div style="font-size:12px;font-weight:600">Datos MACULA no presentes para este libro</div>
              <div class="muted" style="font-size:12px">
                ${word.corpusSource === 'HEB'
                  ? `El archivo de ${esc(activeBookName)} aún no está incluido en data/macula/hebrew/wlc/.`
                  : `El archivo de ${esc(activeBookName)} aún no está incluido en data/macula/greek/nestle1904/ ni en el respaldo SBLGNT.`}
              </div>
            </div>
          ` : `
            <div class="scholar-card compact">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <strong style="font-size:12px">Respaldo léxico y semántico del NT griego (Nestle 1904 / Strong)</strong>
                <span class="ev-badge ev-grounded">REFERENCIA NT</span>
              </div>
              ${word.ccatPrefix ? `
                <div class="kv-row">
                  <span>Descomposición morfológica (CCAT)</span>
                  <span>${esc(word.decomposition)}</span>
                </div>
              ` : ''}
              ${word.ntBridge?.domain ? `
                <div class="kv-row">
                  <span>Dominio semántico (LN · compartido con NT)</span>
                  <span>${esc(word.ntBridge.domain)}</span>
                </div>
              ` : ''}
              ${word.ntBridge?.louwNida ? `
                <div class="kv-row">
                  <span>Código Louw-Nida (compartido con NT)</span>
                  <span class="mono-font">${esc(word.ntBridge.louwNida)}</span>
                </div>
              ` : ''}
              ${word.ntBridge?.ntOccCount > 0 ? `
                <div class="kv-row">
                  <span>Uso en el NT griego (Nestle 1904)</span>
                  <span>${formatIntEs(word.ntBridge.ntOccCount)} ocurrencia(s)</span>
                </div>
              ` : ''}
              ${word.ntBridge?.ntSample?.ref ? `
                <div class="subtle-box" style="font-size:12px">
                  <strong>Muestra en el NT (${esc(word.ntBridge.ntSample.ref)}):</strong>
                  <span class="greek-font">${esc(word.ntBridge.ntSample.form)}</span>
                  ${word.ntBridge.ntSample.gloss ? ` · «${esc(word.ntBridge.ntSample.gloss)}»` : ''}
                </div>
              ` : ''}
              ${word.ntBridge?.rootBridge ? `
                <div class="subtle-box" style="font-size:12px">
                  <strong>Raíz griega documentada en el NT/Strong:</strong>
                  <span class="greek-font">${esc(word.ntBridge.rootBridge.root)}</span>
                  (<span class="mono-font">${esc(word.ntBridge.rootBridge.strongsId)}</span>${word.ntBridge.rootBridge.glossEs ? ` · «${esc(word.ntBridge.rootBridge.glossEs)}»` : ''})
                </div>
              ` : ''}
              <div class="muted" style="font-size:11px;line-height:1.4">
                La Septuaginta LXX usa morfología griega CCAT enlazada con STEPBible TEGMC y el léxico del NT griego (Strong + Nestle 1904). El árbol sintáctico completo del Antiguo Testamento corresponde a <strong>MACULA WLC</strong> en la edición <strong>AT: Hebreo</strong>.
              </div>
            </div>
          `}
        </div>
      ` : ''}

      <!-- Section D: Book Occurrences -->
      ${renderAccordionHeader('occurrences', `D. Ocurrencias en ${activeBookName}`, `${word.otherLxxUses?.totalInGenesis || 0} apariciones en este libro`, panelLocal.expandOccurrences)}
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

      <!-- Section E: Textual Variants -->
      ${renderAccordionHeader('variants', 'E. Variantes textuales', word.variants ? `${word.variants.length} registro(s)` : word.variantStatus, panelLocal.expandVariants)}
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
        macula: 'expandMacula',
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
  container.querySelectorAll('[data-insp-open-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setState({ showInspectorSheet: false });
      openGrammarRuleById(btn.getAttribute('data-insp-open-rule'));
    });
  });
  container.querySelector('#inspCopyWord')?.addEventListener('click', () => {
    copyTextWithToast(`${word.greekForm} · ${word.lemma} (${word.strongsId}) — ${word.glossEs}`, 'Copiado');
  });
}
