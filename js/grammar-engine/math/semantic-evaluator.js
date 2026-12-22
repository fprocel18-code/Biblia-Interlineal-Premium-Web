import { clamp, normalizeMinMax, round4 } from './math-config.js';

/**
 * Evaluador léxico-semántico normalizado al intervalo [0, 1] basado en datos locales
 * (TBESG, lemma_index, concordancias y MACULA Louw-Nida cuando estén disponibles).
 *
 * Implementa:
 *   PMI(x, y) = log2[ P(x, y) / (P(x) × P(y)) ]   (suavizado add-k solo con conteos reales)
 *   P(sentido | construcción, contexto)           (solo con conteos reales documentados)
 *   L(H) = Σ(aj · wj · xj) / Σ(aj · wj) ∈ [0, 1]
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
    return { available: false, pmi: null, normalizedValue: null, reason: 'Conteos de coocurrencia insuficientes o no disponibles.' };
  }
  const k = Math.max(0.01, Number(smoothingK) || 0.5);
  const pX = (countX + k) / (totalTokens + 2 * k);
  const pY = (countY + k) / (totalTokens + 2 * k);
  const pXY = (countXY + k) / (totalTokens + 4 * k);
  const pmi = Math.log2(pXY / (pX * pY));
  const normalizedValue = normalizeMinMax(pmi, -5, 5, 0.5);
  return {
    available: true,
    formula: 'PMI(x,y) = log2[P(x,y) / (P(x) × P(y))]',
    pmi: round4(pmi),
    smoothed: true,
    smoothingK: k,
    pX: round4(pX),
    pY: round4(pY),
    pXY: round4(pXY),
    normalizedValue: round4(normalizedValue)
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
    probability: round4(clamp(prob, 0, 1)),
    smoothingAlpha: alpha,
    sampleSize: totalInConstruction
  };
}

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

export function evaluateSemanticScore({
  documented = null,
  constructionCompatibility = null,
  pmiStats = null,
  conditionalSenseStats = null,
  corpusFreq = null,
  senseNote = ''
}) {
  const parts = [];
  let weightedSum = 0;
  let weightTotal = 0;

  if (documented !== null && documented !== undefined) {
    const docScore = documented ? 0.85 : 0.45;
    weightedSum += 0.35 * docScore;
    weightTotal += 0.35;
    parts.push({ factor: 'documented_meaning', available: 1, value: round4(docScore), weight: 0.35, source: documented ? 'LEXICO_LOCAL' : 'SIN_DATO_LEXICO' });
  } else {
    parts.push({ factor: 'documented_meaning', available: 0, value: null, weight: 0, source: 'NO_DISPONIBLE' });
  }

  if (constructionCompatibility !== null && constructionCompatibility !== undefined && Number.isFinite(Number(constructionCompatibility))) {
    const compVal = clamp(Number(constructionCompatibility), 0, 1);
    weightedSum += 0.40 * compVal;
    weightTotal += 0.40;
    parts.push({ factor: 'construction_compatibility', available: 1, value: round4(compVal), weight: 0.40, source: 'INFERENCIA_SEMANTICA' });
  } else {
    parts.push({ factor: 'construction_compatibility', available: 0, value: null, weight: 0, source: 'NO_DISPONIBLE' });
  }

  if (pmiStats?.available && Number.isFinite(pmiStats.normalizedValue)) {
    const pmiVal = clamp(pmiStats.normalizedValue, 0, 1);
    weightedSum += 0.15 * pmiVal;
    weightTotal += 0.15;
    parts.push({ factor: 'pmi_cooccurrence', available: 1, value: round4(pmiVal), weight: 0.15, source: 'CORPUS_REAL', rawPmi: pmiStats.pmi });
  } else {
    parts.push({ factor: 'pmi_cooccurrence', available: 0, value: null, weight: 0, source: 'NO_DISPONIBLE' });
  }

  if (conditionalSenseStats?.available && Number.isFinite(conditionalSenseStats.probability)) {
    const condVal = clamp(conditionalSenseStats.probability, 0, 1);
    weightedSum += 0.10 * condVal;
    weightTotal += 0.10;
    parts.push({ factor: 'conditional_sense_prob', available: 1, value: round4(condVal), weight: 0.10, source: 'CORPUS_REAL', probability: conditionalSenseStats.probability });
  } else {
    parts.push({ factor: 'conditional_sense_prob', available: 0, value: null, weight: 0, source: 'NO_DISPONIBLE' });
  }

  const coverage = round4(clamp(weightTotal, 0, 1));
  const available = weightTotal > 0;
  const score = available ? round4(clamp(weightedSum / weightTotal, 0, 1)) : null;

  return {
    formula: 'L(H) = Σ(aj × wj × xj) / Σ(aj × wj)',
    available,
    score,
    coverage,
    documented: Boolean(documented),
    corpusFrequencyAvailable: Boolean(corpusFreq),
    corpusFreq: corpusFreq || null,
    distinction: {
      documentedMeaning: documented ? 'Respaldado por glosa o diccionario local' : 'No verificado en diccionario local',
      compatibleMeaning: constructionCompatibility !== null && Number(constructionCompatibility) >= 0.6
        ? 'Compatible con la construcción concreta'
        : (constructionCompatibility === null ? 'Compatibilidad léxica pendiente' : 'Compatibilidad parcial'),
      mostFrequentMeaning: corpusFreq
        ? `Frecuencia documentada del lema: ${corpusFreq.nt !== null ? `NT=${corpusFreq.nt}` : ''}${corpusFreq.lxx !== null ? ` LXX=${corpusFreq.lxx}` : ''}`.trim()
        : 'Sin frecuencias de sentido desambiguado en el corpus local.'
    },
    breakdown: parts,
    explanation: available
      ? `L = ${score} [0,1] (cobertura léxica ${round4(coverage)}).${senseNote ? ` ${senseNote}` : ''}`
      : 'L no evaluable: faltan datos léxico-semánticos verificables.'
  };
}
