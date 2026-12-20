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
          proposal: `Una preposición es una palabrita puente, como en, con, por o hacia, que en griego cambia de matiz según el caso gramatical de la palabra siguiente.\n\nAquí «${prepTok.original}» unida a «${govTok.original}» en caso ${govTok.case || 'de infinitivo'} puede expresar naturalmente la idea de ${senses[sIdx]}, igual que en español la palabra por cambia entre pasear por el parque y llegar por el tren.`,
          targetWordIds: [prepTok.id, govTok.id],
          supportingRules: ['gr_case_morph_vs_function'],
          favorableEvidence: [
            createEvidence({
              type: EVIDENCE_TYPE.RULE,
              label: `Sentido conocido de «${prepTok.original}»`,
              detail: `Los textos griegos de la época usan habitualmente este puente con este caso para transmitir ${senses[sIdx]}. El contexto de la oración decide cuál encaja con más naturalidad.`,
              wordIds: [prepTok.id, govTok.id]
            })
          ],
          translationImpact: `Orienta la preposición en español hacia ${senses[sIdx]}.`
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
        label: 'Voz media (participa para sí mismo)',
        proposal: `La voz de un verbo te cuenta si el protagonista hace la acción o la recibe. En la voz media, el protagonista participa personalmente en la acción o la realiza para su propio bien e interés, parecido a cuando eliges un libro para ti mismo en vez de comprarlo para un extraño.\n\nEn esta lectura, «${tok.original}» muestra a quien actúa involucrado directamente en lo que ocurre. Ojo: muchos verbos griegos cotidianos se visten con este traje medio aunque su significado en español se lea de manera totalmente activa y normal.`,
        targetWordIds: [tok.id],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Una sola forma escrita sirve para dos voces', detail: 'En este tiempo verbal del griego, la voz media y la voz pasiva se escriben exactamente igual, como una sola prenda que sirve para dos usos. Solo leyendo el resto de la frase sabes cuál queda mejor.', wordIds: [tok.id] })],
        translationImpact: `Muestra implicación personal del protagonista: para sí o por sí mismo.`
      }),
      createHypothesis({
        id: `hyp_voice_pas_${tok.id}`,
        scope: 'WORD',
        category: 'MORFOLOGIA',
        topic,
        label: 'Voz pasiva (recibe la acción de otro)',
        proposal: `En la voz pasiva el protagonista no realiza la acción con sus propias manos, sino que la recibe de parte de alguien o algo más, igual que cuando dices el paquete fue entregado por el cartero.\n\nBajo esta lectura, «${tok.original}» pone el foco en quien vive o recibe el efecto de «${tok.glossEs}», en vez de quien lo provoca.`,
        targetWordIds: [tok.id],
        favorableEvidence: [createEvidence({ type: EVIDENCE_TYPE.MORPHOLOGY, label: 'Una sola forma escrita sirve para dos voces', detail: 'Como en este tiempo la voz media y la voz pasiva comparten exactamente la misma terminación, la gramática sola deja abiertas ambas posibilidades y pide mirar quién actúa realmente en el contexto.', wordIds: [tok.id] })],
        translationImpact: `Se lee como una acción recibida: es o fue «${tok.glossEs}».`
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
