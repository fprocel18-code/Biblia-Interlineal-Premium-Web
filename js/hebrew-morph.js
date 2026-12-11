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

export function buildHebrewPedagogicalGuide(word) {
  const parsed = parseHebrewMorph(word.morphCode);
  const m = word.morphCode || '';
  if (m.startsWith('V-')) {
    let conjTip = `Verbo hebreo en binyan ${parsed.binyan || 'verbal'}.`;
    if (m.includes('-CsI-')) conjTip = 'Wayyiqtol (vav consecutiva + imperfecto): forma narrativa principal del hebreo bíblico para encadenar acciones pasadas («y hizo / y dijo»).';
    else if (m.includes('-CjP-')) conjTip = 'Weqatal (vav + perfecto): expresa secuencia futura, habitual o consecuencia tras otro verbo.';
    else if (m.includes('-P-')) conjTip = 'Conjugación Qatal (perfecto): presenta la acción como un hecho completo, terminado o constatado.';
    else if (m.includes('-I-')) conjTip = 'Conjugación Yiqtol (imperfecto): expresa acción incompleta, futura, habitual o modal.';
    else if (m.includes('Prtcpl')) conjTip = 'Participio hebreo: funciona como adjetivo verbal o sustantivado («el que…») e indica acción continua o característica.';
    else if (m.includes('InfAbs')) conjTip = 'Infinitivo absoluto: a menudo refuerza enfáticamente a otro verbo de la misma raíz («ciertamente…»).';
    else if (m.includes('Inf')) conjTip = 'Infinitivo constructo: suele combinarse con preposiciones inseparables como בְּ («cuando») o לְ («para»).';
    const binyanTip = 'En hebreo, el patrón (binyan) modifica la voz y el sentido de la raíz trilítera (Qal = simple, Piel = intensivo, Hiphil = causativo, Niphal = pasivo/reflexivo).';
    return { posCategory: 'VERB', posShort: 'Verbo', posLabel: 'Verbo', roleExplanation: conjTip, structureTip: binyanTip, recommendedModule: 4 };
  }
  if (m.startsWith('N-') || m === 'Art') {
    const role = parsed.state && parsed.state.includes('constructo')
      ? 'Sustantivo en estado constructo: forma una cadena posesiva o genitiva con el sustantivo que le sigue («X de Y»).'
      : m === 'Art'
      ? 'Artículo determinado הַ prefijado directamente al sustantivo («el / la / los»).'
      : 'Sustantivo hebreo; su relación en la cláusula se reconoce por el orden verbal (VSO), preposiciones y el marcador אֵת.';
    const tip = parsed.suffixPronoun
      ? `Lleva sufijo pronominal (${parsed.suffixPronoun}) que indica posesión («su / mi / tu…»).`
      : 'El hebreo no declina por casos como el griego; usa estado absoluto/constructo, preposiciones y אֵת.';
    return { posCategory: 'NOUN', posShort: 'Sust·Art', posLabel: 'Sustantivo / Artículo', roleExplanation: role, structureTip: tip, recommendedModule: 3 };
  }
  if (m.startsWith('Adj-') || m.startsWith('Pro-') || m.startsWith('Number-')) {
    return {
      posCategory: 'ADJ',
      posShort: 'Adj·Pron',
      posLabel: 'Adjetivo / Pronombre',
      roleExplanation: 'Concuerda en género y número con el sustantivo al que califica o sustituye.',
      structureTip: 'Si el adjetivo lleva artículo igual que el sustantivo es atributivo; sin artículo suele ser predicado («Dios es bueno»).',
      recommendedModule: 3
    };
  }
  let role = 'Conector o partícula hebrea que estructura la relación lógica o sintáctica en la oración.';
  if (m.startsWith('DirObjM')) role = 'Marcador אֵת (sin traducción propia): señala que la palabra siguiente es el objeto directo definido del verbo.';
  else if (m.startsWith('Prep-')) role = parsed.prefixNote || 'Preposición inseparable unida directamente al inicio de la palabra.';
  else if (m.startsWith('Cj-w')) role = 'Conjunción וְ («y / pero / entonces») unida como prefijo al término siguiente.';
  return {
    posCategory: 'CONN',
    posShort: 'Conector',
    posLabel: 'Conector / Invariable',
    roleExplanation: role,
    structureTip: 'Recuerda leer el hebreo de derecha a izquierda: los prefijos (וְ, הַ, בְּ, לְ, מִ) aparecen a la derecha y los sufijos pronominales a la izquierda.',
    recommendedModule: 5
  };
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

export function buildHebrewSyntaxDetail(word, verseWords) {
  const parsed = parseHebrewMorph(word.morphCode);
  const guide = buildHebrewPedagogicalGuide(word);
  const alternatives = [];
  if (parsed.state && parsed.state.includes('constructo')) {
    const next = verseWords.find((w) => w.position === word.position + 1);
    if (next) {
      alternatives.push(`Cadena constructa junto a «${next.greekForm}» (${next.glossEs}): léase «${word.glossEs} de ${next.glossEs}».`);
    }
  }
  if ((word.morphCode || '').startsWith('DirObjM')) {
    const next = verseWords.find((w) => w.position === word.position + 1);
    if (next) {
      alternatives.push(`Introduce como objeto directo definido a «${next.greekForm}» (${next.glossEs}).`);
    }
  }
  return {
    confirmedSourceRole: null,
    confirmedSourceName: null,
    contextualRole: parsed.summaryEs,
    contextualExplanation: `${guide.roleExplanation} ${guide.structureTip}`,
    alternativeReadings: alternatives,
    isContextualInferenceOnly: false
  };
}

export function analyzeHebrewVerseSyntax(words) {
  if (!words.length) {
    return { hasMaculaData: false, clauseSummary: 'Sin palabras en este versículo.', items: [], wordRoleTags: {} };
  }
  const verbs = words.filter((w) => w.morphCode.startsWith('V-'));
  const wayyiqtols = verbs.filter((w) => w.morphCode.includes('-CsI-'));
  const constructs = words.filter((w) => (parseHebrewMorph(w.morphCode).state || '').includes('constructo'));
  const dirObjs = words.filter((w) => w.morphCode.startsWith('DirObjM'));
  const items = [];
  if (verbs.length) {
    const v = verbs[0];
    items.push({
      title: wayyiqtols.length ? 'Verbo narrativo wayyiqtol (vav consecutiva)' : 'Verbo hebreo y sistema binyan',
      description: wayyiqtols.length
        ? `«${v.greekForm}» (${v.glossEs}) usa la forma narrativa wayyiqtol para encadenar la acción en pasado. El hebreo suele abrir la cláusula con el verbo (orden VSO).`
        : `«${v.greekForm}» (${v.morphAnalysisEs}) funciona como núcleo verbal de la cláusula.`,
      greekSnippet: v.greekForm,
      isConfirmedSource: true,
      ruleId: null,
      parallelRefs: []
    });
  }
  if (dirObjs.length) {
    const d = dirObjs[0];
    const target = words.find((w) => w.position === d.position + 1);
    items.push({
      title: 'Marcador de objeto directo definido (אֵת)',
      description: target
        ? `«${d.greekForm}» señala que «${target.greekForm}» (${target.glossEs}) recibe directamente la acción del verbo (no se traduce por separado al español).`
        : 'La partícula אֵת marca el objeto directo definido.',
      greekSnippet: target ? `${d.greekForm} ${target.greekForm}` : d.greekForm,
      isConfirmedSource: true,
      ruleId: null,
      parallelRefs: []
    });
  }
  if (constructs.length) {
    const c = constructs[0];
    const abs = words.find((w) => w.position === c.position + 1);
    items.push({
      title: 'Cadena en estado constructo (relación genitiva)',
      description: abs
        ? `«${c.greekForm}» está en estado constructo unido a «${abs.greekForm}»: equivale a «${c.glossEs} de ${abs.glossEs}».`
        : `«${c.greekForm}» está en estado constructo («de…»).`,
      greekSnippet: abs ? `${c.greekForm} ${abs.greekForm}` : c.greekForm,
      isConfirmedSource: true,
      ruleId: null,
      parallelRefs: []
    });
  }
  return {
    hasMaculaData: false,
    clauseSummary: `${words.length} unidades hebreas (de derecha a izquierda): ${verbs.length} verbo(s), ${constructs.length} término(s) en estado constructo, ${dirObjs.length} marcador(es) אֵת.`,
    items,
    wordRoleTags: {}
  };
}
