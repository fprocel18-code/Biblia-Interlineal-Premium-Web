/**
 * Suite integral de pruebas y verificación SHA-256 para extensions/linguistic-calculators/.
 * Ejecutar con: node extensions/linguistic-calculators/tests/test-calculators.mjs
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
  searchPatternsInBooks,
  getConcordanceShardPath,
  normalizeStrongCode
} from '../core/calculator-adapter.js';
import { transliterateGreek, transliterateHebrew } from '../core/transliteration.js';
import { pickLayeredText } from '../core/layered-explanation.js';
import { calculateGreekMorphology } from '../greek/greek-morphology-calc.js';
import { calculateGreekVerbs } from '../greek/greek-verb-calc.js';
import { calculateGreekCasesAndPreps } from '../greek/greek-case-prep-calc.js';
import { calculateHebrewMorphology } from '../hebrew/hebrew-morphology-calc.js';
import { calculateHebrewVerbs } from '../hebrew/hebrew-verb-calc.js';
import { calculateHebrewRelations } from '../hebrew/hebrew-relations-calc.js';
import { analyzeSentenceStructure } from '../syntax/structure-analyzer.js';
import { buildInteractiveSyntaxTree } from '../syntax/syntax-tree-builder.js';
import { searchRootAndLemma } from '../concordance/root-lemma-explorer.js';
import { buildConcordanceReport, buildCorpusStatsBundle } from '../concordance/frequency-concordance-calc.js';
import { compareStructuralSimilarity } from '../comparison/structural-similarity-calc.js';
import { buildBalancedConstructionComparison } from '../comparison/construction-context-calc.js';
import { buildTranslationComparison } from '../comparison/translation-comparator-calc.js';
import { buildTwelveStepGuidedFlow } from '../pedagogy/calculator-guided-flow.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CALC_ROOT = path.resolve(__dirname, '..');
const ROOT = path.resolve(CALC_ROOT, '../..');
const DATA = path.join(ROOT, 'data');

const loadJson = (rel) => JSON.parse(fs.readFileSync(path.join(DATA, rel), 'utf8'));
const loadJsonGz = (rel) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DATA, rel))).toString('utf8'));
const sha256 = (abs) => crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const results = [];
function test(name, fn) {
  try {
    const detail = fn();
    results.push({ name, ok: true, detail: detail || 'OK' });
    console.log(`PASS | ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`FAIL | ${name} — ${err.message}`);
  }
}

// Cargar corpus e índices reales locales
const catalog = loadJson('bible_catalog.json');
const jhnBook = loadJson('books/nt_jhn.json');
const titBook = loadJson('books/nt_tit.json');
const matBook = loadJson('books/nt_mat.json');
const genHeb = loadJsonGz('hebrew_books/lxx_gen.json.gz');
const jhnMacula = buildMaculaLookupMap(loadJsonGz('macula_nt/nt_jhn.json.gz'));
const jhnParallel = loadJsonGz('parallel_books/nt_jhn.json.gz');
const grDict = loadJson('diccionario_griego_strong.json');
const hebDict = loadJson('diccionario_hebreo_strong.json');
const grLemmaIdx = loadJson('lemma_index.json');
const hebLemmaIdx = loadJsonGz('hebrew_lemma_index.json.gz');

const jhn11Words = extractWordsForVerse(jhnBook, '1', '1');
const jhn11Mac = matchMaculaTokens(jhnMacula, '1', '1', jhn11Words);
const jhn11Report = runExistingExpertEngine(jhn11Words, { verseId: 'nt_jhn:1:1', maculaMap: jhn11Mac });

const mat175Words = extractWordsForVerse(matBook, '17', '5');
const mat175Report = runExistingExpertEngine(mat175Words, { verseId: 'nt_mat:17:5' });

const gen11HebWords = extractWordsForVerse(genHeb, '1', '1');
const gen11HebReport = runExistingExpertEngine(gen11HebWords, { verseId: 'lxx_gen:HEB:1:1' });

const gen12HebWords = extractWordsForVerse(genHeb, '1', '2');
const gen12HebReport = runExistingExpertEngine(gen12HebWords, { verseId: 'lxx_gen:HEB:1:2' });

const gen217HebWords = extractWordsForVerse(genHeb, '2', '17');
const gen217HebReport = runExistingExpertEngine(gen217HebWords, { verseId: 'lxx_gen:HEB:2:17' });

let grMorph = null;
let grVerbs = null;
let grRels = null;
let hebMorph = null;
let hebVerbs = null;
let hebRels = null;
let grStruct = null;
let grTree = null;
let transCalc = null;

test('Transliteración determinística (griego y hebreo)', () => {
  const g = transliterateGreek('λόγος');
  const h = transliterateHebrew('בָּרָא');
  assert.ok(g.includes('log'), `Esperaba log en ${g}`);
  assert.ok(h.includes('r') && h.includes('b'), `Esperaba b/r en ${h}`);
  return `λόγος→${g}, בָּרָא→${h}`;
});

test('Calc 1 (Griego): morfología completa + 5 preguntas pedagógicas', () => {
  grMorph = calculateGreekMorphology(jhn11Report, { strongDict: grDict, maculaMap: jhn11Mac });
  assert.equal(grMorph.totalWords, jhn11Words.length);
  for (const it of grMorph.items) {
    assert.ok(it.pedagogy.whatItMeans && it.pedagogy.howIdentified && it.pedagogy.whatInfoItAdds && it.pedagogy.whatItCannotConclude);
    assert.ok(it.pedagogy.otherPossibleAnalyses.length >= 1);
  }
  const logos = grMorph.items.find((i) => i.strongsId === 'G3056');
  assert.ok(logos, 'Debe hallar λόγος G3056 en Jn 1:1');
  assert.ok(logos.lexicalMeaning.length > 5, 'Debe enriquecer con definición del diccionario Strong');
  return `${grMorph.totalWords} palabras, ambiguas=${grMorph.ambiguousCount}, λόγος=${logos.transliteration}`;
});

test('Calc 1 (Hebreo): morfología completa sin casos griegos', () => {
  hebMorph = calculateHebrewMorphology(gen11HebReport, { strongDict: hebDict });
  assert.equal(hebMorph.totalWords, gen11HebWords.length);
  assert.ok(!('case' in hebMorph.items[0]), 'Hebreo NO debe contener propiedad case griega');
  const elohim = hebMorph.items.find((i) => i.extraCorpusInfo.isElohimLikePlural);
  assert.ok(elohim, 'Debe detectar אֱלֹהִים en Gn 1:1 MT');
  assert.match(elohim.pedagogy.whatItCannotConclude, /doctrinal/i);
  return `${hebMorph.totalWords} palabras, אֱלֹהִים detectado`;
});

test('Calc 2 (Griego + Hebreo): analizador verbal', () => {
  grVerbs = calculateGreekVerbs(jhn11Report);
  assert.ok(grVerbs.finiteCount >= 1, 'Jn 1:1 debe tener verbos copulativos');
  const matV = calculateGreekVerbs(mat175Report);
  assert.ok(matV.participleCount >= 1, 'Mt 17:5 debe detectar participio');

  hebVerbs = calculateHebrewVerbs(gen11HebReport, { strongDict: hebDict });
  assert.ok(hebVerbs.qatalCount >= 1, 'Gn 1:1 MT debe detectar qatal (בָּרָא)');
  const g217V = calculateHebrewVerbs(gen217HebReport, { strongDict: hebDict });
  assert.ok(g217V.nonFiniteCount >= 1, 'Gn 2:17 MT debe detectar infinitivo absoluto');
  return `Jn1:1 finitos=${grVerbs.finiteCount}, Mt17:5 part=${matV.participleCount}, Gn1:1 qatal=${hebVerbs.qatalCount}, Gn2:17 noFin=${g217V.nonFiniteCount}`;
});

test('Calc 3 (Griego casos/prep + Hebreo constructo/אֵת)', () => {
  grRels = calculateGreekCasesAndPreps(jhn11Report);
  assert.ok(grRels.prepPhrases.length >= 2, 'Jn 1:1 debe detectar ἐν ἀρχῇ y πρὸς τὸν θεόν');
  assert.ok(grRels.caseCounts.nominativo >= 1 && grRels.caseCounts.dativo >= 1 && grRels.caseCounts.acusativo >= 1);

  hebRels = calculateHebrewRelations(gen11HebReport);
  assert.ok(hebRels.prepositionsAndParticles.some((p) => p.kind.includes('אֵת')), 'Gn 1:1 MT debe detectar marcador אֵת');
  const g12Rels = calculateHebrewRelations(gen12HebReport);
  assert.ok(g12Rels.constructChains.length >= 1, 'Gn 1:2 MT debe detectar cadena constructa');
  return `grPreps=${grRels.prepPhrases.length}, hebConstruct(Gn1:2)=${g12Rels.constructChains.length}`;
});

test('Calc 4 + Árbol sintáctico interactivo (leyenda de procedencia)', () => {
  grStruct = analyzeSentenceStructure(jhn11Report);
  assert.ok(grStruct.summaryCounts.clauses >= 1);
  assert.equal(grStruct.hasAnnotatedSyntaxCorpus, true);
  assert.ok(grStruct.wordRoles.length === jhn11Words.length);

  const hebStruct = analyzeSentenceStructure(gen11HebReport);
  assert.equal(hebStruct.hasAnnotatedSyntaxCorpus, false);
  assert.equal(hebStruct.summaryCounts.annotatedDependencies, 0, 'Hebreo AT no debe fingir anotaciones sintácticas de corpus');

  grTree = buildInteractiveSyntaxTree(jhn11Report);
  assert.equal(grTree.legend.length, 4);
  assert.ok(grTree.clauses.length >= 1);
  assert.ok(grTree.clauses[0].root.id && grTree.clauses[0].root.provenance);
  return `grCláusulas=${grStruct.summaryCounts.clauses}, grAnotadas=${grStruct.summaryCounts.annotatedDependencies}, hebInferidas=${hebStruct.summaryCounts.inferredDependencies}`;
});

test('Calc 5: explorador de raíces y lemas (índices reales)', () => {
  const gr = searchRootAndLemma({ query: 'G3056', language: 'greek', lemmaIndex: grLemmaIdx, strongDict: grDict });
  assert.ok(gr.totalMatches >= 1 && gr.results[0].strongsId === 'G3056');
  assert.match(gr.warning, /falacia etimológica/i);

  const heb = searchRootAndLemma({ query: 'H4191', language: 'hebrew', hebrewLemmaIndex: hebLemmaIdx, strongDict: hebDict });
  assert.ok(heb.totalMatches >= 1 && heb.results[0].strongsId === 'H4191');
  return `G3056=${gr.results[0].totalOccurrencesInIndex} ap., H4191=${heb.results[0].totalOccurrencesInIndex} ap.`;
});

test('Calc 6: frecuencia y concordancia real desde shards locales', () => {
  const grShardPath = getConcordanceShardPath('G3056', 'greek');
  const grShard = loadJson(grShardPath);
  const grConc = buildConcordanceReport({ strongCode: 'G3056', language: 'greek', shardData: grShard, catalog, filterTestament: 'NT' });
  assert.ok(grConc.totalVersesInShard > 100 && grConc.filteredVerseCount > 50);

  const hebShardPath = getConcordanceShardPath('H4191', 'hebrew');
  const hebShard = loadJson(hebShardPath);
  const hebConc = buildConcordanceReport({ strongCode: 'H4191', language: 'hebrew', shardData: hebShard, catalog });
  assert.ok(hebConc.totalVersesInShard > 100);

  const bundle = buildCorpusStatsBundle([titBook], 'greek', 10);
  assert.ok(bundle.lex.totalTokens > 600);
  return `G3056(${grShardPath})=${grConc.totalVersesInShard} vs., H4191(${hebShardPath})=${hebConc.totalVersesInShard} vs.`;
});

test('Calc 7 y 8: semejanza estructural trans-léxica y comparación equilibrada', () => {
  const bal = buildBalancedConstructionComparison({
    sourceBook: titBook,
    sourceChapter: '2',
    sourceVerse: '13',
    searchBooks: [titBook, jhnBook],
    patternId: 'gr_art_kai_single',
    maxPerGroup: 10
  });
  assert.ok(bal.totalMatches >= 1);
  assert.ok(bal.antiBiasNote.includes('neutralidad'));

  const pool = [...bal.supportingMatches, ...bal.challengingMatches, ...bal.otherMatches];
  assert.ok(pool.length >= 2, 'Deben existir al menos 2 construcciones para comparar');
  const sim = compareStructuralSimilarity(pool[0], pool[1]);
  assert.equal(sim.valid, true);
  assert.ok(sim.posOrderMetric.formula.includes('posiciones_pos_coincidentes'));
  assert.ok(sim.transparencyMetric.formula.includes('rasgos_compartidos'));

  // Verificar ausencia de falso positivo entre idiomas
  const cross = searchPatternsInBooks({ books: [genHeb], patternId: 'gr_art_kai_single', maxResults: 10 });
  assert.equal(cross.totalMatches, 0);
  return `sup=${bal.supportingMatches.length}, chal=${bal.challengingMatches.length}, crossLex=${sim.isCrossLexical}`;
});

test('Calc 9: comparador de traducciones (prioridad TNM 1987 #1 y TNM 2019 #2)', () => {
  transCalc = buildTranslationComparison({
    expertReport: jhn11Report,
    parallelBook: jhnParallel,
    chapterKey: '1',
    verseKey: '1'
  });
  assert.equal(transCalc.versions[0]?.id, 'TNM1987');
  assert.equal(transCalc.versions[1]?.id, 'TNM2019');
  assert.ok(transCalc.versions.length >= 10);
  assert.ok(transCalc.fourLevelSeparation.originalForm.length > 5);
  return `${transCalc.versions.length} versiones (#1=${transCalc.versions[0].id}, #2=${transCalc.versions[1].id})`;
});

test('Flujo guiado de 12 pasos y coherencia en 3 niveles', () => {
  const fS = buildTwelveStepGuidedFlow({ expertReport: jhn11Report, level: 'SIMPLE', morphCalc: grMorph, verbCalc: grVerbs, relCalc: grRels, structureCalc: grStruct, syntaxTree: grTree, translationCalc: transCalc });
  const fI = buildTwelveStepGuidedFlow({ expertReport: jhn11Report, level: 'INTERMEDIATE', morphCalc: grMorph, verbCalc: grVerbs, relCalc: grRels, structureCalc: grStruct, syntaxTree: grTree, translationCalc: transCalc });
  const fT = buildTwelveStepGuidedFlow({ expertReport: jhn11Report, level: 'TECHNICAL', morphCalc: grMorph, verbCalc: grVerbs, relCalc: grRels, structureCalc: grStruct, syntaxTree: grTree, translationCalc: transCalc });
  assert.equal(fS.steps.length, 12);
  assert.deepEqual(fS.steps.map((s) => s.available), fI.steps.map((s) => s.available));
  assert.deepEqual(fI.steps.map((s) => s.available), fT.steps.map((s) => s.available));
  assert.ok(pickLayeredText(grMorph.items[0].explanation, 'SIMPLE').length > 5);
  assert.ok(pickLayeredText(grMorph.items[0].explanation, 'TECHNICAL').length > 5);
  return `12 pasos coherentes en SIMPLE / INTERMEDIATE / TECHNICAL`;
});

test('Reproducibilidad exacta y auditoría estática offline', () => {
  const a = JSON.stringify(calculateGreekMorphology(jhn11Report, { strongDict: grDict }));
  const b = JSON.stringify(calculateGreekMorphology(jhn11Report, { strongDict: grDict }));
  assert.equal(a, b);

  const files = walk(CALC_ROOT).filter((f) => !f.endsWith('integrity-report.json') && !f.endsWith('test-calculators.mjs'));
  const bad = [];
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    const code = f.endsWith('.js') || f.endsWith('.css')
      ? raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
      : raw;
    if (/https?:\/\//i.test(code)) bad.push(`${path.relative(ROOT, f)}: URL externa`);
    if (/Math\.random\s*\(/.test(code)) bad.push(`${path.relative(ROOT, f)}: Math.random()`);
    if (/(api\.openai\.com|generativelanguage\.googleapis\.com|anthropic\.com)/i.test(code)) bad.push(`${path.relative(ROOT, f)}: API IA`);
  }
  assert.equal(bad.length, 0, bad.join('; '));

  // Verificar rutas relativas de ui/calculators.html
  const html = fs.readFileSync(path.join(CALC_ROOT, 'ui/calculators.html'), 'utf8');
  assert.ok(html.includes('href="../../../css/style.css"'));
  assert.ok(html.includes('href="../../studio.css"'));
  assert.ok(fs.existsSync(path.join(CALC_ROOT, 'ui', '../../../css/style.css')));
  assert.ok(fs.existsSync(path.join(CALC_ROOT, 'ui', '../../studio.css')));
  assert.ok(fs.existsSync(path.join(CALC_ROOT, 'ui', '../../../data/bible_catalog.json')));
  return `${files.length} archivos auditados: 0 URLs externas, 0 Math.random(), rutas relativas OK`;
});

test('Integridad SHA-256 estricta de los 395 archivos del baseline', () => {
  const baselinePath = '/tmp/bip-calc-baseline-hashes.json';
  assert.ok(fs.existsSync(baselinePath), 'Falta /tmp/bip-calc-baseline-hashes.json');
  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  const modified = [];
  const deleted = [];
  let matched = 0;

  for (const entry of baseline.files) {
    const abs = path.join(ROOT, entry.path);
    if (!fs.existsSync(abs)) {
      deleted.push(entry.path);
      continue;
    }
    const actual = sha256(abs);
    if (actual !== entry.sha256) modified.push({ path: entry.path, expected: entry.sha256, actual });
    else matched++;
  }

  const report = {
    baselineCapturedAt: baseline.capturedAt,
    checkedAt: new Date().toISOString(),
    totalBaselineFiles: baseline.files.length,
    totalBaselineBytes: baseline.totalBytes,
    matchedIntact: matched,
    modifiedFiles: modified,
    deletedFiles: deleted,
    newCalculatorFiles: walk(CALC_ROOT)
      .map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))
      .filter((f) => f !== 'extensions/linguistic-calculators/tests/integrity-report.json')
      .sort()
  };

  fs.writeFileSync(path.join(__dirname, 'integrity-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  assert.equal(modified.length, 0, `Modificados: ${modified.map((m) => m.path).join(', ')}`);
  assert.equal(deleted.length, 0, `Eliminados: ${deleted.join(', ')}`);
  return `${matched}/${baseline.files.length} archivos intactos (0 modificados, 0 eliminados)`;
});

const okCount = results.filter((r) => r.ok).length;
const failCount = results.length - okCount;
console.log(`\nRESUMEN FINAL: ${okCount}/${results.length} pruebas aprobadas, ${failCount} fallida(s).`);
if (failCount > 0) process.exit(1);
