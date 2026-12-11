import { esc, formatIntEs, ICONS, showToast } from './utils.js';
import { loadBook } from './data-loader.js';
import { state } from './store.js';

let dialogCleanup = null;

export function closeDialog() {
  const overlay = document.getElementById('dialogOverlay');
  const panel = document.getElementById('dialogPanel');
  if (dialogCleanup) {
    dialogCleanup();
    dialogCleanup = null;
  }
  if (overlay) overlay.hidden = true;
  if (panel) {
    panel.innerHTML = '';
    panel.classList.remove('wide');
  }
}

function showDialogHtml(html, { wide = false } = {}) {
  closeDialog();
  const overlay = document.getElementById('dialogOverlay');
  const panel = document.getElementById('dialogPanel');
  if (!overlay || !panel) return null;
  if (wide) panel.classList.add('wide');
  panel.innerHTML = html;
  overlay.hidden = false;
  return panel;
}

export function openBookPickerDialog({ books, selectedBookId, onSelect }) {
  let query = '';
  let scope = 'ALL'; // 'ALL' | 'LXX' | 'NT'
  let chosenBook = null;
  let loadedBook = null;
  let loading = false;

  const panel = showDialogHtml(`<div id="bookPickerRoot" class="dialog-scroll"></div>`);
  if (!panel) return;
  const root = panel.querySelector('#bookPickerRoot');

  function render() {
    if (chosenBook) {
      const chs = loadedBook?.chapters?.length
        ? loadedBook.chapters.map((c) => c.c)
        : Array.from({ length: chosenBook.chaptersCount || 1 }, (_, i) => String(i + 1));

      root.innerHTML = `
        <div class="drill-header">
          <button type="button" class="icon-btn" id="bpBack" aria-label="Volver a libros">${ICONS.back}</button>
          <div class="drill-titles" style="flex:1">
            <h2 style="font-size:17px">${esc(chosenBook.nameEs)} · Capítulo</h2>
            <p>${esc(chosenBook.nameGreek)}</p>
          </div>
          <button type="button" class="icon-btn" id="bpClose" aria-label="Cerrar">${ICONS.close}</button>
        </div>
        ${loading ? '<div class="progress-bar"><div></div></div>' : ''}
        <div class="number-tile-grid" style="margin-top:4px">
          ${chs.map((c) => `
            <button type="button" class="grid-tile" data-ch="${esc(c)}">${c === 'Prolog' ? 'Pról.' : esc(c)}</button>
          `).join('')}
        </div>
      `;

      root.querySelector('#bpBack')?.addEventListener('click', () => {
        chosenBook = null;
        loadedBook = null;
        render();
      });
      root.querySelector('#bpClose')?.addEventListener('click', closeDialog);
      root.querySelectorAll('[data-ch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ch = btn.getAttribute('data-ch');
          const bId = chosenBook.id;
          closeDialog();
          onSelect(bId, ch);
        });
      });
      return;
    }

    const q = query.trim().toLowerCase();
    const scoped = books.filter((b) => {
      if (scope === 'LXX' && b.testament !== 'LXX') return false;
      if (scope === 'NT' && b.testament !== 'NT') return false;
      if (!q) return true;
      return (
        b.nameEs.toLowerCase().includes(q) ||
        b.nameGreek.toLowerCase().includes(q) ||
        b.group.toLowerCase().includes(q)
      );
    });

    const grouped = [];
    const byGroup = new Map();
    for (const b of scoped) {
      if (!byGroup.has(b.group)) {
        const list = [];
        byGroup.set(b.group, list);
        grouped.push([b.group, list]);
      }
      byGroup.get(b.group).push(b);
    }

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:17px">Seleccionar libro</strong>
        <button type="button" class="icon-btn" id="bpClose" aria-label="Cerrar">${ICONS.close}</button>
      </div>
      <div class="fast-search-field">
        <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
        <input id="bpSearchInput" type="search" value="${esc(query)}" placeholder="Buscar libro (ej. Génesis, Salmos, Juan)…" autocomplete="off" />
        ${query ? `<button type="button" class="icon-clear-btn" id="bpClear">${ICONS.close}</button>` : ''}
      </div>
      <div class="segmented-tabs" style="width:100%">
        <button type="button" class="segmented-tab ${scope === 'ALL' ? 'active' : ''}" data-scope="ALL" style="flex:1">Todos</button>
        <button type="button" class="segmented-tab ${scope === 'LXX' ? 'active' : ''}" data-scope="LXX" style="flex:1">AT (39)</button>
        <button type="button" class="segmented-tab ${scope === 'NT' ? 'active' : ''}" data-scope="NT" style="flex:1">NT (27)</button>
      </div>
      <div class="dialog-scroll" style="max-height:54vh">
        ${grouped.length ? grouped.map(([group, list]) => `
          <div style="font-size:11px;font-weight:700;color:var(--primary);padding:6px 2px 2px">${esc(group)}</div>
          ${list.map((b) => {
            const sel = b.id === selectedBookId;
            return `
              <button type="button" class="exercise-option ${sel ? 'correct' : ''}" data-book="${esc(b.id)}" style="background:${sel ? 'var(--primary-container)' : 'var(--surface-variant)'};border-color:${sel ? 'var(--primary)' : 'var(--border)'}">
                <div style="display:flex;flex-direction:column;gap:2px">
                  <span style="font-weight:700;font-size:14px">${esc(b.nameEs)}</span>
                  <span class="greek-font muted" style="font-size:12px">${esc(b.nameGreek)} · ${b.chaptersCount} cap.</span>
                </div>
                <span class="mono-font" style="font-size:11px;color:${b.testament === 'NT' ? 'var(--tertiary)' : 'var(--primary)'}">${esc(b.testament)}</span>
              </button>
            `;
          }).join('')}
        `).join('') : '<p class="muted" style="text-align:center;padding:16px">No se encontraron libros.</p>'}
      </div>
    `;

    root.querySelector('#bpClose')?.addEventListener('click', closeDialog);
    const input = root.querySelector('#bpSearchInput');
    if (input) {
      input.addEventListener('input', (e) => {
        query = e.target.value;
        const pos = input.selectionStart;
        render();
        const nextInput = root.querySelector('#bpSearchInput');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch {}
        }
      });
    }
    root.querySelector('#bpClear')?.addEventListener('click', () => {
      query = '';
      render();
    });
    root.querySelectorAll('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        scope = btn.getAttribute('data-scope');
        render();
      });
    });
    root.querySelectorAll('[data-book]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const bId = btn.getAttribute('data-book');
        chosenBook = books.find((b) => b.id === bId);
        if (!chosenBook) return;
        loading = true;
        render();
        try {
          loadedBook = await loadBook(chosenBook.id, state.ntTextFilterMode, state.otTextEdition);
        } catch {
          loadedBook = null;
        }
        loading = false;
        if (chosenBook) render();
      });
    });
  }

  render();
}

export function openNumberPickerDialog({ title, subtitle = '', items, selectedItem, labelFormatter, onSelect }) {
  const panel = showDialogHtml(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div>
        <strong style="font-size:17px">${esc(title)}</strong>
        ${subtitle ? `<div class="muted" style="font-size:12px">${esc(subtitle)}</div>` : ''}
      </div>
      <button type="button" class="icon-btn" id="npClose" aria-label="Cerrar">${ICONS.close}</button>
    </div>
    <div class="dialog-scroll">
      <div class="number-tile-grid">
        ${items.map((item) => {
          const sel = item === selectedItem;
          const label = labelFormatter ? labelFormatter(item) : item;
          return `<button type="button" class="grid-tile ${sel ? 'selected' : ''}" data-item="${esc(item)}">${esc(label)}</button>`;
        }).join('')}
      </div>
    </div>
  `);
  if (!panel) return;
  panel.querySelector('#npClose')?.addEventListener('click', closeDialog);
  panel.querySelectorAll('[data-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-item');
      closeDialog();
      onSelect(val);
    });
  });
}

export function openFullConcordanceDialog({ report, onJumpToPassage }) {
  if (!report) return;
  let filter = 'ALL'; // 'ALL' | 'OT' | 'NT'
  let bookFilterId = null;

  const panel = showDialogHtml(`<div id="fullConcRoot" class="dialog-scroll"></div>`, { wide: true });
  if (!panel) return;
  const root = panel.querySelector('#fullConcRoot');

  function render() {
    const total = report.otVerseCount + report.ntVerseCount;
    const bookChips = (report.bookCounts || []).filter(([meta]) => {
      if (filter === 'OT') return meta.testament !== 'NT';
      if (filter === 'NT') return meta.testament === 'NT';
      return true;
    });
    const refs = (report.references || []).filter((r) => {
      if (filter === 'OT' && r.testament === 'NT') return false;
      if (filter === 'NT' && r.testament !== 'NT') return false;
      if (bookFilterId && r.bookId !== bookFilterId) return false;
      return true;
    });

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div>
          <strong style="font-size:16px">Concordancia completa · ${esc(report.queryLabel)}</strong>
          <div class="muted" style="font-size:12px">${formatIntEs(total)} versículos en toda la Biblia (AT: ${formatIntEs(report.otVerseCount)} · NT: ${formatIntEs(report.ntVerseCount)})</div>
        </div>
        <button type="button" class="icon-btn" id="fcClose" aria-label="Cerrar">${ICONS.close}</button>
      </div>
      <div class="flow-row">
        <button type="button" class="toggle-chip ${filter === 'ALL' ? 'active' : ''}" data-fc-filter="ALL">Todos (${formatIntEs(total)})</button>
        ${report.otVerseCount > 0 ? `<button type="button" class="toggle-chip ${filter === 'OT' ? 'active' : ''}" data-fc-filter="OT">AT (${formatIntEs(report.otVerseCount)})</button>` : ''}
        ${report.ntVerseCount > 0 ? `<button type="button" class="toggle-chip ${filter === 'NT' ? 'active' : ''}" data-fc-filter="NT">NT (${formatIntEs(report.ntVerseCount)})</button>` : ''}
      </div>
      ${bookChips.length ? `
        <div class="flow-row" style="max-height:110px;overflow-y:auto">
          <button type="button" class="pill-btn ${!bookFilterId ? 'active' : ''}" data-fc-book="">Todos los libros</button>
          ${bookChips.map(([meta, cnt]) => `
            <button type="button" class="pill-btn ${bookFilterId === meta.id ? 'active' : ''}" data-fc-book="${esc(meta.id)}">${esc(meta.nameEs)} (${cnt})</button>
          `).join('')}
        </div>
      ` : ''}
      <div class="muted" style="font-size:11px">Mostrando ${Math.min(refs.length, 300)} de ${formatIntEs(refs.length)} referencias filtradas (toca cualquiera para ir al pasaje):</div>
      <div class="dialog-scroll" style="max-height:48vh">
        <div class="flow-row">
          ${refs.slice(0, 300).map((r) => `
            <button type="button" class="pill-btn ${r.testament === 'NT' ? 'nt-accent' : ''}" data-fc-jump="${esc(r.bookId)}|${esc(r.chapterKey)}|${esc(r.verseKey)}">
              ${esc(r.bookNameEs)} ${esc(r.refDisplay)}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    root.querySelector('#fcClose')?.addEventListener('click', closeDialog);
    root.querySelectorAll('[data-fc-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filter = btn.getAttribute('data-fc-filter');
        bookFilterId = null;
        render();
      });
    });
    root.querySelectorAll('[data-fc-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-fc-book');
        bookFilterId = val || null;
        render();
      });
    });
    root.querySelectorAll('[data-fc-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [bId, ch, vs] = btn.getAttribute('data-fc-jump').split('|');
        closeDialog();
        onJumpToPassage(bId, ch, vs);
      });
    });
  }

  render();
}

export function openNoteEditorDialog({ catalog, initialNote = null, onSave }) {
  const isEditing = Boolean(initialNote && initialNote.id);
  let title = initialNote?.title || '';
  let bookId = initialNote?.bookId || 'lxx_gen';
  let verseRef = initialNote?.verseRef || '';
  let tagsRaw = (initialNote?.tags || []).join(', ');
  let content = initialNote?.content || '';

  const panel = showDialogHtml(`
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <strong style="font-size:17px">${isEditing ? 'Editar nota de estudio' : 'Nueva nota de estudio'}</strong>
      <button type="button" class="icon-btn" id="neClose" aria-label="Cerrar">${ICONS.close}</button>
    </div>
    <div class="dialog-scroll">
      <label style="font-size:12px;font-weight:600">Título</label>
      <input id="neTitle" class="form-field" type="text" value="${esc(title)}" placeholder="Ej. Uso anártro de θεός en Jn 1:1" />
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div>
          <label style="font-size:12px;font-weight:600">Libro</label>
          <select id="neBook" class="form-field">
            ${(catalog || []).map((b) => `<option value="${esc(b.id)}" ${b.id === bookId ? 'selected' : ''}>${esc(b.nameEs)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:600">Pasaje / versículo</label>
          <input id="neRef" class="form-field" type="text" value="${esc(verseRef)}" placeholder="Ej. Jn 1:1 o Gn 1:1" />
        </div>
      </div>
      <label style="font-size:12px;font-weight:600">Etiquetas (separadas por coma)</label>
      <input id="neTags" class="form-field" type="text" value="${esc(tagsRaw)}" placeholder="sintaxis, lxx, exégesis" />
      <label style="font-size:12px;font-weight:600">Contenido de la nota</label>
      <textarea id="neContent" class="form-field" rows="5" placeholder="Anota tus observaciones gramaticales, variantes textuales o paralelos...">${esc(content)}</textarea>
      <p id="neError" class="text-error" style="font-size:12px;margin:0" hidden></p>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:4px">
      <button type="button" class="btn-outlined" id="neCancel">Cancelar</button>
      <button type="button" class="btn-primary" id="neSave">${isEditing ? 'Guardar cambios' : 'Crear nota'}</button>
    </div>
  `);
  if (!panel) return;

  panel.querySelector('#neClose')?.addEventListener('click', closeDialog);
  panel.querySelector('#neCancel')?.addEventListener('click', closeDialog);
  panel.querySelector('#neSave')?.addEventListener('click', () => {
    const nextTitle = panel.querySelector('#neTitle').value.trim();
    const nextBookId = panel.querySelector('#neBook').value;
    const nextRef = panel.querySelector('#neRef').value.trim();
    const nextTags = panel.querySelector('#neTags').value;
    const nextContent = panel.querySelector('#neContent').value.trim();
    const errEl = panel.querySelector('#neError');
    if (!nextTitle || !nextContent) {
      errEl.textContent = 'Completa el título y el contenido de la nota.';
      errEl.hidden = false;
      return;
    }
    try {
      onSave({
        id: initialNote?.id || '',
        title: nextTitle,
        bookId: nextBookId,
        verseRef: nextRef,
        tags: nextTags,
        content: nextContent
      });
      closeDialog();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });
}

export function openConfirmDialog({ title, message, confirmLabel = 'Confirmar', danger = false, secondaryLabel = null, onConfirm, onSecondary = null }) {
  const panel = showDialogHtml(`
    <strong style="font-size:17px">${esc(title)}</strong>
    <p style="margin:0;font-size:13px;color:var(--text-secondary)">${esc(message)}</p>
    <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:6px">
      <button type="button" class="btn-outlined" id="cfCancel">Cancelar</button>
      ${secondaryLabel ? `<button type="button" class="btn-outlined" id="cfSecondary">${esc(secondaryLabel)}</button>` : ''}
      <button type="button" class="btn-primary" id="cfConfirm" style="${danger ? 'background:var(--error)' : ''}">${esc(confirmLabel)}</button>
    </div>
  `);
  if (!panel) return;
  panel.querySelector('#cfCancel')?.addEventListener('click', closeDialog);
  panel.querySelector('#cfSecondary')?.addEventListener('click', () => {
    closeDialog();
    onSecondary?.();
  });
  panel.querySelector('#cfConfirm')?.addEventListener('click', () => {
    closeDialog();
    onConfirm?.();
  });
}

export function copyTextWithToast(text, label = 'Copiado') {
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(`${label}: ${text}`),
      () => showToast(text)
    );
  } else {
    showToast(text);
  }
}
