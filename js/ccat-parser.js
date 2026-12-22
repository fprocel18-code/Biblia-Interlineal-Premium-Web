import {
  isHebrewMorphCode,
  decodeHebrewMorphToSpanish,
  buildHebrewPedagogicalGuide
} from './hebrew-morph.js';

const POS_MAP = {
  N: 'Sustantivo', A: 'Adjetivo', RA: 'Artículo determinado', RD: 'Pronombre demostrativo',
  RI: 'Pronombre interrogativo/indefinido', RP: 'Pronombre personal/posesivo',
  RR: 'Pronombre relativo', RX: 'Pronombre relativo indefinido (ὅστις)',
  C: 'Conjunción', X: 'Partícula', I: 'Interjección', M: 'Numeral indeclinable',
  P: 'Preposición', D: 'Adverbio', V: 'Verbo',
  CONJ: 'Conjunción', PREP: 'Preposición', ADV: 'Adverbio', PRT: 'Partícula',
  INJ: 'Interjección', HEB: 'Palabra hebrea/aramea transliterada',
  ARAM: 'Palabra aramea transliterada', COND: 'Partícula condicional'
};

const CASE_MAP = { N: 'nominativo', G: 'genitivo', D: 'dativo', A: 'acusativo', V: 'vocativo' };
const NUM_MAP = { S: 'singular', D: 'dual', P: 'plural' };
const GEN_MAP = { M: 'masculino', F: 'femenino', N: 'neutro' };
const TENSE_MAP = {
  P: 'presente', I: 'imperfecto', F: 'futuro', A: 'aoristo',
  X: 'perfecto', Y: 'pluscuamperfecto', R: 'perfecto', L: 'pluscuamperfecto'
};
const VOICE_MAP = {
  A: 'voz activa',
  M: 'voz media (o media/pasiva en formas ambiguas)',
  P: 'voz pasiva',
  D: 'voz deponente (media/pasiva en forma, activa en sentido)',
  E: 'voz media o pasiva (forma idéntica)',
  O: 'deponente pasivo',
  N: 'deponente medio/pasivo'
};
const MOOD_MAP = {
  I: 'indicativo', D: 'imperativo', M: 'imperativo', S: 'subjuntivo',
  O: 'optativo', N: 'infinitivo', P: 'participio'
};
const VERB_STEM_NOTES = {
  V2: 'verbo contracto en -έω', V3: 'verbo contracto en -άω', V4: 'verbo contracto en -όω',
  VB: 'aoristo 2.º', VZ: 'aoristo 2.º irregular', V9: 'verbo εἰμί / εἶμι',
  V5: 'verbo en -μι', V6: 'verbo en -μι (tema en -α)',
  V7: 'verbo en -μι (tema en -ε)', V8: 'verbo en -μι (tema en -ο)'
};
const TAGNT_POS = {
  N: 'Sustantivo', A: 'Adjetivo', T: 'Artículo determinado', P: 'Pronombre personal',
  R: 'Pronombre relativo', D: 'Pronombre demostrativo', C: 'Pronombre recíproco',
  K: 'Pronombre correlativo', I: 'Pronombre interrogativo', X: 'Pronombre indefinido',
  Q: 'Pronombre/adverbio correlativo', F: 'Pronombre reflexivo', S: 'Pronombre posesivo',
  V: 'Verbo',
  Art: 'Artículo determinado', PPro: 'Pronombre personal', DPro: 'Pronombre demostrativo',
  RelPro: 'Pronombre relativo', IPro: 'Pronombre interrogativo/indefinido',
  RefPro: 'Pronombre reflexivo', RecPro: 'Pronombre recíproco',
  Prtcl: 'Partícula', IntPrtcl: 'Partícula interrogativa',
  Cj: 'Conjunción', Prep: 'Preposición', Adv: 'Adverbio',
  Heb: 'Palabra hebrea/aramea transliterada', Interj: 'Interjección'
};

export const LOADED_LEMMAS = new Set([
  'ἐκκλησία', 'πίστις', 'βαπτίζω', 'δικαιοσύνη', 'λόγος',
  'πνεῦμα', 'χριστός', 'μεσσίας', 'διαθήκη', 'κύριος'
]);

const DIACRITIC_REGEX = /[\u0300-\u036f]/g;
const ALL_CAPS_TAG_REGEX = /\s*\([A-Z\s]+\)/g;
const LEMMA_ALIASES = {
  ειπον: 'λεγω',
  γιγνομαι: 'γινομαι',
  γιγνωσκω: 'γινωσκω',
  ουτωσ: 'ουτω',
  οιδα: 'ειδω',
  δαυιδ: 'δαυειδ'
};

export function stripGreekDiacritics(input) {
  if (!input) return '';
  return String(input).normalize('NFD').replace(DIACRITIC_REGEX, '').toLowerCase();
}

export function normalizeGreekKey(raw) {
  return stripGreekDiacritics(raw)
    .replace(/ς/g, 'σ')
    .replace(/^[·.,;¶[\]()ʼ'" ]+|[·.,;¶[\]()ʼ'" ]+$/g, '');
}

export function normalizeStrongCode(raw, defaultPrefix = 'G') {
  if (!raw) return null;
  const m = /^([GHgh])?0*(\d+)([A-Za-z])?$/.exec(String(raw).trim());
  if (!m) return null;
  const prefix = (m[1] || defaultPrefix).toUpperCase();
  const num = parseInt(m[2], 10);
  if (Number.isNaN(num)) return null;
  const suffix = (m[3] || '').toUpperCase();
  return `${prefix}${num}${suffix}`;
}

function decodeHgibVerb(rest, extra) {
  if (!rest) return null;
  const tCh = rest[0];
  const t = TENSE_MAP[tCh];
  if (!t) return null;
  const tail = rest.slice(1);
  let mCh, voiceRaw;
  if (tail.endsWith('M/P') && tail.length >= 4) {
    mCh = tail[0];
    voiceRaw = 'M/P';
  } else if (tail.length >= 2) {
    mCh = tail[0];
    voiceRaw = tail.slice(1);
  } else {
    return null;
  }
  const m = MOOD_MAP[mCh];
  if (!m) return null;
  let v;
  if (voiceRaw === 'M/P') v = 'voz media o pasiva';
  else if ('AMPDEON'.includes(voiceRaw[0]) && voiceRaw.length === 1) v = VOICE_MAP[voiceRaw[0]] || voiceRaw;
  else return null;

  if (mCh === 'P' && extra.length >= 3) {
    const c = CASE_MAP[extra[0]] || extra[0];
    const second = extra[1];
    const third = extra[2];
    const [n, g] = 'MFN'.includes(second) && 'SPD'.includes(third)
      ? [NUM_MAP[third] || third, GEN_MAP[second] || second]
      : [NUM_MAP[second] || second, GEN_MAP[third] || third];
    return `Verbo, participio ${t}, ${v}, ${c} ${n} ${g}`;
  }
  if (mCh === 'N') {
    return `Verbo, infinitivo ${t}, ${v}`;
  }
  if (extra.length >= 2) {
    const p = extra[0];
    const n = NUM_MAP[extra[1]] || extra[1];
    return `Verbo, ${t}, ${v}, ${m}, ${p}.ª persona ${n}`;
  }
  return `Verbo, ${t}, ${v}, ${m}`;
}

function isLikelyHgibVerb(rest, extra = '') {
  if (rest.includes('M/P')) return true;
  if (rest.length === 2 && rest[1] === 'N') return false;
  if (rest.length >= 3) {
    const second = rest[1];
    const third = rest[2];
    if (second === 'N' && extra && extra.length >= 3) return false;
    // If extra looks like person+number (e.g. 3S, 2P), V-APM-3S is Robinson Aorist Passive Imperative, NOT HGIB participle
    if (second === 'P' && /^[123][SPD]$/.test(extra)) return false;
    if ('ISO'.includes(second)) return true;
    if (second === 'P' && 'AM'.includes(third)) return true;
    if (second === 'N' && 'AMP'.includes(third)) return true;
  }
  return false;
}

function decodeTagntMorph(raw, preferHgibOrder = false) {
  const clean = String(raw || '').trim();
  if (POS_MAP[clean]) return POS_MAP[clean];
  if (TAGNT_POS[clean]) return TAGNT_POS[clean];
  const segments = clean.split('-');
  const pos = segments[0] || '';
  const rest = segments[1] || '';
  const extra = segments[2] || '';

  if (pos === 'Adv') {
    if (rest === 'NegPrt') return 'Adverbio / partícula negativa';
    if (rest === 'C') return 'Adverbio comparativo';
    if (rest === 'S') return 'Adverbio superlativo';
    return 'Adverbio';
  }
  if (pos === 'V' && rest) {
    if (preferHgibOrder || isLikelyHgibVerb(rest, extra)) {
      const hgib = decodeHgibVerb(rest, extra);
      if (hgib) return hgib;
    }
    let idx = 0;
    let secondNote = '';
    if (rest[0] === '2') {
      secondNote = ' (2.º)';
      idx = 1;
    }
    const tCh = rest[idx];
    const vCh = rest[idx + 1];
    const mCh = rest[idx + 2];
    const t = tCh ? (TENSE_MAP[tCh] || tCh) : '';
    const v = vCh ? (VOICE_MAP[vCh] || vCh) : '';
    const m = mCh ? (MOOD_MAP[mCh] || mCh) : '';
    if (mCh === 'P' && extra.length >= 3) {
      const c = CASE_MAP[extra[0]] || extra[0];
      const n = NUM_MAP[extra[1]] || extra[1];
      const g = GEN_MAP[extra[2]] || extra[2];
      return `Verbo, participio ${t}${secondNote}, ${v}, ${c} ${n} ${g}`;
    }
    if (mCh === 'N') {
      return `Verbo, infinitivo ${t}${secondNote}, ${v}`;
    }
    if (extra.length >= 2) {
      const p = extra[0];
      const n = NUM_MAP[extra[1]] || extra[1];
      return `Verbo, ${t}${secondNote}, ${v}, ${m}, ${p}.ª persona ${n}`;
    }
    return `Verbo, ${t}${secondNote}, ${v}, ${m}`;
  }

  const label = TAGNT_POS[pos];
  if (label && rest.length >= 3) {
    if ((pos === 'PPro' || pos === 'RefPro') && rest.length >= 4 && '123'.includes(rest[2])) {
      const c = CASE_MAP[rest[0]] || rest[0];
      const g = GEN_MAP[rest[1]] || rest[1];
      const pers = rest[2];
      const n = NUM_MAP[rest[3]] || rest[3];
      return `${label}, ${pers}.ª persona, ${c} ${n} ${g}`;
    }
    if ((pos === 'P' || pos === 'PPro') && '123'.includes(rest[0])) {
      const pers = rest[0];
      const c = CASE_MAP[rest[1]] || rest[1];
      const n = NUM_MAP[rest[2]] || rest[2];
      return `${label}, ${pers}.ª persona, ${c} ${n}`;
    }
    const c = CASE_MAP[rest[0]] || rest[0];
    const second = rest[1];
    const third = rest[2];
    const [n, g] = 'MFN'.includes(second) && 'SPD'.includes(third)
      ? [NUM_MAP[third] || third, GEN_MAP[second] || second]
      : [NUM_MAP[second] || second, GEN_MAP[third] || third];
    const extraMap = {
      P: ' (nombre propio)',
      T: ' (título)',
      L: ' (lugar)',
      C: ' (comparativo)',
      S: ' (superlativo)'
    };
    return `${label}, ${c} ${n} ${g}${extraMap[extra] || ''}`;
  }
  return clean;
}

export function decodeCcatMorphToSpanish(morphRaw, preferHgibOrder = false) {
  if (!morphRaw || !String(morphRaw).trim()) return 'sin dato';
  const trimmed = String(morphRaw).trim();
  if (isHebrewMorphCode(trimmed)) {
    return decodeHebrewMorphToSpanish(trimmed);
  }
  if (trimmed.includes('-') || POS_MAP[trimmed] || TAGNT_POS[trimmed]) {
    return decodeTagntMorph(trimmed, preferHgibOrder);
  }
  const parts = trimmed.split(/\s+/);
  const type = parts[0] || '';
  const parse = parts[1] || '';

  if (type.startsWith('R') && POS_MAP[type]) {
    const base = POS_MAP[type];
    if (parse.length >= 3) {
      const c = CASE_MAP[parse[0]] || parse[0];
      const n = NUM_MAP[parse[1]] || parse[1];
      const g = GEN_MAP[parse[2]] || parse[2];
      return `${base}, ${c} ${n} ${g}`;
    }
    return base;
  }
  if (POS_MAP[type]) return POS_MAP[type];

  if (type.startsWith('N')) {
    if (type === 'N') return 'Sustantivo propio indeclinable (transliterado)';
    const decl = type.startsWith('N1') ? '1.ª decl.'
      : type.startsWith('N2') ? '2.ª decl.'
      : type.startsWith('N3') ? '3.ª decl.' : '';
    const declPart = decl ? ` (${decl})` : '';
    if (parse.length >= 3) {
      const c = CASE_MAP[parse[0]] || parse[0];
      const n = NUM_MAP[parse[1]] || parse[1];
      const g = GEN_MAP[parse[2]] || parse[2];
      return `Sustantivo${declPart}, ${c} ${n} ${g}`;
    }
    return `Sustantivo${declPart}`;
  }

  if (type.startsWith('A')) {
    const twoTerm = type === 'A1B' ? ' (de 2 terminaciones)' : '';
    if (parse.length >= 3) {
      const c = CASE_MAP[parse[0]] || parse[0];
      const n = NUM_MAP[parse[1]] || parse[1];
      const g = GEN_MAP[parse[2]] || parse[2];
      const deg = parse[3] === 'C' ? ', comparativo' : parse[3] === 'S' ? ', superlativo' : '';
      return `Adjetivo${twoTerm}, ${c} ${n} ${g}${deg}`;
    }
    return `Adjetivo${twoTerm}`;
  }

  if (type.startsWith('V')) {
    const stemKey = type.slice(0, 2);
    const stemNote = VERB_STEM_NOTES[stemKey] ? ` (${VERB_STEM_NOTES[stemKey]})` : '';
    if (parse.length >= 3) {
      const t = TENSE_MAP[parse[0]] || parse[0];
      const v = VOICE_MAP[parse[1]] || parse[1];
      const m = MOOD_MAP[parse[2]] || parse[2];
      if (parse[2] === 'P' && parse.length >= 6) {
        const c = CASE_MAP[parse[3]] || parse[3];
        const n = NUM_MAP[parse[4]] || parse[4];
        const g = GEN_MAP[parse[5]] || parse[5];
        return `Verbo${stemNote}, participio ${t}, ${v}, ${c} ${n} ${g}`;
      }
      if (parse[2] === 'N') {
        return `Verbo${stemNote}, infinitivo ${t}, ${v}`;
      }
      if (parse.length >= 5) {
        const p = parse[3];
        const n = NUM_MAP[parse[4]] || parse[4];
        return `Verbo${stemNote}, ${t}, ${v}, ${m}, ${p}.ª persona ${n}`;
      }
      return `Verbo${stemNote}, ${t}, ${v}, ${m}`;
    }
    return `Verbo${stemNote}`;
  }

  return trimmed;
}

export function cleanNtGlossText(raw) {
  return String(raw || '')
    .trim()
    .replace(/\[\[/g, '')
    .replace(/\]\]/g, '')
    .replace(/^--/, '')
    .replace(/--$/, '')
    .trim();
}

export function cleanPrimaryTbesgGloss(rawGl) {
  let s = String(rawGl || '').trim();
  if (!s || s.toLowerCase() === 'sin dato') return s;
  s = s.replace(ALL_CAPS_TAG_REGEX, '');
  s = s.split(':')[0].split(';')[0].replace(/^\/+|\/+$/g, '');
  if (s.includes('/')) {
    s = s.split('/').find((x) => x.trim().length > 0) || '';
  }
  return s.trim() || String(rawGl).trim();
}

export function resolveWordGloss(w, tbesgEntry, ntGlossMap, strongsId = '', greekStrongGlosses = null) {
  const rawNt = w.g ? cleanNtGlossText(w.g) : '';
  if (rawNt) return [rawNt, false];

  if (ntGlossMap) {
    const nf = normalizeGreekKey(w.f);
    const nlRaw = normalizeGreekKey(w.l);
    const nl = LEMMA_ALIASES[nlRaw] || nlRaw;
    if (nf && nl && ntGlossMap.fl?.[`${nf}|${nl}`]) {
      return [ntGlossMap.fl[`${nf}|${nl}`], false];
    }
    if (!String(w.m || '').startsWith('V') && nl && ntGlossMap.l?.[nl]) {
      return [ntGlossMap.l[nl], false];
    }
  }

  if (greekStrongGlosses && strongsId && strongsId !== 'sin dato') {
    const normStrong = normalizeStrongCode(strongsId);
    const strongEs = greekStrongGlosses[strongsId] || (normStrong ? greekStrongGlosses[normStrong] : '');
    if (strongEs) return [strongEs, false];
  }

  if (tbesgEntry) {
    const primaryEn = cleanPrimaryTbesgGloss(tbesgEntry.gl);
    if (primaryEn) return [primaryEn, true];
  }

  return ['sin dato', false];
}

export function buildBookOccurrenceIndex(book) {
  const counts = new Map();
  const samples = new Map();
  for (const ch of book.chapters || []) {
    for (const vs of ch.vs || []) {
      let cachedVerseText = null;
      const seenInVerse = new Set();
      for (const item of vs.w || []) {
        const lemma = item.l;
        counts.set(lemma, (counts.get(lemma) || 0) + 1);
        if (!seenInVerse.has(lemma)) {
          seenInVerse.add(lemma);
          let list = samples.get(lemma);
          if (!list) {
            list = [];
            samples.set(lemma, list);
          }
          if (list.length < 5) {
            if (cachedVerseText === null) {
              cachedVerseText = (vs.w || []).map((x) => x.f).join(' ');
            }
            list.push({
              ref: `${book.nameEs} ${vs.gr} (${vs.sp})`,
              form: item.f,
              context: cachedVerseText
            });
          }
        }
      }
    }
  }
  const result = new Map();
  for (const [lemma, total] of counts.entries()) {
    result.set(lemma, { total, sampleRefs: samples.get(lemma) || [] });
  }
  return result;
}

export function compactWordToWordData({
  w, book, chapterKey, verseKey, index,
  tbesgAll, occurrenceIndex, ntGlossMap, greekStrongGlosses, greekLemmaToStrongs
}) {
  const isHebrew = book.testament === 'HEB';
  const isHgib = (book.source || '').toLowerCase().includes('hgib');
  const morphAnalysisEs = isHebrew
    ? decodeHebrewMorphToSpanish(w.m)
    : decodeCcatMorphToSpanish(w.m, isHgib);

  let strongsId = w.s && w.s.length ? w.s : '';
  if (!strongsId && !isHebrew) {
    strongsId =
      tbesgAll?.lemmaToStrongs?.[w.l] ||
      tbesgAll?.looseToStrongs?.[stripGreekDiacritics(w.l)] ||
      greekLemmaToStrongs?.[w.l] ||
      '';
  }
  if (!strongsId) strongsId = 'sin dato';

  const cleanStrongs = strongsId.replace(/[A-Za-z]+$/, '');
  let tbesgEntry = null;
  if (!isHebrew && tbesgAll) {
    tbesgEntry =
      tbesgAll.byStrongs?.[strongsId] ||
      tbesgAll.byStrongs?.[cleanStrongs] ||
      (tbesgAll.lemmaToStrongs?.[w.l] ? tbesgAll.byStrongs?.[tbesgAll.lemmaToStrongs[w.l]] : null) ||
      null;
  }

  const occ = occurrenceIndex?.get(w.l);
  const totalInBook = occ ? occ.total : 0;
  const sampleRefs = occ ? occ.sampleRefs : [];

  let variants = null;
  if (book.testament === 'NT' && !isHgib && (w.var || (w.ed && w.ed !== 'NKO'))) {
    variants = [
      {
        baseReading: `${w.f} (${w.wit || 'ediciones principales'})`,
        baseWitnesses: `Testimonio TAGNT: ${w.ed || 'NKO'} · ${w.wit || 'sin dato'}`,
        readings: [
          {
            readingGreek: w.var || `Diferencia editorial (${w.ed})`,
            readingBeta: w.ed || 'TAGNT',
            witnesses: w.var
              ? 'Aparato de ediciones STEPBible TAGNT (NA28 / TR / Byz / WH)'
              : (w.wit || 'TAGNT'),
            classification: 'Ediciones críticas NT (NA28 / TR / Bizantino)',
            variantType: w.var ? 'variante registrada en TAGNT' : 'diferencia entre ediciones',
            effectOnMeaning: w.var
              ? `Registro literal de TAGNT: ${w.var}`
              : 'Solo presente en un subconjunto de ediciones críticas del NT.'
          }
        ]
      }
    ];
  }

  const isLoaded = !isHebrew && (LOADED_LEMMAS.has(String(w.l || '').toLowerCase()) || LOADED_LEMMAS.has(stripGreekDiacritics(w.l)));
  const [glossEs, glossNeedsTranslation] = resolveWordGloss(
    w, tbesgEntry, ntGlossMap, strongsId, greekStrongGlosses
  );

  return {
    id: `${book.id}:${chapterKey}:${verseKey}:${index + 1}`,
    position: index + 1,
    greekForm: w.f || '',
    betaCode: isHebrew ? 'Texto hebreo Unicode' : (w.b || 'N/A (fuente Unicode TAGNT)'),
    transliteration: w.t || '',
    lemma: w.l || '',
    ccatRoot: w.r || w.l || '',
    ccatPrefix: w.p || null,
    prefixReconstructed: Boolean(w.p),
    morphCode: w.m || '',
    morphAnalysisEs,
    decomposition: isHebrew
      ? `Forma: ${w.f} · análisis: ${morphAnalysisEs}`
      : w.p
      ? `${w.p} (prefijo separado en CCAT) + ${w.r || w.l} (raíz)`
      : `Lema base: ${w.l} · análisis: ${morphAnalysisEs}`,
    glossEs,
    glossNeedsTranslation,
    isLoadedTerm: isLoaded,
    loadedTermNote: isLoaded
      ? 'Término marcado para control de neutralidad léxica: revisa la definición completa en el Diccionario Strong antes de fijar una lectura confesional.'
      : null,
    strongsId,
    lexiconTBESG: {
      entry: tbesgEntry?.d || 'sin dato',
      briefEnglishGloss: tbesgEntry?.gl || glossEs
    },
    lexiconTFLSJ: {
      entry: isHebrew
        ? 'Diccionario Strong Hebreo integrado (español).'
        : 'Cargando entrada TFLSJ…'
    },
    otherLxxUses: {
      totalInGenesis: totalInBook,
      sampleRefs,
      corpusNote: `Ocurrencias verificadas dentro de ${book.nameEs} (${book.source}).`
    },
    variants,
    variantStatus: isHebrew
      ? 'Texto Masorético hebreo (interlineal español)'
      : isHgib
      ? 'Interlineal griego NT en español (hgib)'
      : book.testament === 'NT'
      ? 'sin variante textual significativa registrada en TAGNT para esta palabra'
      : 'variante no verificada en esta vista rápida (aparato Wevers detallado cargado en Tanda 1: Gn 1:1–5)',
    corpusSource: book.testament,
    editionTag: w.ed || null
  };
}

export function buildVerseWordDataList(params) {
  const { verse, ...rest } = params;
  return (verse?.w || []).map((w, index) =>
    compactWordToWordData({ w, index, ...rest })
  );
}

export function buildPedagogicalGuide(word) {
  if (word.corpusSource === 'HEB' || isHebrewMorphCode(word.morphCode)) {
    return buildHebrewPedagogicalGuide(word);
  }
  const analysis = (word.morphAnalysisEs || '').toLowerCase();
  const code = (word.morphCode || '').toUpperCase();
  let roleExplanation = 'Palabra invariable o conector que enlaza ideas o precisa circunstancias dentro de la cláusula.';
  let structureTip = 'No cambia de terminación según caso o número; observa qué palabras van inmediatamente después.';
  let posCategory = 'CONN';
  let posShort = 'Conector';
  let posLabel = 'Conector / Invariable';
  let recommendedModule = 5;

  if (analysis.includes('verbo')) {
    posCategory = 'VERB';
    posShort = 'Verbo';
    posLabel = 'Verbo';
    recommendedModule = 4;
    if (analysis.includes('aoristo')) roleExplanation = 'Acción presentada de forma global o puntual (aoristo). En griego, el aoristo indica el evento completo sin detallar su duración interna.';
    else if (analysis.includes('imperfecto')) roleExplanation = 'Acción pasada en curso, repetida o descriptiva (imperfecto). Pinta el trasfondo continuo de la escena.';
    else if (analysis.includes('presente')) roleExplanation = 'Acción en desarrollo o habitual (aspecto imperfectivo). En participios o infinitivos expresa simultaneidad o proceso.';
    else if (analysis.includes('perfecto')) roleExplanation = 'Acción pasada cuyo resultado permanece vigente en el presente (aspecto estativo).';
    else if (analysis.includes('futuro')) roleExplanation = 'Acción proyectada hacia adelante o expectativa en el tiempo.';

    if (analysis.includes('participio')) structureTip = 'Un participio funciona como puente entre verbo y adjetivo: tiene tiempo/voz y a la vez caso/número/género para concordar con un sustantivo.';
    else if (analysis.includes('infinitivo')) structureTip = 'El infinitivo expresa la acción verbal sin persona; si va precedido del artículo neutro (τὸ / ἐν τῷ), actúa como sustantivo verbal.';
    else if (word.prefixReconstructed && word.ccatPrefix) structureTip = `Verbo compuesto: une el preverbio «${word.ccatPrefix}» con la raíz «${word.ccatRoot}». Al conjugarse en pasado, el aumento (ἐ-) se coloca entre el prefijo y la raíz.`;
    else structureTip = 'Observa el final del verbo para reconocer persona y número, y el inicio para detectar aumento (ἐ-/η-) o reduplicación.';
  } else if (analysis.includes('sustantivo') || analysis.includes('artículo')) {
    posCategory = 'NOUN';
    posShort = 'Sust·Art';
    posLabel = 'Sustantivo / Artículo';
    recommendedModule = 3;
    if (analysis.includes('nominativo')) roleExplanation = 'Caso nominativo: señala normalmente al sujeto que realiza la acción o al atributo tras verbos como «ser/estar» (εἰμί, γίγνομαι).';
    else if (analysis.includes('genitivo')) roleExplanation = 'Caso genitivo: indica pertenencia, origen, relación («de...») o va regido por ciertas preposiciones de separación/lugar.';
    else if (analysis.includes('dativo')) roleExplanation = 'Caso dativo: indica destinatario («a/para»), instrumento («con») o ubicación estática («en», p. ej. con ἐν).';
    else if (analysis.includes('acusativo')) roleExplanation = 'Caso acusativo: señala el objeto directo que recibe la acción del verbo o dirección hacia un destino.';
    else if (analysis.includes('vocativo')) roleExplanation = 'Caso vocativo: sirve para llamar o dirigirse directamente a alguien.';
    structureTip = 'En griego la terminación (no el orden en la frase) te dice quién hace la acción y quién la recibe. El artículo (ὁ, ἡ, τό) siempre concuerda en caso, número y género.';
  } else if (analysis.includes('adjetivo') || analysis.includes('pronombre')) {
    posCategory = 'ADJ';
    posShort = 'Adj·Pron';
    posLabel = 'Adjetivo / Pronombre';
    recommendedModule = 3;
    roleExplanation = 'Modifica o sustituye a un sustantivo concordando con él en caso, número y género.';
    structureTip = 'Si empieza por ἀ- (alfa privativa, p. ej. ἀόρατος), suele significar negación («sin / no-»).';
  } else if (code.startsWith('P') || code === 'PREP') {
    roleExplanation = 'Preposición: establece una relación espacial, temporal o lógica, y exige un caso específico (genitivo, dativo o acusativo) en la palabra que rige.';
    structureTip = 'El mismo término preposicional puede cambiar de matiz según el caso que lleve detrás.';
  } else if (code === 'X' || code === 'PRT' || word.lemma === 'δέ') {
    roleExplanation = 'Partícula o conector discursivo que organiza el hilo del relato (contraste, transición o énfasis).';
    structureTip = 'Las partículas pospositivas como δέ o γάρ nunca aparecen como primera palabra de la frase, sino en segunda posición.';
  }

  return { posCategory, posShort, posLabel, roleExplanation, structureTip, recommendedModule };
}
