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
  buildGreekSyntaxGraph,
  evaluateGreekClauseSyntaxScore,
  buildGreekWordLayeredExplanation,
  getGreekPrepSenses,
  detectGreekCorrelativePairs
} from './greek-syntax.js';
import { evaluateGreekPreposition } from '../math/preposition-evaluator.js';
import {
  evaluateGreekParticipleFunction,
  evaluateGreekInfinitiveFunction,
  evaluateGreekDativeFunction,
  evaluateGreekVoiceFunction
} from '../math/verbal-constructions-evaluator.js';
import { evaluateSemanticScore, lookupRealLexicalStats } from '../math/semantic-evaluator.js';
import { evaluateContextScore, computePassageLemmaPattern } from '../math/context-evaluator.js';
import { checkGreekPrepCaseConstraint } from '../math/constraint-engine.js';
import { EPISTEMIC_LAYERS, MATH_ENGINE_VERSION, round4 } from '../math/math-config.js';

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

  // 1. Segmentación, dependencias, grafo formal G = (V, E) y pares correlativos
  const lexicon = options.lexicon || null;
  const lemmaIndex = options.lemmaIndex || null;
  const passageWords = Array.isArray(options.passageWords) ? options.passageWords : [];
  const authorStats = options.authorStats || null;

  const clauses = segmentGreekClauses(tokens, maculaMap);
  const dependencies = buildGreekDependencies(tokens, clauses, maculaMap);
  const syntaxTree = buildGreekSyntaxTree(tokens, clauses, dependencies);
  const syntaxGraph = buildGreekSyntaxGraph(tokens, clauses, dependencies);
  const correlativePairs = detectGreekCorrelativePairs(tokens);
  const clauseSyntaxScores = clauses.map((cl) => ({
    clauseId: cl.id,
    ...evaluateGreekClauseSyntaxScore(cl, dependencies)
  }));
  const hasMacula = [...maculaMap.values()].some((m) => Boolean(m?.role));

  // Helper de contexto real en 3 niveles (Ci, Cp, Ca) sin inventar frecuencias
  const evalTokenContext = (tok, immediateVal = 0.72, immediateNote = '') => {
    const passageStat = passageWords.length ? computePassageLemmaPattern(tok?.lemma, tok?.normalizedLemma, passageWords) : { available: false };
    const cp = passageStat.available
      ? Math.min(0.95, 0.55 + Math.min(passageStat.count, 5) * 0.08)
      : null;
    const ca = authorStats && tok?.normalizedLemma && Number.isFinite(authorStats[tok.normalizedLemma])
      ? Math.min(0.95, 0.55 + Math.min(authorStats[tok.normalizedLemma], 5) * 0.07)
      : null;
    return evaluateContextScore({
      immediateScore: immediateVal,
      passageScore: cp,
      authorScore: ca,
      immediateNote: immediateNote || 'Evaluado dentro de la cláusula y palabras adyacentes.',
      passageNote: passageStat.available
        ? `Frecuencia real en el capítulo/pasaje cargado: ${passageStat.count} aparición(es) en ${passageStat.totalWords} palabras.`
        : 'Sin corpus del capítulo cargado en esta llamada; peso redistribuido.',
      authorNote: ca !== null
        ? 'Basado en ocurrencias reales del autor cargadas.'
        : 'Sin corpus completo del autor cargado; peso redistribuido.'
    });
  };

  trace.record(
    'SINTAXIS',
    'Segmentación de cláusulas, grafo G=(V,E) y dependencias',
    `${clauses.length} cláusula(s), ${dependencies.length} relación(es), ${syntaxGraph.vertexCount} vértice(s) y ${syntaxGraph.edgeCount} arista(s).${correlativePairs.length ? ` ${correlativePairs.length} par(es) correlativo(s) respetado(s).` : ''}${hasMacula ? ' Apoyado en anotaciones MACULA Greek (SBLGNT).' : ' Sin anotaciones MACULA para este libro/versículo: dependencias inferidas por reglas.'}`,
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
          label: 'Lectura cualitativa (describe la naturaleza o clase)',
          proposal: `Antes de nada, recuerda que un predicado es la parte de la frase que dice algo sobre el protagonista usando un verbo como ser o estar, y decir anartro solo significa que viene sin la palabrita el o la delante.\n\nEn esta lectura, «${predicate.original}» va delante del verbo «${copulative.original}» y sin artículo para ponerle reflectores a cómo es o qué naturaleza tiene${subject ? ` «${subject.original}»` : ' el protagonista de la frase'}. Es como cuando en la vida diaria dices Pedro es médico o valiente es ese amigo: al no poner artículo delante, no buscas señalar un individuo al azar ni repetir un nombre propio, sino destacar la cualidad o clase a la que pertenece.`,
          targetWordIds: [predicate.id, copulative.id],
          supportingRules: ['gr_anarthrous_copulative_predicate'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Palabra descriptiva sin artículo puesta antes del verbo',
              detail: `En griego, cuando «${predicate.original}» aparece sin el artículo el o la y justo antes del verbo puente «${copulative.original}», muchísimas veces el autor quiere destacar su carácter, esencia o categoría más que señalar a un personaje desconocido.`,
              ruleId: 'gr_anarthrous_copulative_predicate',
              wordIds: [predicate.id, copulative.id]
            })
          ],
          difficulties: ['El griego no trae una etiqueta aparte que diga exclusivamente esto es cualitativo, así que siempre hay que leer los versículos vecinos para comprobar que esta idea encaja con lo que viene contando el autor.'],
          translationImpact: `Resalta la cualidad o naturaleza de «${predicate.glossEs}» sin reducirlo a una simple etiqueta identificadora.`
        }),
        createHypothesis({
          id: `${baseRef.ruleId}_def_${predicate.id}`,
          scope: 'CLAUSE',
          category: 'SINTAXIS',
          topic,
          label: 'Lectura definida por el contexto',
          proposal: `Un sustantivo definido es aquel que apunta a alguien o algo muy concreto que ya todos saben quién es. Aunque «${predicate.original}» no lleve el artículo el o la pegado delante, en griego eso no impide que se refiera a alguien específico cuando la conversación alrededor ya lo deja clarísimo.\n\nPiensa en cuando en casa preguntas: ¿está en casa mamá? No pones la delante de mamá y aun así nadie piensa en una mamá cualquiera, sino en la tuya. De la misma manera, aquí «${predicate.original}» podría señalar una identidad concreta por el hilo de todo el pasaje.`,
          targetWordIds: [predicate.id, copulative.id],
          supportingRules: ['gr_anarthrous_copulative_predicate'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Faltar el artículo no vuelve indefinida la palabra',
              detail: 'En griego antiguo, las descripciones definidas que se colocan antes del verbo ser o estar suelen soltar el artículo por pura costumbre del idioma.',
              ruleId: 'gr_anarthrous_copulative_predicate',
              wordIds: [predicate.id]
            })
          ],
          difficulties: [
            'Así como faltar el artículo no prueba que sea indefinido, tampoco permite demostrar por sí solo que sea totalmente definido.',
            subject ? `Si «${predicate.original}» y «${subject.original}» fueran exactamente la misma identidad intercambiable, habría que revisar con cuidado si el contexto evita que el lector confunda quién es el protagonista y qué se está diciendo de él.` : 'Para inclinarse por esta lectura hace falta revisar todo el párrafo que rodea la frase.'
          ],
          translationImpact: `Entiende «${predicate.glossEs}» como algo concreto y específico, equivalente a decir el «${predicate.glossEs}» o un nombre propio según el contexto.`
        }),
        createHypothesis({
          id: `${baseRef.ruleId}_indef_${predicate.id}`,
          scope: 'CLAUSE',
          category: 'SINTAXIS',
          topic,
          label: 'Lectura indefinida (uno de esa clase)',
          proposal: `Una lectura indefinida significa presentar algo como un miembro de una categoría o grupo, parecido a decir un maestro o una estrella en español. Como el griego antiguo no tiene una palabra equivalente a un o una, un nombre que aparece sin artículo puede traducirse así cuando el contexto lo pide.\n\nBajo esta mirada, «${predicate.original}» diría que el protagonista forma parte de la clase o grupo de «${predicate.glossEs}», igual que si dices mi tío es un pintor para contar a qué grupo pertenece sin especificar cuál pintor único.`,
          targetWordIds: [predicate.id, copulative.id],
          supportingRules: ['gr_anarthrous_copulative_predicate'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.MORPHOLOGY,
              label: 'La forma sin artículo permite esta opción',
              detail: 'Al no existir la palabra un o una en griego, un nombre sin artículo siempre deja abierta gramaticalmente la puerta a una lectura indefinida cuando el resto del mensaje la respalda.',
              wordIds: [predicate.id]
            })
          ],
          difficulties: [
            'Colocar la palabra justo antes del verbo ser o estar suele apuntar más a destacar una cualidad o naturaleza que a presentar un ejemplo indefinido cualquiera.',
            'No existe ninguna marca escrita en la palabra que obligue al lector a traducirla con un o una.'
          ],
          translationImpact: `Traduce «${predicate.glossEs}» como parte de una clase usando un o una antes de «${predicate.glossEs}».`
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
            label: 'Un solo referente (habla de la misma persona o realidad)',
            proposal: `Un artículo es esa palabrita equivalente a el o la en español, y un referente es la persona o cosa real de la que estás hablando. Aquí hay un solo artículo «${c.art.original}» delante de dos palabras en singular unidas por «${c.kai.original}», que significa y: «${c.term1.original}» y «${c.term2.original}».\n\nImagina que en una reunión alguien dice: les presento al director y entrenador del equipo. Como usó un solo artículo al principio, todos entienden que es una misma persona haciendo dos funciones. Con la misma lógica, esta lectura agrupa «${c.term1.original}» y «${c.term2.original}» como dos descripciones o dos facetas unidas en una sola persona o realidad.`,
            targetWordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
            supportingRules: ['gr_granville_sharp_strict'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: 'Cumple todas las condiciones de la regla estricta',
                detail: 'Las dos palabras llevan el mismo caso gramatical, ambas hablan de uno solo en singular, no se detectan nombres propios como Pedro o Juan, y la segunda palabra no trae su propio artículo delante. En el griego antiguo de esa época, ese paquete suele señalar una sola realidad o persona.',
                ruleId: 'gr_granville_sharp_strict',
                wordIds: [c.art.id, c.term1.id, c.term2.id]
              })
            ],
            difficulties: ['Aun cuando la forma se cumpla al pie de la letra, siempre conviene revisar el diccionario y las frases vecinas para confirmar si el autor usa alguna de las dos palabras casi como un nombre propio o título especial que no necesita repetir el artículo.'],
            translationImpact: `Sugiere traducir ambas palabras unidas bajo un solo artículo al principio: el «${c.term1.glossEs}» y «${c.term2.glossEs}».`
          }),
          createHypothesis({
            id: `hyp_gs_distinct_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Dos referentes distintos estrechamente asociados',
            proposal: `Esta lectura plantea que «${c.term1.original}» y «${c.term2.original}» podrían referirse a dos personas o realidades diferentes que van muy unidas en la frase, en vez de describir una sola.\n\n¿Por qué podría pasar eso aunque falte el segundo artículo? Piensa en títulos muy conocidos en una familia o comunidad: si dices el rey y juez de este país, o si una palabra funciona casi como el nombre propio de alguien, a veces un escritor siente que ya es tan específica que no hace falta repetir la palabrita el delante de la segunda.`,
            targetWordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
            supportingRules: ['gr_granville_sharp_strict'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.CONTEXT,
                label: 'Conviene revisar si alguna palabra funciona como nombre propio',
                detail: 'Ciertos títulos muy conocidos o palabras religiosas se vuelven tan familiares en el habla de un autor que pueden comportarse como nombres propios y soltar el artículo sin perder su identidad propia.',
                wordIds: [c.term1.id, c.term2.id]
              })
            ],
            difficulties: ['Si las dos palabras son simplemente nombres comunes en singular que describen a una persona, sin actuar como nombres propios, esta segunda lectura tiene menos apoyo puramente gramatical que la lectura de una sola realidad o persona.'],
            translationImpact: `Traduce ambas palabras como dos entidades o personas distintas: el «${c.term1.glossEs}» y el «${c.term2.glossEs}».`
          })
        );
      } else {
        const contr = createContradiction({
          hypothesisId: `hyp_gs_auto_${c.art.id}`,
          ruleId: 'gr_granville_sharp_strict',
          examinedInterpretation: `Aplicar de forma automática la regla de un solo referente a «${span}»`,
          whyItSeemedPossible: `A primera vista se parece al molde de la regla: lleva un solo artículo «${c.art.original}», luego una palabra, después la conjunción que significa y, y al final otra palabra sin su propio artículo.`,
          conditionFailed: c.failures.join(' '),
          whyItMatters: 'Esa regla funciona únicamente cuando se respetan todos sus requisitos estrictos. Cuando falla uno, como ocurrir con palabras en plural o nombres propios, ya no se puede garantizar que las dos palabras hablen de una sola persona solo por faltar el segundo artículo.',
          remainingAlternatives: ['Que sean dos personas o cosas distintas', 'Que formen un solo equipo, grupo o idea unida según el resto del pasaje']
        });
        contradictions.push(contr);
        hypotheses.push(
          createHypothesis({
            id: `hyp_gs_auto_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Aplicación automática de un solo referente',
            proposal: 'Dar por sentado de forma automática que las dos palabras hablan de una sola persona únicamente porque falta el segundo artículo.',
            targetWordIds: [c.art.id, c.term1.id, c.kai.id, c.term2.id],
            contradictions: [contr],
            translationImpact: 'No se debe forzar una sola persona basándose únicamente en esta regla.'
          }),
          createHypothesis({
            id: `hyp_gs_ctx_${c.art.id}`,
            scope: 'PHRASE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Decidir según el contexto (idea unida o cosas distintas)',
            proposal: `Como la frase no cumple los requisitos estrictos de la regla, la forma honesta y natural de entender si «${c.term1.original}» y «${c.term2.original}» forman una sola idea unida o hablan de realidades separadas es leer el resto de la historia y el significado normal de cada palabra.`,
            targetWordIds: [c.term1.id, c.term2.id],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.EXCEPTION,
                label: 'Se detectó una excepción clara a la regla',
                detail: c.failures.join(' '),
                ruleId: 'gr_granville_sharp_strict'
              })
            ],
            statusOverride: HYPOTHESIS_STATUS.INDETERMINATE,
            translationImpact: 'Permite leer ambas palabras como una unidad o por separado según lo que mejor encaje en el párrafo.'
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
        label: 'Genitivo de pertenencia o vínculo',
        proposal: `Un genitivo es la forma especial que usa el griego para unir dos palabras con la idea parecida a nuestro de. En esta lectura, «${dep.dependentText}» muestra pertenencia, relación o vínculo cercano con «${dep.headText}».\n\nImagina expresiones cotidianas como la casa de Pedro o el amigo de Juan: la segunda palabra te dice a quién pertenece o con quién se conecta la primera. Aquí se lee de esa misma forma natural.`,
        targetWordIds: [dep.headId, dep.dependentId],
        supportingRules: ['gr_case_morph_vs_function'],
        favorableEvidence: [
          createEvidence({
            type: EVIDENCE_TYPE.MORPHOLOGY,
            label: 'La palabra lleva la forma de enlace con otra',
            detail: `La terminación de «${dep.dependentText}» la amarra directamente a «${dep.headText}» para describirla o mostrar a quién pertenece, igual que la palabrita de en español.`,
            wordIds: [dep.dependentId]
          })
        ],
        translationImpact: `Se lee como «${dep.headText}» de «${dep.dependentText}», resaltando pertenencia o vínculo cercano.`
      }),
      createHypothesis({
        id: `hyp_gen_orig_${dep.dependentId}`,
        scope: 'PHRASE',
        category: 'SINTAXIS',
        topic,
        label: 'Genitivo de origen o fuente',
        proposal: `El mismo enlace genitivo en griego no sirve únicamente para señalar dueño; también se usa muchísimo para contar de dónde nace, sale o proviene algo.\n\nPiensa en frases normales como un regalo de mamá o la luz del sol: no solo hablan de propiedad, sino de quién produce o envía eso. Con esa misma idea, aquí «${dep.dependentText}» sería la fuente, la causa o el origen de «${dep.headText}».`,
        targetWordIds: [dep.headId, dep.dependentId],
        supportingRules: ['gr_case_morph_vs_function'],
        favorableEvidence: [
          createEvidence({
            type: EVIDENCE_TYPE.RULE,
            label: 'El genitivo también señala de dónde viene algo',
            detail: 'En griego es muy normal usar esta misma terminación para indicar procedencia, fuente o causa, así que la frase permite perfectamente esta lectura junto con la de pertenencia.',
            ruleId: 'gr_case_morph_vs_function',
            wordIds: [dep.dependentId]
          })
        ],
        translationImpact: `Se entiende como «${dep.headText}» que proviene o es dado por «${dep.dependentText}».`
      })
    );
    if (isActionHead) {
      hypotheses.push(
        createHypothesis({
          id: `hyp_gen_subj_${dep.dependentId}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: 'Genitivo subjetivo (quien hace la acción)',
          proposal: `Como «${dep.headText}» es una palabra que esconde una acción o sentimiento por dentro, el enlace genitivo permite dos caminos distintos. En esta opción, «${dep.dependentText}» es quien actúa o siente eso.\n\nPiensa en la frase el amor de una madre: casi siempre entendemos que es el amor que la madre da y muestra hacia sus hijos. De igual modo, aquí «${dep.dependentText}» sería quien produce «${dep.headText}».`,
          targetWordIds: [dep.headId, dep.dependentId],
          supportingRules: ['gr_case_morph_vs_function'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.LEXICON,
              label: 'La palabra principal encierra una acción o actitud',
              detail: `Palabras como «${dep.headText}» permiten preguntar quién la realiza y quién la recibe, por eso es totalmente natural explorar si «${dep.dependentText}» es quien la lleva a cabo.`,
              wordIds: [dep.headId]
            })
          ],
          difficulties: ['La terminación de la palabra se escribe igual tanto para quien hace la acción como para quien la recibe, así que la gramática sola no decide; hace falta leer el contexto completo.'],
          translationImpact: `Se entiende como la «${dep.headText}» que muestra o realiza «${dep.dependentText}».`
        }),
        createHypothesis({
          id: `hyp_gen_obj_${dep.dependentId}`,
          scope: 'PHRASE',
          category: 'SEMANTICA_COMPATIBLE',
          topic,
          label: 'Genitivo objetivo (quien recibe la acción)',
          proposal: `Este es el otro camino posible cuando «${dep.headText}» esconde una acción por dentro. Aquí «${dep.dependentText}» no es quien realiza la acción, sino hacia quien va dirigida.\n\nImagina decir el miedo de los ladrones o el amor a la familia: no significa que la familia esté sintiendo el amor, sino que otros sienten amor hacia la familia. Así, aquí «${dep.dependentText}» sería el blanco o destinatario de «${dep.headText}».`,
          targetWordIds: [dep.headId, dep.dependentId],
          supportingRules: ['gr_case_morph_vs_function'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.LEXICON,
              label: 'La palabra principal admite un destinatario',
              detail: `Por su propio significado, «${dep.headText}» puede dirigirse hacia alguien o algo, lo que hace gramaticalmente válida esta lectura.`,
              wordIds: [dep.headId]
            })
          ],
          difficulties: ['Como la terminación griega es idéntica a la de quien hace la acción, solo el hilo de la conversación alrededor ayuda a saber si «${dep.dependentText}» actúa o recibe.'],
          translationImpact: `Se entiende como la «${dep.headText}» dirigida hacia «${dep.dependentText}».`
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
          label: 'Lectura de tiempo (mientras o cuando)',
          proposal: `Un genitivo absoluto es como una escena de fondo que el escritor abre antes de contar lo principal, usando dos palabras sueltas en caso genitivo: un nombre y un participio, que es una palabra mitad verbo y mitad descripción.\n\nEn esta lectura, «${span}» nos avisa cuándo pasó la acción principal, igual que cuando en español dices: habiendo terminado la lluvia, salimos a caminar.`,
          targetWordIds: [f.subject.id, f.participle.id],
          supportingRules: ['gr_genitive_absolute'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Es la forma más común de contar el momento de la escena',
              detail: 'En los relatos bíblicos, este pequeño bloque paralelo casi siempre sirve para ubicar al lector diciendo mientras ocurría esto o después de aquello.',
              ruleId: 'gr_genitive_absolute'
            })
          ],
          translationImpact: `Se lee como mientras o cuando «${f.subject.glossEs}» «${f.participle.glossEs}».`
        }),
        createHypothesis({
          id: `hyp_ga_caus_${f.participle.id}`,
          scope: 'CLAUSE',
          category: 'CONSTRUCCION',
          topic,
          label: 'Lectura de motivo o contraste (porque o aunque)',
          proposal: `La misma escena de fondo «${span}» también puede explicar la razón por la que ocurrió lo principal, o un obstáculo pese al cual sucedió.\n\nEs parecido a decir: estando muy cansados, igual fuimos a ayudar, o como empezó a llover, entramos a casa. El griego deja al lector descubrir por el hilo del relato si pesa más el tiempo, la causa o el contraste.`,
          targetWordIds: [f.subject.id, f.participle.id],
          supportingRules: ['gr_genitive_absolute'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: 'Un participio admite varios enlaces lógicos',
              detail: 'El participio griego no viene amarrado a una sola palabra como cuando o porque; también puede expresar causa o contraste según tenga más sentido en la historia.',
              ruleId: 'gr_genitive_absolute'
            })
          ],
          translationImpact: `Se entiende como porque, dado que o aunque «${f.subject.glossEs}» «${f.participle.glossEs}».`
        })
      );
    }
  }

  // E. Construcciones adicionales (infinitivo articular con INF(H), perifrástica, doble negación, correlativas)
  const artInf = ruleRun.applied.find((r) => r.ruleId === 'gr_articular_infinitive');
  const infEvaluations = [];
  if (artInf && Array.isArray(artInf.data)) {
    for (const f of artInf.data) {
      const span = [f.prep?.original, f.art.original, f.inf.original].filter(Boolean).join(' ');
      const prepKey = String(f.prep?.normalizedLemma || '').toLowerCase();
      constructions.push({
        id: `const_artinf_${f.inf.id}`,
        title: `Infinitivo articular («${span}»)`,
        type: 'INFINITIVO_ARTICULAR',
        wordIds: [f.prep?.id, f.art.id, f.inf.id].filter(Boolean),
        ruleId: 'gr_articular_infinitive',
        sourceType: 'INFERENCIA_POR_REGLAS'
      });

      const clauseForInf = clauses.find((cl) => cl.wordIds.includes(f.inf.id));
      const mainVerb = tokens.find((t) => t.isFiniteVerb && t.id !== f.inf.id && (!clauseForInf || !clauseForInf.wordIds.includes(t.id))) ||
        tokens.find((t) => t.isFiniteVerb && t.id !== f.inf.id) || null;
      const ctxInfo = evalTokenContext(f.inf, 0.72);
      const ctxScore01 = ctxInfo.score !== null ? ctxInfo.score : 0.65;

      if (prepKey === 'εισ') {
        const evalPurp = evaluateGreekInfinitiveFunction({ infinitive: f.inf, prep: f.prep, hasArticle: true, mainVerb, functionCandidate: 'purpose', contextScore: ctxScore01 });
        const evalRes = evaluateGreekInfinitiveFunction({ infinitive: f.inf, prep: f.prep, hasArticle: true, mainVerb, functionCandidate: 'result', contextScore: ctxScore01 });
        infEvaluations.push({ span, infId: f.inf.id, evaluations: [evalPurp, evalRes] });

        const topic = `Función de «${span}»: finalidad vs. resultado`;
        const lexStats = lookupRealLexicalStats(f.inf, { lexicon, lemmaIndex, language: 'greek' });
        const semPurp = evaluateSemanticScore({ documented: Boolean(f.inf.glossEs && f.inf.glossEs !== 'sin dato'), constructionCompatibility: 0.76, corpusFreq: lexStats.corpusFreq });
        const semRes = evaluateSemanticScore({ documented: Boolean(f.inf.glossEs && f.inf.glossEs !== 'sin dato'), constructionCompatibility: 0.78, corpusFreq: lexStats.corpusFreq });

        hypotheses.push(
          createHypothesis({
            id: `hyp_artinf_purpose_${f.inf.id}`,
            scope: 'CLAUSE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Finalidad / propósito («para / a fin de que»)',
            proposal: `La construcción «${span}» (preposición εἰς + artículo neutro τό + infinitivo) suele expresar intención o finalidad: la acción principal apunta hacia un propósito determinado. Su idoneidad depende de si el verbo principal expresa intención o voluntad.`,
            targetWordIds: [f.prep?.id, f.art.id, f.inf.id].filter(Boolean),
            supportingRules: ['gr_articular_infinitive'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: 'Construcción de infinitivo con artículo compatible con finalidad',
                detail: 'En griego koiné, εἰς τό seguido de infinitivo se emplea habitualmente para expresar propósito o meta de la acción principal.',
                ruleId: 'gr_articular_infinitive',
                wordIds: [f.prep?.id, f.art.id, f.inf.id].filter(Boolean)
              })
            ],
            difficulties: mainVerb && (mainVerb.voice === 'pasiva' || mainVerb.hasVoiceSyncretism)
              ? [`El verbo principal «${mainVerb.original}» describe un estado o percepción, lo que mantiene igualmente abierta la lectura de resultado.`]
              : [],
            translationImpact: `Se traduce con matiz de propósito: «para / a fin de que ${f.inf.glossEs}».`,
            mathInputs: {
              M: f.inf.morphMath?.score ?? null,
              morphCoverage: f.inf.morphMath?.coverage ?? 0,
              S: evalPurp.score,
              L: semPurp.score,
              C: ctxInfo.score
            }
          }),
          createHypothesis({
            id: `hyp_artinf_result_${f.inf.id}`,
            scope: 'CLAUSE',
            category: 'CONSTRUCCION',
            topic,
            label: 'Resultado / consecuencia («de modo que»)',
            proposal: `La misma construcción «${span}» (εἰς τό + infinitivo) también expresa consecuencia o resultado efectivo, especialmente cuando el verbo principal describe percepción, estado o evidencia manifiesta en lugar de una orden o propósito explícito.`,
            targetWordIds: [f.prep?.id, f.art.id, f.inf.id].filter(Boolean),
            supportingRules: ['gr_articular_infinitive'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: 'Construcción de infinitivo con artículo compatible con resultado',
                detail: 'En griego koiné la frontera entre propósito y consecuencia en εἰς τό + infinitivo suele ser permeable, y el verbo principal permite leerla como consecuencia.',
                ruleId: 'gr_articular_infinitive',
                wordIds: [f.prep?.id, f.art.id, f.inf.id].filter(Boolean)
              })
            ],
            difficulties: ['No existe una marca morfológica exclusiva que separe propósito de resultado en εἰς τό + infinitivo; la distinción depende del verbo principal y del contexto amplio.'],
            translationImpact: `Se traduce con matiz consecutivo: «de modo que / dando por resultado ${f.inf.glossEs}».`,
            mathInputs: {
              M: f.inf.morphMath?.score ?? null,
              morphCoverage: f.inf.morphMath?.coverage ?? 0,
              S: evalRes.score,
              L: semRes.score,
              C: ctxInfo.score
            }
          })
        );
      } else {
        const fnMap = { εν: 'temporal', δια: 'causal', προ: 'temporal' };
        const fnCand = fnMap[prepKey] || 'substantival';
        const evalInf = evaluateGreekInfinitiveFunction({ infinitive: f.inf, prep: f.prep, hasArticle: true, mainVerb, functionCandidate: fnCand, contextScore: ctxScore01 });
        infEvaluations.push({ span, infId: f.inf.id, evaluations: [evalInf] });
      }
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
          label: 'Las dos palabras trabajan como una sola acción continua',
          proposal: `Una construcción perifrástica es simplemente usar dos palabras para expresar una sola acción con más fuerza de duración o de estado, igual que cuando en español dices estaba cocinando en vez de cocinaba.\n\nBajo esta lectura, «${f.cop.original}» y «${f.participle.original}» se dan la mano para remarcar que la acción se mantiene en marcha o en un estado firme.`,
          targetWordIds: [f.cop.id, f.participle.id],
          supportingRules: ['gr_periphrastic'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.RULE, label: 'Verbo ser o estar unido a un participio', detail: 'Las dos piezas coinciden con el molde clásico que el griego usa para estirar una acción o remarcar su resultado.', ruleId: 'gr_periphrastic' })],
          difficulties: f.hasArticle ? ['Aquí el participio lleva artículo delante, algo que suele señalar a una persona aparte y debilita un poco la idea de que trabajen como un solo verbo doble.'] : [],
          translationImpact: `Resalta continuidad o estado: estaba o está «${f.participle.glossEs}».`
        }),
        createHypothesis({
          id: `hyp_peri_no_${f.participle.id}`,
          scope: 'CLAUSE',
          category: 'CONSTRUCCION',
          topic,
          label: 'Cada palabra conserva su propio papel por separado',
          proposal: `En esta lectura, «${f.cop.original}» y «${f.participle.original}» no se funden en una sola acción continua, sino que cada una trabaja por su cuenta.\n\nEs parecido a decir él estaba allí como alguien que enseña, donde el verbo ser ubica la escena y el participio añade una descripción independiente.`,
          targetWordIds: [f.cop.id, f.participle.id],
          supportingRules: ['gr_periphrastic'],
          favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.CONTEXT, label: 'Opción siempre válida para revisar', detail: 'Cada vez que aparecen juntos el verbo ser o estar y un participio conviene mirar si están cerquita y si falta artículo para decidir si forman equipo o trabajan separados.', wordIds: [f.participle.id] })],
          translationImpact: `Separa ambas ideas: estaba o era alguien que «${f.participle.glossEs}».`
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

  // F. Hipótesis para preposiciones polisémicas evaluadas con P(H) = f(régimen, caso, forma, construcción, verbo, contexto)
  const prepEvaluations = [];
  const prepDepsAll = dependencies.filter((x) => x.relation.startsWith('régimen preposicional'));
  const prepDeps = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return prepDepsAll.filter((d) => set.has(d.headId)).slice(0, 3);
      })
    : prepDepsAll.slice(0, 4);
  for (const d of prepDeps) {
    const prepTok = tokens.find((t) => t.id === d.headId);
    const govTok = tokens.find((t) => t.id === d.dependentId);
    if (!prepTok || !govTok) continue;
    const cl = clauses.find((c) => c.wordIds.includes(prepTok.id));
    const mainVerb = cl?.mainVerbId ? tokens.find((t) => t.id === cl.mainVerbId) : null;
    const pEval = evaluateGreekPreposition({
      prepToken: prepTok,
      governedToken: govTok,
      mainVerb,
      isArticularInfinitive: govTok.pos === 'infinitive'
    });
    prepEvaluations.push({ prepId: prepTok.id, span: `${prepTok.original} ${govTok.original}`, ...pEval });

    // No aplicar significados generales de preposición a un infinitivo articular (ya evaluado con INF(H))
    if (pEval.routedToInfinitiveEvaluator || govTok.pos === 'infinitive') continue;

    if (pEval.candidates.length >= 2) {
      const topic = `Matiz de la preposición «${prepTok.original} ${govTok.original}»`;
      const regConstraint = checkGreekPrepCaseConstraint(prepTok.normalizedLemma, govTok.case);
      const ctxInfo = evalTokenContext(govTok, 0.70);
      const lexStats = lookupRealLexicalStats(govTok, { lexicon, lemmaIndex, language: 'greek' });
      for (let sIdx = 0; sIdx < pEval.candidates.length; sIdx++) {
        const cand = pEval.candidates[sIdx];
        const semEval = evaluateSemanticScore({
          documented: Boolean(prepTok.glossEs && prepTok.glossEs !== 'sin dato'),
          constructionCompatibility: cand.score,
          corpusFreq: lexStats.corpusFreq
        });
        hypotheses.push(
          createHypothesis({
            id: `hyp_prep_${prepTok.id}_${sIdx}`,
            scope: 'PHRASE',
            category: 'SEMANTICA_COMPATIBLE',
            topic,
            label: cand.label,
            proposal: `En esta construcción, «${prepTok.original}» acompañada de «${govTok.original}» (${govTok.case || 'construcción dependiente'}) resulta compatible con la lectura de ${cand.label}, teniendo en cuenta el sustantivo y el verbo de la frase.`,
            targetWordIds: [prepTok.id, govTok.id],
            supportingRules: ['gr_case_morph_vs_function'],
            constraints: [regConstraint],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: `Compatibilidad de «${prepTok.original}» con el sentido de ${cand.label}`,
                detail: pEval.naturalSummary,
                wordIds: [prepTok.id, govTok.id],
                evidenceKey: `prep|${prepTok.id}|${govTok.id}|${cand.senseId}`
              })
            ],
            translationImpact: `Orienta la preposición en español hacia ${cand.label}.`,
            mathInputs: {
              M: govTok.morphMath?.score ?? null,
              morphCoverage: govTok.morphMath?.coverage ?? 0,
              S: cand.score,
              L: semEval.score,
              C: ctxInfo.score
            }
          })
        );
      }
    }
  }

  // F2. Evaluación funcional especializada de dativos libres
  const datRule = ruleRun.applied.find((r) => r.ruleId === 'gr_dative_functions');
  if (datRule && Array.isArray(datRule.data)) {
    for (const dTok of datRule.data.slice(0, 3)) {
      const cl = clauses.find((c) => c.wordIds.includes(dTok.id));
      const mainVerb = cl?.mainVerbId ? tokens.find((t) => t.id === cl.mainVerbId) : null;
      const ctxInfo = evalTokenContext(dTok, 0.70);
      const dEval = evaluateGreekDativeFunction({
        token: dTok,
        mainVerb,
        hasPreposition: false,
        contextScore: ctxInfo.score ?? 0.65
      });
      const topic = `Función del dativo libre «${dTok.original}»`;
      const lexStats = lookupRealLexicalStats(dTok, { lexicon, lemmaIndex, language: 'greek' });
      for (const o of dEval.candidates.slice(0, 3)) {
        const semEval = evaluateSemanticScore({
          documented: Boolean(dTok.glossEs && dTok.glossEs !== 'sin dato'),
          constructionCompatibility: o.factors.semantics,
          corpusFreq: lexStats.corpusFreq
        });
        hypotheses.push(
          createHypothesis({
            id: `hyp_dat_${o.functionId}_${dTok.id}`,
            scope: 'PHRASE',
            category: 'SINTAXIS',
            topic,
            label: `Dativo de ${o.label}`,
            proposal: `El dativo griego sin preposición abarca varias funciones. ${o.reason}`,
            targetWordIds: [dTok.id],
            supportingRules: ['gr_dative_functions', 'gr_case_morph_vs_function'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: `Compatibilidad funcional de ${o.label}`,
                detail: o.reason,
                ruleId: 'gr_dative_functions',
                wordIds: [dTok.id],
                evidenceKey: `dat|${dTok.id}|${o.functionId}`
              })
            ],
            difficulties: ['El caso dativo comparte terminación para estas funciones; el significado del sustantivo y del verbo ayudan a diferenciarlas.'],
            translationImpact: `Traduce «${dTok.original}» con matiz de ${o.label}.`,
            mathInputs: {
              M: dTok.morphMath?.score ?? null,
              morphCoverage: dTok.morphMath?.coverage ?? 0,
              S: o.score,
              L: semEval.score,
              C: ctxInfo.score
            }
          })
        );
      }
    }
  }

  // F3. Evaluación multifuncional de participios
  const partEvaluations = [];
  const partRule = ruleRun.applied.find((r) => r.ruleId === 'gr_participle_functions');
  if (partRule && Array.isArray(partRule.data)) {
    for (const item of partRule.data.slice(0, 3)) {
      const pt = item.participle;
      const cl = clauses.find((c) => c.wordIds.includes(pt.id));
      const mainVerb = cl?.mainVerbId ? tokens.find((t) => t.id === cl.mainVerbId) : null;
      const ctxInfo = evalTokenContext(pt, 0.72);
      const c01 = ctxInfo.score !== null ? ctxInfo.score : 0.65;
      const cands = [
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'circumstantial', circumstantialSubType: 'temporal', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'circumstantial', circumstantialSubType: 'causal', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'circumstantial', circumstantialSubType: 'concessive', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'circumstantial', circumstantialSubType: 'conditional', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'circumstantial', circumstantialSubType: 'modal', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'circumstantial', circumstantialSubType: 'final', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'attributive', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'predicative', contextScore: c01 }),
        evaluateGreekParticipleFunction({ participle: pt, headNoun: item.headNoun, mainVerb, hasArticle: item.hasArticle, functionCandidate: 'substantival', contextScore: c01 })
      ].sort((a, b) => b.score - a.score || a.candidate.localeCompare(b.candidate));
      partEvaluations.push({ participleId: pt.id, text: pt.original, evaluations: cands });

      const topic = `Función del participio «${pt.original}»`;
      const labels = {
        'circumstantial:temporal': 'Circunstancial temporal («al ser / mientras»)',
        'circumstantial:causal': 'Circunstancial causal / explicativo («porque / al ser»)',
        'circumstantial:concessive': 'Circunstancial concesivo («aunque»)',
        'circumstantial:conditional': 'Circunstancial condicional («si»)',
        'circumstantial:modal': 'Circunstancial modal («mediante / de modo que»)',
        'circumstantial:final': 'Circunstancial final («para / con miras a»)',
        attributive: 'Atributivo (califica a un sustantivo)',
        predicative: 'Predicativo (completa al sujeto junto con el verbo)',
        substantival: 'Sustantivado («el que / lo que…»)'
      };
      for (const ev of cands.slice(0, 3)) {
        hypotheses.push(
          createHypothesis({
            id: `hyp_part_${ev.candidate.replace(':', '_')}_${pt.id}`,
            scope: 'CLAUSE',
            category: 'CONSTRUCCION',
            topic,
            label: labels[ev.candidate] || ev.candidate,
            proposal: `El participio «${pt.original}» admite esta función considerando su concordancia, la relación con el verbo principal, el aspecto verbal y la presencia o ausencia de artículo.`,
            targetWordIds: [pt.id, item.headNoun?.id].filter(Boolean),
            supportingRules: ['gr_participle_functions'],
            favorableEvidence: [
              createEvidence({
                type: EVIDENCE_TYPE.RULE,
                label: `Compatibilidad funcional del participio: ${labels[ev.candidate] || ev.candidate}`,
                detail: 'La morfología, el aspecto y la relación con la cláusula principal permiten examinar esta lectura participial.',
                ruleId: 'gr_participle_functions',
                wordIds: [pt.id],
                evidenceKey: `part|${pt.id}|${ev.candidate}`
              })
            ],
            difficulties: ev.score < 0.65 ? ['Algunos indicios formales de esta función (como el artículo o un sustantivo próximo) resultan menos claros en esta frase.'] : [],
            translationImpact: `Orienta la lectura del participio como ${labels[ev.candidate] || ev.candidate}.`,
            mathInputs: {
              M: pt.morphMath?.score ?? null,
              morphCoverage: pt.morphMath?.coverage ?? 0,
              S: ev.score,
              C: ctxInfo.score
            }
          })
        );
      }
    }
  }

  // G. Sincretismo morfológico de voz M/P (evaluador dedicado independiente de la etiqueta del corpus)
  const voiceToks = clauses.length
    ? clauses.flatMap((cl) => {
        const set = new Set(cl.wordIds);
        return tokens.filter((t) => (t.isVoiceAmbiguous || t.hasVoiceSyncretism) && set.has(t.id)).slice(0, 3);
      })
    : tokens.filter((t) => t.isVoiceAmbiguous || t.hasVoiceSyncretism).slice(0, 4);
  for (const tok of voiceToks) {
    const topic = `Voz verbal ambigua (sincretismo M/P) en «${tok.original}»`;
    const cl = clauses.find((c) => c.wordIds.includes(tok.id));
    const clTokens = cl ? cl.wordIds.map((wid) => tokens.find((x) => x.id === wid)).filter(Boolean) : [];
    const hasHupoGen = clTokens.some((w) => w.pos === 'preposition' && w.normalizedLemma === 'υπο');
    const hasInstrumentalDative = clTokens.some((w) => w.case === 'dativo');
    const hasDirectObjectAcc = clTokens.some((w) => w.case === 'acusativo' && w.pos === 'noun');
    const corpusTag = tok.corpusAnnotatedVoice || tok.voice;
    const ctxInfo = evalTokenContext(tok, 0.70);
    const vEval = evaluateGreekVoiceFunction({
      token: tok,
      hasHupoGenAgent: hasHupoGen,
      hasInstrumentalDative,
      hasDirectObjectAcc,
      contextScore: ctxInfo.score ?? 0.65
    });

    hypotheses.push(
      createHypothesis({
        id: `hyp_voice_mid_${tok.id}`,
        scope: 'WORD',
        category: 'MORFOLOGIA',
        topic,
        label: 'Voz media (participación o interés del sujeto)',
        proposal: `En ${tok.tense || 'este tiempo'}, la voz media y la voz pasiva comparten exactamente la misma terminación en griego koiné. En voz media, el sujeto participa directamente en la acción o se ve afectado internamente por ella.`,
        targetWordIds: [tok.id],
        supportingRules: ['gr_voice_mp_syncretism'],
        favorableEvidence: [
          createEvidence({
            type: EVIDENCE_TYPE.MORPHOLOGY,
            label: 'Sincretismo morfológico medio y pasivo',
            detail: `La forma «${tok.original}» admite morfológicamente tanto voz media como voz pasiva; la etiqueta del corpus no sustituye el análisis del contexto.`,
            wordIds: [tok.id],
            evidenceKey: `voice_syn|${tok.id}|mid`
          })
        ],
        difficulties: hasHupoGen
          ? ['La presencia de un complemento con ὑπό suele favorecer una lectura pasiva con agente expreso.']
          : ['El contexto y el significado del verbo deben ayudar a valorar si resulta más adecuada la voz media o la pasiva.'],
        translationImpact: 'Destaca la implicación propia o autorreferente del sujeto.',
        mathInputs: {
          M: tok.morphMath?.score ?? null,
          morphCoverage: tok.morphMath?.coverage ?? 0,
          S: vEval.middle.score,
          C: ctxInfo.score
        }
      }),
      createHypothesis({
        id: `hyp_voice_pas_${tok.id}`,
        scope: 'WORD',
        category: 'MORFOLOGIA',
        topic,
        label: 'Voz pasiva (el sujeto recibe la acción)',
        proposal: `En voz pasiva, el sujeto recibe la acción realizada por otro agente (expreso o implícito). La ausencia de un agente explícito no impide la lectura pasiva en griego koiné.${corpusTag === 'pasiva' ? ' El corpus consulta esta forma como pasiva por criterio contextual y léxico, aunque la terminación también coincide con la voz media.' : ''}`,
        targetWordIds: [tok.id],
        supportingRules: ['gr_voice_mp_syncretism'],
        favorableEvidence: [
          createEvidence({
            type: EVIDENCE_TYPE.MORPHOLOGY,
            label: 'Forma compatible con voz pasiva',
            detail: `La terminación de «${tok.original}» es plenamente compatible con una lectura pasiva.`,
            wordIds: [tok.id],
            evidenceKey: `voice_syn|${tok.id}|pas`
          }),
          ...(corpusTag === 'pasiva' ? [createEvidence({
            type: EVIDENCE_TYPE.CORPUS_DATA,
            label: 'Anotación de referencia del corpus',
            detail: `El corpus consulta esta forma como pasiva. Se considera un dato de referencia y no una prueba morfológica absoluta.`,
            source: tok.source,
            wordIds: [tok.id],
            evidenceKey: `voice_corpus|${tok.id}|pas`,
            reliability: 0.72,
            relevance: 0.40
          })] : [])
        ],
        difficulties: !hasHupoGen
          ? ['No aparece un agente expreso con ὑπό en esta cláusula; aunque eso no descarta la voz pasiva, obliga a apoyarse en el verbo y el contexto.']
          : [],
        translationImpact: `Se lee como una acción recibida: es o son «${tok.glossEs}».`,
        mathInputs: {
          M: tok.morphMath?.score ?? null,
          morphCoverage: tok.morphMath?.coverage ?? 0,
          S: vEval.passive.score,
          C: ctxInfo.score
        }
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

  const avgMorphScore = tokens.length
    ? round4(tokens.reduce((a, t) => a + (t.morphMath?.score ?? 0), 0) / tokens.length)
    : null;
  const avgMorphCoverage = tokens.length
    ? round4(tokens.reduce((a, t) => a + (t.morphMath?.coverage ?? 0), 0) / tokens.length)
    : 0;

  const epistemicLayers = {
    [EPISTEMIC_LAYERS.MORPHOLOGICAL_DATA]: tokens.map((t) => ({ id: t.id, form: t.original, morphCode: t.morphCode, morphScore: t.morphMath?.score ?? null, coverage: t.morphMath?.coverage ?? 0 })),
    [EPISTEMIC_LAYERS.CORPUS_DATA]: {
      hasMacula,
      source: hasMacula ? 'MACULA Greek (SBLGNT · CC BY 4.0)' : 'Sin anotaciones MACULA',
      passageWordsLoaded: passageWords.length,
      lexiconLoaded: Boolean(lexicon),
      lemmaIndexLoaded: Boolean(lemmaIndex)
    },
    [EPISTEMIC_LAYERS.GRAMMATICAL_RULES]: ruleRun.applied.map((r) => ({ ruleId: r.ruleId, name: r.name, conclusion: r.conclusion })),
    [EPISTEMIC_LAYERS.SYNTACTIC_INFERENCES]: dependencies.filter((d) => d.sourceType !== 'DATO_DE_CORPUS').map((d) => ({ head: d.headText, dependent: d.dependentText, relation: d.relation })),
    [EPISTEMIC_LAYERS.SEMANTIC_INFERENCES]: prepEvaluations.map((p) => ({ span: p.span, candidates: p.candidates })),
    [EPISTEMIC_LAYERS.CONTEXTUAL_CONCLUSIONS]: hypothesisGroups.map((g) => ({ topic: g.topic, delta: g.mathComparison?.delta ?? null, hasTie: g.hasTie, bestSupportedLabel: g.bestSupportedLabel }))
  };

  return {
    verseId,
    language: 'greek',
    engineVersion: ENGINE_VERSION,
    mathEngineVersion: MATH_ENGINE_VERSION,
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
    syntaxGraph,
    clauseSyntaxScores,
    correlativePairs,
    prepEvaluations,
    participleEvaluations: partEvaluations,
    infinitiveEvaluations: infEvaluations,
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
      correlativePairsCount: correlativePairs.length,
      totalHypotheses: hypotheses.length,
      discardedHypotheses: hypotheses.filter((h) => h.status === HYPOTHESIS_STATUS.DISCARDED).length,
      ambiguousGroups: hypothesisGroups.filter((g) => g.hasTie).length
    },
    summaryExplanations,
    translations,
    trace: trace.toJSON()
  };
}
