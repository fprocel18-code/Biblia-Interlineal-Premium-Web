import { esc, ICONS } from './utils.js';
import { EXPLANATION_LEVELS, HYPOTHESIS_STATUS } from './grammar-engine/core/constants.js';
import { pickExplanationLevel } from './grammar-engine/core/explanation-builder.js';
import { getLocalEngineReadiness } from './grammar-engine/offline/offline-manager.js';
import {
  buildWordLookup,
  enrichQuotedText,
  collectQuotedWordEntries,
  renderWordPronGlossChips,
  lookupSingleToken
} from '../extensions/engine/word-display-helper.js';

function statusBadgeClass(status) {
  if (status === HYPOTHESIS_STATUS.SUPPORTED) return 'expert-badge supported';
  if (status === HYPOTHESIS_STATUS.POSSIBLE) return 'expert-badge possible';
  if (status === HYPOTHESIS_STATUS.DISCARDED) return 'expert-badge discarded';
  return 'expert-badge indeterminate';
}

function renderHypothesisCard(h, lookup = null) {
  const fmt = (txt) => (lookup ? enrichQuotedText(txt, lookup) : esc(txt));
  return `
    <div class="expert-hyp-card">
      <div class="expert-hyp-head">
        <strong style="font-size:12px;flex:1">${fmt(h.label)}</strong>
        <span class="${statusBadgeClass(h.status)}">${esc(h.status)}</span>
      </div>
      <div style="font-size:12px;line-height:18px;color:var(--text-primary)">${fmt(h.proposal)}</div>

      ${h.favorableEvidence?.length ? `
        <div class="expert-sublist">
          <span class="expert-sublabel">Evidencia favorable:</span>
          ${h.favorableEvidence.map((ev) => `
            <div>• <strong>${fmt(ev.label)}</strong> — ${fmt(ev.detail)} <span class="muted">(${esc(ev.source)})</span></div>
          `).join('')}
        </div>
      ` : ''}

      ${h.difficulties?.length ? `
        <div class="expert-sublist">
          <span class="expert-sublabel">Dificultades / límites:</span>
          ${h.difficulties.map((d) => `<div>• ${fmt(d)}</div>`).join('')}
        </div>
      ` : ''}

      ${h.contradictions?.length ? `
        <div class="expert-rejection-box">
          <strong>¿Por qué se descarta esta interpretación?</strong>
          ${h.contradictions.map((c) => `
            <div style="margin-top:3px">
              <div><strong>Examinada:</strong> ${fmt(c.examinedInterpretation)}</div>
              <div><strong>Por qué parecía posible:</strong> ${fmt(c.whyItSeemedPossible)}</div>
              <div><strong>Condición incumplida:</strong> ${fmt(c.conditionFailed)}</div>
              <div><strong>Por qué importa:</strong> ${fmt(c.whyItMatters)}</div>
              ${c.remainingAlternatives?.length ? `<div><strong>Alternativas abiertas:</strong> ${fmt(c.remainingAlternatives.join('; '))}</div>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${h.translationImpact ? `
        <div class="muted" style="font-size:11px">
          <strong>Impacto en la traducción:</strong> ${fmt(h.translationImpact)}
        </div>
      ` : ''}
    </div>
  `;
}

/**
 * Renderiza el bloque del Motor Gramatical Experto dentro del acordeón existente.
 * Respeta la identidad visual del proyecto, NUNCA oculta interpretaciones válidas,
 * y muestra pronunciación + traducción al español junto a cada término original.
 */
export function renderExpertAnalysisSection({
  expertReport,
  words = [],
  level = EXPLANATION_LEVELS.SIMPLE,
  showTrace = false,
  showAlternatives = true,
  appState = null,
  scopeId = 'corpus'
}) {
  if (!expertReport) return '';

  const isHeb = expertReport.language === 'hebrew';
  const wordLookup = buildWordLookup(words, expertReport.wordAnalyses || []);
  const fmt = (txt) => enrichQuotedText(txt, wordLookup);
  const summaryText = pickExplanationLevel(expertReport.summaryExplanations, level);
  const groups = expertReport.hypothesisGroups || [];
  const totalActiveAlts = groups.reduce((acc, g) => acc + Math.max(0, g.activeCount - 1), 0);
  const tree = expertReport.syntaxTree || [];
  const missing = expertReport.missingDataNotices || [];
  const conflicts = expertReport.ruleConflicts || [];
  const traceSteps = expertReport.trace?.steps || [];
  const readiness = appState ? getLocalEngineReadiness(appState) : null;

  return `
    <div class="expert-panel" data-expert-scope="${esc(scopeId)}">
      <!-- Header & Explanation Depth Switcher -->
      <div class="expert-header-row">
        <div>
          <strong style="font-size:12px;color:var(--primary)">
            Motor gramatical experto local · ${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}
          </strong>
          <div class="muted" style="font-size:10px">
            Reglas explícitas sin IA externa · ${esc(expertReport.engineVersion)}
            ${expertReport.hasAnnotatedSyntaxCorpus ? ` · ${esc(expertReport.annotatedCorpusName)}` : ' · Inferencia sobre morfología local'}
          </div>
        </div>
        <div class="expert-level-switch" role="group" aria-label="Nivel de explicación">
          <button type="button" class="pill-btn ${level === EXPLANATION_LEVELS.SIMPLE ? 'active' : ''}" data-exp-level="${EXPLANATION_LEVELS.SIMPLE}">Sencilla</button>
          <button type="button" class="pill-btn ${level === EXPLANATION_LEVELS.INTERMEDIATE ? 'active' : ''}" data-exp-level="${EXPLANATION_LEVELS.INTERMEDIATE}">Intermedia</button>
          <button type="button" class="pill-btn ${level === EXPLANATION_LEVELS.TECHNICAL ? 'active' : ''}" data-exp-level="${EXPLANATION_LEVELS.TECHNICAL}">Técnica</button>
        </div>
      </div>

      <!-- Summary at selected level -->
      <div class="subtle-box">
        <div style="font-size:12px;line-height:18px;color:var(--text-primary)">${fmt(summaryText)}</div>
      </div>

      <!-- Syntax Tree & Clause Map -->
      ${tree.length ? `
        <div class="scholar-card compact">
          <strong style="font-size:12px">Estructura de cláusulas y árbol sintáctico</strong>
          <div class="expert-tree-list">
            ${tree.map((cl) => {
              const rootHit = lookupSingleToken(cl.root?.text, wordLookup);
              const rootTranslit = rootHit?.translit || '';
              return `
                <div class="expert-tree-clause">
                  <div class="expert-tree-root">
                    <span class="expert-tree-pill">${esc(cl.type)}</span>
                    <strong class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:14px">${esc(cl.root.text)}</strong>
                    ${rootTranslit ? `<span class="muted" style="font-size:11px;font-style:italic">${esc(rootTranslit)}</span>` : ''}
                    <span class="muted" style="font-size:11px">${esc(cl.root.role)}${cl.root.gloss ? ` («${esc(cl.root.gloss)}»)` : ''}</span>
                  </div>
                  ${cl.children.length ? `
                    <div class="expert-tree-children">
                      ${cl.children.map((ch) => {
                        const chHit = lookupSingleToken(ch.text, wordLookup);
                        const chTranslit = chHit?.translit || '';
                        const headHit = ch.headText ? lookupSingleToken(ch.headText, wordLookup) : null;
                        return `
                          <button type="button" class="expert-tree-node" data-word-id="${esc(ch.id)}">
                            <span class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-weight:700">${esc(ch.text)}</span>
                            ${chTranslit ? `<span class="muted" style="font-size:10px;font-style:italic">${esc(chTranslit)}</span>` : ''}
                            <span class="muted">«${esc(ch.gloss)}»</span>
                            <span class="expert-node-role">${esc(ch.role)}</span>
                            ${ch.headText ? `<span class="muted" style="font-size:10px">→ ${esc(ch.headText)}${headHit?.translit ? ` (${esc(headHit.translit)})` : ''}</span>` : ''}
                          </button>
                        `;
                      }).join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Section: Interpretaciones gramaticales alternativas -->
      <div class="accordion-section">
        <button type="button" class="accordion-trigger" data-toggle-expert-alts="${esc(scopeId)}">
          <div style="min-width:0;flex:1">
            <div class="accordion-title">Interpretaciones gramaticales alternativas</div>
            <div class="accordion-subtitle">
              ${groups.length
                ? `${groups.length} tema(s) evaluado(s) · ${totalActiveAlts} alternativa(s) abierta(s) conservada(s)`
                : 'No se detectaron ambigüedades adicionales con las reglas actuales.'}
            </div>
          </div>
          <span>${showAlternatives ? ICONS.expandLess : ICONS.expandMore}</span>
        </button>

        ${showAlternatives && groups.length ? `
          <div class="accordion-body">
            ${groups.map((g) => {
              const groupTexts = [g.topic || '', ...(g.hypotheses || []).map((h) => h.proposal || '')];
              const groupEntries = collectQuotedWordEntries(groupTexts, wordLookup);
              return `
                <div class="scholar-card compact" style="background:var(--surface)">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong style="font-size:12px">${fmt(g.topic)}</strong>
                    ${g.hasTie ? `<span class="expert-badge tie">Empate objetivo</span>` : ''}
                  </div>
                  ${renderWordPronGlossChips(groupEntries, isHeb, { clickable: true })}
                  ${g.hasTie && g.tieExplanation ? `
                    <div class="alert-tertiary-box" style="padding:7px 9px">${fmt(g.tieExplanation)}</div>
                  ` : ''}
                  <div class="expert-hyp-grid">
                    ${g.hypotheses.map((h) => renderHypothesisCard(h, wordLookup)).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </div>

      <!-- Translation Comparison -->
      ${expertReport.translations ? `
        <div class="scholar-card compact">
          <strong style="font-size:12px">Traducciones gramaticales (orientativa, literal y alternativas)</strong>
          <div style="font-size:12px">
            <strong>Orientativa (palabra por palabra):</strong>
            <span class="muted">${fmt(expertReport.translations.orientativa)}</span>
          </div>
          ${expertReport.translations.literal?.text && expertReport.translations.literal.text !== expertReport.translations.orientativa ? `
            <div style="font-size:12px">
              <strong>${esc(expertReport.translations.literal.label)}:</strong>
              ${fmt(expertReport.translations.literal.text)}
            </div>
          ` : ''}
          ${expertReport.translations.alternatives?.length ? `
            <div class="expert-sublist">
              <span class="expert-sublabel">Cómo cambia la traducción según la hipótesis elegida:</span>
              ${expertReport.translations.alternatives.slice(0, 6).map((a) => `
                <div>• <span class="${statusBadgeClass(a.status)}" style="font-size:9px;padding:1px 4px">${esc(a.status)}</span> <strong>${fmt(a.label)}:</strong> ${fmt(a.effect)}</div>
              `).join('')}
            </div>
          ` : ''}
          <div class="muted" style="font-size:11px">${fmt(expertReport.translations.naturalNote)}</div>
        </div>
      ` : ''}

      <!-- Missing Data Transparency -->
      ${missing.length ? `
        <div class="alert-tertiary-box">
          <strong style="font-size:12px">Información insuficiente / límites del corpus</strong>
          ${missing.map((m) => `
            <div style="margin-top:4px;font-size:11px;line-height:16px">
              <div><strong>Dato faltante:</strong> ${fmt(m.missingItem)}</div>
              <div><strong>Alcance:</strong> ${fmt(m.whatCannotBeDetermined)}</div>
              <div><strong>Cómo mejorar:</strong> ${fmt(m.howToImprove)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- Section: ¿Por qué llega el motor a esta conclusión? -->
      <div class="accordion-section">
        <button type="button" class="accordion-trigger" data-toggle-expert-trace="${esc(scopeId)}">
          <div style="min-width:0;flex:1">
            <div class="accordion-title">¿Por qué llega el motor a esta conclusión?</div>
            <div class="accordion-subtitle">
              ${traceSteps.length} paso(s) trazables · ${expertReport.rulesApplied?.length || 0} regla(s) aplicada(s) · ${conflicts.length} conflicto(s)
            </div>
          </div>
          <span>${showTrace ? ICONS.expandLess : ICONS.expandMore}</span>
        </button>

        ${showTrace ? `
          <div class="accordion-body">
            ${conflicts.length ? `
              <div class="alert-tertiary-box">
                <strong>Conflictos entre reglas detectados</strong>
                ${conflicts.map((c) => `<div style="font-size:11px;margin-top:3px">• ${fmt(c.explanation)}</div>`).join('')}
              </div>
            ` : ''}

            <div class="expert-trace-list">
              ${traceSteps.map((st) => `
                <div class="expert-trace-step">
                  <div class="expert-trace-num">${st.step}</div>
                  <div style="flex:1;min-width:0">
                    <div style="font-size:11px;font-weight:700">${fmt(st.stage)} — ${fmt(st.title)}</div>
                    <div class="muted" style="font-size:11px;line-height:16px">${fmt(st.detail)}</div>
                  </div>
                </div>
              `).join('')}
            </div>

            ${readiness ? `
              <div class="subtle-box" style="margin-top:4px">
                <strong style="font-size:11px">Estado de recursos locales del motor (${esc(readiness.storageMode)})</strong>
                <div class="expert-readiness-grid">
                  ${readiness.resources.map((r) => `
                    <div class="expert-readiness-item">
                      <span class="${r.ready ? 'expert-dot ok' : 'expert-dot warn'}"></span>
                      <span style="font-size:11px">${esc(r.name)}${r.note ? ` <span class="muted">(${esc(r.note)})</span>` : ''}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}
