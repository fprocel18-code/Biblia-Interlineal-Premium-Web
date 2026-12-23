import {
  isHebrewMorphCode,
  decodeHebrewMorphToSpanish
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
  επιγιγνωσκω: 'επιγινωσκω',
  παραγιγνομαι: 'παραγινομαι',
  αναγιγνωσκω: 'αναγινωσκω',
  προγιγνωσκω: 'προγινωσκω',
  συγγιγνωσκω: 'συγγινωσκω',
  ουτωσ: 'ουτω',
  οιδα: 'ειδω',
  δαυιδ: 'δαυειδ',
  εξολεθρευω: 'εξολοθρευω',
  ολεθρευω: 'ολοθρευω',
  διαρηγνυμι: 'διαρρηγνυμι',
  αποριπτω: 'απορριπτω',
  αποανιζω: 'αφανιζω',
  περαιρεω: 'περιαιρεω',
  καιεγω: 'καγω',
  χειμαρρουσ: 'χειμαρροσ',
  βορεασ: 'βορρασ',
  χερουβιν: 'χερουβιμ',
  χερουβειμ: 'χερουβιμ',
  λευειτησ: 'λευιτησ',
  σαλωμων: 'σολομων',
  μωσησ: 'μωσησ',
  μωυσησ: 'μωσησ',
  μωυσηι: 'μωσησ',
  ηλιου: 'ηλιασ',
  αβραμ: 'αβρααμ',
  πιμπλημι: 'πληθω',
  κρεμαζω: 'κρεμαννυμι',
  θυμιαζω: 'θυμιαω',
  ακροσ: 'ακρον',
  κυκλοσ: 'κυκλω',
  επισκεπτω: 'επισκεπτομαι',
  βδελυσσω: 'βδελυσσομαι',
  αυλιζω: 'αυλιζομαι',
  ψευδω: 'ψευδομαι',
  αγαλλιαομαι: 'αγαλλιαω',
  ευαγγελιζω: 'ευαγγελιζομαι',
  μανασση: 'μανασσησ',
  ερευναω: 'εραυναω',
  τεσσαρακοντα: 'τεσσερακοντα'
};

const CCAT_COMPOUND_RULES = [
  [/εκ([αεηιοωυ])/g, 'εξ$1'],
  [/εν([κγχξ])/g, 'εγ$1'],
  [/εν([βπφψ])/g, 'εμ$1'],
  [/εν([λμρ])/g, 'ε$1$1'],
  [/συν([κγχξ])/g, 'συγ$1'],
  [/συν([βπφψ])/g, 'συμ$1'],
  [/συν([λμρ])/g, 'συ$1$1'],
  [/συνσ/g, 'συσ'],
  [/παρα([αεηιοωυ])/g, 'παρ$1'],
  [/απο([αεηιοωυ])/g, 'απ$1'],
  [/επι([αεηιοωυ])/g, 'επ$1'],
  [/κατα([αεηιοωυ])/g, 'κατ$1'],
  [/μετα([αεηιοωυ])/g, 'μετ$1'],
  [/αντι([αεηιοωυ])/g, 'αντ$1'],
  [/δια([αεηιοωυ])/g, 'δι$1'],
  [/υπο([αεηιοωυ])/g, 'υπ$1'],
  [/ανα([αεηιοωυ])/g, 'αν$1'],
  [/περι([αεηιοωυ])/g, 'περ$1'],
  [/γιγν/g, 'γιν'],
  [/ττ/g, 'σσ'],
  [/ρρ/g, 'ρσ'],
  [/μωυσ/g, 'μωσ'],
  [/ολεθρ/g, 'ολοθρ'],
  [/([αεηιοωυ])ρ([αεηιοωυ])/g, '$1ρρ$2']
];

export function stripGreekDiacritics(input) {
  if (!input) return '';
  return String(input).normalize('NFD').replace(DIACRITIC_REGEX, '').toLowerCase();
}

export function normalizeGreekKey(raw) {
  return stripGreekDiacritics(raw)
    .replace(/ς/g, 'σ')
    .replace(/^[·.,;¶[\]()ʼ'" ]+|[·.,;¶[\]()ʼ'" ]+$/g, '');
}

export function expandGreekCandidates(raw, { includeVoicePairs = true } = {}) {
  const base = normalizeGreekKey(raw);
  if (!base) return [];
  const out = new Set([base]);
  if (LEMMA_ALIASES[base]) out.add(LEMMA_ALIASES[base]);

  for (let pass = 0; pass < 2; pass++) {
    for (const s of [...out]) {
      for (const [re, sub] of CCAT_COMPOUND_RULES) {
        const next = s.replace(re, sub);
        if (next !== s) out.add(next);
      }
      if (LEMMA_ALIASES[s]) out.add(LEMMA_ALIASES[s]);
      if (includeVoicePairs && s.length >= 5) {
        if (s.endsWith('ω') && !s.endsWith('ομαι')) out.add(`${s.slice(0, -1)}ομαι`);
        if (s.endsWith('ομαι')) out.add(`${s.slice(0, -4)}ω`);
        if (s.endsWith('αομαι')) out.add(`${s.slice(0, -5)}αω`);
        if (s.endsWith('εομαι')) out.add(`${s.slice(0, -5)}εω`);
        if (s.endsWith('οομαι')) out.add(`${s.slice(0, -5)}οω`);
      }
    }
  }
  return [...out];
}

export function extractGreekMorphSig(morphRaw) {
  const s = String(morphRaw || '').trim();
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
    if (segs[1] && segs[1].length >= 2) return `${segs[0]}:${segs[1].slice(0, 2)}`;
    return segs[0];
  }
  const parts = s.split(/\s+/);
  const type = parts[0] || '';
  const parse = parts[1] || '';
  if (type.startsWith('V') && parse.length >= 3) {
    const t = parse[0] === 'X' ? 'R' : parse[0] === 'Y' ? 'L' : parse[0];
    const m = parse[2] === 'D' ? 'M' : parse[2];
    if (m === 'P' && parse.length >= 5) return `VP:${t}${parse[3]}${parse[4]}`;
    if (m === 'N') return `VN:${t}`;
    if (parse.length >= 5) return `VF:${t}${m}${parse[3]}${parse[4]}`;
    return `V:${t}${parse[1]}${m}`;
  }
  if (type === 'RA' && parse.length >= 2) return `T:${parse.slice(0, 2)}`;
  if (type.startsWith('N') && parse.length >= 2) return `N:${parse.slice(0, 2)}`;
  if (type.startsWith('A') && parse.length >= 2) return `A:${parse.slice(0, 2)}`;
  return '';
}

export function ccatMorphToTagntCandidates(morphRaw) {
  const trimmed = String(morphRaw || '').trim();
  if (!trimmed) return [];
  if (trimmed.includes('-')) return [trimmed];
  const parts = trimmed.split(/\s+/);
  const type = parts[0] || '';
  const parse = parts[1] || '';
  const out = [];

  if (type === 'P') out.push('PREP');
  else if (type === 'C') out.push('CONJ');
  else if (type === 'D') out.push('ADV');
  else if (type === 'X') out.push('PRT');
  else if (type === 'I') out.push('INJ');
  else if (type === 'M') out.push('A-NUI');
  else if (type.startsWith('C+RP')) out.push('CONJ', 'P-1NS');
  else if (type === 'RA') {
    if (parse.length >= 3) out.push(`T-${parse.slice(0, 3)}`);
    else if (parse.length === 2) {
      out.push(`T-${parse[0]}${parse[1]}M`, `T-${parse[0]}${parse[1]}F`, `T-${parse[0]}${parse[1]}N`);
    }
  } else if (type.startsWith('R')) {
    const mapR = { RD: 'D', RI: 'I', RP: 'P', RR: 'R', RX: 'R' };
    const prefix = mapR[type];
    if (prefix) {
      if (parse.length === 2) {
        out.push(`${prefix}-1${parse}`, `${prefix}-2${parse}`);
      } else if (parse.length >= 3) {
        out.push(`${prefix}-${parse.slice(0, 3)}`);
      }
    }
  } else if (type.startsWith('N')) {
    if (parse.length >= 3) out.push(`N-${parse.slice(0, 3)}`, `N-${parse.slice(0, 3)}-P`);
    else if (parse.length === 2 && 'NGDAV'.includes(parse[0]) && 'SPD'.includes(parse[1])) {
      out.push(`N-${parse}M-P`, `N-${parse}M`, `N-${parse}F-P`);
    } else {
      out.push('N-PRI', 'N-OI');
    }
  } else if (type.startsWith('A')) {
    if (parse.length >= 4) out.push(`A-${parse.slice(0, 3)}-${parse[3]}`);
    if (parse.length >= 3) out.push(`A-${parse.slice(0, 3)}`);
  } else if (type.startsWith('V')) {
    if (parse.length >= 3) {
      const t = parse[0] === 'X' ? 'R' : parse[0] === 'Y' ? 'L' : parse[0];
      const v = parse[1];
      const m = parse[2] === 'D' ? 'M' : parse[2];
      const prefix2 = (type === 'VB' || type === 'VZ') ? '2' : '';
      const voiceCands = (v === 'M' || v === 'P') ? [v, 'E', 'D', 'O', 'N', 'M', 'P'] : [v];
      for (const vc of voiceCands) {
        if (m === 'P' && parse.length >= 6) {
          out.push(`V-${prefix2}${t}${vc}P-${parse.slice(3, 6)}`);
          if (prefix2) out.push(`V-${t}${vc}P-${parse.slice(3, 6)}`);
        } else if (m === 'N') {
          out.push(`V-${prefix2}${t}${vc}N`);
          if (prefix2) out.push(`V-${t}${vc}N`);
        } else if (parse.length >= 5) {
          out.push(`V-${prefix2}${t}${vc}${m}-${parse.slice(3, 5)}`);
          if (prefix2) out.push(`V-${t}${vc}${m}-${parse.slice(3, 5)}`);
        }
      }
    }
  }

  return [...new Set(out)];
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
      if ('123'.includes(parse[0]) && CASE_MAP[parse[1]] && NUM_MAP[parse[2]]) {
        return `${base}, ${parse[0]}.ª persona, ${CASE_MAP[parse[1]]} ${NUM_MAP[parse[2]]}`;
      }
      const c = CASE_MAP[parse[0]] || parse[0];
      const n = NUM_MAP[parse[1]] || parse[1];
      const g = GEN_MAP[parse[2]] || parse[2];
      return `${base}, ${c} ${n} ${g}`;
    }
    if (parse.length === 2 && CASE_MAP[parse[0]] && NUM_MAP[parse[1]]) {
      return `${base}, ${CASE_MAP[parse[0]]} ${NUM_MAP[parse[1]]}`;
    }
    return base;
  }

  if (type.startsWith('N')) {
    if (type === 'N') {
      if (parse.length >= 3) {
        const c = CASE_MAP[parse[0]] || parse[0];
        const n = NUM_MAP[parse[1]] || parse[1];
        const g = GEN_MAP[parse[2]] || parse[2];
        return `Sustantivo propio indeclinable (transliterado), ${c} ${n} ${g}`;
      }
      if (parse.length === 2 && CASE_MAP[parse[0]] && NUM_MAP[parse[1]]) {
        return `Sustantivo propio indeclinable (transliterado), ${CASE_MAP[parse[0]]} ${NUM_MAP[parse[1]]}`;
      }
      return 'Sustantivo propio indeclinable (transliterado)';
    }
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

  if (POS_MAP[type]) {
    if (type === 'D' && parse === 'C') return 'Adverbio, comparativo';
    if (type === 'D' && parse === 'S') return 'Adverbio, superlativo';
    return POS_MAP[type];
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

function isClassicGreekStrong(code) {
  const norm = normalizeStrongCode(code, 'G');
  if (!norm || !norm.startsWith('G')) return false;
  const num = parseInt(norm.slice(1).replace(/[A-Z]+$/, ''), 10);
  return num >= 1 && num <= 5624;
}

function lookupStrongSpanish(strongsId, greekStrongGlosses) {
  if (!greekStrongGlosses || !strongsId || strongsId === 'sin dato') return '';
  const normStrong = normalizeStrongCode(strongsId, 'G');
  const baseStrong = normStrong ? normStrong.replace(/[A-Z]+$/, '') : '';
  return greekStrongGlosses[strongsId] || (normStrong && greekStrongGlosses[normStrong]) || (baseStrong && greekStrongGlosses[baseStrong]) || '';
}

export function resolveWordGlossDetailed(w, tbesgEntry, ntGlossMap, strongsId = '', greekStrongGlosses = null, ntLxxBridge = null) {
  const rawNt = w.g ? cleanNtGlossText(w.g) : '';
  if (rawNt) return { glossEs: rawNt, needsTranslation: false, source: 'direct' };

  const fCands = expandGreekCandidates(w.f, { includeVoicePairs: false });
  const lCands = expandGreekCandidates(w.l, { includeVoicePairs: true });
  const morphSig = extractGreekMorphSig(w.m);
  const nlRaw = normalizeGreekKey(w.l);

  if (ntGlossMap) {
    // 1. Exact NT inflected form + lemma across CCAT/Koine orthographic variants
    for (const fc of fCands) {
      for (const lc of lCands) {
        const hit = ntGlossMap.fl?.[`${fc}|${lc}`];
        if (hit) return { glossEs: hit, needsTranslation: false, source: 'nt_form' };
      }
    }
  }

  // 2. NT lemma + compatible grammatical signature (tense/mood/person or case/number)
  if (ntLxxBridge?.lm && morphSig) {
    for (const lc of lCands) {
      const hit = ntLxxBridge.lm[`${lc}|${morphSig}`];
      if (hit) return { glossEs: hit, needsTranslation: false, source: 'nt_morph' };
    }
  }

  // 3. NT surface form (catches crasis like κἀγώ lemmatized abnormally in CCAT)
  if (ntGlossMap?.f) {
    for (const fc of fCands) {
      const hit = ntGlossMap.f[fc];
      if (hit) return { glossEs: hit, needsTranslation: false, source: 'nt_surface' };
    }
  }

  // 4. OT Biblical proper names verified against aligned Hebrew OT interlinear
  const isProperIndec = String(w.m || '').trim() === 'N' || String(w.m || '').trim().startsWith('N ');
  if (ntLxxBridge?.pn) {
    const pnHit = ntLxxBridge.pn[nlRaw] || lCands.map((c) => ntLxxBridge.pn[c]).find(Boolean);
    if (pnHit) {
      const label = Array.isArray(pnHit) ? pnHit[0] : pnHit;
      if (label) return { glossEs: label, needsTranslation: false, source: 'hebrew_pn' };
    }
  }

  // 5. Classic Greek Strong Dictionary (Spanish) — prefer for non-finite / nominal / classic definitions
  const strongEs = isProperIndec && !isClassicGreekStrong(strongsId)
    ? ''
    : lookupStrongSpanish(strongsId, greekStrongGlosses);
  if (strongEs && (!String(w.m || '').startsWith('V') || !ntGlossMap?.l)) {
    return { glossEs: strongEs, needsTranslation: false, source: 'strong_es' };
  }

  // 6. NT Greek Lemma Gloss (all parts of speech, including verbs!)
  if (ntGlossMap?.l) {
    for (const lc of lCands) {
      const hit = ntGlossMap.l[lc];
      if (hit) return { glossEs: hit, needsTranslation: false, source: 'nt_lemma' };
    }
  }

  // 7. Classic Greek Strong Spanish (including verbs)
  if (strongEs) {
    return { glossEs: strongEs, needsTranslation: false, source: 'strong_es' };
  }

  // 8. English TBESG fallback only when no Spanish source exists
  if (tbesgEntry) {
    const primaryEn = cleanPrimaryTbesgGloss(tbesgEntry.gl);
    if (primaryEn) return { glossEs: primaryEn, needsTranslation: true, source: 'tbesg_en' };
  }

  return { glossEs: 'sin dato', needsTranslation: false, source: 'none' };
}

export function resolveWordGloss(w, tbesgEntry, ntGlossMap, strongsId = '', greekStrongGlosses = null, ntLxxBridge = null) {
  const res = resolveWordGlossDetailed(w, tbesgEntry, ntGlossMap, strongsId, greekStrongGlosses, ntLxxBridge);
  return [res.glossEs, res.needsTranslation];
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

function resolveGreekStrongId({ w, tbesgAll, greekLemmaToStrongs, ntLxxBridge }) {
  if (w.s && w.s.length) return w.s;

  const isProperCapitalized = String(w.m || '').trim().startsWith('N ') || String(w.m || '').trim() === 'N'
    ? /^[Α-ΩἈ-ἏἘ-ἝἨ-ἯἸ-ἿὈ-ὍὙ-ὟὨ-Ὧ]/.test(String(w.l || ''))
    : false;
  const lCands = expandGreekCandidates(w.l, { includeVoicePairs: true });

  // 1. Classic Strong from NT/Strong canonical bridge & strongs-repo
  for (const lc of lCands) {
    const lsHit = ntLxxBridge?.ls?.[lc];
    if (lsHit && isClassicGreekStrong(lsHit)) return lsHit;
    const grHit = greekLemmaToStrongs?.[lc] || greekLemmaToStrongs?.[w.l];
    if (grHit && isClassicGreekStrong(grHit)) return grHit;
  }

  // 2. Direct exact lemma in TBESG (classic Strong preferred over extended TBESG)
  const exactTbesg = tbesgAll?.lemmaToStrongs?.[w.l] || '';
  if (exactTbesg && isClassicGreekStrong(exactTbesg)) return exactTbesg;

  // 3. Orthographic candidates in TBESG loose map (skip blind loose-stripping on capitalized proper nouns if absent from NT/Strong!)
  if (!isProperCapitalized && tbesgAll?.looseToStrongs) {
    for (const lc of lCands) {
      const hit = tbesgAll.looseToStrongs[lc];
      if (hit && isClassicGreekStrong(hit)) return hit;
    }
    const rawLoose = tbesgAll.looseToStrongs[stripGreekDiacritics(w.l)];
    if (rawLoose && isClassicGreekStrong(rawLoose)) return rawLoose;
  }

  // 4. Non-classic extended TBESG fallback (only when classic Strong isn't available)
  if (exactTbesg) return exactTbesg;
  if (!isProperCapitalized && tbesgAll?.looseToStrongs) {
    const rawLoose = tbesgAll.looseToStrongs[stripGreekDiacritics(w.l)];
    if (rawLoose) return rawLoose;
  }

  // 5. Proper-name Strong Hebrew bridge note if available (preserve classic Greek Strong absence cleanly)
  return '';
}

export function compactWordToWordData({
  w, book, chapterKey, verseKey, index,
  tbesgAll, occurrenceIndex, ntGlossMap, greekStrongGlosses, greekLemmaToStrongs, ntLxxBridge
}) {
  const isHebrew = book.testament === 'HEB';
  const isHgib = (book.source || '').toLowerCase().includes('hgib');
  const morphAnalysisEs = isHebrew
    ? decodeHebrewMorphToSpanish(w.m)
    : decodeCcatMorphToSpanish(w.m, isHgib);

  let strongsId = !isHebrew
    ? resolveGreekStrongId({ w, tbesgAll, greekLemmaToStrongs, ntLxxBridge })
    : (w.s && w.s.length ? w.s : '');
  if (!strongsId) strongsId = 'sin dato';

  const normStrongs = strongsId !== 'sin dato' ? (normalizeStrongCode(strongsId, isHebrew ? 'H' : 'G') || strongsId) : '';
  const cleanStrongs = strongsId.replace(/[A-Za-z]+$/, '');
  const cleanNormStrongs = normStrongs.replace(/[A-Z]+$/, '');

  let tbesgEntry = null;
  if (!isHebrew && tbesgAll) {
    tbesgEntry =
      tbesgAll.byStrongs?.[strongsId] ||
      tbesgAll.byStrongs?.[cleanStrongs] ||
      tbesgAll.byStrongs?.[normStrongs] ||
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

  const glossInfo = resolveWordGlossDetailed(
    w, tbesgEntry, ntGlossMap, strongsId, greekStrongGlosses, ntLxxBridge
  );
  const glossEs = glossInfo.glossEs;
  const glossNeedsTranslation = glossInfo.needsTranslation;

  // Build NT Greek semantic & lexical bridge metadata for LXX words
  let ntBridge = null;
  if (!isHebrew && book.testament === 'LXX') {
    const ndEntry = cleanNormStrongs ? ntLxxBridge?.nd?.[cleanNormStrongs] : null;
    const nlRaw = normalizeGreekKey(w.l);
    const pnEntry = ntLxxBridge?.pn?.[nlRaw];
    let rootBridge = null;
    if (w.r && w.r !== w.l) {
      const rootCands = expandGreekCandidates(w.r, { includeVoicePairs: true });
      for (const rc of rootCands) {
        const rs = ntLxxBridge?.ls?.[rc] || greekLemmaToStrongs?.[rc];
        if (rs && isClassicGreekStrong(rs) && rs !== cleanNormStrongs) {
          const rg = ntGlossMap?.l?.[rc] || lookupStrongSpanish(rs, greekStrongGlosses) || '';
          rootBridge = { root: w.r, strongsId: rs, glossEs: rg };
          break;
        }
      }
    }
    if (ndEntry || rootBridge || pnEntry || ['nt_form', 'nt_morph', 'nt_surface', 'nt_lemma', 'strong_es'].includes(glossInfo.source)) {
      ntBridge = {
        glossSource: glossInfo.source,
        sharedStrong: cleanNormStrongs && isClassicGreekStrong(cleanNormStrongs) ? cleanNormStrongs : '',
        louwNida: ndEntry?.[0] || '',
        domain: ndEntry?.[1] || '',
        ntOccCount: ndEntry?.[2] || 0,
        ntSample: ndEntry?.[3]
          ? { ref: ndEntry[3], form: ndEntry[4] || '', gloss: ndEntry[5] || '' }
          : null,
        hebrewProperStrong: Array.isArray(pnEntry) ? (pnEntry[1] || '') : '',
        rootBridge
      };
    }
  }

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
    glossSource: glossInfo.source,
    isLoadedTerm: false,
    loadedTermNote: null,
    strongsId,
    ntBridge,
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

