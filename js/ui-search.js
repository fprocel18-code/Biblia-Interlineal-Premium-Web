import { esc, formatIntEs, ICONS } from './utils.js';
import {
  state,
  setState,
  getBookMeta,
  setOtEdition,
  loadBookById,
  jumpToBookVerse,
  retryStrongsLoad,
  ensureSearchIndexesLoaded
} from './store.js';
import {
  stripGreekDiacritics,
  decodeCcatMorphToSpanish,
  resolveWordGloss,
  cleanPrimaryTbesgGloss
} from './ccat-parser.js';
import { stripHebrewMarks, decodeHebrewMorphToSpanish } from './hebrew-morph.js';
import { searchStrong, formatStrongEntrySpanish, getGreekMaps } from './strongs-repo.js';
import { openBookPickerDialog } from './ui-dialogs.js';

let strongResults = [];
let strongSearchSeq = 0;

function computeGlobalGreekHits(query) {
  const list = state.lemmaIndex || [];
  const qNorm = stripGreekDiacritics(query);
  const qUpper = query.toUpperCase();
  const { greekStrongGlosses } = getGreekMaps();
  const hits = [];
  for (const entry of list) {
    const matchLemma = stripGreekDiacritics(entry.l).includes(qNorm);
    const matchStrongs = entry.s && entry.s.toUpperCase().includes(qUpper);
    if (matchLemma || matchStrongs) {
      const cleanS = String(entry.s || '').replace(/[A-Za-z]+$/, '');
      const tEntry = state.tbesgAll?.byStrongs?.[entry.s] || state.tbesgAll?.byStrongs?.[cleanS];
      const strongEs = greekStrongGlosses[entry.s] || greekStrongGlosses[cleanS];
      const gloss = strongEs || (tEntry?.gl ? cleanPrimaryTbesgGloss(tEntry.gl) : 'sin dato');
      hits.push({ entry, gloss, total: (entry.lxx || 0) + (entry.nt || 0) });
      if (hits.length >= 50) break;
    }
  }
  return hits;
}

function computeGlobalHebrewHits(query) {
  const list = state.hebrewLemmaIndex || [];
  const qHebNorm = stripHebrewMarks(query);
  const qUpper = query.toUpperCase();
  const qLower = query.toLowerCase();
  const hits = [];
  for (const entry of list) {
    const matchHeb = (qHebNorm && stripHebrewMarks(entry.c).includes(qHebNorm)) || (entry.f || '').includes(query);
    const matchTranslit = (entry.t || '').toLowerCase().includes(qLower);
    const matchStrongs = entry.s && entry.s.toUpperCase().includes(qUpper);
    const matchGloss = (entry.g || '').toLowerCase().includes(qLower);
    if (matchHeb || matchTranslit || matchStrongs || matchGloss) {
      hits.push(entry);
      if (hits.length >= 50) break;
    }
  }
  return hits;
}

function computeBookHits(query) {
  const book = state.activeBook;
  if (!book) return [];
  const isHebrewBook = book.testament === 'HEB';
  const isHgibNt = book.testament === 'NT' && (book.source || '').toLowerCase().includes('hgib');
  const qNorm = stripGreekDiacritics(query);
  const qHebNorm = stripHebrewMarks(query);
  const qUpper = query.toUpperCase();
  const qLower = query.toLowerCase();
  const { greekStrongGlosses, greekLemmaToStrongs } = getGreekMaps();
  const matches = [];

  for (const ch of book.chapters || []) {
    for (const vs of ch.vs || []) {
      for (const w of vs.w || []) {
        let hit = false;
        if (state.bookSearchMode === 'LEMMA') {
          if (isHebrewBook) {
            hit = (qHebNorm && stripHebrewMarks(w.l).includes(qHebNorm)) ||
              (w.t || '').toLowerCase().includes(qLower) ||
              (w.s || '').toUpperCase().includes(qUpper) ||
              (w.g || '').toLowerCase().includes(qLower);
          } else {
            hit = stripGreekDiacritics(w.l).includes(qNorm) ||
              (w.s || '').toUpperCase().includes(qUpper);
          }
        } else if (state.bookSearchMode === 'FORM') {
          if (isHebrewBook) {
            hit = (qHebNorm && stripHebrewMarks(w.f).includes(qHebNorm)) ||
              (w.t || '').toLowerCase().includes(qLower) ||
              (w.g || '').toLowerCase().includes(qLower);
          } else {
            hit = stripGreekDiacritics(w.f).includes(qNorm) ||
              (w.t || '').toLowerCase().includes(qLower);
          }
        } else {
          const decoded = (isHebrewBook ? decodeHebrewMorphToSpanish(w.m) : decodeCcatMorphToSpanish(w.m, isHgibNt)).toLowerCase();
          hit = (w.m || '').toUpperCase().includes(qUpper) || decoded.includes(qLower);
        }
        if (hit) {
          let glossDisplay;
          if (isHebrewBook || isHgibNt) {
            glossDisplay = w.g || 'sin dato';
          } else {
            const strongId = w.s || state.tbesgAll?.lemmaToStrongs?.[w.l] || greekLemmaToStrongs?.[w.l] || '';
            const cleanS = strongId.replace(/[A-Za-z]+$/, '');
            const tEntry = state.tbesgAll?.byStrongs?.[strongId] || state.tbesgAll?.byStrongs?.[cleanS];
            const [g] = resolveWordGloss(w, tEntry, state.ntGlossMap, strongId, greekStrongGlosses, state.ntLxxBridge);
            glossDisplay = g;
          }
          matches.push({
            chapterKey: ch.c,
            verseKey: vs.v,
            gr: vs.gr,
            sp: vs.sp,
            matchedForm: w.f,
            matchedLemma: w.l,
            matchedMorph: w.m,
            verseText: (vs.w || []).map((x) => x.f).join(' '),
            glossDisplay,
            isHebrew: isHebrewBook,
            isHgibNt
          });
          if (matches.length >= 80) return matches;
        }
      }
    }
  }
  return matches;
}

export function renderSearchScreen(container) {
  ensureSearchIndexesLoaded();

  const bookMetaMap = new Map(state.catalog.map((b) => [b.id, b]));
  const activeBookMeta = getBookMeta(state.activeBookId);
  const q = (state.searchQuery || '').trim();

  let placeholder = 'Buscar palabra griega o código Strong (ej. λόγος, G3056, ἀγάπη)…';
  if (state.searchScope === 'GLOBAL' && state.globalCorpusLang === 'HEBREW') {
    placeholder = 'Buscar palabra hebrea, transliteración, glosa o Strong (ej. ברא, H1254, Dios)…';
  } else if (state.searchScope === 'BOOK') {
    if (state.bookSearchMode === 'MORPH') {
      placeholder = 'Buscar morfología (ej. N2, V-AAI, aoristo, dativo, Qal)…';
    } else if (state.activeBook?.testament === 'HEB') {
      placeholder = 'Buscar hebreo, transliteración o glosa en este libro…';
    } else {
      placeholder = 'Buscar lema, forma o Strong en el libro activo…';
    }
  } else if (state.searchScope === 'STRONG') {
    placeholder = 'Buscar en Diccionario Strong Griego y Hebreo (ej. G26, H430, pacto, amor)…';
  }

  let resultsHtml = '';
  if (q.length < 2) {
    resultsHtml = `
      <div class="scholar-card">
        <strong style="font-size:14px">Búsqueda lingüística y concordancias</strong>
        <p class="muted" style="margin:0;font-size:13px">
          ${state.searchScope === 'GLOBAL'
            ? 'Escribe al menos 2 caracteres para buscar en toda la Biblia (66 libros en Griego LXX+NT o 39 libros en Hebreo AT).'
            : state.searchScope === 'BOOK'
            ? `Escribe al menos 2 caracteres para buscar dentro de ${esc(activeBookMeta?.nameEs || state.activeBookId)} por lema, forma flexionada o código morfológico.`
            : 'Consulta al instante los diccionarios Strong Griego y Hebreo completos en español (código G/H, lema o palabra clave).'
          }
        </p>
      </div>
    `;
  } else if (state.searchScope === 'GLOBAL') {
    if (state.globalCorpusLang === 'GREEK') {
      if (!state.lemmaIndex) {
        resultsHtml = `<div class="scholar-card"><div class="progress-bar"><div></div></div><p class="muted" style="margin:0">Cargando índice global de lemas griegos (13.042 entradas)…</p></div>`;
      } else {
        const hits = computeGlobalGreekHits(q);
        resultsHtml = hits.length ? hits.map(({ entry, gloss, total }) => `
          <article class="scholar-card compact">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
              <div>
                <span class="greek-font" style="font-size:18px;font-weight:700">${esc(entry.l)}</span>
                ${entry.s ? `<span class="mono-font text-primary" style="font-size:12px;margin-left:6px">${esc(entry.s)}</span>` : ''}
              </div>
              <span class="mono-font muted" style="font-size:12px">${formatIntEs(total)} apariciones (LXX: ${formatIntEs(entry.lxx)} · NT: ${formatIntEs(entry.nt)})</span>
            </div>
            <div style="font-size:13px">Glosa: <strong>${esc(gloss)}</strong></div>
            <div class="flow-row">
              ${(entry.books || []).slice(0, 12).map((bId) => {
                const meta = bookMetaMap.get(bId);
                return `<button type="button" class="pill-btn ${meta?.testament === 'NT' ? 'nt-accent' : ''}" data-search-book-jump="${esc(bId)}">${esc(meta?.nameEs || bId)}</button>`;
              }).join('')}
              ${(entry.books || []).length > 12 ? `<span class="muted" style="font-size:11px">+${entry.books.length - 12} libros más</span>` : ''}
            </div>
          </article>
        `).join('') : `<div class="scholar-card"><p class="muted" style="margin:0">Sin coincidencias griegas para «${esc(q)}».</p></div>`;
      }
    } else {
      if (!state.hebrewLemmaIndex) {
        resultsHtml = `<div class="scholar-card"><div class="progress-bar"><div></div></div><p class="muted" style="margin:0">Cargando índice global de lemas hebreos (39 libros AT)…</p></div>`;
      } else {
        const hits = computeGlobalHebrewHits(q);
        resultsHtml = hits.length ? hits.map((entry) => `
          <article class="scholar-card compact">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
              <div>
                <span class="hebrew-font" style="font-size:20px;font-weight:700">${esc(entry.f)}</span>
                ${entry.t ? `<span class="muted" style="font-size:12px;font-style:italic;margin-left:6px">${esc(entry.t)}</span>` : ''}
                ${entry.s ? `<span class="mono-font text-primary" style="font-size:12px;margin-left:6px">${esc(entry.s)}</span>` : ''}
              </div>
              <span class="mono-font muted" style="font-size:12px">${formatIntEs(entry.cnt)} apariciones AT</span>
            </div>
            ${entry.g ? `<div style="font-size:13px">Glosa: <strong>${esc(entry.g)}</strong></div>` : ''}
            <div class="flow-row">
              ${(entry.books || []).slice(0, 12).map((bId) => {
                const meta = bookMetaMap.get(bId);
                return `<button type="button" class="pill-btn" data-search-heb-jump="${esc(bId)}">${esc(meta?.nameEs || bId)}</button>`;
              }).join('')}
            </div>
          </article>
        `).join('') : `<div class="scholar-card"><p class="muted" style="margin:0">Sin coincidencias hebreas para «${esc(q)}».</p></div>`;
      }
    }
  } else if (state.searchScope === 'BOOK') {
    const hits = computeBookHits(q);
    resultsHtml = hits.length ? hits.map((h) => `
      <button type="button" class="scholar-card compact" style="text-align:left;cursor:pointer;width:100%" data-book-hit="${esc(state.activeBookId)}|${esc(h.chapterKey)}|${esc(h.verseKey)}">
        <div style="display:flex;justify-content:space-between;width:100%;align-items:baseline;gap:8px">
          <strong class="text-primary">${esc(activeBookMeta?.nameEs || state.activeBookId)} ${esc(h.sp || `${h.chapterKey}:${h.verseKey}`)}</strong>
          <span class="mono-font muted" style="font-size:11px">${esc(h.matchedMorph)}</span>
        </div>
        <div style="font-size:13px">
          <span class="${h.isHebrew ? 'hebrew-font' : 'greek-font'}" style="font-size:16px;font-weight:700">${esc(h.matchedForm)}</span>
          <span class="muted"> · Lema: ${esc(h.matchedLemma)} · «${esc(h.glossDisplay)}»</span>
        </div>
        <div class="${h.isHebrew ? 'hebrew-font' : 'greek-font'} muted" style="font-size:13px;line-height:20px">${esc(h.verseText)}</div>
      </button>
    `).join('') : `<div class="scholar-card"><p class="muted" style="margin:0">Sin coincidencias en ${esc(activeBookMeta?.nameEs || state.activeBookId)} para «${esc(q)}».</p></div>`;
  } else {
    // STRONG scope
    if (state.openStrongsStatus.isDownloading) {
      resultsHtml = `<div class="scholar-card"><div class="progress-bar"><div></div></div><p class="muted" style="margin:0">Indexando diccionarios Strong Griego y Hebreo…</p></div>`;
    } else if (state.openStrongsStatus.error) {
      resultsHtml = `<div class="scholar-card"><p class="text-error" style="margin:0">${esc(state.openStrongsStatus.error)}</p><button type="button" class="btn-outlined" id="srRetryStrong">Reintentar</button></div>`;
    } else {
      resultsHtml = strongResults.length ? strongResults.map((e) => {
        const isHeb = e.testament === 'H';
        return `
          <article class="scholar-card compact">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
              <div>
                <span class="mono-font text-primary" style="font-weight:700">${esc(e.code)}</span>
                <span class="${isHeb ? 'hebrew-font' : 'greek-font'}" style="font-size:18px;font-weight:700;margin-left:8px">${esc(e.lemma)}</span>
                ${e.translit ? `<span class="muted" style="font-size:12px;font-style:italic;margin-left:6px">${esc(e.translit)}</span>` : ''}
              </div>
              <span class="tag-badge">${isHeb ? 'Hebreo' : 'Griego'}</span>
            </div>
            <div style="font-size:12px;line-height:18px;white-space:pre-line">${esc(formatStrongEntrySpanish(e))}</div>
          </article>
        `;
      }).join('') : `<div class="scholar-card"><p class="muted" style="margin:0">Sin entradas Strong para «${esc(q)}».</p></div>`;
    }
  }

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:24px">
      <div class="fast-search-field">
        <span style="color:var(--text-secondary);display:inline-flex">${ICONS.search}</span>
        <input id="searchMainInput" type="search" value="${esc(state.searchQuery)}" placeholder="${esc(placeholder)}" autocomplete="off" />
        ${state.searchQuery ? `<button type="button" class="icon-clear-btn" id="searchClearBtn" aria-label="Limpiar">${ICONS.close}</button>` : ''}
      </div>

      <div class="segmented-tabs" style="width:100%">
        <button type="button" class="segmented-tab ${state.searchScope === 'GLOBAL' ? 'active' : ''}" data-sr-scope="GLOBAL" style="flex:1">Biblia (66)</button>
        <button type="button" class="segmented-tab ${state.searchScope === 'BOOK' ? 'active' : ''}" data-sr-scope="BOOK" style="flex:1">En libro</button>
        <button type="button" class="segmented-tab ${state.searchScope === 'STRONG' ? 'active' : ''}" data-sr-scope="STRONG" style="flex:1">Strong</button>
      </div>

      ${state.searchScope === 'GLOBAL' ? `
        <div class="flow-row">
          <button type="button" class="toggle-chip ${state.globalCorpusLang === 'GREEK' ? 'active' : ''}" data-sr-lang="GREEK">Griego (LXX + NT · 66)</button>
          <button type="button" class="toggle-chip ${state.globalCorpusLang === 'HEBREW' ? 'active' : ''}" data-sr-lang="HEBREW">Hebreo AT (39)</button>
        </div>
      ` : ''}

      ${state.searchScope === 'BOOK' ? `
        <div class="scholar-card compact">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="selector-btn" id="srPickBook">
              <span>Libro: ${esc(activeBookMeta?.nameEs || state.activeBookId)}</span>
              ${ICONS.dropdown}
            </button>
            ${activeBookMeta?.testament === 'LXX' ? `
              <div class="flow-row">
                <button type="button" class="control-chip ${state.otTextEdition === 'LXX' ? 'active-primary' : ''}" data-sr-ot="LXX">LXX Griego</button>
                <button type="button" class="control-chip ${state.otTextEdition === 'HEBREW' ? 'active-primary' : ''}" data-sr-ot="HEBREW">Hebreo</button>
              </div>
            ` : ''}
          </div>
          <div class="flow-row">
            <button type="button" class="toggle-chip ${state.bookSearchMode === 'LEMMA' ? 'active' : ''}" data-sr-mode="LEMMA">Por lema</button>
            <button type="button" class="toggle-chip ${state.bookSearchMode === 'FORM' ? 'active' : ''}" data-sr-mode="FORM">Por forma</button>
            <button type="button" class="toggle-chip ${state.bookSearchMode === 'MORPH' ? 'active' : ''}" data-sr-mode="MORPH">Morfología</button>
          </div>
        </div>
      ` : ''}

      ${resultsHtml}
    </div>
  `;

  const input = container.querySelector('#searchMainInput');
  if (input) {
    input.addEventListener('input', async (e) => {
      const pos = input.selectionStart;
      state.searchQuery = e.target.value;
      if (state.searchScope === 'STRONG') {
        const mySeq = ++strongSearchSeq;
        strongResults = await searchStrong(state.searchQuery, 50);
        if (mySeq !== strongSearchSeq) return;
      }
      renderSearchScreen(container);
      const next = container.querySelector('#searchMainInput');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });
  }

  container.querySelector('#searchClearBtn')?.addEventListener('click', () => {
    strongResults = [];
    setState({ searchQuery: '' });
  });

  container.querySelectorAll('[data-sr-scope]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextScope = btn.getAttribute('data-sr-scope');
      state.searchScope = nextScope;
      if (nextScope === 'STRONG' && state.searchQuery.trim().length >= 2) {
        strongResults = await searchStrong(state.searchQuery, 50);
      }
      setState({});
    });
  });

  container.querySelectorAll('[data-sr-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ globalCorpusLang: btn.getAttribute('data-sr-lang') }));
  });

  container.querySelectorAll('[data-sr-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setState({ bookSearchMode: btn.getAttribute('data-sr-mode') }));
  });

  container.querySelectorAll('[data-sr-ot]').forEach((btn) => {
    btn.addEventListener('click', () => setOtEdition(btn.getAttribute('data-sr-ot')));
  });

  container.querySelector('#srPickBook')?.addEventListener('click', () => {
    openBookPickerDialog({
      books: state.catalog,
      selectedBookId: state.activeBookId,
      onSelect: (bId, chKey) => loadBookById(bId, { chapterKey: chKey, verseKey: '1' })
    });
  });

  container.querySelector('#srRetryStrong')?.addEventListener('click', retryStrongsLoad);

  container.querySelectorAll('[data-search-book-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bId = btn.getAttribute('data-search-book-jump');
      state.searchScope = 'BOOK';
      state.bookSearchMode = 'LEMMA';
      state.searchQuery = q;
      if (bId.startsWith('lxx_') && state.otTextEdition === 'HEBREW') state.otTextEdition = 'LXX';
      loadBookById(bId);
      setState({});
    });
  });

  container.querySelectorAll('[data-search-heb-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bId = btn.getAttribute('data-search-heb-jump');
      state.searchScope = 'BOOK';
      state.bookSearchMode = 'LEMMA';
      state.otTextEdition = 'HEBREW';
      state.searchQuery = q;
      loadBookById(bId);
      setState({});
    });
  });

  container.querySelectorAll('[data-book-hit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [bId, ch, vs] = btn.getAttribute('data-book-hit').split('|');
      jumpToBookVerse(bId, ch, vs);
    });
  });
}
