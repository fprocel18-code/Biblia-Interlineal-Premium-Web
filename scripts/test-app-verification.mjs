import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const results = [];

function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then((detail) => results.push({ name, ok: true, detail }))
    .catch((err) => results.push({ name, ok: false, error: err?.message || String(err) }));
}

// Local fetch & browser shim so real runtime ES modules execute directly against /data
const ls = new Map();
if (!globalThis.localStorage) {
  globalThis.localStorage = {
    getItem: (k) => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: (k) => ls.delete(k)
  };
}
if (!globalThis.window) {
  globalThis.window = {
    innerWidth: 1280,
    location: { href: 'http://127.0.0.1/', pathname: '/', search: '' },
    history: { pushState: () => {}, replaceState: () => {} },
    addEventListener: () => {},
    matchMedia: () => ({ matches: true })
  };
}
if (!globalThis.document) {
  globalThis.document = { baseURI: 'http://127.0.0.1/' };
}

globalThis.fetch = async (url) => {
  const raw = String(url).replace(/^\.\//, '').split('?')[0];
  const full = path.join(ROOT, raw);
  if (!fs.existsSync(full)) {
    return new Response('Not found', { status: 404 });
  }
  const buf = fs.readFileSync(full);
  return new Response(buf, {
    status: 200,
    headers: { 'Content-Type': raw.endsWith('.gz') ? 'application/gzip' : 'application/json; charset=utf-8' }
  });
};

const ccat = await import('../js/ccat-parser.js');
const hebrewMorph = await import('../js/hebrew-morph.js');
const syntaxAnalyzer = await import('../js/syntax-analyzer.js');
const dataLoader = await import('../js/data-loader.js');
const strongsRepo = await import('../js/strongs-repo.js');
const store = await import('../js/store.js');

// 1. Integración del nuevo motor gramatical modular y limpieza de legado obsoleto
await check('1. Motor gramatical modular integrado y legado obsoleto ausente', () => {
  for (const deadPath of [
    'js/ui-expert-panel.js',
    'extensions'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, deadPath)), false, `Aún existe legado: ${deadPath}`);
  }

  for (const modPath of [
    'js/grammar-engine/evidence.js',
    'js/grammar-engine/pedagogy.js',
    'js/grammar-engine/alignment-morph.js',
    'js/grammar-engine/constructions-syntax.js',
    'js/grammar-engine/translation-evaluator.js',
    'js/grammar-engine/index.js'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, modPath)), true, `Falta módulo requerido: ${modPath}`);
  }

  const forbidden = [
    'ui-expert-panel',
    'extensions/',
    'con peras y manzanas',
    'expert-panel'
  ];

  const runtimeFiles = [
    'index.html',
    'css/style.css',
    'sw.js',
    ...fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`),
    ...fs.readdirSync(path.join(ROOT, 'js/grammar-engine')).filter((f) => f.endsWith('.js')).map((f) => `js/grammar-engine/${f}`)
  ];

  for (const rel of runtimeFiles) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const token of forbidden) {
      assert.equal(text.includes(token), false, `Referencia residual "${token}" en ${rel}`);
    }
  }

  // Confirm contextual grammar strip in interlinear and Grupos gramaticales preserved in inspector
  const interlText = fs.readFileSync(path.join(ROOT, 'js/ui-interlinear.js'), 'utf8');
  assert.ok(interlText.includes('grammar-context-strip'), 'Falta franja verde contextual en interlineal');
  assert.ok(interlText.includes('Comparación de posibilidades de traducción'), 'Falta evaluador visual de traducciones');
  const inspText = fs.readFileSync(path.join(ROOT, 'js/ui-inspector.js'), 'utf8');
  assert.ok(inspText.includes('Grupos gramaticales que contienen esta palabra'), 'Debe preservarse Grupos gramaticales en el inspector');
  assert.ok(inspText.includes('Explicación paso a paso para principiantes'), 'Falta guía progresiva de 7 pasos en el inspector');

  return `${runtimeFiles.length} archivos runtime verificados con motor modular y franja contextual neutral`;
});

// 2. Clean exports on core parser/morphology modules
await check('2. Módulos lingüísticos decodificadores sin reglas sintácticas heurísticas', () => {
  assert.equal(typeof ccat.buildPedagogicalGuide, 'undefined');
  assert.equal(typeof hebrewMorph.buildHebrewSyntaxDetail, 'undefined');
  assert.equal(typeof hebrewMorph.analyzeHebrewVerseSyntax, 'undefined');
  assert.equal(typeof syntaxAnalyzer.analyzeVerseSyntax, 'undefined');
  assert.equal(typeof syntaxAnalyzer.buildWordSyntaxDetail, 'undefined');
  assert.equal(typeof syntaxAnalyzer.recommendRulesForWord, 'undefined');

  assert.equal(typeof syntaxAnalyzer.buildWordMorphDetail, 'function');
  assert.equal(typeof syntaxAnalyzer.getMaculaRoleSpanish, 'function');
  assert.equal(typeof hebrewMorph.buildHebrewMorphDetail, 'function');
  assert.equal(typeof ccat.buildVerseWordDataList, 'function');
  assert.equal(typeof ccat.buildBookOccurrenceIndex, 'function');
  return 'Exports heurísticos eliminados; decodificadores preservados';
});

// 3. Biblia interlineal (Tanda 1 + 66 libros LXX/Hebreo/NT HGIB/NA28/TR/TAGNT)
await check('3. Biblia interlineal (Tanda 1 + 66 libros LXX, Hebreo y NT)', async () => {
  const catalog = await dataLoader.loadCatalog();
  assert.equal(catalog.length, 66);
  const batch1 = await dataLoader.loadBatch1();
  assert.equal(batch1.verses.length, 5);
  assert.ok(batch1.verses[0].words.length > 5);

  const lxxGen = await dataLoader.loadBook('lxx_gen', 'HGIB', 'LXX');
  assert.equal(lxxGen.testament, 'LXX');
  assert.ok(lxxGen.chapters.length === 50);

  const hebGen = await dataLoader.loadBook('lxx_gen', 'HGIB', 'HEBREW');
  assert.equal(hebGen.testament, 'HEB');
  assert.ok(hebGen.chapters.length === 50);

  const ntJhnHgib = await dataLoader.loadBook('nt_jhn', 'HGIB', 'LXX');
  assert.equal(ntJhnHgib.testament, 'NT');
  const ntJhnNa28 = await dataLoader.loadBook('nt_jhn', 'NA28', 'LXX');
  assert.equal(ntJhnNa28.testament, 'NT');

  const v1 = ntJhnHgib.chapters[0].vs[0];
  const occ = dataLoader.getOrBuildBookOccurrences(ntJhnHgib);
  const tbesgAll = await dataLoader.loadTbesgAll();
  const ntGlossMap = await dataLoader.loadNtGlossMap();
  const words = ccat.buildVerseWordDataList({
    verse: v1,
    book: ntJhnHgib,
    chapterKey: '1',
    verseKey: '1',
    tbesgAll,
    occurrenceIndex: occ,
    ntGlossMap
  });
  assert.ok(words.length >= 15, `Jn 1:1 HGIB palabras=${words.length}`);
  return `Tanda 1 (5 vers.) + 66 libros + Gn LXX/HEB + Jn HGIB (${words.length} palabras) & NA28`;
});

// 4. Diccionario Strong Griego y Hebreo
await check('4. Diccionario Strong Griego y Hebreo funcional', async () => {
  const status = await strongsRepo.ensureStrongsLoaded();
  assert.equal(status.isReady, true);
  assert.ok(status.greekCount > 5000 && status.hebrewCount > 8000);

  const g2316 = await strongsRepo.lookupStrong('G2316', 'θεός', false);
  assert.ok(g2316 && g2316.code === 'G2316');
  const gText = strongsRepo.formatStrongEntrySpanish(g2316);
  assert.ok(gText.includes('Definición:'), 'Entrada Strong G2316 debe tener definición en español');

  const h430 = await strongsRepo.lookupStrong('H430', 'אלהים', true);
  assert.ok(h430 && h430.code === 'H430');
  const hText = strongsRepo.formatStrongEntrySpanish(h430);
  assert.ok(hText.includes('Definición:'), 'Entrada Strong H430 debe tener definición en español');
  return `Strong G2316 (θεός) y H430 (אלהים) resueltos (${status.greekCount} GR, ${status.hebrewCount} HEB)`;
});

// 5. Concordancia bíblica (Griego y Hebreo)
await check('5. Concordancia bíblica (Griego y Hebreo)', async () => {
  const catalog = await dataLoader.loadCatalog();
  const repGr = await dataLoader.loadWordConcordance({ strongsId: 'G3056', corpusSource: 'NT' }, catalog);
  assert.ok(repGr && repGr.ntVerseCount > 100 && repGr.references.length > 0);

  const repHeb = await dataLoader.loadWordConcordance({ strongsId: 'H430', corpusSource: 'HEB' }, catalog);
  assert.ok(repHeb && repHeb.otVerseCount > 500 && repHeb.references.length > 0);
  return `G3056 (${repGr.ntVerseCount} vers. NT, ${repGr.otVerseCount} LXX) y H430 (${repHeb.otVerseCount} vers. AT)`;
});

// 6. Morfología STEP Bible (TEGMC + CCAT + TAGNT + Hebreo)
await check('6. Morfología STEP Bible y decodificadores morfológicos', async () => {
  const tegmc = await dataLoader.lookupTegmc('N-NSM');
  assert.ok(tegmc && tegmc.d, 'Falta código TEGMC N-NSM');
  const detailGr = syntaxAnalyzer.buildWordMorphDetail({
    corpusSource: 'NT',
    lemma: 'θεός',
    morphCode: 'N-NSM',
    morphAnalysisEs: ccat.decodeCcatMorphToSpanish('N-NSM')
  }, tegmc);
  assert.equal(detailGr.posLabel, 'Sustantivo');
  assert.ok(detailGr.tegmcDescriptionEs && detailGr.fields.length >= 3);

  const detailHeb = syntaxAnalyzer.buildWordMorphDetail({
    corpusSource: 'HEB',
    lemma: 'בָּרָא',
    morphCode: 'V-Qal-P-3ms',
    morphAnalysisEs: hebrewMorph.decodeHebrewMorphToSpanish('V-Qal-P-3ms')
  });
  assert.ok(detailHeb.sourceLabel.includes('Hebrea') && detailHeb.fields.length >= 2);
  return `TEGMC N-NSM (${detailGr.posLabel}) + Hebreo V-Qal-P-3ms (${detailHeb.posLabel})`;
});

// 7. Ocurrencias en el libro actual
await check('7. Ocurrencias en el libro bíblico actual', async () => {
  const ntJhn = await dataLoader.loadBook('nt_jhn', 'HGIB', 'LXX');
  const occ = dataLoader.getOrBuildBookOccurrences(ntJhn);
  const words = ccat.buildVerseWordDataList({
    verse: ntJhn.chapters[0].vs[0],
    book: ntJhn,
    chapterKey: '1',
    verseKey: '1',
    occurrenceIndex: occ
  });
  const logos = words.find((w) => w.lemma === 'λόγος');
  assert.ok(logos && logos.otherLxxUses.totalInGenesis >= 10, 'Ocurrencias de λόγος en Juan');
  assert.ok(Array.isArray(logos.otherLxxUses.sampleRefs) && logos.otherLxxUses.sampleRefs.length > 0);
  return `λόγος en Juan: ${logos.otherLxxUses.totalInGenesis} apariciones y ${logos.otherLxxUses.sampleRefs.length} muestras`;
});

// 8. Comparación de traducciones bíblicas (parallel_books + fuentes crudas intactas)
await check('8. Comparación de traducciones paralelas (14 versiones, TNM primero) y fuentes intactas', async () => {
  const par = await dataLoader.fetchParallelVerseVersions('nt_jhn', '1', '1', '1:1');
  assert.ok(par && Array.isArray(par.versions) && par.versions.length === 14);
  assert.equal(par.versions[0].abbr, 'TNM 1987');
  assert.equal(par.versions[1].abbr, 'TNM 2019');
  assert.ok(par.versions.every((v) => v.text && v.text.length > 10));

  for (const rawFile of ['TNM 1987.json', 'TNM 2019.json', 'RVR1960_vid_149.json', 'LBLA_vid_89.json']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'data', rawFile)), `Archivo crudo desapareció: ${rawFile}`);
  }
  return `14/14 versiones paralelas en Jn 1:1 (TNM 1987 y TNM 2019 primero)`;
});

// 9. Integridad de corpus MACULA WLC (HEB), Nestle 1904 (GRC), respaldo SBLGNT (NT) y UI del inspector
await check('9. Corpus MACULA WLC (HEB), Nestle 1904 (GRC), respaldo SBLGNT y orden canónico', async () => {
  const maculaRepo = await import('../js/macula-repo.js');
  const idx = await maculaRepo.loadMaculaIndex();
  assert.ok(idx && idx.books, 'Falta data/macula/index.json');

  const wlcDir = path.join(ROOT, 'data', 'macula', 'hebrew', 'wlc');
  const n1904Dir = path.join(ROOT, 'data', 'macula', 'greek', 'nestle1904');
  const listMaculaFiles = (dir) => fs.readdirSync(dir)
    .filter((f) => (f.endsWith('.json') || f.endsWith('.json.gz')) && f !== 'manifest.json');
  const readMaculaFile = (full) => {
    const buf = fs.readFileSync(full);
    return JSON.parse((full.endsWith('.gz') ? zlib.gunzipSync(buf) : buf).toString('utf8'));
  };

  const wlcFiles = listMaculaFiles(wlcDir);
  const n1904Files = listMaculaFiles(n1904Dir);

  let wlcVerses = 0;
  let wlcTokens = 0;
  for (const f of wlcFiles) {
    const raw = readMaculaFile(path.join(wlcDir, f));
    wlcVerses += (raw.verses || []).length;
    for (const v of raw.verses || []) wlcTokens += (v.words || []).length;
  }

  let n1904Verses = 0;
  let n1904Tokens = 0;
  for (const f of n1904Files) {
    const raw = readMaculaFile(path.join(n1904Dir, f));
    n1904Verses += (raw.verses || []).length;
    for (const v of raw.verses || []) n1904Tokens += (v.words || []).length;
  }

  assert.equal(wlcFiles.length, 39, `WLC presentes=${wlcFiles.length}/39`);
  assert.equal(n1904Files.length, 27, `Nestle 1904 presentes=${n1904Files.length}/27`);
  assert.equal(idx.corpora?.hebrew?.missingCount ?? -1, 0, 'No deben faltar libros hebreos WLC');
  assert.equal(idx.corpora?.greek?.missingCount ?? -1, 0, 'No deben faltar libros griegos Nestle 1904');

  // All 27 NT books remain intact in SBLGNT fallback
  const catalog = await dataLoader.loadCatalog();
  const ntBooks = catalog.filter((b) => b.testament === 'NT');
  assert.equal(ntBooks.length, 27);
  for (const b of ntBooks) {
    assert.ok(fs.existsSync(path.join(ROOT, `data/macula_nt/${b.id}.json.gz`)), `Falta respaldo SBLGNT: ${b.id}`);
  }

  const hasBook = (dir, base) => fs.existsSync(path.join(dir, `${base}.json`)) || fs.existsSync(path.join(dir, `${base}.json.gz`));
  assert.equal(hasBook(wlcDir, 'gen'), true, 'Debe existir gen.json.gz en WLC');
  assert.equal(hasBook(wlcDir, 'psa'), true, 'Debe existir psa.json.gz en WLC');
  assert.equal(hasBook(n1904Dir, 'jhn'), true, 'Debe existir jhn.json.gz en Nestle 1904');

  // Verify Génesis 1:1 and Salmo 23:1 align against full MACULA WLC with syntax trees
  const hebGen = await dataLoader.loadBook('lxx_gen', 'HGIB', 'HEBREW');
  const hebPsa = await dataLoader.loadBook('lxx_ps', 'HGIB', 'HEBREW');
  assert.ok(hebGen.chapters[0].vs[0].w.length >= 6);
  assert.ok(hebPsa.chapters.find((c) => c.c === '23')?.vs.find((v) => v.v === '1')?.w.length >= 4);

  const genData = await maculaRepo.loadMaculaBook('lxx_gen');
  assert.equal(genData?.edition, 'WLC');
  const genOcc = dataLoader.getOrBuildBookOccurrences(hebGen);
  const genWords = ccat.buildVerseWordDataList({
    verse: hebGen.chapters[0].vs[0],
    book: hebGen,
    chapterKey: '1',
    verseKey: '1',
    occurrenceIndex: genOcc
  });
  const genMatch = maculaRepo.matchMaculaVerse(genData, '1', '1', genWords);
  assert.ok(genMatch.wordMap.size >= 6, `Génesis 1:1 tokens alineados=${genMatch.wordMap.size}`);
  assert.equal(genMatch.verseSummary?.hasSyntaxTree, true, 'Génesis 1:1 debe exponer árbol sintáctico wg');

  const psaData = await maculaRepo.loadMaculaBook('lxx_ps');
  assert.equal(psaData?.edition, 'WLC');
  const psaOcc = dataLoader.getOrBuildBookOccurrences(hebPsa);
  const psa23Verse = hebPsa.chapters.find((c) => c.c === '23')?.vs.find((v) => v.v === '1');
  const psaWords = ccat.buildVerseWordDataList({
    verse: psa23Verse,
    book: hebPsa,
    chapterKey: '23',
    verseKey: '1',
    occurrenceIndex: psaOcc
  });
  const psaMatch = maculaRepo.matchMaculaVerse(psaData, '23', '1', psaWords);
  assert.ok(psaMatch.wordMap.size >= 4, `Salmo 23:1 tokens alineados=${psaMatch.wordMap.size}`);
  assert.equal(psaMatch.verseSummary?.hasSyntaxTree, true, 'Salmo 23:1 debe exponer árbol sintáctico wg');

  // Canonical surface ordering & dependency resolution on Romanos 1:20 (Nestle 1904)
  const romData = await maculaRepo.loadMaculaBook('nt_rom');
  assert.equal(romData?.edition, 'Nestle1904');
  const rom120 = romData.verses.get('1:20');
  assert.ok(rom120 && rom120.words.length > 15);
  assert.equal(rom120.words[0].attributes.ref, 'ROM 1:20!1');
  assert.equal(rom120.words[1].attributes.ref, 'ROM 1:20!2');

  const ntRom = await dataLoader.loadBook('nt_rom', 'HGIB', 'LXX');
  const romOcc = dataLoader.getOrBuildBookOccurrences(ntRom);
  const romWords = ccat.buildVerseWordDataList({
    verse: ntRom.chapters[0].vs[19],
    book: ntRom,
    chapterKey: '1',
    verseKey: '20',
    occurrenceIndex: romOcc
  });
  const romMatch = maculaRepo.matchMaculaVerse(romData, '1', '20', romWords);
  assert.ok(romMatch.wordMap.size >= 15, `Rom 1:20 tokens alineados=${romMatch.wordMap.size}`);
  assert.ok(romMatch.verseSummary?.hasSyntaxTree, 'Rom 1:20 debe exponer árbol sintáctico wg');

  // Cross-verse referent resolution: ROM 1:20!4 αὐτοῦ -> n45001019011 (in ROM 1:19)
  const autou = [...romMatch.wordMap.values()].find((w) => w.reference === 'ROM 1:20!4');
  assert.ok(autou && autou.referentTargets?.length > 0, 'ROM 1:20!4 debe tener referentTargets');
  assert.equal(autou.referentTargets[0].inVerse, false);
  assert.ok(autou.referentTargets[0].text && autou.referentTargets[0].text.length > 0, 'Referente en Rom 1:19 debe resolver la palabra griega real');

  // Canonical surface ordering & Hebrew 'o' ID alias resolution on Rut 1:1 and Proverbios 1:1 (WLC)
  const rutData = await maculaRepo.loadMaculaBook('lxx_ruth');
  assert.equal(rutData?.edition, 'WLC');
  const rut11 = rutData.verses.get('1:1');
  assert.ok(rut11 && rut11.words.length >= 25);
  assert.equal(rut11.words[0].attributes.ref, 'RUT 1:1!1');

  const proData = await maculaRepo.loadMaculaBook('lxx_prov');
  assert.equal(proData?.edition, 'WLC');
  assert.ok(proData.verses.get('1:1')?.words.length >= 4);

  const hebRuth = await dataLoader.loadBook('lxx_ruth', 'HGIB', 'HEBREW');
  const rutOcc = dataLoader.getOrBuildBookOccurrences(hebRuth);
  const rutWords = ccat.buildVerseWordDataList({
    verse: hebRuth.chapters[0].vs[0],
    book: hebRuth,
    chapterKey: '1',
    verseKey: '1',
    occurrenceIndex: rutOcc
  });
  const rutMatch = maculaRepo.matchMaculaVerse(rutData, '1', '1', rutWords);
  assert.ok(rutMatch.wordMap.size >= 15, `Rut 1:1 tokens alineados=${rutMatch.wordMap.size}`);
  const withFrame = [...rutMatch.wordMap.values()].find((w) => w.frameEntries?.length > 0);
  assert.ok(withFrame && withFrame.frameEntries[0].targets.length > 0, 'Rut 1:1 debe resolver referencias frame hebreas sin prefijo o');

  // Juan 1:1 & Juan 1:3 (full Nestle 1904 with syntax trees!)
  const jhnData = await maculaRepo.loadMaculaBook('nt_jhn');
  assert.equal(jhnData?.edition, 'Nestle1904');
  const ntJhn = await dataLoader.loadBook('nt_jhn', 'HGIB', 'LXX');
  const jhnOcc = dataLoader.getOrBuildBookOccurrences(ntJhn);
  const jhnWords = ccat.buildVerseWordDataList({
    verse: ntJhn.chapters[0].vs[0],
    book: ntJhn,
    chapterKey: '1',
    verseKey: '1',
    occurrenceIndex: jhnOcc
  });
  const jhnMatch = maculaRepo.matchMaculaVerse(jhnData, '1', '1', jhnWords);
  assert.equal(jhnMatch.verseSummary?.hasSyntaxTree, true, 'Jn 1:1 debe exponer árbol sintáctico wg en Nestle 1904');
  const theos = jhnWords.find((w) => w.greekForm.includes('θεὸς') || w.greekForm.includes('θεός'));
  assert.ok(theos, 'Palabra θεός en Jn 1:1');
  assert.equal(jhnMatch.wordMap.get(theos.id)?.role, 'p');
  assert.equal(jhnMatch.wordMap.get(theos.id)?.louwNida, '12.1');

  const jhnWords3 = ccat.buildVerseWordDataList({
    verse: ntJhn.chapters[0].vs[2],
    book: ntJhn,
    chapterKey: '1',
    verseKey: '3',
    occurrenceIndex: jhnOcc
  });
  const jhnMatch3 = maculaRepo.matchMaculaVerse(jhnData, '1', '3', jhnWords3);
  assert.equal(jhnMatch3.verseSummary?.hasSyntaxTree, true, 'Jn 1:3 debe exponer árbol sintáctico wg en Nestle 1904');
  const egeneto2 = jhnWords3[7]; // 8th word: second ἐγένετο in Jn 1:3 -> A0:n43001003010 (ἕν)
  const egMac = jhnMatch3.wordMap.get(egeneto2.id);
  assert.ok(egMac && egMac.frameEntries?.length > 0, 'Jn 1:3 ἐγένετο debe tener frame A0');
  const target10 = egMac.frameEntries[0].targets[0];
  assert.equal(target10.inVerse, true, 'n43001003010 debe resolverse dentro del mismo versículo Jn 1:3');
  assert.equal(target10.text, 'ἕν', 'n43001003010 debe mostrar la forma griega acentuada ἕν');
  assert.ok(target10.glossEs && target10.glossEs.includes('uno'), `Glosa de ἕν esperada, recibida: ${target10.glossEs}`);

  // Verify inspector source: NO neutrality warning box, Sections C/D/E properly ordered
  const inspText = fs.readFileSync(path.join(ROOT, 'js/ui-inspector.js'), 'utf8');
  assert.ok(!inspText.includes('Control de neutralidad léxica'), 'Control de neutralidad léxica debe permanecer removido');
  assert.ok(!inspText.includes('Google Cloud Translation'), 'No debe haber referencias a Google Cloud Translation API en el inspector');
  assert.ok(inspText.includes('C. Sintaxis y dependencias (MACULA)'), 'Sección C debe mostrar Sintaxis y dependencias (MACULA)');
  assert.ok(inspText.includes('D. Ocurrencias en'), 'Sección D ahora corresponde a Ocurrencias');
  assert.ok(inspText.includes('E. Variantes textuales'), 'Sección E ahora corresponde a Variantes textuales');

  return `WLC ${wlcFiles.length}/39 (${wlcVerses} vers., ${wlcTokens} tokens) + Nestle 1904 ${n1904Files.length}/27 (${n1904Verses} vers., ${n1904Tokens} tokens); Gén 1:1 (${genMatch.wordMap.size}), Sal 23:1 (${psaMatch.wordMap.size}), Jn 1:3 A0→${target10.text} («${target10.glossEs}»), Rom 1:20→1:19 «${autou.referentTargets[0].text}», Rut 1:1 (${rutMatch.wordMap.size})`;
});

// 10. Flujo de store selectWord (NT Nestle 1904 + HEB WLC completo) + notas locales
await check('10. Store selectWord (Nestle 1904 / WLC completo) y CRUD notas', async () => {
  store.setState({ interlinearMode: 'CORPUS' });

  // Juan 1:1 (full Nestle 1904)
  await store.loadBookById('nt_jhn', { chapterKey: '1', verseKey: '1' });
  const jhnWords = store.state.activeCorpusWords;
  const theos = jhnWords.find((w) => w.greekForm.includes('θεὸς') || w.greekForm.includes('θεός'));
  assert.ok(theos, 'Debe encontrarse θεὸς/θεός en Jn 1:1');
  await store.selectWord(theos, 'Juan 1:1', jhnWords, false);
  assert.equal(store.state.activeWordMacula?.role, 'p');
  assert.equal(store.state.activeWordMacula?.edition, 'Nestle1904');
  assert.equal(store.state.activeVerseMaculaSyntax?.edition, 'Nestle1904');
  assert.equal(store.state.activeVerseMaculaSyntax?.hasSyntaxTree, true);
  assert.ok(store.state.activeWordMorphDetail?.posLabel === 'Sustantivo');

  // Romanos 1:20 (Nestle 1904 direct)
  await store.loadBookById('nt_rom', { chapterKey: '1', verseKey: '20' });
  assert.equal(store.state.activeVerseMaculaSyntax?.edition, 'Nestle1904');
  assert.equal(store.state.activeWordMacula?.edition, 'Nestle1904');

  // Rut 1:1 (WLC Hebrew direct)
  store.setOtEdition('HEBREW');
  await store.loadBookById('lxx_ruth', { chapterKey: '1', verseKey: '1' });
  assert.equal(store.state.activeVerseMaculaSyntax?.edition, 'WLC');
  assert.equal(store.state.activeWordMacula?.edition, 'WLC');

  // Génesis 1:1 (full WLC Hebrew)
  await store.loadBookById('lxx_gen', { chapterKey: '1', verseKey: '1' });
  assert.equal(store.state.activeVerseMaculaSyntax?.edition, 'WLC');
  assert.equal(store.state.activeVerseMaculaSyntax?.hasSyntaxTree, true);
  assert.equal(store.state.activeWordMacula?.edition, 'WLC');

  const note = store.addStudyNote({
    title: 'Verificación MACULA',
    content: 'Nota de prueba determinista.',
    bookId: 'nt_rom',
    verseRef: 'Romanos 1:20',
    tags: ['macula', 'lexico']
  });
  assert.ok(note.id && store.state.studyNotes.some((n) => n.id === note.id));
  const backup = store.formatNotesBackupJson();
  const parsed = store.parseNotesBackupJson(backup);
  assert.ok(parsed.some((n) => n.id === note.id));
  store.deleteStudyNote(note.id);
  return 'selectWord NT Nestle 1904 (Jn 1:1, Rom 1:20) / HEB WLC (Rut 1:1, Gén 1:1) + notas CRUD OK';
});

// 11. Sin dependencias de APIs externas de Google Translate
await check('11. Sin dependencias de APIs de Google Translate ni claves requeridas', () => {
  assert.equal(fs.existsSync(path.join(ROOT, '.env.example')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'js/lexical-translator.js')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'scripts/translate-macula-lexical.mjs')), false);
  const serverText = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(!serverText.includes('translation.googleapis.com'), 'server.js no debe llamar a Google Translate API');
  assert.ok(!serverText.includes('/api/translate'), 'server.js no debe exponer rutas /api/translate');
  return 'Servidor y cliente 100% libres de APIs de Google Translate';
});

// 12. Adaptación Septuaginta (LXX) ← NT griego, Strong, TEGMC y Nestle 1904
await check('12. Integración Septuaginta (LXX) desde NT griego, Strong y TEGMC', async () => {
  const ntLxxBridge = await dataLoader.loadNtLxxBridge();
  assert.ok(ntLxxBridge && ntLxxBridge.lm && ntLxxBridge.ls && ntLxxBridge.nd && ntLxxBridge.pn, 'Falta data/nt_lxx_bridge.json.gz');

  const tegmcVerb = await dataLoader.lookupTegmc('VAI AAI3S');
  assert.ok(tegmcVerb && tegmcVerb.d, 'CCAT VAI AAI3S debe mapear a STEPBible TEGMC');
  const tegmcNoun = await dataLoader.lookupTegmc('N1  DSF');
  assert.ok(tegmcNoun && tegmcNoun.d, 'CCAT N1  DSF debe mapear a STEPBible TEGMC');

  // Verify classic Strong normalization and Attic/unassimilated lemmas in LXX
  await strongsRepo.ensureStrongsLoaded();
  const lxxGen = await dataLoader.loadBook('lxx_gen', 'HGIB', 'LXX');
  const tbesgAll = await dataLoader.loadTbesgAll();
  const ntGlossMap = await dataLoader.loadNtGlossMap();
  const strongStatus = strongsRepo.getStrongsStatus();
  const occGen = dataLoader.getOrBuildBookOccurrences(lxxGen);

  // Génesis 1:1 LXX
  const gen11 = ccat.buildVerseWordDataList({
    verse: lxxGen.chapters[0].vs[0],
    book: lxxGen,
    chapterKey: '1',
    verseKey: '1',
    tbesgAll,
    occurrenceIndex: occGen,
    ntGlossMap,
    greekStrongGlosses: strongStatus.greekStrongGlosses,
    greekLemmaToStrongs: strongStatus.greekLemmaToStrongs,
    ntLxxBridge
  });
  const epoiesen = gen11.find((w) => w.lemma === 'ποιέω');
  assert.ok(epoiesen && epoiesen.strongsId === 'G4160', `ποιέω debe resolver G4160 (recibido: ${epoiesen?.strongsId})`);
  assert.ok(!epoiesen.glossNeedsTranslation && /hiz|hac|cre/i.test(epoiesen.glossEs), `ἐποίησεν debe tener glosa ES desde NT: ${epoiesen?.glossEs}`);
  assert.ok(epoiesen.ntBridge && epoiesen.ntBridge.louwNida && epoiesen.ntBridge.ntOccCount > 100, 'ἐποίησεν en LXX debe incluir Louw-Nida y conteo NT');

  // Génesis 1:3 LXX (γίγνομαι -> G1096, φῶς -> G5457)
  const gen13 = ccat.buildVerseWordDataList({
    verse: lxxGen.chapters[0].vs[2],
    book: lxxGen,
    chapterKey: '1',
    verseKey: '3',
    tbesgAll,
    occurrenceIndex: occGen,
    ntGlossMap,
    greekStrongGlosses: strongStatus.greekStrongGlosses,
    greekLemmaToStrongs: strongStatus.greekLemmaToStrongs,
    ntLxxBridge
  });
  const egeneto = gen13.find((w) => w.lemma === 'γίγνομαι');
  assert.ok(egeneto && egeneto.strongsId === 'G1096', `γίγνομαι debe resolver Strong clásico G1096 (recibido: ${egeneto?.strongsId})`);
  assert.ok(!egeneto.glossNeedsTranslation && egeneto.glossEs !== 'sin dato', `ἐγένετο debe tener glosa ES (recibido: ${egeneto?.glossEs})`);

  // Store LXX selectWord flow
  store.setOtEdition('LXX');
  await store.loadBookById('lxx_gen', { chapterKey: '1', verseKey: '1' });
  const activeGen = store.state.activeCorpusWords;
  const activeTheos = activeGen.find((w) => w.strongsId === 'G2316');
  assert.ok(activeTheos && activeTheos.ntBridge?.louwNida, 'El store en modo LXX debe poblar ntBridge en palabras compartidas');
  await store.selectWord(activeTheos, 'Génesis 1:1', activeGen, false);
  assert.ok(store.state.activeWordMorphDetail?.tegmcDescriptionEs, 'Inspector LXX debe incluir descripción TEGMC');
  assert.ok(store.state.activeWordGrammarAnalysis?.semanticAnalysis?.semanticDomains?.length > 0, 'Semántica LXX debe incluir dominios compartidos del NT');

  return `TEGMC CCAT OK · Gén 1:1 LXX ἐποίησεν (${epoiesen.strongsId} «${epoiesen.glossEs}» LN:${epoiesen.ntBridge.louwNida}) · Gén 1:3 γίγνομαι→${egeneto.strongsId} («${egeneto.glossEs}»)`;
});

let failed = 0;
for (const r of results) {
  if (r.ok) {
    console.log(`PASS  ${r.name} — ${r.detail}`);
  } else {
    failed++;
    console.error(`FAIL  ${r.name} — ${r.error}`);
  }
}
console.log(`\nTotal: ${results.length - failed}/${results.length} pruebas PASS.`);
if (failed > 0) process.exit(1);
