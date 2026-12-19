import { esc, ICONS, showToast } from './utils.js';
import {
  state,
  setState,
  getBookMeta,
  jumpToBookVerse,
  addStudyNote,
  updateStudyNote,
  deleteStudyNote,
  formatNotesBackupJson,
  parseNotesBackupJson,
  importNotesBackup
} from './store.js';
import { openNoteEditorDialog, openConfirmDialog } from './ui-dialogs.js';

function formatDateEs(ms) {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

function formatFileDateStamp() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export function renderNotesScreen(container) {
  const allNotes = state.studyNotes || [];
  const allTags = [...new Set(allNotes.flatMap((n) => n.tags || []))].sort((a, b) => a.localeCompare(b));
  const q = (state.notesSearchQuery || '').trim().toLowerCase();

  const filtered = allNotes.filter((n) => {
    if (state.notesSelectedTag && !(n.tags || []).includes(state.notesSelectedTag)) return false;
    if (!q) return true;
    return (
      (n.title || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q) ||
      (n.verseRef || '').toLowerCase().includes(q) ||
      (n.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:84px">
      <div class="scholar-card compact">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <strong style="font-size:15px">Notas de estudio locales (${allNotes.length})</strong>
            <div class="muted" style="font-size:12px">Guardadas en este dispositivo · compatibles con respaldo JSON de Android</div>
          </div>
          <div class="flow-row">
            <button type="button" class="btn-outlined" id="btnExportNotes" style="min-height:36px;padding:6px 10px" ${allNotes.length ? '' : 'disabled'}>
              ${ICONS.download}<span>Exportar</span>
            </button>
            <button type="button" class="btn-outlined" id="btnImportNotes" style="min-height:36px;padding:6px 10px">
              ${ICONS.upload}<span>Importar</span>
            </button>
            <input id="notesFileInput" type="file" accept=".json,application/json" hidden />
          </div>
        </div>
      </div>

      <div class="fast-search-field">
        <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
        <input id="notesSearchInput" type="search" value="${esc(state.notesSearchQuery)}" placeholder="Buscar en notas por título, pasaje o etiqueta…" autocomplete="off" />
        ${state.notesSearchQuery ? `<button type="button" class="icon-clear-btn" id="notesClearBtn">${ICONS.close}</button>` : ''}
      </div>

      ${allTags.length ? `
        <div class="flow-row">
          <button type="button" class="toggle-chip ${!state.notesSelectedTag ? 'active' : ''}" data-note-tag="">Todas</button>
          ${allTags.map((t) => `
            <button type="button" class="toggle-chip ${state.notesSelectedTag === t ? 'active' : ''}" data-note-tag="${esc(t)}">#${esc(t)}</button>
          `).join('')}
        </div>
      ` : ''}

      ${filtered.length ? filtered.map((note) => {
        const meta = getBookMeta(note.bookId);
        return `
          <article class="scholar-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div style="flex:1;min-width:0">
                <strong style="font-size:16px">${esc(note.title)}</strong>
                <div class="muted" style="font-size:12px">
                  ${esc(meta?.nameEs || note.bookId)}${note.verseRef ? ` · ${esc(note.verseRef)}` : ''} · ${esc(formatDateEs(note.updatedAtMillis))}
                </div>
              </div>
              <div style="display:flex;gap:2px">
                <button type="button" class="icon-btn" data-edit-note="${esc(note.id)}" aria-label="Editar nota">${ICONS.edit}</button>
                <button type="button" class="icon-btn text-error" data-del-note="${esc(note.id)}" aria-label="Eliminar nota">${ICONS.del}</button>
              </div>
            </div>
            <div style="font-size:13px;line-height:20px;white-space:pre-line">${esc(note.content)}</div>
            ${(note.tags || []).length ? `
              <div class="flow-row">
                ${note.tags.map((t) => `<span class="tag-badge">#${esc(t)}</span>`).join('')}
              </div>
            ` : ''}
            ${note.verseRef ? `
              <div>
                <button type="button" class="pill-btn" data-note-jump="${esc(note.bookId)}|${esc(note.verseRef)}">Ir al pasaje en Interlineal</button>
              </div>
            ` : ''}
          </article>
        `;
      }).join('') : `
        <div class="scholar-card" style="align-items:center;text-align:center;padding:24px 16px">
          <strong style="font-size:15px">${allNotes.length ? 'Ninguna nota coincide con el filtro' : 'Aún no tienes notas de estudio'}</strong>
          <p class="muted" style="margin:0;font-size:13px">Usa el botón + para guardar análisis gramaticales, variantes textuales o notas de exégesis.</p>
          <button type="button" class="btn-primary" id="btnNewNoteEmpty">Crear primera nota</button>
        </div>
      `}

      <button type="button" class="fab-btn" id="btnFabNewNote" aria-label="Nueva nota de estudio">${ICONS.add}</button>
    </div>
  `;

  const searchInput = container.querySelector('#notesSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const pos = searchInput.selectionStart;
      state.notesSearchQuery = e.target.value;
      renderNotesScreen(container);
      const next = container.querySelector('#notesSearchInput');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });
  }
  container.querySelector('#notesClearBtn')?.addEventListener('click', () => setState({ notesSearchQuery: '' }));
  container.querySelectorAll('[data-note-tag]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ notesSelectedTag: btn.getAttribute('data-note-tag') || null }));
  });

  const openNew = () => {
    openNoteEditorDialog({
      catalog: state.catalog,
      initialNote: { bookId: state.activeBookId, verseRef: `${state.activeChapterKey}:${state.activeVerseKey}` },
      onSave: (payload) => {
        addStudyNote(payload);
        showToast('Nota creada');
      }
    });
  };
  container.querySelector('#btnFabNewNote')?.addEventListener('click', openNew);
  container.querySelector('#btnNewNoteEmpty')?.addEventListener('click', openNew);

  container.querySelectorAll('[data-edit-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = allNotes.find((x) => x.id === btn.getAttribute('data-edit-note'));
      if (!n) return;
      openNoteEditorDialog({
        catalog: state.catalog,
        initialNote: n,
        onSave: (payload) => {
          updateStudyNote(n.id, payload);
          showToast('Nota actualizada');
        }
      });
    });
  });

  container.querySelectorAll('[data-del-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = allNotes.find((x) => x.id === btn.getAttribute('data-del-note'));
      if (!n) return;
      openConfirmDialog({
        title: 'Eliminar nota',
        message: `¿Deseas eliminar «${n.title}»? Esta acción no se puede deshacer.`,
        confirmLabel: 'Eliminar',
        danger: true,
        onConfirm: () => {
          deleteStudyNote(n.id);
          showToast('Nota eliminada');
        }
      });
    });
  });

  container.querySelectorAll('[data-note-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, vRef] = btn.getAttribute('data-note-jump').split('|');
      const m = /(Prolog|\d+):([0-9]+[a-z]?)/.exec(vRef || '');
      jumpToBookVerse(bId || 'lxx_gen', m ? m[1] : '1', m ? m[2] : '1');
    });
  });

  container.querySelector('#btnExportNotes')?.addEventListener('click', async () => {
    const json = formatNotesBackupJson();
    const fileName = `notas_biblia_interlineal_${formatFileDateStamp()}.json`;
    const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
    const capPlugins = window.Capacitor?.Plugins;

    if (isNative && capPlugins?.Filesystem && capPlugins?.Share) {
      try {
        const writeResult = await capPlugins.Filesystem.writeFile({
          path: fileName,
          data: json,
          directory: 'CACHE',
          encoding: 'utf8'
        });
        await capPlugins.Share.share({
          title: fileName,
          text: `Copia de seguridad de notas (${allNotes.length})`,
          url: writeResult.uri,
          dialogTitle: 'Exportar respaldo de notas'
        });
        showToast(`Copia de seguridad lista (${allNotes.length} notas)`);
      } catch (err) {
        const msg = String(err?.message || '').toLowerCase();
        if (!msg.includes('cancel')) {
          showToast('No se pudo exportar el respaldo en Android');
        }
      }
      return;
    }

    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Copia de seguridad guardada (${allNotes.length} notas)`);
  });

  const fileInput = container.querySelector('#notesFileInput');
  container.querySelector('#btnImportNotes')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseNotesBackupJson(text);
      if (!allNotes.length) {
        const res = importNotesBackup(parsed, 'MERGE');
        showToast(`Respaldo cargado: ${res.importedCount} notas restauradas`);
      } else {
        openConfirmDialog({
          title: 'Importar respaldo de notas',
          message: `Se detectaron ${parsed.length} nota(s) en el archivo. ¿Deseas combinarlas con tus ${allNotes.length} notas actuales o reemplazarlas?`,
          confirmLabel: 'Combinar',
          secondaryLabel: 'Reemplazar todo',
          onConfirm: () => {
            const res = importNotesBackup(parsed, 'MERGE');
            showToast(`Notas combinadas (${res.totalAfterImport} en total)`);
          },
          onSecondary: () => {
            const res = importNotesBackup(parsed, 'REPLACE');
            showToast(`Notas reemplazadas (${res.totalAfterImport} restauradas)`);
          }
        });
      }
    } catch (err) {
      showToast(err.message || 'No se pudo leer el archivo JSON');
    } finally {
      fileInput.value = '';
    }
  });
}
