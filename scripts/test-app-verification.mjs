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

// 1. Complete elimination of removed engine, extensions, green strips, and obsolete symbols
await check('1. Eliminación total de motor gramatical, extensiones y franjas verdes', () => {
  for (const deadPath of [
    'js/ui-expert-panel.js',
    'js/grammar-engine',
    'extensions',
    'scripts/test-grammar-engine.mjs',
    'scripts/test-math-reasoning-engine.mjs',
    'scripts/test-explanation-library.mjs'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, deadPath)), false, `Aún existe: ${deadPath}`);
  }

  const forbidden = [
    'grammar-engine',
    'ui-expert-panel',
    'extensions/',
    'buildPedagogicalGuide',
    'analyzeVerseSyntax',
    'buildWordSyntaxDetail',
    'recommendRulesForWord',
    'renderSameStructureSection',
    'showBeginnerTags',
    'showVerseSyntaxHelper',
    'dummiesWordSummary',
    'dummiesExplanation',
    'con peras y manzanas',
    'expert-panel',
    'word-pos-tag'
  ];

  const runtimeFiles = [
    'index.html',
    'css/style.css',
    'sw.js',
    ...fs.readdirSync(path.join(ROOT, 'js')).map((f) => `js/${f}`)
  ];

  for (const rel of runtimeFiles) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const token of forbidden) {
      assert.equal(text.includes(token), false, `Referencia residual "${token}" en ${rel}`);
    }
  }

  // Confirm no green grammar strips in inspector or grammar viewer
  for (const uiRel of ['js/ui-inspector.js', 'js/ui-interlinear.js', 'js/ui-grammar.js']) {
    const text = fs.readFileSync(path.join(ROOT, uiRel), 'utf8');
    assert.equal(text.includes('var(--secondary-container)'), false, `Franja verde residual en ${uiRel}`);
  }

  return `${runtimeFiles.length} archivos runtime limpios sin motor gramatical, extensiones ni franjas verdes`;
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

// 9. Integridad total de datos originales MACULA griego (27 libros NT) y desacople del motor
await check('9. Datos originales MACULA griego íntegros (27 libros NT) y lectura directa en inspector', async () => {
  const catalog = await dataLoader.loadCatalog();
  const ntBooks = catalog.filter((b) => b.testament === 'NT');
  assert.equal(ntBooks.length, 27);

  let totalVerses = 0;
  let totalTokens = 0;
  for (const b of ntBooks) {
    const p = path.join(ROOT, `data/macula_nt/${b.id}.json.gz`);
    assert.ok(fs.existsSync(p), `Falta MACULA NT: ${b.id}`);
    const parsed = JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8'));
    const entries = Object.values(parsed);
    totalVerses += entries.length;
    for (const arr of entries) totalTokens += arr.length;
  }

  // Verificar lectura directa mediante data-loader y matchMaculaForVerse en Jn 1:1 y Jn 1:12
  const ntJhn = await dataLoader.loadBook('nt_jhn', 'HGIB', 'LXX');
  const macMap = await dataLoader.loadMaculaBookAnnotations('nt_jhn');
  assert.ok(macMap.size > 800);

  const occ = dataLoader.getOrBuildBookOccurrences(ntJhn);
  const words1 = ccat.buildVerseWordDataList({
    verse: ntJhn.chapters[0].vs[0],
    book: ntJhn,
    chapterKey: '1',
    verseKey: '1',
    occurrenceIndex: occ
  });
  const m1 = dataLoader.matchMaculaForVerse(macMap, '1', '1', words1);
  const theos = words1.find((w) => w.greekForm.includes('θεὸς') || w.greekForm.includes('θεός'));
  assert.ok(theos, 'Palabra θεός en Jn 1:1');
  const theosMac = m1.get(theos.id);
  assert.equal(theosMac?.role, 'p');
  assert.equal(theosMac?.louwNida, '12.1');

  const words12 = ccat.buildVerseWordDataList({
    verse: ntJhn.chapters[0].vs[11],
    book: ntJhn,
    chapterKey: '1',
    verseKey: '12',
    occurrenceIndex: occ
  });
  const m12 = dataLoader.matchMaculaForVerse(macMap, '1', '12', words12);
  const edoken = words12.find((w) => w.strongsId === 'G1325' || w.greekForm.includes('ἔδωκεν'));
  const edokenMac = edoken ? m12.get(edoken.id) : null;
  assert.ok(edokenMac && edokenMac.frame && edokenMac.subjRef, 'Jn 1:12 ἔδωκεν debe conservar frame y subjRef');

  // Verify inspector source contains Section C direct MACULA display & attribution without removed engine
  const inspText = fs.readFileSync(path.join(ROOT, 'js/ui-inspector.js'), 'utf8');
  assert.ok(inspText.includes('C. Datos originales de MACULA griego'));
  assert.ok(inspText.includes('MACULA Greek (SBLGNT · CC BY 4.0)'));
  assert.ok(inspText.includes('state.activeWordMacula'));

  return `27/27 libros NT MACULA íntegros (${totalVerses} versículos, ${totalTokens} tokens); Jn 1:1 θεός role=${theosMac.role} LN=${theosMac.louwNida}; Jn 1:12 frame=${edokenMac.frame}`;
});

// 10. Flujo de store selectWord + notas de estudio locales
await check('10. Store selectWord (NT MACULA + HEB sin MACULA) y CRUD de notas locales', async () => {
  store.setState({ interlinearMode: 'CORPUS' });
  await store.loadBookById('nt_jhn', { chapterKey: '1', verseKey: '1' });
  const words = store.state.activeCorpusWords;
  const theos = words.find((w) => w.greekForm.includes('θεὸς') || w.greekForm.includes('θεός'));
  assert.ok(theos, 'Debe encontrarse θεὸς/θεός en Jn 1:1');
  await store.selectWord(theos, 'Juan 1:1', words, false);
  assert.equal(store.state.activeWordMacula?.role, 'p');
  assert.equal(store.state.activeWordMacula?.louwNida, '12.1');
  assert.ok(store.state.activeWordMorphDetail?.posLabel === 'Sustantivo');

  await store.loadBookById('lxx_gen', { chapterKey: '1', verseKey: '1' });
  store.setOtEdition('HEBREW');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(store.state.activeWordMacula, null);

  const note = store.addStudyNote({
    title: 'Verificación Jn 1:1',
    content: 'Nota de prueba determinista.',
    bookId: 'nt_jhn',
    verseRef: 'Juan 1:1',
    tags: ['macula', 'lexico']
  });
  assert.ok(note.id && store.state.studyNotes.some((n) => n.id === note.id));
  const backup = store.formatNotesBackupJson();
  const parsed = store.parseNotesBackupJson(backup);
  assert.ok(parsed.some((n) => n.id === note.id));
  store.deleteStudyNote(note.id);
  return 'selectWord NT/HEB + notas locales CRUD/export/import OK';
});

// 11. Explicación gramatical con IA: seguridad, límite 5000 caracteres, persistencia por defecto y UI
await check('11. Servicio y UI de explicación gramatical IA (<=5000 car., sin sesgos, persistencia y lotes)', async () => {
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  const aiService = req('../ai-service.js');

  // 1) Validación estricta y prevención de path traversal
  await assert.rejects(
    () => aiService.explainVerse({ bookId: '../package.json', chapterKey: '1', verseKey: '1' }),
    /inválido|desconocido/i
  );
  assert.throws(() => aiService.resolveBookAiFilePath('../../etc/passwd'), /no válido/i);

  // 2) Límite estricto de 5000 caracteres
  const overlong = `${'Esta es una oración clara y sencilla sobre el texto bíblico. '.repeat(120)}`;
  assert.ok(overlong.length > 5000);
  const clamped = aiService.clampExplanationLength(overlong, 5000);
  assert.ok(clamped.length <= 5000 && clamped.length > 3500, `Longitud acotada=${clamped.length}`);

  // 3) Flujo completo con cliente simulado + persistencia real y limpieza posterior
  const targetBook = 'nt_3jn';
  const targetFile = path.join(ROOT, 'data/ai_explanations', `${targetBook}.json`);
  const indexFile = path.join(ROOT, 'data/ai_explanations/index.json');
  const prevTargetExists = fs.existsSync(targetFile);
  const prevTargetContent = prevTargetExists ? fs.readFileSync(targetFile, 'utf8') : null;
  const prevIndexContent = fs.existsSync(indexFile) ? fs.readFileSync(indexFile, 'utf8') : null;

  let capturedPayload = null;
  const stubClient = {
    interactions: {
      create: async (params) => {
        capturedPayload = params;
        return { output_text: overlong };
      }
    }
  };

  try {
    const res1 = await aiService.explainVerse({
      bookId: targetBook,
      chapterKey: '1',
      verseKey: '1',
      otEdition: 'LXX',
      ntMode: 'HGIB',
      force: true,
      clientOverride: stubClient
    });
    assert.equal(res1.cached, false);
    assert.ok(res1.entry.text.length <= 5000);
    assert.equal(capturedPayload.model, 'gemini-helium');
    assert.equal(capturedPayload.store, false);
    assert.ok(capturedPayload.system_instruction.includes('5.000'));
    assert.ok(capturedPayload.input.includes('3 Juan 1:1'));

    // Segunda lectura sin force debe devolver guardado por defecto sin volver a llamar al modelo
    let secondCall = false;
    const res2 = await aiService.explainVerse({
      bookId: targetBook,
      chapterKey: '1',
      verseKey: '1',
      otEdition: 'LXX',
      ntMode: 'HGIB',
      force: false,
      clientOverride: { interactions: { create: async () => { secondCall = true; return { output_text: 'x' }; } } }
    });
    assert.equal(res2.cached, true);
    assert.equal(secondCall, false);
    assert.equal(res2.entry.text, res1.entry.text);
  } finally {
    if (prevTargetExists && prevTargetContent !== null) fs.writeFileSync(targetFile, prevTargetContent, 'utf8');
    else if (fs.existsSync(targetFile)) fs.unlinkSync(targetFile);
    if (prevIndexContent !== null) fs.writeFileSync(indexFile, prevIndexContent, 'utf8');
  }

  // 4) Verificar controles requeridos en UI justo debajo de versiones paralelas
  const uiText = fs.readFileSync(path.join(ROOT, 'js/ui-interlinear.js'), 'utf8');
  for (const needle of [
    'Explicación gramatical (IA)',
    'Generar explicación gramatical',
    'Todo el capítulo',
    'Todo el libro',
    'Todo el Nuevo Testamento',
    'Todo el Antiguo Testamento'
  ]) {
    assert.ok(uiText.includes(needle), `Falta elemento UI requerido: ${needle}`);
  }
  const parallelPos = uiText.indexOf("renderParallelVersionsAccordion({\n        isOpen: state.showParallelVersions");
  const aiPos = uiText.indexOf("renderAiExplanationSection({\n        bookId: activeBook.id");
  assert.ok(parallelPos > 0 && aiPos > parallelPos, 'La explicación gramatical debe renderizarse justo debajo de versiones paralelas');

  return 'Validación path/input, límite <=5000 car., persistencia por defecto y botones (versículo, capítulo, libro, NT, AT) OK';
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
