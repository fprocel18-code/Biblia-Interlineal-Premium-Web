import { esc, ICONS } from './utils.js';
import {
  state,
  setState,
  closeGrammarLibrary,
  openGrammarRule,
  jumpToBookVerse,
  setCourseAnswer,
  resetCourseAnswers
} from './store.js';
import { TERMINOLOGY_ENTRIES } from './syntax-analyzer.js';

export function renderGrammarSheet(container) {
  if (!state.showGrammarSheet) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  container.hidden = false;

  const tabs = [
    ['Reglas (40)', 0],
    ['Curso (6 módulos)', 1],
    ['Glosario', 2]
  ];

  container.innerHTML = `
    <header class="sheet-topbar">
      <div style="display:flex;align-items:center;gap:8px;min-width:0">
        <button type="button" class="icon-btn" id="grCloseBtn" aria-label="Cerrar gramática">${ICONS.close}</button>
        <div style="min-width:0">
          <div style="font-weight:700;font-size:15px">Gramática de Griego Koiné</div>
          <div class="muted" style="font-size:11px">40 reglas · Curso en 6 módulos · Glosario técnico</div>
        </div>
      </div>
    </header>
    <div style="padding:8px 12px 0;max-width:960px;width:100%;margin:0 auto">
      <div class="segmented-tabs" style="width:100%">
        ${tabs.map(([label, idx]) => `
          <button type="button" class="segmented-tab ${state.grammarSheetTab === idx ? 'active' : ''}" data-gr-tab="${idx}" style="flex:1">${esc(label)}</button>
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
  if (state.grammarSheetTab === 0) renderRulesTab(body);
  else if (state.grammarSheetTab === 1) renderCourseTab(body);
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
      (r.detailedExplanation || '').toLowerCase().includes(q) ||
      (r.category || '').toLowerCase().includes(q)
    );
  });

  body.innerHTML = `
    <div class="fast-search-field">
      <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
      <input id="grSearchInput" type="search" value="${esc(state.grammarSearchQuery)}" placeholder="Buscar regla gramatical (ej. aoristo, genitivo, anartro)…" autocomplete="off" />
      ${state.grammarSearchQuery ? `<button type="button" class="icon-clear-btn" id="grSearchClear">${ICONS.close}</button>` : ''}
    </div>
    <div class="flow-row">
      ${categories.map((cat) => `
        <button type="button" class="toggle-chip ${state.grammarCategory === cat ? 'active' : ''}" data-gr-cat="${esc(cat)}">${esc(cat)}</button>
      `).join('')}
    </div>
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
                    <span class="greek-font" style="font-size:16px;font-weight:700">${esc(ex.greek)}</span>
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

function renderCourseTab(body) {
  const modules = state.courseModules || [];
  if (!modules.length) {
    body.innerHTML = '<div class="scholar-card"><p class="muted">Cargando curso interactivo de griego koiné…</p></div>';
    return;
  }

  const activeMod = modules.find((m) => m.moduleNumber === state.selectedCourseModule) || modules[0];
  const allExercises = modules.flatMap((m) => (m.lessons || []).map((l) => l.exercise).filter(Boolean));
  const answeredCount = allExercises.filter((ex) => state.courseAnswers[ex.id] !== undefined).length;
  const correctCount = allExercises.filter((ex) => state.courseAnswers[ex.id] === ex.correctIndex).length;

  body.innerHTML = `
    <div class="scholar-card compact">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="font-size:13px">
          Progreso en ejercicios: <strong>${correctCount}/${allExercises.length}</strong> aciertos (${answeredCount} respondidos)
        </div>
        ${answeredCount > 0 ? `<button type="button" class="btn-text" id="btnResetCourse">${ICONS.refresh}<span>Reiniciar respuestas</span></button>` : ''}
      </div>
      <div class="flow-row">
        ${modules.map((m) => `
          <button type="button" class="toggle-chip ${m.moduleNumber === activeMod.moduleNumber ? 'active' : ''}" data-course-mod="${m.moduleNumber}">
            Mód. ${m.moduleNumber}
          </button>
        `).join('')}
      </div>
    </div>

    <article class="scholar-card">
      <span class="tag-badge">${esc(activeMod.level)}</span>
      <h2 style="margin:4px 0 2px;font-size:19px">${esc(activeMod.title)}</h2>
      <div class="muted" style="font-size:13px">${esc(activeMod.subtitle)}</div>
      <p style="margin:4px 0 0;font-size:13px">${esc(activeMod.summary)}</p>
    </article>

    ${(activeMod.lessons || []).map((lesson) => {
      const ex = lesson.exercise;
      const chosen = ex ? state.courseAnswers[ex.id] : undefined;
      return `
        <article class="scholar-card">
          <h3 style="margin:0;font-size:16px">${esc(lesson.title)}</h3>
          <div class="primary-box">
            <strong style="font-size:11px;color:var(--on-primary-container)">Objetivo</strong>
            <div style="font-size:13px">${esc(lesson.objective)}</div>
          </div>
          <div style="font-size:13px;line-height:20px">${esc(lesson.clearExplanation)}</div>
          ${lesson.grammarRule ? `
            <div class="subtle-box">
              <strong style="font-size:11px;color:var(--primary)">Regla clave</strong>
              <div style="font-size:12px">${esc(lesson.grammarRule)}</div>
            </div>
          ` : ''}
          ${lesson.tableRows?.length ? `
            <div>
              ${lesson.tableTitle ? `<div style="font-size:12px;font-weight:700;margin-bottom:4px">${esc(lesson.tableTitle)}</div>` : ''}
              <div class="course-table-wrap">
                <table class="course-table">
                  <thead>
                    <tr>${(lesson.tableHeaders || []).map((h) => `<th>${esc(h)}</th>`).join('')}</tr>
                  </thead>
                  <tbody>
                    ${lesson.tableRows.map((row) => `
                      <tr>
                        <td>${esc(row.col1)}</td>
                        <td>${esc(row.col2)}</td>
                        <td>${esc(row.col3)}</td>
                        <td>${esc(row.col4)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
          ${lesson.bibleRef ? `
            <div class="scholar-card compact" style="background:var(--surface-variant)">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <strong style="font-size:12px">Ejemplo bíblico: ${esc(lesson.bibleRef.label)}</strong>
                <button type="button" class="pill-btn" data-course-jump="${esc(lesson.bibleRef.bookId)}|${esc(lesson.bibleRef.chapterKey)}|${esc(lesson.bibleRef.verseKey)}">
                  Abrir en Interlineal
                </button>
              </div>
              <div class="greek-font" style="font-size:16px;font-weight:700">${esc(lesson.bibleRef.greekSnippet)}</div>
              <div class="muted" style="font-size:12px">${esc(lesson.bibleRef.whyItFits)}</div>
              ${lesson.wordAnalysisNote ? `<div style="font-size:12px">${esc(lesson.wordAnalysisNote)}</div>` : ''}
            </div>
          ` : ''}
          ${lesson.relatedRuleId ? `
            <div>
              <button type="button" class="btn-text" data-course-rule="${esc(lesson.relatedRuleId)}">Ver regla completa en la biblioteca →</button>
            </div>
          ` : ''}
          ${ex ? `
            <div class="scholar-card compact" style="border-color:var(--primary)">
              <strong style="font-size:13px">Práctica rápida</strong>
              <div>${esc(ex.prompt)}</div>
              ${ex.greekPrompt ? `<div class="greek-font text-primary" style="font-size:18px;font-weight:700">${esc(ex.greekPrompt)}</div>` : ''}
              <div style="display:flex;flex-direction:column;gap:6px">
                ${(ex.options || []).map((opt, idx) => {
                  const isPicked = chosen === idx;
                  const isRight = idx === ex.correctIndex;
                  let cls = '';
                  if (chosen !== undefined) {
                    if (isRight) cls = 'correct';
                    else if (isPicked) cls = 'wrong';
                  }
                  return `
                    <button type="button" class="exercise-option ${cls}" data-ex-id="${esc(ex.id)}" data-ex-opt="${idx}">
                      <span>${esc(opt)}</span>
                      ${chosen !== undefined && isRight ? `<span>${ICONS.check}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
              ${chosen !== undefined ? `
                <div style="font-size:12px;color:${chosen === ex.correctIndex ? 'var(--secondary)' : 'var(--error)'}">
                  ${esc(ex.reasonedFeedback)}
                </div>
              ` : ''}
            </div>
          ` : ''}
        </article>
      `;
    }).join('')}
  `;

  body.querySelector('#btnResetCourse')?.addEventListener('click', resetCourseAnswers);
  body.querySelectorAll('[data-course-mod]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ selectedCourseModule: Number(btn.getAttribute('data-course-mod')) }));
  });
  body.querySelectorAll('[data-course-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, ch, vs] = btn.getAttribute('data-course-jump').split('|');
      closeGrammarLibrary();
      jumpToBookVerse(bId, ch, vs);
    });
  });
  body.querySelectorAll('[data-course-rule]').forEach((btn) => {
    btn.addEventListener('click', () => openGrammarRule(btn.getAttribute('data-course-rule')));
  });
  body.querySelectorAll('[data-ex-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setCourseAnswer(btn.getAttribute('data-ex-id'), Number(btn.getAttribute('data-ex-opt')));
    });
  });
}

function renderGlossaryTab(body) {
  body.innerHTML = `
    <div class="scholar-card">
      <strong style="font-size:15px">Glosario de terminología gramatical</strong>
      <p class="muted" style="margin:0;font-size:12px">Equivalencias en español de los términos usados en morfología CCAT, STEPBible TAGNT/TEGMC y análisis sintáctico MACULA.</p>
    </div>
    ${TERMINOLOGY_ENTRIES.map((e) => `
      <article class="scholar-card compact">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
          <strong style="font-size:14px">${esc(e.spanishTerm)}</strong>
          <span class="tag-badge">${esc(e.category)}</span>
        </div>
        <div class="mono-font muted" style="font-size:11px">Inglés técnico: ${esc(e.englishTerm)}</div>
        <div style="font-size:13px">${esc(e.note)}</div>
      </article>
    `).join('')}
  `;
}
