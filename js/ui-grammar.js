import { esc, ICONS } from './utils.js';
import {
  state,
  setState,
  closeGrammarLibrary,
  jumpToBookVerse
} from './store.js';
import { TERMINOLOGY_ENTRIES } from './syntax-analyzer.js';

export function renderGrammarSheet(container) {
  if (!state.showGrammarSheet) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  container.hidden = false;

  const rulesCount = state.grammarRules.length || 54;
  const glossaryCount = TERMINOLOGY_ENTRIES.length;
  const tabs = [
    [`Reglas gramaticales (${rulesCount})`, 0],
    [`Glosario completo (${glossaryCount})`, 1]
  ];

  const activeTab = state.grammarSheetTab === 1 ? 1 : 0;

  container.innerHTML = `
    <header class="sheet-topbar">
      <div style="display:flex;align-items:center;gap:8px;min-width:0">
        <button type="button" class="icon-btn" id="grCloseBtn" aria-label="Cerrar gramática">${ICONS.close}</button>
        <div style="min-width:0">
          <div style="font-weight:700;font-size:15px">Biblioteca Gramatical (Griego y Hebreo)</div>
          <div class="muted" style="font-size:11px">${rulesCount} reglas con explicación «con peras y manzanas» · Glosario de ${glossaryCount} términos</div>
        </div>
      </div>
    </header>
    <div style="padding:8px 12px 0;max-width:960px;width:100%;margin:0 auto">
      <div class="segmented-tabs" style="width:100%">
        ${tabs.map(([label, idx]) => `
          <button type="button" class="segmented-tab ${activeTab === idx ? 'active' : ''}" data-gr-tab="${idx}" style="flex:1">${esc(label)}</button>
        `).join('')}
      </div>
    </div>
    <div id="grammarBody" class="sheet-body"></div>
  `;

  container.querySelector('#grCloseBtn')?.addEventListener('click', closeGrammarLibrary);
  container.querySelectorAll('[data-gr-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setState({ grammarSheetTab: Number(btn.getAttribute('data-gr-tab')) });
    });
  });

  const body = container.querySelector('#grammarBody');
  if (activeTab === 0) renderRulesTab(body);
  else renderGlossaryTab(body);
}

function renderRulesTab(body) {
  const rules = state.grammarRules || [];
  const categories = ['Todas', ...new Set(rules.map((r) => r.category).filter(Boolean))];
  const q = (state.grammarSearchQuery || '').trim().toLowerCase();
  const filtered = rules.filter((r) => {
    if (state.grammarCategory !== 'Todas' && r.category !== state.grammarCategory) return false;
    if (!q) return true;
    return (
      (r.title || '').toLowerCase().includes(q) ||
      (r.simpleSummary || '').toLowerCase().includes(q) ||
      (r.dummiesExplanation || '').toLowerCase().includes(q) ||
      (r.detailedExplanation || '').toLowerCase().includes(q) ||
      (r.category || '').toLowerCase().includes(q)
    );
  });

  body.innerHTML = `
    <div class="fast-search-field">
      <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
      <input id="grSearchInput" type="search" value="${esc(state.grammarSearchQuery)}" placeholder="Buscar regla (ej. aoristo, genitivo, anartro, hebreo, constructo)…" autocomplete="off" />
      ${state.grammarSearchQuery ? `<button type="button" class="icon-clear-btn" id="grSearchClear">${ICONS.close}</button>` : ''}
    </div>
    <div class="flow-row">
      ${categories.map((cat) => `
        <button type="button" class="toggle-chip ${state.grammarCategory === cat ? 'active' : ''}" data-gr-cat="${esc(cat)}">${esc(cat)}</button>
      `).join('')}
    </div>
    <div class="muted" style="font-size:12px">Mostrando ${filtered.length} de ${rules.length} reglas gramaticales</div>
    ${filtered.length ? filtered.map((rule) => {
      const isSelected = state.selectedGrammarRuleId === rule.id;
      return `
        <article class="scholar-card" id="rule_${esc(rule.id)}" style="${isSelected ? 'border:1.5px solid var(--primary)' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div>
              <span class="tag-badge">${esc(rule.category)}</span>
              ${rule.subCategory ? `<span class="muted" style="font-size:11px;margin-left:6px">${esc(rule.subCategory)}</span>` : ''}
              <h3 style="margin:4px 0 2px;font-size:16px">${esc(rule.title)}</h3>
            </div>
          </div>
          <div style="font-size:13px;font-weight:600;color:var(--primary)">${esc(rule.simpleSummary)}</div>

          ${rule.dummiesExplanation ? `
            <div class="scholar-card compact" style="background:var(--secondary-container);border-color:var(--secondary)">
              <strong style="font-size:12px;color:var(--on-secondary-container)">Explicación sencilla (con peras y manzanas)</strong>
              <div style="font-size:13px;line-height:20px;color:var(--text-primary);white-space:pre-line">${esc(rule.dummiesExplanation)}</div>
            </div>
          ` : ''}

          <div style="font-size:13px;line-height:20px">${esc(rule.detailedExplanation)}</div>

          ${rule.rigorNote ? `
            <div class="subtle-box">
              <strong style="font-size:11px;color:var(--tertiary)">Nota de rigor académico</strong>
              <div style="font-size:12px">${esc(rule.rigorNote)}</div>
            </div>
          ` : ''}
          ${(rule.concreteExamples || []).length ? `
            <div style="display:flex;flex-direction:column;gap:4px">
              <strong style="font-size:12px">Ejemplos concretos</strong>
              ${rule.concreteExamples.map((ex) => `
                <div class="subtle-box">
                  <div>
                    <span class="${rule.category === 'Hebreo Bíblico (AT)' ? 'hebrew-font' : 'greek-font'}" style="font-size:16px;font-weight:700">${esc(ex.greek)}</span>
                    <span class="muted" style="font-size:12px"> — «${esc(ex.literal)}»</span>
                  </div>
                  <div style="font-size:12px">${esc(ex.explanation)}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${(rule.bibleRefs || []).length ? `
            <div class="flow-row">
              ${rule.bibleRefs.map((ref) => `
                <button type="button" class="pill-btn" data-gr-jump="${esc(ref.bookId)}|${esc(ref.chapterKey)}|${esc(ref.verseKey)}">
                  ${esc(ref.label)}${ref.greekSnippet ? ` · ${esc(ref.greekSnippet)}` : ''}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </article>
      `;
    }).join('') : '<div class="scholar-card"><p class="muted" style="margin:0">No se encontraron reglas para tu búsqueda.</p></div>'}
  `;

  const input = body.querySelector('#grSearchInput');
  if (input) {
    input.addEventListener('input', (e) => {
      const pos = input.selectionStart;
      state.grammarSearchQuery = e.target.value;
      renderRulesTab(body);
      const next = body.querySelector('#grSearchInput');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });
  }
  body.querySelector('#grSearchClear')?.addEventListener('click', () => {
    setState({ grammarSearchQuery: '' });
  });
  body.querySelectorAll('[data-gr-cat]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ grammarCategory: btn.getAttribute('data-gr-cat') }));
  });
  body.querySelectorAll('[data-gr-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, ch, vs] = btn.getAttribute('data-gr-jump').split('|');
      closeGrammarLibrary();
      jumpToBookVerse(bId, ch, vs);
    });
  });

  if (state.selectedGrammarRuleId) {
    const target = body.querySelector(`#rule_${CSS.escape(state.selectedGrammarRuleId)}`);
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
    }
  }
}

function renderGlossaryTab(body) {
  const categories = ['Todas', ...new Set(TERMINOLOGY_ENTRIES.map((e) => e.category))];
  const q = (state.glossarySearchQuery || '').trim().toLowerCase();
  const filtered = TERMINOLOGY_ENTRIES.filter((e) => {
    if (state.glossaryCategory !== 'Todas' && e.category !== state.glossaryCategory) return false;
    if (!q) return true;
    return (
      e.spanishTerm.toLowerCase().includes(q) ||
      e.englishTerm.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.note.toLowerCase().includes(q) ||
      (e.dummiesNote || '').toLowerCase().includes(q)
    );
  });

  body.innerHTML = `
    <div class="scholar-card compact">
      <strong style="font-size:15px">Glosario gramatical completo (Griego Koiné y Hebreo Bíblico)</strong>
      <p class="muted" style="margin:0;font-size:12px">Incluye definiciones técnicas y explicación sencilla («con peras y manzanas») de todos los términos usados en morfología, sintaxis y análisis bíblico.</p>
    </div>

    <div class="fast-search-field">
      <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
      <input id="glSearchInput" type="search" value="${esc(state.glossarySearchQuery)}" placeholder="Buscar término (ej. binyan, aoristo, dativo, constructo, anartro)…" autocomplete="off" />
      ${state.glossarySearchQuery ? `<button type="button" class="icon-clear-btn" id="glSearchClear">${ICONS.close}</button>` : ''}
    </div>

    <div class="flow-row">
      ${categories.map((cat) => `
        <button type="button" class="toggle-chip ${state.glossaryCategory === cat ? 'active' : ''}" data-gl-cat="${esc(cat)}">${esc(cat)}</button>
      `).join('')}
    </div>

    <div class="muted" style="font-size:12px">Mostrando ${filtered.length} de ${TERMINOLOGY_ENTRIES.length} términos</div>

    ${filtered.length ? filtered.map((e) => `
      <article class="scholar-card compact">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
          <strong style="font-size:15px">${esc(e.spanishTerm)}</strong>
          <span class="tag-badge">${esc(e.category)}</span>
        </div>
        <div class="mono-font muted" style="font-size:11px">Término técnico / inglés: ${esc(e.englishTerm)}</div>
        <div style="font-size:13px">${esc(e.note)}</div>
        ${e.dummiesNote ? `
          <div class="subtle-box" style="background:var(--secondary-container);border-color:var(--secondary)">
            <strong style="font-size:11px;color:var(--on-secondary-container)">Con peras y manzanas</strong>
            <div style="font-size:12px;line-height:18px;color:var(--text-primary);white-space:pre-line">${esc(e.dummiesNote)}</div>
          </div>
        ` : ''}
      </article>
    `).join('') : '<div class="scholar-card"><p class="muted" style="margin:0">No se encontraron términos en el glosario.</p></div>'}
  `;

  const input = body.querySelector('#glSearchInput');
  if (input) {
    input.addEventListener('input', (e) => {
      const pos = input.selectionStart;
      state.glossarySearchQuery = e.target.value;
      renderGlossaryTab(body);
      const next = body.querySelector('#glSearchInput');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });
  }
  body.querySelector('#glSearchClear')?.addEventListener('click', () => {
    setState({ glossarySearchQuery: '' });
  });
  body.querySelectorAll('[data-gl-cat]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ glossaryCategory: btn.getAttribute('data-gl-cat') }));
  });
}
