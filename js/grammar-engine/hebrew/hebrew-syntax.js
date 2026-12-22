import { buildLayeredExplanation } from '../core/explanation-builder.js';
import { buildFormalSyntaxGraph, evaluateSyntaxScore } from '../math/syntax-evaluator.js';

const HEB_PREP_SENSES = {
  b: ['lugar («en»)', 'instrumento («con / por medio de»)', 'tiempo («cuando / en»)', 'precio/intercambio o referencia'],
  l: ['destinatario/posesión («a / para»)', 'finalidad («para»)', 'referencia («respecto a»)', 'agente o autoría en títulos'],
  k: ['comparación («como»)', 'aproximación temporal/numérica («cerca de / según»)', 'conformidad («conforme a»)'],
  m: ['origen/procedencia («de / desde»)', 'separación («fuera de / lejos de»)', 'partitivo («alguno de»)', 'comparación («más que»)']
};

export function getHebrewPrepSenses(prefixKind) {
  return HEB_PREP_SENSES[prefixKind] || ['relación espacial, temporal o lógica contextual'];
}

export function segmentHebrewClauses(tokens) {
  if (!tokens.length) return [];
  const clauses = [];
  let current = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = tokens[i + 1];
    const prevHasPredicate = current.some(
      (x) => (x.pos === 'verb' && x.conjugation !== 'infinitivo constructo') || x.pos === 'preposition'
    );
    const prevToken = current[current.length - 1];
    const isVavConj = t.pos === 'conjunction' && t.prefixKind === 'w';
    const vavStartsNominalOrParticiple =
      isVavConj &&
      prevHasPredicate &&
      prevToken?.pos !== 'dir_obj_marker' &&
      prevToken?.state !== 'constructo' &&
      next &&
      (next.pos === 'noun' || next.pos === 'article' || next.pos === 'pronoun') &&
      // Avoid splitting simple coordinated noun pairs like «תֹהוּ וָבֹהוּ» right before a new clause
      !(next.pos === 'noun' && tokens[i + 2]?.pos === 'conjunction') &&
      // Require an actual predicate (verb, participle, or preposition) close ahead
      tokens.slice(i + 1, Math.min(tokens.length, i + 6)).some(
        (n) => (n.pos === 'verb' && n.conjugation === 'participio') || n.pos === 'verb' || n.pos === 'preposition'
      ) &&
      // Ensure previous slice wasn't just ending right before another coordinated direct object
      !current.slice(-3).some((x) => x.pos === 'dir_obj_marker');

    const startsNew =
      current.length >= 2 &&
      (
        (t.pos === 'verb' && t.conjugation === 'wayyiqtol') ||
        (t.pos === 'verb' && t.conjugation === 'weqatal') ||
        t.isRelativeAsher ||
        (isVavConj && next?.pos === 'verb') ||
        vavStartsNominalOrParticiple
      );
    if (startsNew) {
      clauses.push(buildHebrewClauseObj(clauses.length + 1, current));
      current = [t];
    } else {
      current.push(t);
    }
  }
  if (current.length) {
    clauses.push(buildHebrewClauseObj(clauses.length + 1, current));
  }
  return clauses;
}

function buildHebrewClauseObj(index, slice) {
  const finiteVerbs = slice.filter(
    (t) => t.pos === 'verb' && t.conjugation !== 'participio' && t.conjugation !== 'infinitivo constructo' && t.conjugation !== 'infinitivo absoluto'
  );
  const first = slice[0];
  let type = finiteVerbs.length ? 'verbal' : 'nominal (sin verbo finito)';
  if (first?.isRelativeAsher) type = 'relativa (אֲשֶׁר)';
  else if (finiteVerbs[0]?.conjugation === 'wayyiqtol') type = 'narrativa secuencial (wayyiqtol)';
  else if (finiteVerbs[0]?.conjugation === 'weqatal') type = 'secuencial (weqatal)';
  else if (finiteVerbs.length && slice.indexOf(finiteVerbs[0]) > 0 && slice.findIndex((x) => x.pos !== 'conjunction') < slice.indexOf(finiteVerbs[0])) {
    type = 'verbal con elemento adelantado (X–V)';
  }

  const mainVerb = finiteVerbs[0] || null;
  return {
    id: `clause_heb_${index}`,
    index,
    type,
    connector: first?.pos === 'conjunction' || first?.isRelativeAsher ? first.original : null,
    wordIds: slice.map((t) => t.id),
    text: slice.map((t) => t.original).join(' '),
    mainVerbId: mainVerb?.id || null,
    isCopulative: false,
    label: mainVerb
      ? `Cláusula ${index} (${type}): núcleo «${mainVerb.original}» (${mainVerb.glossEs})`
      : `Cláusula ${index} (${type})`,
    summarySimple: mainVerb
      ? `Acción principal: «${mainVerb.glossEs}» (${mainVerb.binyan ? `binyan ${mainVerb.binyan}, ` : ''}${mainVerb.conjugation || 'verbo'}).`
      : 'Cláusula nominal: en hebreo el verbo «ser/estar» en presente se sobreentiende.'
  };
}

export function buildHebrewDependencies(tokens, clauses) {
  const deps = [];
  const mainVerbByWord = new Map();
  for (const cl of clauses) {
    for (const id of cl.wordIds) {
      if (cl.mainVerbId) mainVerbByWord.set(id, cl.mainVerbId);
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    // Estado constructo -> término siguiente
    if (t.state === 'constructo') {
      const target = tokens.slice(i + 1, Math.min(tokens.length, i + 3)).find(
        (n) => n.pos === 'noun' || n.pos === 'adjective' || n.pos === 'numeral'
      );
      if (target) {
        deps.push({
          dependentId: target.id,
          dependentText: target.original,
          headId: t.id,
          headText: t.original,
          relation: 'cadena constructa («X de Y»)',
          rule: 'Estado constructo hebreo (סְמִיכוּת)',
          evidence: `«${t.original}» está en estado constructo enlazado con «${target.original}».`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: ['posesión', 'origen/fuente', 'cualidad/atributo', 'material', 'parte-todo', 'subjetivo/objetivo']
        });
      }
    }

    // Marcador de objeto directo אֵת
    if (t.pos === 'dir_obj_marker') {
      const target = tokens.slice(i + 1, Math.min(tokens.length, i + 4)).find(
        (n) => n.pos === 'noun' || n.pos === 'pronoun' || n.pos === 'adjective'
      );
      const vId = mainVerbByWord.get(t.id);
      const verb = vId ? tokens.find((x) => x.id === vId) : null;
      if (target) {
        deps.push({
          dependentId: target.id,
          dependentText: target.original,
          headId: verb?.id || t.id,
          headText: verb?.original || t.original,
          relation: 'objeto directo definido (marcado por אֵת)',
          rule: 'Partícula אֵת (DirObjM)',
          evidence: `«${t.original}» antecede directamente a «${target.original}».`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: []
        });
      }
    }

    // Preposiciones inseparables
    if (t.pos === 'preposition') {
      const target = tokens.slice(i + 1, Math.min(tokens.length, i + 3)).find(
        (n) => n.pos === 'noun' || n.pos === 'pronoun' || n.pos === 'verb' || n.pos === 'adjective'
      );
      if (target) {
        deps.push({
          dependentId: target.id,
          dependentText: target.original,
          headId: t.id,
          headText: t.original,
          relation: 'término regido por preposición',
          rule: 'Régimen preposicional hebreo',
          evidence: `La preposición «${t.original}» introduce a «${target.original}».`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: t.isInseparablePrefix ? getHebrewPrepSenses(t.prefixKind) : []
        });
      }
    }

    // Artículo determinado prefijado
    if (t.pos === 'article') {
      const target = tokens[i + 1];
      if (target && (target.pos === 'noun' || target.pos === 'adjective' || target.pos === 'verb')) {
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: target.id,
          headText: target.original,
          relation: 'determinante (הַ)',
          rule: 'Prefijo de artículo definido hebreo',
          evidence: `«${t.original}» precede inmediatamente a «${target.original}».`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: []
        });
      }
    }
  }

  return deps;
}

export function buildHebrewSyntaxGraph(tokens, clauses, dependencies) {
  return buildFormalSyntaxGraph({ tokens, clauses, dependencies, language: 'hebrew' });
}

export function evaluateHebrewClauseSyntaxScore(clause, dependencies = []) {
  const wSet = new Set(clause?.wordIds || []);
  const relevant = dependencies.filter((d) => wSet.has(d.dependentId) || wSet.has(d.headId));
  const relItems = relevant.map((d) => ({
    key: d.relation.includes('constructa') ? 'construct_chain'
      : d.relation.includes('objeto directo definido') ? 'direct_object_marker'
      : d.relation.includes('preposición') ? 'prepositional_regimen'
      : d.relation.includes('determinante') ? 'agreement'
      : 'dependency',
    label: `${d.dependentText} → ${d.headText} (${d.relation})`,
    compatibility: Number.isFinite(d.compatibility) ? d.compatibility : 0.78
  }));
  return evaluateSyntaxScore(relItems);
}

export function buildHebrewSyntaxTree(tokens, clauses, dependencies) {
  const tokenById = new Map(tokens.map((t) => [t.id, t]));
  return clauses.map((cl) => {
    const mainVerb = cl.mainVerbId ? tokenById.get(cl.mainVerbId) : null;
    const clDeps = dependencies.filter((d) => cl.wordIds.includes(d.dependentId) || cl.wordIds.includes(d.headId));
    const children = cl.wordIds
      .filter((id) => id !== cl.mainVerbId)
      .map((id) => {
        const tok = tokenById.get(id);
        const rel = clDeps.find((d) => d.dependentId === id);
        return {
          id,
          text: tok?.original || '',
          gloss: tok?.glossEs || '',
          role: rel ? rel.relation : (tok?.pos || 'elemento'),
          sourceType: rel ? rel.sourceType : 'DATO_DE_CORPUS',
          headText: rel?.headText || null
        };
      });

    return {
      clauseId: cl.id,
      label: cl.label,
      type: cl.type,
      connector: cl.connector,
      root: mainVerb
        ? { id: mainVerb.id, text: mainVerb.original, gloss: mainVerb.glossEs, role: mainVerb.binyan ? `Verbo (${mainVerb.binyan})` : 'Verbo principal' }
        : { id: null, text: '∅', gloss: 'cláusula nominal', role: 'Sin verbo finito' },
      children
    };
  });
}

export function buildHebrewWordLayeredExplanation(token, dependencies) {
  const rels = dependencies.filter((d) => d.dependentId === token.id);
  const simpleParts = [];

  if (token.pos === 'verb') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) es un verbo hebreo`);
    if (token.binyan) simpleParts.push(`en el molde (binyan) ${token.binyan}`);
    if (token.conjugation === 'wayyiqtol') simpleParts.push('que encadena acciones en una narración («y luego…»).');
    else if (token.conjugation === 'qatal') simpleParts.push('(conjugación Qatal: suele presentar la acción como completada o constatada).');
    else if (token.conjugation === 'yiqtol') simpleParts.push('(conjugación Yiqtol: acción abierta, futura, habitual o modal).');
    else simpleParts.push(`(${token.conjugation || 'forma verbal'}).`);
  } else if (token.pos === 'dir_obj_marker') {
    simpleParts.push(`«${token.original}» no se traduce: es una flecha que avisa que la palabra siguiente recibe directamente la acción del verbo.`);
  } else if (token.state === 'constructo') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) está en estado constructo: funciona como un imán que añade «DE» hacia la palabra siguiente.`);
  } else if (token.isInseparablePrefix) {
    simpleParts.push(`«${token.original}» es un prefijo inseparable pegado al lado derecho de la palabra siguiente.`);
  } else {
    simpleParts.push(`«${token.original}» (${token.glossEs}) cumple función de ${token.pos} en lectura de derecha a izquierda.`);
  }
  if (token.suffixPronounEs) {
    simpleParts.push(`Lleva un sufijo pronominal (${token.suffixPronounEs}) pegado al final.`);
  }

  const intermediate = [
    token.morphAnalysisEs,
    rels.length ? `Relación inferida: ${rels.map((r) => `${r.relation} respecto a «${r.headText}»`).join('; ')}.` : '',
    `Consonantes: ${token.consonantal}.`
  ].filter(Boolean).join(' ');

  const technical = [
    `Código: ${token.morphCode || 'sin código'} (${token.source}).`,
    `Lema: ${token.lemma} | Consonantal: ${token.consonantalLemma} | Strong: ${token.strongsId}.`,
    `Niqqud: ${token.features.niqqudCount}, Cantilación: ${token.features.cantillationCount}, Dagesh: ${token.features.hasDagesh ? 'sí' : 'no'}, Maqaf: ${token.features.hasMaqaf ? 'sí' : 'no'}.`,
    rels.length ? `Deps: ${rels.map((r) => `${r.relation}->${r.headText}`).join(', ')}.` : 'Sin dependencia directa.'
  ].filter(Boolean).join(' ');

  return buildLayeredExplanation({
    simple: simpleParts.join(' '),
    intermediate,
    technical
  });
}
