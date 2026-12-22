/**
 * Selector dinámico y anti-repetitivo de la Biblioteca Maestra de Explicaciones
 * Lingüísticas (276 entradas).
 *
 * Principios obligatorios:
 * - Solo selecciona explicaciones respaldadas por datos reales del análisis.
 * - Nunca vuelca todas las entradas disponibles en un versículo.
 * - Evita repetir explicaciones ya mostradas entre versículo, cláusula y palabra.
 * - Organiza la profundidad en 3 niveles: 1 (Breve), 2 (Detallada), 3 (Contextual).
 * - Sustituye variables dinámicas con datos reales; nunca deja [VARIABLES] literales.
 * - No expone fórmulas, puntuaciones, pesos ni cálculos internos.
 * - No introduce sesgos doctrinales ni afirmaciones no justificadas.
 */

import {
  getExplanationEntry,
  resolveTemplatePlaceholders,
  detectGlossaryTerms
} from './explanation-library.js';
import { HYPOTHESIS_STATUS } from './constants.js';

const MAX_VERSE_ENTRIES_BY_LEVEL = Object.freeze({
  1: 5,
  2: 10,
  3: 14
});

const MAX_WARNINGS_PER_VERSE = 3;

function stripGreekDiacritics(str = '') {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function normHeb(str = '') {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0591-\u05c7]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function pickBriefText(entry) {
  if (!entry || !entry.paragraphs?.length) return '';
  return entry.paragraphs[0];
}

function pickDetailedText(entry) {
  if (!entry || !entry.paragraphs?.length) return '';
  return entry.paragraphs.slice(0, 3).join(' ');
}

function pickFullText(entry) {
  if (!entry || !entry.paragraphs?.length) return '';
  return entry.paragraphs.join(' ');
}

export function formatEntryForDepth(entry, depth = 1, values = null) {
  if (!entry) return null;
  const resolvedParas = values
    ? resolveTemplatePlaceholders(entry.paragraphs, values)
    : entry.paragraphs;
  if (!resolvedParas.length) return null;

  const brief = resolvedParas[0];
  const detailed = resolvedParas.slice(0, 3).join(' ');
  const contextual = resolvedParas.join(' ');
  const text = depth === 1 ? brief : (depth === 2 ? detailed : contextual);

  return {
    id: entry.id,
    part: entry.part,
    category: entry.category,
    language: entry.language,
    title: entry.title,
    depth,
    brief,
    detailed,
    contextual,
    text,
    hasMoreDetail: resolvedParas.length > 1
  };
}

function describeAspectGreek(tok) {
  const t = String(tok?.tense || '').toLowerCase();
  if (t.includes('aorist')) return 'perfectiva (presenta la situación de manera global, sin describir sus fases internas)';
  if (t.includes('presente') || t.includes('imperfect')) return 'imperfectiva (presenta la situación en desarrollo, habitual o vigente según el contexto)';
  if (t.includes('perfect') || t.includes('pluscuam')) return 'estativa o de relevancia resultante (su matiz depende del verbo y del contexto)';
  if (t.includes('futur')) return 'posterior desde la perspectiva del discurso';
  return '';
}

function describePosEs(tok) {
  const map = {
    noun: 'sustantivo',
    verb: 'verbo',
    participle: 'participio',
    infinitive: 'infinitivo',
    adjective: 'adjetivo',
    article: 'artículo',
    pronoun: 'pronombre',
    preposition: 'preposición',
    conjunction: 'conjunción',
    adverb: 'adverbio',
    particle: 'partícula',
    interjection: 'interjección'
  };
  return map[tok?.pos] || tok?.pos || '';
}

function findRelatedWordLabel(tok, report) {
  if (!tok || !report) return '';
  const deps = tok.dependencies || [];
  if (deps.length) {
    const dep = deps[0];
    if (dep.headId && dep.headId !== tok.id && dep.headText) return `«${dep.headText}»`;
    if (dep.dependentId && dep.dependentId !== tok.id && dep.dependentText) return `«${dep.dependentText}»`;
  }
  const allDeps = report.dependencies || [];
  const incoming = allDeps.find((d) => d.headId === tok.id && d.dependentText);
  if (incoming) return `«${incoming.dependentText}»`;
  const outgoing = allDeps.find((d) => d.dependentId === tok.id && d.headText);
  if (outgoing) return `«${outgoing.headText}»`;
  return '';
}

function findRoleForToken(tok, report) {
  if (!tok || !report) return '';
  const dep = (tok.dependencies || []).find((d) => d.dependentId === tok.id && d.relation);
  if (dep?.relation) return dep.relation;
  for (const ca of report.clauseAnalyses || []) {
    if (ca.root?.id === tok.id && ca.root.role) return ca.root.role;
    const ch = (ca.children || []).find((c) => c.id === tok.id && c.role);
    if (ch?.role) return ch.role;
  }
  return '';
}

function buildResultStatusEntry(report) {
  const groups = report?.hypothesisGroups || [];
  const missing = report?.missingDataNotices || [];
  const tokens = report?.wordAnalyses || [];

  const hasIncompleteMorph = tokens.some((t) => !t.morphCode || String(t.morphAnalysisEs || '').toLowerCase().includes('no especificado'));
  if (hasIncompleteMorph && !groups.length) return getExplanationEntry(270);

  if (groups.some((g) => g.hasTie)) {
    const hasMorphAmb = tokens.some((t) => t.hasVoiceSyncretism || t.isVoiceAmbiguous || (t.alternatives || []).length > 0);
    if (hasMorphAmb) return getExplanationEntry(274);
    const hasSemAmb = groups.some((g) => /preposici|acepci|sentido|cualitativ|indefinid|matiz/i.test(g.topic || ''));
    return getExplanationEntry(hasSemAmb ? 276 : 275);
  }

  if (groups.some((g) => g.activeCount >= 2)) {
    return getExplanationEntry(268);
  }

  if (missing.length > 0) {
    return getExplanationEntry(269);
  }

  if (groups.some((g) => g.bestSupportedLabel)) {
    return getExplanationEntry(267);
  }

  return getExplanationEntry(266);
}

/**
 * Recolecta IDs de entradas pertinentes a partir de la evidencia real del versículo.
 * Devuelve objetos { id, priority, reason } sin duplicados.
 */
function collectRelevantEntryCandidates(report) {
  const candidates = [];
  const added = new Set();
  const add = (id, priority, reason) => {
    if (!id || added.has(id)) return;
    if (!getExplanationEntry(id)) return;
    added.add(id);
    candidates.push({ id, priority, reason });
  };

  const isHeb = report?.language === 'hebrew';
  const tokens = report?.wordAnalyses || [];
  const consts = report?.constructions || [];
  const corr = report?.correlativePairs || [];
  const groups = report?.hypothesisGroups || [];
  const clauses = report?.clauses || [];
  const missing = report?.missingDataNotices || [];

  const constText = consts.map((c) => `${c.id || ''} ${c.type || ''} ${c.title || ''} ${c.summary || ''}`).join(' ').toLowerCase();
  const groupText = groups.map((g) => `${g.topic || ''}`).join(' ').toLowerCase();

  if (!isHeb) {
    // --- Griego koiné ---
    const lemmasPlain = new Set(tokens.map((t) => stripGreekDiacritics(t.lemma || t.original || '')));
    const originalPlain = tokens.map((t) => stripGreekDiacritics(t.original || ''));

    // Especializadas de alto valor
    if (lemmasPlain.has('θεοτης') || lemmasPlain.has('θειοτης') || originalPlain.some((o) => o.includes('θεοτη') || o.includes('θειοτη'))) {
      add(120, 100, 'Presencia léxica de θεότης / θειότης');
    }

    if (constText.includes('artinf') || constText.includes('infinitivo articular') || /εἰς\s+τ[ὸο]\s+/.test(report?.originalText || '')) {
      add(57, 98, 'Construcción εἰς τὸ + infinitivo');
      add(56, 82, 'Infinitivo articular presente');
    }

    if (corr.some((p) => p.type === 'TE_KAI')) add(83, 96, 'Correlativa τε … καί');
    if (corr.some((p) => p.type === 'MEN_DE')) add(84, 96, 'Correlativa μέν … δέ');
    if (corr.some((p) => p.type === 'OU_ALLA')) add(85, 92, 'Construcción οὐ … ἀλλά');
    if (corr.some((p) => p.type === 'OU_MONON_ALLA_KAI')) add(86, 92, 'Construcción οὐ μόνον … ἀλλὰ καί');

    // Neutro plural + verbo singular
    const hasNeuterPlural = tokens.some((t) => String(t.gender || '').toLowerCase().includes('neutr') && String(t.number || '').toLowerCase().includes('plural'));
    const has3sgVerb = tokens.some((t) => t.isFiniteVerb && String(t.person || '').includes('3') && String(t.number || '').toLowerCase().includes('singular'));
    if ((hasNeuterPlural && has3sgVerb) || constText.includes('neutro plural')) {
      add(43, 95, 'Sujeto neutro plural con verbo en 3.ª persona singular');
    }

    // Predicado nominal anartro / Colwell / artículo único
    if (constText.includes('colwell') || constText.includes('anartro') || constText.includes('predicado nominal')) {
      add(113, 94, 'Predicado nominal sin artículo');
      add(114, 86, 'Posición preverbal del predicado nominal');
      add(115, 84, 'Posible valor cualitativo del sustantivo');
    }
    if (constText.includes('granville') || constText.includes('artículo único') || constText.includes('articulo unico')) {
      add(118, 95, 'Construcción coordinada con artículo único');
    }
    if (constText.includes('doble negaci') || groupText.includes('negaci')) {
      add(121, 88, 'Alcance de negación en la cláusula');
    }

    // Voz M/P coincidente
    if (tokens.some((t) => t.hasVoiceSyncretism || t.isVoiceAmbiguous)) {
      add(41, 93, 'Forma verbal con terminación media/pasiva coincidente');
    }

    // Participios presentes
    const participles = tokens.filter((t) => t.pos === 'participle');
    if (participles.length) {
      add(44, 80, 'Participio griego en el versículo');
      if (groupText.includes('temporal')) add(48, 83, 'Alternativa de participio temporal');
      if (groupText.includes('causal')) add(49, 83, 'Alternativa de participio causal');
      if (groupText.includes('concesiv')) add(50, 83, 'Alternativa de participio concesivo');
      if (groupText.includes('instrumental')) add(51, 83, 'Alternativa de participio instrumental');
      if (groupText.includes('atributiv')) add(45, 79, 'Participio atributivo');
      if (groupText.includes('sustantiv')) add(46, 79, 'Participio sustantivado');
      if (groupText.includes('circunstancial')) add(47, 78, 'Participio circunstancial');
      if (participles.length >= 2) add(53, 74, 'Relación temporal y aspectual del participio');
    }

    // Infinitivos (si no se añadió ya #57)
    const infinitives = tokens.filter((t) => t.pos === 'infinitive');
    if (infinitives.length) {
      add(55, 77, 'Infinitivo griego presente');
      if (groupText.includes('final')) add(58, 81, 'Alternativa de infinitivo final');
      if (groupText.includes('consecutiv')) add(59, 81, 'Alternativa de infinitivo consecutivo');
      if (groupText.includes('complementari')) add(60, 76, 'Infinitivo complementario');
    }

    // Preposiciones realmente presentes
    const prepMap = [
      ['απο', 64], ['εκ', 65], ['εξ', 65], ['εις', 66], ['εν', 67],
      ['δια', 68], ['προς', 69], ['υπο', 70], ['συν', 71], ['μετα', 72],
      ['κατα', 73], ['επι', 74]
    ];
    let matchedPreps = 0;
    const trioMatched = new Set();
    for (const tok of tokens) {
      if (tok.pos !== 'preposition') continue;
      const p = stripGreekDiacritics(tok.lemma || tok.original || '');
      for (const [key, entryId] of prepMap) {
        if (p === key) {
          add(entryId, 82 - matchedPreps, `Preposición «${tok.original}»`);
          matchedPreps++;
          if (key === 'δια' || key === 'εν' || key === 'εις') trioMatched.add(key);
        }
      }
    }
    if (trioMatched.size >= 2) {
      add(75, 89, 'Coocurrencia de διά, ἐν o εἰς (causa, medio y resultado)');
    } else if (matchedPreps >= 1) {
      add(63, 70, 'Función general de las preposiciones griegas');
    }

    // Casos clave y morfología presente
    const cases = new Set(tokens.map((t) => String(t.case || '').toLowerCase()).filter(Boolean));
    if (cases.has('dativo') && (groupText.includes('dativo') || tokens.some((t) => String(t.case || '').toLowerCase() === 'dativo' && t.pos === 'noun'))) {
      add(11, 76, 'Presencia de caso dativo con múltiples funciones posibles');
    }
    if (cases.has('genitivo')) add(10, 62, 'Presencia de caso genitivo');
    if (cases.has('nominativo') && constText.includes('predicado')) add(9, 64, 'Nominativo en construcción predicativa');
    if (cases.has('vocativo')) add(13, 66, 'Presencia de caso vocativo');

    // Modos y tiempos verbales destacados
    if (tokens.some((t) => String(t.mood || '').toLowerCase().includes('imperativ'))) add(37, 78, 'Verbo en modo imperativo');
    if (tokens.some((t) => String(t.mood || '').toLowerCase().includes('subjuntiv'))) add(35, 72, 'Verbo en modo subjuntivo');
    if (tokens.some((t) => String(t.tense || '').toLowerCase().includes('perfect'))) add(33, 73, 'Verbo en tiempo perfecto');
    if (tokens.some((t) => String(t.tense || '').toLowerCase().includes('aorist'))) add(31, 68, 'Verbo en tiempo aoristo');
    if (tokens.some((t) => String(t.tense || '').toLowerCase().includes('imperfect'))) add(32, 67, 'Verbo en tiempo imperfecto');

    // Pronombres relativos / cláusulas
    if (tokens.some((t) => String(t.pronounType || '').toLowerCase().includes('relativ'))) {
      add(26, 75, 'Pronombre relativo presente');
      add(88, 73, 'Cláusula relativa presente');
    }
    if (clauses.length >= 2) add(100, 65, 'Estructura con múltiples cláusulas');
    if (clauses.some((c) => /relativ|subordin|final|causal|consecut|condic|conces|tempor/i.test(c.type || ''))) {
      add(87, 63, 'Cláusula subordinada presente');
    }
    if (constText.includes('aposici')) add(81, 74, 'Posible aposición');

    // Advertencias focalizadas (máximo 3 por versículo)
    const warnings = [];
    if (constText.includes('colwell') || constText.includes('anartro')) warnings.push(217);
    if (tokens.some((t) => t.hasVoiceSyncretism || t.isVoiceAmbiguous)) warnings.push(219);
    if (participles.length) warnings.push(220);
    if (infinitives.length) warnings.push(221);
    if (matchedPreps > 0) warnings.push(222);
    if (cases.has('dativo')) warnings.push(216);
    if (tokens.some((t) => t.isFiniteVerb)) warnings.push(218);
    if (groups.some((g) => /θε|θει|crist|dios|esp[ií]rit/i.test(g.topic || ''))) warnings.push(226);
    for (const wId of warnings.slice(0, MAX_WARNINGS_PER_VERSE)) {
      add(wId, 40, 'Advertencia lingüística pertinente');
    }
  } else {
    // --- Hebreo bíblico ---
    const binyanim = new Set(tokens.map((t) => String(t.binyan || '').toLowerCase()).filter(Boolean));
    const conjs = new Set(tokens.map((t) => String(t.conjugation || '').toLowerCase()).filter(Boolean));
    const states = new Set(tokens.map((t) => String(t.state || '').toLowerCase()).filter(Boolean));

    if (report?.observations?.hebrewParallelismDetected || constText.includes('paralelism')) {
      add(172, 96, 'Indicios de paralelismo poético hebreo');
    }
    if (constText.includes('construct') || states.has('constructo') || states.has('construct')) {
      add(136, 94, 'Sustantivo en estado constructo');
      add(137, 92, 'Cadena constructa hebrea');
      add(171, 80, 'Construcciones de posesión/relación');
    }
    if (constText.includes('infinitivo absoluto') || [...conjs].some((c) => c.includes('absolut'))) {
      add(158, 95, 'Infinitivo absoluto hebreo');
    }
    if ([...conjs].some((c) => c.includes('construct'))) {
      add(159, 86, 'Infinitivo constructo hebreo');
    }
    if (tokens.some((t) => t.isElohimLikePlural) || constText.includes('elohim') || constText.includes('plural morfológico')) {
      add(134, 93, 'Concordancia de género/número en hebreo');
      add(166, 89, 'Concordancia verbal hebrea');
    }
    if (tokens.some((t) => t.original?.includes('\u05BE'))) {
      add(132, 78, 'Uso de maqaf en el texto original');
    }
    if (tokens.some((t) => t.isInseparablePrefix && t.prefixKind)) {
      add(140, 84, 'Preposición inseparable hebrea');
    }
    if (tokens.some((t) => t.suffixPronoun)) {
      add(139, 82, 'Pronombre sufijado hebreo');
    }
    if (tokens.some((t) => normHeb(t.original).startsWith('ו') && (t.pos === 'conjunction' || t.prefixKind === 'waw'))) {
      add(141, 76, 'Conjunción waw');
    }
    if (tokens.some((t) => t.rootProfile?.isTriliteral)) {
      add(126, 80, 'Raíz hebrea trilítera');
    }
    if (tokens.some((t) => t.rootProfile?.weakClass && t.rootProfile.weakClass !== 'strong')) {
      add(162, 79, 'Verbo con consonante radical débil');
    }

    // Binyanim presentes
    if (binyanim.has('qal')) add(144, 75, 'Verbo en binyan Qal');
    if (binyanim.has('nifal') || binyanim.has('niphal')) add(145, 81, 'Verbo en binyan Nifal');
    if (binyanim.has('piel')) add(146, 81, 'Verbo en binyan Piel');
    if (binyanim.has('pual')) add(147, 81, 'Verbo en binyan Pual');
    if (binyanim.has('hifil') || binyanim.has('hiphil')) add(148, 82, 'Verbo en binyan Hifil');
    if (binyanim.has('hofal') || binyanim.has('hophal')) add(149, 81, 'Verbo en binyan Hofal');
    if (binyanim.has('hitpael') || binyanim.has('hithpael')) add(150, 82, 'Verbo en binyan Hitpael');

    // Conjugaciones presentes
    if ([...conjs].some((c) => c.includes('wayyiqtol'))) add(153, 85, 'Construcción narrativa wayyiqtol');
    if ([...conjs].some((c) => c.includes('weqatal'))) add(154, 85, 'Construcción secuencial weqatal');
    if ([...conjs].some((c) => c.includes('perfect') || c.includes('qatal'))) add(151, 74, 'Perfecto hebreo (Qatal)');
    if ([...conjs].some((c) => c.includes('imperfect') || c.includes('yiqtol'))) add(152, 74, 'Imperfecto hebreo (Yiqtol)');
    if ([...conjs].some((c) => c.includes('imperativ'))) add(157, 77, 'Imperativo hebreo');
    if ([...conjs].some((c) => c.includes('particip'))) add(160, 77, 'Participio hebreo');

    if (clauses.some((c) => !c.mainVerbId)) {
      add(169, 84, 'Oración nominal sin verbo copulativo expreso');
    }
    if (clauses.some((c) => c.mainVerbId)) {
      add(167, 68, 'Orden de palabras hebreo');
    }

    // Advertencias focalizadas hebreas
    const hebWarnings = [];
    if (tokens.some((t) => t.rootProfile?.isTriliteral)) hebWarnings.push(223);
    if (binyanim.size > 0) hebWarnings.push(224);
    hebWarnings.push(225);
    for (const wId of hebWarnings.slice(0, MAX_WARNINGS_PER_VERSE)) {
      add(wId, 40, 'Advertencia lingüística pertinente');
    }
  }

  // Explicaciones transversales basadas en incertidumbre o datos faltantes
  if (groups.some((g) => g.hasTie)) {
    add(211, 88, 'Ambigüedad real abierta');
    add(213, 60, 'Diferencia entre empate técnico y empate lingüístico');
  } else if (groups.some((g) => g.activeCount >= 2)) {
    add(193, 72, 'Comparación de interpretaciones alternativas');
  }
  if (missing.length > 0) {
    add(214, 79, 'Información insuficiente en el corpus local');
  }

  // Si es un versículo muy sencillo sin construcciones especiales, incluir #1 o #2
  if (candidates.filter((c) => c.priority >= 60).length === 0) {
    add(2, 50, 'Relación entre morfología, sintaxis y semántica');
  }

  return candidates.sort((a, b) => b.priority - a.priority || a.id - b.id);
}

function buildDynamicConclusion(report, refLabel = '') {
  const isHeb = report?.language === 'hebrew';
  const tokens = report?.wordAnalyses || [];
  const clauses = report?.clauses || [];
  const groups = report?.hypothesisGroups || [];
  const consts = report?.constructions || [];
  const missing = report?.missingDataNotices || [];

  const target = refLabel || (consts[0]?.title) || (isHeb ? 'este versículo en hebreo bíblico' : 'este versículo en griego koiné');
  const mainClause = clauses[0] || null;
  const mainVerb = mainClause?.mainVerbId
    ? tokens.find((t) => t.id === mainClause.mainVerbId)
    : null;

  const grammatical = mainVerb
    ? (isHeb
        ? `el verbo principal es «${mainVerb.original}» (${mainVerb.glossEs || 'sin glosa'}${mainVerb.binyan ? `, ${mainVerb.binyan}` : ''})`
        : `el verbo principal es «${mainVerb.original}» (${mainVerb.glossEs || 'sin glosa'}${mainVerb.mood ? `, ${mainVerb.mood}` : ''})`)
    : (isHeb
        ? 'la cláusula principal funciona como oración nominal sin verbo copulativo expreso'
        : 'la estructura principal carece de verbo conjugado explícito o se organiza de forma nominal');

  const syntactic = clauses.length === 1
    ? (consts.length
        ? `el versículo forma una sola cláusula con la construcción «${consts[0].title}»`
        : 'el versículo constituye una sola cláusula principal')
    : `el versículo se divide en ${clauses.length} cláusulas conectadas${consts.length ? `, incluyendo «${consts[0].title}»` : ''}`;

  const topGroup = groups.find((g) => !g.hasTie && g.bestSupportedLabel) || null;
  const semantic = topGroup
    ? `la lectura «${topGroup.bestSupportedLabel}» en el tema «${topGroup.topic}»`
    : (groups.some((g) => g.hasTie)
        ? 'mantener abiertas las alternativas compatibles hasta contrastarlas con el contexto amplio'
        : 'seguir la relación directa entre los constituyentes de cada cláusula');

  const pending = groups.some((g) => g.hasTie)
    ? `resolver la alternancia en «${groups.find((g) => g.hasTie).topic}» mediante el contexto amplio del pasaje`
    : (missing.length
        ? missing[0].whatCannotBeDetermined
        : (groups.some((g) => g.activeCount >= 2)
            ? 'valorar los matices de las alternativas gramaticalmente compatibles dentro del argumento del pasaje'
            : 'contrastar la glosa literal con el uso del autor en el contexto mayor'));

  const tpl265 = getExplanationEntry(265);
  const values = {
    PALABRA_O_CONSTRUCCIÓN: target,
    CONCLUSIÓN_GRAMATICAL: grammatical,
    CONCLUSIÓN_SINTÁCTICA: syntactic,
    CONCLUSIÓN_SEMÁNTICA: semantic,
    TRADUCCIÓN: '', // No imponer una traducción completa fabricada
    JUSTIFICACIÓN: '',
    CUESTIÓN_PENDIENTE: pending
  };
  const resolved = tpl265 ? resolveTemplatePlaceholders(tpl265.paragraphs, values) : [];
  return resolved.join(' ');
}

function buildDynamicAmbiguityNote(group) {
  if (!group || (group.hypotheses || []).length < 2) return '';
  const active = group.hypotheses.filter((h) => h.status !== HYPOTHESIS_STATUS.DISCARDED);
  if (active.length < 2) return '';
  const [a, b] = active;
  const evA = a.favorableEvidence?.[0]?.label || 'compatibilidad morfológica y sintáctica';
  const evB = b.favorableEvidence?.[0]?.label || 'compatibilidad morfológica y sintáctica';
  const tpl260 = getExplanationEntry(260);
  if (!tpl260) return '';
  const resolved = resolveTemplatePlaceholders(tpl260.paragraphs, {
    HIPÓTESIS_A: a.label,
    EVIDENCIA_A: evA,
    HIPÓTESIS_B: b.label,
    EVIDENCIA_B: evB,
    DIFERENCIA: a.translationImpact && b.translationImpact
      ? `el matiz de traducción («${a.translationImpact}» frente a «${b.translationImpact}»)`
      : `la función asignada dentro de «${group.topic}»`,
    RESULTADO: group.hasTie
      ? 'conservar ambas opciones abiertas sin forzar una sola'
      : (group.bestSupportedLabel ? `«${group.bestSupportedLabel}»` : 'la lectura con mayor respaldo contextual'),
    LIMITACIÓN: group.ambiguityNote || 'el alcance contextual fuera de este versículo aislado'
  });
  return resolved.join(' ');
}

/**
 * Selecciona y arma el paquete de explicaciones de la Biblioteca Maestra
 * para un versículo completo (UIResult o LinguisticResult).
 */
export function selectVerseLibraryExplanations(report, {
  refLabel = '',
  depth = 1
} = {}) {
  if (!report) return null;
  const validDepth = depth === 3 ? 3 : (depth === 2 ? 2 : 1);
  const candidates = collectRelevantEntryCandidates(report);

  const usedIds = new Set();
  const limit = MAX_VERSE_ENTRIES_BY_LEVEL[validDepth] || 6;

  // Separar advertencias del cuerpo principal para no mezclarlas
  const coreCandidates = candidates.filter((c) => c.id < 216 || c.id > 231);
  const warnCandidates = candidates.filter((c) => c.id >= 216 && c.id <= 231);

  const selectedEntries = [];
  for (const c of coreCandidates) {
    if (selectedEntries.length >= limit) break;
    const entry = getExplanationEntry(c.id);
    const formatted = formatEntryForDepth(entry, validDepth);
    if (!formatted) continue;
    usedIds.add(entry.id);
    selectedEntries.push({ ...formatted, reason: c.reason });
  }

  const selectedWarnings = [];
  if (validDepth >= 2) {
    for (const c of warnCandidates.slice(0, MAX_WARNINGS_PER_VERSE)) {
      const entry = getExplanationEntry(c.id);
      const formatted = formatEntryForDepth(entry, 1); // Advertencias concisas
      if (!formatted) continue;
      usedIds.add(entry.id);
      selectedWarnings.push({ ...formatted, reason: c.reason });
    }
  }

  const statusEntry = formatEntryForDepth(buildResultStatusEntry(report), 1);
  const dynamicConclusion = buildDynamicConclusion(report, refLabel);

  // Nota dinámica de ambigüedad (máx 1 para evitar repetición)
  const firstTieGroup = (report.hypothesisGroups || []).find((g) => g.hasTie);
  const dynamicAmbiguity = firstTieGroup ? buildDynamicAmbiguityNote(firstTieGroup) : '';

  // Glosario de términos técnicos en su primera aparición
  const glossaryShown = new Set();
  const glossary = detectGlossaryTerms([
    statusEntry?.text || '',
    dynamicConclusion,
    dynamicAmbiguity,
    ...selectedEntries.map((e) => e.text)
  ], glossaryShown);

  return {
    depth: validDepth,
    statusSummary: statusEntry,
    dynamicConclusion,
    dynamicAmbiguity,
    entries: selectedEntries,
    warnings: selectedWarnings,
    glossary,
    usedIds: [...usedIds],
    allMatchedIds: candidates.map((c) => c.id)
  };
}

/**
 * Selecciona la explicación dinámica de la Biblioteca Maestra para una palabra
 * concreta en el Inspector, evitando repetir entradas ya mostradas a nivel de versículo.
 */
export function selectWordLibraryExplanation(wordAnalysis, report = null, {
  depth = 2,
  excludeIds = []
} = {}) {
  if (!wordAnalysis) return null;
  const validDepth = depth === 3 ? 3 : (depth === 2 ? 2 : 1);
  const excluded = new Set(excludeIds || []);
  const isHeb = report?.language === 'hebrew' || Boolean(wordAnalysis.binyan || wordAnalysis.conjugation || wordAnalysis.rootProfile);

  const posEs = describePosEs(wordAnalysis);
  const related = findRelatedWordLabel(wordAnalysis, report);
  const role = findRoleForToken(wordAnalysis, report);
  const gloss = wordAnalysis.glossEs && wordAnalysis.glossEs !== '-' ? `«${wordAnalysis.glossEs}»` : '';

  // 1. Plantilla dinámica según categoría real de la palabra (#251-#256)
  let tplId = 251;
  const values = {
    PALABRA: `«${wordAnalysis.original}»`,
    LEMA: wordAnalysis.lemma ? `«${wordAnalysis.lemma}»` : '',
    CATEGORÍA_GRAMATICAL: posEs,
    CARACTERÍSTICAS: wordAnalysis.morphAnalysisEs || '',
    FUNCIÓN: role || '',
    PALABRA_RELACIONADA: related || '',
    TRADUCCIÓN: gloss,
    JUSTIFICACIÓN: '' // No inventar justificación causal si no hay evidencia explícita
  };

  if (!isHeb) {
    if (wordAnalysis.pos === 'noun' && wordAnalysis.case) {
      tplId = 252;
      values.CASO = wordAnalysis.case;
      values.GÉNERO = wordAnalysis.gender || '';
      values.NÚMERO = wordAnalysis.number || '';
    } else if (wordAnalysis.pos === 'verb') {
      tplId = 253;
      values.TIEMPO = wordAnalysis.tense || '';
      values.MODO = wordAnalysis.mood || '';
      values.VOZ = wordAnalysis.voice || '';
      values.PERSONA = wordAnalysis.person || '';
      values.NÚMERO = wordAnalysis.number || '';
      values.EXPLICACIÓN_ASPECTUAL = describeAspectGreek(wordAnalysis);
    } else if (wordAnalysis.pos === 'adjective') {
      tplId = 254;
      values.GÉNERO = wordAnalysis.gender || '';
      values.NÚMERO = wordAnalysis.number || '';
      values.CASO = wordAnalysis.case || '';
      values.SIGNIFICADO_CONTEXTUAL = gloss;
    } else if (wordAnalysis.pos === 'participle') {
      tplId = 255;
      values.ASPECTO = wordAnalysis.aspect || wordAnalysis.tense || '';
      values.VOZ = wordAnalysis.voice || '';
      values.GÉNERO = wordAnalysis.gender || '';
      values.NÚMERO = wordAnalysis.number || '';
      values.CASO = wordAnalysis.case || '';
      values.VALOR_CONTEXTUAL = '';
    } else if (wordAnalysis.pos === 'infinitive') {
      tplId = 256;
      values.CONSTRUCCIÓN = related ? `junto con ${related}` : 'en su cláusula';
    }
  }

  const tplEntry = getExplanationEntry(tplId);
  const templateParagraphs = tplEntry ? resolveTemplatePlaceholders(tplEntry.paragraphs, values) : [];

  // 2. Nota conceptual de la biblioteca específica de la palabra (sin repetir nivel de versículo)
  let conceptId = null;
  if (!isHeb) {
    const lem = stripGreekDiacritics(wordAnalysis.lemma || wordAnalysis.original || '');
    if (lem === 'θεοτης' || lem === 'θειοτης') conceptId = 120;
    else if (wordAnalysis.hasVoiceSyncretism || wordAnalysis.isVoiceAmbiguous) conceptId = 41;
    else if (wordAnalysis.pos === 'participle') conceptId = 44;
    else if (wordAnalysis.pos === 'infinitive') conceptId = 55;
    else if (wordAnalysis.pos === 'preposition') {
      const map = { απο: 64, εκ: 65, εξ: 65, εις: 66, εν: 67, δια: 68, προς: 69, υπο: 70, συν: 71, μετα: 72, κατα: 73, επι: 74 };
      conceptId = map[lem] || 63;
    } else if (wordAnalysis.pos === 'noun' && wordAnalysis.case) {
      const cmap = { nominativo: 9, genitivo: 10, dativo: 11, acusativo: 12, vocativo: 13 };
      conceptId = cmap[String(wordAnalysis.case).toLowerCase()] || 6;
    } else if (wordAnalysis.pos === 'verb') {
      const m = String(wordAnalysis.mood || '').toLowerCase();
      const t = String(wordAnalysis.tense || '').toLowerCase();
      if (m.includes('imperativ')) conceptId = 37;
      else if (m.includes('subjuntiv')) conceptId = 35;
      else if (m.includes('optativ')) conceptId = 36;
      else if (t.includes('perfect')) conceptId = 33;
      else if (t.includes('imperfect')) conceptId = 32;
      else if (t.includes('aorist')) conceptId = 31;
      else if (t.includes('present')) conceptId = 30;
      else conceptId = 28;
    } else if (wordAnalysis.pos === 'pronoun') {
      const pt = String(wordAnalysis.pronounType || '').toLowerCase();
      if (pt.includes('relativ')) conceptId = 26;
      else if (pt.includes('demostrat')) conceptId = 25;
      else if (pt.includes('personal')) conceptId = 24;
      else if (pt.includes('interrog') || pt.includes('indef')) conceptId = 27;
      else conceptId = 23;
    } else if (wordAnalysis.pos === 'article') conceptId = 14;
    else if (wordAnalysis.pos === 'adjective') conceptId = 19;
  } else {
    const b = String(wordAnalysis.binyan || '').toLowerCase();
    const s = String(wordAnalysis.state || '').toLowerCase();
    const c = String(wordAnalysis.conjugation || '').toLowerCase();
    if (b === 'qal') conceptId = 144;
    else if (b === 'nifal' || b === 'niphal') conceptId = 145;
    else if (b === 'piel') conceptId = 146;
    else if (b === 'pual') conceptId = 147;
    else if (b === 'hifil' || b === 'hiphil') conceptId = 148;
    else if (b === 'hofal' || b === 'hophal') conceptId = 149;
    else if (b === 'hitpael' || b === 'hithpael') conceptId = 150;
    else if (c.includes('wayyiqtol')) conceptId = 153;
    else if (c.includes('weqatal')) conceptId = 154;
    else if (c.includes('absolut')) conceptId = 158;
    else if (c.includes('construct')) conceptId = 159;
    else if (s.includes('construct')) conceptId = 136;
    else if (wordAnalysis.isInseparablePrefix) conceptId = 140;
    else if (wordAnalysis.suffixPronoun) conceptId = 139;
    else if (wordAnalysis.rootProfile?.weakClass && wordAnalysis.rootProfile.weakClass !== 'strong') conceptId = 162;
    else if (wordAnalysis.rootProfile?.isTriliteral) conceptId = 126;
  }

  let conceptNote = null;
  let alreadyCoveredInVerse = false;
  if (conceptId) {
    if (excluded.has(conceptId)) {
      alreadyCoveredInVerse = true;
    } else {
      conceptNote = formatEntryForDepth(getExplanationEntry(conceptId), validDepth);
    }
  }

  const glossary = detectGlossaryTerms([
    templateParagraphs.join(' '),
    conceptNote?.text || ''
  ], new Set());

  return {
    templateId: tplId,
    templateText: templateParagraphs.join(' '),
    conceptNote,
    alreadyCoveredInVerse,
    glossary
  };
}
