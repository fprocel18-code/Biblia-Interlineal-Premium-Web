import { getMaculaRoleSpanish } from '../../syntax-analyzer.js';
import { EXPLANATION_LEVELS } from '../core/constants.js';
import { buildLayeredExplanation } from '../core/explanation-builder.js';

const CLAUSE_BOUNDARY_LEMMAS = new Set([
  'και', 'αλλα', 'αλλ', 'οτι', 'ινα', 'οπωσ', 'ωστε', 'ει', 'εαν', 'γαρ', 'ουν', 'δε', 'διο', 'οτε', 'εωσ', 'οταν'
]);

const PREP_MEANINGS = {
  εν: ['locativo («en»)', 'instrumental/medio («por medio de / con»)', 'esfera/asociación («en la esfera de»)'],
  εισ: ['dirección/destino («hacia / a»)', 'finalidad («para»)', 'referencia («respecto a»)'],
  εκ: ['origen/fuente («de / desde»)', 'separación («fuera de»)', 'partitivo («de entre»)'],
  εξ: ['origen/fuente («de / desde»)', 'separación («fuera de»)'],
  απο: ['separación («lejos de / desde»)', 'origen/causa («por causa de / de parte de»)'],
  δια: ['con genitivo: medio/agente («por medio de»)', 'con acusativo: causa («a causa de»)'],
  υπο: ['con genitivo: agente («por»)', 'con acusativo: subordinación espacial («bajo»)'],
  προσ: ['con acusativo: dirección («hacia / junto a»)', 'relación/asociación («con / cara a cara»)'],
  μετα: ['con genitivo: acompañamiento («con»)', 'con acusativo: sucesión temporal («después de»)'],
  περι: ['con genitivo: tema/referencia («acerca de»)', 'con acusativo: contorno espacial («alrededor de»)'],
  επι: ['con genitivo/dativo: posición/base («sobre / en»)', 'con acusativo: dirección/hostilidad («sobre / contra»)'],
  επανω: ['posición superior («sobre / encima de»)'],
  κατα: ['con genitivo: oposición/dirección («contra / desde»)', 'con acusativo: norma/distribución («según / por»)'],
  παρα: ['con genitivo: procedencia («de parte de»)', 'con dativo: proximidad («junto a»)', 'con acusativo: al lado/contraste («junto a / contra»)'],
  συν: ['compañía/asociación («con / juntamente con»)'],
  υπερ: ['con genitivo: favor/sustitución («por / en favor de»)', 'con acusativo: superioridad («más allá de / sobre»)'],
  προ: ['anterioridad temporal o espacial («antes de / delante de»)'],
  αντι: ['sustitución/intercambio («en lugar de / a cambio de»)']
};

function normGreekKey(str) {
  return String(str || '').trim().toLowerCase().replace(/ς/g, 'σ').replace(/[ʼ’'᾽]/g, '');
}

export function getGreekPrepSenses(normLemma, governedCase) {
  const key = normGreekKey(normLemma);
  const base = PREP_MEANINGS[key] || null;
  if (!base) return [];
  const hasExplicitCaseTag = (b) => /^con (genitivo|dativo|acusativo)/i.test(b);
  if (governedCase === 'genitivo') {
    const filtered = base.filter((b) => (hasExplicitCaseTag(b) && b.toLowerCase().includes('genitivo')) || !hasExplicitCaseTag(b));
    return filtered.length ? filtered : base;
  }
  if (governedCase === 'dativo') {
    const filtered = base.filter((b) => (hasExplicitCaseTag(b) && b.toLowerCase().includes('dativo')) || !hasExplicitCaseTag(b));
    return filtered.length ? filtered : base;
  }
  if (governedCase === 'acusativo') {
    const filtered = base.filter((b) => (hasExplicitCaseTag(b) && b.toLowerCase().includes('acusativo')) || !hasExplicitCaseTag(b));
    return filtered.length ? filtered : base;
  }
  return base;
}

/**
 * Segmenta un versículo griego en cláusulas sin forzar un único corte cuando hay ambigüedad.
 */
export function segmentGreekClauses(tokens, maculaMap = new Map()) {
  if (!tokens.length) return [];
  const clauses = [];
  let current = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const normKey = normGreekKey(t.normalizedLemma || t.lemma);
    const isBoundaryConj = t.pos === 'conjunction' && CLAUSE_BOUNDARY_LEMMAS.has(normKey);
    const ahead = tokens.slice(i + 1, Math.min(tokens.length, i + 6));
    const aheadHasVerb = ahead.some((n) => n.isFiniteVerb || n.isCopulativeLemma);
    const prevHasVerb = current.some((n) => n.isFiniteVerb || n.isCopulativeLemma);
    const looksLikeNewNominalClause =
      normKey === 'και' &&
      prevHasVerb &&
      ahead.length >= 2 &&
      (ahead[0].pos === 'noun' || ahead[0].pos === 'article') &&
      ahead.slice(1, 4).some((n) => n.pos === 'preposition' || normGreekKey(n.normalizedLemma || n.lemma) === 'επανω');

    const startsSubClause =
      current.length >= 2 &&
      (
        (isBoundaryConj && (
          // Evitar partir coordinaciones cortas como «ὁ οὐρανὸς καὶ ἡ γῆ» o «ἀόρατος καὶ ἀκατασκεύαστος»
          normKey !== 'και' || aheadHasVerb || looksLikeNewNominalClause
        )) ||
        (t.pos === 'pronoun' && t.pronounType === 'relativo')
      );

    if (startsSubClause) {
      clauses.push(buildGreekClauseObj(clauses.length + 1, current, maculaMap));
      current = [t];
    } else {
      current.push(t);
    }
  }
  if (current.length) {
    clauses.push(buildGreekClauseObj(clauses.length + 1, current, maculaMap));
  }
  return clauses;
}

function buildGreekClauseObj(index, slice, maculaMap) {
  const first = slice[0];
  let type = 'principal';
  let connector = null;
  if (first && (first.pos === 'conjunction' || (first.pos === 'pronoun' && first.pronounType === 'relativo'))) {
    const fKey = normGreekKey(first.normalizedLemma || first.lemma);
    connector = first.original;
    if (['ινα', 'οπωσ'].includes(fKey)) type = 'final / propósito';
    else if (fKey === 'ωστε') type = 'consecutiva / resultado';
    else if (['ει', 'εαν'].includes(fKey)) type = 'condicional';
    else if (fKey === 'οτι') type = 'completiva / causal (ὅτι)';
    else if (['οτε', 'εωσ', 'οταν'].includes(fKey)) type = 'temporal';
    else if (fKey === 'γαρ') type = 'causal / explicativa (γάρ)';
    else if (fKey === 'ουν') type = 'inferencial (οὖν)';
    else if (['αλλα', 'αλλ', 'δε'].includes(fKey)) type = 'coordinada / contrastiva';
    else if (first.pronounType === 'relativo') type = 'relativa';
    else type = 'coordinada';
  }

  const verbs = slice.filter((t) => t.isFiniteVerb);
  const copulative = verbs.find((v) => v.isCopulativeLemma) || null;
  const mainVerb = copulative || verbs[0] || null;
  const hasMacula = slice.some((t) => Boolean(maculaMap.get(t.id)?.role));

  const subj = slice.find((t) => maculaMap.get(t.id)?.role === 's') ||
    slice.find((t) => t.case === 'nominativo' && t.pos !== 'article' && (!copulative || t.id !== slice.find((x) => x.case === 'nominativo' && !hasPrecedingArt(slice, x))?.id)) ||
    slice.find((t) => t.case === 'nominativo' && t.pos !== 'article');

  const obj = slice.find((t) => maculaMap.get(t.id)?.role === 'o') ||
    slice.find((t) => t.case === 'acusativo' && t.pos !== 'article' && !hasPrecedingPrep(slice, t));

  const pred = slice.find((t) => maculaMap.get(t.id)?.role === 'p') ||
    (copulative ? slice.find((t) => t.case === 'nominativo' && t.pos !== 'article' && t.id !== subj?.id) : null);

  const label = mainVerb
    ? `Cláusula ${index} (${type}): núcleo «${mainVerb.original}» (${mainVerb.glossEs})`
    : `Cláusula ${index} (nominal / sin verbo finito)`;

  const summarySimple = mainVerb
    ? `${connector ? `Introducida por «${connector}». ` : ''}Acción/estado principal: «${mainVerb.glossEs}»${subj ? `, sujeto probable «${subj.glossEs}»` : ''}${obj ? `, objeto «${obj.glossEs}»` : ''}${pred ? `, predicado «${pred.glossEs}»` : ''}.`
    : 'Frase sin verbo conjugado principal (nominal o continuación).';

  return {
    id: `clause_gr_${index}`,
    index,
    type,
    connector,
    wordIds: slice.map((t) => t.id),
    text: slice.map((t) => t.original).join(' '),
    mainVerbId: mainVerb?.id || null,
    isCopulative: Boolean(copulative),
    subjectId: subj?.id || null,
    objectId: obj?.id || null,
    predicateId: pred?.id || null,
    hasMaculaSupport: hasMacula,
    label,
    summarySimple
  };
}

function hasPrecedingArt(tokens, target) {
  const idx = tokens.indexOf(target);
  if (idx <= 0) return false;
  for (let i = idx - 1; i >= Math.max(0, idx - 2); i--) {
    if (tokens[i].pos === 'article' && tokens[i].case === target.case) return true;
  }
  return false;
}

function hasPrecedingPrep(tokens, target) {
  const idx = tokens.indexOf(target);
  if (idx <= 0) return false;
  for (let i = idx - 1; i >= Math.max(0, idx - 2); i--) {
    if (tokens[i].pos === 'preposition') return true;
    if (tokens[i].pos === 'verb' || tokens[i].pos === 'conjunction') break;
  }
  return false;
}

/**
 * Construye relaciones de dependencia sintáctica explícitas (dependiente -> cabeza)
 * distinguiendo dato confirmado (MACULA) de inferencia por reglas.
 */
export function buildGreekDependencies(tokens, clauses, maculaMap = new Map()) {
  const deps = [];
  const mainVerbByWord = new Map();
  for (const cl of clauses) {
    for (const wId of cl.wordIds) {
      if (cl.mainVerbId) mainVerbByWord.set(wId, cl.mainVerbId);
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const mac = maculaMap.get(t.id);
    const macRole = mac?.role ? getMaculaRoleSpanish(mac.role) : null;

    // 1. Artículo -> nominal/participio/adjetivo concordante siguiente
    if (t.pos === 'article') {
      const target = tokens.slice(i + 1, Math.min(tokens.length, i + 4)).find(
        (n) => (n.pos === 'noun' || n.pos === 'adjective' || n.pos === 'participle' || n.pos === 'infinitive') &&
          (!t.case || !n.case || t.case === n.case || n.pos === 'infinitive') &&
          (!t.number || !n.number || t.number === n.number || n.pos === 'infinitive') &&
          (!t.gender || !n.gender || t.gender === n.gender || n.pos === 'infinitive')
      );
      if (target) {
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: target.id,
          headText: target.original,
          relation: target.pos === 'participle' || target.pos === 'infinitive' ? 'sustantivador' : 'determinante',
          rule: 'Concordancia de artículo (caso, número y género)',
          evidence: `«${t.original}» concuerda con «${target.original}» (${target.case || target.pos}).`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: target.pos === 'adjective' ? ['Puede ser adjetivo atributivo si acompaña a otro sustantivo cercano.'] : []
        });
      }
    }

    // 2. Preposición -> término regido
    if (t.pos === 'preposition') {
      const governed = tokens.slice(i + 1, Math.min(tokens.length, i + 4)).find(
        (n) => n.pos !== 'article' && (n.case === 'genitivo' || n.case === 'dativo' || n.case === 'acusativo' || n.pos === 'infinitive')
      );
      if (governed) {
        const senses = getGreekPrepSenses(t.normalizedLemma, governed.case);
        deps.push({
          dependentId: governed.id,
          dependentText: governed.original,
          headId: t.id,
          headText: t.original,
          relation: `régimen preposicional (${governed.case || 'infinitivo'})`,
          rule: 'Preposición + caso regido',
          evidence: `«${t.original}» antecede a «${governed.original}» en ${governed.case || 'infinitivo'}.`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: senses
        });
      }
    }

    // 3. Relaciones con el verbo núcleo (sujeto / objeto / predicado / indirecto)
    const headId = mainVerbByWord.get(t.id);
    if (headId && headId !== t.id) {
      const head = tokens.find((x) => x.id === headId);
      if (head && macRole) {
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: head.id,
          headText: head.original,
          relation: macRole.split(' (MACULA)')[0],
          rule: 'Anotación sintáctica del corpus MACULA Greek',
          evidence: `Rol «${mac.role}» registrado en MACULA (SBLGNT · CC BY 4.0)${mac.louwNida ? `, dominio Louw-Nida ${mac.louwNida}` : ''}.`,
          sourceType: 'DATO_DE_CORPUS',
          alternatives: []
        });
      } else if (head && t.pos === 'noun' && !hasPrecedingPrep(tokens, t)) {
        if (t.case === 'nominativo') {
          deps.push({
            dependentId: t.id,
            dependentText: t.original,
            headId: head.id,
            headText: head.original,
            relation: head.isCopulativeLemma ? 'sujeto o predicado nominal' : 'sujeto (candidato)',
            rule: 'Caso nominativo junto a verbo finito',
            evidence: `«${t.original}» está en nominativo en la cláusula de «${head.original}».`,
            sourceType: 'INFERENCIA_MORFOLOGICA',
            alternatives: head.isCopulativeLemma
              ? ['sujeto de la cláusula copulativa', 'predicado nominal', 'aposición']
              : ['sujeto principal', 'aposición a otro nominativo']
          });
        } else if (t.case === 'acusativo') {
          deps.push({
            dependentId: t.id,
            dependentText: t.original,
            headId: head.id,
            headText: head.original,
            relation: 'objeto directo (candidato)',
            rule: 'Caso acusativo sin preposición',
            evidence: `«${t.original}» está en acusativo sin preposición cercana.`,
            sourceType: 'INFERENCIA_MORFOLOGICA',
            alternatives: ['objeto directo', 'doble acusativo (si coexiste otro)', 'acusativo de extensión/relación']
          });
        } else if (t.case === 'dativo') {
          deps.push({
            dependentId: t.id,
            dependentText: t.original,
            headId: head.id,
            headText: head.original,
            relation: 'complemento en dativo',
            rule: 'Caso dativo sin preposición',
            evidence: `«${t.original}» está en dativo sin preposición rectora.`,
            sourceType: 'INFERENCIA_MORFOLOGICA',
            alternatives: ['destinatario / objeto indirecto', 'instrumental / medio', 'locativo / esfera', 'modo / causa']
          });
        }
      }
    }

    // 4. Genitivo dependiente de sustantivo anterior
    if (t.case === 'genitivo' && t.pos !== 'article' && t.pos !== 'preposition' && !hasPrecedingPrep(tokens, t)) {
      const prevNoun = tokens.slice(Math.max(0, i - 3), i).reverse().find((n) => n.pos === 'noun' || n.pos === 'participle');
      if (prevNoun) {
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: prevNoun.id,
          headText: prevNoun.original,
          relation: 'modificador en genitivo',
          rule: 'Genitivo adnominal',
          evidence: `«${t.original}» (genitivo) sigue a «${prevNoun.original}» sin preposición.`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          alternatives: ['posesión / pertenencia', 'relación general', 'origen / fuente', 'partitivo', 'subjetivo vs. objetivo (si el núcleo expresa acción)']
        });
      }
    }
  }

  return deps;
}

/**
 * Construye un árbol sintáctico jerárquico visualizable (nodos + relaciones).
 */
export function buildGreekSyntaxTree(tokens, clauses, dependencies) {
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
        ? { id: mainVerb.id, text: mainVerb.original, gloss: mainVerb.glossEs, role: cl.isCopulative ? 'Verbo copulativo (núcleo)' : 'Verbo principal (núcleo)' }
        : { id: null, text: '∅', gloss: 'sin verbo finito', role: 'Cláusula nominal' },
      children
    };
  });
}

export function buildGreekWordLayeredExplanation(token, dependencies) {
  const rels = dependencies.filter((d) => d.dependentId === token.id);
  const relText = rels.length ? rels.map((r) => `${r.relation} de «${r.headText}»`).join('; ') : '';

  const simpleParts = [];
  if (token.pos === 'verb') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) es una palabra de acción o estado.`);
    if (token.aspect === 'perfectivo') simpleParts.push('En griego el aoristo muestra el evento como una foto completa.');
    else if (token.aspect === 'imperfectivo') simpleParts.push('El tiempo muestra la acción como proceso o costumbre.');
    else if (token.aspect === 'estativo') simpleParts.push('El perfecto resalta algo hecho antes cuyo resultado sigue vigente.');
  } else if (token.case === 'nominativo') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) lleva la terminación de sujeto o atributo (nominativo).`);
  } else if (token.case === 'genitivo') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) está en genitivo: suele enlazarse con «de / desde» (pertenencia, origen, relación…).`);
  } else if (token.case === 'dativo') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) está en dativo: puede indicar «a / para», «con» (instrumento) o «en» (lugar).`);
  } else if (token.case === 'acusativo') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) está en acusativo: normalmente recibe la acción del verbo o marca dirección tras una preposición.`);
  } else if (token.case === 'vocativo') {
    simpleParts.push(`«${token.original}» (${token.glossEs}) está en vocativo: sirve para llamar directamente a alguien.`);
  } else {
    simpleParts.push(`«${token.original}» (${token.glossEs}) funciona como ${token.pos}.`);
  }
  if (token.alternatives.length) {
    simpleParts.push(`Tiene ${token.alternatives.length} matiz(ces) o ambigüedad(es) morfológica(s) que conviene revisar.`);
  }

  const intermediate = [
    `${token.morphAnalysisEs || token.pos}.`,
    relText ? `Relación inferida/registrada: ${relText}.` : '',
    token.aspect ? `Aspecto verbal: ${token.aspect}.` : '',
    token.verbClass ? `Clase verbal: ${token.verbClass}.` : ''
  ].filter(Boolean).join(' ');

  const technical = [
    `Código: ${token.morphCode || 'sin código'} (${token.source}).`,
    `Lema: ${token.lemma} | Normalizado: ${token.normalizedLemma} | Strong: ${token.strongsId}.`,
    token.aspect ? `Aspecto=${token.aspect}, Voz=${token.voice || 'N/A'}, Modo=${token.mood || 'N/A'}.` : '',
    rels.length ? `Deps: ${rels.map((r) => `${r.relation}->${r.headText} [${r.sourceType}]`).join(', ')}.` : 'Sin dependencia directa asignada.'
  ].filter(Boolean).join(' ');

  return buildLayeredExplanation({
    [EXPLANATION_LEVELS.SIMPLE.toLowerCase()]: simpleParts.join(' '),
    simple: simpleParts.join(' '),
    intermediate,
    technical
  });
}
