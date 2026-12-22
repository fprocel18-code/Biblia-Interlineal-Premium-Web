import { clamp, round2, round4 } from './math-config.js';

/**
 * Evaluador matemático de preposiciones para griego koiné y hebreo bíblico:
 *   Griego: P(H) = f(régimen, caso, forma, construcción, verbo, contexto)
 *   Hebreo: P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto)
 *
 * No utiliza una tabla de equivalencias fijas 1:1. Evalúa cada sentido candidato
 * según compatibilidad multidimensional con la construcción concreta.
 */

const GREEK_PREP_PROFILES = {
  εν: {
    allowedCases: ['dativo'],
    senses: [
      { id: 'locative', label: 'locativo / esfera («en»)', baseFit: 0.72, verbHints: ['ειμι', 'μενω', 'κατοικεω', 'εστιν', 'ην'], nounHints: ['αρχη', 'οικος', 'κοσμος', 'ουρανος', 'πολις', 'γη'] },
      { id: 'instrumental', label: 'instrumental / medio («con / por medio de»)', baseFit: 0.65, verbHints: ['ποιεω', 'βλεπω', 'σωζω', 'βαπτιζω', 'διδασκω', 'λαλεω'], nounHints: ['λογος', 'πνευμα', 'δυναμις', 'χειρ', 'πιστις', 'ονόμα', 'ονομα'] },
      { id: 'sphere_assoc', label: 'asociación / esfera («en unión con / en el ámbito de»)', baseFit: 0.68, verbHints: ['πιστευω', 'ζαω', 'αγαπαω', 'κτιζω'], nounHints: ['χριστος', 'κυριος', 'θεος', 'αγαπη'] }
    ]
  },
  εισ: {
    allowedCases: ['acusativo'],
    senses: [
      { id: 'direction', label: 'dirección / destino («hacia / a»)', baseFit: 0.72, verbHints: ['ερχομαι', 'πορευομαι', 'βαλλω', 'πεμπω', 'αποστελλω', 'βλεπω'], nounHints: ['οικος', 'πολις', 'κοσμος', 'ουρανος', 'γη', 'αιων'] },
      { id: 'purpose', label: 'finalidad / propósito («para / a fin de»)', baseFit: 0.70, verbHints: ['βαπτιζω', 'μετανοεω', 'πιστευω', 'καλεω', 'διδωμι', 'ειναι', 'ειμι'], nounHints: ['αφεσις', 'σωτηρια', 'δοξα', 'ζωη', 'δικαιοσυνη', 'αναπολογητος'], articularInfBoost: 0.14 },
      { id: 'result', label: 'resultado / consecuencia («de modo que / dando como resultado»)', baseFit: 0.66, verbHints: ['καθοραω', 'νοεω', 'γινομαι', 'ειμι', 'ειναι'], nounHints: ['αναπολογητος', 'δοξα', 'αφεσις'], articularInfBoost: 0.12 },
      { id: 'reference', label: 'referencia («respecto a / en relación con»)', baseFit: 0.58, verbHints: ['λεγω', 'πιστευω', 'ελπιζω'], nounHints: ['ονομα', 'αμαρτια'] }
    ]
  },
  εκ: {
    allowedCases: ['genitivo'],
    senses: [
      { id: 'origin', label: 'origen / fuente («de / procedente de»)', baseFit: 0.74, verbHints: ['γενναω', 'ερχομαι', 'εξερχομαι', 'ειμι'], nounHints: ['θεος', 'πατηρ', 'νεκρος', 'ουρανος', 'πνευμα'] },
      { id: 'separation', label: 'separación («fuera de / apartado de»)', baseFit: 0.68, verbHints: ['εξερχομαι', 'εκβαλλω', 'σωζω', 'λυω', 'αποθνησκω'], nounHints: ['πολις', 'οικος', 'κοσμος', 'νεκρος'] },
      { id: 'partitive', label: 'partitivo («de entre»)', baseFit: 0.60, verbHints: ['αιρω', 'εκλεγομαι', 'λαμβανω'], nounHints: ['αυτος', 'λαος', 'εθνος'] }
    ]
  },
  εξ: { aliasOf: 'εκ' },
  απο: {
    allowedCases: ['genitivo'],
    senses: [
      { id: 'origin_temporal', label: 'punto de partida / origen («desde»)', baseFit: 0.76, verbHints: ['καθοραω', 'φαινω', 'γινωσκω', 'ερχομαι', 'ειμι'], nounHints: ['κτισις', 'αρχη', 'αιων', 'κοσμος', 'ημερα', 'καταβολη'] },
      { id: 'separation', label: 'separación («lejos de / apartado de»)', baseFit: 0.68, verbHints: ['απερχομαι', 'φευγω', 'χωριζω', 'αποστελλω', 'σωζω'], nounHints: ['πολις', 'κυριος', 'θεος', 'αμαρτια'] },
      { id: 'cause_source', label: 'procedencia / agente indirecto o causa («de parte de / por causa de»)', baseFit: 0.60, verbHints: ['λαμβανω', 'ακουω', 'μαρτυρεω', 'παραλαμβανω'], nounHints: ['θεος', 'κυριος', 'πατηρ', 'χαρα', 'φοβος'] }
    ]
  },
  δια: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'means_agent', cases: ['genitivo'], label: 'medio / agente intermediario («por medio de»)', baseFit: 0.80, verbHints: ['γινομαι', 'κτιζω', 'σωζω', 'λαλεω', 'γραφω', 'ποιεω'], nounHints: ['αυτος', 'χριστος', 'λογος', 'προφητης', 'πιστις'] },
      { id: 'cause', cases: ['acusativo'], label: 'causa / motivo («a causa de / por»)', baseFit: 0.80, verbHints: ['ειμι', 'πασχω', 'αγαπαω', 'ποιεω'], nounHints: ['αμαρτια', 'αγαπη', 'φοβος', 'ονόμα', 'ονομα'] }
    ]
  },
  υπο: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'agent', cases: ['genitivo'], label: 'agente personal («por»)', baseFit: 0.82, passiveBoost: 0.14, verbHints: ['καλεω', 'πεμπω', 'αγω', 'λεγω', 'ποιεω'], nounHints: ['θεος', 'πνευμα', 'κυριος', 'ανθρωπος'] },
      { id: 'under', cases: ['acusativo'], label: 'subordinación / posición inferior («bajo»)', baseFit: 0.80, verbHints: ['ειμι', 'τιθημι', 'υποτασσω'], nounHints: ['νομος', 'πους', 'ουρανος', 'αμαρτια'] }
    ]
  },
  προσ: {
    allowedCases: ['acusativo', 'genitivo', 'dativo'],
    senses: [
      { id: 'direction', cases: ['acusativo'], label: 'dirección / orientación («hacia»)', baseFit: 0.74, verbHints: ['λεγω', 'ερχομαι', 'απερχομαι', 'πεμπω', 'βλεπω'], nounHints: ['αυτος', 'υιος', 'πατηρ', 'θεος', 'λαος'] },
      { id: 'relational', cases: ['acusativo'], label: 'relación / cercanía («con / ante / respecto a»)', baseFit: 0.72, verbHints: ['ειμι', 'μενειν', 'μενω', 'λαλεω'], nounHints: ['θεος', 'πατηρ', 'υιος', 'αλληλων'] }
    ]
  },
  επι: {
    allowedCases: ['genitivo', 'dativo', 'acusativo'],
    senses: [
      { id: 'basis_authority', cases: ['dativo'], label: 'base / autoridad o motivo («sobre / en el nombre de / por»)', baseFit: 0.76, verbHints: ['βαπτιζω', 'πιστευω', 'οικοδομεω', 'χαιρω'], nounHints: ['ονομα', 'πιστις', 'γη', 'λιθος'] },
      { id: 'location_over', cases: ['genitivo', 'dativo'], label: 'posición superior («sobre / encima de»)', baseFit: 0.72, verbHints: ['καθημαι', 'ερχομαι', 'ειμι'], nounHints: ['θρονος', 'γη', 'υδωρ', 'προσωπον'] },
      { id: 'direction_against', cases: ['acusativo'], label: 'dirección o contraste («sobre / hacia / contra»)', baseFit: 0.70, verbHints: ['πιπτω', 'εγειρω', 'ερχομαι', 'βλεπω'], nounHints: ['γη', 'θρονος', 'αυτος'] }
    ]
  },
  μετα: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'accompaniment', cases: ['genitivo'], label: 'acompañamiento («con»)', baseFit: 0.80 },
      { id: 'temporal_after', cases: ['acusativo'], label: 'sucesión temporal («después de»)', baseFit: 0.80 }
    ]
  },
  περι: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'topic', cases: ['genitivo'], label: 'tema / referencia («acerca de»)', baseFit: 0.80 },
      { id: 'around', cases: ['acusativo'], label: 'contorno espacial («alrededor de»)', baseFit: 0.78 }
    ]
  },
  κατα: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'opposition', cases: ['genitivo'], label: 'oposición / descenso («contra / desde»)', baseFit: 0.76 },
      { id: 'standard', cases: ['acusativo'], label: 'norma / distribución («según / conforme a»)', baseFit: 0.78 }
    ]
  },
  παρα: {
    allowedCases: ['genitivo', 'dativo', 'acusativo'],
    senses: [
      { id: 'source', cases: ['genitivo'], label: 'procedencia («de parte de»)', baseFit: 0.80 },
      { id: 'beside', cases: ['dativo'], label: 'proximidad («junto a / delante de»)', baseFit: 0.78 },
      { id: 'alongside_against', cases: ['acusativo'], label: 'al lado de / en comparación con («junto a / contra»)', baseFit: 0.74 }
    ]
  },
  συν: {
    allowedCases: ['dativo'],
    senses: [{ id: 'association', label: 'asociación / compañía («juntamente con»)', baseFit: 0.84 }]
  },
  υπερ: {
    allowedCases: ['genitivo', 'acusativo'],
    senses: [
      { id: 'behalf', cases: ['genitivo'], label: 'favor / sustitución («en favor de / por»)', baseFit: 0.80 },
      { id: 'above', cases: ['acusativo'], label: 'superioridad («sobre / más allá de»)', baseFit: 0.78 }
    ]
  },
  προ: {
    allowedCases: ['genitivo'],
    senses: [{ id: 'priority', label: 'anterioridad temporal o espacial («antes de / delante de»)', baseFit: 0.84 }]
  },
  αντι: {
    allowedCases: ['genitivo'],
    senses: [{ id: 'substitution', label: 'sustitución / intercambio («en lugar de / a cambio de»)', baseFit: 0.82 }]
  }
};

const HEBREW_PREP_PROFILES = {
  b: {
    senses: [
      { id: 'locative', label: 'locativo / esfera («en / dentro de»)', baseFit: 0.74, verbHints: ['ישׁב', 'עמד', 'שׁכן', 'הלך'] },
      { id: 'temporal', label: 'temporal («en / al momento de / cuando»)', baseFit: 0.72, nounHints: ['ראשׁית', 'יום', 'עת', 'שׁנה'], constructBoost: 0.12 },
      { id: 'instrumental', label: 'instrumental / medio («con / por medio de»)', baseFit: 0.68, verbHints: ['ברא', 'עשׂה', 'דבר', 'נכה', 'בנה'] }
    ]
  },
  l: {
    senses: [
      { id: 'recipient', label: 'destinatario / dirección («a / para»)', baseFit: 0.74, verbHints: ['אמר', 'נתן', 'שׁב', 'דבר', 'בוא'], nounHints: ['אדון', 'ימין', 'מלך', 'ישראל'] },
      { id: 'purpose', label: 'finalidad / función («para / como»)', baseFit: 0.70, verbHints: ['שׁית', 'נתן', 'עשׂה', 'היה'], nounHints: ['רגל', 'הדם', 'אור', 'יום'] },
      { id: 'authorship_possession', label: 'pertenencia / atribución / título («de / referente a»)', baseFit: 0.72, nounHints: ['דוד', 'אסף', 'מזמור', 'שׁלמה'], clauseStartBoost: 0.14 }
    ]
  },
  k: {
    senses: [
      { id: 'comparison', label: 'comparación («como»)', baseFit: 0.76 },
      { id: 'conformity', label: 'conformidad / aproximación («conforme a / cerca de»)', baseFit: 0.68 }
    ]
  },
  m: {
    senses: [
      { id: 'origin', label: 'origen / procedencia («de / desde»)', baseFit: 0.74 },
      { id: 'separation', label: 'separación («fuera de / lejos de»)', baseFit: 0.70 },
      { id: 'comparative', label: 'comparación («más que»)', baseFit: 0.62 }
    ]
  },
  עד: {
    senses: [
      { id: 'temporal_limit', label: 'límite temporal («hasta que / hasta»)', baseFit: 0.80, verbHints: ['שׁית', 'בוא', 'שׁוב', 'עשׂה'] },
      { id: 'spatial_limit', label: 'límite espacial («hasta»)', baseFit: 0.70 }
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
 * Evalúa P(H) = f(régimen, caso, forma, construcción, verbo, contexto) para griego.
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
      formula: 'P(H) = f(régimen, caso, forma, construcción, verbo, contexto)',
      prepLemma: key,
      regimenValid: true,
      governedCase: governedToken?.case || null,
      candidates: [],
      explanation: `Preposición «${prepToken?.original || ''}» sin perfil detallado; requiere revisión léxica.`
    };
  }

  const govCase = governedToken?.case || null;
  const isInf = governedToken?.pos === 'infinitive' || isArticularInfinitive;
  const regimenValid = isInf || !govCase || profile.allowedCases.includes(govCase);

  const verbLemma = normGreekKey(mainVerb?.normalizedLemma || mainVerb?.lemma);
  const govLemma = normGreekKey(governedToken?.normalizedLemma || governedToken?.lemma);
  const isPassiveVerb = mainVerb?.voice === 'pasiva' || mainVerb?.voice === 'media/pasiva' || mainVerb?.hasVoiceSyncretism;

  const eligible = profile.senses.filter((s) => {
    if (!s.cases || !govCase || isInf) return true;
    return s.cases.includes(govCase);
  });

  const candidates = eligible.map((s) => {
    const regimenFactor = regimenValid ? 1.0 : 0.0;
    const caseFactor = s.cases ? (govCase && s.cases.includes(govCase) ? 0.95 : (isInf ? 0.85 : 0.1)) : 0.82;
    const formFactor = isArticularInfinitive && s.articularInfBoost ? clamp(0.8 + s.articularInfBoost, 0, 1) : 0.72;
    const verbFactor = s.verbHints?.includes(verbLemma) ? 0.92 : (isPassiveVerb && s.passiveBoost ? 0.92 : 0.65);
    const constructionFactor = s.nounHints?.includes(govLemma) ? 0.90 : 0.66;
    const contextFactor = contextHints.includes(s.id) ? 0.92 : 0.64;

    const rawScore = regimenFactor * (
      0.22 * caseFactor +
      0.20 * formFactor +
      0.20 * constructionFactor +
      0.20 * verbFactor +
      0.18 * contextFactor
    ) * 100;

    return {
      senseId: s.id,
      label: s.label,
      score: round2(clamp(rawScore, 0, 100)),
      factors: {
        regimen: round4(regimenFactor),
        case: round4(caseFactor),
        form: round4(formFactor),
        construction: round4(constructionFactor),
        verb: round4(verbFactor),
        context: round4(contextFactor)
      }
    };
  }).sort((a, b) => b.score - a.score);

  return {
    formula: 'P(H) = f(régimen, caso, forma, construcción, verbo, contexto)',
    prepLemma: key,
    governedCase: govCase || (isInf ? 'infinitivo articular' : null),
    regimenValid,
    allowedCases: profile.allowedCases,
    candidates,
    explanation: regimenValid
      ? `Régimen válido (${profile.allowedCases.join('/')}) con ${candidates.length} sentido(s) evaluado(s) según verbo, construcción y caso.`
      : `Incompatibilidad de régimen: «${prepToken?.original}» exige ${profile.allowedCases.join('/')}, pero el término está en ${govCase}.`
  };
}

/**
 * Evalúa P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto) para hebreo.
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
      explanation: `Preposición hebrea «${prepToken?.original || ''}» evaluada contextualmente (sin perfil específico).`
    };
  }

  const govCons = String(governedToken?.consonantalLemma || '');
  const verbCons = String(mainVerb?.consonantalLemma || '');
  const hasSuffix = Boolean(prepToken?.suffixPronoun || governedToken?.suffixPronoun);
  const inConstruct = governedToken?.state === 'constructo';

  const candidates = profile.senses.map((s) => {
    const prefixFactor = 0.85;
    const formFactor = prepToken?.features?.hasVocalization ? 0.85 : 0.62;
    const stateFactor = inConstruct && s.constructBoost ? clamp(0.75 + s.constructBoost, 0, 1) : 0.72;
    const suffixFactor = hasSuffix ? 0.80 : 0.70;
    const syntaxFactor = (clausePosition === 0 && s.clauseStartBoost)
      ? clamp(0.74 + s.clauseStartBoost, 0, 1)
      : (s.verbHints?.includes(verbCons) || s.nounHints?.includes(govCons) ? 0.90 : 0.68);
    const contextFactor = s.nounHints?.includes(govCons) ? 0.88 : 0.64;

    const score = (
      0.16 * prefixFactor +
      0.16 * formFactor +
      0.16 * stateFactor +
      0.12 * suffixFactor +
      0.22 * syntaxFactor +
      0.18 * contextFactor
    ) * 100;

    return {
      senseId: s.id,
      label: s.label,
      score: round2(clamp(score, 0, 100)),
      factors: {
        prefix: round4(prefixFactor),
        form: round4(formFactor),
        state: round4(stateFactor),
        suffix: round4(suffixFactor),
        syntax: round4(syntaxFactor),
        context: round4(contextFactor)
      }
    };
  }).sort((a, b) => b.score - a.score);

  return {
    formula: 'P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto)',
    prepKey: key,
    regimenValid: true,
    candidates,
    explanation: `Prefijo/preposición «${prepToken?.original}» evaluado en 6 factores (prefijo, forma, estado, sufijo, sintaxis, contexto).`
  };
}
