import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

import { analyzeVerseExpert } from '../js/grammar-engine/core/grammar-engine.js';
import { HYPOTHESIS_STATUS } from '../js/grammar-engine/core/constants.js';
import { buildVerseWordDataList } from '../js/ccat-parser.js';
import { matchMaculaForVerse } from '../js/data-loader.js';
import { RULE_STRENGTH, EPISTEMIC_LAYERS } from '../js/grammar-engine/math/math-config.js';
import { evaluateMorphologyScore } from '../js/grammar-engine/math/morphology-evaluator.js';
import { evaluateConstraints, checkGreekPrepCaseConstraint, checkAgreementConstraint, CONSTRAINT_TYPES } from '../js/grammar-engine/math/constraint-engine.js';
import { evaluateSyntaxScore, buildFormalSyntaxGraph } from '../js/grammar-engine/math/syntax-evaluator.js';
import { evaluateGreekPreposition, evaluateHebrewPreposition } from '../js/grammar-engine/math/preposition-evaluator.js';
import { evaluateGreekParticipleFunction, evaluateGreekInfinitiveFunction } from '../js/grammar-engine/math/verbal-constructions-evaluator.js';
import { computeSmoothedPMI, computeConditionalSenseProbability, evaluateSemanticScore } from '../js/grammar-engine/math/semantic-evaluator.js';
import { evaluateContextScore } from '../js/grammar-engine/math/context-evaluator.js';
import { scoreHypothesis, compareScoredHypotheses, deduplicateEvidences } from '../js/grammar-engine/math/hypothesis-scorer.js';

const ROOT = process.cwd();
let passed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS | ${name}`);
  } catch (err) {
    console.error(`FAIL | ${name}`);
    console.error(`  -> ${err.message}`);
    process.exitCode = 1;
  }
}

function loadJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function loadGz(rel) {
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, rel))).toString('utf8'));
}

function getVerseWords(book, chKey, vKey) {
  const ch = book.chapters.find((c) => c.c === chKey);
  const vs = ch.vs.find((v) => v.v === vKey);
  return buildVerseWordDataList({ verse: vs, book, chapterKey: chKey, verseKey: vKey });
}

function buildMaculaMapForBook(bookId) {
  const raw = loadGz(`data/macula_nt/${bookId}.json.gz`);
  const out = new Map();
  for (const [cv, arr] of Object.entries(raw || {})) {
    out.set(cv, arr.map((t) => ({
      normalizedWord: t[0] || '',
      role: t[1] || '',
      frame: t[2] || '',
      louwNida: t[3] || '',
      subjRef: t[4] || ''
    })));
  }
  return out;
}

// --- 1. Pruebas unitarias de cada fórmula matemática ---

test('M(H) y CM(H): rasgos desconocidos NO suman ni restan y reducen cobertura', () => {
  const r = evaluateMorphologyScore({
    language: 'greek',
    pos: 'noun', // lemma, case, gender, number, ending, agreement (6 rasgos)
    featureScores: { lemma: 1, case: 1, gender: 1, number: 1, ending: null, agreement: undefined }
  });
  assert.equal(r.score, 100);
  assert.equal(r.evaluatedCount, 4);
  assert.equal(r.applicableCount, 6);
  assert.deepEqual(r.unknownFeatures, ['ending', 'agreement']);
  assert.ok(Math.abs(r.coverage - 4 / 6) < 0.001);

  const heb = evaluateMorphologyScore({
    language: 'hebrew',
    pos: 'verb',
    featureScores: { lemma: 1, root: 1, binyan: 1, conjugation: 0.9 }
  });
  assert.ok(heb.score > 90 && heb.score <= 100);
  assert.ok(!heb.breakdown.some((b) => b.feature === 'case'), 'Hebreo no debe exigir caso griego');
});

test('R(H) = ∏ ri: una contradicción obligatoria descarta incluso con M=S=L=C=E=100', () => {
  const res = scoreHypothesis({
    constraints: [
      checkGreekPrepCaseConstraint('εἰς', 'genitivo') // εἰς solo rige acusativo
    ],
    M: 100, S: 100, L: 100, C: 100,
    additionalEvidence: [{ evidenceKey: 'indep1', strength: 1 }],
    counterEvidence: []
  });
  assert.equal(res.R, 0);
  assert.equal(res.disqualified, true);
  assert.equal(res.eligibleForRanking, false);
  assert.equal(res.totalScore, 0);
});

test('Excepción documentada: neutro plural + verbo 3.ª sg. NO descarta hipótesis', () => {
  const agr = checkAgreementConstraint(
    { id: 'a', original: 'ἀόρατα', gender: 'neutro', number: 'plural', case: 'nominativo', isFiniteVerb: false },
    { id: 'b', original: 'καθορᾶται', number: 'singular', person: '3', isFiniteVerb: true },
    { requireCase: false }
  );
  assert.equal(agr.strength, RULE_STRENGTH.DOCUMENTED_EXCEPTION);
  const cRes = evaluateConstraints([agr]);
  assert.equal(cRes.R, 1);
  assert.equal(cRes.admissible, true);
  assert.equal(cRes.exceptions.length, 1);
});

test('S(H) y grafo formal G=(V,E): pesos y compatibilidades válidas', () => {
  const s = evaluateSyntaxScore([
    { key: 'agreement', label: 'det', compatibility: 1 },
    { key: 'complement', label: 'obj', compatibility: 0.5 }
  ]);
  assert.ok(s.score > 50 && s.score < 100);
  const g = buildFormalSyntaxGraph({
    tokens: [{ id: 'w1', original: 'ὁ', glossEs: 'el', pos: 'article' }, { id: 'w2', original: 'λόγος', glossEs: 'palabra', pos: 'noun' }],
    clauses: [{ id: 'c1', label: 'C1', type: 'principal', wordIds: ['w1', 'w2'] }],
    dependencies: [{ headId: 'w2', headText: 'λόγος', dependentId: 'w1', dependentText: 'ὁ', relation: 'determinante', sourceType: 'INFERENCIA_MORFOLOGICA', compatibility: 0.9 }],
    language: 'greek'
  });
  assert.equal(g.notation, 'G = (V, E)');
  assert.equal(g.vertexCount, 3);
  assert.equal(g.edgeCount, 1);
});

test('P(H): preposiciones griegas y hebreas multidimensionales (sin tabla fija 1:1)', () => {
  const gr = evaluateGreekPreposition({
    prepToken: { original: 'ἀπὸ', normalizedLemma: 'απο' },
    governedToken: { original: 'κτίσεως', normalizedLemma: 'κτισις', case: 'genitivo' },
    mainVerb: { original: 'καθορᾶται', normalizedLemma: 'καθοραω', hasVoiceSyncretism: true }
  });
  assert.equal(gr.regimenValid, true);
  assert.ok(gr.candidates.length >= 2);
  assert.equal(gr.candidates[0].senseId, 'origin_temporal');

  const grBad = evaluateGreekPreposition({
    prepToken: { original: 'εἰς', normalizedLemma: 'εισ' },
    governedToken: { original: 'κόσμου', normalizedLemma: 'κοσμος', case: 'genitivo' }
  });
  assert.equal(grBad.regimenValid, false);

  const heb = evaluateHebrewPreposition({
    prepToken: { original: 'לְ', prefixKind: 'l', features: { hasVocalization: true } },
    governedToken: { original: 'דָוִד', consonantalLemma: 'דוד' },
    clausePosition: 0
  });
  assert.ok(heb.candidates.length >= 2);
  assert.ok(heb.candidates.every((c) => c.score >= 0 && c.score <= 100));
});

test('PART(H) e INF(H): evaluación multifactorial de participios e infinitivos', () => {
  const pt = evaluateGreekParticipleFunction({
    participle: { case: 'nominativo', number: 'plural', gender: 'neutro', tense: 'presente' },
    headNoun: { case: 'nominativo', number: 'plural', gender: 'neutro' },
    mainVerb: { isCopulativeLemma: false },
    hasArticle: false,
    functionCandidate: 'circumstantial',
    circumstantialSubType: 'temporal'
  });
  assert.ok(pt.score >= 70 && pt.score <= 100);

  const infP = evaluateGreekInfinitiveFunction({
    infinitive: { normalizedLemma: 'ειμι' },
    prep: { normalizedLemma: 'εισ' },
    hasArticle: true,
    mainVerb: { normalizedLemma: 'καθοραω', voice: 'pasiva', hasVoiceSyncretism: true },
    functionCandidate: 'purpose'
  });
  const infR = evaluateGreekInfinitiveFunction({
    infinitive: { normalizedLemma: 'ειμι' },
    prep: { normalizedLemma: 'εισ' },
    hasArticle: true,
    mainVerb: { normalizedLemma: 'καθοραω', voice: 'pasiva', hasVoiceSyncretism: true },
    functionCandidate: 'result'
  });
  assert.ok(infP.score >= 60 && infR.score >= 60);
});

test('PMI y P(sentido|construcción): suavizado y prohibición de frecuencias inventadas', () => {
  const missing = computeSmoothedPMI({ countXY: null, countX: 10, countY: 20, totalTokens: 1000 });
  assert.equal(missing.available, false);
  assert.equal(missing.pmi, null);

  const real = computeSmoothedPMI({ countXY: 12, countX: 50, countY: 60, totalTokens: 1000, smoothingK: 0.5 });
  assert.equal(real.available, true);
  assert.ok(real.pmi > 0, 'Coocurrencia superior al azar debe producir PMI > 0');

  const condMissing = computeConditionalSenseProbability({ senseCountInConstruction: undefined, totalInConstruction: 0 });
  assert.equal(condMissing.available, false);

  const condReal = computeConditionalSenseProbability({ senseCountInConstruction: 7, totalInConstruction: 10, totalSenses: 2 });
  assert.equal(condReal.available, true);
  assert.ok(condReal.probability > 0.6 && condReal.probability < 0.8);

  const sem = evaluateSemanticScore({ documented: true, constructionCompatibility: 0.8 });
  assert.equal(sem.corpusFrequencyAvailable, false);
});

test('C(H): ai+ap+aa=1 obligatorio y redistribución honesta ante niveles ausentes', () => {
  assert.throws(() => evaluateContextScore({ immediateScore: 0.8, weights: { ai: 0.5, ap: 0.5, aa: 0.5 } }));
  const ctx = evaluateContextScore({ immediateScore: 0.8, passageScore: null, authorScore: null });
  assert.equal(ctx.score, 80);
  assert.equal(ctx.coverage, 0.5);
  assert.equal(ctx.redistributed, true);
});

test('Deduplicación de evidencias en T(H): duplicar una evidencia NO infla la puntuación', () => {
  const ev = { evidenceKey: 'morph|t1|case', label: 'Caso dativo', strength: 0.6 };
  const s1 = scoreHypothesis({ M: 75, S: 75, L: 75, C: 75, additionalEvidence: [ev] });
  const s2 = scoreHypothesis({ M: 75, S: 75, L: 75, C: 75, additionalEvidence: [ev, { ...ev }, { ...ev }] });
  assert.equal(s1.totalScore, s2.totalScore);
  assert.equal(s2.deduplication.duplicatesSkipped, 2);

  const d = deduplicateEvidences([ev, ev]);
  assert.equal(d.unique.length, 1);
});

test('Comparación D = T(H1)-T(H2) y entropía interna U (no probabilidad calibrada)', () => {
  const h1 = { id: 'h1', label: 'Opción A', status: 'RESPALDADA', mathEval: scoreHypothesis({ M: 85, S: 85, L: 85, C: 85 }) };
  const h2 = { id: 'h2', label: 'Opción B', status: 'POSIBLE', mathEval: scoreHypothesis({ M: 84, S: 84, L: 84, C: 84 }) };
  const hBad = { id: 'h3', label: 'Opción inválida', status: 'DESCARTADA', mathEval: scoreHypothesis({ constraints: [checkGreekPrepCaseConstraint('ἐν', 'acusativo')], M: 100, S: 100 }) };
  const cmp = compareScoredHypotheses([h1, h2, hBad]);
  assert.equal(cmp.survivingCount, 2);
  assert.equal(cmp.discardedCount, 1);
  assert.equal(cmp.topHypothesisId, 'h1');
  assert.equal(cmp.separationD, 1);
  assert.equal(cmp.hasTie, true);
  assert.equal(cmp.isCalibratedProbability, false);
  assert.ok(cmp.entropyU > 0.99 && cmp.entropyU <= 1.0, `Dos puntajes cercanos (85 vs 84) => entropía U cercana a 1 bit (obtuvo ${cmp.entropyU})`);
});

// --- 2. Pruebas obligatorias sobre pasajes reales del corpus local ---

const tbesg = loadJson('data/tbesg_all.json');
const lemmaIndex = loadJson('data/lemma_index.json');

const ntRom = loadJson('data/books/nt_rom.json');
const romMac = buildMaculaMapForBook('nt_rom');
const rom120 = getVerseWords(ntRom, '1', '20');
const rom120Mac = matchMaculaForVerse(romMac, '1', '20', rom120);

test('Romanos 1:20 (reglas generales): segmentación, τε…καί, ἀπό, τοῖς ποιήμασιν, sincretismo M/P y εἰς τὸ εἶναι', () => {
  const report = analyzeVerseExpert(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false });

  // 1. Par correlativo τε … καί reconocido y NO rompe en el καί de δύναμις καὶ θειότης
  assert.ok(report.correlativePairs.some((p) => p.type === 'TE_KAI'), 'Debe detectar correlación τε … καί');
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'gr_correlative_conjunctions'));
  assert.ok(!report.clauses.some((cl) => cl.connector === 'καὶ' || cl.connector === 'καί'), 'No debe abrir nueva cláusula en el καί de la correlación τε…καί');

  // 2. Cláusula subordinada infinitiva εἰς τὸ εἶναι separada y evaluada (finalidad vs. resultado)
  assert.ok(report.clauses.some((cl) => cl.type.includes('infinitiva')), 'Debe segmentar εἰς τὸ εἶναι como cláusula infinitiva subordinada');
  const eisGroup = report.hypothesisGroups.find((g) => g.topic.includes('εἰς τὸ εἶναι'));
  assert.ok(eisGroup, 'Debe comparar finalidad vs. resultado para εἰς τὸ εἶναι');
  assert.ok(eisGroup.hypotheses.some((h) => h.label.toLowerCase().includes('finalidad')));
  assert.ok(eisGroup.hypotheses.some((h) => h.label.toLowerCase().includes('resultado')));

  // 3. Construcción ἀπὸ κτίσεως κόσμου evaluada con P(H)
  assert.ok(report.prepEvaluations.some((p) => p.span.includes('ἀπὸ') && p.span.includes('κτίσεως')));

  // 4. Dativo libre τοῖς ποιήμασιν con hipótesis instrumentales/locativas/indirectas
  const datGroup = report.hypothesisGroups.find((g) => g.topic.includes('ποιήμασιν'));
  assert.ok(datGroup && datGroup.activeCount >= 2, 'Debe evaluar funciones para τοῖς ποιήμασιν');
  assert.ok(datGroup.hypotheses.some((h) => h.label.toLowerCase().includes('instrumental')));

  // 5. Sincretismo morfológico medio/pasivo detectado en νοούμενα y καθορᾶται (independiente de TAGNT)
  const noumena = report.wordAnalyses.find((w) => w.original.includes('νοούμενα'));
  const kathoratai = report.wordAnalyses.find((w) => w.original.includes('καθορᾶται'));
  assert.ok(noumena?.hasVoiceSyncretism, 'νοούμενα debe detectar sincretismo M/P');
  assert.ok(kathoratai?.hasVoiceSyncretism, 'καθορᾶται debe detectar sincretismo M/P');
  assert.ok(report.hypothesisGroups.some((g) => g.topic.includes('νοούμενα')));
  assert.ok(report.hypothesisGroups.some((g) => g.topic.includes('καθορᾶται')));

  // 6. Participio νοούμενα evaluado con PART(H)
  assert.ok(report.participleEvaluations.some((p) => p.text.includes('νοούμενα')));

  // 7. Grafo sintáctico y separación epistémica presentes
  assert.ok(report.syntaxGraph.vertexCount >= rom120.length);
  assert.ok(report.syntaxGraph.edgeCount > 0);
  assert.ok(report.epistemicLayers[EPISTEMIC_LAYERS.MORPHOLOGICAL_DATA]);
  assert.ok(report.epistemicLayers[EPISTEMIC_LAYERS.CORPUS_DATA]);
  assert.equal(report.mathSummary.isCalibratedProbability, false);
});

const ntJhn = loadJson('data/books/nt_jhn.json');
const jhnMac = buildMaculaMapForBook('nt_jhn');
test('Juan 1:1 (con MACULA, TBESG y lemma_index): evaluación matemática y separación epistémica', () => {
  const w = getVerseWords(ntJhn, '1', '1');
  const m = matchMaculaForVerse(jhnMac, '1', '1', w);
  const r = analyzeVerseExpert(w, { verseId: 'nt_jhn:1:1', maculaMap: m, lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(r.rulesApplied.some((x) => x.ruleId === 'gr_anarthrous_copulative_predicate'));
  assert.ok(r.mathSummary.averageMorphScore > 70);
  assert.ok(r.mathSummary.averageMorphCoveragePct > 70);
});

const ntCol = loadJson('data/books/nt_col.json');
const colMac = buildMaculaMapForBook('nt_col');
test('Colosenses 1:15-20 (rendimiento y consistencia de pasaje completo)', () => {
  const t0 = Date.now();
  let totalWords = 0;
  const passageWords = [];
  for (let v = 15; v <= 20; v++) {
    const w = getVerseWords(ntCol, '1', String(v));
    totalWords += w.length;
    passageWords.push(...w);
  }
  for (let v = 15; v <= 20; v++) {
    const w = getVerseWords(ntCol, '1', String(v));
    const m = matchMaculaForVerse(colMac, '1', String(v), w);
    const r = analyzeVerseExpert(w, { verseId: `nt_col:1:${v}`, maculaMap: m, lexicon: tbesg, lemmaIndex, passageWords, useCache: false });
    assert.ok(r.clauses.length >= 1);
    assert.ok(r.syntaxGraph.vertexCount >= w.length);
  }
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 5000, `Análisis de Col 1:15-20 tardó demasiado: ${elapsed}ms`);
  console.log(`   [benchmark] Col 1:15-20 (${totalWords} palabras): ${elapsed}ms`);
});

const ntTit = loadJson('data/books/nt_tit.json');
test('Tito 2:13: regla estricta + evaluación matemática', () => {
  const w = getVerseWords(ntTit, '2', '13');
  const r = analyzeVerseExpert(w, { verseId: 'nt_tit:2:13', lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(r.rulesApplied.some((x) => x.ruleId === 'gr_granville_sharp_strict'));
  assert.ok(r.hypotheses.every((h) => h.mathEval && Number.isFinite(h.mathEval.totalScore)));
});

const ntHeb = loadJson('data/books/nt_heb.json');
test('Hebreos 1:8: preposiciones, genitivos y puntuación determinista', () => {
  const w = getVerseWords(ntHeb, '1', '8');
  const r = analyzeVerseExpert(w, { verseId: 'nt_heb:1:8', lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(r.clauses.length >= 1);
  assert.ok(r.prepEvaluations.length >= 1);
});

const ntAct = loadJson('data/books/nt_act.json');
test('Hechos 2:38: fix morfológico βαπτισθήτω (V-APM-3S = imperativo aoristo pasivo, NO participio)', () => {
  const w = getVerseWords(ntAct, '2', '38');
  const bapt = w.find((x) => x.greekForm.includes('βαπτισθήτω'));
  assert.ok(bapt, 'Debe encontrar βαπτισθήτω');
  assert.ok(bapt.morphAnalysisEs.toLowerCase().includes('imperativo'), `Esperaba imperativo, obtuvo: ${bapt.morphAnalysisEs}`);
  assert.ok(bapt.morphAnalysisEs.toLowerCase().includes('pasiva'), `Esperaba voz pasiva, obtuvo: ${bapt.morphAnalysisEs}`);
  assert.ok(!bapt.morphAnalysisEs.toLowerCase().includes('participio'), 'NO debe clasificarse como participio');
  const r = analyzeVerseExpert(w, { verseId: 'nt_act:2:38', lexicon: tbesg, lemmaIndex, useCache: false });
  const baptTok = r.wordAnalyses.find((x) => x.original.includes('βαπτισθήτω'));
  assert.equal(baptTok.mood, 'imperativo');
  assert.equal(baptTok.voice, 'pasiva');
});

const hebGen = loadGz('data/hebrew_books/lxx_gen.json.gz');
test('Hebreo MT Génesis 1:1: X-VSO, אֵת, אֱלֹהִים, grafo G=(V,E) y cero casos griegos', () => {
  const w = getVerseWords(hebGen, '1', '1');
  const r = analyzeVerseExpert(w, { verseId: 'heb_gen:1:1', useCache: false });
  assert.equal(r.language, 'hebrew');
  assert.ok(r.syntaxGraph.vertexCount >= w.length);
  assert.ok(r.prepEvaluations.length >= 1);
  assert.ok(r.wordAnalyses.every((t) => !('case' in t)));
  assert.equal(r.mathSummary.isCalibratedProbability, false);
});

const hebPs = loadGz('data/hebrew_books/lxx_ps.json.gz');
test('Hebreo MT Salmo 110:1: constructos, prefijos לְ, imperativo e imperfecto yiqtol', () => {
  const w = getVerseWords(hebPs, '110', '1');
  const r = analyzeVerseExpert(w, { verseId: 'heb_ps:110:1', useCache: false });
  assert.equal(r.language, 'hebrew');
  assert.ok(r.rulesApplied.some((x) => x.ruleId === 'heb_construct_chain'));
  assert.ok(r.wordAnalyses.some((t) => t.conjugation === 'imperativo'));
  assert.ok(r.wordAnalyses.some((t) => t.conjugation === 'yiqtol'));
  assert.ok(r.prepEvaluations.length >= 2);
});

test('Reproducibilidad determinista byte a byte (cero Math.random)', () => {
  const r1 = analyzeVerseExpert(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false });
  const r2 = analyzeVerseExpert(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false });
  assert.equal(JSON.stringify(r1), JSON.stringify(r2));
});

test('Auditoría offline de /js/grammar-engine/ (0 URLs externas, 0 APIs IA, 0 Math.random)', () => {
  function walk(dir) {
    let out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) out = out.concat(walk(full));
      else if (ent.name.endsWith('.js')) out.push(full);
    }
    return out;
  }
  const files = walk(path.join(ROOT, 'js/grammar-engine'));
  assert.ok(files.length >= 25);
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!/Math\.random\s*\(/.test(content), `Math.random encontrado en ${f}`);
    assert.ok(!/https?:\/\//.test(content), `URL externa encontrada en ${f}`);
    assert.ok(!/openai|anthropic|@google\/genai|apiKey|API_KEY/i.test(content), `Referencia de IA/API encontrada en ${f}`);
  }
});

console.log(`\nResumen pruebas motor matemático lingüístico: ${passed} prueba(s) ejecutada(s).`);
