/**
 * Calculadora 7: Comparador de semejanzas estructurales entre construcciones
 * (incluso cuando utilizan palabras completamente distintas).
 * Reutiliza `comparePatterns` de extensions/engine/pattern-comparison-engine.js
 * y añade análisis de orden POS, correspondencia morfológica y límites interpretativos.
 */
import { comparePatterns } from '../core/calculator-adapter.js';
import { createLayeredBlock } from '../core/layered-explanation.js';

export function compareStructuralSimilarity(matchA, matchB, { contextComparison = null } = {}) {
  const base = comparePatterns(matchA, matchB);
  if (!base.valid) return base;

  const wordsA = matchA.matchedWords || [];
  const wordsB = matchB.matchedWords || [];
  const lemmasA = new Set(wordsA.map((w) => w.lemma).filter(Boolean));
  const lemmasB = new Set(wordsB.map((w) => w.lemma).filter(Boolean));
  const sharedLemmas = [...lemmasA].filter((l) => lemmasB.has(l));
  const isCrossLexical = sharedLemmas.length === 0 && wordsA.length > 0 && wordsB.length > 0;

  // Coincidencia de longitud y orden de categorías gramaticales (POS)
  const posA = base.posOrderA || [];
  const posB = base.posOrderB || [];
  const minLen = Math.min(posA.length, posB.length);
  let posAlignedMatches = 0;
  for (let i = 0; i < minLen; i++) {
    if (posA[i] === posB[i]) posAlignedMatches++;
  }
  const maxLen = Math.max(posA.length, posB.length, 1);
  const posOrderRatio = Number((posAlignedMatches / maxLen).toFixed(2));

  const reasonsAgainstEquivalence = [
    ...base.differencesA.map((d) => `En ${base.refA}: ${d}`),
    ...base.differencesB.map((d) => `En ${base.refB}: ${d}`)
  ];
  if (!base.sameOrder) {
    reasonsAgainstEquivalence.push(`Difieren en el orden de categorías (${posA.join(' → ')} frente a ${posB.join(' → ')}).`);
  }
  if (isCrossLexical) {
    reasonsAgainstEquivalence.push('Emplean vocabulario completamente distinto (paralelo estructural trans-léxico); los lemas diferentes pueden cambiar el sentido pragmático.');
  }
  if (contextComparison?.structuralDifferences?.length) {
    reasonsAgainstEquivalence.push(...contextComparison.structuralDifferences);
  }

  return {
    calculatorId: 'calc_7_structural_similarity',
    ...base,
    isCrossLexical,
    sharedLemmas,
    posOrderMetric: {
      name: 'Alineación posicional de categorías (POS)',
      formula: 'posiciones_pos_coincidentes / longitud_maxima',
      aligned: posAlignedMatches,
      maxLen,
      ratio: posOrderRatio,
      warning: 'Métrica puramente formal: NO representa probabilidad de que una interpretación sea correcta.'
    },
    reasonsAgainstEquivalence,
    evidence: {
      patternIdA: matchA.patternId,
      patternIdB: matchB.patternId,
      matchClassA: matchA.matchClass,
      matchClassB: matchB.matchClass,
      dataSourceA: matchA.dataSource,
      dataSourceB: matchB.dataSource
    },
    explanation: createLayeredBlock({
      simple: `Comparamos «${base.structureA}» (${base.refA}) con «${base.structureB}» (${base.refB}). Comparten ${base.sharedFeatures.length} rasgo(s) de forma${isCrossLexical ? ' aunque usan palabras distintas' : ''}. Parecerse en la forma NO significa decir exactamente lo mismo.`,
      intermediate: `Índice Jaccard de rasgos: ${base.transparencyMetric.ratio} (${base.transparencyMetric.sharedCount}/${base.transparencyMetric.unionCount}). Alineación POS: ${posOrderRatio} (${posAlignedMatches}/${maxLen}). Diferencias relevantes: ${reasonsAgainstEquivalence.length}.`,
      technical: `Fórmulas explícitas: Jaccard=rasgos_compartidos/total_rasgos_unicos; POS=posiciones_pos_coincidentes/longitud_maxima. CrossLexical=${isCrossLexical}. Fuentes: ${matchA.dataSource || 'local'} vs. ${matchB.dataSource || 'local'}.`
    })
  };
}
