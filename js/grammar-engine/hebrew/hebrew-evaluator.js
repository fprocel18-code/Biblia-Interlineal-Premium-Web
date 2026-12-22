import { clamp, round4 } from '../math/math-config.js';

/**
 * Evaluador especializado e independiente para Hebreo Bíblico (AT / Texto Masorético).
 * No traslada categorías de casos ni reglas propias del griego koiné.
 * Evalúa:
 * - Raíz trilítera y posibles excepciones (raíces débiles / bilíteras / duplicadas).
 * - Binyan (tronco verbal).
 * - Estado absoluto y constructo.
 * - Prefijos y sufijos pronominales.
 * - Conjugaciones y valor aspectual/temporal.
 * - Indicios de paralelismo poético dentro del versículo.
 */

const WEAK_HEBREW_LETTERS = new Set(['א', 'ה', 'ו', 'י', 'נ']);

export function analyzeHebrewRootProfile(token) {
  const raw = String(token?.consonantalLemma || '').replace(/[^\u05D0-\u05EA]/g, '');
  if (!raw) {
    return {
      available: false,
      consonants: '',
      letterCount: 0,
      isTriliteral: false,
      possibleException: null
    };
  }
  const len = raw.length;
  const isTriliteral = len === 3;
  let possibleException = null;
  if (len === 2) {
    possibleException = 'Base consonántica de dos letras (posible raíz hueca, geminada o con consonante débil asimilada).';
  } else if (len > 3) {
    possibleException = 'Forma con más de tres consonantes (posible raíz cuadrilítera, prefijo o sufijo adherido).';
  } else if ([...raw].some((ch) => WEAK_HEBREW_LETTERS.has(ch))) {
    possibleException = 'Contiene consonante débil o gutural que puede producir alternancias vocálicas o asimilación.';
  }

  return {
    available: true,
    consonants: raw,
    letterCount: len,
    isTriliteral,
    possibleException
  };
}

export function detectHebrewPoeticParallelism(clauses = [], tokens = []) {
  if (!Array.isArray(clauses) || clauses.length < 2) {
    return { detected: false, pairs: [] };
  }
  const pairs = [];
  for (let i = 0; i < clauses.length - 1; i++) {
    const c1 = clauses[i];
    const c2 = clauses[i + 1];
    const t1 = tokens.filter((t) => c1.wordIds.includes(t.id) && t.pos !== 'conjunction' && t.pos !== 'dir_obj_marker');
    const t2 = tokens.filter((t) => c2.wordIds.includes(t.id) && t.pos !== 'conjunction' && t.pos !== 'dir_obj_marker');
    if (t1.length >= 2 && t2.length >= 2) {
      const ratio = Math.min(t1.length, t2.length) / Math.max(t1.length, t2.length);
      const pos1 = t1.map((t) => t.pos).join(',');
      const pos2 = t2.map((t) => t.pos).join(',');
      const sameStartPos = t1[0].pos === t2[0].pos;
      if (ratio >= 0.6 && (pos1 === pos2 || sameStartPos)) {
        pairs.push({
          firstClauseId: c1.id,
          secondClauseId: c2.id,
          structuralSimilarity: round4(clamp(ratio, 0, 1)),
          note: 'Las cláusulas contiguas presentan una simetría estructural compatible con paralelismo poético o enfático hebreo.'
        });
      }
    }
  }
  return { detected: pairs.length > 0, pairs };
}

export function evaluateHebrewConstructChain(chainTokens = [], contextScore = 0.65) {
  if (!Array.isArray(chainTokens) || chainTokens.length < 2) {
    return { available: false, candidates: [] };
  }
  const hasVocalization = chainTokens.every((t) => Boolean(t.features?.hasVocalization));
  const lastToken = chainTokens[chainTokens.length - 1];
  const lastIsDefinite = Boolean(lastToken?.isDefinite || lastToken?.hasArticlePrefix || lastToken?.suffixPronoun);
  const stateFactor = hasVocalization ? 0.88 : 0.64;
  const ctx = clamp(contextScore, 0, 1);

  const candidates = [
    {
      id: 'possession_relation',
      label: 'relación de pertenencia o vínculo',
      score: round4(clamp(0.35 * stateFactor + 0.35 * (lastIsDefinite ? 0.84 : 0.74) + 0.30 * ctx, 0, 1))
    },
    {
      id: 'attribute_origin',
      label: 'cualidad, material u origen',
      score: round4(clamp(0.35 * stateFactor + 0.35 * 0.72 + 0.30 * ctx, 0, 1))
    }
  ].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  return {
    available: true,
    length: chainTokens.length,
    hasVocalization,
    chainDefinitenessHint: lastIsDefinite,
    candidates
  };
}
