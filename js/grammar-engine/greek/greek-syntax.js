import { getMaculaRoleSpanish } from '../../syntax-analyzer.js';
import { EXPLANATION_LEVELS } from '../core/constants.js';
import { buildLayeredExplanation } from '../core/explanation-builder.js';
import { buildFormalSyntaxGraph, evaluateSyntaxScore } from '../math/syntax-evaluator.js';
import { checkGreekPrepCaseConstraint } from '../math/constraint-engine.js';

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
 * Detecta pares de conjunciones correlativas en griego (τε…καί, μέν…δέ, οὔτε…οὔτε, μήτε…μήτε, εἴτε…εἴτε).
 */
export function detectGreekCorrelativePairs(tokens = []) {
  const pairs = [];
  const used = new Set();
  for (let i = 0; i < tokens.length; i++) {
    if (used.has(i)) continue;
    const t = tokens[i];
    const k = normGreekKey(t.normalizedLemma || t.lemma);
    if (k === 'τε') {
      const mateIdx = tokens.findIndex((n, idx) => idx > i && idx - i <= 8 && normGreekKey(n.normalizedLemma || n.lemma) === 'και');
      if (mateIdx > i) {
        used.add(i);
        used.add(mateIdx);
        pairs.push({ type: 'TE_KAI', first: t, second: tokens[mateIdx], firstIndex: i, secondIndex: mateIdx, label: 'Correlativa τε … καί (coordinación estrecha)' });
      }
    } else if (k === 'μεν') {
      const mateIdx = tokens.findIndex((n, idx) => idx > i && idx - i <= 14 && normGreekKey(n.normalizedLemma || n.lemma) === 'δε');
      if (mateIdx > i) {
        used.add(i);
        used.add(mateIdx);
        pairs.push({ type: 'MEN_DE', first: t, second: tokens[mateIdx], firstIndex: i, secondIndex: mateIdx, label: 'Correlativa μέν … δέ (contraste / equilibrio)' });
      }
    } else if (k === 'ουτε' || k === 'μητε' || k === 'ειτε') {
      const mateIdx = tokens.findIndex((n, idx) => idx > i && idx - i <= 10 && normGreekKey(n.normalizedLemma || n.lemma) === k);
      if (mateIdx > i) {
        used.add(i);
        used.add(mateIdx);
        pairs.push({ type: k.toUpperCase(), first: t, second: tokens[mateIdx], firstIndex: i, secondIndex: mateIdx, label: `Correlativa ${t.original} … ${tokens[mateIdx].original}` });
      }
    }
  }
  return pairs;
}

/**
 * Segmenta un versículo griego en cláusulas sin dividir automáticamente cada καί,
 * respetando coordinaciones correlativas (τε…καί, μέν…δέ) y reconociendo cláusulas
 * de infinitivo articular (εἰς τό, ἐν τῷ, διὰ τό, πρὸ τοῦ + infinitivo).
 */
export function segmentGreekClauses(tokens, maculaMap = new Map()) {
  if (!tokens.length) return [];
  const clauses = [];
  let current = [];
  const correlatives = detectGreekCorrelativePairs(tokens);
  const protectedKaiIndices = new Set(
    correlatives.filter((p) => p.type === 'TE_KAI').map((p) => p.secondIndex)
  );

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const normKey = normGreekKey(t.normalizedLemma || t.lemma);
    const isBoundaryConj = t.pos === 'conjunction' && CLAUSE_BOUNDARY_LEMMAS.has(normKey);
    const ahead = tokens.slice(i + 1, Math.min(tokens.length, i + 7));
    const aheadHasFiniteVerb = ahead.some((n) => n.isFiniteVerb || n.isCopulativeLemma);
    const prevHasVerb = current.some((n) => n.isFiniteVerb || n.isCopulativeLemma);

    // ¿Inicia aquí una cláusula subordinada de infinitivo articular (prep + art neutro + inf)?
    const startsArticularInfClause =
      current.length >= 3 &&
      prevHasVerb &&
      t.pos === 'preposition' &&
      ['εισ', 'εν', 'δια', 'προ', 'μετα'].includes(normKey) &&
      tokens[i + 1]?.pos === 'article' &&
      tokens[i + 1]?.gender === 'neutro' &&
      tokens[i + 2]?.pos === 'infinitive';

    // Para καί: NUNCA partir si cierra un par correlativo τε…καί,
    // y solo partir si hay un verbo finito próximo o una cláusula nominal clara con preposición
    const kaiStartsNewClause = (() => {
      if (normKey !== 'και') return false;
      if (protectedKaiIndices.has(i)) return false;
      if (aheadHasFiniteVerb) {
        // Verificar si el verbo pertenece realmente a una nueva cláusula y no a un predicado compartido
        const nextContent = ahead[0];
        const nextIsCoordPair = nextContent && ['noun', 'adjective'].includes(nextContent.pos) &&
          current.length > 0 && current[current.length - 1].case === nextContent.case &&
          current[current.length - 1].pos === nextContent.pos &&
          !ahead.slice(1, 3).some((n) => n.isFiniteVerb);
        if (nextIsCoordPair) return false;
        return true;
      }
      // En nominalizaciones claras: ... y el cetro de justicia (con prep o nuevo artículo + sustantivo en nom)
      const looksLikeNewNominalClause =
        prevHasVerb &&
        ahead.length >= 2 &&
        (ahead[0].pos === 'noun' || ahead[0].pos === 'article') &&
        ahead.slice(1, 4).some((n) => n.pos === 'preposition' || normGreekKey(n.normalizedLemma || n.lemma) === 'επανω');
      return looksLikeNewNominalClause;
    })();

    // Para μέν…δέ: evitar que δέ parta una coordinación nominal muy corta sin verbo
    const isDeAfterMen = normKey === 'δε' && correlatives.some((p) => p.type === 'MEN_DE' && p.secondIndex === i);

    const startsSubClause =
      current.length >= 2 &&
      (
        startsArticularInfClause ||
        (isBoundaryConj && (
          normKey === 'και'
            ? kaiStartsNewClause
            : (normKey === 'γαρ' || normKey === 'δε' ? (prevHasVerb || current.length >= 4 || isDeAfterMen) : true)
        )) ||
        (t.pos === 'pronoun' && t.pronounType === 'relativo')
      );

    // No partir en γάρ/δέ pospositiva en posición 1-2 de la misma cláusula
    const isPostpositiveOpening = (normKey === 'γαρ' || normKey === 'δε' || normKey === 'ουν' || normKey === 'μεν' || normKey === 'τε') && current.length <= 2;

    if (startsSubClause && !isPostpositiveOpening) {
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

  // Detectar cláusula de infinitivo articular
  if (
    slice.length >= 3 &&
    slice[0]?.pos === 'preposition' &&
    slice[1]?.pos === 'article' &&
    slice[1]?.gender === 'neutro' &&
    slice[2]?.pos === 'infinitive'
  ) {
    const pKey = normGreekKey(slice[0].normalizedLemma || slice[0].lemma);
    connector = `${slice[0].original} ${slice[1].original}`;
    if (pKey === 'εισ') type = 'subordinada infinitiva (finalidad / resultado)';
    else if (pKey === 'εν') type = 'subordinada infinitiva (temporal)';
    else if (pKey === 'δια') type = 'subordinada infinitiva (causal)';
    else if (pKey === 'προ') type = 'subordinada infinitiva (temporal anterior)';
    else type = 'subordinada infinitiva articular';
  } else if (first && (first.pos === 'conjunction' || (first.pos === 'pronoun' && first.pronounType === 'relativo'))) {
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
    slice.find((t) => maculaMap.get(t.id)?.role !== 'p' && t.case === 'nominativo' && t.pos !== 'article' && hasPrecedingArt(slice, t)) ||
    slice.find((t) => maculaMap.get(t.id)?.role !== 'p' && t.case === 'nominativo' && t.pos !== 'article' && (!copulative || t.id !== slice.find((x) => x.case === 'nominativo' && !hasPrecedingArt(slice, x))?.id)) ||
    slice.find((t) => maculaMap.get(t.id)?.role !== 'p' && t.case === 'nominativo' && t.pos !== 'article');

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
  const clauseByWord = new Map();
  for (const cl of clauses) {
    for (const wId of cl.wordIds) {
      clauseByWord.set(wId, cl);
      if (cl.mainVerbId) mainVerbByWord.set(wId, cl.mainVerbId);
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const mac = maculaMap.get(t.id);
    const macRole = mac?.role ? getMaculaRoleSpanish(mac.role) : null;

    // 1. Artículo -> nominal/participio/adjetivo concordante siguiente (sin cruzar fronteras)
    if (t.pos === 'article') {
      let target = null;
      for (const n of tokens.slice(i + 1, Math.min(tokens.length, i + 4))) {
        if (n.isFiniteVerb || (n.pos === 'conjunction' && CLAUSE_BOUNDARY_LEMMAS.has(normGreekKey(n.normalizedLemma || n.lemma)))) break;
        if (
          (n.pos === 'noun' || n.pos === 'adjective' || n.pos === 'participle' || n.pos === 'infinitive') &&
          (!t.case || !n.case || t.case === n.case || n.pos === 'infinitive') &&
          (!t.number || !n.number || t.number === n.number || n.pos === 'infinitive') &&
          (!t.gender || !n.gender || t.gender === n.gender || n.pos === 'infinitive')
        ) {
          target = n;
          break;
        }
      }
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
          const cl = clauseByWord.get(t.id);
          const hasArt = hasPrecedingArt(tokens, t);
          let relation = head.isCopulativeLemma ? 'sujeto o predicado nominal' : 'sujeto (candidato)';
          let alternatives = head.isCopulativeLemma
            ? ['sujeto de la cláusula copulativa', 'predicado nominal', 'aposición']
            : ['sujeto principal', 'aposición a otro nominativo'];
          let rule = 'Caso nominativo junto a verbo finito';
          let evidence = `«${t.original}» está en nominativo en la cláusula de «${head.original}».`;

          if (head.isCopulativeLemma && cl && cl.subjectId && cl.predicateId && cl.subjectId !== cl.predicateId) {
            if (t.id === cl.predicateId && !hasArt) {
              relation = 'predicado nominal anartro (probable)';
              rule = 'Predicado nominal anartro con verbo copulativo';
              evidence = `«${t.original}» está en nominativo sin artículo junto a «${head.original}», mientras que otro nominativo en la misma cláusula lleva artículo.`;
              alternatives = ['predicado nominal cualitativo', 'predicado nominal definido por contexto', 'predicado nominal indefinido'];
            } else if (t.id === cl.subjectId) {
              relation = hasArt ? 'sujeto (término articulado)' : 'sujeto (probable)';
              rule = hasArt ? 'Sujeto articulado en cláusula copulativa' : 'Nominativo sujeto en cláusula copulativa';
              evidence = hasArt
                ? `«${t.original}» está en nominativo acompañado de su artículo en la cláusula copulativa de «${head.original}».`
                : `«${t.original}» figura como candidato a sujeto en la cláusula de «${head.original}».`;
              alternatives = ['sujeto de la cláusula copulativa', 'predicado nominal (si el contexto lo exigiera)'];
            }
          }

          deps.push({
            dependentId: t.id,
            dependentText: t.original,
            headId: head.id,
            headText: head.original,
            relation,
            rule,
            evidence,
            sourceType: 'INFERENCIA_MORFOLOGICA',
            alternatives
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
          compatibility: 0.80,
          alternatives: ['posesión / pertenencia', 'relación general', 'origen / fuente', 'partitivo', 'subjetivo vs. objetivo (si el núcleo expresa acción)']
        });
      }
    }

    // 5. Participio -> sustantivo/adjetivo/artículo concordante o verbo principal
    if (t.pos === 'participle') {
      const verbId = mainVerbByWord.get(t.id);
      const verbHead = verbId ? tokens.find((x) => x.id === verbId) : null;
      const agreeingNominal = tokens
        .slice(Math.max(0, i - 8), i)
        .reverse()
        .find((n) => (n.pos === 'noun' || n.pos === 'adjective' || n.pos === 'pronoun') &&
          n.case && t.case && n.case === t.case &&
          (!n.number || !t.number || n.number === t.number) &&
          (!n.gender || !t.gender || n.gender === t.gender));
      if (agreeingNominal) {
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: agreeingNominal.id,
          headText: agreeingNominal.original,
          relation: 'participio concordante',
          rule: 'Concordancia caso/género/número del participio',
          evidence: `«${t.original}» (${t.case || ''}, ${t.number || ''}, ${t.gender || ''}) concuerda con «${agreeingNominal.original}».`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          compatibility: 0.85,
          alternatives: ['circunstancial (temporal/causal/instrumental/concesivo)', 'atributivo', 'suplementario']
        });
      } else if (verbHead) {
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: verbHead.id,
          headText: verbHead.original,
          relation: 'participio dependiente verbal',
          rule: 'Participio adjunto al verbo principal',
          evidence: `«${t.original}» modifica o acompaña a «${verbHead.original}».`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          compatibility: 0.76,
          alternatives: ['circunstancial', 'suplementario', 'sustantivado']
        });
      }
    }

    // 6. Infinitivo articular -> relación con preposición / verbo
    if (t.pos === 'infinitive') {
      const art = tokens.slice(Math.max(0, i - 3), i).reverse().find((n) => n.pos === 'article' && n.gender === 'neutro');
      const prep = art ? tokens.slice(Math.max(0, tokens.indexOf(art) - 2), tokens.indexOf(art)).reverse().find((n) => n.pos === 'preposition') : null;
      if (prep && art) {
        const regCheck = checkGreekPrepCaseConstraint(prep.normalizedLemma, 'acusativo');
        deps.push({
          dependentId: t.id,
          dependentText: t.original,
          headId: prep.id,
          headText: `${prep.original} ${art.original}`,
          relation: 'construcción infinitiva articular',
          rule: 'Preposición + artículo neutro + infinitivo',
          evidence: `Secuencia «${prep.original} ${art.original} ${t.original}». ${regCheck.reason}`,
          sourceType: 'INFERENCIA_MORFOLOGICA',
          compatibility: 0.88,
          alternatives: normGreekKey(prep.normalizedLemma) === 'εισ'
            ? ['finalidad («para / a fin de»)', 'resultado («de modo que»)', 'propósito/resultado mixto']
            : ['cláusula subordinada infinitiva']
        });
      }
    }
  }

  // 7. Pares de conjunciones correlativas (τε…καί, μέν…δέ)
  const correlatives = detectGreekCorrelativePairs(tokens);
  for (const cp of correlatives) {
    deps.push({
      dependentId: cp.second.id,
      dependentText: cp.second.original,
      headId: cp.first.id,
      headText: cp.first.original,
      relation: `conjunción correlativa (${cp.type})`,
      rule: 'Emparejamiento correlativo griego',
      evidence: `«${cp.first.original}» enlaza correlativamente con «${cp.second.original}» (${cp.label}).`,
      sourceType: 'INFERENCIA_SINTACTICA',
      compatibility: 0.90,
      alternatives: []
    });
  }

  return deps;
}

export function buildGreekSyntaxGraph(tokens, clauses, dependencies) {
  return buildFormalSyntaxGraph({ tokens, clauses, dependencies, language: 'greek' });
}

export function evaluateGreekClauseSyntaxScore(clause, dependencies = []) {
  const wSet = new Set(clause?.wordIds || []);
  const relevant = dependencies.filter((d) => wSet.has(d.dependentId) || wSet.has(d.headId));
  const relItems = relevant.map((d) => ({
    key: d.relation.includes('preposicional') ? 'prepositional_regimen'
      : d.relation.includes('participio') ? 'participle_function'
      : d.relation.includes('infinitiv') ? 'infinitive_function'
      : d.relation.includes('correlativa') ? 'correlative_pair'
      : d.relation.includes('sujeto') || d.relation.includes('predicado') ? 'subject_predicate'
      : d.relation.includes('determinante') || d.relation.includes('sustantivador') ? 'agreement'
      : d.relation.includes('dativo') || d.relation.includes('objeto') ? 'complement'
      : 'dependency',
    label: `${d.dependentText} → ${d.headText} (${d.relation})`,
    compatibility: Number.isFinite(d.compatibility) ? d.compatibility : (d.sourceType === 'DATO_DE_CORPUS' ? 0.95 : 0.78)
  }));
  return evaluateSyntaxScore(relItems);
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
    const predRel = rels.find((r) => /predicado nominal/i.test(r.relation || '') && !/sujeto o predicado/i.test(r.relation || ''));
    const subjRel = rels.find((r) => /sujeto/i.test(r.relation || '') && !/sujeto o predicado/i.test(r.relation || ''));
    if (predRel) {
      const hasDet = dependencies.some((d) => d.headId === token.id && d.relation === 'determinante');
      simpleParts.push(`«${token.original}» (${token.glossEs}) está en caso nominativo${hasDet ? '' : ' sin artículo'} y funciona aquí como predicado nominal junto al verbo «${predRel.headText}».`);
    } else if (subjRel) {
      simpleParts.push(`«${token.original}» (${token.glossEs}) está en caso nominativo y funciona aquí como sujeto respecto al verbo «${subjRel.headText}».`);
    } else {
      simpleParts.push(`«${token.original}» (${token.glossEs}) lleva la terminación de sujeto o atributo (nominativo).`);
    }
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
