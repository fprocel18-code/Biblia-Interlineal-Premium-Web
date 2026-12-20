import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

import { analyzeVerseExpert } from '../js/grammar-engine/core/grammar-engine.js';
import { HYPOTHESIS_STATUS, EXPLANATION_LEVELS } from '../js/grammar-engine/core/constants.js';
import { normalizeHebrewWord, normalizeGreekWord } from '../js/grammar-engine/core/normalization-engine.js';
import { pickExplanationLevel } from '../js/grammar-engine/core/explanation-builder.js';
import { buildVerseWordDataList } from '../js/ccat-parser.js';
import { matchMaculaForVerse } from '../js/data-loader.js';

const ROOT = process.cwd();
let passed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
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

// 1. Normalization non-destructive checks
test('Normalización hebrea preserva original, niqqud, cantilación, maqaf y sof pasuq', () => {
  const n = normalizeHebrewWord('אָֽרֶץ׃');
  assert.equal(n.original, 'אָֽרֶץ׃');
  assert.equal(n.consonantal, 'ארץ');
  assert.equal(n.features.hasVocalization, true);
  assert.equal(n.features.hasSofPasuq, true);
});

test('Normalización griega preserva original y detecta iota suscrita', () => {
  const n = normalizeGreekWord('ἀρχῇ');
  assert.equal(n.original, 'ἀρχῇ');
  assert.equal(n.normalizedKey, 'αρχη');
  assert.equal(n.features.hasIotaSubscript, true);
});

// 2. Real LXX Genesis 1:1
const lxxGen = loadJson('data/books/lxx_gen.json');
const lxxGen11 = getVerseWords(lxxGen, '1', '1');
test('Griego LXX Gn 1:1: morfología, árbol sintáctico, cláusulas y honestidad sobre ausencia de MACULA', () => {
  const report = analyzeVerseExpert(lxxGen11, { verseId: 'lxx_gen:1:1', useCache: false });
  assert.equal(report.language, 'greek');
  assert.equal(report.wordAnalyses.length, lxxGen11.length);
  assert.ok(report.clauses.length >= 1);
  assert.ok(report.syntaxTree.length >= 1);
  assert.equal(report.hasAnnotatedSyntaxCorpus, false);
  assert.ok(report.missingDataNotices.length >= 1, 'Debe informar falta de MACULA en LXX');
  assert.ok(report.hypotheses.length >= 1, 'Debe conservar matices preposicionales para ἐν');
  assert.ok(pickExplanationLevel(report.summaryExplanations, EXPLANATION_LEVELS.SIMPLE).length > 10);
  assert.ok(pickExplanationLevel(report.summaryExplanations, EXPLANATION_LEVELS.TECHNICAL).length > 10);
});

// 3. Real NT John 1:1 with MACULA annotations
const ntJhn = loadJson('data/books/nt_jhn.json');
const jhnMac = buildMaculaMapForBook('nt_jhn');
const jhn11 = getVerseWords(ntJhn, '1', '1');
const jhn11Mac = matchMaculaForVerse(jhnMac, '1', '1', jhn11);
test('Griego NT Jn 1:1 (con MACULA): preserva hipótesis cualitativa, definida e indefinida sin forzar una sola', () => {
  const report = analyzeVerseExpert(jhn11, { verseId: 'nt_jhn:1:1', maculaMap: jhn11Mac, useCache: false });
  assert.equal(report.hasAnnotatedSyntaxCorpus, true);
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'gr_anarthrous_copulative_predicate'));
  const colwellGroup = report.hypothesisGroups.find((g) => g.topic.includes('θεὸς') || g.topic.includes('predicado anartro'));
  assert.ok(colwellGroup, 'Debe crear grupo de hipótesis para predicado anartro preverbal');
  assert.ok(colwellGroup.activeCount >= 3, `Debe mantener >=3 alternativas activas (tuvo ${colwellGroup.activeCount})`);
  assert.ok(colwellGroup.hypotheses.some((h) => h.label.toLowerCase().includes('cualitativa')));
  assert.ok(colwellGroup.hypotheses.some((h) => h.label.toLowerCase().includes('definida')));
  assert.ok(colwellGroup.hypotheses.some((h) => h.label.toLowerCase().includes('indefinida')));
  assert.ok(report.trace.steps.length >= 2);
});

// 4. Real NT Titus 2:13 (Granville Sharp formal condition)
const ntTit = loadJson('data/books/nt_tit.json');
const tit213 = getVerseWords(ntTit, '2', '13');
test('Griego NT Tito 2:13: evalúa estrictamente patrón artículo único + καί y conserva alternativas', () => {
  const report = analyzeVerseExpert(tit213, { verseId: 'nt_tit:2:13', useCache: false });
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'gr_granville_sharp_strict'));
  const gsGroup = report.hypothesisGroups.find((g) => g.topic.includes('καί'));
  assert.ok(gsGroup, 'Debe generar grupo de hipótesis para artículo único + καί');
  assert.ok(gsGroup.total >= 2);
});

// 5. Synthetic contradiction test: Granville Sharp with PLURAL nouns MUST be DISCARDED with justification
test('Contradicción verificable: patrón artículo único + καί con PLURALES debe descartarse con justificación', () => {
  const pluralWords = [
    { id: 't1', position: 1, greekForm: 'οἱ', lemma: 'ὁ', morphCode: 'RA  NPM', morphAnalysisEs: 'Artículo determinado, nominativo plural masculino', glossEs: 'los', corpusSource: 'NT' },
    { id: 't2', position: 2, greekForm: 'ἀπόστολοι', lemma: 'ἀπόστολος', morphCode: 'N2  NPM', morphAnalysisEs: 'Sustantivo (2.ª decl.), nominativo plural masculino', glossEs: 'apóstoles', corpusSource: 'NT' },
    { id: 't3', position: 3, greekForm: 'καὶ', lemma: 'καί', morphCode: 'C', morphAnalysisEs: 'Conjunción', glossEs: 'y', corpusSource: 'NT' },
    { id: 't4', position: 4, greekForm: 'προφῆται', lemma: 'προφήτης', morphCode: 'N1  NPM', morphAnalysisEs: 'Sustantivo (1.ª decl.), nominativo plural masculino', glossEs: 'profetas', corpusSource: 'NT' }
  ];
  const report = analyzeVerseExpert(pluralWords, { verseId: 'test:gs_plural', useCache: false });
  const discarded = report.hypotheses.find((h) => h.status === HYPOTHESIS_STATUS.DISCARDED);
  assert.ok(discarded, 'Debe marcar DESCARTADA la aplicación automática en plural');
  assert.ok(discarded.contradictions.length >= 1);
  assert.ok(discarded.contradictions[0].conditionFailed.toLowerCase().includes('plural'));
});

// 6. Synthetic ambiguity tests: M/P voice & double negation οὐ μή & tie detection
test('Ambigüedad morfológica: voz M/P y doble negación οὐ μή conservadas explícitamente', () => {
  const words = [
    { id: 'w1', position: 1, greekForm: 'οὐ', lemma: 'οὐ', morphCode: 'PRT', morphAnalysisEs: 'Partícula', glossEs: 'no', corpusSource: 'NT' },
    { id: 'w2', position: 2, greekForm: 'μὴ', lemma: 'μή', morphCode: 'PRT', morphAnalysisEs: 'Partícula', glossEs: 'no', corpusSource: 'NT' },
    { id: 'w3', position: 3, greekForm: 'λύεται', lemma: 'λύω', morphCode: 'V-PIM/P-3S', morphAnalysisEs: 'Verbo, presente, voz media o pasiva, indicativo, 3.ª persona singular', glossEs: 'desata/es desatado', corpusSource: 'NT' }
  ];
  const report = analyzeVerseExpert(words, { verseId: 'test:mp_neg', useCache: false });
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'gr_double_negation'));
  const voiceGroup = report.hypothesisGroups.find((g) => g.topic.includes('Voz verbal ambigua'));
  assert.ok(voiceGroup && voiceGroup.hasTie, 'Debe detectar empate objetivo entre voz media y pasiva');
});

// 7. Real Hebrew Genesis 1:1
const hebGen = loadGz('data/hebrew_books/lxx_gen.json.gz');
const hebGen11 = getVerseWords(hebGen, '1', '1');
test('Hebreo MT Gn 1:1: X-VSO, אֵת, אֱלֹהִים plural+3ms, Qatal y transparencia de corpus faltante', () => {
  const report = analyzeVerseExpert(hebGen11, { verseId: 'heb_gen:1:1', useCache: false });
  assert.equal(report.language, 'hebrew');
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'heb_et_direct_object'));
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'heb_elohim_agreement'));
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'heb_clause_order_vso_nominal'));
  assert.equal(report.hasAnnotatedSyntaxCorpus, false);
  assert.ok(report.missingDataNotices.some((m) => m.category === 'CORPUS_SINTACTICO_HEBREO'));
  // Ensure no Greek cases leaked into Hebrew word analyses
  assert.ok(report.wordAnalyses.every((w) => !('case' in w)), 'No debe aplicar casos griegos al hebreo');
});

// 8. Real Hebrew Genesis 1:2 (construct chain רוּחַ אֱלֹהִים)
const hebGen12 = getVerseWords(hebGen, '1', '2');
test('Hebreo MT Gn 1:2: detecta cadena constructa con alternativas semánticas abiertas', () => {
  const report = analyzeVerseExpert(hebGen12, { verseId: 'heb_gen:1:2', useCache: false });
  const ccRule = report.rulesApplied.find((r) => r.ruleId === 'heb_construct_chain');
  assert.ok(ccRule, 'Debe detectar cadena constructa en Gn 1:2');
  const ccGroup = report.hypothesisGroups.find((g) => g.topic.includes('constructa'));
  assert.ok(ccGroup && ccGroup.activeCount >= 2);
});

// 9. Real Hebrew Genesis 2:17 (cognate infinitive absolute מֹות תָּמוּת · H4191)
const hebGen217 = getVerseWords(hebGen, '2', '17');
test('Hebreo MT Gn 2:17: detecta infinitivo absoluto enfático מֹות תָּמוּת (misma raíz H4191)', () => {
  const report = analyzeVerseExpert(hebGen217, { verseId: 'heb_gen:2:17', useCache: false });
  assert.ok(report.rulesApplied.some((r) => r.ruleId === 'heb_cognate_infinitive_absolute'));
  assert.ok(report.constructions.some((c) => c.type === 'INFINITIVO_ABSOLUTO_ENFATICO'));
});

// 10. Reproducibility check
test('Reproducibilidad: mismo versículo produce misma estructura y decisiones', () => {
  const r1 = analyzeVerseExpert(jhn11, { verseId: 'nt_jhn:1:1', maculaMap: jhn11Mac, useCache: false });
  const r2 = analyzeVerseExpert(jhn11, { verseId: 'nt_jhn:1:1', maculaMap: jhn11Mac, useCache: false });
  assert.deepEqual(r1.rulesApplied.map((r) => r.ruleId), r2.rulesApplied.map((r) => r.ruleId));
  assert.deepEqual(r1.hypotheses.map((h) => [h.id, h.status]), r2.hypotheses.map((h) => [h.id, h.status]));
  assert.deepEqual(r1.trace.steps.map((s) => s.title), r2.trace.steps.map((s) => s.title));
});

console.log(`\nResumen pruebas motor gramatical experto: ${passed} prueba(s) ejecutada(s).`);
