import { esc, getBookAbbreviation, ICONS } from './utils.js';
import { state, setState, setOtEdition, loadHomeBrowseBook, jumpToBookVerse, getBookMeta } from './store.js';
import { renderOfflinePanel } from './ui-offline.js';

function getGroupIndexMap(books) {
  const map = new Map();
  let idx = 0;
  for (const b of books) {
    if (!map.has(b.group)) {
      map.set(b.group, idx++);
    }
  }
  return map;
}

export function renderHomeScreen(container) {
  const chosenBook = state.homeChosenBookId ? getBookMeta(state.homeChosenBookId) : null;
  const chosenChapterKey = state.homeChosenChapterKey;

  if (chosenBook && chosenChapterKey !== null) {
    renderVersesView(container, chosenBook, chosenChapterKey);
    return;
  }
  if (chosenBook) {
    renderChaptersView(container, chosenBook);
    return;
  }
  renderCatalogGridView(container);
}

function renderCatalogGridView(container) {
  const q = (state.homeFilterQuery || '').trim().toLowerCase();
  const filtered = q
    ? state.catalog.filter((b) =>
        b.nameEs.toLowerCase().includes(q) ||
        b.nameGreek.toLowerCase().includes(q) ||
        b.group.toLowerCase().includes(q) ||
        getBookAbbreviation(b.id, b.nameEs).toLowerCase().includes(q)
      )
    : state.catalog;

  const lxxBooks = filtered.filter((b) => b.testament === 'LXX');
  const ntBooks = filtered.filter((b) => b.testament === 'NT');
  const lxxGroupIdx = getGroupIndexMap(lxxBooks);
  const ntGroupIdx = getGroupIndexMap(ntBooks);

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:20px">
      <div class="fast-search-field">
        <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
        <input id="homeBookSearch" type="search" value="${esc(state.homeFilterQuery)}" placeholder="Buscar libro bíblico (ej. Génesis, Juan, Salmos)…" autocomplete="off" />
        ${state.homeFilterQuery ? `<button type="button" class="icon-clear-btn" id="homeBookClear" aria-label="Limpiar">${ICONS.close}</button>` : ''}
      </div>

      ${!state.catalog.length ? '<div class="scholar-card"><p class="muted">Cargando catálogo bíblico (66 libros)…</p></div>' : ''}

      ${lxxBooks.length ? `
        <div class="section-kicker">ESCRITURAS HEBREOARAMEAS</div>
        <div class="edition-switcher-row">
          <button type="button" class="edition-btn ${state.otTextEdition === 'LXX' ? 'active' : ''}" data-home-ot="LXX">
            Septuaginta LXX (Griego)
          </button>
          <button type="button" class="edition-btn ${state.otTextEdition === 'HEBREW' ? 'active' : ''}" data-home-ot="HEBREW">
            Hebreo Masorético (Interlineal)
          </button>
        </div>
        <div class="tile-grid">
          ${lxxBooks.map((b) => {
            const alt = (lxxGroupIdx.get(b.group) || 0) % 2 === 1;
            const sel = b.id === state.activeBookId;
            const abbr = getBookAbbreviation(b.id, b.nameEs);
            return `
              <button type="button" class="grid-tile ${sel ? 'selected' : (alt ? 'alt' : '')}" data-pick-book="${esc(b.id)}" title="${esc(b.nameEs)} · ${esc(b.nameGreek)}">
                ${esc(abbr)}
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${ntBooks.length ? `
        <div class="section-kicker" style="margin-top:12px">ESCRITURAS GRIEGAS CRISTIANAS</div>
        <div class="tile-grid">
          ${ntBooks.map((b) => {
            const alt = (ntGroupIdx.get(b.group) || 0) % 2 === 1;
            const sel = b.id === state.activeBookId;
            const abbr = getBookAbbreviation(b.id, b.nameEs);
            return `
              <button type="button" class="grid-tile ${sel ? 'selected' : (alt ? 'alt' : '')}" data-pick-book="${esc(b.id)}" title="${esc(b.nameEs)} · ${esc(b.nameGreek)}">
                ${esc(abbr)}
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${state.catalog.length && !lxxBooks.length && !ntBooks.length ? `
        <div class="scholar-card" style="align-items:center;text-align:center">
          <p class="muted" style="margin:0">Ningún libro coincide con «${esc(state.homeFilterQuery)}».</p>
          <button type="button" class="btn-outlined" id="homeBookClearBtn">Mostrar todos los libros</button>
        </div>
      ` : ''}

      <section data-offline-panel-root aria-label="Descarga y almacenamiento offline"></section>
    </div>
  `;

  renderOfflinePanel(container.querySelector('[data-offline-panel-root]'));

  const input = container.querySelector('#homeBookSearch');
  if (input) {
    input.addEventListener('input', (e) => {
      const pos = input.selectionStart;
      state.homeFilterQuery = e.target.value;
      renderCatalogGridView(container);
      const next = container.querySelector('#homeBookSearch');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });
  }
  container.querySelector('#homeBookClear')?.addEventListener('click', () => {
    setState({ homeFilterQuery: '' });
  });
  container.querySelector('#homeBookClearBtn')?.addEventListener('click', () => {
    setState({ homeFilterQuery: '' });
  });
  container.querySelectorAll('[data-home-ot]').forEach((btn) => {
    btn.addEventListener('click', () => setOtEdition(btn.getAttribute('data-home-ot')));
  });
  container.querySelectorAll('[data-pick-book]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bookId = btn.getAttribute('data-pick-book');
      state.homeChosenBookId = bookId;
      state.homeChosenChapterKey = null;
      loadHomeBrowseBook(bookId);
    });
  });
}

function renderChaptersView(container, book) {
  const expectedTestament = book.testament === 'LXX' && state.otTextEdition === 'HEBREW' ? 'HEB' : book.testament;
  const loadedMatches = state.homeBrowseBook && state.homeBrowseBook.id === book.id && state.homeBrowseBook.testament === expectedTestament;
  const chapterKeys = loadedMatches
    ? (state.homeBrowseBook.chapters || []).map((c) => c.c)
    : Array.from({ length: book.chaptersCount || 1 }, (_, i) => String(i + 1));

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:20px">
      <div class="drill-header">
        <button type="button" class="icon-btn" id="chBack" aria-label="Volver a libros">${ICONS.back}</button>
        <div class="drill-titles" style="flex:1">
          <h2>${esc(book.nameEs)}</h2>
          <p>${esc(book.nameGreek)} · ${chapterKeys.length} capítulos</p>
        </div>
      </div>

      ${book.testament === 'LXX' ? `
        <div class="edition-switcher-row">
          <button type="button" class="edition-btn ${state.otTextEdition === 'LXX' ? 'active' : ''}" data-home-ot="LXX">
            Septuaginta LXX (Griego)
          </button>
          <button type="button" class="edition-btn ${state.otTextEdition === 'HEBREW' ? 'active' : ''}" data-home-ot="HEBREW">
            Hebreo Masorético (Interlineal)
          </button>
        </div>
      ` : ''}

      <div class="section-kicker" style="font-size:12px;color:var(--text-secondary)">Elige un capítulo</div>
      ${state.homeLoadingBook && !loadedMatches ? '<div class="progress-bar"><div></div></div>' : ''}
      <div class="number-tile-grid">
        ${chapterKeys.map((ch) => {
          const sel = book.id === state.activeBookId && ch === state.activeChapterKey;
          return `
            <button type="button" class="grid-tile ${sel ? 'selected' : ''}" data-pick-ch="${esc(ch)}">
              ${ch === 'Prolog' ? 'Pról.' : esc(ch)}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  container.querySelector('#chBack')?.addEventListener('click', () => {
    setState({ homeChosenBookId: null, homeChosenChapterKey: null, homeBrowseBook: null });
  });
  container.querySelectorAll('[data-home-ot]').forEach((btn) => {
    btn.addEventListener('click', () => setOtEdition(btn.getAttribute('data-home-ot')));
  });
  container.querySelectorAll('[data-pick-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setState({ homeChosenChapterKey: btn.getAttribute('data-pick-ch') });
    });
  });
}

function renderVersesView(container, book, chapterKey) {
  const expectedTestament = book.testament === 'LXX' && state.otTextEdition === 'HEBREW' ? 'HEB' : book.testament;
  const loadedMatches = state.homeBrowseBook && state.homeBrowseBook.id === book.id && state.homeBrowseBook.testament === expectedTestament;
  const chObj = loadedMatches ? (state.homeBrowseBook.chapters || []).find((c) => c.c === chapterKey) : null;
  const verseKeys = (chObj?.vs || []).map((v) => v.v);
  const chDisplay = chapterKey === 'Prolog' ? 'Prólogo' : `Capítulo ${chapterKey}`;

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:20px">
      <div class="drill-header">
        <button type="button" class="icon-btn" id="vsBack" aria-label="Volver a capítulos">${ICONS.back}</button>
        <div class="drill-titles" style="flex:1">
          <h2>${esc(book.nameEs)} · ${esc(chDisplay)}</h2>
          <p>${esc(book.nameGreek)}${verseKeys.length ? ` · ${verseKeys.length} versículos` : ' · Cargando versículos…'}</p>
        </div>
      </div>

      ${state.homeLoadingBook && !loadedMatches ? '<div class="progress-bar"><div></div></div>' : ''}

      <div class="section-kicker" style="font-size:12px;color:var(--text-secondary)">Elige un versículo</div>

      ${verseKeys.length ? `
        <div class="number-tile-grid">
          ${verseKeys.map((v) => {
            const sel = book.id === state.activeBookId && chapterKey === state.activeChapterKey && v === state.activeVerseKey;
            return `
              <button type="button" class="grid-tile ${sel ? 'selected' : ''}" data-pick-vs="${esc(v)}">
                ${esc(v)}
              </button>
            `;
          }).join('')}
        </div>
      ` : (!state.homeLoadingBook ? `
        <div class="scholar-card">
          <p class="muted" style="margin:0">No se pudieron cargar los versículos de este capítulo.</p>
          <button type="button" class="btn-outlined" id="vsOpenCh1">Abrir capítulo en Interlineal</button>
        </div>
      ` : '')}
    </div>
  `;

  container.querySelector('#vsBack')?.addEventListener('click', () => {
    setState({ homeChosenChapterKey: null });
  });
  container.querySelector('#vsOpenCh1')?.addEventListener('click', () => {
    setState({ homeChosenBookId: null, homeChosenChapterKey: null });
    jumpToBookVerse(book.id, chapterKey, '1');
  });
  container.querySelectorAll('[data-pick-vs]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vKey = btn.getAttribute('data-pick-vs');
      state.homeChosenBookId = null;
      state.homeChosenChapterKey = null;
      jumpToBookVerse(book.id, chapterKey, vKey);
    });
  });
}
