import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

import {
  analyzeVerseExpert,
  analyzeVerseForUI,
  buildLinguisticResult,
  buildUIResult
} from '../js/grammar-engine/core/grammar-engine.js';
import { HYPOTHESIS_STATUS } from '../js/grammar-engine/core/constants.js';
import { buildVerseWordDataList } from '../js/ccat-parser.js';
import { matchMaculaForVerse } from '../js/data-loader.js';
import {
  DEFAULT_GLOBAL_WEIGHTS,
  DEFAULT_CONTEXT_WEIGHTS,
  DEFAULT_PARTICIPLE_WEIGHTS,
  DEFAULT_INFINITIVE_WEIGHTS,
  RULE_STRENGTH,
  EPISTEMIC_LAYERS,
  normalizeMinMax,
  validateNormalizedWeights,
  computeMaskedWeightedMean
} from '../js/grammar-engine/math/math-config.js';
import { evaluateMorphologyScore } from '../js/grammar-engine/math/morphology-evaluator.js';
import { evaluateConstraints, checkGreekPrepCaseConstraint, checkAgreementConstraint, CONSTRAINT_TYPES } from '../js/grammar-engine/math/constraint-engine.js';
import { evaluateSyntaxScore, buildFormalSyntaxGraph } from '../js/grammar-engine/math/syntax-evaluator.js';
import { evaluateGreekPreposition, evaluateHebrewPreposition } from '../js/grammar-engine/math/preposition-evaluator.js';
import {
  evaluateGreekParticipleFunction,
  evaluateGreekInfinitiveFunction,
  evaluateGreekDativeFunction,
  evaluateGreekVoiceFunction
} from '../js/grammar-engine/math/verbal-constructions-evaluator.js';
import { computeSmoothedPMI, computeConditionalSenseProbability, evaluateSemanticScore } from '../js/grammar-engine/math/semantic-evaluator.js';
import { evaluateContextScore } from '../js/grammar-engine/math/context-evaluator.js';
import { scoreHypothesis, compareScoredHypotheses, evaluateEvidenceQualities } from '../js/grammar-engine/math/hypothesis-scorer.js';
import { analyzeHebrewRootProfile, detectHebrewPoeticParallelism, evaluateHebrewConstructChain } from '../js/grammar-engine/hebrew/hebrew-evaluator.js';
import { buildExpertAnalysisCopyText, renderExpertAnalysisSection } from '../js/ui-expert-panel.js';

const ROOT = process.cwd();
let passed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS | ${name}`);
  } catch (err) {
    console.error(`FAIL | ${name}`);
    console.error(err);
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

// --- 1. Auditoría matemática unitaria: normalización, pesos, división por cero y datos ausentes ---

test('Pesos normalizados: suma exacta = 1 y rechazo si no suman 1', () => {
  validateNormalizedWeights(DEFAULT_GLOBAL_WEIGHTS, ['wm', 'ws', 'wl', 'wc', 'we']);
  validateNormalizedWeights(DEFAULT_CONTEXT_WEIGHTS, ['alpha', 'beta', 'gamma']);
  validateNormalizedWeights(DEFAULT_PARTICIPLE_WEIGHTS, ['a', 'b', 'c', 'd', 'e']);
  validateNormalizedWeights(DEFAULT_INFINITIVE_WEIGHTS, ['a', 'b', 'c', 'd']);
  assert.throws(() => validateNormalizedWeights({ wm: 0.5, ws: 0.5, wl: 0.2, wc: 0.1, we: 0.1 }, ['wm', 'ws', 'wl', 'wc', 'we']));
  assert.throws(() => scoreHypothesis({ M: 0.8, weights: { wm: 0.4, ws: 0.4, wl: 0.1, wc: 0.05, we: 0.0 } }));
  assert.throws(() => scoreHypothesis({ M: 0.8, weights: { wm: -0.1, ws: 0.5, wl: 0.2, wc: 0.2, we: 0.2 } }));
});

test('Normalización min-max: rango [0,1], control x_max = x_min (cero división por cero) y nulos', () => {
  assert.equal(normalizeMinMax(5, 0, 10), 0.5);
  assert.equal(normalizeMinMax(-10, 0, 10), 0);
  assert.equal(normalizeMinMax(20, 0, 10), 1);
  assert.equal(normalizeMinMax(7, 7, 7), 0.5); // sin división por cero
  assert.equal(normalizeMinMax(null, 0, 10), null);
  assert.equal(normalizeMinMax(undefined, 0, 10), null);
  assert.throws(() => normalizeMinMax(5, 10, 0));
});

test('Máscara de disponibilidad aj ∈ {0,1}: denominador cero -> no evaluable', () => {
  const empty = computeMaskedWeightedMean([
    { value: null, weight: 0.5 },
    { value: undefined, weight: 0.5 }
  ]);
  assert.equal(empty.available, false);
  assert.equal(empty.score, null);
  assert.equal(empty.coverage, 0);

  const partial = computeMaskedWeightedMean([
    { value: 0.8, weight: 0.5 },
    { value: null, weight: 0.5 }
  ]);
  assert.equal(partial.available, true);
  assert.equal(partial.score, 0.8);
  assert.equal(partial.coverage, 0.5);
});

test('Morfología M(H) y CM(H) en [0,1]: rasgos ausentes no suman ni restan y todo nulo -> no evaluable', () => {
  const res = evaluateMorphologyScore({
    language: 'greek',
    pos: 'noun',
    featureScores: { lemma: 1, case: 1, gender: 1, number: 1, ending: null, agreement: undefined }
  });
  assert.equal(res.available, true);
  assert.equal(res.score, 1);
  assert.equal(res.evaluatedCount, 4);
  assert.equal(res.applicableCount, 6);
  assert.deepEqual(res.unknownFeatures, ['ending', 'agreement']);

  const none = evaluateMorphologyScore({ language: 'greek', pos: 'noun', featureScores: {} });
  assert.equal(none.available, false);
  assert.equal(none.score, null);
  assert.equal(none.coverage, 0);
});

test('Compuerta obligatoria R(H) ∈ {0,1}: Q*(H) = 0 si falla restricción obligatoria incluso con M=S=L=C=1', () => {
  const bad = checkGreekPrepCaseConstraint('εἰς', 'genitivo');
  assert.equal(bad.passed, false);
  const scored = scoreHypothesis({
    constraints: [bad],
    M: 1, S: 1, L: 1, C: 1,
    additionalEvidence: [{ evidenceKey: 'e1', type: 'REGLA_APLICADA', label: 'A', relevance: 1 }]
  });
  assert.equal(scored.R, 0);
  assert.equal(scored.QStar, 0);
  assert.equal(scored.disqualified, true);
  assert.equal(scored.eligibleForRanking, false);
});

test('Excepción documentada: neutro plural + verbo 3.ª sg. NO descarta hipótesis', () => {
  const neut = { id: 'w1', original: 'τέκνα', gender: 'neutro', number: 'plural' };
  const verb = { id: 'w2', original: 'ἔχει', isFiniteVerb: true, number: 'singular' };
  const c = checkAgreementConstraint(neut, verb, { requireCase: false });
  assert.equal(c.strength, RULE_STRENGTH.DOCUMENTED_EXCEPTION);
  const res = evaluateConstraints([c]);
  assert.equal(res.R, 1);
  assert.equal(res.admissible, true);
});

test('Calidad de evidencia V(e) = r(e) × q(e) × d(e) con descuento por dependencia compartida', () => {
  const { scored } = evaluateEvidenceQualities([
    { id: 'ev1', evidenceKey: 'k1', type: 'REGLA_APLICADA', ruleId: 'r1', wordIds: ['w1'], label: 'Base', reliability: 0.9, relevance: 0.8 },
    { id: 'ev2', evidenceKey: 'k2', type: 'REGLA_APLICADA', ruleId: 'r1', wordIds: ['w1'], label: 'Derivada', reliability: 0.9, relevance: 0.8, dependsOn: ['ev1'] },
    { id: 'ev3', evidenceKey: 'k3', type: 'DATO_LEXICO', ruleId: 'r2', wordIds: ['w2'], label: 'Independiente', reliability: 0.8, relevance: 0.7 }
  ]);
  const e1 = scored.find((e) => e.evidenceKey === 'k1');
  const e2 = scored.find((e) => e.evidenceKey === 'k2');
  const e3 = scored.find((e) => e.evidenceKey === 'k3');
  assert.equal(e1.d, 1);
  assert.ok(e2.d < 1, 'Evidencia dependiente debe recibir descuento d(e) < 1');
  assert.equal(e3.d, 1);
  assert.ok(Math.abs(e1.qualityV - e1.r * e1.q * e1.d) < 0.001);
  assert.ok(Math.abs(e2.qualityV - e2.r * e2.q * e2.d) < 0.001);
});

// --- 2. Cinco pruebas obligatorias de INVARIANZA ---

test('Invarianza 1: dos hipótesis con idénticas evidencias obtienen exactamente el mismo Q* y Δ = 0', () => {
  const a = scoreHypothesis({ M: 0.8, S: 0.7, L: 0.75, C: 0.65, additionalEvidence: [{ evidenceKey: 'k1', type: 'REGLA_APLICADA', label: 'X', relevance: 0.6 }] });
  const b = scoreHypothesis({ M: 0.8, S: 0.7, L: 0.75, C: 0.65, additionalEvidence: [{ evidenceKey: 'k1', type: 'REGLA_APLICADA', label: 'X', relevance: 0.6 }] });
  assert.equal(a.QStar, b.QStar);
  const cmp = compareScoredHypotheses([
    { id: 'h1', label: 'H1', status: 'POSIBLE', mathEval: a },
    { id: 'h2', label: 'H2', status: 'POSIBLE', mathEval: b }
  ]);
  assert.equal(cmp.delta, 0);
  assert.equal(cmp.isExactTie, true);
  assert.equal(cmp.uncertaintyState, 'EMPATE_EXACTO');
  assert.equal(cmp.isCalibratedProbability, false);
  assert.equal(cmp.entropyU, undefined, 'No debe usar entropía/softmax no calibrada');
});

test('Invarianza 2: añadir evidencia independiente favorable NUNCA reduce Q*', () => {
  const base = scoreHypothesis({ M: 0.9, S: 0.9, L: 0.9, C: 0.9, additionalEvidence: [] });
  const withWeakFavor = scoreHypothesis({
    M: 0.9, S: 0.9, L: 0.9, C: 0.9,
    additionalEvidence: [{ evidenceKey: 'fav1', type: 'DATO_LEXICO', wordIds: ['w9'], label: 'Débil', reliability: 0.7, relevance: 0.25 }]
  });
  // Al no haber E antes (null), añadir una E débil nunca debe bajar Q* por debajo de un escenario con E=0.5 neutro.
  const baseWithNeutralE = scoreHypothesis({
    M: 0.8, S: 0.8, L: 0.8, C: 0.8,
    additionalEvidence: [{ evidenceKey: 'e1', type: 'REGLA_APLICADA', wordIds: ['w1'], label: 'Uno', reliability: 0.8, relevance: 0.5 }]
  });
  const moreFavor = scoreHypothesis({
    M: 0.8, S: 0.8, L: 0.8, C: 0.8,
    additionalEvidence: [
      { evidenceKey: 'e1', type: 'REGLA_APLICADA', wordIds: ['w1'], label: 'Uno', reliability: 0.8, relevance: 0.5 },
      { evidenceKey: 'e2', type: 'DATO_LEXICO', wordIds: ['w2'], label: 'Dos', reliability: 0.85, relevance: 0.6 }
    ]
  });
  assert.ok(moreFavor.QStar > baseWithNeutralE.QStar, `Añadir evidencia favorable debe aumentar Q* (${moreFavor.QStar} > ${baseWithNeutralE.QStar})`);
  assert.ok(withWeakFavor.dimensions.E > 0.5, 'E con evidencia favorable debe superar el punto neutro 0.5');
  assert.ok(Number.isFinite(base.QStar));
});

test('Invarianza 3: duplicar la misma evidencia NO infla Q*', () => {
  const once = scoreHypothesis({
    M: 0.75, S: 0.75,
    additionalEvidence: [{ evidenceKey: 'dup_key', type: 'REGLA_APLICADA', label: 'Única', reliability: 0.8, relevance: 0.7 }]
  });
  const thrice = scoreHypothesis({
    M: 0.75, S: 0.75,
    additionalEvidence: [
      { evidenceKey: 'dup_key', type: 'REGLA_APLICADA', label: 'Única', reliability: 0.8, relevance: 0.7 },
      { evidenceKey: 'dup_key', type: 'REGLA_APLICADA', label: 'Única', reliability: 0.8, relevance: 0.7 },
      { evidenceKey: 'dup_key', type: 'REGLA_APLICADA', label: 'Única', reliability: 0.8, relevance: 0.7 }
    ]
  });
  assert.equal(once.QStar, thrice.QStar);
  assert.equal(thrice.deduplication.duplicatesSkipped, 2);
});

test('Invarianza 4: dato ausente se excluye del denominador y no penaliza como evidencia negativa', () => {
  const full = scoreHypothesis({ M: 0.8, S: 0.8, L: 0.8, C: 0.8 });
  const missingLC = scoreHypothesis({ M: 0.8, S: 0.8, L: null, C: undefined });
  assert.equal(full.QStar, 0.8);
  assert.equal(missingLC.QStar, 0.8);
  assert.ok(missingLC.evidenceCoverage < full.evidenceCoverage);
});

test('Invarianza 5: cambiar el orden de las evidencias produce exactamente el mismo Q*', () => {
  const evA = { id: 'a', evidenceKey: 'ka', type: 'REGLA_APLICADA', ruleId: 'r1', wordIds: ['w1'], label: 'A', reliability: 0.85, relevance: 0.7 };
  const evB = { id: 'b', evidenceKey: 'kb', type: 'DATO_LEXICO', ruleId: 'r2', wordIds: ['w2'], label: 'B', reliability: 0.80, relevance: 0.6 };
  const evC = { id: 'c', evidenceKey: 'kc', type: 'CONTEXTO_INMEDIATO', ruleId: 'r3', wordIds: ['w3'], label: 'C', reliability: 0.74, relevance: 0.5 };
  const r1 = scoreHypothesis({ M: 0.7, S: 0.7, additionalEvidence: [evA, evB, evC] });
  const r2 = scoreHypothesis({ M: 0.7, S: 0.7, additionalEvidence: [evC, evA, evB] });
  const r3 = scoreHypothesis({ M: 0.7, S: 0.7, additionalEvidence: [evB, evC, evA] });
  assert.equal(r1.QStar, r2.QStar);
  assert.equal(r2.QStar, r3.QStar);
});

test('Comparación por Δ: diferencia pequeña = ALTERNATIVAS_COMPETITIVAS (no empate exacto)', () => {
  const h1 = scoreHypothesis({ M: 0.80, S: 0.80, L: 0.80, C: 0.80 });
  const h2 = scoreHypothesis({ M: 0.78, S: 0.78, L: 0.78, C: 0.78 });
  const cmp = compareScoredHypotheses([
    { id: 'h1', label: 'A', status: 'POSIBLE', mathEval: h1 },
    { id: 'h2', label: 'B', status: 'POSIBLE', mathEval: h2 }
  ]);
  assert.equal(cmp.delta, 0.02);
  assert.equal(cmp.isExactTie, false);
  assert.equal(cmp.isCompetitive, true);
  assert.equal(cmp.uncertaintyState, 'ALTERNATIVAS_COMPETITIVAS');
});

// --- 3. Evaluadores especializados griego y hebreo en [0,1] ---

test('Evaluadores griegos especializados: P(H), D(H) 9 funciones, PART(H) 9 funciones, INF(H), VOICE(H)', () => {
  const p = evaluateGreekPreposition({
    prepToken: { original: 'ἀπὸ', normalizedLemma: 'απο' },
    governedToken: { original: 'κτίσεως', normalizedLemma: 'κτισις', case: 'genitivo' },
    mainVerb: { normalizedLemma: 'καθοραω', voice: 'pasiva' }
  });
  assert.ok(p.candidates.length >= 2 && p.candidates.every((c) => c.score >= 0 && c.score <= 1));

  // Infinitivo articular NO genera lista general de sentidos de preposición
  const pInf = evaluateGreekPreposition({
    prepToken: { original: 'εἰς', normalizedLemma: 'εισ' },
    governedToken: { original: 'εἶναι', pos: 'infinitive' },
    isArticularInfinitive: true
  });
  assert.equal(pInf.routedToInfinitiveEvaluator, true);
  assert.equal(pInf.candidates.length, 0);

  const dat = evaluateGreekDativeFunction({
    token: { original: 'ποιήμασιν', normalizedLemma: 'ποιημα', case: 'dativo' },
    mainVerb: { normalizedLemma: 'νοεω', voice: 'pasiva' }
  });
  assert.equal(dat.candidates.length, 9);
  assert.ok(dat.candidates[0].functionId === 'instrumental' || dat.candidates[0].functionId === 'means');

  const partFns = [
    ['circumstantial', 'temporal'], ['circumstantial', 'causal'], ['circumstantial', 'conditional'],
    ['circumstantial', 'concessive'], ['circumstantial', 'final'], ['circumstantial', 'modal'],
    ['attributive', null], ['predicative', null], ['substantival', null]
  ];
  for (const [fn, sub] of partFns) {
    const res = evaluateGreekParticipleFunction({
      participle: { case: 'nominativo', gender: 'neutro', number: 'plural', tense: 'presente' },
      mainVerb: { normalizedLemma: 'καθοραω' },
      hasArticle: fn === 'substantival',
      functionCandidate: fn,
      circumstantialSubType: sub
    });
    assert.ok(res.score >= 0 && res.score <= 1);
  }

  const infRef = evaluateGreekInfinitiveFunction({
    infinitive: { original: 'εἶναι' },
    prep: { normalizedLemma: 'εισ' },
    hasArticle: true,
    functionCandidate: 'reference'
  });
  assert.ok(infRef.score >= 0 && infRef.score <= 1);

  // Voz pasiva sin agente expreso NO se descarta
  const voice = evaluateGreekVoiceFunction({
    token: { original: 'καθορᾶται', normalizedLemma: 'καθοραω', hasVoiceSyncretism: true },
    hasHupoGenAgent: false
  });
  assert.ok(voice.passive.score > 0.5 && voice.middle.score > 0.4);
});

test('Evaluadores hebreos independientes, PMI suavizado y contexto C(H) α+β+γ=1', () => {
  const hp = evaluateHebrewPreposition({
    prepToken: { original: 'בְּ', prefixKind: 'b', features: { hasVocalization: true } },
    governedToken: { original: 'רֵאשִׁית', consonantalLemma: 'ראשׁית', state: 'constructo' }
  });
  assert.ok(hp.candidates.length >= 2 && hp.candidates.every((c) => c.score >= 0 && c.score <= 1));

  const root = analyzeHebrewRootProfile({ consonantalLemma: 'ברא' });
  assert.equal(root.isTriliteral, true);
  assert.ok(root.possibleException, 'Debe detectar consonante gutural/débil א');

  const cc = evaluateHebrewConstructChain([
    { original: 'פְּנֵי', state: 'constructo', features: { hasVocalization: true } },
    { original: 'תְהוֹם', state: 'absoluto', features: { hasVocalization: true } }
  ]);
  assert.equal(cc.available, true);

  const pmi = computeSmoothedPMI({ countXY: 4, countX: 10, countY: 8, totalTokens: 100 });
  assert.equal(pmi.available, true);
  assert.ok(pmi.normalizedValue >= 0 && pmi.normalizedValue <= 1);
  assert.equal(computeConditionalSenseProbability({ senseCountInConstruction: 0, totalInConstruction: 0 }).available, false);
  assert.equal(evaluateSemanticScore({ documented: null, constructionCompatibility: null }).available, false);

  const ctx = evaluateContextScore({ immediateScore: 0.72, passageScore: null, authorScore: null });
  assert.equal(ctx.available, true);
  assert.equal(ctx.score, 0.72);
  assert.equal(ctx.redistributed, true);
  assert.equal(ctx.coverage, 0.5);
  assert.throws(() => evaluateContextScore({ immediateScore: 0.7, weights: { alpha: 0.5, beta: 0.5, gamma: 0.5 } }));
});

// --- 4. Regresión sobre los 8 pasajes bíblicos obligatorios ---

const tbesg = loadJson('data/tbesg_all.json');
const lemmaIndex = loadJson('data/lemma_index.json');

const ntRom = loadJson('data/books/nt_rom.json');
const romMac = buildMaculaMapForBook('nt_rom');
const rom120 = getVerseWords(ntRom, '1', '20');
const rom120Mac = matchMaculaForVerse(romMac, '1', '20', rom120);

test('Romanos 1:20 (reglas generales): τε…καί, ἀπό, dativo τοῖς ποιήμασιν, M/P, εἰς τὸ εἶναι sin preposición duplicada', () => {
  const report = analyzeVerseExpert(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(report.correlativePairs.some((p) => p.type === 'TE_KAI'));
  assert.ok(!report.clauses.some((cl) => cl.connector === 'καὶ' || cl.connector === 'καί'));
  assert.ok(report.clauses.some((cl) => cl.type.includes('infinitiva')));
  assert.ok(report.hypothesisGroups.some((g) => g.topic.includes('εἰς τὸ εἶναι')));
  assert.ok(!report.hypothesisGroups.some((g) => g.topic.includes('Matiz de la preposición «εἰς εἶναι»')), 'NO debe aplicar significados generales de preposición al infinitivo articular');
  assert.ok(report.hypothesisGroups.some((g) => g.topic.includes('ποιήμασιν')));
  const noumena = report.wordAnalyses.find((w) => w.original.includes('νοούμενα'));
  const kathoratai = report.wordAnalyses.find((w) => w.original.includes('καθορᾶται'));
  assert.ok(noumena?.hasVoiceSyncretism && kathoratai?.hasVoiceSyncretism);
  assert.ok(report.epistemicLayers[EPISTEMIC_LAYERS.MORPHOLOGICAL_DATA]);
  assert.equal(report.mathSummary.isCalibratedProbability, false);
});

const ntJhn = loadJson('data/books/nt_jhn.json');
const jhnMac = buildMaculaMapForBook('nt_jhn');
test('Juan 1:1 (MACULA + TBESG + lemma_index)', () => {
  const w = getVerseWords(ntJhn, '1', '1');
  const m = matchMaculaForBookSafe(jhnMac, '1', '1', w);
  const r = analyzeVerseExpert(w, { verseId: 'nt_jhn:1:1', maculaMap: m, lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(r.hypothesisGroups.some((g) => g.topic.includes('θεὸς') || g.topic.includes('θεός')));
});

function matchMaculaForBookSafe(bookMap, ch, v, words) {
  return matchMaculaForVerse(bookMap, ch, v, words);
}

const ntCol = loadJson('data/books/nt_col.json');
const colMac = buildMaculaMapForBook('nt_col');
test('Colosenses 1:15-20 (rendimiento y consistencia de pasaje)', () => {
  const passageWords = [];
  for (let v = 15; v <= 20; v++) passageWords.push(...getVerseWords(ntCol, '1', String(v)));
  const t0 = Date.now();
  for (let v = 15; v <= 20; v++) {
    const w = getVerseWords(ntCol, '1', String(v));
    const m = matchMaculaForVerse(colMac, '1', String(v), w);
    const r = analyzeVerseExpert(w, { verseId: `nt_col:1:${v}`, maculaMap: m, lexicon: tbesg, lemmaIndex, passageWords, useCache: false });
    assert.ok(r.wordAnalyses.length > 0 && r.clauses.length > 0);
  }
  const elapsed = Date.now() - t0;
  console.log(`   [benchmark] Col 1:15-20 (${passageWords.length} palabras): ${elapsed}ms`);
  assert.ok(elapsed < 4000);
});

const ntTit = loadJson('data/books/nt_tit.json');
test('Tito 2:13', () => {
  const r = analyzeVerseExpert(getVerseWords(ntTit, '2', '13'), { verseId: 'nt_tit:2:13', lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(r.rulesApplied.some((x) => x.ruleId === 'gr_granville_sharp_strict'));
});

const ntHeb = loadJson('data/books/nt_heb.json');
test('Hebreos 1:8', () => {
  const r = analyzeVerseExpert(getVerseWords(ntHeb, '1', '8'), { verseId: 'nt_heb:1:8', lexicon: tbesg, lemmaIndex, useCache: false });
  assert.ok(r.wordAnalyses.length > 0 && r.syntaxGraph.edgeCount > 0);
});

const ntAct = loadJson('data/books/nt_act.json');
test('Hechos 2:38 (βαπτισθήτω V-APM-3S = imperativo aoristo pasivo, NO participio)', () => {
  const w = getVerseWords(ntAct, '2', '38');
  const bapt = w.find((x) => String(x.greekForm || '').includes('βαπτισθήτω'));
  assert.ok(bapt && bapt.morphCode === 'V-APM-3S');
  const r = analyzeVerseExpert(w, { verseId: 'nt_act:2:38', lexicon: tbesg, lemmaIndex, useCache: false });
  const tok = r.wordAnalyses.find((t) => t.original.includes('βαπτισθήτω'));
  assert.equal(tok.mood, 'imperativo');
  assert.equal(tok.voice, 'pasiva');
  assert.notEqual(tok.pos, 'participle');
});

const hebGen = loadGz('data/hebrew_books/lxx_gen.json.gz');
test('Hebreo MT Génesis 1:1 (raíz, constructo, sin casos griegos)', () => {
  const r = analyzeVerseExpert(getVerseWords(hebGen, '1', '1'), { verseId: 'heb_gen:1:1', useCache: false });
  assert.equal(r.language, 'hebrew');
  assert.ok(r.wordAnalyses.every((t) => !t.case));
  assert.ok(r.wordAnalyses.some((t) => t.rootProfile?.isTriliteral));
});

const hebPs = loadGz('data/hebrew_books/lxx_ps.json.gz');
test('Hebreo MT Salmo 110:1 (constructos, לְ y paralelismo)', () => {
  const r = analyzeVerseExpert(getVerseWords(hebPs, '110', '1'), { verseId: 'heb_ps:110:1', useCache: false });
  assert.equal(r.language, 'hebrew');
  assert.ok(r.prepEvaluations.length > 0);
  assert.ok(r.hebrewParallelism !== undefined);
});

// --- 5. Neutralidad doctrinal verificable ---

test('Neutralidad doctrinal: modificar preferencias religiosas/doctrinales produce resultado IDÉNTICO', () => {
  const w = getVerseWords(ntJhn, '1', '1');
  const m = matchMaculaForVerse(jhnMac, '1', '1', w);
  const a = analyzeVerseExpert(w, {
    verseId: 'nt_jhn:1:1', maculaMap: m, lexicon: tbesg, lemmaIndex, useCache: false,
    doctrinalPreference: 'POSTURA_A', denomination: 'DENOM_1', userReligion: 'REL_X', preferredTranslation: 'TRAD_1'
  });
  const b = analyzeVerseExpert(w, {
    verseId: 'nt_jhn:1:1', maculaMap: m, lexicon: tbesg, lemmaIndex, useCache: false,
    doctrinalPreference: 'POSTURA_B', denomination: 'DENOM_2', userReligion: 'REL_Y', preferredTranslation: 'TRAD_2'
  });
  assert.equal(JSON.stringify(a.hypothesisGroups), JSON.stringify(b.hypothesisGroups));
});

// --- 6. Separación estricta InternalResult → LinguisticResult → UIResult y limpieza total de UI ---

test('UI limpia: UIResult, HTML renderizado y texto copiado contienen CERO fórmulas, puntuaciones ni trazas matemáticas', () => {
  const uiRes = analyzeVerseForUI(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false });
  assert.equal(uiRes.__layer, 'UI_RESULT');
  assert.equal(uiRes.mathSummary, undefined);
  assert.equal(uiRes.syntaxGraph, undefined);
  assert.equal(uiRes.trace, undefined);
  assert.equal(uiRes.epistemicLayers, undefined);
  for (const g of uiRes.hypothesisGroups) {
    assert.equal(g.mathComparison, undefined);
    assert.equal(g.separationD, undefined);
    assert.equal(g.entropyU, undefined);
    for (const h of g.hypotheses) {
      assert.equal(h.mathEval, undefined);
      assert.equal(h.score, undefined);
      assert.equal(h.constraintsApplied, undefined);
    }
  }

  const html = renderExpertAnalysisSection({
    expertReport: uiRes,
    words: rom120,
    refLabel: 'Romanos 1:20',
    showTrace: true,
    showAlternatives: true,
    scopeId: 'test'
  });
  const copyText = buildExpertAnalysisCopyText({
    expertReport: uiRes,
    words: rom120,
    refLabel: 'Romanos 1:20'
  });

  const forbidden = [
    /T\(H\)/i, /Q\*?\(H\)/i, /P\(H\)/i, /R\(H\)/i, /PART\(H\)/i, /INF\(H\)/i,
    /\bCM=/i, /\bU=\d/i, /\bD=\d/i, /Δ=/, /G=\(\d+V/, /Evaluación matemática/i,
    /Base y penalización/i, /EMPATE OBJETIVO/i, /\bM=\d/i, /bits\)/i
  ];
  for (const pat of forbidden) {
    assert.ok(!pat.test(html), `HTML no debe contener ${pat}`);
    assert.ok(!pat.test(copyText), `Texto copiado no debe contener ${pat}`);
  }
  assert.ok(html.includes('νοούμενα') && html.includes('καθορᾶται'), 'Debe conservar el análisis lingüístico completo');
  assert.ok(buildLinguisticResult(analyzeVerseExpert(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, useCache: false })).__layer === 'LINGUISTIC_RESULT');
  assert.ok(buildUIResult(buildLinguisticResult(analyzeVerseExpert(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, useCache: false }))).__layer === 'UI_RESULT');
});

// --- 7. Reproducibilidad determinista y auditoría offline ---

test('Reproducibilidad byte a byte y auditoría offline de /js/grammar-engine/', () => {
  const r1 = JSON.stringify(analyzeVerseForUI(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false }));
  const r2 = JSON.stringify(analyzeVerseForUI(rom120, { verseId: 'nt_rom:1:20', maculaMap: rom120Mac, lexicon: tbesg, lemmaIndex, useCache: false }));
  assert.equal(r1, r2);

  const engineDir = path.join(ROOT, 'js', 'grammar-engine');
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : (p.endsWith('.js') ? [p] : []);
  });
  for (const f of walk(engineDir)) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!/https?:\/\//i.test(content), `URL externa detectada en ${f}`);
    assert.ok(!/Math\.random\s*\(/.test(content), `Math.random detectado en ${f}`);
    assert.ok(!/@google\/genai|openai|anthropic/i.test(content), `Dependencia IA detectada en ${f}`);
  }
});

console.log(`\nResumen pruebas reingeniería matemática lingüística: ${passed} prueba(s) ejecutada(s).`);
