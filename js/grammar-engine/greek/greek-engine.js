import {
  EVIDENCE_TYPE,
  HYPOTHESIS_STATUS,
  ENGINE_VERSION,
  DATA_SCHEMA_VERSION,
  MULTIPLE_VALID_INTERPRETATIONS_POLICY
} from '../core/constants.js';
import { normalizeVerseTexts } from '../core/normalization-engine.js';
import { createEvidence, createContradiction, createMissingDataNotice } from '../core/evidence-engine.js';
import { createHypothesis, compareHypothesisGroups } from '../core/hypothesis-engine.js';
import { evaluateRules } from '../core/rule-engine.js';
import { ReasoningTrace } from '../core/reasoning-trace.js';
import { buildSentenceExplanationSummary } from '../core/explanation-builder.js';
import { buildGrammaticalTranslations } from '../core/translation-engine.js';
import { buildClauseAnalyses } from '../core/clause-analysis-builder.js';
import { parseGreekMorphology } from './greek-morphology.js';
import { GREEK_RULES } from './greek-rules-kb.js';
import {
  segmentGreekClauses,
  buildGreekDependencies,
  buildGreekSyntaxTree,
  buildGreekWordLayeredExplanation,
  getGreekPrepSenses
} from './greek-syntax.js';

/**
 * Motor Gramatical Experto independiente para Griego Koiné (LXX y NT).
 * Reutiliza la morfología local (CCAT/CATSS, TAGNT/HGIB) y MACULA NT cuando existe.
 */
export function runGreekExpertAnalysis(words = [], options = {}) {
  const maculaMap = options.maculaMap || new Map();
  const verseId = options.verseId || 'unknown';
  const existingLiteral = options.existingLiteral || null;

  const trace = new ReasoningTrace({
    verseId,
    language: 'greek',
    engineVersion: ENGINE_VERSION,
    policy: MULTIPLE_VALID_INTERPRETATIONS_POLICY.enabled ? 'MULTIPLE_VALID_INTERPRETATIONS_POLICY' : 'SINGLE'
  });

  const texts = normalizeVerseTexts(words, 'greek');
  const tokens = words.map((w) => parseGreekMorphology(w));

  trace.record(
    'DATOS',
    'Normalización y análisis morfológico griego',
    `Se procesaron ${tokens.length} unidad(es) griegas conservando el texto original y sin descartar ambigüedades morfológicas.`,
    { wordIds: tokens.map((t) => t.id), kind: 'DATA' }
  );

  // 1. Segmentación y dependencias sintácticas
  const clauses = segmentGreekClauses(tokens, maculaMap);
  const dependencies = buildGreekDependencies(tokens, clauses, maculaMap);
  const syntaxTree = buildGreekSyntaxTree(tokens, clauses, dependencies);
  const hasMacula = [...maculaMap.values()].some((m) => Boolean(m?.role));

  trace.record(
    'SINTAXIS',
    'Segmentación de cláusulas y dependencias',
    `${clauses.length} cláusula(s) y ${dependencies.length} relación(es) sintáctica(s) identificadas.${hasMacula ? ' Apoyado en anotaciones MACULA Greek (SBLGNT).' : ' Sin anotaciones MACULA para este libro/versículo: dependencias inferidas por reglas.'}`,
    { kind: 'DATA' }
  );

  // 2. Evaluación de reglas explícitas
  const ruleRun = evaluateRules(GREEK_RULES, { tokens, clauses, dependencies, maculaMap }, trace);

  // 3. Generación de construcciones destacadas e hipótesis alternativas
  const hypotheses = [];
  const contradictions = [];
  const missingDataNotices = [];
  const constructions = [];

  if (!hasMacula && tokens.length > 0) {
    missingDataNotices.push(createMissingDataNotice({
      category: 'CORPUS_SINTACTICO',
      missingItem: 'Anotaciones sintácticas MACULA para este versículo',
      whatCannotBeDetermined: 'Los roles sintácticos (sujeto, objeto, predicado) no están confirmados por árbol sintáctico anotado y se deducen únicamente mediante morfología y reglas locales.',
      openAlternatives: ['Múltiples funciones de casos oblicuos', 'Adjuntos circunstanciales de participios y sintagmas preposicionales'],
      howToImprove: 'En el NT, activa la vista TAGNT/HGIB cuando disponga de MACULA cargado; en la LXX no hay corpus sintáctico equivalente empaquetado localmente.'
    }));
    trace.record(
      'LIMITACIONES',
      'Sin árbol sintáctico externo anotado (MACULA)',
      'Las relaciones sintácticas de este versículo proceden de inferencia local basada en reglas.',
      { kind: 'MISSING' }
    );
  }

  // A. Hipótesis para predicado nominal anartro preverbal (patrón Colwell)
  const colwellRule = ruleRun.applied.find((r) => r.ruleId === 'gr_anarthrous_copulative_predicate');
  if (colwellRule && Array.isArray(colwellRule.data)) {
    for (const hit of colwellRule.data) {
      const { predicate, copulative, subject } = hit;
      const snippet = `${predicate.original} ${copulative.original}${subject ? ` … ${subject.original}` : ''}`;
      const topic = `Determinación del predicado anartro «${predicate.original}»`;
      const baseRef = { label: 'Juan 1:1 / patrón anartro preverbal', ruleId: 'gr_anarthrous_copulative_predicate' };

      constructions.push({
        id: `const_colwell_${predicate.id}`,
        title: `Predicado nominal anartro preverbal («${snippet}»)`,
        type: 'COPULATIVA_ANARTRA',
        wordIds: [predicate.id, copulative.id, subject?.id].filter(Boolean),
        ruleId: 'gr_anarthrous_copulative_predicate',
        sourceType: hasMacula ? 'DATO_DE_CORPUS + REGLA' : 'INFERENCIA_POR_REGLAS'
      });

      hypotheses.push(
        createHypothesis({
          id: `${baseRef.ruleId}_qual_${predicate.id}`,
          scope: 'CLAUSE',
          category: 'SINTAXIS',
          topic,
          label: 'Lectura cualitativa (naturaleza/esencia)',
          proposal: `«${predicate.original}» describe la naturaleza, clase o cualidad del sujeto${subject ? ` («${subject.original}»)` : ''}.`,
          targetWordIds: [predicate.id, copulative.id],
          supportingRules: ['gr_anarthrous_copulative_predicate'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Sustantivo nominativo anartro en posición preverbal',
              detail: `«${predicate.original}» carece de artículo y precede al verbo copulativo «${copulative.original}».`,
              ruleId: 'gr_anarthrous_copulative_predicate',
              wordIds: [predicate.id, copulative.id]
            })
          ],
          difficulties: ['El griego no marca morfológicamente el matiz cualitativo de manera exclusiva; requiere apoyo contextual.'],
          translationImpact: `Resalta la categoría o esencia de «${predicate.glossEs}» (evita reducirlo a una simple etiqueta identificatoria).`
        }),
        createHypothesis({
          id: `${baseRef.ruleId}_def_${predicate.id}`,
          scope: 'CLAUSE',
          category: 'SINTAXIS',
          topic,
          label: 'Lectura definida por contexto',
          proposal: `«${predicate.original}» podría tener referencia definida por el contexto discursivo aunque carezca de artículo.`,
          targetWordIds: [predicate.id, copulative.id],
          supportingRules: ['gr_anarthrous_copulative_predicate'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Ausencia de artículo ≠ indefinición automática',
              detail: 'En griego los predicados nominales definidos preverbales con frecuencia omiten el artículo.',
              ruleId: 'gr_anarthrous_copulative_predicate',
              wordIds: [predicate.id]
            })
          ],
          difficulties: [
            'La falta de artículo no permite demostrar por sí sola que sea definido.',
            subject ? `Si «${predicate.original}» fuera plenamente idéntico a «${subject.original}», habría que evaluar si el contexto evita confundir sujeto y predicado.` : 'Requiere analizar el párrafo completo.'
          ],
          translationImpact: `Traduce «${predicate.glossEs}» con valor definido («el ${predicate.glossEs}» / nombre propio según el referente).`
        }),
        createHypothesis({
          id: `${baseRef.ruleId}_indef_${predicate.id}`,
          scope: 'CLAUSE',
          category: 'SINTAXIS',
          topic,
          label: 'Lectura indefinida (pertenencia a una clase)',
          proposal: `«${predicate.original}» puede indicar pertenencia a una clase («un/una ${predicate.glossEs}»).`,
          targetWordIds: [predicate.id, copulative.id],
          supportingRules: ['gr_anarthrous_copulative_predicate'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.MORPHOLOGY,
              label: 'Forma anartra gramaticalmente compatible',
              detail: `El griego carece de artículo indefinido; un sustantivo sin artículo puede admitir lectura indefinida si el contexto lo exige.`,
              wordIds: [predicate.id]
            })
          ],
          difficulties: [
            'La posición preverbal antes del verbo copulativo suele favorecer matiz cualitativo o predicativo frente al indefinido simple.',
            'No hay marca gramatical que obligue a leerlo como indefinido.'
          ],
          translationImpact: `Traduce «${predicate.glossEs}» con artículo indefinido en español («un/una ${predicate.glossEs}»).`
        })
      );
    }
  }

  // B. Hipótesis para Granville Sharp (strict check + justified rejections!)
  const gsRule = ruleRun.applied.find((r) => r.ruleId === 'gr_granville_sharp_strict');
  if (gsRule && Array.isArray(gsRule.data)) {
    for (const c of gsRule.data) {
      const span = `${c.art.original} ${c.term1.original} ${c.kai.original} ${c.term2.original}`;
      const topic = `Patrón artículo único + καί («${span}»)`;
      constructions.push({
        id: `const_gs_${c.art.id}`,
        title: `Secuencia artículo + καί («${span}»)`,
        type: 'GRANVILLE_SHARP_CANDIDATE',
        wordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
        ruleId: 'gr_granville_sharp_strict',
        sourceType: 'REGLA_ESTRICTA'
      });

      if (c.strictValid) {
        hypotheses.push(
          createHypothesis({
            id: `hyp_gs_single_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Un solo referente (unidad referencial)',
            proposal: `El artículo único «${c.art.original}» agrupa ambos términos singulares (${c.term1.original} y ${c.term2.original}) como dos descripciones de una misma persona o realidad.`,
            targetWordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
            supportingRules: ['gr_granville_sharp_strict'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: 'Condiciones formales estrictas cumplidas',
                detail: 'Mismo caso, singular, sin nombres propios detectados y sin segundo artículo antes del segundo término.',
                ruleId: 'gr_granville_sharp_strict',
                wordIds: [c.art.id, c.term1.id, c.term2.id]
              })
            ],
            difficulties: ['Conviene confirmar siempre en el diccionario y contexto si alguno de los términos funciona como título/nombre propio en este autor.'],
            translationImpact: `Sugiere traducir ambos títulos unidos bajo un solo artículo («el ${c.term1.glossEs} y ${c.term2.glossEs}»).`
          }),
          createHypothesis({
            id: `hyp_gs_distinct_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Dos referentes distintos estrechamente asociados',
            proposal: `Lectura que considera a «${c.term1.original}» y «${c.term2.original}» como dos referentes distintos si uno funciona como nombre propio/título cuasi-propio.`,
            targetWordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
            supportingRules: ['gr_granville_sharp_strict'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.CONTEXT,
                label: 'Revisión de categoría léxica necesaria',
                detail: 'Algunos títulos religiosos pueden comportarse de forma cercana a nombres propios según el uso del autor.',
                wordIds: [c.term1.id, c.term2.id]
              })
            ],
            difficulties: ['Si ambos son sustantivos comunes personales en singular no propios, esta lectura tiene menor respaldo formal que la de un solo referente.'],
            translationImpact: `Traduce como dos entidades distintas («el ${c.term1.glossEs} y el ${c.term2.glossEs}»).`
          })
        );
      } else {
        const contr = createContradiction({
          hypothesisId: `hyp_gs_auto_${c.art.id}`,
          ruleId: 'gr_granville_sharp_strict',
          examinedInterpretation: `Aplicación automática del patrón Granville Sharp a «${span}»`,
          whyItSeemedPossible: `Comparte el esquema superficial artículo («${c.art.original}») + término + καί + término sin artículo.`,
          conditionFailed: c.failures.join(' '),
          whyItMatters: 'Las excepciones documentadas del patrón impiden garantizar correferencia únicamente por la ausencia del segundo artículo.',
          remainingAlternatives: ['Referentes distintos', 'Unidad conceptual o grupal definida por el contexto']
        });
        contradictions.push(contr);
        hypotheses.push(
          createHypothesis({
            id: `hyp_gs_auto_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Aplicación automática de unidad referencial (Granville Sharp estricto)',
            proposal: 'Inferir automáticamente un único referente solo por la ausencia de segundo artículo.',
            targetWordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
            contradictions: [contr],
            translationImpact: 'No debe forzarse un único referente basándose solo en esta regla.'
          }),
          createHypothesis({
            id: `hyp_gs_ctx_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Evaluación contextual (unidad conceptual o referentes distintos)',
            proposal: 'Determinar la relación entre ambos términos por el contexto y la semántica léxica.',
            targetWordIds: [c.term1.id, c.term2.id],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.EXCEPTION,
                label: 'Excepción formal verificada',
                detail: c.failures.join(' '),
                ruleId: 'gr_granville_sharp_strict'
              })
            ],
            statusOverride: HYPOTHESIS_STATUS.INDETERMINATE,
            translationImpact: 'Admite lectura unitaria o diferenciada según el sentido contextual.'
          })
        );
        trace.record(
          'DESCARTES',
          `Descartada aplicación automática de Granville Sharp en «${span}»`,
          contr.conditionFailed,
          { ruleIds: ['gr_granville_sharp_strict'], wordIds: [c.art.id, c.term1.id, c.term2.id], kind: 'REJECTION' }
        );
      }
    }
  }

  // C. Hipótesis para genitivos adnominales (evaluados por cláusula para no omitir oraciones posteriores)
  const genDepsAll = dependencies.filter((d) => d.relation === 'modificador en genitivo');
  const genDeps = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return genDepsAll.filter((d) => set.has(d.dependentId)).slice(0, 3);
      })
    : genDepsAll.slice(0, 4);
  for (const dep of genDeps) {
    const topic = `Función del genitivo «${dep.headText} … ${dep.dependentText}»`;
    const isActionHead = ['αγαπη', 'πιστις', 'πίστις', 'γνωσις', 'γνῶσις', 'ευαγγελιον', 'μαρτυρια', 'κριμα', 'λογος'].includes(
      tokens.find((x) => x.id === dep.headId)?.normalizedLemma || ''
    );
    hypotheses.push(
      createHypothesis({
        id: `hyp_gen_pos_${dep.dependentId}`,
        scope: 'PHRASE',
        category: 'SINTAXIS',
        topic,
        label: 'Genitivo posesivo o de relación',
        proposal: `«${dep.dependentText}» indica pertenencia o relación general respecto a «${dep.headText}».`,
        targetWordIds: [dep.headId, dep.dependentId],
        supportingRules: ['gr_case_morph_vs_function'],
        favorableEvidence: [
          createEvidence({
            type: EVIDENCE_TYPE.MORPHOLOGY,
            label: 'Caso genitivo adnominal',
            detail: `«${dep.dependentText}» modifica directamente a «${dep.headText}».`,
            wordIds: [dep.dependentId]
          })
        ],
        translationImpact: `«${dep.headText} de ${dep.dependentText}» (matiz de pertenencia/vínculo).`
      }),
      createHypothesis({
        id: `hyp_gen_orig_${dep.dependentId}`,
        scope: 'PHRASE',
        category: 'SINTAXIS',
        topic,
        label: 'Genitivo de origen / fuente',
        proposal: `«${dep.dependentText}» expresa procedencia o fuente de «${dep.headText}».`,
        targetWordIds: [dep.headId, dep.dependentId],
        supportingRules: ['gr_case_morph_vs_function'],
        favorableEvidence: [
          createEvidence({
            type: EVIDENCE_TYPE.RULE,
            label: 'Valor documentado del caso genitivo',
            detail: 'El genitivo griego cubre regularmente relaciones de origen y procedencia.',
            ruleId: 'gr_case_morph_vs_function',
            wordIds: [dep.dependentId]
          })
        ],
        translationImpact: `«${dep.headText} procedente de / dado por ${dep.dependentText}».`
      })
    );
    if (isActionHead) {
      hypotheses.push(
        createHypothesis({
          id: `hyp_gen_subj_${dep.dependentId}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: 'Genitivo subjetivo',
          proposal: `«${dep.dependentText}» es el agente que realiza la acción implícita en «${dep.headText}».`,
          targetWordIds: [dep.headId, dep.dependentId],
          supportingRules: ['gr_case_morph_vs_function'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.LEXICON,
              label: 'Sustantivo núcleo de naturaleza verbal/relacional',
              detail: `«${dep.headText}» expresa una acción, actitud o cualidad que admite lectura subjetiva u objetiva.`,
              wordIds: [dep.headId]
            })
          ],
          difficulties: ['La morfología del genitivo no distingue subjetivo de objetivo.'],
          translationImpact: `«la ${dep.headText} que muestra/produce ${dep.dependentText}».`
        }),
        createHypothesis({
          id: `hyp_gen_obj_${dep.dependentId}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: 'Genitivo objetivo',
          proposal: `«${dep.dependentText}» es quien recibe la acción implícita en «${dep.headText}».`,
          targetWordIds: [dep.headId, dep.dependentId],
          supportingRules: ['gr_case_morph_vs_function'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.LEXICON,
              label: 'Sustantivo núcleo compatible con objeto',
              detail: `«${dep.headText}» admite que el genitivo funcione como su objeto lógico.`,
              wordIds: [dep.headId]
            })
          ],
          difficulties: ['La morfología del genitivo no distingue objetivo de subjetivo; requiere contexto amplio.'],
          translationImpact: `«la ${dep.headText} hacia/en ${dep.dependentText}».`
        })
      );
    }
  }

  // D. Hipótesis para genitivo absoluto
  const gaRule = ruleRun.applied.find((r) => r.ruleId === 'gr_genitive_absolute');
  if (gaRule && Array.isArray(gaRule.data)) {
    for (const f of gaRule.data) {
      const span = `${f.subject.original} ${f.participle.original}`;
      const topic = `Valor circunstancial del genitivo absoluto «${span}»`;
      constructions.push({
        id: `const_ga_${f.participle.id}`,
        title: `Genitivo absoluto («${span}»)`,
        type: 'GENITIVO_ABSOLUTO',
        wordIds: [f.subject.id, f.participle.id],
        ruleId: 'gr_genitive_absolute',
        sourceType: 'INFERENCIA_POR_REGLAS'
      });
      hypotheses.push(
        createHypothesis({
          id: `hyp_ga_temp_${f.participle.id}`,
          scope: 'CLAUSE',
          category: 'CONSTRUCCION',
          topic,
          label: 'Valor temporal («mientras / cuando»)',
          proposal: `Presenta «${span}» como el marco temporal de la acción principal.`,
          targetWordIds: [f.subject.id, f.participle.id],
          supportingRules: ['gr_genitive_absolute'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Patrón genitivo + participio en genitivo',
              detail: 'El valor más frecuente del genitivo absoluto en narrativa es temporal.',
              ruleId: 'gr_genitive_absolute'
            })
          ],
          translationImpact: `«mientras / cuando ${f.subject.glossEs} ${f.participle.glossEs}…»`
        }),
        createHypothesis({
          id: `hyp_ga_caus_${f.participle.id}`,
          scope: 'CLAUSE',
          category: 'CONSTRUCCION',
          topic,
          label: 'Valor causal o concesivo («porque / aunque»)',
          proposal: `Presenta «${span}» como causa o circunstancia contrastante de la acción principal.`,
          targetWordIds: [f.subject.id, f.participle.id],
          supportingRules: ['gr_genitive_absolute'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Polivalencia adverbial del participio griego',
              detail: 'Un participio adverbial no codifica una sola relación lógica; admite causa o concesión según el discurso.',
              ruleId: 'gr_genitive_absolute'
            })
          ],
          translationImpact: `«porque / dado que / aunque ${f.subject.glossEs} ${f.participle.glossEs}…»`
        })
      );
    }
  }

  // E. Construcciones adicionales (infinitivo articular, perifrástica, doble negación)
  const artInf = ruleRun.applied.find((r) => r.ruleId === 'gr_articular_infinitive');
  if (artInf && Array.isArray(artInf.data)) {
    for (const f of artInf.data) {
      const span = [f.prep?.original, f.art.original, f.inf.original].filter(Boolean).join(' ');
      constructions.push({
        id: `const_artinf_${f.inf.id}`,
        title: `Infinitivo articular («${span}»)`,
        type: 'INFINITIVO_ARTICULAR',
        wordIds: [f.prep?.id, f.art.id, f.inf.id].filter(Boolean),
        ruleId: 'gr_articular_infinitive',
        sourceType: 'INFERENCIA_POR_REGLAS'
      });
    }
  }
  const peri = ruleRun.applied.find((r) => r.ruleId === 'gr_periphrastic');
  if (peri && Array.isArray(peri.data)) {
    for (const f of peri.data) {
      const span = `${f.cop.original} … ${f.participle.original}`;
      constructions.push({
        id: `const_peri_${f.participle.id}`,
        title: `Posible perífrasis («${span}»)`,
        type: 'PERIFRASTICA',
        wordIds: [f.cop.id, f.participle.id],
        ruleId: 'gr_periphrastic',
        sourceType: 'INFERENCIA_POR_REGLAS'
      });
      const topic = `Construcción εἰμί + participio («${span}»)`;
      hypotheses.push(
        createHypothesis({
          id: `hyp_peri_yes_${f.participle.id}`,
          scope: 'CLAUSE',
          category: 'CONSTRUCCION',
          topic,
          label: 'Perífrasis verbal (aspecto progresivo/estativo)',
          proposal: `«${f.cop.original}» y «${f.participle.original}» funcionan juntos como un solo predicado verbal.`,
          targetWordIds: [f.cop.id, f.participle.id],
          supportingRules: ['gr_periphrastic'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Cópula + participio en nominativo', detail: 'Coincidencia estructural perifrástica.', ruleId: 'gr_periphrastic' })],
          difficulties: f.hasArticle ? ['El participio tiene artículo, lo que desfavorece la lectura perifrástica pura.'] : [],
          translationImpact: `«estaba ${f.participle.glossEs}» (énfasis en continuidad).`
        }),
        createHypothesis({
          id: `hyp_peri_no_${f.participle.id}`,
          scope: 'CLAUSE',
          category: 'CONSTRUCCION',
          topic,
          label: 'Cópula + participio independiente (atributivo/predicativo)',
          proposal: `«${f.cop.original}» y «${f.participle.original}» mantienen autonomía sintáctica.`,
          targetWordIds: [f.cop.id, f.participle.id],
          supportingRules: ['gr_periphrastic'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.CONTEXT, label: 'Alternativa clásica documentada', detail: 'Todo par εἰμί + participio admite evaluación independiente según la presencia de artículo y distancia.', wordIds: [f.participle.id] })],
          translationImpact: `«estaba/era [uno que] ${f.participle.glossEs}».`
        })
      );
    }
  }
  const dNeg = ruleRun.applied.find((r) => r.ruleId === 'gr_double_negation');
  if (dNeg) {
    constructions.push({
      id: 'const_double_neg',
      title: 'Doble negación enfática (οὐ μή)',
      type: 'DOBLE_NEGACION',
      wordIds: dNeg.wordIds,
      ruleId: 'gr_double_negation',
      sourceType: 'DATO_DE_CORPUS + REGLA'
    });
  }

  // F. Hipótesis para preposiciones polisémicas (por cláusula para cubrir cada oración del versículo)
  const prepDepsAll = dependencies.filter((x) => x.relation.startsWith('régimen preposicional') && x.alternatives.length >= 2);
  const prepDeps = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return prepDepsAll.filter((d) => set.has(d.headId)).slice(0, 2);
      })
    : prepDepsAll.slice(0, 3);
  for (const d of prepDeps) {
    const prepTok = tokens.find((t) => t.id === d.headId);
    const govTok = tokens.find((t) => t.id === d.dependentId);
    if (!prepTok || !govTok) continue;
    const topic = `Matiz de la preposición «${prepTok.original} ${govTok.original}»`;
    const senses = getGreekPrepSenses(prepTok.normalizedLemma, govTok.case);
    for (let sIdx = 0; sIdx < senses.length; sIdx++) {
      hypotheses.push(
        createHypothesis({
          id: `hyp_prep_${prepTok.id}_${sIdx}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: senses[sIdx],
          proposal: `La combinación «${prepTok.original}» + ${govTok.case || 'infinitivo'} puede expresar ${senses[sIdx]}.`,
          targetWordIds: [prepTok.id, govTok.id],
          supportingRules: ['gr_case_morph_vs_function'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: `Uso documentado de ${prepTok.lemma}`,
              detail: `Rango semántico compatible con ${govTok.case || 'infinitivo'}.`,
              wordIds: [prepTok.id, govTok.id]
            })
          ],
          translationImpact: `Afecta la preposición en español: ${senses[sIdx]}.`
        })
      );
    }
  }

  // G. Hipótesis para ambigüedad morfológica de voz M/P en verbos (por cláusula)
  const voiceToks = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return tokens.filter((t) => t.isVoiceAmbiguous && set.has(t.id)).slice(0, 2);
      })
    : tokens.filter((t) => t.isVoiceAmbiguous).slice(0, 3);
  for (const tok of voiceToks) {
    const topic = `Voz verbal ambigua en «${tok.original}»`;
    hypotheses.push(
      createHypothesis({
        id: `hyp_voice_mid_${tok.id}`,
        scope: 'WORD',
        category: 'MORFOLOGIA',
        topic,
        label: 'Voz media',
        proposal: `«${tok.original}» expresa que el sujeto realiza la acción en su propio interés o participa reflexivamente.`,
        targetWordIds: [tok.id],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Sincretismo M/P', detail: `Código ${tok.morphCode} comparte forma media y pasiva.`, wordIds: [tok.id] })],
        translationImpact: `Matiz medio («para sí / por sí mismo»).`
      }),
      createHypothesis({
        id: `hyp_voice_pas_${tok.id}`,
        scope: 'WORD',
        category: 'MORFOLOGIA',
        topic,
        label: 'Voz pasiva',
        proposal: `«${tok.original}» expresa que el sujeto recibe la acción ejecutada por un agente externo.`,
        targetWordIds: [tok.id],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Sincretismo M/P', detail: `Código ${tok.morphCode} comparte forma media y pasiva.`, wordIds: [tok.id] })],
        translationImpact: `Matiz pasivo («es/fue ${tok.glossEs}»).`
      })
    );
  }

  // 4. Comparación de grupos y detección de empates (sin eliminar ninguna alternativa)
  const hypothesisGroups = compareHypothesisGroups(hypotheses);
  for (const g of hypothesisGroups) {
    if (g.hasTie) {
      trace.record('EMPATES', `Empate objetivo en «${g.topic}»`, g.tieExplanation, {
        hypothesisIds: g.hypotheses.map((h) => h.id),
        kind: 'TIE'
      });
    }
  }

  // 5. Explicaciones por palabra y explicación global en 3 niveles
  const wordAnalyses = tokens.map((tok) => ({
    ...tok,
    dependencies: dependencies.filter((d) => d.dependentId === tok.id || d.headId === tok.id),
    explanations: buildGreekWordLayeredExplanation(tok, dependencies)
  }));

  const summaryExplanations = buildSentenceExplanationSummary({
    language: 'greek',
    words,
    clauses,
    constructions,
    hypothesisGroups,
    missingDataNotices
  });

  const translations = buildGrammaticalTranslations({
    words,
    language: 'greek',
    hypotheses,
    existingLiteral
  });

  const { clauseAnalyses, verseLevelHypothesisGroups } = buildClauseAnalyses({
    language: 'greek',
    tokens,
    clauses,
    dependencies,
    syntaxTree,
    constructions,
    hypotheses,
    hasAnnotatedSyntaxCorpus: hasMacula
  });

  return {
    verseId,
    language: 'greek',
    engineVersion: ENGINE_VERSION,
    dataSchemaVersion: DATA_SCHEMA_VERSION,
    policy: MULTIPLE_VALID_INTERPRETATIONS_POLICY,
    originalText: texts.originalText,
    normalizedText: texts.normalizedText,
    hasAnnotatedSyntaxCorpus: hasMacula,
    annotatedCorpusName: hasMacula ? 'MACULA Greek (SBLGNT · CC BY 4.0)' : null,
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
