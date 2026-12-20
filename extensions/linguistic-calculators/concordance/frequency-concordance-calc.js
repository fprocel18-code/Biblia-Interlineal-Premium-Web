/**
 * Calculadora 6: Frecuencia y concordancia lingüística real.
 * Reutiliza los shards locales de concordancia (`data/concordance_greek/shard_*.json`
 * y `data/concordance_hebrew/shard_*.json`) y los helpers de `linguistic-statistics.js`
 * sin duplicar corpus ni inventar cifras.
 */
import {
  normalizeStrongCode,
  getConcordanceShardPath,
  computeWordAndLemmaStats,
  computeMorphDistribution,
  computeConstructionDistribution
} from '../core/calculator-adapter.js';

/**
 * Decodifica las referencias compactas (`bookIdx|chapter|verse[|sp]`) de un shard real.
 */
export function buildConcordanceReport({
  strongCode,
  lemmaLabel = '',
  language = 'greek',
  shardData = {},
  catalog = [],
  filterBookId = 'all',
  filterTestament = 'all',
  maxReferences = 100
}) {
  const canon = normalizeStrongCode(strongCode);
  const shardPath = getConcordanceShardPath(canon, language);
  const lookupKey = canon || String(lemmaLabel || '').trim();
  const rawRefs = lookupKey ? (shardData?.[lookupKey] || []) : [];

  const allRefs = [];
  const byBook = {};
  const byChapter = {};
  const byTestament = { LXX: 0, HEB: 0, NT: 0 };

  for (const compact of rawRefs) {
    const parts = String(compact).split('|');
    if (parts.length < 3) continue;
    const bIdx = parseInt(parts[0], 10);
    const meta = catalog[bIdx];
    if (!meta) continue;
    const ch = String(parts[1]);
    const vs = String(parts[2]);
    const sp = parts[3] ? String(parts[3]) : null;
    const testament = meta.testament === 'NT' ? 'NT' : (language === 'hebrew' ? 'HEB' : 'LXX');

    if (filterBookId !== 'all' && meta.id !== filterBookId) continue;
    if (filterTestament !== 'all' && testament !== filterTestament) continue;

    allRefs.push({
      bookId: meta.id,
      bookNameEs: meta.nameEs,
      testament,
      chapterKey: ch,
      verseKey: vs,
      ref: `${meta.nameEs} ${sp || `${ch}:${vs}`}`
    });

    byBook[meta.nameEs] = (byBook[meta.nameEs] || 0) + 1;
    const chKey = `${meta.nameEs} ${ch}`;
    byChapter[chKey] = (byChapter[chKey] || 0) + 1;
    byTestament[testament] = (byTestament[testament] || 0) + 1;
  }

  const sortDesc = (obj) => Object.entries(obj)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key, count]) => ({ key, count }));

  return {
    calculatorId: 'calc_6_frequency_concordance',
    language,
    query: lookupKey || 'sin clave',
    shardSource: `data/${shardPath}`,
    filters: { bookId: filterBookId, testament: filterTestament },
    totalVersesInShard: rawRefs.length,
    filteredVerseCount: allRefs.length,
    byTestament,
    distributionByBook: sortDesc(byBook),
    distributionByChapter: sortDesc(byChapter).slice(0, 30),
    references: allRefs.slice(0, maxReferences),
    warning: 'La frecuencia cuenta versículos registrados en el shard local; NO equivale a validez doctrinal ni determina por sí sola el sentido de un pasaje difícil.',
    limitations: rawRefs.length === 0
      ? ['No se encontraron referencias para esa clave en el shard local seleccionado.']
      : ['El índice de concordancia registra apariciones por versículo (una entrada por versículo aunque la palabra se repita dentro del mismo).']
  };
}

/**
 * Reutiliza las estadísticas reales del módulo existente sobre libros cargados en memoria.
 */
export function buildCorpusStatsBundle(books = [], language = 'greek', topN = 15) {
  return {
    lex: computeWordAndLemmaStats(books, language, topN),
    morph: computeMorphDistribution(books, language),
    constructions: computeConstructionDistribution(books, language)
  };
}
