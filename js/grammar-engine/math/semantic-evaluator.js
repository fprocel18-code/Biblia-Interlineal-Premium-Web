import { clamp, round2, round4 } from './math-config.js';

/**
 * Evaluador semántico y léxico basado en datos documentados locales (TBESG, lemma_index,
 * concordancias y MACULA Louw-Nida).
 *
 * Implementa:
 *   PMI(x, y) = log2[ P(x, y) / (P(x) × P(y)) ]   (con suavizado add-k cuando hay conteos reales)
 *   P(sentido | construcción, contexto)           (solo si existen conteos documentados)
 *
 * Regla de honestidad estricta:
 * - NUNCA inventa frecuencias ni probabilidades cuando el corpus no está cargado.
 * - NUNCA confunde frecuencia con corrección gramatical.
 */

export function computeSmoothedPMI({
  countXY,
  countX,
  countY,
  totalTokens,
  smoothingK = 0.5
}) {
  if (
    !Number.isFinite(countXY) || countXY < 0 ||
    !Number.isFinite(countX) || countX < 0 ||
    !Number.isFinite(countY) || countY < 0 ||
    !Number.isFinite(totalTokens) || totalTokens <= 0
  ) {
    return { available: false, pmi: null, reason: 'Conteos de coocurrencia insuficientes o no disponibles.' };
  }
  const k = Math.max(0.01, Number(smoothingK) || 0.5);
  const pX = (countX + k) / (totalTokens + 2 * k);
  const pY = (countY + k) / (totalTokens + 2 * k);
  const pXY = (countXY + k) / (totalTokens + 4 * k);
  const pmi = Math.log2(pXY / (pX * pY));
  return {
    available: true,
    formula: 'PMI(x,y) = log2[P(x,y) / (P(x) × P(y))]',
    pmi: round4(pmi),
    smoothed: true,
    smoothingK: k,
    pX: round4(pX),
    pY: round4(pY),
    pXY: round4(pXY),
    normalizedScore: round2(clamp(50 + pmi * 10, 0, 100))
  };
}

export function computeConditionalSenseProbability({
  senseCountInConstruction,
  totalInConstruction,
  totalSenses = 2,
  smoothingAlpha = 0.5
}) {
  if (
    !Number.isFinite(senseCountInConstruction) || senseCountInConstruction < 0 ||
    !Number.isFinite(totalInConstruction) || totalInConstruction <= 0
  ) {
    return { available: false, probability: null, reason: 'Sin frecuencia documentada de sentido en esta construcción.' };
  }
  const alpha = Math.max(0.01, Number(smoothingAlpha) || 0.5);
  const denom = totalInConstruction + alpha * Math.max(1, totalSenses);
  const prob = (senseCountInConstruction + alpha) / denom;
  return {
    available: true,
    formula: 'P(sentido | construcción, contexto) = (c + α) / (N + α·K)',
    probability: round4(prob),
    smoothingAlpha: alpha,
    sampleSize: totalInConstruction
  };
}

/**
 * Busca datos reales del lema en TBESG y lemma_index (cuando el llamador los aporta).
 * Nunca falla si los índices no están cargados en memoria.
 */
export function lookupRealLexicalStats(token, { lexicon = null, lemmaIndex = null, language = 'greek' } = {}) {
  const strongs = String(token?.strongsId || '').trim().replace(/([GH])0+(\d+)/i, (_, p, n) => `${p.toUpperCase()}${Number(n)}`);
  const strongsPadded = strongs.replace(/^([GH])(\d+)$/, (_, p, n) => `${p}${n.padStart(4, '0')}`);

  let documentedDefinition = null;
  let documentedGloss = null;
  if (lexicon?.byStrongs) {
    const entry = lexicon.byStrongs[strongsPadded] || lexicon.byStrongs[strongs] || null;
    if (entry) {
      documentedGloss = entry.gl || null;
      documentedDefinition = entry.d ? String(entry.d).slice(0, 260) : null;
    }
  }

  let corpusFreq = null;
  if (Array.isArray(lemmaIndex)) {
    const hit = lemmaIndex.find((x) => {
      const xs = String(x.s || '').toUpperCase();
      return xs === strongs || xs === strongsPadded || (x.l && x.l === token?.lemma);
    });
    if (hit) {
      corpusFreq = {
        lemma: hit.l,
        strongs: hit.s,
        lxx: Number.isFinite(hit.lxx) ? hit.lxx : null,
        nt: Number.isFinite(hit.nt) ? hit.nt : null,
        bookCount: Array.isArray(hit.books) ? hit.books.length : null
      };
    }
  }

  return {
    language,
    strongs,
    documentedGloss,
    documentedDefinition,
    corpusFrequencyAvailable: Boolean(corpusFreq),
    corpusFreq
  };
}

/**
 * Evalúa la compatibilidad léxica y semántica L(H) en escala 0–100.
 * Distingue explícitamente: significado documentado, compatible, más frecuente (si existe corpus)
 * y mejor respaldado en el pasaje.
 */
export function evaluateSemanticScore({
  documented = true,
  constructionCompatibility = 0.72,
  pmiStats = null,
  conditionalSenseStats = null,
  corpusFreq = null,
  senseNote = ''
}) {
  const parts = [];
  let weightedSum = 0;
  let weightTotal = 0;

  // Significado documentado en diccionario/glosa
  const docScore = documented ? 0.85 : 0.45;
  weightedSum += 0.35 * docScore;
  weightTotal += 0.35;
  parts.push({ factor: 'documented_meaning', value: round4(docScore), weight: 0.35, source: documented ? 'LEXICO_LOCAL' : 'SIN_DATO_LEXICO' });

  // Compatibilidad con la construcción concreta
  const compVal = clamp(constructionCompatibility, 0, 1);
  weightedSum += 0.40 * compVal;
  weightTotal += 0.40;
  parts.push({ factor: 'construction_compatibility', value: round4(compVal), weight: 0.40, source: 'INFERENCIA_SEMANTICA' });

  // PMI real (solo si hay conteos reales)
  if (pmiStats?.available && Number.isFinite(pmiStats.normalizedScore)) {
    const pmiVal = clamp(pmiStats.normalizedScore / 100, 0, 1);
    weightedSum += 0.15 * pmiVal;
    weightTotal += 0.15;
    parts.push({ factor: 'pmi_cooccurrence', value: round4(pmiVal), weight: 0.15, source: 'CORPUS_REAL', rawPmi: pmiStats.pmi });
  } else {
    parts.push({ factor: 'pmi_cooccurrence', value: null, weight: 0, source: 'NO_DISPONIBLE' });
  }

  // Probabilidad condicional real (solo si hay conteos reales)
  if (conditionalSenseStats?.available && Number.isFinite(conditionalSenseStats.probability)) {
    const condVal = clamp(conditionalSenseStats.probability, 0, 1);
    weightedSum += 0.10 * condVal;
    weightTotal += 0.10;
    parts.push({ factor: 'conditional_sense_prob', value: round4(condVal), weight: 0.10, source: 'CORPUS_REAL', probability: conditionalSenseStats.probability });
  } else {
    parts.push({ factor: 'conditional_sense_prob', value: null, weight: 0, source: 'NO_DISPONIBLE' });
  }

  const coverage = round4(weightTotal);
  const score = weightTotal > 0 ? round2((weightedSum / weightTotal) * 100) : null;

  return {
    formula: 'L(H) = compatibilidad léxica y semántica normalizada (con PMI/condicional solo si existen frecuencias reales)',
    score,
    coverage,
    documented,
    corpusFrequencyAvailable: Boolean(corpusFreq),
    corpusFreq: corpusFreq || null,
    distinction: {
      documentedMeaning: documented ? 'Respaldado por glosa/diccionario local' : 'No verificado en diccionario local',
      compatibleMeaning: compVal >= 0.6 ? 'Compatible con la construcción concreta' : 'Compatibilidad parcial o tensa',
      mostFrequentMeaning: corpusFreq
        ? `Frecuencia documentada del lema: ${corpusFreq.nt !== null ? `NT=${corpusFreq.nt}` : ''}${corpusFreq.lxx !== null ? ` LXX=${corpusFreq.lxx}` : ''}`.trim()
        : 'Sin frecuencias de sentido desambiguado en corpus local (no se inventan).'
    },
    breakdown: parts,
    explanation: `L(H) = ${score}/100 (cobertura léxica ${round2(coverage * 100)}%${corpusFreq ? ', con conteo real de lema' : ', sin frecuencias de sentido inventadas'}).${senseNote ? ` ${senseNote}` : ''}`
  };
}
