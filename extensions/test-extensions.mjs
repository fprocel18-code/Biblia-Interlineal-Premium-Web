/**
 * Suite integral de pruebas y verificación de integridad para /extensions/.
 * Ejecutar con: node extensions/test-extensions.mjs
 *
 * Verifica:
 *  - Motores de búsqueda de patrones (Griego LXX/NT y Hebreo MT reales)
 *  - Comparador estructural transparente
 *  - Informe neutral de 5 capas (A–E)
 *  - Comparador contextual (vecinos y lemas compartidos)
 *  - Estudio guiado en 3 niveles (invarianza de hallazgos)
 *  - Cadena determinística de evidencias
 *  - Explorador de reglas de solo lectura (54 reglas JSON + KB)
 *  - Estadísticas reales del corpus
 *  - Recursos pedagógicos independientes (sin casos griegos en hebreo)
 *  - Generador determinístico de práctica + persistencia local simulada
 *  - Reproducibilidad byte a byte (sin Math.random)
 *  - Auditoría estática offline (cero URLs externas / APIs / IA)
 *  - Integridad SHA-256 estricta de los 374 archivos originales del repositorio
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import {
  extractWordsForVerse,
  buildMaculaLookupMap,
  matchMaculaTokens,
  runExistingExpertEngine,
  resolveParallelVerseRow,
  EXPLANATION_LEVELS
} from './engine/extension-adapter.js';
import {
  MATCH_CLASSES,
  BUILTIN_PATTERNS,
  searchPatternsInBooks
} from './engine/grammar-pattern-search.js';
import { comparePatterns } from './engine/pattern-comparison-engine.js';
import { buildNeutralComparisonReport } from './engine/interpretation-comparison-engine.js';
import {
  buildVerseContextSnapshot,
  compareVerseContexts
} from './engine/context-comparison-engine.js';
import { buildGuidedStudy } from './engine/guided-study-engine.js';
import { buildEvidenceChain, TRACE_LAYERS } from './engine/evidence-explorer.js';
import {
  buildReadOnlyRuleCatalog,
  queryRules,
  summarizeRuleCatalog
} from './engine/grammar-rule-explorer.js';
import {
  computeWordAndLemmaStats,
  computeMorphDistribution,
  computeConstructionDistribution,
  computePatternComparisonStats
} from './engine/linguistic-statistics.js';
import { generateVerseExercises } from './learning/practice-generator.js';
import {
  loadLearningProgress,
  recordExerciseAttempt,
  markVerseStudied,
  markConceptReviewed,
  resetLearningProgress,
  getLearningSummary
} from './learning/learning-progress-extension.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');

function loadJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8'));
}

function loadJsonGz(rel) {
  const buf = fs.readFileSync(path.join(DATA, rel));
  return JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
}

function sha256File(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function walkFiles(dirAbs, out = []) {
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

const results = [];
function runTest(name, fn) {
  try {
    const detail = fn();
    results.push({ name, ok: true, detail: detail || 'OK' });
    console.log(`PASS | ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`FAIL | ${name} — ${err.message}`);
  }
}

// Cargar corpus reales locales (solo lectura)
const jhnBook = loadJson('books/nt_jhn.json');
const titBook = loadJson('books/nt_tit.json');
const matBook = loadJson('books/nt_mat.json');
const genLxx = loadJson('books/lxx_gen.json');
const genHeb = loadJsonGz('hebrew_books/lxx_gen.json.gz');
const jhnMacula = buildMaculaLookupMap(loadJsonGz('macula_nt/nt_jhn.json.gz'));
const jhnParallel = loadJsonGz('parallel_books/nt_jhn.json.gz');
const rawGrammarRules = loadJson('greek_grammar_rules.json');
const greekConcepts = JSON.parse(fs.readFileSync(path.join(__dirname, 'pedagogy/greek-concepts.json'), 'utf8'));
const hebrewConcepts = JSON.parse(fs.readFileSync(path.join(__dirname, 'pedagogy/hebrew-concepts.json'), 'utf8'));

// 1. Búsqueda de patrones griegos reales
let jhnPredMatches = null;
let titArtKaiMatches = null;
runTest('Patrones griegos reales (NT + LXX)', () => {
  jhnPredMatches = searchPatternsInBooks({
    books: [jhnBook],
    patternId: 'gr_anarthrous_pred_cop',
    maxResults: 200
  });
  assert.ok(jhnPredMatches.results.some((r) => r.chapterKey === '1' && r.verseKey === '1'), 'Debe detectar predicado anartro copulativo en Jn 1:1');

  titArtKaiMatches = searchPatternsInBooks({
    books: [titBook],
    patternId: 'gr_art_kai_single',
    maxResults: 100
  });
  assert.ok(titArtKaiMatches.results.some((r) => r.chapterKey === '2' && r.verseKey === '13'), 'Debe detectar art+καί en Tit 2:13');

  const matGenAbs = searchPatternsInBooks({
    books: [matBook],
    patternId: 'gr_genitive_absolute',
    maxResults: 200
  });
  assert.ok(matGenAbs.results.some((r) => r.chapterKey === '17' && r.verseKey === '5'), 'Debe detectar genitivo absoluto en Mt 17:5');

  const genPrep = searchPatternsInBooks({
    books: [genLxx],
    patternId: 'gr_prep_phrase',
    maxResults: 200
  });
  assert.ok(genPrep.results.some((r) => r.chapterKey === '1' && r.verseKey === '1'), 'Debe detectar sintagma preposicional en Gn 1:1 LXX');

  const customGr = searchPatternsInBooks({
    books: [jhnBook],
    customCriteria: { language: 'greek', pos: 'noun', case: 'nominativo', allowPartial: false },
    maxResults: 50
  });
  assert.ok(customGr.totalMatches > 10, 'Búsqueda libre griega debe devolver sustantivos nominativos reales');

  // Garantizar cero falsos positivos cruzados de idioma (patrón hebreo sobre libro griego)
  const crossLang = searchPatternsInBooks({
    books: [jhnBook],
    patternId: 'heb_construct_chain',
    maxResults: 20
  });
  assert.equal(crossLang.totalMatches, 0, 'Un patrón hebreo nunca debe escanear libros griegos');

  return `Jn pred=${jhnPredMatches.totalMatches}, Tit art+καί=${titArtKaiMatches.totalMatches}, Mt genAbs=${matGenAbs.totalMatches}, GnLXX prep=${genPrep.totalMatches}`;
});

// 2. Búsqueda de patrones hebreos reales (MT hgib)
runTest('Patrones hebreos reales (AT MT hgib)', () => {
  const constructHits = searchPatternsInBooks({
    books: [genHeb],
    patternId: 'heb_construct_chain',
    maxResults: 200
  });
  assert.ok(constructHits.results.some((r) => r.chapterKey === '1' && r.verseKey === '2'), 'Debe detectar cadena constructa en Gn 1:2 MT');

  const etHits = searchPatternsInBooks({
    books: [genHeb],
    patternId: 'heb_et_direct_obj',
    maxResults: 200
  });
  assert.ok(etHits.results.some((r) => r.chapterKey === '1' && r.verseKey === '1'), 'Debe detectar אֵת en Gn 1:1 MT');

  const elohimHits = searchPatternsInBooks({
    books: [genHeb],
    patternId: 'heb_elohim_sg_verb',
    maxResults: 200
  });
  assert.ok(elohimHits.results.some((r) => r.chapterKey === '1' && r.verseKey === '1'), 'Debe detectar אֱלֹהִים + verbo 3ms en Gn 1:1 MT');

  const infAbsHits = searchPatternsInBooks({
    books: [genHeb],
    patternId: 'heb_inf_abs_emphatic',
    maxResults: 200
  });
  assert.ok(infAbsHits.results.some((r) => r.chapterKey === '2' && r.verseKey === '17'), 'Debe detectar infinitivo absoluto מוֹת תָּמוּת en Gn 2:17 MT');

  const wayyHits = searchPatternsInBooks({
    books: [genHeb],
    patternId: 'heb_wayyiqtol_sequence',
    maxResults: 200
  });
  assert.ok(wayyHits.results.some((r) => r.chapterKey === '1' && r.verseKey === '3'), 'Debe detectar wayyiqtol en Gn 1:3 MT');

  const customHeb = searchPatternsInBooks({
    books: [genHeb],
    customCriteria: { language: 'hebrew', pos: 'verb', binyan: 'Qal', allowPartial: false },
    maxResults: 50
  });
  assert.ok(customHeb.totalMatches > 10, 'Búsqueda libre hebrea por binyan Qal debe hallar resultados reales');

  return `construct=${constructHits.totalMatches}, et=${etHits.totalMatches}, elohimSg=${elohimHits.totalMatches}, infAbs=${infAbsHits.totalMatches}, wayyiqtol=${wayyHits.totalMatches}`;
});

// 3. Comparador estructural transparente
runTest('Comparador de patrones (métrica Jaccard transparente)', () => {
  assert.ok(jhnPredMatches.results.length >= 2, 'Se requieren al menos 2 coincidencias');
  const cmp = comparePatterns(jhnPredMatches.results[0], jhnPredMatches.results[1]);
  assert.equal(cmp.valid, true);
  assert.equal(cmp.sameLanguage, true);
  assert.equal(cmp.transparencyMetric.formula, 'rasgos_compartidos / total_rasgos_unicos');
  assert.ok(cmp.transparencyMetric.ratio >= 0 && cmp.transparencyMetric.ratio <= 1);
  assert.ok(cmp.conclusionsNotJustified.length >= 1, 'Debe advertir qué conclusiones no están justificadas');
  return `ratio=${cmp.transparencyMetric.ratio} (${cmp.transparencyMetric.sharedCount}/${cmp.transparencyMetric.unionCount}), mismoOrden=${cmp.sameOrder}`;
});

// 4. Informe neutral de 5 capas + prioridad TNM en paralelos
const jhn11Words = extractWordsForVerse(jhnBook, '1', '1');
const jhn11Macula = matchMaculaTokens(jhnMacula, '1', '1', jhn11Words);
const jhn11Report = runExistingExpertEngine(jhn11Words, { verseId: 'nt_jhn:1:1', maculaMap: jhn11Macula });
const jhn11Parallel = resolveParallelVerseRow(jhnParallel, '1', '1');

runTest('Informe neutral de 5 capas (A–E) y prioridad TNM', () => {
  const neutral = buildNeutralComparisonReport(jhn11Report, jhnPredMatches.results);
  assert.ok(neutral.knowledgeLayers.A_texto_original);
  assert.ok(neutral.knowledgeLayers.B_morfologia);
  assert.ok(neutral.knowledgeLayers.C_sintaxis);
  assert.ok(neutral.knowledgeLayers.D_interpretacion_linguistica);
  assert.ok(neutral.knowledgeLayers.E_interpretacion_teologica);
  assert.match(neutral.knowledgeLayers.E_interpretacion_teologica.content, /NO emite veredictos doctrinales/);
  assert.equal(jhn11Parallel[0]?.id, 'TNM1987', 'TNM 1987 debe ir primero');
  assert.equal(jhn11Parallel[1]?.id, 'TNM2019', 'TNM 2019 debe ir segundo');
  return `temas=${neutral.totalTopics}, versiones=${jhn11Parallel.length} (#1=${jhn11Parallel[0].id}, #2=${jhn11Parallel[1].id})`;
});

// 5. Comparador contextual
runTest('Comparador contextual (vecinos + lemas compartidos)', () => {
  const jhn12Words = extractWordsForVerse(jhnBook, '1', '2');
  const ctx1 = buildVerseContextSnapshot({ book: jhnBook, chapterKey: '1', verseKey: '1', words: jhn11Words, radius: 1 });
  const ctx2 = buildVerseContextSnapshot({ book: jhnBook, chapterKey: '1', verseKey: '2', words: jhn12Words, radius: 1 });
  assert.ok(ctx1.next.length >= 1, 'Jn 1:1 debe tener vecino posterior');
  assert.ok(ctx2.prev.length >= 1, 'Jn 1:2 debe tener vecino anterior');
  const cmp = compareVerseContexts(ctx1, ctx2);
  assert.equal(cmp.valid, true);
  assert.ok(cmp.sharedLemmas.length > 0, 'Jn 1:1 y Jn 1:2 deben compartir lemas reales');
  assert.ok(cmp.limitations.length >= 2);
  return `lemasCompartidos=${cmp.sharedLemmas.length}, diffs=${cmp.structuralDifferences.length}`;
});

// 6. Estudio guiado en 3 niveles (invarianza estricta de hallazgos)
runTest('Estudio guiado en 3 niveles (invarianza de hallazgos)', () => {
  const gSimple = buildGuidedStudy({ expertReport: jhn11Report, level: EXPLANATION_LEVELS.SIMPLE, parallelMatches: jhnPredMatches.results, parallelVersions: jhn11Parallel });
  const gInter = buildGuidedStudy({ expertReport: jhn11Report, level: EXPLANATION_LEVELS.INTERMEDIATE, parallelMatches: jhnPredMatches.results, parallelVersions: jhn11Parallel });
  const gTech = buildGuidedStudy({ expertReport: jhn11Report, level: EXPLANATION_LEVELS.TECHNICAL, parallelMatches: jhnPredMatches.results, parallelVersions: jhn11Parallel });
  assert.deepEqual(gSimple.invariantSignature, gInter.invariantSignature, 'SIMPLE e INTERMEDIATE deben conservar los mismos hallazgos');
  assert.deepEqual(gInter.invariantSignature, gTech.invariantSignature, 'INTERMEDIATE y TECHNICAL deben conservar los mismos hallazgos');
  assert.ok(gSimple.sections.length >= 6);
  return `secciones=${gSimple.sections.length}, hipotesis=${gSimple.invariantSignature.activeHypothesisIds.length}`;
});

// 7. Explorador de evidencias (cadena determinística)
runTest('Explorador determinístico de evidencias (9 pasos)', () => {
  const chain = buildEvidenceChain(jhn11Report, jhnPredMatches.results, []);
  assert.equal(chain.steps.length, 9);
  assert.equal(chain.steps[0].layer, TRACE_LAYERS.CORPUS_DATA);
  assert.equal(chain.steps[2].layer, TRACE_LAYERS.MORPH_ANNOTATION);
  assert.equal(chain.steps[6].layer, TRACE_LAYERS.HYPOTHESIS);
  // Sin corpus anotado en AT Hebreo debe declararse explícitamente
  const gen11HebWords = extractWordsForVerse(genHeb, '1', '1');
  const gen11HebReport = runExistingExpertEngine(gen11HebWords, { verseId: 'lxx_gen:HEB:1:1' });
  const hebChain = buildEvidenceChain(gen11HebReport, [], []);
  assert.equal(hebChain.steps[3].layer, TRACE_LAYERS.INFERENCE, 'AT Hebreo debe marcar sintaxis como INFERENCIA');
  assert.ok(hebChain.steps[8].count >= 1, 'AT Hebreo debe reportar limitación de ausencia de árboles sintácticos');
  return `ntPasos=9 (sintaxis=${chain.steps[3].layer}), hebSintaxis=${hebChain.steps[3].layer}`;
});

// 8. Explorador de reglas de solo lectura
runTest('Explorador de reglas (54 JSON + KB griega/hebrea)', () => {
  const catalog = buildReadOnlyRuleCatalog(rawGrammarRules);
  const summary = summarizeRuleCatalog(catalog);
  assert.ok(summary.bySource['data/greek_grammar_rules.json'] === 54, `Esperaba 54 reglas de greek_grammar_rules.json, obtuve ${summary.bySource['data/greek_grammar_rules.json']}`);
  assert.ok(summary.byLanguage.greek > 46, 'Debe combinar KB griega + JSON griego');
  assert.ok(summary.byLanguage.hebrew > 8, 'Debe combinar KB hebrea + JSON hebreo');
  const filteredHeb = queryRules(catalog, { language: 'hebrew' });
  assert.ok(filteredHeb.every((r) => r.language === 'hebrew' && r.readOnly === true));
  return `total=${summary.total} (gr=${summary.byLanguage.greek}, heb=${summary.byLanguage.hebrew})`;
});

// 9. Estadísticas lingüísticas reales
runTest('Estadísticas lingüísticas reales (griego y hebreo)', () => {
  const grLex = computeWordAndLemmaStats([titBook], 'greek', 10);
  const grMorph = computeMorphDistribution([titBook], 'greek');
  const grConst = computeConstructionDistribution([titBook], 'greek');
  assert.ok(grLex.totalTokens > 600, 'Tito debe tener >600 tokens reales');
  assert.ok(grMorph.distributions.case.length >= 4, 'Griego debe reportar casos');
  assert.ok(!('binyan' in grMorph.distributions), 'Griego NO debe incluir binyan hebreo');
  assert.match(grLex.warning, /NO demuestra por sí sola/);

  const hebLex = computeWordAndLemmaStats([genHeb], 'hebrew', 10);
  const hebMorph = computeMorphDistribution([genHeb], 'hebrew');
  assert.ok(hebLex.totalTokens > 10000, 'Génesis MT debe tener >10000 tokens reales');
  assert.ok(hebMorph.distributions.binyan.length >= 5, 'Hebreo debe reportar binyanim');
  assert.ok(!('case' in hebMorph.distributions), 'Hebreo NO debe incluir casos griegos');

  const overlap = computePatternComparisonStats(jhnPredMatches.results, titArtKaiMatches.results);
  assert.equal(overlap.overlappingVerses, 0);
  return `Tito=${grLex.totalTokens} tok, GénesisMT=${hebLex.totalTokens} tok, patronesGr=${grConst.patterns.length}`;
});

// 10. Recursos pedagógicos independientes
runTest('Pedagogía JSON independiente (griego vs hebreo)', () => {
  assert.ok(greekConcepts.concepts.length >= 8);
  assert.ok(hebrewConcepts.concepts.length >= 8);
  assert.equal(greekConcepts.language, 'greek');
  assert.equal(hebrewConcepts.language, 'hebrew');
  // Verificar que los bookId de ejemplos existan en data/
  for (const c of greekConcepts.concepts) {
    for (const ex of c.examples || []) {
      assert.ok(fs.existsSync(path.join(DATA, 'books', `${ex.bookId}.json`)), `Falta libro griego ${ex.bookId}`);
    }
  }
  for (const c of hebrewConcepts.concepts) {
    for (const ex of c.examples || []) {
      assert.ok(fs.existsSync(path.join(DATA, 'hebrew_books', `${ex.bookId}.json.gz`)), `Falta libro hebreo ${ex.bookId}`);
    }
  }
  // Verificar que hebreo no clasifique sus propios conceptos bajo categorías de caso griego
  const hebTitles = hebrewConcepts.concepts.map((c) => c.title.toLowerCase()).join(' ');
  assert.ok(!/(nominativo|genitivo|dativo|acusativo|vocativo)/.test(hebTitles), 'Los conceptos hebreos no deben usar casos griegos');
  return `grConceptos=${greekConcepts.concepts.length}, hebConceptos=${hebrewConcepts.concepts.length}`;
});

// 11. Generador de práctica determinístico + progreso local simulado
runTest('Práctica contextual determinística y progreso local', () => {
  const gen11Words = extractWordsForVerse(genHeb, '1', '1');
  const grEx = generateVerseExercises({ words: jhn11Words, language: 'greek', verseId: 'nt_jhn:1:1', constructions: jhn11Report.constructions });
  const hebEx = generateVerseExercises({ words: gen11Words, language: 'hebrew', verseId: 'lxx_gen:HEB:1:1', constructions: [] });
  assert.ok(grEx.length >= 3, 'Jn 1:1 debe generar >=3 ejercicios griegos');
  assert.ok(hebEx.length >= 3, 'Gn 1:1 MT debe generar >=3 ejercicios hebreos');
  assert.ok(grEx.every((e) => e.options.includes(e.correctAnswer)));
  assert.ok(hebEx.every((e) => e.options.includes(e.correctAnswer)));

  // Simular localStorage en memoria para probar persistencia sin red
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };
  resetLearningProgress();
  recordExerciseAttempt({
    exerciseId: grEx[0].id,
    verseId: grEx[0].verseId,
    language: 'greek',
    chosen: grEx[0].correctAnswer,
    correctAnswer: grEx[0].correctAnswer
  });
  markVerseStudied('nt_jhn:1:1');
  markConceptReviewed('gr_concept_article');
  const sum = getLearningSummary(loadLearningProgress());
  assert.equal(sum.totalAttempted, 1);
  assert.equal(sum.totalCorrect, 1);
  assert.equal(sum.accuracyPercent, 100);
  assert.equal(sum.visitedVersesCount, 1);
  assert.equal(sum.reviewedConceptsCount, 1);
  delete globalThis.localStorage;
  return `grEj=${grEx.length}, hebEj=${hebEx.length}, localStorage OK`;
});

// 12. Reproducibilidad exacta (2 ejecuciones idénticas)
runTest('Reproducibilidad determinística (2 ejecuciones)', () => {
  const r1 = JSON.stringify(searchPatternsInBooks({ books: [titBook], patternId: 'gr_art_kai_single', maxResults: 50 }));
  const r2 = JSON.stringify(searchPatternsInBooks({ books: [titBook], patternId: 'gr_art_kai_single', maxResults: 50 }));
  assert.equal(r1, r2, 'Dos ejecuciones consecutivas deben producir JSON idéntico');

  const g1 = JSON.stringify(buildGuidedStudy({ expertReport: jhn11Report, level: EXPLANATION_LEVELS.TECHNICAL }));
  const g2 = JSON.stringify(buildGuidedStudy({ expertReport: jhn11Report, level: EXPLANATION_LEVELS.TECHNICAL }));
  assert.equal(g1, g2, 'Estudio guiado debe ser 100% determinístico');
  return 'JSON idéntico byte a byte';
});

// 13. Auditoría estática offline (cero URLs remotas / IA / Math.random en código ejecutable)
runTest('Verificación offline, sin IA y sin Math.random en /extensions/', () => {
  const extFiles = walkFiles(__dirname).filter((f) => !f.endsWith('integrity-report.json') && !f.endsWith('test-extensions.mjs'));
  const offenders = [];
  for (const f of extFiles) {
    const content = fs.readFileSync(f, 'utf8');
    const codeOnly = f.endsWith('.js') || f.endsWith('.css')
      ? content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
      : content;
    if (/https?:\/\//i.test(codeOnly)) offenders.push(`${path.relative(ROOT, f)}: URL externa`);
    if (/Math\.random\s*\(/.test(codeOnly)) offenders.push(`${path.relative(ROOT, f)}: Math.random()`);
    if (/(api\.openai\.com|generativelanguage\.googleapis\.com|anthropic\.com)/i.test(codeOnly)) offenders.push(`${path.relative(ROOT, f)}: endpoint IA`);
  }
  assert.equal(offenders.length, 0, offenders.join('; '));
  return `${extFiles.length} archivos auditados: 0 URLs externas, 0 Math.random(), 0 APIs IA`;
});

// 14. Verificación SHA-256 estricta contra baseline de los 374 archivos originales
let integritySummary = null;
runTest('Integridad SHA-256 estricta de archivos originales', () => {
  const baselinePath = '/tmp/bip-initial-hashes.json';
  assert.ok(fs.existsSync(baselinePath), 'Falta archivo baseline /tmp/bip-initial-hashes.json');
  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  const fileList = Array.isArray(baseline.files)
    ? baseline.files
    : Object.entries(baseline.files || baseline).map(([relPath, val]) => ({
        path: relPath,
        sha256: typeof val === 'string' ? val : val.sha256,
        size: typeof val === 'object' ? val.size : null
      }));
  const modified = [];
  const deleted = [];
  let matched = 0;

  for (const entry of fileList) {
    const relPath = entry.path;
    const expectedHash = entry.sha256;
    const absPath = path.join(ROOT, relPath);
    if (!fs.existsSync(absPath)) {
      deleted.push(relPath);
      continue;
    }
    const actualHash = sha256File(absPath);
    if (actualHash !== expectedHash) {
      modified.push({ file: relPath, expected: expectedHash, actual: actualHash });
    } else {
      matched++;
    }
  }

  integritySummary = {
    baselineCapturedAt: baseline.capturedAt || null,
    checkedAt: new Date().toISOString(),
    totalBaselineFiles: fileList.length,
    totalBaselineBytes: baseline.totalBytes || null,
    matchedIntact: matched,
    modifiedFiles: modified,
    deletedFiles: deleted,
    newExtensionFiles: walkFiles(__dirname)
      .map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))
      .filter((f) => f !== 'extensions/integrity-report.json')
      .sort()
  };

  fs.writeFileSync(
    path.join(__dirname, 'integrity-report.json'),
    JSON.stringify(integritySummary, null, 2) + '\n',
    'utf8'
  );

  assert.equal(modified.length, 0, `Archivos originales modificados: ${modified.map((m) => m.file).join(', ')}`);
  assert.equal(deleted.length, 0, `Archivos originales eliminados: ${deleted.join(', ')}`);
  return `${matched}/${fileList.length} archivos originales intactos (0 modificados, 0 eliminados)`;
});

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
console.log(`\nRESUMEN FINAL: ${passed}/${results.length} pruebas aprobadas, ${failed} fallida(s).`);
if (failed > 0) process.exit(1);
