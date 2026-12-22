import {
  EVIDENCE_TYPE,
  ENGINE_VERSION,
  DATA_SCHEMA_VERSION,
  MULTIPLE_VALID_INTERPRETATIONS_POLICY
} from '../core/constants.js';
import { normalizeVerseTexts } from '../core/normalization-engine.js';
import { createEvidence, createMissingDataNotice } from '../core/evidence-engine.js';
import { createHypothesis, compareHypothesisGroups } from '../core/hypothesis-engine.js';
import { evaluateRules } from '../core/rule-engine.js';
import { ReasoningTrace } from '../core/reasoning-trace.js';
import { buildSentenceExplanationSummary } from '../core/explanation-builder.js';
import { buildGrammaticalTranslations } from '../core/translation-engine.js';
import { buildClauseAnalyses } from '../core/clause-analysis-builder.js';
import { parseHebrewMorphology } from './hebrew-morphology.js';
import { HEBREW_RULES } from './hebrew-rules-kb.js';
import {
  segmentHebrewClauses,
  buildHebrewDependencies,
  buildHebrewSyntaxTree,
  buildHebrewSyntaxGraph,
  evaluateHebrewClauseSyntaxScore,
  buildHebrewWordLayeredExplanation,
  getHebrewPrepSenses
} from './hebrew-syntax.js';
import { evaluateHebrewPreposition } from '../math/preposition-evaluator.js';
import { evaluateSemanticScore, lookupRealLexicalStats } from '../math/semantic-evaluator.js';
import { evaluateContextScore, computePassageLemmaPattern } from '../math/context-evaluator.js';
import { EPISTEMIC_LAYERS, MATH_ENGINE_VERSION, round4 } from '../math/math-config.js';
import {
  analyzeHebrewRootProfile,
  detectHebrewPoeticParallelism,
  evaluateHebrewConstructChain
} from './hebrew-evaluator.js';

/**
 * Motor Gramatical Experto independiente para Hebreo Bíblico (AT / Texto Masorético).
 * Declara honestamente que el repositorio NO dispone de un corpus sintáctico
 * anotado para hebreo equivalente a MACULA NT.
 */
export function runHebrewExpertAnalysis(words = [], options = {}) {
  const verseId = options.verseId || 'unknown';
  const trace = new ReasoningTrace({
    verseId,
    language: 'hebrew',
    engineVersion: ENGINE_VERSION,
    policy: 'MULTIPLE_VALID_INTERPRETATIONS_POLICY'
  });

  const texts = normalizeVerseTexts(words, 'hebrew');
  const tokens = words.map((w) => parseHebrewMorphology(w));

  trace.record(
    'DATOS',
    'Normalización no destructiva y morfología hebrea (RTL)',
    `Se analizaron ${tokens.length} unidad(es) hebreas conservando vocalización (niqqud), acentos de cantilación, maqaf y sof pasuq.`,
    { wordIds: tokens.map((t) => t.id), kind: 'DATA' }
  );

  const lexicon = options.lexicon || null;
  const lemmaIndex = options.lemmaIndex || null;
  const passageWords = Array.isArray(options.passageWords) ? options.passageWords : [];
  const authorStats = options.authorStats || null;

  const clauses = segmentHebrewClauses(tokens);
  const dependencies = buildHebrewDependencies(tokens, clauses);
  const syntaxTree = buildHebrewSyntaxTree(tokens, clauses, dependencies);
  const syntaxGraph = buildHebrewSyntaxGraph(tokens, clauses, dependencies);
  const hebrewParallelism = detectHebrewPoeticParallelism(clauses, tokens);
  const clauseSyntaxScores = clauses.map((cl) => ({
    clauseId: cl.id,
    ...evaluateHebrewClauseSyntaxScore(cl, dependencies)
  }));
  const ruleRun = evaluateRules(HEBREW_RULES, { tokens, clauses, dependencies }, trace);

  const evalHebContext = (tok, immediateVal = 0.72) => {
    const passageStat = passageWords.length ? computePassageLemmaPattern(tok?.lemma, tok?.consonantalLemma, passageWords) : { available: false };
    const cp = passageStat.available ? Math.min(0.95, 0.55 + Math.min(passageStat.count, 5) * 0.08) : null;
    const ca = authorStats && tok?.consonantalLemma && Number.isFinite(authorStats[tok.consonantalLemma])
      ? Math.min(0.95, 0.55 + Math.min(authorStats[tok.consonantalLemma], 5) * 0.07)
      : null;
    return evaluateContextScore({
      immediateScore: immediateVal,
      passageScore: cp,
      authorScore: ca,
      immediateNote: 'Evaluado dentro de la cláusula hebrea y unidades contiguas.',
      passageNote: passageStat.available
        ? `Frecuencia real en el capítulo/pasaje cargado: ${passageStat.count}/${passageStat.totalWords} palabras.`
        : 'Sin corpus de capítulo cargado; peso redistribuido.',
      authorNote: ca !== null ? 'Ocurrencias reales del autor cargadas.' : 'Sin corpus del autor cargado; peso redistribuido.'
    });
  };

  const constructions = [];
  const hypotheses = [];
  const contradictions = [];
  const missingDataNotices = [];

  // Transparencia obligatoria sobre falta de corpus sintáctico anotado hebreo
  missingDataNotices.push(createMissingDataNotice({
    category: 'CORPUS_SINTACTICO_HEBREO',
    missingItem: 'Corpus sintáctico anotado de hebreo bíblico (tipo ETCBC/MACULA OT)',
    whatCannotBeDetermined: 'El repositorio incluye morfología AT (hgib) y Diccionario Strong hebreo, pero NO incluye árboles sintácticos hebreos preanotados; las dependencias entre cláusulas y constituyentes se infieren mediante reglas.',
    openAlternatives: ['Valores contextuales exactos de Qatal/Yiqtol', 'Relaciones semánticas de cadenas constructas', 'Foco informativo exacto en cláusulas X–Verbo'],
    howToImprove: 'Integrar localmente un corpus sintáctico hebreo con licencia compatible (p. ej. ETCBC/BHSA o Open Hebrew Bible anotado) si se desea confirmación por corpus.'
  }));
  trace.record(
    'LIMITACIONES',
    'Sin corpus sintáctico hebreo anotado',
    'Las relaciones sintácticas hebreas son inferencias locales basadas en reglas sobre morfología hgib y orden de palabras.',
    { kind: 'MISSING' }
  );

  // A. Cadenas constructas con alternativas semánticas abiertas
  const ccRule = ruleRun.applied.find((r) => r.ruleId === 'heb_construct_chain');
  if (ccRule && Array.isArray(ccRule.data)) {
    for (const chain of ccRule.data) {
      const span = chain.map((t) => t.original).join(' ');
      const topic = `Relación en la cadena constructa «${span}»`;
      constructions.push({
        id: `const_heb_cc_${chain[0].id}`,
        title: `Cadena constructa («${span}»)`,
        type: 'CADENA_CONSTRUCTA',
        wordIds: chain.map((t) => t.id),
        ruleId: 'heb_construct_chain',
        sourceType: 'INFERENCIA_POR_REGLAS'
      });
      const ccEval = evaluateHebrewConstructChain(chain, 0.68);
      hypotheses.push(
        createHypothesis({
          id: `hyp_cc_pos_${chain[0].id}`,
          scope: 'PHRASE',
          category: 'SINTAXIS',
          topic,
          label: 'Relación de pertenencia o vínculo',
          proposal: `El hebreo no usa una palabra aparte para decir de. En lugar de eso, enlaza las palabras en estado constructo: la primera se apoya en la siguiente.\n\nEn esta lectura, «${span}» expresa pertenencia o relación cercana entre las palabras enlazadas, igual que la casa del rey.`,
          targetWordIds: chain.map((t) => t.id),
          supportingRules: ['heb_construct_chain'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Palabras enlazadas en estado constructo', detail: 'Esta cadena une las palabras una tras otra para formar una unidad sintáctica y semántica.', ruleId: 'heb_construct_chain' })],
          translationImpact: `Se lee en español enlazando con de: «${chain.map((t) => t.glossEs).join(' de ')}».`,
          mathInputs: { S: ccEval.candidates.find((c) => c.id === 'possession_relation')?.score ?? null }
        }),
        createHypothesis({
          id: `hyp_cc_attr_${chain[0].id}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: 'Relación de cualidad, material u origen',
          proposal: `Como el hebreo bíblico utiliza pocos adjetivos independientes, con frecuencia emplea el estado constructo para describir cualidad, material u origen.\n\nDe ese modo, «${span}» también admite leerse como una característica o procedencia.`,
          targetWordIds: chain.map((t) => t.id),
          supportingRules: ['heb_construct_chain'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'El enlace hebreo admite varios matices', detail: 'La forma escrita de una cadena constructa no fija por sí sola si expresa pertenencia, cualidad u origen; el contexto ayuda a decidir.', ruleId: 'heb_construct_chain' })],
          translationImpact: 'Admite leerlo describiendo origen o característica, por ejemplo procedente de o propio de.',
          mathInputs: { S: ccEval.candidates.find((c) => c.id === 'attribute_origin')?.score ?? null }
        })
      );
    }
  }

  // B. Infinitivo absoluto enfático
  const infAbsRule = ruleRun.applied.find((r) => r.ruleId === 'heb_cognate_infinitive_absolute');
  if (infAbsRule && Array.isArray(infAbsRule.data)) {
    for (const h of infAbsRule.data) {
      const span = `${h.inf.original} ${h.verb.original}`;
      constructions.push({
        id: `const_heb_infabs_${h.inf.id}`,
        title: `Infinitivo absoluto enfático («${span}»)`,
        type: 'INFINITIVO_ABSOLUTO_ENFATICO',
        wordIds: [h.inf.id, h.verb.id],
        ruleId: 'heb_cognate_infinitive_absolute',
        sourceType: 'DATO_DE_CORPUS + REGLA'
      });
    }
  }

  // C. Plural formal אֱלֹהִים + verbo singular
  const elohimRule = ruleRun.applied.find((r) => r.ruleId === 'heb_elohim_agreement');
  if (elohimRule && elohimRule.data) {
    const eTok = elohimRule.data.elohim[0];
    const vTok = elohimRule.data.vSing[0];
    const topic = `Concordancia de «${eTok.original}» (morf. plural) con «${vTok.original}» (3.ª sg.)`;
    constructions.push({
      id: `const_heb_elohim_${eTok.id}`,
      title: `Plural morfológico con verbo singular («${vTok.original} ${eTok.original}»)`,
      type: 'CONCORDANCIA_ELOHIM',
      wordIds: [eTok.id, vTok.id],
      ruleId: 'heb_elohim_agreement',
      sourceType: 'DATO_DE_CORPUS + REGLA'
    });
    hypotheses.push(
      createHypothesis({
        id: `hyp_elohim_sg_${eTok.id}`,
        scope: 'CLAUSE',
        category: 'CONSTRUCCION',
        topic,
        label: 'Forma plural de grandeza unida a un verbo en singular',
        proposal: `En hebreo, la palabra «${eTok.original}» termina en una forma que normalmente indica varios, es decir, plural. Sin embargo, el verbo que la acompaña, «${vTok.original}», está escrito en singular, como hablando de uno solo.\n\nImagina que en un idioma antiguo alguien usara una forma plural de respeto para hablar de una persona muy grande o importante, igual que en español decimos usted o sus majestades, pero mantuviera el verbo hablando de uno solo. Por eso el idioma trata al protagonista como una unidad.`,
        targetWordIds: [eTok.id, vTok.id],
        supportingRules: ['heb_elohim_agreement'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'El verbo habla claramente de uno solo', detail: `La forma de «${vTok.original}» pide un protagonista singular, lo que confirma que el escritor concibe la acción como realizada por uno solo.`, wordIds: [vTok.id] })],
        translationImpact: `Se traduce como una sola persona realizando la acción: Dios «${vTok.glossEs}».`
      }),
      createHypothesis({
        id: `hyp_elohim_note_${eTok.id}`,
        scope: 'CLAUSE',
        category: 'MORFOLOGIA',
        topic,
        label: 'Nota sobre la terminación plural de la palabra',
        proposal: `Si miramos únicamente la forma exterior de la palabra «${eTok.original}» aislada del verbo, su terminación corresponde al dibujo típico del plural en hebreo.\n\nConocer este detalle ayuda a entender el idioma tal como está escrito, sin olvidar nunca que las palabras trabajan en equipo con su verbo.`,
        targetWordIds: [eTok.id],
        supportingRules: ['heb_elohim_agreement'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Terminación plural visible', detail: 'La terminación masculina plural sí está presente en la escritura de la palabra.', wordIds: [eTok.id] })],
        difficulties: ['Esta terminación por sí sola no permite traducir la frase en plural cuando el verbo y la historia alrededor hablan claramente de uno solo.'],
        translationImpact: 'No cambia el verbo en singular; solo explica un rasgo curioso del hebreo.'
      })
    );
  }

  // D. Verbos Qatal / Yiqtol: evaluados por cláusula para cubrir cada oración del versículo
  const flexVerbsAll = tokens.filter((t) => t.pos === 'verb' && (t.conjugation === 'qatal' || t.conjugation === 'yiqtol'));
  const flexVerbs = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return flexVerbsAll.filter((v) => set.has(v.id)).slice(0, 2);
      })
    : flexVerbsAll.slice(0, 3);
  for (const v of flexVerbs) {
    const topic = `Valor de la conjugación ${v.conjugation.toUpperCase()} en «${v.original}»`;
    const isQatal = v.conjugation === 'qatal';
    hypotheses.push(
      createHypothesis({
        id: `hyp_heb_v1_${v.id}`,
        scope: 'WORD',
        category: 'VERBOS',
        topic,
        label: isQatal ? 'Acción terminada o pasada' : 'Acción abierta o futura',
        proposal: isQatal
          ? `El hebreo no divide los verbos exactamente como un calendario español; se fija primero en si una acción se mira como ya cerrada o todavía abierta. El molde llamado qatal presenta «${v.original}» como un hecho ya completado, parecido a tomar una foto de algo que ya terminó en el pasado.`
          : `El molde llamado yiqtol presenta «${v.original}» como una acción todavía abierta, en marcha o que aún va a ocurrir. Es parecido a mirar hacia adelante o ver un proceso que no se ha cerrado todavía.`,
        targetWordIds: [v.id],
        supportingRules: ['heb_verbal_system_aspect'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: `Molde verbal ${isQatal ? 'qatal de acción cerrada' : 'yiqtol de acción abierta'}`, detail: 'En los relatos normales del hebreo, esta forma suele traducirse con naturalidad en español como pasado cuando es qatal, o como futuro cuando es yiqtol.', wordIds: [v.id] })],
        translationImpact: isQatal ? `Se suele traducir como pasado simple: «${v.glossEs}».` : `Se suele traducir como futuro o acción en marcha.`
      }),
      createHypothesis({
        id: `hyp_heb_v2_${v.id}`,
        scope: 'WORD',
        category: 'VERBOS',
        topic,
        label: isQatal ? 'Estado firme o verdad general' : 'Costumbre o posibilidad (suele o puede)',
        proposal: isQatal
          ? `En verbos que describen una condición o en textos poéticos y de sabiduría, este mismo molde qatal en «${v.original}» puede indicar un estado que sigue vigente o una verdad ya comprobada, como decir ya se sabe o permanece firme.`
          : `En distintos tipos de texto, este mismo molde yiqtol en «${v.original}» también expresa costumbres repetidas, consejos o posibilidades, parecido a decir suele hacer, puede ocurrir o debe hacerse.`,
        targetWordIds: [v.id],
        supportingRules: ['heb_verbal_system_aspect'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'El verbo hebreo va más allá del reloj', detail: 'Tanto qatal como yiqtol muestran cómo enfoca la acción el escritor, no únicamente una fecha fija en el calendario.', ruleId: 'heb_verbal_system_aspect' })],
        translationImpact: isQatal ? 'En español puede sonar natural en presente o expresando un resultado firme.' : 'En español puede expresarse como costumbre, permiso o posibilidad.'
      })
    );
  }

  // E. Preposiciones inseparables polisémicas evaluadas con P(H) = f(prefijo, forma, estado, sufijo, sintaxis, contexto)
  const prepEvaluations = [];
  const insepPrepsAll = tokens.filter((t) => t.pos === 'preposition' && t.isInseparablePrefix);
  const insepPreps = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return insepPrepsAll.filter((p) => set.has(p.id)).slice(0, 3);
      })
    : insepPrepsAll.slice(0, 4);
  for (const p of insepPreps) {
    const pIdx = tokens.indexOf(p);
    const govTok = pIdx >= 0 ? tokens[pIdx + 1] || null : null;
    const cl = clauses.find((c) => c.wordIds.includes(p.id));
    const mainVerb = cl?.mainVerbId ? tokens.find((t) => t.id === cl.mainVerbId) : null;
    const clausePos = cl ? cl.wordIds.indexOf(p.id) : 0;
    const pEval = evaluateHebrewPreposition({ prepToken: p, governedToken: govTok, mainVerb, clausePosition: clausePos });
    prepEvaluations.push({ prepId: p.id, span: govTok ? `${p.original}${govTok.original}` : p.original, ...pEval });
    const ctxInfo = evalHebContext(govTok || p, 0.70);
    const lexStats = lookupRealLexicalStats(govTok || p, { lexicon, lemmaIndex, language: 'hebrew' });

    const topic = `Valor contextual del prefijo preposicional «${p.original}»`;
    const candidates = pEval.candidates.length ? pEval.candidates : getHebrewPrepSenses(p.prefixKind).slice(0, 3).map((lbl, i) => ({ senseId: `s${i}`, label: lbl, score: 0.70, factors: {} }));
    candidates.slice(0, 3).forEach((cand, idx) => {
      const semEval = evaluateSemanticScore({
        documented: Boolean(p.glossEs && p.glossEs !== 'sin dato'),
        constructionCompatibility: cand.score ?? 0.70,
        corpusFreq: lexStats.corpusFreq
      });
      hypotheses.push(
        createHypothesis({
          id: `hyp_heb_prep_${p.id}_${idx}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: cand.label,
          proposal: `En hebreo, las preposiciones inseparables se prefijan a la palabra siguiente y cubren varios matices según estado constructo, sufijo, verbo y contexto. Aquí «${p.original}» admite el sentido de ${cand.label}.`,
          targetWordIds: [p.id, govTok?.id].filter(Boolean),
          favorableEvidence: [createEvidence({
            type: EVIDENCE_TYPE.RULE,
            label: `Compatibilidad contextual de «${p.original}»`,
            detail: pEval.naturalSummary,
            wordIds: [p.id],
            evidenceKey: `heb_prep|${p.id}|${cand.senseId}`
          })],
          translationImpact: `Sugiere traducir este enlace con el matiz de ${cand.label}.`,
          mathInputs: {
            M: p.morphMath?.score ?? null,
            morphCoverage: p.morphMath?.coverage ?? 0,
            S: cand.score ?? 0.70,
            L: semEval.score,
            C: ctxInfo.score
          }
        })
      );
    });
  }

  const hypothesisGroups = compareHypothesisGroups(hypotheses);
  for (const g of hypothesisGroups) {
    if (g.hasTie) {
      trace.record('EMPATES', `Empate objetivo en «${g.topic}»`, g.tieExplanation, {
        hypothesisIds: g.hypotheses.map((h) => h.id),
        kind: 'TIE'
      });
    }
  }

  const wordAnalyses = tokens.map((tok) => ({
    ...tok,
    rootProfile: analyzeHebrewRootProfile(tok),
    dependencies: dependencies.filter((d) => d.dependentId === tok.id || d.headId === tok.id),
    explanations: buildHebrewWordLayeredExplanation(tok, dependencies)
  }));

  const summaryExplanations = buildSentenceExplanationSummary({
    language: 'hebrew',
    words,
    clauses,
    constructions,
    hypothesisGroups,
    missingDataNotices
  });

  const translations = buildGrammaticalTranslations({
    words,
    language: 'hebrew',
    hypotheses
  });

  const { clauseAnalyses, verseLevelHypothesisGroups } = buildClauseAnalyses({
    language: 'hebrew',
    tokens,
    clauses,
    dependencies,
    syntaxTree,
    constructions,
    hypotheses,
    hasAnnotatedSyntaxCorpus: false
  });

  const avgMorphScore = tokens.length
    ? round4(tokens.reduce((a, t) => a + (t.morphMath?.score ?? 0), 0) / tokens.length)
    : null;
  const avgMorphCoverage = tokens.length
    ? round4(tokens.reduce((a, t) => a + (t.morphMath?.coverage ?? 0), 0) / tokens.length)
    : 0;

  const epistemicLayers = {
    [EPISTEMIC_LAYERS.MORPHOLOGICAL_DATA]: tokens.map((t) => ({ id: t.id, form: t.original, morphCode: t.morphCode, morphScore: t.morphMath?.score ?? null, coverage: t.morphMath?.coverage ?? 0 })),
    [EPISTEMIC_LAYERS.CORPUS_DATA]: {
      hasAnnotatedSyntaxCorpus: false,
      source: 'Interlineal Hebreo AT (hgib)',
      passageWordsLoaded: passageWords.length,
      lexiconLoaded: Boolean(lexicon),
      lemmaIndexLoaded: Boolean(lemmaIndex)
    },
    [EPISTEMIC_LAYERS.GRAMMATICAL_RULES]: ruleRun.applied.map((r) => ({ ruleId: r.ruleId, name: r.name, conclusion: r.conclusion })),
    [EPISTEMIC_LAYERS.SYNTACTIC_INFERENCES]: dependencies.map((d) => ({ head: d.headText, dependent: d.dependentText, relation: d.relation })),
    [EPISTEMIC_LAYERS.SEMANTIC_INFERENCES]: prepEvaluations.map((p) => ({ span: p.span, candidates: p.candidates })),
    [EPISTEMIC_LAYERS.CONTEXTUAL_CONCLUSIONS]: hypothesisGroups.map((g) => ({ topic: g.topic, delta: g.mathComparison?.delta ?? null, hasTie: g.hasTie, bestSupportedLabel: g.bestSupportedLabel }))
  };

  return {
    verseId,
    language: 'hebrew',
    engineVersion: ENGINE_VERSION,
    mathEngineVersion: MATH_ENGINE_VERSION,
    dataSchemaVersion: DATA_SCHEMA_VERSION,
    policy: MULTIPLE_VALID_INTERPRETATIONS_POLICY,
    originalText: texts.originalText,
    vocalizedNoCant: texts.vocalizedNoCant,
    normalizedText: texts.normalizedText,
    hasAnnotatedSyntaxCorpus: false,
    annotatedCorpusName: null,
    wordAnalyses,
    clauses,
    clauseAnalyses,
    dependencies,
    syntaxTree,
    syntaxGraph,
    clauseSyntaxScores,
    hebrewParallelism,
    prepEvaluations,
    constructions,
    rulesApplied: ruleRun.applied,
    rulesSkipped: ruleRun.skipped,
    ruleConflicts: ruleRun.conflicts,
    hypotheses,
    hypothesisGroups,
    verseLevelHypothesisGroups,
    contradictions,
    missingDataNotices,
    epistemicLayers,
    mathSummary: {
      isCalibratedProbability: false,
      calibrationNote: 'Las puntuaciones Q*(H) y Δ son métricas matemáticas internas normalizadas en [0,1], NO probabilidades calibradas.',
      averageMorphScore: avgMorphScore,
      averageMorphCoverage: avgMorphCoverage,
      graphVertices: syntaxGraph.vertexCount,
      graphEdges: syntaxGraph.edgeCount,
      totalHypotheses: hypotheses.length,
      discardedHypotheses: hypotheses.filter((h) => h.status === 'DESCARTADA').length,
      ambiguousGroups: hypothesisGroups.filter((g) => g.hasTie).length
    },
    summaryExplanations,
    translations,
    trace: trace.toJSON()
  };
}
