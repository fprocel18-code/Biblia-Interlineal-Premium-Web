const DIACRITIC_HEB_REGEX = /[\u0591-\u05C7]/g;

export function stripHebrewMarks(input) {
  if (!input) return '';
  return String(input).normalize('NFC').replace(DIACRITIC_HEB_REGEX, '').trim();
}

export function isHebrewMorphCode(morphRaw) {
  const m = String(morphRaw || '').trim();
  if (!m) return false;
  return (
    m.startsWith('DirObjM') ||
    m.startsWith('Prep-') ||
    m.startsWith('Cj-w') ||
    m === 'Art' ||
    m.startsWith('Number-') ||
    m.startsWith('Pro-') ||
    (m.startsWith('V-') &&
      (m.includes('-Qal') || m.includes('-Niphal') || m.includes('-Piel') ||
       m.includes('-Pual') || m.includes('-Hiphil') || m.includes('-Hophal') ||
       m.includes('-Hithpael') || m.includes('-Nithpael') || m.includes('-Tiphil'))) ||
    (m.startsWith('N-') &&
      (m.startsWith('N-proper') || /^N-[mfc][spd][cd]?(?:\s*\|.*)?$/.test(m))) ||
    /^Adj-[mfc][spd][cd]?(?:\s*\|.*)?$/.test(m) ||
    (m.includes('|') && !m.includes('M/P'))
  );
}

function buildSummary(core, suffix) {
  return suffix ? `${core}; sufijo pronominal ${suffix}` : core;
}

function decodePgnOrSuffix(raw) {
  const clean = String(raw || '').replace(', Pn', ' (nun enérgica)').trim();
  const m = /^([123])?([mfc])([spd])(.*)$/.exec(clean);
  if (!m) return clean;
  const person = m[1] === '1' ? '1.ª persona ' : m[1] === '2' ? '2.ª persona ' : m[1] === '3' ? '3.ª persona ' : '';
  const gender = m[2] === 'm' ? 'masculino' : m[2] === 'f' ? 'femenino' : m[2] === 'c' ? 'común' : m[2];
  const number = m[3] === 's' ? 'singular' : m[3] === 'p' ? 'plural' : m[3] === 'd' ? 'dual' : m[3];
  const tail = m[4] || '';
  return `${person}${gender} ${number}${tail}`.trim();
}

function decodeNominalPgnAndState(raw) {
  if (!raw || !raw.trim()) return [null, null];
  let s = raw.trim();
  let state = 'estado absoluto';
  if (s.endsWith('c') && s.length >= 3) {
    s = s.slice(0, -1);
    state = 'estado constructo («de…»)';
  } else if (s.endsWith('d') && s.length >= 3) {
    s = s.slice(0, -1);
    state = 'forma determinada / direccional';
  }
  return [decodePgnOrSuffix(s), state];
}

function decodeHebrewConjugation(parts) {
  if (!parts || !parts.length) return '';
  const map = {
    CsI: 'wayyiqtol (vav consecutiva + imperfecto narrativo)',
    CjP: 'weqatal (vav + perfecto secuencial)',
    CjI: 'imperfecto conjuntivo',
    P: 'perfecto (Qatal · acción completa)',
    I: 'imperfecto (Yiqtol · acción incompleta)',
    Imp: 'imperativo',
    Inf: 'infinitivo constructo',
    InfAbs: 'infinitivo absoluto',
    Prtcpl: 'participio',
    QalPassPrtcpl: 'participio pasivo'
  };
  const base = map[parts[0]] || parts[0];
  const mod = parts[1] === 'Cohort' ? ', cohortativo'
    : parts[1] === 'Jus' ? ', yusivo'
    : parts[1] === 'h' ? ' (con he paragógica)'
    : '';
  return base + mod;
}


export function parseHebrewMorph(morphRaw) {
  const trimmed = String(morphRaw || '').trim();
  if (!trimmed) {
    return { posLabel: 'Elemento hebreo', summaryEs: 'sin dato' };
  }
  const [mainRaw, suffixRaw] = trimmed.split('|');
  const main = (mainRaw || '').trim();
  const suffixEs = suffixRaw ? decodePgnOrSuffix(suffixRaw.trim()) : null;
  const parts = main.split('-');
  const head = parts[0];

  if (head === 'Art') {
    return {
      posLabel: 'Artículo determinado (הַ)',
      prefixNote: 'Prefijo הַ («el / la / los / las»)',
      suffixPronoun: suffixEs,
      summaryEs: 'Artículo determinado (הַ)'
    };
  }
  if (head === 'DirObjM') {
    return {
      posLabel: 'Marcador de objeto directo (אֵת)',
      suffixPronoun: suffixEs,
      summaryEs: buildSummary('Marcador de objeto directo definido (אֵת)', suffixEs)
    };
  }
  if (head === 'Cj') {
    const pref = parts[1] === 'w' ? 'Prefijo וְ («y / pero»)' : null;
    const pos = pref ? 'Conjunción copulativa (וְ)' : 'Conjunción';
    return { posLabel: pos, prefixNote: pref, suffixPronoun: suffixEs, summaryEs: buildSummary(pos, suffixEs) };
  }
  if (head === 'Prep') {
    const pMap = {
      b: 'Preposición inseparable בְּ («en / con / por»)',
      l: 'Preposición inseparable לְ («a / para»)',
      k: 'Preposición inseparable כְּ («como / según»)',
      m: 'Preposición מִן abreviada («de / desde»)'
    };
    const pref = pMap[parts[1]] || null;
    const pos = pref ? 'Preposición inseparable' : 'Preposición';
    return { posLabel: pos, prefixNote: pref, suffixPronoun: suffixEs, summaryEs: buildSummary(pref || pos, suffixEs) };
  }
  if (head === 'IntPrtcl') {
    return {
      posLabel: 'Partícula interrogativa (הֲ)',
      prefixNote: 'Introduce una pregunta directa',
      suffixPronoun: suffixEs,
      summaryEs: buildSummary('Partícula interrogativa (הֲ)', suffixEs)
    };
  }
  if (head === 'Int') {
    return { posLabel: 'Interrogativo', suffixPronoun: suffixEs, summaryEs: buildSummary('Pronombre / adverbio interrogativo', suffixEs) };
  }
  if (head === 'Interj') {
    return { posLabel: 'Interjección', suffixPronoun: suffixEs, summaryEs: buildSummary('Interjección', suffixEs) };
  }
  if (head === 'Adv') {
    const neg = parts[1] === 'NegPrt' ? ' (partícula negativa)' : '';
    return { posLabel: `Adverbio${neg}`, suffixPronoun: suffixEs, summaryEs: buildSummary(`Adverbio${neg}`, suffixEs) };
  }
  if (head === 'N') {
    const isProper = parts[1] === 'proper';
    const pgnToken = isProper ? parts[2] : parts[1];
    const [pgnEs, stateEs] = decodeNominalPgnAndState(pgnToken);
    const pos = isProper ? 'Sustantivo propio' : 'Sustantivo';
    const core = [pos, pgnEs, stateEs].filter(Boolean).join(', ');
    return { posLabel: pos, personGenderNumber: pgnEs, state: stateEs, suffixPronoun: suffixEs, summaryEs: buildSummary(core, suffixEs) };
  }
  if (head === 'Adj') {
    const [pgnEs, stateEs] = decodeNominalPgnAndState(parts[1]);
    const core = ['Adjetivo', pgnEs, stateEs].filter(Boolean).join(', ');
    return { posLabel: 'Adjetivo', personGenderNumber: pgnEs, state: stateEs, suffixPronoun: suffixEs, summaryEs: buildSummary(core, suffixEs) };
  }
  if (head === 'Number') {
    const rawTag = parts[1] || '';
    const ordinal = rawTag.startsWith('o');
    const cleanTag = ordinal ? rawTag.slice(1) : rawTag;
    const [pgnEs, stateEs] = decodeNominalPgnAndState(cleanTag);
    const base = ordinal ? 'Numeral ordinal' : 'Numeral';
    const core = [base, pgnEs, stateEs].filter(Boolean).join(', ');
    return { posLabel: base, personGenderNumber: pgnEs, state: stateEs, suffixPronoun: suffixEs, summaryEs: buildSummary(core, suffixEs) };
  }
  if (head === 'Pro') {
    const tag = parts[1] || '';
    const detail = tag === 'r' ? 'pronombre relativo (אֲשֶׁר, «que/quien»)' : decodePgnOrSuffix(tag);
    return { posLabel: 'Pronombre', personGenderNumber: detail, suffixPronoun: suffixEs, summaryEs: buildSummary(`Pronombre, ${detail}`, suffixEs) };
  }
  if (head === 'V') {
    const binyan = parts[1] || null;
    const rest = parts.slice(2);
    let conjugation = null;
    let pgn = null;
    if (rest.length) {
      if (rest[0] === 'Prtcpl' || rest[0] === 'QalPassPrtcpl') {
        conjugation = rest[0] === 'QalPassPrtcpl' ? 'participio pasivo' : 'participio';
        if (rest[1]) {
          const [p, st] = decodeNominalPgnAndState(rest[1]);
          pgn = [p, st].filter(Boolean).join(', ');
        }
      } else if (rest[0] === 'Inf' || rest[0] === 'InfAbs') {
        conjugation = rest[0] === 'InfAbs' ? 'infinitivo absoluto' : 'infinitivo constructo';
      } else {
        const last = rest[rest.length - 1];
        if (/^[123]?[mfc][spd]/.test(last)) {
          pgn = decodePgnOrSuffix(last);
          conjugation = decodeHebrewConjugation(rest.slice(0, -1));
        } else {
          conjugation = decodeHebrewConjugation(rest);
        }
      }
    }
    const core = ['Verbo', binyan ? `binyan ${binyan}` : null, conjugation, pgn].filter(Boolean).join(', ');
    return { posLabel: 'Verbo', binyan, conjugation, personGenderNumber: pgn, suffixPronoun: suffixEs, summaryEs: buildSummary(core, suffixEs) };
  }

  return { posLabel: main || 'Elemento hebreo', suffixPronoun: suffixEs, summaryEs: buildSummary(main || trimmed, suffixEs) };
}

export function decodeHebrewMorphToSpanish(morphRaw) {
  return parseHebrewMorph(morphRaw).summaryEs;
}

export function buildHebrewMorphDetail(word) {
  const parsed = parseHebrewMorph(word.morphCode);
  const fields = [['Categoría', parsed.posLabel]];
  if (parsed.binyan) fields.push(['Binyan (tema verbal)', parsed.binyan]);
  if (parsed.conjugation) fields.push(['Conjugación / aspecto', parsed.conjugation]);
  if (parsed.personGenderNumber) fields.push(['Persona / Género / Número', parsed.personGenderNumber]);
  if (parsed.state) fields.push(['Estado', parsed.state]);
  if (parsed.prefixNote) fields.push(['Prefijo inseparable', parsed.prefixNote]);
  if (parsed.suffixPronoun) fields.push(['Sufijo pronominal', parsed.suffixPronoun]);
  return {
    posLabel: parsed.posLabel,
    sourceLabel: 'Morfología Hebrea AT (hgib)',
    morphCode: word.morphCode,
    fields
  };
}

