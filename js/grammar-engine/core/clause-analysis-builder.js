import { EXPLANATION_LEVELS, HYPOTHESIS_STATUS } from './constants.js';
import { compareHypothesisGroups } from './hypothesis-engine.js';
import { buildLayeredExplanation } from './explanation-builder.js';

function cleanGlossToken(tok, isHeb) {
  const g = String(tok?.glossEs || '').trim();
  if (!g || g === '-' || g.toLowerCase() === 'sin dato') {
    if (isHeb && String(tok?.morphCode || '').startsWith('DirObjM')) return '';
    return tok?.original ? `[${tok.original}]` : '';
  }
  return g;
}

function buildClauseOrientativeTranslation(slice, isHeb) {
  const parts = slice
    .map((tok) => cleanGlossToken(tok, isHeb))
    .filter(Boolean);
  return parts.length
    ? parts.join(' ')
    : 'Sin glosas suficientes para esta oración.';
}

function findBestClauseIndex(targetWordIds = [], clauses = []) {
  if (!clauses.length) return -1;
  if (!targetWordIds || !targetWordIds.length) return -1;
  const targets = new Set(targetWordIds.filter(Boolean));
  if (!targets.size) return -1;

  let bestIdx = -1;
  let bestScore = 0;
  for (let i = 0; i < clauses.length; i++) {
    let score = 0;
    for (const wId of clauses[i].wordIds || []) {
      if (targets.has(wId)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function buildClausePrepositionalSummary(slice, clauseDeps, isHeb) {
  const out = [];
  const seen = new Set();
  for (const dep of clauseDeps) {
    const isPrepRel = isHeb
      ? dep.relation === 'término regido por preposición'
      : String(dep.relation || '').startsWith('régimen preposicional');
    if (!isPrepRel) continue;
    const key = `${dep.headId}->${dep.dependentId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const prepIdx = slice.findIndex((t) => t.id === dep.headId);
    const govIdx = slice.findIndex((t) => t.id === dep.dependentId);
    const span = (prepIdx >= 0 && govIdx >= prepIdx)
      ? slice.slice(prepIdx, govIdx + 1).map((t) => t.original).join(' ')
      : `${dep.headText} ${dep.dependentText}`;
    const caseMatch = !isHeb && String(dep.relation).match(/\(([^)]+)\)/);
    out.push({
      prepId: dep.headId,
      prepText: dep.headText,
      governedId: dep.dependentId,
      governedText: dep.dependentText,
      span,
      caseLabel: caseMatch ? caseMatch[1] : null,
      senses: dep.alternatives || []
    });
  }
  return out;
}

function buildClauseLayeredSummary({
  clause,
  slice,
  mainVerb,
  subjectTok,
  objectTok,
  predicateTok,
  constructions,
  hypothesisGroups,
  isHeb,
  hasAnnotatedSyntaxCorpus
}) {
  const altCount = hypothesisGroups.reduce((acc, g) => acc + Math.max(0, g.activeCount - 1), 0);
  const tiedCount = hypothesisGroups.filter((g) => g.hasTie).length;

  // SIMPLE
  const simpleParts = [];
  if (clause.connector) {
    simpleParts.push(`Inicia con el conector «${clause.connector}».`);
  }
  if (mainVerb) {
    simpleParts.push(`Acción/estado principal: «${mainVerb.glossEs}»${subjectTok ? `, sujeto probable «${subjectTok.glossEs}»` : ''}${objectTok ? `, objeto «${objectTok.glossEs}»` : ''}${predicateTok ? `, predicado «${predicateTok.glossEs}»` : ''}.`);
  } else {
    simpleParts.push(
      isHeb
        ? 'Oración nominal: no lleva verbo «ser/estar» explícito; el contexto une sujeto y predicado.'
        : 'Frase nominal o subordinada sin verbo conjugado principal.'
    );
  }
  if (altCount > 0) {
    simpleParts.push(`Admite ${altCount} lectura(s) gramatical(es) alternativa(s) abierta(s).`);
  }

  // INTERMEDIATE
  const interParts = [];
  interParts.push(`Cláusula ${clause.type} (${slice.length} unidad${slice.length === 1 ? '' : 'es'}).`);
  if (mainVerb) {
    const verbMeta = isHeb
      ? [mainVerb.binyan ? `binyan ${mainVerb.binyan}` : '', mainVerb.conjugation || ''].filter(Boolean).join(', ')
      : [mainVerb.aspect ? `aspecto ${mainVerb.aspect}` : '', mainVerb.voice || '', mainVerb.mood || ''].filter(Boolean).join(', ');
    interParts.push(`Núcleo: «${mainVerb.original}» (${mainVerb.glossEs}${verbMeta ? `; ${verbMeta}` : ''}).`);
  }
  if (constructions.length) {
    interParts.push(`Construcción: ${constructions.map((c) => c.title).join('; ')}.`);
  }
  if (tiedCount > 0) {
    interParts.push(`${tiedCount} empate(s) objetivo(s) conservado(s).`);
  }

  // TECHNICAL
  const techParts = [];
  techParts.push(
    `ID=${clause.id} | tipo=${clause.type} | tokens=${slice.length} | fuente=${hasAnnotatedSyntaxCorpus ? 'DATO_DE_CORPUS+REGLA' : 'INFERENCIA_POR_REGLAS'}.`
  );
  if (mainVerb) {
    techParts.push(`Núcleo: ${mainVerb.original} [${mainVerb.morphCode || 'sin código'}].`);
  }
  techParts.push(`Grupos de hipótesis: ${hypothesisGroups.length} (${altCount} alternativa(s) abierta(s), ${tiedCount} empate(s)).`);

  return buildLayeredExplanation({
    simple: simpleParts.join(' '),
    intermediate: interParts.join(' '),
    technical: techParts.join(' ')
  });
}

/**
 * Organiza el resultado completo del motor gramatical experto cláusula por cláusula
 * (oración por oración), asociando a cada una:
 * - Su texto original y esqueleto sintáctico / árbol
 * - Sus traducciones gramaticales (orientativa y variantes por hipótesis)
 * - Sus interpretaciones gramaticales / hipótesis (respaldadas, posibles, empatadas o descartadas)
 * - Sus sintagmas preposicionales y construcciones clave en formato compacto
 *
 * Mantiene íntegramente todos los datos previos y nunca oculta hipótesis válidas.
 */
export function buildClauseAnalyses({
  language = 'greek',
  tokens = [],
  clauses = [],
  dependencies = [],
  syntaxTree = [],
  constructions = [],
  hypotheses = [],
  hasAnnotatedSyntaxCorpus = false
}) {
  const isHeb = language === 'hebrew';
  const tokenById = new Map(tokens.map((t) => [t.id, t]));
  const treeByClauseId = new Map(syntaxTree.map((tr) => [tr.clauseId, tr]));

  const hypsByClause = clauses.map(() => []);
  const unmatchedHyps = [];
  for (const h of hypotheses) {
    const idx = findBestClauseIndex(h.targetWordIds, clauses);
    if (idx >= 0) hypsByClause[idx].push(h);
    else unmatchedHyps.push(h);
  }

  const constsByClause = clauses.map(() => []);
  for (const c of constructions) {
    const idx = findBestClauseIndex(c.wordIds, clauses);
    if (idx >= 0) constsByClause[idx].push(c);
  }

  const clauseAnalyses = clauses.map((cl, idx) => {
    const wordIdSet = new Set(cl.wordIds || []);
    const slice = (cl.wordIds || []).map((id) => tokenById.get(id)).filter(Boolean);
    const clauseDeps = dependencies.filter(
      (d) => wordIdSet.has(d.dependentId) || wordIdSet.has(d.headId)
    );
    const treeNode = treeByClauseId.get(cl.id) || null;
    const clauseConsts = constsByClause[idx];
    const clauseHyps = hypsByClause[idx];
    const clauseHypGroups = compareHypothesisGroups(clauseHyps);

    const mainVerb = cl.mainVerbId ? tokenById.get(cl.mainVerbId) : null;
    const subjectTok = cl.subjectId ? tokenById.get(cl.subjectId) : null;
    const objectTok = cl.objectId ? tokenById.get(cl.objectId) : null;
    const predicateTok = cl.predicateId ? tokenById.get(cl.predicateId) : null;

    const orientativa = buildClauseOrientativeTranslation(slice, isHeb);
    const variants = [];
    for (const h of clauseHyps) {
      if (h.status === HYPOTHESIS_STATUS.DISCARDED) continue;
      if (!h.translationImpact) continue;
      variants.push({
        hypothesisId: h.id,
        status: h.status,
        topic: h.topic,
        label: h.label,
        effect: h.translationImpact
      });
    }

    const prepositionalPhrases = buildClausePrepositionalSummary(slice, clauseDeps, isHeb);
    const activeAltCount = clauseHypGroups.reduce((acc, g) => acc + Math.max(0, g.activeCount - 1), 0);
    const discardedCount = clauseHypGroups.reduce((acc, g) => acc + g.discardedCount, 0);
    const hasTie = clauseHypGroups.some((g) => g.hasTie);

    const summaryByLevel = buildClauseLayeredSummary({
      clause: cl,
      slice,
      mainVerb,
      subjectTok,
      objectTok,
      predicateTok,
      constructions: clauseConsts,
      hypothesisGroups: clauseHypGroups,
      isHeb,
      hasAnnotatedSyntaxCorpus
    });

    return {
      clauseId: cl.id,
      index: cl.index,
      totalClauses: clauses.length,
      type: cl.type,
      connector: cl.connector,
      originalText: cl.text,
      wordIds: cl.wordIds,
      hasMaculaSupport: Boolean(cl.hasMaculaSupport),
      root: treeNode?.root || (mainVerb
        ? { id: mainVerb.id, text: mainVerb.original, gloss: mainVerb.glossEs, role: 'Verbo principal' }
        : { id: null, text: '∅', gloss: 'sin verbo finito', role: 'Cláusula nominal' }),
      children: treeNode?.children || [],
      tokens: slice,
      prepositionalPhrases,
      constructions: clauseConsts,
      hypotheses: clauseHyps,
      hypothesisGroups: clauseHypGroups,
      activeAltCount,
      discardedCount,
      hasTie,
      summaryByLevel,
      translations: {
        orientativa,
        orderNote: isHeb
          ? 'Glosa siguiendo el orden hebreo (de derecha a izquierda).'
          : 'Glosa siguiendo el orden griego; el español natural suele reordenar sujeto/verbo/objeto.',
        variants
      }
    };
  });

  const verseLevelHypothesisGroups = unmatchedHyps.length
    ? compareHypothesisGroups(unmatchedHyps)
    : [];

  return {
    clauseAnalyses,
    verseLevelHypothesisGroups
  };
}

export function pickClauseSummary(clauseAnalysis, level = EXPLANATION_LEVELS.SIMPLE) {
  if (!clauseAnalysis?.summaryByLevel) return '';
  return clauseAnalysis.summaryByLevel[level] || clauseAnalysis.summaryByLevel[EXPLANATION_LEVELS.SIMPLE] || '';
}
