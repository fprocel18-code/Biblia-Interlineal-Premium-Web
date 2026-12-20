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
  buildHebrewWordLayeredExplanation,
  getHebrewPrepSenses
} from './hebrew-syntax.js';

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

  const clauses = segmentHebrewClauses(tokens);
  const dependencies = buildHebrewDependencies(tokens, clauses);
  const syntaxTree = buildHebrewSyntaxTree(tokens, clauses, dependencies);
  const ruleRun = evaluateRules(HEBREW_RULES, { tokens, clauses, dependencies }, trace);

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
      hypotheses.push(
        createHypothesis({
          id: `hyp_cc_pos_${chain[0].id}`,
          scope: 'PHRASE',
          category: 'SINTAXIS',
          topic,
          label: 'Relación de posesión o pertenencia («X de Y»)',
          proposal: `El término en estado constructo se relaciona por pertenencia o vínculo con el término absoluto final.`,
          targetWordIds: chain.map((t) => t.id),
          supportingRules: ['heb_construct_chain'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Estado constructo documentado', detail: `Cadena de ${chain.length} unidades sin preposición «de».`, ruleId: 'heb_construct_chain' })],
          translationImpact: `«${chain.map((t) => t.glossEs).join(' de ')}» (posesión/relación).`
        }),
        createHypothesis({
          id: `hyp_cc_attr_${chain[0].id}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: 'Relación atributiva, de origen o cualidad',
          proposal: `En hebreo el estado constructo también suple la escasez de adjetivos expresando cualidad, material o procedencia.`,
          targetWordIds: chain.map((t) => t.id),
          supportingRules: ['heb_construct_chain'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Polivalencia semántica del constructo hebreo', detail: 'La morfología del constructo no fija una única relación semántica.', ruleId: 'heb_construct_chain' })],
          translationImpact: 'Admite traducción atributiva («… procedente de / caracterizado por …»).'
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
        label: 'Plural gramatical de intensidad/majestad con referente singular',
        proposal: `Aunque «${eTok.original}» tiene terminación plural, el verbo «${vTok.original}» en 3.ª persona singular indica concordancia con un referente concebido como unidad.`,
        targetWordIds: [eTok.id, vTok.id],
        supportingRules: ['heb_elohim_agreement'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Verbo finito en 3.ª singular', detail: `«${vTok.original}» (${vTok.morphCode}) exige sujeto gramaticalmente singular o plural de majestad/intensidad.`, wordIds: [vTok.id] })],
        translationImpact: `Se traduce como sujeto singular («Dios ${vTok.glossEs}»).`
      }),
      createHypothesis({
        id: `hyp_elohim_note_${eTok.id}`,
        scope: 'CLAUSE',
        category: 'MORFOLOGIA',
        topic,
        label: 'Observación morfológica literal (terminación plural)',
        proposal: `Desde el punto de vista estrictamente morfológico, la terminación -ִים corresponde a la flexión plural de la palabra.`,
        targetWordIds: [eTok.id],
        supportingRules: ['heb_elohim_agreement'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Flexión plural registrada', detail: `Código ${eTok.morphCode}.`, wordIds: [eTok.id] })],
        difficulties: ['No justifica por sí sola traducir en plural cuando el verbo y el contexto inmediato mantienen concordancia singular.'],
        translationImpact: 'No cambia la concordancia verbal singular; informa el rasgo morfológico.'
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
        label: isQatal ? 'Pasado / acción completada' : 'Futuro / acción incompleta',
        proposal: isQatal
          ? `«${v.original}» presenta la acción como evento concluido en el pasado.`
          : `«${v.original}» proyecta la acción como futura o aún no completada.`,
        targetWordIds: [v.id],
        supportingRules: ['heb_verbal_system_aspect'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: `Conjugación ${v.conjugation}`, detail: `${v.morphCode}.`, wordIds: [v.id] })],
        translationImpact: isQatal ? `Pasado simple («${v.glossEs}»).` : `Futuro o presente progresivo.`
      }),
      createHypothesis({
        id: `hyp_heb_v2_${v.id}`,
        scope: 'WORD',
        category: 'VERBOS',
        topic,
        label: isQatal ? 'Estativo / constatativo / gnómico' : 'Habitual / modal («puede / suele / debe»)',
        proposal: isQatal
          ? `En verbos estativos o contextos sapienciales/poéticos, Qatal puede expresar estado vigente o hecho constatado.`
          : `Yiqtol admite matices modales, deónticos o habituales según el género literario.`,
        targetWordIds: [v.id],
        supportingRules: ['heb_verbal_system_aspect'],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Sistema aspectual/modal hebreo', detail: 'Qatal y Yiqtol no se reducen exclusivamente al tiempo cronológico.', ruleId: 'heb_verbal_system_aspect' })],
        translationImpact: isQatal ? 'Puede expresarse en presente/perfecto en español.' : 'Puede expresarse como habitual o modal.'
      })
    );
  }

  // E. Preposiciones inseparables polisémicas (por cláusula)
  const insepPrepsAll = tokens.filter((t) => t.pos === 'preposition' && t.isInseparablePrefix);
  const insepPreps = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return insepPrepsAll.filter((p) => set.has(p.id)).slice(0, 2);
      })
    : insepPrepsAll.slice(0, 3);
  for (const p of insepPreps) {
    const senses = getHebrewPrepSenses(p.prefixKind);
    const topic = `Valor contextual del prefijo preposicional «${p.original}»`;
    senses.slice(0, 3).forEach((s, idx) => {
      hypotheses.push(
        createHypothesis({
          id: `hyp_heb_prep_${p.id}_${idx}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: s,
          proposal: `La preposición inseparable «${p.original}» admite valor de ${s}.`,
          targetWordIds: [p.id],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Polisemia de preposiciones inseparables hebreas', detail: `Uso documentado del prefijo ${p.prefixKind}.`, wordIds: [p.id] })],
          translationImpact: `Orientación preposicional: ${s}.`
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

  return {
    verseId,
    language: 'hebrew',
    engineVersion: ENGINE_VERSION,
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
    constructions,
    rulesApplied: ruleRun.applied,
    rulesSkipped: ruleRun.skipped,
    ruleConflicts: ruleRun.conflicts,
    hypotheses,
    hypothesisGroups,
    verseLevelHypothesisGroups,
    contradictions,
    missingDataNotices,
    summaryExplanations,
    translations,
    trace: trace.toJSON()
  };
}
