const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DATA_DIR = path.join(__dirname, 'data');

const USFM_BY_ORDER = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
  '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
  'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
  'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH',
  'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
  '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV'
];

const BOOK_ID_TO_USFM = {
  lxx_gen: 'GEN', lxx_exod: 'EXO', lxx_lev: 'LEV', lxx_num: 'NUM', lxx_deut: 'DEU',
  lxx_josh_b: 'JOS', lxx_judg_b: 'JDG', lxx_ruth: 'RUT', lxx_1sam: '1SA', lxx_2sam: '2SA',
  lxx_1kgs: '1KI', lxx_2kgs: '2KI', lxx_1chr: '1CH', lxx_2chr: '2CH', lxx_ezra: 'EZR',
  lxx_neh: 'NEH', lxx_esth: 'EST', lxx_job: 'JOB', lxx_ps: 'PSA', lxx_prov: 'PRO',
  lxx_qoh: 'ECC', lxx_cant: 'SNG', lxx_isa: 'ISA', lxx_jer: 'JER', lxx_lam: 'LAM',
  lxx_ezek: 'EZK', lxx_dan_th: 'DAN', lxx_hos: 'HOS', lxx_joel: 'JOL', lxx_amos: 'AMO',
  lxx_obad: 'OBA', lxx_jonah: 'JON', lxx_mic: 'MIC', lxx_nah: 'NAM', lxx_hab: 'HAB',
  lxx_zeph: 'ZEP', lxx_hag: 'HAG', lxx_zech: 'ZEC', lxx_mal: 'MAL',
  nt_mat: 'MAT', nt_mrk: 'MRK', nt_luk: 'LUK', nt_jhn: 'JHN', nt_act: 'ACT',
  nt_rom: 'ROM', nt_1co: '1CO', nt_2co: '2CO', nt_gal: 'GAL', nt_eph: 'EPH',
  nt_php: 'PHP', nt_col: 'COL', nt_1th: '1TH', nt_2th: '2TH', nt_1ti: '1TI',
  nt_2ti: '2TI', nt_tit: 'TIT', nt_phm: 'PHM', nt_heb: 'HEB', nt_jas: 'JAS',
  nt_1pe: '1PE', nt_2pe: '2PE', nt_1jn: '1JN', nt_2jn: '2JN', nt_3jn: '3JN',
  nt_jud: 'JUD', nt_rev: 'REV'
};

const VALID_USFMS = new Set(USFM_BY_ORDER);

const BIBLE_VERSION_DEFS = [
  { id: 'RVR1960', abbr: 'RVR1960', title: 'Reina-Valera 1960', file: 'RVR1960_vid_149.json', type: 'vid' },
  { id: 'RVA2015', abbr: 'RVA2015', title: 'Reina-Valera Actualizada (2015)', file: 'RVA2015_vid_1782.json', type: 'vid' },
  { id: 'RVC', abbr: 'RVC', title: 'Reina-Valera Contemporánea', file: 'RVC_vid_146.json', type: 'vid' },
  { id: 'LBLA', abbr: 'LBLA', title: 'La Biblia de las Américas', file: 'LBLA_vid_89.json', type: 'vid' },
  { id: 'NBLA', abbr: 'NBLA', title: 'Nueva Biblia de las Américas', file: 'NBLA_vid_103.json', type: 'vid' },
  { id: 'NVI_ES', abbr: 'NVI (Esp.)', title: 'Nueva Versión Internacional (Español)', file: 'NVI_vid_128.json', type: 'vid' },
  { id: 'NVI_CST', abbr: 'NVI (Cast.)', title: 'Nueva Versión Internacional (Castellano)', file: 'NVI_vid_1637.json', type: 'vid' },
  { id: 'NTV', abbr: 'NTV', title: 'Nueva Traducción Viviente', file: 'NTV_vid_127.json', type: 'vid' },
  { id: 'DHH94I', abbr: 'DHH94I', title: 'Dios Habla Hoy (1994, Interconf.)', file: 'DHH94I_vid_52.json', type: 'vid' },
  { id: 'DHHS94', abbr: 'DHHS94', title: 'Dios Habla Hoy Estándar', file: 'DHHS94_vid_1846.json', type: 'vid' },
  { id: 'TLA', abbr: 'TLA', title: 'Traducción en Lenguaje Actual', file: 'TLA_vid_176.json', type: 'vid' },
  { id: 'TLAI', abbr: 'TLAI', title: 'Traducción en Lenguaje Actual Interconf.', file: 'TLAI_vid_178.json', type: 'vid' },
  { id: 'TNM1987', abbr: 'TNM 1987', title: 'Traducción del Nuevo Mundo (1987)', file: 'TNM 1987.json', type: 'tnm' },
  { id: 'TNM2019', abbr: 'TNM 2019', title: 'Traducción del Nuevo Mundo (2019)', file: 'TNM 2019.json', type: 'tnm' }
];

let indexedVersionsPromise = null;
let indexedVersions = null;

function indexVidVersion(raw) {
  const byUsfm = new Map();
  for (const book of raw.books || []) {
    if (!book || !VALID_USFMS.has(book.usfm)) continue;
    const bMap = new Map();
    for (const ch of book.chapters || []) {
      const chNum = String(ch.usfm || '').split('.')[1];
      if (!chNum) continue;
      let seenFirstVerse = false;
      for (const item of ch.items || []) {
        if (item.type === 'label' && !seenFirstVerse && book.usfm === 'PSA') {
          const lbl = (item.lines || []).join(' ').replace(/\s+/g, ' ').trim();
          if (lbl) {
            const titleKey = `${chNum}:Título`;
            const prev = bMap.get(titleKey);
            bMap.set(titleKey, {
              text: prev ? `${prev.text} ${lbl}` : lbl,
              span: null
            });
          }
          continue;
        }
        if (item.type !== 'verse' || !Array.isArray(item.verse_numbers) || !item.verse_numbers.length) {
          continue;
        }
        seenFirstVerse = true;
        const txt = (item.lines || []).join(' ').replace(/\s+/g, ' ').trim();
        if (!txt) continue;
        const span = item.verse_numbers.length > 1
          ? `${item.verse_numbers[0]}–${item.verse_numbers[item.verse_numbers.length - 1]}`
          : null;
        for (const vn of item.verse_numbers) {
          const k = `${chNum}:${vn}`;
          const prev = bMap.get(k);
          if (prev) {
            bMap.set(k, {
              text: `${prev.text} ${txt}`,
              span: prev.span || span
            });
          } else {
            bMap.set(k, { text: txt, span });
          }
        }
      }
    }
    byUsfm.set(book.usfm, bMap);
  }
  return byUsfm;
}

function indexTnmVersion(raw) {
  const byUsfm = new Map();
  const books = raw.books || [];
  for (let i = 0; i < books.length && i < USFM_BY_ORDER.length; i++) {
    const usfm = USFM_BY_ORDER[i];
    const book = books[i];
    const bMap = new Map();
    for (const ch of book.chapters || []) {
      const chNum = String(ch.chapter);
      for (const v of ch.verses || []) {
        let txt = String(v.text || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt === String(v.verse)) continue;
        if (Number(v.verse) === 1 && Number(ch.chapter) >= 2) {
          const dropCapRe = new RegExp(`^${chNum}\\s+(?=[A-ZÁÉÍÓÚÑ¿¡"”«(])`);
          txt = txt.replace(dropCapRe, '');
        }
        bMap.set(`${chNum}:${v.verse}`, { text: txt, span: null });
      }
    }
    byUsfm.set(usfm, bMap);
  }
  return byUsfm;
}

async function ensureBibleVersionsIndexed() {
  if (indexedVersions) return indexedVersions;
  if (indexedVersionsPromise) return indexedVersionsPromise;

  indexedVersionsPromise = (async () => {
    const built = [];
    for (const def of BIBLE_VERSION_DEFS) {
      const filePath = path.join(DATA_DIR, def.file);
      try {
        const rawText = await fs.promises.readFile(filePath, 'utf8');
        const parsed = JSON.parse(rawText);
        const byUsfm = def.type === 'tnm' ? indexTnmVersion(parsed) : indexVidVersion(parsed);
        built.push({
          id: def.id,
          abbr: def.abbr,
          title: def.title,
          byUsfm
        });
      } catch (err) {
        console.warn(`Could not index ${def.file}:`, err.message);
      }
    }
    indexedVersions = built;
    return built;
  })();

  try {
    return await indexedVersionsPromise;
  } catch (err) {
    indexedVersionsPromise = null;
    throw err;
  }
}

function resolveVerseCandidates(chapter, verse, sp) {
  const candidates = [];
  const addCandidate = (c, v) => {
    if (!c || !v) return;
    const exact = `${c}:${v}`;
    if (!candidates.includes(exact)) candidates.push(exact);
    const numMatch = /^(\d+)[a-z]+$/i.exec(String(v).trim());
    if (numMatch) {
      const base = `${c}:${numMatch[1]}`;
      if (!candidates.includes(base)) candidates.push(base);
    }
  };

  if (sp) {
    const spMatch = /^(\d+):(.+)$/.exec(String(sp).trim());
    if (spMatch) {
      addCandidate(spMatch[1], spMatch[2]);
    }
  }
  addCandidate(String(chapter || '').trim(), String(verse || '').trim());
  return candidates;
}

app.get('/api/parallel-verses', async (req, res) => {
  const bookId = String(req.query.bookId || '').trim();
  const chapter = String(req.query.chapter || '').trim();
  const verse = String(req.query.verse || '').trim();
  const sp = String(req.query.sp || '').trim();

  const usfm = BOOK_ID_TO_USFM[bookId];
  if (!usfm || !chapter || !verse) {
    return res.status(400).json({ error: 'Parámetros bookId, chapter y verse son obligatorios.' });
  }

  try {
    const versions = await ensureBibleVersionsIndexed();
    const candidates = resolveVerseCandidates(chapter, verse, sp);
    const results = versions.map((ver) => {
      const bMap = ver.byUsfm.get(usfm);
      let hit = null;
      if (bMap) {
        for (const key of candidates) {
          if (bMap.has(key)) {
            hit = bMap.get(key);
            break;
          }
        }
      }
      return {
        id: ver.id,
        abbr: ver.abbr,
        title: ver.title,
        text: hit ? hit.text : null,
        span: hit ? hit.span : null
      };
    });

    return res.json({
      bookId,
      usfm,
      chapter,
      verse,
      versions: results
    });
  } catch (err) {
    console.error('Error serving /api/parallel-verses:', err);
    return res.status(500).json({ error: 'No se pudieron cargar las versiones paralelas.' });
  }
});

app.use(express.static(__dirname));

app.use((req, res) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  return res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
  setTimeout(() => {
    ensureBibleVersionsIndexed().catch(() => {});
  }, 250);
});
