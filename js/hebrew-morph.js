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

const BINYAN_DUMMIES = {
  Qal: 'acción simple normal (ej. «hizo / vio»)',
  Niphal: 'voz pasiva o reflexiva («fue hecho / se vio»)',
  Piel: 'acción intensa o que produce un estado («santificó / rompió por completo»)',
  Pual: 'voz pasiva del Piel («fue santificado»)',
  Hiphil: 'acción causativa («hizo que otro hiciera / mostró / separó»)',
  Hophal: 'voz pasiva del Hiphil («fue hecho ver / fue llevado»)',
  Hithpael: 'acción sobre uno mismo o recíproca («se santificó / caminó de un lado a otro»)'
};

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
    const binyanNote = parsed.binyan && BINYAN_DUMMIES[parsed.binyan]
      ? `Molde (binyan) ${parsed.binyan}: ${BINYAN_DUMMIES[parsed.binyan]}.`
      : 'El binyan modifica la voz y el matiz de la raíz trilítera (Qal = simple, Piel = intensivo, Hiphil = causativo, Niphal = pasivo/reflexivo).';
    return { posCategory: 'VERB', posShort: 'Verbo', posLabel: 'Verbo', roleExplanation: conjTip, structureTip: binyanNote, recommendedModule: 4 };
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

export function buildHebrewWordDummiesSummary(word, verseWords = []) {
  const parsed = parseHebrewMorph(word.morphCode);
  const m = word.morphCode || '';
  const prev = verseWords.find((w) => w.position === word.position - 1);
  const next = verseWords.find((w) => w.position === word.position + 1);
  const gloss = word.glossEs || word.lemma;

  if (m.startsWith('DirObjM')) {
    return next
      ? `Esta palabrita («${word.greekForm}») NO se traduce: funciona como una flecha que señala que la palabra siguiente («${next.greekForm}», «${next.glossEs}») es quien recibe la acción del verbo.`
      : 'Partícula אֵת que señala al objeto directo definido (no se traduce por separado).';
  }
  if (m.startsWith('Prep-')) {
    return `${parsed.prefixNote || 'Es una preposición hebrea'} que conecta la palabra siguiente indicando lugar, dirección, modo o destinatario («${gloss}»).${parsed.suffixPronoun ? ` Lleva pegado al final el sufijo «${parsed.suffixPronoun}».` : ''}`;
  }
  if (m.startsWith('Cj-w')) {
    return `Es el conector «y / pero / entonces» pegado al inicio (lado derecho) de la palabra siguiente para continuar la idea del relato.`;
  }
  if (m === 'Art') {
    return next
      ? `Es el artículo definido «el / la / los / las» pegado directamente delante de «${next.greekForm}» (${next.glossEs}).`
      : 'Artículo determinado hebreo הַ («el / la / los / las»).';
  }
  if (m.startsWith('V-')) {
    const bDesc = parsed.binyan && BINYAN_DUMMIES[parsed.binyan]
      ? `En el molde (binyan) ${parsed.binyan}, significa ${BINYAN_DUMMIES[parsed.binyan]}.`
      : '';
    if (m.includes('-CsI-')) {
      return `Es un verbo narrativo «wayyiqtol» («y ${gloss}»): en hebreo va casi siempre al inicio para hacer avanzar la historia paso a paso. ${bDesc}`.trim();
    }
    return `Es el verbo «${gloss}» (${parsed.conjugation || 'forma verbal'}${parsed.personGenderNumber ? `, ${parsed.personGenderNumber}` : ''}). ${bDesc}`.trim();
  }
  if (parsed.state && parsed.state.includes('constructo')) {
    return next
      ? `Sustantivo en estado constructo: funciona como un imán que pega la palabra «DE» hacia «${next.greekForm}» (${next.glossEs}), para leerse juntos como «${gloss} de ${next.glossEs}».`
      : `Sustantivo en estado constructo: se enlaza con la palabra siguiente mediante «de…».`;
  }
  if (prev && prev.morphCode.startsWith('DirObjM')) {
    return `Sustantivo («${gloss}») señalado por la partícula אֵת justo antes: recibe directamente la acción del verbo en este versículo.`;
  }
  if (parsed.suffixPronoun) {
    return `Significa «${gloss}» y lleva pegado al final (izquierda) un sufijo pronominal (${parsed.suffixPronoun}) que indica posesión o complemento («mi/tu/su…»).`;
  }
  return `Cumple función de ${parsed.posLabel.toLowerCase()} («${gloss}») dentro de la cláusula hebrea (leída de derecha a izquierda).`;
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
  const dummiesSummary = buildHebrewWordDummiesSummary(word, verseWords);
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
    dummiesWordSummary: dummiesSummary,
    alternativeReadings: alternatives,
    isContextualInferenceOnly: false
  };
}

export function recommendHebrewRulesForWord(word) {
  const m = String(word.morphCode || '');
  const parsed = parseHebrewMorph(m);
  const rec = ['heb_alfabeto_niqqud_rtl'];
  if (m.startsWith('V-')) {
    rec.push('heb_qatal_yiqtol_wayyiqtol', 'heb_binyanim_sistema', 'heb_orden_vso_nominal');
  } else if (m.startsWith('DirObjM')) {
    rec.push('heb_et_objeto_directo');
  } else if (m.startsWith('Prep-') || m.startsWith('Cj-w') || m === 'Art') {
    rec.push('heb_prefijos_inseparables');
  } else if (parsed.state && parsed.state.includes('constructo')) {
    rec.push('heb_estado_constructo');
  } else {
    rec.push('heb_orden_vso_nominal');
  }
  if (parsed.suffixPronoun) {
    rec.push('heb_sufijos_pronominales');
  }
  return [...new Set(rec)];
}

export function analyzeHebrewVerseSyntax(words) {
  if (!words.length) {
    return {
      hasMaculaData: false,
      clauseSummary: 'Sin palabras en este versículo.',
      constructionSkeleton: '',
      constructionDummies: '',
      items: [],
      wordRoleTags: {},
      appliedRuleIds: []
    };
  }

  const roleTags = {};
  for (const w of words) {
    const p = parseHebrewMorph(w.morphCode);
    if (w.morphCode.startsWith('V-')) roleTags[w.id] = w.morphCode.includes('-CsI-') ? 'Verbo narrativo (wayyiqtol)' : 'Verbo núcleo';
    else if (w.morphCode.startsWith('DirObjM')) roleTags[w.id] = 'Marca obj. directo (אֵת)';
    else if (w.morphCode.startsWith('Prep-')) roleTags[w.id] = 'Preposición inseparable';
    else if (w.morphCode.startsWith('Cj-w')) roleTags[w.id] = 'Conector «y/pero»';
    else if (w.morphCode === 'Art') roleTags[w.id] = 'Artículo «el/la»';
    else if ((p.state || '').includes('constructo')) roleTags[w.id] = 'Estado constructo («de…»)';
    else roleTags[w.id] = p.posLabel;
  }

  const verbs = words.filter((w) => w.morphCode.startsWith('V-'));
  const wayyiqtols = verbs.filter((w) => w.morphCode.includes('-CsI-'));
  const constructs = words.filter((w) => (parseHebrewMorph(w.morphCode).state || '').includes('constructo'));
  const dirObjs = words.filter((w) => w.morphCode.startsWith('DirObjM'));
  const preps = words.filter((w) => w.morphCode.startsWith('Prep-'));
  const suffixed = words.filter((w) => parseHebrewMorph(w.morphCode).suffixPronoun);

  const items = [];
  const appliedRuleIds = new Set(['heb_alfabeto_niqqud_rtl', 'heb_orden_vso_nominal']);

  // 1. Skeleton / Clause order
  const firstWord = words[0];
  let skeleton = '';
  let dummies = '';
  if (verbs.length && firstWord.position === verbs[0].position) {
    skeleton = `Cláusula verbal narrativa (orden VSO): empieza por el verbo «${verbs[0].greekForm}» (${verbs[0].glossEs}).`;
    dummies = 'En español solemos decir primero quién hizo algo y luego el verbo («Dios creó...»). Este versículo hebreo empieza directamente por la ACCIÓN y después nombra a los participantes (de derecha a izquierda).';
  } else if (verbs.length) {
    skeleton = `Cláusula con elemento adelantado antes del verbo («${firstWord.greekForm}» = ${firstWord.glossEs}) + verbo «${verbs[0].greekForm}».`;
    dummies = `Al empezar por «${firstWord.greekForm}» (${firstWord.glossEs}) en lugar del verbo, el versículo pone primero el escenario, el tiempo o el tema destacado antes de contar la acción («${verbs[0].glossEs}»).`;
  } else {
    skeleton = 'Cláusula nominal hebrea (sin verbo finito explícito en presente).';
    dummies = 'En hebreo el verbo «ser/estar» en presente no se escribe: se unen directamente el sujeto y lo que se dice de él.';
  }

  // 2. Verbs & Binyanim
  if (verbs.length) {
    for (const v of verbs.slice(0, 2)) {
      const p = parseHebrewMorph(v.morphCode);
      const isWayy = v.morphCode.includes('-CsI-');
      const rId = isWayy || v.morphCode.includes('-P-') || v.morphCode.includes('-I-')
        ? 'heb_qatal_yiqtol_wayyiqtol'
        : 'heb_binyanim_sistema';
      appliedRuleIds.add('heb_qatal_yiqtol_wayyiqtol');
      appliedRuleIds.add('heb_binyanim_sistema');
      items.push({
        title: isWayy ? `Verbo narrativo wayyiqtol («${v.greekForm}»)` : `Verbo núcleo en binyan ${p.binyan || 'verbal'} («${v.greekForm}»)`,
        description: isWayy
          ? `«${v.greekForm}» (${v.glossEs}) usa la secuencia wayyiqtol para encadenar la narración («y…»). ${p.binyan && BINYAN_DUMMIES[p.binyan] ? `Su binyan ${p.binyan} expresa ${BINYAN_DUMMIES[p.binyan]}.` : ''}`
          : `«${v.greekForm}» (${p.summaryEs}) articula la acción. ${p.binyan && BINYAN_DUMMIES[p.binyan] ? `Su molde ${p.binyan} indica ${BINYAN_DUMMIES[p.binyan]}.` : ''}`,
        dummiesTip: isWayy
          ? 'Piensa en un wayyiqtol como un «y luego…» que mueve la historia hacia adelante.'
          : 'El verbo hebreo combina cuándo/cómo ocurre la acción (conjugación) y con qué fuerza o voz se hace (binyan).',
        greekSnippet: v.greekForm,
        isConfirmedSource: true,
        ruleId: rId,
        parallelRefs: []
      });
    }
  }

  // 3. Direct Object Marker אֵת
  if (dirObjs.length) {
    appliedRuleIds.add('heb_et_objeto_directo');
    const pairs = dirObjs.map((d) => {
      const target = words.find((w) => w.position === d.position + 1);
      return target ? `«${d.greekForm} ${target.greekForm}» (${target.glossEs})` : `«${d.greekForm}»`;
    });
    items.push({
      title: `Marcador de objeto directo definido אֵת (${dirObjs.length})`,
      description: `Señala sin traducirse por separado qué elemento recibe directamente la acción: ${pairs.join(', ')}.`,
      dummiesTip: 'La palabra אֵת no se traduce al español; es solo un semáforo que avisa «lo que sigue es quien recibe la acción del verbo».',
      greekSnippet: dirObjs[0].greekForm,
      isConfirmedSource: true,
      ruleId: 'heb_et_objeto_directo',
      parallelRefs: []
    });
  }

  // 4. Construct Chains
  if (constructs.length) {
    appliedRuleIds.add('heb_estado_constructo');
    const chains = constructs.map((c) => {
      const abs = words.find((w) => w.position === c.position + 1);
      return abs ? `«${c.greekForm} ${abs.greekForm}» -> «${c.glossEs} de ${abs.glossEs}»` : `«${c.greekForm}»`;
    });
    items.push({
      title: `Cadena en estado constructo («X de Y»)`,
      description: `El hebreo enlaza sustantivos sin usar una palabra aparte para «de»: ${chains.join('; ')}.`,
      dummiesTip: 'Cuando ves dos sustantivos unidos así en hebreo, inserta mentalmente «DE» entre el primero y el segundo.',
      greekSnippet: constructs[0].greekForm,
      isConfirmedSource: true,
      ruleId: 'heb_estado_constructo',
      parallelRefs: []
    });
  }

  // 5. Prefixes & Suffixes
  if (preps.length) {
    appliedRuleIds.add('heb_prefijos_inseparables');
    const pSample = preps[0];
    const target = words.find((w) => w.position === pSample.position + 1);
    items.push({
      title: 'Preposiciones y prefijos inseparables',
      description: `El hebreo une preposiciones cortas (בְּ en, לְ a/para, כְּ como, מִ de) directamente delante de las palabras: ${target ? `«${pSample.greekForm}» + «${target.greekForm}» (${pSample.glossEs} ${target.glossEs})` : pSample.glossEs}.`,
      dummiesTip: 'En hebreo ahorran espacio pegando las preposiciones cortas como prefijos en el lado derecho.',
      greekSnippet: target ? `${pSample.greekForm} ${target.greekForm}` : pSample.greekForm,
      isConfirmedSource: true,
      ruleId: 'heb_prefijos_inseparables',
      parallelRefs: []
    });
  }

  if (suffixed.length) {
    appliedRuleIds.add('heb_sufijos_pronominales');
    const s = suffixed[0];
    const sp = parseHebrewMorph(s.morphCode);
    items.push({
      title: `Sufijos pronominales («${s.greekForm}»)`,
      description: `«${s.greekForm}» (${s.glossEs}) lleva unido al final un sufijo pronominal (${sp.suffixPronoun}).`,
      dummiesTip: 'Las terminaciones pegadas al lado izquierdo añaden el pronombre («mi / tu / su / le / lo») dentro de la misma palabra.',
      greekSnippet: s.greekForm,
      isConfirmedSource: true,
      ruleId: 'heb_sufijos_pronominales',
      parallelRefs: []
    });
  }

  return {
    hasMaculaData: false,
    clauseSummary: `${words.length} unidades hebreas (RTL): ${verbs.length} verbo(s), ${constructs.length} constructo(s), ${dirObjs.length} marcador(es) אֵת.`,
    constructionSkeleton: skeleton,
    constructionDummies: dummies,
    items,
    wordRoleTags: roleTags,
    appliedRuleIds: [...appliedRuleIds]
  };
}
