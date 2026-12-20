/**
 * Utilidades compartidas (100 % locales, sin dependencias externas, seguras contra XSS)
 * para mostrar pronunciación (transliteración) y traducción al español junto a cada
 * palabra griega o hebrea, y para construir enlaces de ida y vuelta que preserven
 * exactamente el versículo de origen.
 */

const ANCIENT_SCRIPT_RE = /[\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]/;

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export function normalizeScriptToken(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0591-\u05C7]/g, '')
    .replace(/[׃־.,;:·!?()[\]«»"'`’‘]/g, '')
    .replace(/ς/g, 'σ')
    .toLowerCase()
    .trim();
}

export function cleanWordMeta(val) {
  const s = String(val || '').trim();
  if (!s || s.toLowerCase() === 'sin dato' || s === '—') return '';
  return s;
}

export function buildWordLookup(words = [], fallbackAnalyses = []) {
  const byExact = new Map();
  const byNormalized = new Map();

  const add = (word) => {
    if (!word) return;
    const form = String(word.greekForm || word.original || word.form || '').trim();
    if (!form || !ANCIENT_SCRIPT_RE.test(form)) return;
    const existingExact = byExact.get(form);
    const entry = {
      id: word.id || existingExact?.id || '',
      form,
      translit: cleanWordMeta(word.transliteration) || existingExact?.translit || '',
      gloss: cleanWordMeta(word.glossEs || word.gloss) || existingExact?.gloss || ''
    };
    if (!existingExact || (!existingExact.translit && entry.translit) || (!existingExact.gloss && entry.gloss)) {
      byExact.set(form, entry);
    }
    const norm = normalizeScriptToken(form);
    if (norm) {
      const existingNorm = byNormalized.get(norm);
      if (!existingNorm || (!existingNorm.translit && entry.translit) || (!existingNorm.gloss && entry.gloss)) {
        byNormalized.set(norm, entry);
      }
    }
    const normLemma = normalizeScriptToken(word.lemma);
    if (normLemma && !byNormalized.has(normLemma)) {
      byNormalized.set(normLemma, entry);
    }
  };

  for (const w of words || []) add(w);
  for (const a of fallbackAnalyses || []) add(a);
  return { byExact, byNormalized };
}

export function lookupSingleToken(rawToken, lookup) {
  if (!lookup) return null;
  const cleaned = String(rawToken || '').trim().replace(/^[.,;:·!?()[\]"'`’‘]+|[׃־.,;:·!?()[\]"'`’‘]+$/g, '');
  if (!cleaned || !ANCIENT_SCRIPT_RE.test(cleaned)) return null;
  if (lookup.byExact.has(cleaned)) return lookup.byExact.get(cleaned);
  const norm = normalizeScriptToken(cleaned);
  if (norm && lookup.byNormalized.has(norm)) return lookup.byNormalized.get(norm);
  return null;
}

export function matchPhraseEntries(phrase, lookup) {
  if (!lookup) return [];
  const rawTokens = String(phrase || '')
    .split(/[\s…]+|\.{2,}/)
    .map((t) => t.trim())
    .filter(Boolean);
  const matched = [];
  for (const tok of rawTokens) {
    const hit = lookupSingleToken(tok, lookup);
    if (hit) matched.push(hit);
  }
  return matched;
}

export function formatEntryHintHtml(entries) {
  if (!entries?.length) return '';
  const translit = entries.map((e) => e.translit).filter(Boolean).join(' ');
  const gloss = entries.map((e) => e.gloss).filter(Boolean).join(' ');
  const parts = [];
  if (translit) parts.push(`<em style="font-style:italic">${escapeHtml(translit)}</em>`);
  if (gloss) parts.push(`“${escapeHtml(gloss)}”`);
  if (!parts.length) return '';
  return ` <span class="muted" style="font-size:11px;font-family:var(--font-sans, sans-serif);font-weight:400">(${parts.join(' · ')})</span>`;
}

export function enrichQuotedText(text, lookup) {
  const raw = String(text ?? '');
  if (!raw || !lookup || !raw.includes('«')) return escapeHtml(raw);
  let out = '';
  let lastIndex = 0;
  const re = /«([^»]+)»/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    out += escapeHtml(raw.slice(lastIndex, m.index));
    const inner = m[1];
    const entries = matchPhraseEntries(inner, lookup);
    out += `«${escapeHtml(inner)}»${entries.length ? formatEntryHintHtml(entries) : ''}`;
    lastIndex = m.index + m[0].length;
  }
  out += escapeHtml(raw.slice(lastIndex));
  return out;
}

export function enrichSnippetText(snippet, lookup) {
  const raw = String(snippet ?? '').trim();
  if (!raw || !lookup) return '';
  const entries = matchPhraseEntries(raw, lookup);
  if (!entries.length) return '';
  const translit = entries.map((e) => e.translit).filter(Boolean).join(' ');
  const gloss = entries.map((e) => e.gloss).filter(Boolean).join(' · ');
  const parts = [];
  if (translit) parts.push(`<em style="font-style:italic">${escapeHtml(translit)}</em>`);
  if (gloss) parts.push(`“${escapeHtml(gloss)}”`);
  if (!parts.length) return '';
  return `<span class="muted" style="font-size:11px;font-family:var(--font-sans, sans-serif);font-weight:400">${parts.join(' — ')}</span>`;
}

export function collectQuotedWordEntries(texts, lookup) {
  if (!lookup) return [];
  const seen = new Set();
  const entries = [];
  const re = /«([^»]+)»/g;
  for (const t of texts || []) {
    const raw = String(t || '');
    let m;
    while ((m = re.exec(raw)) !== null) {
      for (const hit of matchPhraseEntries(m[1], lookup)) {
        const key = hit.id || `${hit.form}|${hit.translit}|${hit.gloss}`;
        if (!seen.has(key)) {
          seen.add(key);
          entries.push(hit);
        }
      }
    }
  }
  return entries;
}

export function renderWordPronGlossChips(entries, isHeb, { clickable = false } = {}) {
  if (!entries?.length) return '';
  return `
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0">
      ${entries.map((e) => {
        const fontCls = isHeb ? 'hebrew-font' : 'greek-font';
        const inner = `
          <span class="${fontCls}" style="font-size:14px;font-weight:700;color:var(--text-primary);direction:${isHeb ? 'rtl' : 'ltr'}">${escapeHtml(e.form)}</span>
          ${e.translit ? `<span class="muted" style="font-size:11px;font-style:italic">${escapeHtml(e.translit)}</span>` : ''}
          ${e.gloss ? `<span style="font-size:11px;font-weight:600;color:var(--primary)">“${escapeHtml(e.gloss)}”</span>` : ''}
        `;
        if (clickable && e.id) {
          return `<button type="button" class="pill-btn" data-word-id="${escapeHtml(e.id)}" style="gap:5px;padding:4px 9px;align-items:baseline" title="Tocar para abrir detalle de la palabra">${inner}</button>`;
        }
        return `<span class="pill-btn" style="gap:5px;padding:4px 9px;align-items:baseline;cursor:default">${inner}</span>`;
      }).join('')}
    </div>
  `;
}

export function formatMatchedWordsLine(matchedWords = [], isHeb = false) {
  if (!matchedWords?.length) return '';
  const fontCls = isHeb ? 'hebrew-font' : 'greek-font';
  return matchedWords
    .map((w) => {
      const form = w.form || w.original || '';
      const translit = cleanWordMeta(w.transliteration);
      const gloss = cleanWordMeta(w.gloss || w.glossEs);
      const extras = [];
      if (translit) extras.push(`<em style="font-style:italic">${escapeHtml(translit)}</em>`);
      if (gloss) extras.push(`“${escapeHtml(gloss)}”`);
      return `<span style="display:inline-flex;align-items:baseline;gap:4px;margin-right:8px;white-space:nowrap">` +
        `<strong class="${fontCls}" style="font-size:13.5px;color:var(--text-primary)">${escapeHtml(form)}</strong>` +
        `${extras.length ? `<span class="muted" style="font-size:11px;font-family:var(--font-sans, sans-serif)">(${extras.join(' · ')})</span>` : ''}` +
        `</span>`;
    })
    .join('');
}

/**
 * Construye una URL relativa hacia studio.html o calculators.html preservando el pasaje exacto.
 */
export function buildExtensionVerseUrl(basePath, {
  bookId,
  chapterKey = '1',
  verseKey = '1',
  edition = null,
  isHeb = false,
  mode = 'CORPUS',
  ntMode = 'HGIB',
  refLabel = ''
} = {}) {
  const params = new URLSearchParams();
  if (bookId) params.set('book', String(bookId));
  params.set('ch', String(chapterKey || '1'));
  params.set('v', String(verseKey || '1'));
  const resolvedEd = edition || (
    String(bookId || '').startsWith('lxx_')
      ? (isHeb ? 'HEBREW' : 'LXX')
      : (ntMode === 'HGIB' ? 'NT_HGIB' : 'NT_TAGNT')
  );
  params.set('ed', resolvedEd);
  if (ntMode) params.set('ntMode', ntMode);
  if (mode) params.set('mode', mode);
  if (refLabel) params.set('ref', refLabel);
  return `${basePath}?${params.toString()}`;
}

/**
 * Construye la URL de regreso hacia el lector principal (index.html) abriendo
 * directamente la pestaña Interlineal en el versículo exacto de origen.
 */
export function buildInterlinearReturnUrl(indexPath, {
  bookId,
  chapterKey = '1',
  verseKey = '1',
  edition = 'LXX',
  mode = 'CORPUS',
  ntMode = 'HGIB'
} = {}) {
  const params = new URLSearchParams();
  params.set('tab', 'interlinear');
  if (bookId) params.set('book', String(bookId));
  params.set('ch', String(chapterKey || '1'));
  params.set('v', String(verseKey || '1'));
  const otEd = edition === 'HEBREW' ? 'HEBREW' : 'LXX';
  params.set('otEd', otEd);
  if (edition === 'NT_HGIB') params.set('ntMode', 'HGIB');
  else if (ntMode) params.set('ntMode', ntMode);
  params.set('mode', mode === 'BATCH1' ? 'BATCH1' : 'CORPUS');
  return `${indexPath}?${params.toString()}`;
}

/**
 * Lee parámetros de versículo desde window.location.search de forma segura.
 */
export function readVerseParamsFromUrl() {
  if (typeof window === 'undefined' || !window.location?.search) return null;
  const params = new URLSearchParams(window.location.search);
  const book = params.get('book');
  const tab = params.get('tab');
  if (!book && !tab) return null;
  return {
    tab: tab || '',
    bookId: book || '',
    chapterKey: params.get('ch') || '1',
    verseKey: params.get('v') || '1',
    edition: params.get('ed') || '',
    otEd: params.get('otEd') || '',
    ntMode: params.get('ntMode') || '',
    mode: params.get('mode') || 'CORPUS',
    refLabel: params.get('ref') || ''
  };
}
