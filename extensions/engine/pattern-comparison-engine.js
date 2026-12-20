/**
 * Motor transparente de comparación de dos o más construcciones gramaticales.
 * No usa puntuaciones opacas ni equipara semejanza formal con identidad de significado.
 */
export function comparePatterns(patternResultA, patternResultB) {
  if (!patternResultA || !patternResultB) {
    return { valid: false, reason: 'Se requieren dos construcciones para comparar.' };
  }

  const setA = new Set(patternResultA.sharedFeatures || []);
  const setB = new Set(patternResultB.sharedFeatures || []);

  const shared = [...setA].filter((x) => setB.has(x));
  const onlyInA = [...setA].filter((x) => !setB.has(x));
  const onlyInB = [...setB].filter((x) => !setA.has(x));

  const posSeqA = (patternResultA.matchedWords || []).map((w) => w.pos);
  const posSeqB = (patternResultB.matchedWords || []).map((w) => w.pos);
  const sameOrder = posSeqA.join('|') === posSeqB.join('|');
  const sameLanguage = patternResultA.language === patternResultB.language;

  const unionSize = new Set([...setA, ...setB]).size;
  const featureOverlapRatio = unionSize > 0 ? Number((shared.length / unionSize).toFixed(2)) : 0;

  return {
    valid: true,
    sameLanguage,
    sameOrder,
    refA: patternResultA.ref,
    refB: patternResultB.ref,
    structureA: patternResultA.structureLabel,
    structureB: patternResultB.structureLabel,
    posOrderA: posSeqA,
    posOrderB: posSeqB,
    sharedFeatures: shared,
    onlyInA,
    onlyInB,
    differencesA: patternResultA.differences || [],
    differencesB: patternResultB.differences || [],
    transparencyMetric: {
      name: 'Índice Jaccard de rasgos compartidos',
      formula: 'rasgos_compartidos / total_rasgos_unicos',
      sharedCount: shared.length,
      unionCount: unionSize,
      ratio: featureOverlapRatio,
      warning: 'Métrica puramente estructural: NO mide equivalencia doctrinal ni identidad de significado.'
    },
    conclusionsPermitted: [
      `Ambas construcciones comparten ${shared.length} rasgo(s) estructural(es): ${shared.join(', ') || 'ninguno'}.`,
      sameOrder
        ? `Presentan el mismo orden superficial de categorías (${posSeqA.join(' → ')}).`
        : `Difieren en el orden superficial (${posSeqA.join(' → ')} frente a ${posSeqB.join(' → ')}).`
    ],
    conclusionsNotJustified: [
      'No se puede concluir que ambos pasajes compartan idéntico significado únicamente por su semejanza gramatical.',
      'No se debe ignorar el contexto inmediato, el género literario ni las diferencias léxicas.'
    ]
  };
}
