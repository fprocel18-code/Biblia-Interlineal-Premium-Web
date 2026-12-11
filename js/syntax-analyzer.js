import {
  isHebrewMorphCode,
  buildHebrewMorphDetail,
  buildHebrewSyntaxDetail,
  analyzeHebrewVerseSyntax
} from './hebrew-morph.js';

export const TERMINOLOGY_ENTRIES = [
  ['Nominative', 'Nominativo', 'Casos', 'Caso del sujeto y predicado nominal'],
  ['Genitive', 'Genitivo', 'Casos', 'Caso de relación, procedencia, posesión o parte'],
  ['Dative', 'Dativo', 'Casos', 'Caso de destinatario, instrumento o ubicación'],
  ['Accusative', 'Acusativo', 'Casos', 'Caso del objeto directo y extensión'],
  ['Vocative', 'Vocativo', 'Casos', 'Caso de apelación o llamada directa'],
  ['Anarthrous', 'Anartro (sin artículo)', 'Sintaxis nominal', 'Sustantivo sin artículo; su valor depende del contexto'],
  ['Predicate Nominative', 'Predicado nominal', 'Sintaxis nominal', 'Atributo unido al sujeto por verbo copulativo'],
  ['Genitive Absolute', 'Genitivo absoluto', 'Construcciones', 'Participio y sustantivo en genitivo desligados sintácticamente'],
  ['Present', 'Presente', 'Tiempos', 'Forma morfológica de aspecto imperfectivo'],
  ['Imperfect', 'Imperfecto', 'Tiempos', 'Pasado de aspecto imperfectivo o descriptivo'],
  ['Future', 'Futuro', 'Tiempos', 'Proyección o expectativa temporal posterior'],
  ['Aorist', 'Aoristo', 'Tiempos', 'Aspecto perfectivo/global (no implica duración nula)'],
  ['2nd Aorist', 'Aoristo 2.º', 'Tiempos', 'Aoristo con cambio de tema verbal, mismo valor aspectual'],
  ['Perfect', 'Perfecto', 'Tiempos', 'Aspecto estativo: estado resultante vigente'],
  ['Pluperfect', 'Pluscuamperfecto', 'Tiempos', 'Estado resultante en el pasado'],
  ['Active', 'Voz activa', 'Voces', 'El sujeto realiza la acción'],
  ['Middle', 'Voz media', 'Voces', 'El sujeto participa especialmente o se ve implicado'],
  ['Passive', 'Voz pasiva', 'Voces', 'El sujeto recibe o experimenta la acción'],
  ['Middle/Passive', 'Voz media o pasiva', 'Voces', 'Misma morfología en presente/imperfecto/perfecto'],
  ['Deponent', 'Verbo deponente (medio/pasivo en forma)', 'Voces', 'Forma media/pasiva con sentido activo en el léxico'],
  ['Indicative', 'Modo indicativo', 'Modos', 'Modo de afirmación o pregunta factual'],
  ['Subjunctive', 'Modo subjuntivo', 'Modos', 'Modo de contingencia, propósito o exhortación'],
  ['Imperative', 'Modo imperativo', 'Modos', 'Modo de mandato, ruego o prohibición'],
  ['Optative', 'Modo optativo', 'Modos', 'Modo de deseo realizable o posibilidad remota'],
  ['Infinitive', 'Infinitivo', 'Formas no personales', 'Sustantivo verbal invariable'],
  ['Participle', 'Participio', 'Formas no personales', 'Adjetivo verbal con tiempo/voz y caso/número/género'],
  ['Definite Article', 'Artículo determinado', 'Categorías', 'ὁ, ἡ, τό; concuerda en caso, número y género'],
  ['Relative Pronoun', 'Pronombre relativo', 'Categorías', 'ὅς, ἡ, ὅ; introduce proposición subordinada'],
  ['Demonstrative', 'Pronombre demostrativo', 'Categorías', 'οὗτος, ἐκεῖνος; señala distancia o foco'],
  ['Postpositive', 'Pospositivo', 'Discurso', 'Conector que no ocupa la primera posición (δέ, γάρ, οὖν)'],
  ['Periphrastic', 'Construcción perifrástica', 'Construcciones', 'εἰμί + participio expresando aspecto continuo o estativo']
].map(([englishTerm, spanishTerm, category, note]) => ({ englishTerm, spanishTerm, category, note }));

const TEGMC_PHRASE_MAP = [
  ['Verb', 'Verbo'], ['Noun', 'Sustantivo'], ['Adjective', 'Adjetivo'],
  ['Definite article', 'Artículo determinado'],
  ['Personal Pronoun', 'Pronombre personal'], ['Relative Pronoun', 'Pronombre relativo'],
  ['Demonstrative Pronoun', 'Pronombre demostrativo'], ['Interrogative Pronoun', 'Pronombre interrogativo'],
  ['Indefinite Pronoun', 'Pronombre indefinido'], ['Reflexive Pronoun', 'Pronombre reflexivo'],
  ['Possessive Pronoun', 'Pronombre posesivo'], ['Reciprocal Pronoun', 'Pronombre recíproco'],
  ['Preposition', 'Preposición'], ['Conjunction', 'Conjunción'], ['Adverb', 'Adverbio'],
  ['Particle', 'Partícula'], ['Interjection', 'Interjección'],
  ['Present', 'presente'], ['Imperfect', 'imperfecto'], ['Future', 'futuro'],
  ['2nd Aorist', 'aoristo 2.º'], ['Aorist', 'aoristo'], ['Pluperfect', 'pluscuamperfecto'],
  ['Perfect', 'perfecto'], ['Active', 'voz activa'], ['Middle/Passive', 'voz media o pasiva'],
  ['Middle', 'voz media'], ['Passive', 'voz pasiva'], ['NoVoice', 'sin marca de voz'],
  ['Indicative', 'indicativo'], ['Subjunctive', 'subjuntivo'], ['Imperative', 'imperativo'],
  ['Optative', 'optativo'], ['Infinitive', 'infinitivo'], ['Participle', 'participio'],
  ['Nominative', 'nominativo'], ['Genitive', 'genitivo'], ['Dative', 'dativo'],
  ['Accusative', 'acusativo'], ['Vocative', 'vocativo'],
  ['1st', '1.ª persona'], ['2nd', '2.ª persona'], ['3rd', '3.ª persona'],
  ['Singular', 'singular'], ['Plural', 'plural'], ['Dual', 'dual'],
  ['Masculine', 'masculino'], ['Feminine', 'femenino'], ['Neuter', 'neutro'],
  ['Comparative', 'comparativo'], ['Superlative', 'superlativo'], ['Indeclinable', 'indeclinable'],
  ['Proper', 'nombre propio'], ['Person', 'persona'], ['Location', 'lugar'], ['Title', 'título']
];

const MACULA_ROLE_MAP = {
  s: 'Sujeto (MACULA)',
  v: 'Verbo principal/núcleo (MACULA)',
  vc: 'Verbo copulativo (MACULA)',
  p: 'Predicado nominal / atributo (MACULA)',
  o: 'Objeto directo (MACULA)',
  o2: 'Segundo objeto / complemento (MACULA)',
  io: 'Objeto indirecto (MACULA)',
  adv: 'Modificador adverbial (MACULA)',
  aux: 'Auxiliar verbal (MACULA)'
};

export function getMaculaRoleSpanish(role) {
  return MACULA_ROLE_MAP[role] || '';
}

export function translateTegmcSummaryToSpanish(summaryEn) {
  if (!summaryEn || !summaryEn.trim()) return '';
  let out = summaryEn.trim();
  for (const [en, es] of TEGMC_PHRASE_MAP) {
    const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'g'), es);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function translateTegmcDescriptionRuleBased(descEn) {
  if (!descEn || !descEn.trim()) return '';
  let out = String(descEn)
    .replace(/PERSON OR THING/gi, 'persona o cosa')
    .replace(/people or things/gi, 'personas o cosas')
    .replace(/female person or thing/gi, 'persona o cosa de género femenino')
    .replace(/male person or thing/gi, 'persona o cosa de género masculino')
    .replace(/neuter thing/gi, 'realidad o concepto de género neutro')
    .replace(/DESCRIBING/g, 'Describe a')
    .replace(/that is doing something/gi, 'que actúa como sujeto o referente principal')
    .replace(/that is having something done to them/gi, 'que recibe directamente la acción verbal (objeto/extensión)')
    .replace(/related to \(e\.g\. 'of' \/ 'from'\)/gi, 'en relación de origen, posesión o pertenencia («de / desde»)')
    .replace(/an ACTION that was happening/gi, 'una acción que estaba desarrollándose en el pasado')
    .replace(/an ACTION that happened/gi, 'una acción presentada de manera global (aoristo)')
    .replace(/an ACTION happening/gi, 'una acción en curso o habitual')
    .replace(/done by a person or thing being discussed/gi, 'realizada por una 3.ª persona (él/ella/ello)');

  const fixes = [
    [/\b(en )?caso de nombre\b/gi, 'caso nominativo'],
    [/\baorist\b/gi, 'aoristo'],
    [/\baccusative\b/gi, 'acusativo'],
    [/\bnominative\b/gi, 'nominativo'],
    [/\bgenitive\b/gi, 'genitivo'],
    [/\bdative\b/gi, 'dativo'],
    [/\bvocative\b/gi, 'vocativo'],
    [/\bparticiple\b/gi, 'participio'],
    [/\binfinitive\b/gi, 'infinitivo'],
    [/\bsubjunctive\b/gi, 'subjuntivo'],
    [/\bimperative\b/gi, 'imperativo'],
    [/\boptative\b/gi, 'optativo']
  ];
  for (const [rx, rep] of fixes) {
    out = out.replace(rx, rep);
  }
  return out.trim();
}

function extractCaseLabel(lower) {
  if (lower.includes('nominativo')) return 'Nominativo';
  if (lower.includes('genitivo')) return 'Genitivo';
  if (lower.includes('dativo')) return 'Dativo';
  if (lower.includes('acusativo')) return 'Acusativo';
  if (lower.includes('vocativo')) return 'Vocativo';
  return null;
}

function extractNumberLabel(lower) {
  if (lower.includes('singular')) return 'Singular';
  if (lower.includes('plural')) return 'Plural';
  if (lower.includes('dual')) return 'Dual';
  return null;
}

function extractGenderLabel(lower) {
  if (lower.includes('masculino')) return 'Masculino';
  if (lower.includes('femenino')) return 'Femenino';
  if (lower.includes('neutro')) return 'Neutro';
  return null;
}

function extractPersonLabel(lower) {
  if (lower.includes('1.ª')) return '1.ª persona';
  if (lower.includes('2.ª')) return '2.ª persona';
  if (lower.includes('3.ª')) return '3.ª persona';
  return null;
}

function extractTenseLabel(lower) {
  if (lower.includes('presente')) return 'Presente';
  if (lower.includes('imperfecto')) return 'Imperfecto';
  if (lower.includes('pluscuamperfecto')) return 'Pluscuamperfecto';
  if (lower.includes('perfecto')) return 'Perfecto';
  if (lower.includes('aoristo')) return 'Aoristo';
  if (lower.includes('futuro')) return 'Futuro';
  return null;
}

function aspectFromTense(tense) {
  if (tense === 'Presente' || tense === 'Imperfecto') return 'Imperfectivo (proceso en desarrollo o habitual)';
  if (tense === 'Aoristo') return 'Perfectivo / global (evento visto como un todo)';
  if (tense === 'Perfecto' || tense === 'Pluscuamperfecto') return 'Estativo (acción previa con estado resultante)';
  if (tense === 'Futuro') return 'Expectativa / proyección posterior';
  return 'Aspecto verbal contextual';
}

function extractVoiceLabel(lower) {
  if (lower.includes('deponente')) return 'Deponente (forma media/pasiva, sentido activo)';
  if (lower.includes('media o pasiva')) return 'Media o pasiva (forma idéntica)';
  if (lower.includes('media')) return 'Media';
  if (lower.includes('pasiva')) return 'Pasiva';
  if (lower.includes('activa')) return 'Activa';
  return null;
}

function extractMoodLabel(lower) {
  if (lower.includes('indicativo')) return 'Indicativo';
  if (lower.includes('subjuntivo')) return 'Subjuntivo';
  if (lower.includes('imperativo')) return 'Imperativo';
  if (lower.includes('optativo')) return 'Optativo';
  return null;
}

export function buildWordMorphDetail(word, tegmc = null) {
  if (word.corpusSource === 'HEB' || isHebrewMorphCode(word.morphCode)) {
    return buildHebrewMorphDetail(word);
  }
  const code = String(word.morphCode || '').trim();
  const analysis = word.morphAnalysisEs || '';
  const lower = analysis.toLowerCase();
  const sourceLabel = word.corpusSource === 'NT' ? 'STEPBible TAGNT' : 'CCAT/CATSS lxxmorph';
  const fields = [];

  let posLabel = analysis.split(',')[0].trim() || 'Elemento gramatical';
  if (lower.includes('participio')) posLabel = 'Participio verbal';
  else if (lower.includes('infinitivo')) posLabel = 'Infinitivo verbal';
  else if (lower.includes('verbo')) posLabel = 'Verbo';
  else if (lower.includes('sustantivo')) posLabel = 'Sustantivo';
  else if (lower.includes('artículo')) posLabel = 'Artículo determinado';
  else if (lower.includes('adjetivo')) posLabel = 'Adjetivo';
  else if (lower.includes('pronombre')) posLabel = 'Pronombre';
  else if (lower.includes('preposición')) posLabel = 'Preposición';
  else if (lower.includes('conjunción')) posLabel = 'Conjunción';
  else if (lower.includes('partícula')) posLabel = 'Partícula';
  else if (lower.includes('adverbio')) posLabel = 'Adverbio';

  if (lower.includes('participio')) {
    const t = extractTenseLabel(lower);
    if (t) {
      fields.push(['Tiempo morfológico', t]);
      fields.push(['Aspecto verbal', aspectFromTense(t)]);
    }
    const v = extractVoiceLabel(lower); if (v) fields.push(['Voz', v]);
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
    fields.push(['Función', 'Adjetivo verbal (concuerda con un referente o va sustantivado)']);
  } else if (lower.includes('infinitivo')) {
    fields.push(['Lema', word.lemma]);
    const t = extractTenseLabel(lower);
    if (t) {
      fields.push(['Tiempo morfológico', t]);
      fields.push(['Aspecto verbal', aspectFromTense(t)]);
    }
    const v = extractVoiceLabel(lower); if (v) fields.push(['Voz', v]);
    fields.push(['Forma', 'No personal e invariable (sustantivo verbal)']);
  } else if (lower.includes('verbo')) {
    fields.push(['Lema', word.lemma]);
    const p = extractPersonLabel(lower); if (p) fields.push(['Persona', p]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const t = extractTenseLabel(lower);
    if (t) {
      fields.push(['Tiempo morfológico', t]);
      fields.push(['Aspecto verbal', aspectFromTense(t)]);
    }
    const v = extractVoiceLabel(lower); if (v) fields.push(['Voz', v]);
    const m = extractMoodLabel(lower); if (m) fields.push(['Modo', m]);
  } else if (lower.includes('sustantivo') || lower.includes('artículo')) {
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
    if (code.startsWith('N1')) fields.push(['Declinación', '1.ª declinación']);
    else if (code.startsWith('N2')) fields.push(['Declinación', '2.ª declinación']);
    else if (code.startsWith('N3')) fields.push(['Declinación', '3.ª declinación']);
  } else if (lower.includes('adjetivo')) {
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
    fields.push(['Grado', lower.includes('comparativo') ? 'Comparativo' : lower.includes('superlativo') ? 'Superlativo' : 'Positivo']);
  } else if (lower.includes('pronombre')) {
    fields.push(['Subclase', posLabel]);
    const p = extractPersonLabel(lower); if (p) fields.push(['Persona', p]);
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
  } else {
    fields.push(['Categoría', posLabel]);
    fields.push(['Flexión', 'Palabra invariable']);
  }

  return {
    posLabel,
    sourceLabel,
    morphCode: code,
    fields,
    tegmcSummaryEs: tegmc?.s ? translateTegmcSummaryToSpanish(tegmc.s) : null,
    tegmcDescriptionEn: tegmc?.d || null,
    tegmcDescriptionEs: tegmc?.d ? translateTegmcDescriptionRuleBased(tegmc.d) : null,
    tegmcExampleEn: tegmc?.e || null
  };
}

export function buildWordSyntaxDetail(word, verseWords, macula = null) {
  if (word.corpusSource === 'HEB' || isHebrewMorphCode(word.morphCode)) {
    return buildHebrewSyntaxDetail(word, verseWords);
  }
  const analysis = (word.morphAnalysisEs || '').toLowerCase();
  const maculaRoleLabel = macula ? getMaculaRoleSpanish(macula.role) : '';
  const confirmedName = maculaRoleLabel ? 'MACULA Greek (SBLGNT · CC BY 4.0)' : null;

  const nearbyArticle = verseWords.find(
    (other) => other.position < word.position && word.position - other.position <= 3 &&
      (other.morphAnalysisEs || '').toLowerCase().includes('artículo')
  );
  const nearbyPrep = verseWords.find(
    (other) => other.position < word.position && word.position - other.position <= 3 &&
      ((other.morphAnalysisEs || '').toLowerCase().includes('preposición') || other.morphCode === 'PREP')
  );
  const verbInClause = verseWords.find(
    (w) => (w.morphAnalysisEs || '').toLowerCase().includes('verbo') &&
      !(w.morphAnalysisEs || '').toLowerCase().includes('participio') &&
      !(w.morphAnalysisEs || '').toLowerCase().includes('infinitivo')
  );
  const hasCopulative = verseWords.some(
    (w) => ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι'].includes(w.lemma) ||
      ['ἦν', 'ἐστίν', 'ἐστί', 'εἰσίν', 'ἔσται'].includes(w.greekForm)
  );

  let role = 'Elemento contextual de la cláusula';
  const explanation = [];
  const alternatives = [];

  if (analysis.includes('participio')) {
    role = nearbyArticle ? `Participio sustantivado («el que…») junto a ${nearbyArticle.greekForm}` : 'Participio circunstancial o atributivo';
    explanation.push('Combina valor verbal (tiempo/aspecto y voz) con caso, número y género para concordar con su referente.');
    if (!nearbyArticle) alternatives.push('Circunstancial (temporal, causal, modal o concesivo según el contexto).');
  } else if (analysis.includes('infinitivo')) {
    role = 'Complemento verbal o infinitivo sustantivado';
    explanation.push('Expresa la acción verbal sin persona; puede completar un verbo principal o expresar finalidad.');
  } else if (analysis.includes('verbo')) {
    role = 'Núcleo predicativo de la cláusula';
    explanation.push('Verbo finito que articula la acción o estado de la proposición.');
  } else if (analysis.includes('sustantivo') || analysis.includes('adjetivo') || analysis.includes('pronombre')) {
    if (nearbyPrep && (analysis.includes('genitivo') || analysis.includes('dativo') || analysis.includes('acusativo'))) {
      role = `Término regido por la preposición «${nearbyPrep.greekForm}»`;
      explanation.push(`Forma un sintagma preposicional junto a «${nearbyPrep.greekForm}», precisando lugar, tiempo, medio, causa o relación.`);
      if (!nearbyArticle) explanation.push('Carece de artículo (común tras preposiciones; no lo vuelve automáticamente indefinido).');
    } else if (analysis.includes('nominativo')) {
      if (hasCopulative && !nearbyArticle && verbInClause && word.position < verbInClause.position) {
        role = 'Probable predicado nominal anartro preverbal';
        explanation.push(`Sustantivo nominativo sin artículo colocado antes del verbo copulativo «${verbInClause.greekForm}». En griego suele expresar cualidad, naturaleza o categoría del sujeto.`);
        alternatives.push('Cualitativo (énfasis en la esencia o carácter).');
        alternatives.push('Definido por contexto o indefinido si el discurso lo exigiera.');
      } else if (nearbyArticle) {
        role = `Sujeto o nominal identificado con artículo («${nearbyArticle.greekForm}»)`;
        explanation.push('Su caso nominativo y artículo lo señalan típicamente como el sujeto o tema del que trata la cláusula.');
        alternatives.push('En cláusulas copulativas, el término articulado tiende a ser el sujeto.');
      } else {
        role = 'Nominativo anartro (sujeto, predicado nominal o aposición)';
        explanation.push('Su terminación nominativa indica sujeto o predicado; la falta de artículo no implica automáticamente «un/una».');
      }
    } else if (analysis.includes('acusativo')) {
      role = 'Complemento directo o extensión adverbial';
      explanation.push('Recibe la acción de un verbo transitivo, expresa extensión o actúa como sujeto lógico de un infinitivo.');
    } else if (analysis.includes('genitivo')) {
      role = 'Modificador nominal / complemento en genitivo';
      explanation.push('Limita o relaciona a otro término («de/desde»). Puede ser posesivo, de origen, partitivo, subjetivo o de objeto según el contexto.');
      alternatives.push('Genitivo subjetivo vs genitivo objetivo cuando modifica a sustantivos de acción o sentimiento.');
    } else if (analysis.includes('dativo')) {
      role = 'Complemento indirecto, instrumental o locativo';
      explanation.push('Puede señalar destinatario («a/para»), medio/instrumento («con/por») o esfera/ubicación («en»).');
      alternatives.push('Dativo de interés/destinatario frente a dativo instrumental o causal.');
    } else if (analysis.includes('vocativo')) {
      role = 'Vocativo (apelación directa)';
      explanation.push('Sirve para llamar o interpelar directamente al destinatario dentro del discurso.');
    }
  } else if (analysis.includes('artículo')) {
    role = 'Determinante / sustantivador';
    explanation.push('Concuerda en caso, número y género con el sustantivo siguiente o sustantiva un participio, adjetivo, infinitivo o frase preposicional.');
  } else if (analysis.includes('preposición')) {
    role = 'Cabeza de sintagma preposicional';
    explanation.push('Rige el caso del término que le sigue; el matiz concreto depende de la combinación preposición + caso.');
  } else if (analysis.includes('partícula') || ['δέ', 'γάρ', 'οὖν', 'μέν'].includes(word.lemma)) {
    role = 'Marcador discursivo / conector pospositivo';
    explanation.push('Enlaza esta cláusula con la anterior expresando transición, explicación o contraste; por regla pospositiva no abre la oración.');
  } else {
    explanation.push('Su interpretación sintáctica depende de los términos con los que concuerda o a los que modifica en esta cláusula.');
  }

  if (maculaRoleLabel) role = maculaRoleLabel;

  return {
    confirmedSourceRole: maculaRoleLabel || null,
    confirmedSourceName: confirmedName,
    contextualRole: role,
    contextualExplanation: explanation.join(' ').trim(),
    alternativeReadings: alternatives,
    louwNidaCode: macula?.louwNida || null,
    semanticFrame: macula?.frame || null,
    isContextualInferenceOnly: !maculaRoleLabel
  };
}

export function analyzeVerseSyntax(words, maculaMap = new Map()) {
  if (words.length && (words[0].corpusSource === 'HEB' || isHebrewMorphCode(words[0].morphCode))) {
    return analyzeHebrewVerseSyntax(words);
  }
  if (!words.length) {
    return { hasMaculaData: false, clauseSummary: 'Sin palabras cargadas en este versículo.', items: [], wordRoleTags: {} };
  }

  let hasMacula = false;
  const roleTags = {};
  for (const w of words) {
    const m = maculaMap.get(w.id);
    const mRole = m ? getMaculaRoleSpanish(m.role) : '';
    if (mRole) {
      hasMacula = true;
      roleTags[w.id] = mRole.split(' (MACULA)')[0];
    } else {
      const det = buildWordSyntaxDetail(w, words, null);
      roleTags[w.id] = det.contextualRole.split(' (')[0].slice(0, 32);
    }
  }

  const verbs = words.filter((w) => {
    const a = (w.morphAnalysisEs || '').toLowerCase();
    return a.includes('verbo') && !a.includes('participio') && !a.includes('infinitivo');
  });
  const participles = words.filter((w) => (w.morphAnalysisEs || '').toLowerCase().includes('participio'));
  const infinitives = words.filter((w) => (w.morphAnalysisEs || '').toLowerCase().includes('infinitivo'));
  const preps = words.filter((w) => (w.morphAnalysisEs || '').toLowerCase().includes('preposición') || w.morphCode === 'PREP');
  const postpositives = words.filter((w) => ['δέ', 'γάρ', 'οὖν', 'μέν'].includes(w.lemma));

  const partsSummary = [`${words.length} palabras: ${verbs.length} verbo(s) finito(s)`];
  if (participles.length) partsSummary.push(`, ${participles.length} participio(s)`);
  if (infinitives.length) partsSummary.push(`, ${infinitives.length} infinitivo(s)`);
  if (preps.length) partsSummary.push(`, ${preps.length} preposición(es)`);
  partsSummary.push('.');
  partsSummary.push(
    hasMacula
      ? ' Incluye anotaciones sintácticas verificadas de MACULA Greek (SBLGNT).'
      : ' Relaciones marcadas por inferencia morfológica contextual.'
  );

  const items = [];
  const hasCopulative = words.some(
    (w) => ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι'].includes(w.lemma) ||
      ['ἦν', 'ἐστίν', 'ἐστί', 'εἰσίν', 'ἔσται'].includes(w.greekForm)
  );
  const anarthrousNouns = words.filter((w) => {
    const isNoun = (w.morphAnalysisEs || '').toLowerCase().includes('sustantivo');
    const hasArtBefore = words.some(
      (prev) => prev.position < w.position && w.position - prev.position <= 2 &&
        (prev.morphAnalysisEs || '').toLowerCase().includes('artículo')
    );
    return isNoun && !hasArtBefore;
  });

  if (hasCopulative && anarthrousNouns.length) {
    const noun = anarthrousNouns[0];
    const mac = maculaMap.get(noun.id);
    const macRole = mac ? getMaculaRoleSpanish(mac.role) : '';
    items.push({
      title: 'Sustantivo sin artículo (anartro) con verbo copulativo',
      description:
        `«${noun.greekForm}» (${noun.morphAnalysisEs}) aparece sin artículo junto a un verbo copulativo. ` +
        (macRole ? `Dato MACULA: ${macRole}. ` : '') +
        'En griego, la ausencia de artículo no equivale automáticamente a «un/una»: con frecuencia enfoca la cualidad o naturaleza (predicado cualitativo), aunque el contexto puede admitir lectura definida o indefinida.',
      greekSnippet: noun.greekForm,
      isConfirmedSource: Boolean(macRole),
      ruleId: 'sustantivo_anartro',
      parallelRefs: [
        { label: 'Juan 1:1', bookId: 'nt_jhn', chapterKey: '1', verseKey: '1' },
        { label: '1 Juan 4:8', bookId: 'nt_1jn', chapterKey: '4', verseKey: '8' },
        { label: 'Juan 4:24', bookId: 'nt_jhn', chapterKey: '4', verseKey: '24' }
      ]
    });
  }

  const nominatives = words.filter((w) => {
    const a = (w.morphAnalysisEs || '').toLowerCase();
    return a.includes('nominativo') && !a.includes('artículo');
  });
  const accusatives = words.filter((w) => {
    const a = (w.morphAnalysisEs || '').toLowerCase();
    return a.includes('acusativo') && !a.includes('artículo');
  });
  if (nominatives.length && accusatives.length) {
    const subj = nominatives[0];
    const obj = accusatives[0];
    items.push({
      title: 'Identificación por casos: nominativo y acusativo',
      description: `Inferencia contextual: «${subj.greekForm}» está en nominativo (candidato a sujeto/predicado) y «${obj.greekForm}» en acusativo (candidato a objeto directo o término preposicional). El caso morfológico —no el orden— marca la función.`,
      greekSnippet: `${subj.greekForm} … ${obj.greekForm}`,
      isConfirmedSource: Boolean(maculaMap.get(subj.id)?.role || maculaMap.get(obj.id)?.role),
      ruleId: 'caso_nominativo',
      parallelRefs: [
        { label: 'Génesis 1:1', bookId: 'lxx_gen', chapterKey: '1', verseKey: '1' },
        { label: 'Juan 3:16', bookId: 'nt_jhn', chapterKey: '3', verseKey: '16' }
      ]
    });
  }

  if (verbs.length) {
    const v = verbs[0];
    const vl = (v.morphAnalysisEs || '').toLowerCase();
    let aspectDesc = `El verbo «${v.greekForm}» (${v.morphAnalysisEs}) actúa como núcleo predicativo de la cláusula.`;
    if (vl.includes('aoristo')) aspectDesc = `El verbo «${v.greekForm}» presenta aspecto perfectivo/global (aoristo): muestra la acción como un evento completo sin detallar su duración interna (no implica por sí mismo instante breve).`;
    else if (vl.includes('imperfecto')) aspectDesc = `El verbo «${v.greekForm}» está en imperfecto (aspecto imperfectivo pasado): describe un proceso en curso, habitual o escenario de fondo.`;
    else if (vl.includes('presente')) aspectDesc = `El verbo «${v.greekForm}» usa tema de presente (aspecto imperfectivo): el contexto decide si es acción en desarrollo, verdad habitual o presente histórico.`;
    else if (vl.includes('perfecto')) aspectDesc = `El verbo «${v.greekForm}» está en perfecto (aspecto estativo): resalta el estado resultante vigente.`;

    items.push({
      title: 'Verbo núcleo y aspecto verbal',
      description: aspectDesc,
      greekSnippet: v.greekForm,
      isConfirmedSource: true,
      ruleId: 'aspecto_verbal_intro',
      parallelRefs: [
        { label: 'Génesis 1:3', bookId: 'lxx_gen', chapterKey: '1', verseKey: '3' },
        { label: 'Génesis 1:2', bookId: 'lxx_gen', chapterKey: '1', verseKey: '2' }
      ]
    });
  }

  if (participles.length) {
    const p = participles[0];
    items.push({
      title: 'Participio en la cláusula',
      description: `«${p.greekForm}» (${p.lemma}) es un participio: combina tiempo/voz con caso, número y género. Si lleva artículo suele sustantivarse («el que…»); sin artículo modifica circunstancialmente al verbo.`,
      greekSnippet: p.greekForm,
      isConfirmedSource: true,
      ruleId: 'participio_usos',
      parallelRefs: [
        { label: 'Mateo 28:19', bookId: 'nt_mat', chapterKey: '28', verseKey: '19' },
        { label: 'Romanos 5:1', bookId: 'nt_rom', chapterKey: '5', verseKey: '1' }
      ]
    });
  } else if (infinitives.length) {
    const inf = infinitives[0];
    items.push({
      title: 'Construcción con infinitivo',
      description: `«${inf.greekForm}» (${inf.lemma}) es un infinitivo invariable (sustantivo verbal). Puede completar un verbo principal, ir sustantivado con τό o expresar finalidad.`,
      greekSnippet: inf.greekForm,
      isConfirmedSource: true,
      ruleId: 'infinitivo_usos',
      parallelRefs: [{ label: 'Filipenses 2:6', bookId: 'nt_php', chapterKey: '2', verseKey: '6' }]
    });
  }

  if (postpositives.length) {
    const pp = postpositives[0];
    items.push({
      title: `Partícula pospositiva («${pp.greekForm}»)`,
      description: `«${pp.greekForm}» aparece en segunda posición dentro de su cláusula porque es una partícula pospositiva, aunque en español se traduzca al principio del enunciado.`,
      greekSnippet: pp.greekForm,
      isConfirmedSource: true,
      ruleId: 'particulas_pospositivas',
      parallelRefs: [{ label: 'Efesios 2:8', bookId: 'nt_eph', chapterKey: '2', verseKey: '8' }]
    });
  } else if (preps.length) {
    const pr = preps[0];
    items.push({
      title: `Sintagma preposicional («${pr.greekForm}»)`,
      description: `La preposición «${pr.greekForm}» rige un caso concreto en el término siguiente; su matiz espacial, temporal o causal depende de la combinación preposición + caso.`,
      greekSnippet: pr.greekForm,
      isConfirmedSource: true,
      ruleId: 'preposiciones_regimen',
      parallelRefs: [{ label: 'Efesios 2:8', bookId: 'nt_eph', chapterKey: '2', verseKey: '8' }]
    });
  }

  return {
    hasMaculaData: hasMacula,
    clauseSummary: partsSummary.join(''),
    items,
    wordRoleTags: roleTags
  };
}

export function recommendRulesForWord(word, verseWords) {
  const analysis = (word.morphAnalysisEs || '').toLowerCase();
  const code = (word.morphCode || '').toUpperCase();
  const rec = new Set();

  if (analysis.includes('artículo')) {
    rec.add('articulo_determinado');
  } else if (analysis.includes('sustantivo')) {
    const hasArtBefore = verseWords.some(
      (it) => it.position < word.position && word.position - it.position <= 3 &&
        (it.morphAnalysisEs || '').toLowerCase().includes('artículo')
    );
    if (!hasArtBefore) rec.add('sustantivo_anartro');
    if (analysis.includes('nominativo')) rec.add('caso_nominativo');
    else if (analysis.includes('genitivo')) rec.add('caso_genitivo');
    else if (analysis.includes('dativo')) rec.add('caso_dativo');
    else if (analysis.includes('acusativo')) rec.add('caso_acusativo');
    else if (analysis.includes('vocativo')) rec.add('caso_vocativo');

    if (code.startsWith('N1')) rec.add('primera_declinacion');
    else if (code.startsWith('N2')) rec.add('segunda_declinacion');
    else if (code.startsWith('N3')) rec.add('tercera_declinacion');
    else if (code === 'N' || code.endsWith('-PRI')) rec.add('sustantivos_indeclinables');
  } else if (analysis.includes('participio')) {
    rec.add('participio_usos');
  } else if (analysis.includes('infinitivo')) {
    rec.add('infinitivo_usos');
  } else if (analysis.includes('verbo')) {
    rec.add('aspecto_verbal_intro');
    if (analysis.includes('aoristo')) rec.add('tiempo_aoristo');
    else if (analysis.includes('imperfecto')) rec.add('tiempo_imperfecto');
    else if (analysis.includes('presente')) rec.add('tiempo_presente');
    else if (analysis.includes('perfecto')) rec.add('tiempo_perfecto_pluscuam');
    else if (analysis.includes('futuro')) rec.add('tiempo_futuro');
    if (analysis.includes('subjuntivo') || analysis.includes('imperativo') || analysis.includes('optativo')) rec.add('modos_verbales');
    if (analysis.includes('media') || analysis.includes('pasiva') || analysis.includes('deponente')) rec.add('voces_verbales');
    if (code.startsWith('V2') || code.startsWith('V3') || code.startsWith('V4')) rec.add('verbos_contractos');
    if (/^V[56789]/.test(code) || ['εἰμί', 'δίδωμι', 'τίθημι', 'ἵστημι'].includes(word.lemma)) rec.add('verbos_en_mi_irregulares');
  } else if (analysis.includes('adjetivo')) {
    rec.add('adjetivos_funciones');
    if (analysis.includes('comparativo') || analysis.includes('superlativo') || code.startsWith('A1B')) rec.add('adjetivos_comparacion_2term');
  } else if (analysis.includes('pronombre')) {
    if (analysis.includes('relativo') || analysis.includes('demostrativo') || analysis.includes('interrogativo') || analysis.includes('indefinido')) {
      rec.add('pronombres_demostrativos_relativos');
    } else {
      rec.add('pronombres_personales_reflexivos');
    }
  } else if (analysis.includes('preposición') || code === 'PREP') {
    rec.add('preposiciones_regimen');
  } else if (analysis.includes('partícula') || ['δέ', 'γάρ', 'οὖν', 'μέν'].includes(word.lemma)) {
    rec.add('particulas_pospositivas');
  } else if (analysis.includes('conjunción') || code === 'CONJ') {
    rec.add('conjunciones_subordinacion');
  } else if (analysis.includes('adverbio') || code === 'ADV') {
    rec.add('adverbios_negaciones');
  }

  if (rec.size === 0) rec.add('orden_palabras_prominencia');
  return [...rec];
}
