import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
globalThis.fetch = async (url) => {
  const raw = String(url).replace(/^\.\//, '').split('?')[0];
  const full = path.join(ROOT, raw);
  if (!fs.existsSync(full)) return new Response('Not found', { status: 404 });
  const buf = fs.readFileSync(full);
  return new Response(buf, {
    status: 200,
    headers: { 'Content-Type': raw.endsWith('.gz') ? 'application/gzip' : 'application/json; charset=utf-8' }
  });
};

const dl = await import('../js/data-loader.js');
const ccat = await import('../js/ccat-parser.js');
const mac = await import('../js/macula-repo.js');
const syn = await import('../js/syntax-analyzer.js');
const ge = await import('../js/grammar-engine/index.js');

const allRules = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/greek_grammar_rules.json'), 'utf8'));
assert.equal(allRules.length, 54, 'Deben existir las 54 reglas gramaticales');

// Ensure typo fixed
const datRule = allRules.find((r) => r.id === 'caso_dativo');
assert.ok(datRule && datRule.detailedExplanation.includes('absorbió'), 'El typo absorbio debe estar corregido');

const REQUIRED_PASSAGES = [
  ['nt_jhn', 'LXX', '1', '1', 'Juan 1:1', { minAligned: 15, expectEval: true, expectConstructions: ['gr_colwell_pred_nom'] }],
  ['nt_jhn', 'LXX', '3', '2', 'Juan 3:2', { minAligned: 10, expectEval: true }],
  ['nt_jhn', 'LXX', '1', '14', 'Juan 1:14', { minAligned: 12, expectEval: true }],
  ['nt_heb', 'LXX', '1', '8', 'Hebreos 1:8', { minAligned: 12, expectEval: true }],
  ['nt_rom', 'LXX', '9', '5', 'Romanos 9:5', { minAligned: 10, expectEval: true }],
  ['nt_col', 'LXX', '1', '15', 'Colosenses 1:15', { minAligned: 8, expectEval: true }],
  ['nt_col', 'LXX', '1', '16', 'Colosenses 1:16', { minAligned: 15, expectEval: true }],
  ['nt_tit', 'LXX', '2', '13', 'Tito 2:13', { minAligned: 12, expectEval: true, expectConstructions: ['gr_granville_sharp'] }],
  ['lxx_gen', 'HEBREW', '1', '1', 'Génesis 1:1', { minAligned: 6, expectEval: true, expectConstructions: ['heb_qatal', 'heb_et_marker'] }],
  ['lxx_ps', 'HEBREW', '45', '6', 'Salmo 45:6 (MT 45:7)', { minAligned: 4, expectEval: true }],
  ['lxx_ps', 'HEBREW', '45', '7', 'Salmo 45:7 (MT 45:8)', { minAligned: 6 }],
  ['lxx_ps', 'HEBREW', '110', '1', 'Salmo 110:1', { minAligned: 6, expectEval: true }],
  ['lxx_isa', 'HEBREW', '9', '6', 'Isaías 9:6 (MT 9:5)', { minAligned: 10, expectEval: true }],
  ['lxx_mic', 'HEBREW', '5', '2', 'Miqueas 5:2 (MT 5:1)', { minAligned: 8, expectEval: true }]
];

let passed = 0;
for (const [bookId, ed, ch, vs, label, expect] of REQUIRED_PASSAGES) {
  const book = await dl.loadBook(bookId, 'HGIB', ed);
  const macBook = await mac.loadMaculaBook(bookId);
  const vObj = book.chapters.find((c) => c.c === ch)?.vs?.find((v) => v.v === vs);
  assert.ok(vObj, `No se encontró ${label} en ${bookId}`);
  const occ = dl.getOrBuildBookOccurrences(book);
  const words = ccat.buildVerseWordDataList({ verse: vObj, book, chapterKey: ch, verseKey: vs, occurrenceIndex: occ });
  const matched = mac.matchMaculaVerse(macBook, ch, vs, words);

  const vAnalysis = ge.analyzeVerseComplete({
    bookId,
    testament: book.testament,
    chapterKey: ch,
    verseKey: vs,
    words,
    wordMap: matched.wordMap,
    verseSummary: matched.verseSummary,
    selectedWordId: words[0]?.id || null,
    allRules
  });

  const alignedOk = vAnalysis.verseAlignment.exact + vAnalysis.verseAlignment.probable;
  assert.ok(alignedOk >= expect.minAligned, `${label}: solo ${alignedOk} alineadas (esperado >= ${expect.minAligned})`);
  if (expect.expectEval) {
    assert.ok(vAnalysis.translationComparisons.length > 0, `${label}: debe incluir evaluación de traducciones`);
    for (const ev of vAnalysis.translationComparisons) {
      assert.ok(ev.alternatives.length >= 1 && ev.alternatives.every((a) => ['A', 'B', 'C', 'D'].includes(a.grade)));
    }
  }
  for (const cid of expect.expectConstructions || []) {
    assert.ok(vAnalysis.constructions.some((c) => c.id === cid), `${label}: falta construcción esperada ${cid} (actual: ${vAnalysis.constructions.map((x) => x.id).join(', ')})`);
  }

  // Test word-level analysis (morphology + 7 progressive steps + semantics)
  const sampleWord = words[Math.min(1, words.length - 1)];
  const sampleMac = matched.wordMap.get(sampleWord.id) || null;
  const sampleMorph = syn.buildWordMorphDetail(sampleWord, null);
  const wAnalysis = ge.analyzeWordComplete({
    word: sampleWord,
    macula: sampleMac,
    morphDetail: sampleMorph,
    verseAnalysis: vAnalysis,
    verseSummary: matched.verseSummary,
    allRules
  });
  assert.equal(wAnalysis.progressiveSteps.length, 7, `${label}: deben generarse exactamente 7 desplegables progresivos`);
  assert.ok(wAnalysis.morphAnalysis.hasMorphData, `${label}: palabra muestra debe tener morfología`);
  assert.ok(['exact', 'probable', 'unconfirmed'].includes(wAnalysis.alignment.state));

  passed++;
  console.log(
    `PASS  ${label} — aligned=${alignedOk}/${words.length} (exact:${vAnalysis.verseAlignment.exact}, prob:${vAnalysis.verseAlignment.probable}, unc:${vAnalysis.verseAlignment.unconfirmed}) | constr=${vAnalysis.constructions.length} | eval=${vAnalysis.translationComparisons.length} | macRef=${matched.verseSummary?.reference || 'none'}`
  );
}

console.log(`\nTotal pruebas lingüísticas obligatorias: ${passed}/${REQUIRED_PASSAGES.length} PASS.`);

// Additional verification for Septuagint (LXX) passages bridged from NT Greek
const ntLxxBridge = await dl.loadNtLxxBridge();
const ntGlossMap = await dl.loadNtGlossMap();
const tbesgAll = await dl.loadTbesgAll();

const LXX_PASSAGES = [
  ['lxx_gen', '1', '3', 'Génesis 1:3 (LXX)', { minNtBacked: 5, expectConstructions: ['gr_lxx_copulative'] }],
  ['lxx_ps', '110', '1', 'Salmo 110:1 (LXX Sal 109:1)', { minNtBacked: 10, expectConstructions: ['gr_bare_dative'] }],
  ['lxx_isa', '7', '14', 'Isaías 7:14 (LXX)', { minNtBacked: 10 }]
];

for (const [bookId, ch, vs, label, expect] of LXX_PASSAGES) {
  const book = await dl.loadBook(bookId, 'HGIB', 'LXX');
  const vObj = book.chapters.find((c) => c.c === ch)?.vs?.find((v) => v.v === vs);
  assert.ok(vObj, `No se encontró ${label}`);
  const occ = dl.getOrBuildBookOccurrences(book);
  const words = ccat.buildVerseWordDataList({
    verse: vObj,
    book,
    chapterKey: ch,
    verseKey: vs,
    tbesgAll,
    occurrenceIndex: occ,
    ntGlossMap,
    ntLxxBridge
  });
  const ntBackedCount = words.filter((w) => Boolean(w.ntBridge)).length;
  assert.ok(ntBackedCount >= expect.minNtBacked, `${label}: solo ${ntBackedCount} palabras con ntBridge`);

  const vAnalysis = ge.analyzeVerseComplete({
    bookId,
    testament: 'LXX',
    chapterKey: ch,
    verseKey: vs,
    words,
    wordMap: new Map(),
    verseSummary: null,
    selectedWordId: words[0]?.id || null,
    allRules
  });
  assert.ok(vAnalysis.verseAlignment.statusLabel.includes('respaldo léxico NT'), `${label}: debe reportar respaldo léxico NT`);
  for (const cid of expect.expectConstructions || []) {
    assert.ok(vAnalysis.constructions.some((c) => c.id === cid), `${label}: falta construcción ${cid}`);
  }

  const sampleBridged = words.find((w) => w.ntBridge?.louwNida) || words[0];
  const tegmc = await dl.lookupTegmc(sampleBridged.morphCode);
  const morphDetail = syn.buildWordMorphDetail(sampleBridged, tegmc);
  const wAnalysis = ge.analyzeWordComplete({
    word: sampleBridged,
    macula: null,
    morphDetail,
    verseAnalysis: vAnalysis,
    verseSummary: null,
    allRules
  });
  assert.equal(wAnalysis.progressiveSteps.length, 7);
  assert.ok(wAnalysis.semanticAnalysis.semanticDomains.length > 0, `${label}: debe incluir dominio Louw-Nida compartido del NT`);
  console.log(`PASS  ${label} — ntBacked=${ntBackedCount}/${words.length} | constr=${vAnalysis.constructions.length} | sample=${sampleBridged.greekForm} (${sampleBridged.strongsId})`);
}
