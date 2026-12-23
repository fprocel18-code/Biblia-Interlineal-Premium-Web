import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const BOOKS_DIR = path.join(ROOT, 'data', 'books');
const HGIB_DIR = path.join(ROOT, 'data', 'nt_hgib_books');
const HEB_DIR = path.join(ROOT, 'data', 'hebrew_books');
const N1904_DIR = path.join(ROOT, 'data', 'macula', 'greek', 'nestle1904');
const STRONG_GR_PATH = path.join(ROOT, 'data', 'diccionario_griego_strong.json');
const NT_GLOSS_OUT = path.join(ROOT, 'data', 'nt_gloss_map.json');
const BRIDGE_OUT = path.join(ROOT, 'data', 'nt_lxx_bridge.json.gz');

const DIACRITIC_REGEX = /[\u0300-\u036f]/g;

function stripGreekDiacritics(input) {
  return String(input || '').normalize('NFD').replace(DIACRITIC_REGEX, '').toLowerCase();
}

function normKey(raw) {
  return stripGreekDiacritics(raw)
    .replace(/ς/g, 'σ')
    .replace(/^[·.,;¶[\]()ʼ'" ]+|[·.,;¶[\]()ʼ'" ]+$/g, '');
}

function normStrong(raw, defaultPrefix = 'G') {
  if (!raw) return null;
  const m = /^([GHgh])?0*(\d+)([A-Za-z])?$/.exec(String(raw).trim());
  if (!m) return null;
  const prefix = (m[1] || defaultPrefix).toUpperCase();
  const num = parseInt(m[2], 10);
  if (Number.isNaN(num)) return null;
  const suffix = (m[3] || '').toUpperCase();
  return `${prefix}${num}${suffix}`;
}

function cleanNtGloss(raw) {
  return String(raw || '')
    .trim()
    .replace(/\[\[/g, '')
    .replace(/\]\]/g, '')
    .replace(/^--/, '')
    .replace(/--$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMorphSig(mRaw) {
  const s = String(mRaw || '').trim();
  if (!s) return '';
  if (s.includes('-')) {
    const segs = s.split('-');
    if (segs[0] === 'V' && segs[1]) {
      const tvm = segs[1].replace(/^2/, '');
      const extra = segs[2] || '';
      if (tvm.includes('P') && extra.length >= 2) return `VP:${tvm[0]}${extra[0]}${extra[1]}`;
      if (tvm.includes('N')) return `VN:${tvm[0]}`;
      if (extra.length >= 2) return `VF:${tvm[0]}${tvm[2] || ''}${extra.slice(0, 2)}`;
      return `V:${tvm}`;
    }
    if (segs[1] && segs[1].length >= 2) {
      return `${segs[0]}:${segs[1].slice(0, 2)}`;
    }
    return segs[0];
  }
  return '';
}

function isBareLemmaLikeGloss(gloss) {
  return !/^(de |del |a |al |en |con |para |por |hacia |sobre |desde |hasta |contra )/i.test(gloss);
}

function isInfinitiveGloss(gloss) {
  const first = gloss.split(/[\s,/]+/)[0]?.toLowerCase() || '';
  return /(ar|er|ir|arse|erse|irse)$/.test(first);
}

function addCount(map, key, val, weight = 1) {
  if (!key || !val || val === '-' || val.toLowerCase() === 'sin dato') return;
  let inner = map.get(key);
  if (!inner) {
    inner = new Map();
    map.set(key, inner);
  }
  inner.set(val, (inner.get(val) || 0) + weight);
}

function pickTop(inner, preferBare = false, preferInf = false) {
  if (!inner || !inner.size) return '';
  let best = '';
  let bestScore = -1;
  for (const [val, count] of inner.entries()) {
    let score = count;
    if (preferBare && isBareLemmaLikeGloss(val)) score += 10000;
    if (preferInf && isInfinitiveGloss(val)) score += 5000;
    if (score > bestScore) {
      bestScore = score;
      best = val;
    }
  }
  return best;
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readGzJson = (p) => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8'));

const flCounts = new Map(); // normForm|normLemma -> Map<gloss, score>
const fCounts = new Map();  // normForm -> Map<gloss, score>
const lCounts = new Map();  // normLemma -> Map<gloss, score>
const lIsVerb = new Set();
const lmCounts = new Map(); // normLemma|morphSig -> Map<gloss, score>
const lStrongCounts = new Map(); // normLemma -> Map<classicStrong, count>

// 1. Load classic Greek Strong dictionary (G1..G5624)
const grStrong = readJson(STRONG_GR_PATH);
const classicStrongSet = new Set();
const strongLemmaToCode = new Map();
for (const e of grStrong) {
  const code = normStrong(e.id, 'G');
  if (!code) continue;
  classicStrongSet.add(code);
  const nl = normKey(e.lexical_form);
  if (nl && !strongLemmaToCode.has(nl)) strongLemmaToCode.set(nl, code);
}

// 2. Index ALL 27 TAGNT books (data/books/nt_*.json) — authoritative true lemmas + Spanish HGIB glosses
const ntBookFiles = fs.readdirSync(BOOKS_DIR).filter((f) => f.startsWith('nt_') && f.endsWith('.json')).sort();
for (const file of ntBookFiles) {
  const book = readJson(path.join(BOOKS_DIR, file));
  for (const ch of book.chapters || []) {
    for (const vs of ch.vs || []) {
      for (const w of vs.w || []) {
        const g = cleanNtGloss(w.g);
        const nf = normKey(w.f);
        const nl = normKey(w.l);
        const rawS = normStrong(w.s, 'G');
        const baseS = rawS ? rawS.replace(/[A-Za-z]+$/, '') : '';
        const classicS = baseS && classicStrongSet.has(baseS) ? baseS : '';
        const isVerb = String(w.m || '').startsWith('V');
        const sig = extractMorphSig(w.m);

        if (nl && classicS) addCount(lStrongCounts, nl, classicS, 1);
        if (isVerb && nl) lIsVerb.add(nl);

        if (g && g !== '-' && g.toLowerCase() !== 'sin dato') {
          if (nf && nl) addCount(flCounts, `${nf}|${nl}`, g, 2);
          if (nf) addCount(fCounts, nf, g, 2);
          if (nl) {
            const nomWeight = (!isVerb && String(w.m || '').includes('-N')) ? 4 : 1;
            addCount(lCounts, nl, g, nomWeight);
          }
          if (nl && sig) addCount(lmCounts, `${nl}|${sig}`, g, 2);
        }
      }
    }
  }
}

// 3. Index ALL 27 HGIB books (data/nt_hgib_books/*.json.gz) — rich Spanish HGIB surface glosses
const hgibFiles = fs.readdirSync(HGIB_DIR).filter((f) => f.endsWith('.json.gz')).sort();
for (const file of hgibFiles) {
  const book = readGzJson(path.join(HGIB_DIR, file));
  for (const ch of book.chapters || []) {
    for (const vs of ch.vs || []) {
      for (const w of vs.w || []) {
        const g = cleanNtGloss(w.g);
        const nf = normKey(w.f);
        if (g && g !== '-' && g.toLowerCase() !== 'sin dato' && nf) {
          addCount(fCounts, nf, g, 1);
        }
      }
    }
  }
}

// 4. Build Nestle 1904 Louw-Nida & semantic domain metadata by classic Strong ID
const BOOK_CODE_MAP = {
  MAT: 'Mt', MRK: 'Mr', LUK: 'Lc', JHN: 'Jn', ACT: 'Hch',
  ROM: 'Ro', '1CO': '1Co', '2CO': '2Co', GAL: 'Gá', EPH: 'Ef',
  PHP: 'Fil', COL: 'Col', '1TH': '1Ts', '2TH': '2Ts', '1TI': '1Ti',
  '2TI': '2Ti', TIT: 'Tit', PHM: 'Flm', HEB: 'Heb', JAS: 'Stg',
  '1PE': '1P', '2PE': '2P', '1JN': '1Jn', '2JN': '2Jn', '3JN': '3Jn',
  JUD: 'Jud', REV: 'Ap'
};

// Map NTTAGNT/HGIB spanish glosses by verse ref + normalized form so sample refs have Spanish glosses
const ntVerseGlossByForm = new Map();
for (const file of ntBookFiles) {
  const book = readJson(path.join(BOOKS_DIR, file));
  for (const ch of book.chapters || []) {
    for (const vs of ch.vs || []) {
      const m = new Map();
      for (const w of vs.w || []) {
        const nf = normKey(w.f);
        const g = cleanNtGloss(w.g);
        if (nf && g && !m.has(nf)) m.set(nf, g);
      }
      ntVerseGlossByForm.set(`${book.id}|${ch.c}:${vs.v}`, m);
    }
  }
}

const FILE_TO_BOOK_ID = {
  mat: 'nt_mat', mrk: 'nt_mrk', luk: 'nt_luk', jhn: 'nt_jhn', act: 'nt_act',
  rom: 'nt_rom', '1co': 'nt_1co', '2co': 'nt_2co', gal: 'nt_gal', eph: 'nt_eph',
  php: 'nt_php', col: 'nt_col', '1th': 'nt_1th', '2th': 'nt_2th', '1ti': 'nt_1ti',
  '2ti': 'nt_2ti', tit: 'nt_tit', phm: 'nt_phm', heb: 'nt_heb', jas: 'nt_jas',
  '1pe': 'nt_1pe', '2pe': 'nt_2pe', '1jn': 'nt_1jn', '2jn': 'nt_2jn', '3jn': 'nt_3jn',
  jud: 'nt_jud', rev: 'nt_rev'
};

const strongDomainStats = new Map(); // classicStrong -> { lnCounts: Map, domCounts: Map, occ: number, sample: null }
const n1904Files = fs.readdirSync(N1904_DIR).filter((f) => f.endsWith('.json.gz')).sort();
for (const file of n1904Files) {
  const base = file.replace(/\.json\.gz$/, '').toLowerCase();
  const bookId = FILE_TO_BOOK_ID[base] || '';
  const data = readGzJson(path.join(N1904_DIR, file));
  for (const v of data.verses || []) {
    const chV = `${v.chapter}:${v.verse}`;
    const glossLookup = ntVerseGlossByForm.get(`${bookId}|${chV}`);
    for (const w of v.words || []) {
      const a = w.attributes || {};
      const strong = normStrong(a.strong, 'G')?.replace(/[A-Za-z]+$/, '');
      if (!strong || !classicStrongSet.has(strong)) continue;
      let st = strongDomainStats.get(strong);
      if (!st) {
        st = { ln: new Map(), dom: new Map(), occ: 0, sample: null };
        strongDomainStats.set(strong, st);
      }
      st.occ++;
      if (a.ln) st.ln.set(a.ln, (st.ln.get(a.ln) || 0) + 1);
      if (a.domain) st.dom.set(a.domain, (st.dom.get(a.domain) || 0) + 1);
      if (!st.sample && a.ref) {
        const refParts = a.ref.split('!');
        const bookAbbr = BOOK_CODE_MAP[refParts[0].split(' ')[0]] || refParts[0].split(' ')[0];
        const chVersePart = refParts[0].split(' ')[1] || chV;
        const form = w.text || a.unicode || '';
        const g = glossLookup?.get(normKey(form)) || '';
        if (form && g) {
          st.sample = [`${bookAbbr} ${chVersePart}`, form, g];
        }
      }
      // Also attach NT Nestle 1904 lemma -> Strong mapping if missing
      const nl = normKey(a.lemma);
      if (nl) addCount(lStrongCounts, nl, strong, 1);
    }
  }
}

// 5. Align OT biblical proper names between LXX and Hebrew OT interlinear (data/hebrew_books/)
function grSkeleton(s) {
  return stripGreekDiacritics(s)
    .replace(/ου/g, 'u')
    .replace(/αι/g, 'e')
    .replace(/ει/g, 'i')
    .replace(/θ/g, 't')
    .replace(/φ/g, 'p')
    .replace(/χ/g, 'k')
    .replace(/β/g, 'b')
    .replace(/γ/g, 'g')
    .replace(/δ/g, 'd')
    .replace(/ζ/g, 'z')
    .replace(/κ/g, 'k')
    .replace(/λ/g, 'l')
    .replace(/μ/g, 'm')
    .replace(/ν/g, 'n')
    .replace(/ξ/g, 'ks')
    .replace(/π/g, 'p')
    .replace(/ρ/g, 'r')
    .replace(/[σς]/g, 's')
    .replace(/τ/g, 't')
    .replace(/ψ/g, 'ps')
    .replace(/[αεηιοωυ]/g, '')
    .replace(/(.)\1+/g, '$1');
}

function hebSkeleton(s) {
  return String(s || '')
    .normalize('NFC')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[אעהוי]/g, '')
    .replace(/ב/g, 'b')
    .replace(/ג/g, 'g')
    .replace(/ד/g, 'd')
    .replace(/ז/g, 'z')
    .replace(/ח/g, 'k')
    .replace(/ט/g, 't')
    .replace(/[כך]/g, 'k')
    .replace(/ל/g, 'l')
    .replace(/[מם]/g, 'm')
    .replace(/[נן]/g, 'n')
    .replace(/ס/g, 's')
    .replace(/[פף]/g, 'p')
    .replace(/[צץ]/g, 's')
    .replace(/ק/g, 'k')
    .replace(/ר/g, 'r')
    .replace(/ש/g, 's')
    .replace(/ת/g, 't')
    .replace(/(.)\1+/g, '$1');
}

const properCounts = new Map();
const properHebStrong = new Map();
const lxxBookFiles = fs.readdirSync(BOOKS_DIR).filter((f) => f.startsWith('lxx_') && f.endsWith('.json')).sort();

for (const file of lxxBookFiles) {
  const hebPath = path.join(HEB_DIR, `${file}.gz`);
  if (!fs.existsSync(hebPath)) continue;
  const lxxBook = readJson(path.join(BOOKS_DIR, file));
  const hebBook = readGzJson(hebPath);
  const hebVerseMap = new Map();
  for (const ch of hebBook.chapters || []) {
    for (const vs of ch.vs || []) {
      hebVerseMap.set(vs.sp || `${ch.c}:${vs.v}`, vs.w || []);
    }
  }
  for (const ch of lxxBook.chapters || []) {
    for (const vs of ch.vs || []) {
      const hWords = hebVerseMap.get(vs.sp || `${ch.c}:${vs.v}`);
      if (!hWords?.length) continue;
      for (const w of vs.w || []) {
        const isProper = w.m === 'N' || /^[Α-ΩἈ-ἏἘ-ἝἨ-ἯἸ-ἿὈ-ὍὙ-ὟὨ-Ὧ]/.test(w.l || '');
        if (!isProper) continue;
        const nl = normKey(w.l);
        if (!nl || lCounts.has(nl) || strongLemmaToCode.has(nl)) continue;
        const gSkel = grSkeleton(w.l);
        if (!gSkel) continue;
        for (const hw of hWords) {
          if (!String(hw.m || '').startsWith('N')) continue;
          const hSkel = hebSkeleton(hw.l || hw.f);
          if (!hSkel) continue;
          const match =
            hSkel === gSkel ||
            (gSkel.length >= 3 && hSkel.length >= 3 && (hSkel.includes(gSkel.slice(0, 3)) || gSkel.includes(hSkel.slice(0, 3))) && gSkel[0] === hSkel[0]);
          if (!match) continue;
          const cleanG = String(hw.g || '')
            .replace(/^(de |del |a |al |para |en |y |con |hacia |sobre |el |la |los |las )/i, '')
            .trim();
          if (cleanG && cleanG !== '-' && /^[A-ZÁÉÍÓÚÑ]/.test(cleanG)) {
            addCount(properCounts, nl, cleanG, 1);
            if (hw.s && !properHebStrong.has(nl)) properHebStrong.set(nl, hw.s);
          }
        }
      }
    }
  }
}

// 6. Finalize outputs
const flOut = {};
for (const [k, inner] of [...flCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const best = pickTop(inner, false, false);
  if (best) flOut[k] = best;
}

const fOut = {};
for (const [k, inner] of [...fCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const best = pickTop(inner, false, false);
  if (best) fOut[k] = best;
}

const lOut = {};
for (const [k, inner] of [...lCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const best = pickTop(inner, true, lIsVerb.has(k));
  if (best) lOut[k] = best;
}

const lmOut = {};
for (const [k, inner] of [...lmCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const best = pickTop(inner, false, false);
  if (best) lmOut[k] = best;
}

const lsOut = {};
for (const [nl, code] of strongLemmaToCode.entries()) {
  lsOut[nl] = code;
}
for (const [nl, inner] of lStrongCounts.entries()) {
  const best = pickTop(inner, false, false);
  if (best) lsOut[nl] = best;
}
// Canonicalize common Attic/LXX lemma spellings directly to their classic NT Strong ID
const CANONICAL_LXX_STRONG = {
  γιγνομαι: 'G1096',
  γιγνωσκω: 'G1097',
  επιγιγνωσκω: 'G1921',
  παραγιγνομαι: 'G3854',
  αναγιγνωσκω: 'G314',
  προγιγνωσκω: 'G4267',
  συγγιγνωσκω: 'G4853',
  οιδα: 'G1492',
  ειπον: 'G2036',
  εξολεθρευω: 'G1842',
  ολεθρευω: 'G3645',
  διαρηγνυμι: 'G1284',
  αποριπτω: 'G641',
  αποανιζω: 'G853',
  περαιρεω: 'G4014',
  καιεγω: 'G2504',
  χειμαρρουσ: 'G5493',
  βορεασ: 'G1005',
  χερουβιν: 'G5502',
  χερουβειμ: 'G5502',
  λευειτησ: 'G3019',
  σαλωμων: 'G4672',
  μωσησ: 'G3475',
  μωυσησ: 'G3475',
  μωυσηι: 'G3475',
  δαυιδ: 'G1138',
  ηλιου: 'G2243',
  αβραμ: 'G11',
  πιμπλημι: 'G4130',
  κρεμαζω: 'G2910',
  θυμιαζω: 'G2370',
  ακροσ: 'G206',
  κυκλοσ: 'G2945',
  επισκεπτω: 'G1980',
  βδελυσσω: 'G948',
  αυλιζω: 'G835',
  ψευδω: 'G5574',
  αγαλλιαομαι: 'G21',
  ευαγγελιζω: 'G2097',
  μανασση: 'G3128',
  μανασσησ: 'G3128'
};
for (const [k, s] of Object.entries(CANONICAL_LXX_STRONG)) {
  if (classicStrongSet.has(s)) lsOut[k] = s;
}

const ndOut = {};
for (const [s, st] of [...strongDomainStats.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const topLn = pickTop(st.ln);
  const topDom = pickTop(st.dom);
  ndOut[s] = [
    topLn,
    topDom,
    st.occ,
    st.sample ? st.sample[0] : '',
    st.sample ? st.sample[1] : '',
    st.sample ? st.sample[2] : ''
  ];
}

const pnOut = {};
for (const [nl, inner] of [...properCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const best = pickTop(inner);
  if (best) {
    const hs = properHebStrong.get(nl) || '';
    pnOut[nl] = hs ? [best, hs] : [best];
  }
}

const ntGlossPayload = { fl: flOut, l: lOut, f: fOut };
fs.writeFileSync(NT_GLOSS_OUT, JSON.stringify(ntGlossPayload));

const bridgePayload = { lm: lmOut, ls: lsOut, nd: ndOut, pn: pnOut };
const gzBridge = zlib.gzipSync(Buffer.from(JSON.stringify(bridgePayload), 'utf8'), { level: 9 });
fs.writeFileSync(BRIDGE_OUT, gzBridge);

console.log('Generated data/nt_gloss_map.json:', {
  bytes: fs.statSync(NT_GLOSS_OUT).size,
  fl: Object.keys(flOut).length,
  l: Object.keys(lOut).length,
  f: Object.keys(fOut).length
});
console.log('Generated data/nt_lxx_bridge.json.gz:', {
  gzBytes: gzBridge.length,
  lm: Object.keys(lmOut).length,
  ls: Object.keys(lsOut).length,
  nd: Object.keys(ndOut).length,
  pn: Object.keys(pnOut).length
});
