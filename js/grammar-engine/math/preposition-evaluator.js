import { clamp, round4 } from './math-config.js';

/**
 * Evaluador matemático de preposiciones normalizado al intervalo [0, 1]:
 *   Griego: P(H) = f(preposición, caso, sustantivo, verbo, construcción, contexto)
 *   Hebreo: P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto)
 *
 * Distingue categorías según la construcción concreta (nunca aplica tabla fija 1:1
 * ni traslada automáticamente los sentidos generales a infinitivos articulares).
 */

const GREEK_PREP_PROFILES = {
  εν: {
    allowedCases: ['dativo'],
    senses: [
      { id: 'locative', label: 'ubicación o esfera («en»)', verbHints: ['ειμι', 'μενω', 'κατοικεω', 'εστιν', 'ην'], nounHints: ['αρχη', 'οικος', 'κοσμος', 'ουρανος', 'πολις', 'γη'] },
      { id: 'instrumental', label: 'instrumento o medio («con / por medio de»)', verbHints: ['ποιεω', 'βλεπω', 'σωζω', 'βαπτιζω', 'διδασκω', 'λαλεω'], nounHints: ['λογος', 'πνευμα', 'δυναμις', 'χειρ', 'πιστις', 'ονομα'] },
      { id: 'time', label: 'tiempo («en / durante»)', verbHints: ['ερχομαι', 'γινομαι', 'ειμι'], nounHints: ['ημερα', 'καιρος', 'ωρα', 'αρχη', 'αιων', 'νυξ'] },
      { id: 'sphere_assoc', label: 'asociación o ámbito («en unión con / en el ámbito de»)', verbHints: ['πιστευω', 'ζαω', 'αγαπαω', 'κτιζω'], nounHints: ['χριστος', 'κυριος', 'θεος', 'αγαπη'] }
    ]
  },
  εισ: {
    allowedCases: ['acusativo'],
    senses: [
      { id: 'direction', label: 'dirección o destino («hacia / a»)', verbHints: ['ερχομαι', 'πορευομαι', 'βαλλω', 'πεμπω', 'αποστελλω', 'βλεπω'], nounHints: ['οικος', 'πολις', 'κοσμος', 'ουρανος', 'γη', 'αιων'] },
      { id: 'purpose', label: 'finalidad o propósito («para / a fin de»)', verbHints: ['βαπτιζω', 'μετανοεω', 'πιστευω', 'καλεω', 'διδωμι', 'ειναι', 'ειμι'], nounHints: ['αφεσις', 'σωτηρια', 'δοξα', 'ζωη', 'δικαιοσυνη', 'αναπολογητος'] },
      { id: 'result', label: 'resultado o consecuencia («de modo que»)', verbHints: ['καθοραω', 'νοεω', 'γινομαι', 'ειμι', 'ειναι'], nounHints: ['αναπολογητος', 'δοξα', 'αφεσις'] },
      { id: 'reference', label: 'referencia («respecto a / en relación con»)', verbHints: ['λεγω', 'πιστευω', 'ελπιζω'], nounHints: ['ονομα', 'αμαρτια'] }
    ]
  },
  εκ: {
    allowedCases: ['genitivo'],
    senses: [
      { id: 'origin', label: 'origen o fuente («de / procedente de»)', verbHints: ['γενναω', 'ερχομαι', 'εξερχομαι', 'ειμι'], nounHints: ['θεος', 'πατηρ', 'νεκρος', 'ουρανος', 'πνευμα'] },
      { id: 'separation', label: 'separación («fuera de / apartado de»)', verbHints: ['εξερχομαι', 'εκβαλλω', 'σωζω', 'λυω', 'αποθνησκω'], nounHints: ['πολις', 'οικος', 'κοσμος', 'νεκρος'] },
      { id: 'cause', label: 'causa o procedencia («por / a partir de»)', verbHints: ['δικαιοω', 'ζαω', 'γινομαι'], nounHints: ['πιστις', 'εργον', 'νομος', 'αμαρτια'] }
    ]
  },
  εξ: { aliasOf: 'εκ' },
  απο: {
    allowedCases: ['genitivo'],
    senses: [
      { id: 'origin_temporal', label: 'origen temporal o punto de partida («desde»)', verbHints: ['καθοραω', 'φαινω', 'γινωσκω', 'ερχομαι', 'ειμι'], nounHints: ['κτισις', 'αρχη', 'αιων', 'κοσμος', 'ημερα', 'καταβολη'] },
      { id: 'separation', label: 'separación («lejos de / apartado de»)', verbHints: ['απερχομαι', 'φευγω', 'χωριζω', 'αποστελλω', 'σωζω'], nounHints: ['πολις', 'κυριος', 'θεος', 'αμαρτια'] },
      { id: 'source', label: 'procedencia («de parte de»)', verbHints: ['λαμβανω', 'ακουω', 'μαρτυρεω', 'παραλαμβανω'], nounHints: ['θεος', 'κυριος', 'πατηρ'] },
      { id: 'cause', label: 'causa («a causa de / por»)', verbHints: ['χαιρω', 'πασχω', 'φοβεομαι'], nounHints: ['χαρα', 'φοβος', 'λυπη'] }
    ]
  },
  δια: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'instrumental', cases: ['genitivo'], label: 'medio o agente intermediario («por medio de»)', verbHints: ['γινομαι', 'κτιζω', 'σωζω', 'λαλεω', 'γραφω', 'ποιεω'], nounHints: ['αυτος', 'χριστος', 'λογος', 'προφητης', 'πιστις'] },
      { id: 'cause', cases: ['acusativo'], label: 'causa o motivo («a causa de / por»)', verbHints: ['ειμι', 'πασχω', 'αγαπαω', 'ποιεω'], nounHints: ['αμαρτια', 'αγαπη', 'φοβος', 'ονομα'] }
    ]
  },
  υπο: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'agent', cases: ['genitivo'], label: 'agente personal («por»)', passiveBoost: 0.14, verbHints: ['καλεω', 'πεμπω', 'αγω', 'λεγω', 'ποιεω'], nounHints: ['θεος', 'πνευμα', 'κυριος', 'ανθρωπος'] },
      { id: 'under', cases: ['acusativo'], label: 'subordinación o posición inferior («bajo»)', verbHints: ['ειμι', 'τιθημι', 'υποτασσω'], nounHints: ['νομος', 'πους', 'ουρανος', 'αμαρτια'] }
    ]
  },
  προσ: {
    allowedCases: ['acusativo', 'genitivo', 'dativo'],
    senses: [
      { id: 'direction', cases: ['acusativo'], label: 'dirección u orientación («hacia»)', verbHints: ['λεγω', 'ερχομαι', 'απερχομαι', 'πεμπω', 'βλεπω'], nounHints: ['αυτος', 'υιος', 'πατηρ', 'θεος', 'λαος'] },
      { id: 'relational', cases: ['acusativo'], label: 'relación o cercanía («con / ante / respecto a»)', verbHints: ['ειμι', 'μενειν', 'μενω', 'λαλεω'], nounHints: ['θεος', 'πατηρ', 'υιος', 'αλληλων'] },
      { id: 'purpose', cases: ['acusativo'], label: 'finalidad («para / con miras a»)', verbHints: ['ποιεω', 'γραφω', 'λαλεω'], nounHints: ['οικοδομη', 'νουθεσια', 'διδασκαλια'] }
    ]
  },
  επι: {
    allowedCases: ['genitivo', 'dativo', 'acusativo'],
    senses: [
      { id: 'basis_authority', cases: ['dativo'], label: 'base, autoridad o motivo («sobre / en el nombre de / por»)', verbHints: ['βαπτιζω', 'πιστευω', 'οικοδομεω', 'χαιρω'], nounHints: ['ονομα', 'πιστις', 'γη', 'λιθος'] },
      { id: 'location_over', cases: ['genitivo', 'dativo'], label: 'posición superior («sobre / encima de»)', verbHints: ['καθημαι', 'ερχομαι', 'ειμι'], nounHints: ['θρονος', 'γη', 'υδωρ', 'προσωπον'] },
      { id: 'direction_against', cases: ['acusativo'], label: 'dirección o contraste («sobre / hacia / contra»)', verbHints: ['πιπτω', 'εγειρω', 'ερχομαι', 'βλεπω'], nounHints: ['γη', 'θρονος', 'αυτος'] }
    ]
  },
  μετα: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'accompaniment', cases: ['genitivo'], label: 'acompañamiento («con»)' },
      { id: 'time', cases: ['acusativo'], label: 'sucesión temporal («después de»)' }
    ]
  },
  περι: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'reference', cases: ['genitivo'], label: 'referencia o tema («acerca de»)' },
      { id: 'around', cases: ['acusativo'], label: 'contorno espacial («alrededor de»)' }
    ]
  },
  κατα: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'opposition', cases: ['genitivo'], label: 'oposición o procedencia («contra / desde»)' },
      { id: 'standard', cases: ['acusativo'], label: 'referencia normativa («según / conforme a»)' }
    ]
  },
  παρα: {
    allowedCases: ['genitivo', 'dativo', 'acusativo'],
    senses: [
      { id: 'source', cases: ['genitivo'], label: 'procedencia («de parte de»)' },
      { id: 'beside', cases: ['dativo'], label: 'proximidad («junto a / delante de»)' },
      { id: 'alongside_against', cases: ['acusativo'], label: 'junto a o en comparación con («junto a / contra»)' }
    ]
  },
  συν: {
    allowedCases: ['dativo'],
    senses: [{ id: 'association', label: 'asociación o compañía («juntamente con»)' }]
  },
  υπερ: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'behalf', cases: ['genitivo'], label: 'favor o sustitución («en favor de / por»)' },
      { id: 'above', cases: ['acusativo'], label: 'superioridad («sobre / más allá de»)' }
    ]
  },
  προ: {
    allowedCases: ['genitivo'],
    senses: [{ id: 'time', label: 'anterioridad temporal o espacial («antes de / delante de»)' }]
  },
  αντι: {
    allowedCases: ['genitivo'],
    senses: [{ id: 'substitution', label: 'sustitución o intercambio («en lugar de / a cambio de»)' }]
  }
};

const HEBREW_PREP_PROFILES = {
  b: {
    senses: [
      { id: 'locative', label: 'ubicación o esfera («en / dentro de»)', verbHints: ['ישׁב', 'עמד', 'שׁכן', 'הלך'] },
      { id: 'time', label: 'tiempo o punto inicial («en / al momento de / cuando»)', nounHints: ['ראשׁית', 'יום', 'עת', 'שׁנה'], constructBoost: 0.14 },
      { id: 'instrumental', label: 'instrumento o medio («con / por medio de»)', verbHints: ['ברא', 'עשׂה', 'דבר', 'נכה', 'בנה'] }
    ]
  },
  l: {
    senses: [
      { id: 'direction', label: 'destinatario o dirección («a / para»)', verbHints: ['אמר', 'נתן', 'שׁב', 'דבר', 'בוא'], nounHints: ['אדון', 'ימין', 'מלך', 'ישראל'] },
      { id: 'purpose', label: 'finalidad o función («para / como»)', verbHints: ['שׁית', 'נתן', 'עשׂה', 'היה'], nounHints: ['רגל', 'הדם', 'אור', 'יום'] },
      { id: 'reference', label: 'atribución, pertenencia o título («de / referente a»)', nounHints: ['דוד', 'אסף', 'מזמור', 'שׁלמה'], clauseStartBoost: 0.14 }
    ]
  },
  k: {
    senses: [
      { id: 'comparison', label: 'comparación («como»)' },
      { id: 'conformity', label: 'conformidad o aproximación («conforme a / cerca de»)' }
    ]
  },
  m: {
    senses: [
      { id: 'origin', label: 'origen o procedencia («de / desde»)' },
      { id: 'separation', label: 'separación («fuera de / lejos de»)' },
      { id: 'comparative', label: 'comparación («más que»)' }
    ]
  },
  עד: {
    senses: [
      { id: 'time', label: 'límite temporal («hasta que / hasta»)', verbHints: ['שׁית', 'בוא', 'שׁוב', 'עשׂה'] },
      { id: 'spatial_limit', label: 'límite espacial («hasta»)' }
    ]
  }
};

function normGreekKey(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[ʼ’'᾽]/g, '');
}

/**
 * Evalúa P(H) ∈ [0, 1] para preposiciones griegas.
 * Si el régimen corresponde a un infinitivo articular, no traslada automáticamente
 * todos los sentidos generales de la preposición; señala que debe evaluarse con INF(H).
 */
export function evaluateGreekPreposition({
  prepToken,
  governedToken = null,
  mainVerb = null,
  isArticularInfinitive = false,
  contextHints = []
}) {
  const key = normGreekKey(prepToken?.normalizedLemma || prepToken?.lemma || prepToken?.normalized);
  let profile = GREEK_PREP_PROFILES[key] || null;
  if (profile?.aliasOf) profile = GREEK_PREP_PROFILES[profile.aliasOf];
  if (!profile) {
    return {
      formula: 'P(H) = f(preposición, caso, sustantivo, verbo, construcción, contexto)',
      prepLemma: key,
      regimenValid: true,
      governedCase: governedToken?.case || null,
      isArticularInfinitive: Boolean(isArticularInfinitive),
      candidates: [],
      naturalSummary: `La preposición «${prepToken?.original || ''}» debe valorarse junto con su sustantivo y el contexto de la frase.`
    };
  }

  const govCase = governedToken?.case || null;
  const isInf = governedToken?.pos === 'infinitive' || isArticularInfinitive;
  const regimenValid = isInf || !govCase || profile.allowedCases.includes(govCase);

  if (isInf) {
    return {
      formula: 'P(H) = f(preposición, caso, sustantivo, verbo, construcción, contexto)',
      prepLemma: key,
      governedCase: 'infinitivo articular',
      regimenValid: true,
      isArticularInfinitive: true,
      routedToInfinitiveEvaluator: true,
      allowedCases: profile.allowedCases,
      candidates: [],
      naturalSummary: `La preposición «${prepToken?.original || ''}» introduce un infinitivo con artículo; su sentido no se deduce de una lista general, sino de la construcción infinitiva completa.`
    };
  }

  const verbLemma = normGreekKey(mainVerb?.normalizedLemma || mainVerb?.lemma);
  const govLemma = normGreekKey(governedToken?.normalizedLemma || governedToken?.lemma);
  const isPassiveVerb = mainVerb?.voice === 'pasiva' || mainVerb?.voice === 'media/pasiva' || mainVerb?.hasVoiceSyncretism;

  const eligible = profile.senses.filter((s) => {
    if (!s.cases || !govCase) return true;
    return s.cases.includes(govCase);
  });

  const candidates = eligible.map((s) => {
    const regimenFactor = regimenValid ? 1.0 : 0.0;
    const caseFactor = s.cases ? (govCase && s.cases.includes(govCase) ? 0.94 : 0.15) : 0.80;
    const nounFactor = s.nounHints?.includes(govLemma) ? 0.92 : 0.62;
    const verbFactor = s.verbHints?.includes(verbLemma) ? 0.90 : (isPassiveVerb && s.passiveBoost ? 0.90 : 0.62);
    const constructionFactor = govCase ? 0.80 : 0.65;
    const contextFactor = contextHints.includes(s.id) ? 0.90 : 0.62;

    const score01 = round4(clamp(regimenFactor * (
      0.22 * caseFactor +
      0.20 * nounFactor +
      0.20 * verbFactor +
      0.20 * constructionFactor +
      0.18 * contextFactor
    ), 0, 1));

    return {
      senseId: s.id,
      label: s.label,
      score: score01,
      factors: {
        regimen: round4(regimenFactor),
        case: round4(caseFactor),
        noun: round4(nounFactor),
        verb: round4(verbFactor),
        construction: round4(constructionFactor),
        context: round4(contextFactor)
      }
    };
  }).sort((a, b) => b.score - a.score || a.senseId.localeCompare(b.senseId));

  return {
    formula: 'P(H) = f(preposición, caso, sustantivo, verbo, construcción, contexto)',
    prepLemma: key,
    governedCase: govCase,
    regimenValid,
    isArticularInfinitive: false,
    allowedCases: profile.allowedCases,
    candidates,
    naturalSummary: regimenValid
      ? `Con caso ${govCase || 'correspondiente'}, «${prepToken?.original || ''}» permite distinguir ${candidates.length} matiz(es) según el sustantivo y el verbo de la frase.`
      : `La preposición «${prepToken?.original || ''}» exige ${profile.allowedCases.join(' o ')}, pero el término analizado aparece en ${govCase}.`
  };
}

/**
 * Evalúa P(H) ∈ [0, 1] para preposiciones y prefijos inseparables hebreos.
 */
export function evaluateHebrewPreposition({
  prepToken,
  governedToken = null,
  mainVerb = null,
  clausePosition = 0
}) {
  const key = prepToken?.prefixKind || String(prepToken?.consonantalLemma || '').trim();
  const profile = HEBREW_PREP_PROFILES[key] || null;
  if (!profile) {
    return {
      formula: 'P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto)',
      prepKey: key,
      regimenValid: true,
      candidates: [],
      naturalSummary: `La preposición «${prepToken?.original || ''}» debe evaluarse según la sintaxis y el contexto de la cláusula.`
    };
  }

  const govCons = String(governedToken?.consonantalLemma || '');
  const verbCons = String(mainVerb?.consonantalLemma || '');
  const hasSuffix = Boolean(prepToken?.suffixPronoun || governedToken?.suffixPronoun);
  const inConstruct = governedToken?.state === 'constructo';

  const candidates = profile.senses.map((s) => {
    const prefixFactor = 0.84;
    const formFactor = prepToken?.features?.hasVocalization ? 0.85 : 0.62;
    const stateFactor = inConstruct && s.constructBoost ? clamp(0.74 + s.constructBoost, 0, 1) : 0.70;
    const suffixFactor = hasSuffix ? 0.80 : 0.68;
    const syntaxFactor = (clausePosition === 0 && s.clauseStartBoost)
      ? clamp(0.74 + s.clauseStartBoost, 0, 1)
      : (s.verbHints?.includes(verbCons) || s.nounHints?.includes(govCons) ? 0.90 : 0.66);
    const contextFactor = s.nounHints?.includes(govCons) ? 0.88 : 0.62;

    const score01 = round4(clamp(
      0.16 * prefixFactor +
      0.16 * formFactor +
      0.16 * stateFactor +
      0.12 * suffixFactor +
      0.22 * syntaxFactor +
      0.18 * contextFactor,
      0,
      1
    ));

    return {
      senseId: s.id,
      label: s.label,
      score: score01,
      factors: {
        prefix: round4(prefixFactor),
        form: round4(formFactor),
        state: round4(stateFactor),
        suffix: round4(suffixFactor),
        syntax: round4(syntaxFactor),
        context: round4(contextFactor)
      }
    };
  }).sort((a, b) => b.score - a.score || a.senseId.localeCompare(b.senseId));

  return {
    formula: 'P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto)',
    prepKey: key,
    regimenValid: true,
    candidates,
    naturalSummary: `El prefijo o preposición «${prepToken?.original || ''}» admite distintos matices según el estado nominal, el verbo y la posición en la cláusula.`
  };
}
