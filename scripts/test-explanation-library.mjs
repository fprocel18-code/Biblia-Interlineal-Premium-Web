import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

import {
  MASTER_EXPLANATION_ENTRIES,
  EXPLANATION_LIBRARY_STATS,
  getExplanationEntry,
  registerExplanationEntry,
  resolveTemplatePlaceholders
} from '../js/grammar-engine/core/explanation-library.js';
import {
  selectVerseLibraryExplanations,
  selectWordLibraryExplanation
} from '../js/grammar-engine/core/explanation-selector.js';
import { analyzeVerseForUI } from '../js/grammar-engine/core/grammar-engine.js';
import { buildVerseWordDataList } from '../js/ccat-parser.js';
import { buildWordSyntaxDetail } from '../js/syntax-analyzer.js';
import { matchMaculaForVerse } from '../js/data-loader.js';
import { renderExpertAnalysisSection, buildExpertAnalysisCopyText } from '../js/ui-expert-panel.js';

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

const tbesg = loadJson('data/tbesg_all.json');
const lemmaIndex = loadJson('data/lemma_index.json');

const ALL_PLACEHOLDERS = [...new Set(MASTER_EXPLANATION_ENTRIES.flatMap((e) => e.placeholders || []))];
const PLACEHOLDER_RE = new RegExp(`\\[(?:${ALL_PLACEHOLDERS.join('|')})\\]`);
const MATH_FORBIDDEN = [
  /T\(H\)/i, /Q\*?\(H\)/i, /P\(H\)/i, /R\(H\)/i, /PART\(H\)/i, /INF\(H\)/i,
  /\bCM=/i, /\bU=\d/i, /\bD=\d/i, /Δ=/, /G=\(\d+V/, /Evaluación matemática/i,
  /Base y penalización/i, /EMPATE OBJETIVO/i, /\bM=\d/i, /bits\)/i
];

function assertCleanOutput(html, copyText, label) {
  assert.ok(!PLACEHOLDER_RE.test(html), `${label}: HTML contiene variable literal sin sustituir: ${html.match(PLACEHOLDER_RE)?.[0]}`);
  assert.ok(!PLACEHOLDER_RE.test(copyText), `${label}: copyText contiene variable literal sin sustituir: ${copyText.match(PLACEHOLDER_RE)?.[0]}`);
  for (const pat of MATH_FORBIDDEN) {
    assert.ok(!pat.test(html), `${label}: HTML contiene fórmula prohibida ${pat}`);
    assert.ok(!pat.test(copyText), `${label}: copyText contiene fórmula prohibida ${pat}`);
  }
}

// 1. Integridad estructural de las 276 entradas
test('Biblioteca completa: 276/276 entradas válidas, sin vacíos ni duplicados', () => {
  assert.equal(EXPLANATION_LIBRARY_STATS.totalEntries, 276);
  assert.equal(MASTER_EXPLANATION_ENTRIES.length, 276);
  for (let i = 1; i <= 276; i++) {
    const e = getExplanationEntry(i);
    assert.ok(e, `Falta entrada #${i}`);
    assert.ok(e.title.length > 0 && e.paragraphs.length > 0, `Entrada #${i} vacía`);
    assert.ok(['greek', 'hebrew', 'both'].includes(e.language), `Idioma inválido en #${i}`);
    assert.ok([1, 2, 3].includes(e.level), `Nivel inválido en #${i}`);
  }
});

// 2. Extensibilidad sin tocar el motor principal
test('Extensibilidad: registerExplanationEntry agrega nuevas entradas sin modificar el motor', () => {
  registerExplanationEntry({
    id: 9001,
    category: 'didactic',
    language: 'both',
    level: 1,
    tags: ['test:ext'],
    title: 'Prueba de extensión',
    paragraphs: ['Texto de prueba para verificar extensibilidad.']
  });
  assert.equal(getExplanationEntry(9001)?.title, 'Prueba de extensión');
});

// 3. Sustitución segura de variables dinámicas (cero marcadores residuales, cero invención)
test('Plantillas dinámicas: omite oraciones con variables faltantes y nunca deja [VAR] literal', () => {
  const tpl = getExplanationEntry(251);
  const out = resolveTemplatePlaceholders(tpl.paragraphs, {
    PALABRA: '«λόγος»',
    LEMA: '«λόγος»',
    CATEGORÍA_GRAMATICAL: 'sustantivo',
    CARACTERÍSTICAS: 'nominativo singular masculino',
    FUNCIÓN: 'sujeto'
  });
  const joined = out.join(' ');
  assert.ok(joined.includes('«λόγος»'));
  assert.ok(!PLACEHOLDER_RE.test(joined), `Quedó marcador sin sustituir: ${joined}`);
});

// 4. Los 8 pasajes obligatorios
const ntJhn = loadJson('data/books/nt_jhn.json');
const jhnMac = buildMaculaMapForBook('nt_jhn');
test('Juan 1:1 — selección pertinente (predicado anartro), 3 niveles y UI limpia', () => {
  const w = getVerseWords(ntJhn, '1', '1');
  const r = analyzeVerseForUI(w, { verseId: 'nt_jhn:1:1', maculaMap: matchMaculaForVerse(jhnMac, '1', '1', w), lexicon: tbesg, lemmaIndex, useCache: false });
  const g1 = selectVerseLibraryExplanations(r, { refLabel: 'Juan 1:1', depth: 1 });
  const g3 = selectVerseLibraryExplanations(r, { refLabel: 'Juan 1:1', depth: 3 });
  assert.ok(g1.entries.length >= 1 && g1.entries.length <= 6, 'Debe seleccionar un subconjunto acotado');
  assert.ok(g3.allMatchedIds.includes(113) || g3.allMatchedIds.includes(114) || g3.allMatchedIds.includes(115), 'Debe detectar predicado nominal anartro');
  assert.ok(g3.entries[0].contextual.length >= g1.entries[0].brief.length);
  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Juan 1:1', showGuide: true, guideDepth: 3, scopeId: 'jhn11' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Juan 1:1' });
  assertCleanOutput(html, copy, 'Juan 1:1');
  assert.ok(html.includes('Guía lingüística aplicada'));
  assert.ok(html.includes('Profundidad:'));

  // Regresión específica: θεὸς (palabra 14) NO debe tomar τὸν (palabra 11) de la cláusula anterior
  const theos = w[13];
  const detNoMac = buildWordSyntaxDetail(theos, w, null);
  assert.ok(detNoMac.contextualRole.toLowerCase().includes('predicado nominal'), 'θεὸς sin MACULA debe reconocerse como predicado nominal');
  assert.ok(!detNoMac.contextualExplanation.includes('artículo lo señalan'), 'No debe atribuir artículo a θεὸς');
  assert.ok(detNoMac.dummiesWordSummary.includes('sujeto de la oración es «λόγος»'), 'Debe aclarar que λόγος es el sujeto y θεὸς el predicado');
  const cl3NoMac = analyzeVerseForUI(w, { verseId: 'nt_jhn:1:1', useCache: false }).clauseAnalyses[2];
  assert.ok(cl3NoMac.children.find((c) => c.text === 'θεὸς')?.role.includes('predicado nominal'));
  assert.ok(cl3NoMac.children.find((c) => c.text === 'λόγος')?.role.includes('sujeto'));
});

const ntRom = loadJson('data/books/nt_rom.json');
const romMac = buildMaculaMapForBook('nt_rom');
test('Romanos 1:20 — selecciona #120 (θειότης), #57 (εἰς τὸ + inf.), #83 (τε…καί), #43 (neutro pl.) y sin repetición en palabra', () => {
  const w = getVerseWords(ntRom, '1', '20');
  const r = analyzeVerseForUI(w, { verseId: 'nt_rom:1:20', maculaMap: matchMaculaForVerse(romMac, '1', '20', w), lexicon: tbesg, lemmaIndex, useCache: false });
  const g = selectVerseLibraryExplanations(r, { refLabel: 'Romanos 1:20', depth: 3 });
  assert.ok(g.usedIds.includes(120), 'Debe incluir #120 (θεότης vs θειότης)');
  assert.ok(g.usedIds.includes(57), 'Debe incluir #57 (εἰς τὸ + infinitivo)');
  assert.ok(g.usedIds.includes(83), 'Debe incluir #83 (τε…καί)');
  assert.ok(g.usedIds.includes(43), 'Debe incluir #43 (neutro plural + 3.ª sg.)');
  assert.ok(g.glossary.length >= 1, 'Debe incluir glosario de términos técnicos');

  // Verificar anti-repetición en palabra θειότης
  const theiotes = r.wordAnalyses.find((t) => t.original.includes('θειότης'));
  assert.ok(theiotes);
  const wExp = selectWordLibraryExplanation(theiotes, r, { depth: 2, excludeIds: g.usedIds });
  assert.equal(wExp.alreadyCoveredInVerse, true, 'No debe repetir #120 si ya se mostró a nivel de versículo');
  assert.ok(!PLACEHOLDER_RE.test(wExp.templateText), 'Plantilla de palabra sin marcadores residuales');

  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Romanos 1:20', showGuide: true, guideDepth: 3, scopeId: 'rom120' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Romanos 1:20' });
  assertCleanOutput(html, copy, 'Romanos 1:20');
  assert.ok(html.includes('θεότης') && html.includes('θειότης'), 'Debe conservar diacríticos griegos');
});

const ntCol = loadJson('data/books/nt_col.json');
const colMac = buildMaculaMapForBook('nt_col');
test('Colosenses 1:15-20 — selección coherente y libre de errores en todo el pasaje', () => {
  for (let v = 15; v <= 20; v++) {
    const w = getVerseWords(ntCol, '1', String(v));
    const r = analyzeVerseForUI(w, { verseId: `nt_col:1:${v}`, maculaMap: matchMaculaForVerse(colMac, '1', String(v), w), lexicon: tbesg, lemmaIndex, useCache: false });
    const g = selectVerseLibraryExplanations(r, { refLabel: `Colosenses 1:${v}`, depth: 2 });
    assert.ok(g.entries.length >= 1 && g.entries.length <= 10);
    const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: `Colosenses 1:${v}`, showGuide: true, guideDepth: 2, scopeId: `col1${v}` });
    const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: `Colosenses 1:${v}` });
    assertCleanOutput(html, copy, `Colosenses 1:${v}`);
  }
});

const ntTit = loadJson('data/books/nt_tit.json');
test('Tito 2:13 — artículo único en coordinación y UI limpia', () => {
  const w = getVerseWords(ntTit, '2', '13');
  const r = analyzeVerseForUI(w, { verseId: 'nt_tit:2:13', lexicon: tbesg, lemmaIndex, useCache: false });
  const g = selectVerseLibraryExplanations(r, { refLabel: 'Tito 2:13', depth: 3 });
  assert.ok(g.usedIds.includes(118), 'Debe incluir #118 (artículo único en coordinación)');
  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Tito 2:13', showGuide: true, guideDepth: 3, scopeId: 'tit213' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Tito 2:13' });
  assertCleanOutput(html, copy, 'Tito 2:13');
});

const ntHeb = loadJson('data/books/nt_heb.json');
test('Hebreos 1:8 — selección coherente y UI limpia', () => {
  const w = getVerseWords(ntHeb, '1', '8');
  const r = analyzeVerseForUI(w, { verseId: 'nt_heb:1:8', lexicon: tbesg, lemmaIndex, useCache: false });
  const g = selectVerseLibraryExplanations(r, { refLabel: 'Hebreos 1:8', depth: 2 });
  assert.ok(g.entries.length >= 1);
  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Hebreos 1:8', showGuide: true, guideDepth: 2, scopeId: 'heb18' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Hebreos 1:8' });
  assertCleanOutput(html, copy, 'Hebreos 1:8');
});

const ntAct = loadJson('data/books/nt_act.json');
test('Hechos 2:38 — selecciona imperativo (#37) y no participio falso para βαπτισθήτω', () => {
  const w = getVerseWords(ntAct, '2', '38');
  const r = analyzeVerseForUI(w, { verseId: 'nt_act:2:38', lexicon: tbesg, lemmaIndex, useCache: false });
  const g = selectVerseLibraryExplanations(r, { refLabel: 'Hechos 2:38', depth: 3 });
  assert.ok(g.usedIds.includes(37), 'Debe incluir #37 (modo imperativo)');
  const bapt = r.wordAnalyses.find((t) => t.original.includes('βαπτισθήτω'));
  const wExp = selectWordLibraryExplanation(bapt, r, { depth: 2, excludeIds: [] });
  assert.equal(wExp.templateId, 253, 'βαπτισθήτω debe usar plantilla verbal #253');
  assert.ok(wExp.templateText.includes('imperativo'), 'Debe describir el modo imperativo');
  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Hechos 2:38', showGuide: true, guideDepth: 3, scopeId: 'act238' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Hechos 2:38' });
  assertCleanOutput(html, copy, 'Hechos 2:38');
});

const hebGen = loadGz('data/hebrew_books/lxx_gen.json.gz');
test('Hebreo MT Génesis 1:1 — explicaciones hebreas (raíz/concordancia/binyan Qal), niqqud preservado', () => {
  const w = getVerseWords(hebGen, '1', '1');
  const r = analyzeVerseForUI(w, { verseId: 'heb_gen:1:1', useCache: false });
  const g = selectVerseLibraryExplanations(r, { refLabel: 'Génesis 1:1', depth: 3 });
  assert.ok(g.entries.every((e) => e.language === 'hebrew' || e.language === 'both'), 'No debe mezclar explicaciones exclusivas de griego');
  assert.ok(g.usedIds.includes(134) || g.usedIds.includes(126) || g.usedIds.includes(144), 'Debe seleccionar explicaciones hebreas pertinentes');
  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Génesis 1:1', showGuide: true, guideDepth: 3, scopeId: 'gen11' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Génesis 1:1' });
  assertCleanOutput(html, copy, 'Génesis 1:1');
  assert.ok(html.includes('בָּרָ֣א') || html.includes('בְּרֵאשִׁית') || html.includes('אֱלֹהִ֑ים'), 'Debe preservar vocalización/niqqud');
});

const hebPs = loadGz('data/hebrew_books/lxx_ps.json.gz');
test('Hebreo MT Salmo 110:1 — explicaciones hebreas y UI limpia', () => {
  const w = getVerseWords(hebPs, '110', '1');
  const r = analyzeVerseForUI(w, { verseId: 'heb_ps:110:1', useCache: false });
  const g = selectVerseLibraryExplanations(r, { refLabel: 'Salmo 110:1', depth: 3 });
  assert.ok(g.entries.every((e) => e.language === 'hebrew' || e.language === 'both'));
  assert.ok(g.entries.length >= 1);
  const html = renderExpertAnalysisSection({ expertReport: r, words: w, refLabel: 'Salmo 110:1', showGuide: true, guideDepth: 3, scopeId: 'ps1101' });
  const copy = buildExpertAnalysisCopyText({ expertReport: r, words: w, refLabel: 'Salmo 110:1' });
  assertCleanOutput(html, copy, 'Salmo 110:1');
});

// 5. Auditoría offline de los nuevos módulos
test('Auditoría offline: cero URLs externas, cero Math.random, cero IA en la biblioteca y selector', () => {
  for (const rel of ['js/grammar-engine/core/explanation-library.js', 'js/grammar-engine/core/explanation-selector.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/https?:\/\//i.test(content), `URL externa en ${rel}`);
    assert.ok(!/Math\.random\s*\(/.test(content), `Math.random en ${rel}`);
    assert.ok(!/@google\/genai|openai|anthropic/i.test(content), `Dependencia IA en ${rel}`);
  }
});

console.log(`\nResumen pruebas Biblioteca Maestra de Explicaciones: ${passed} prueba(s) ejecutada(s).`);
