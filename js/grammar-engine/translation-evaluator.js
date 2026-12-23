/**
 * Motor F: Evaluación neutral y verificable de traducciones alternativas.
 *
 * REGLAS DE NEUTRALIDAD ESTRICTA:
 * - No favorece interpretaciones trinitarias ni no trinitarias.
 * - Solo incluye alternativas con justificación lingüística identificable.
 * - Diferencia estrictamente:
 *   A = Gramaticalmente posible
 *   B = Gramaticalmente favorecida
 *   C = Contextual y semánticamente mejor respaldada
 *   D = Incompatible con los datos o requiere supuestos adicionales
 * - Nunca convierte una posibilidad gramatical en prueba doctrinal.
 */
import { EVIDENCE_TYPES, createEvidenceRecord } from './evidence.js';

export const TRANSLATION_GRADES = Object.freeze({
  A: {
    code: 'A',
    shortLabel: 'Gramaticalmente posible',
    fullLabel: 'A · Traducción gramaticalmente posible',
    tone: 'possibility'
  },
  B: {
    code: 'B',
    shortLabel: 'Gramaticalmente favorecida',
    fullLabel: 'B · Traducción gramaticalmente favorecida',
    tone: 'grounded'
  },
  C: {
    code: 'C',
    shortLabel: 'Mejor respaldada en contexto',
    fullLabel: 'C · Traducción contextual y semánticamente mejor respaldada',
    tone: 'direct'
  },
  D: {
    code: 'D',
    shortLabel: 'Incompatible o requiere supuestos',
    fullLabel: 'D · Incompatible con los datos o requiere supuestos adicionales',
    tone: 'undetermined'
  }
});

function alt({ grade, translation, shortLabel = '', correspondence, syntaxStructure, morphCompat, syntaxCompat, semanticCompat, contextCoherence, pros, objections, unexplained }) {
  const meta = TRANSLATION_GRADES[grade] || TRANSLATION_GRADES.A;
  return {
    grade: meta.code,
    gradeLabel: meta.fullLabel,
    shortLabel: shortLabel || meta.shortLabel,
    tone: meta.tone,
    translation,
    correspondence,
    syntaxStructure,
    morphCompat,
    syntaxCompat,
    semanticCompat,
    contextCoherence,
    pros: Array.isArray(pros) ? pros : [pros].filter(Boolean),
    objections: Array.isArray(objections) ? objections : [objections].filter(Boolean),
    unexplained: Array.isArray(unexplained) ? unexplained : [unexplained].filter(Boolean)
  };
}

/**
 * Fichas filológicas neutrales para los pasajes clásicos con construcciones
 * gramaticales genuinamente debatidas (Stage 3.6 + textos paralelos hebreos).
 * La clave usa `<bookId>:<chapter>:<verse>` (o alias de versificación masorética).
 */
const CURATED_EVALUATIONS = {
  'nt_jhn:1:1': [
    {
      expression: 'καὶ θεὸς ἦν ὁ λόγος',
      translit: 'kai theos ēn ho logos',
      focusTerms: ['θεὸς', 'θεός', 'ἦν', 'λόγος'],
      simpleIntro: 'El sujeto es ὁ λόγος («la Palabra», con artículo). El predicado nominal es θεός (sin artículo, colocado antes del verbo «era»). Las gramáticas griegas distinguen tres maneras principales de leer un predicado así: definido, cualitativo o indefinido.',
      sourceNote: 'Basado en la estructura directa MACULA Nestle 1904 (P-VC-S) y la discusión gramatical estándar sobre predicados nominales anartros preverbales (Colwell, Harner, Wallace).',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Lectura cualitativa (gramaticalmente favorecida)',
          translation: 'y la Palabra era divina / de naturaleza divina / Dios (en sentido cualitativo)',
          correspondence: 'Predicado anartro preverbal θεός expresando cualidad o naturaleza de ὁ λόγος.',
          syntaxStructure: 'Cláusula copulativa P-VC-S: predicado cualitativo + verbo copulativo + sujeto articulado.',
          morphCompat: 'Compatible: θεός en nominativo singular masculino concuerda con ὁ λόγος.',
          syntaxCompat: 'Alta: coincide con el patrón frecuente de predicados anartros preverbales (p. ej. Jn 4:24 πνεῦμα ὁ θεός; 1 Jn 4:8).',
          semanticCompat: 'Compatible con el uso bíblico de θεός para expresar esencia o condición divina.',
          contextCoherence: 'Mantiene tanto la distinción de la cláusula previa (πρὸς τὸν θεόν) como la estrecha afinidad con Dios.',
          pros: [
            'Explica por qué el autor omitió el artículo en θεός mientras lo conservó en ὁ λόγος.',
            'Respeta simultáneamente las cláusulas 2 («estaba con Dios») y 3.'
          ],
          objections: [
            'En español no existe un equivalente de una sola palabra igual de flexible que el griego θεός anartro («divino» o «Dios» introducen matices propios).'
          ],
          unexplained: [
            'La sintaxis por sí sola no decide el alcance teológico exacto del adjetivo «divino».'
          ]
        }),
        alt({
          grade: 'A',
          shortLabel: 'Lectura definida (gramaticalmente posible)',
          translation: 'y la Palabra era Dios',
          correspondence: 'Vierte θεός sin artículo como equivalente definido al sujeto ὁ λόγος (patrón de Colwell).',
          syntaxStructure: 'Cláusula copulativa P-VC-S con predicado considerado definido por contexto.',
          morphCompat: 'Compatible: nominativo singular masculino.',
          syntaxCompat: 'Posible, aunque el artículo suele aparecer si se pretende identidad estricta e intercambiable (convertibilidad).',
          semanticCompat: 'Compatible con una predicación de identidad o unidad en el sentido tradicional.',
          contextCoherence: 'Debe equilibrarse con la cláusula 2 (πρὸς τὸν θεόν, donde ὁ λόγος se distingue de τὸν θεόν).',
          pros: [
            'Es la traducción tradicional más extendida en versiones españolas (RVR1960, LBLA, NVI, DHH).',
            'Concuerda con la tendencia documentada por Colwell para algunos predicados definidos preverbales.'
          ],
          objections: [
            'No todos los predicados preverbales anartros son definidos; muchos resultan cualitativos.',
            'Si se lee como identidad estricta absoluta («el Dios»), podría colisionar con la distinción de la cláusula anterior.'
          ],
          unexplained: [
            'Por qué el autor no escribió ὁ θεός si hubiese querido una ecuación reversible.'
          ]
        }),
        alt({
          grade: 'A',
          shortLabel: 'Lectura indefinida (gramaticalmente posible)',
          translation: 'y la Palabra era un dios',
          correspondence: 'El griego no posee artículo indeterminado; un sustantivo anartro puede ocasionalmente verterse con «un».',
          syntaxStructure: 'Cláusula copulativa P-VC-S con predicado leído como clasificador de categoría.',
          morphCompat: 'Compatible: nominativo singular masculino.',
          syntaxCompat: 'Posible en griego cuando el contexto exige un miembro indefinido de una clase.',
          semanticCompat: 'En el marco bíblico monoteísta, «un dios» exige precisar que no implica politeísmo.',
          contextCoherence: 'Presente en traducciones como TNM 1987/2019; otros filólogos consideran que un predicado preverbal en Jn 1:1 apunta más a cualidad que a indefinitud.',
          pros: [
            'Refleja visiblemente la ausencia de artículo en θεός frente a τὸν θεόν en la cláusula anterior.',
            'Distingue de inmediato entre sujeto y referente de τὸν θεόν.'
          ],
          objections: [
            'En estudios sobre predicados nominales preverbales (Harner), la frecuencia de predicados puramente indefinidos es baja comparada con los cualitativos o definidos.',
            'En español «un dios» puede sonar a politeísmo si no se acompaña de nota aclaratoria.'
          ],
          unexplained: [
            'La ausencia de un paralelo claro en Juan donde θεός anartro preverbal exija necesariamente un sentido indefinido numeral.'
          ]
        }),
        alt({
          grade: 'D',
          shortLabel: 'Invertir sujeto y predicado (incompatible)',
          translation: 'y Dios era la Palabra',
          correspondence: 'Trata a θεός como sujeto y a ὁ λόγος como predicado.',
          syntaxStructure: 'Invierte el rol marcado por el artículo determinado.',
          morphCompat: 'Ambos son nominativo singular.',
          syntaxCompat: 'Desfavorecida/incompatible: cuando hay un sustantivo articulado (ὁ λόγος) y otro anartro (θεός) en la misma cláusula copulativa, el articulado es el sujeto.',
          semanticCompat: 'Altera el tema discursivo del prólogo (que viene tratando de ὁ λόγος).',
          contextCoherence: 'Rompe el hilo de las tres cláusulas seguidas cuyo sujeto es ὁ λόγος.',
          pros: ['Solo refleja el orden literal superficial de las palabras griegas.'],
          objections: ['Ignora la regla sintáctica de identificación sujeto-predicado en cláusulas copulativas griegas.'],
          unexplained: ['Por qué el artículo está en λόγος y no en θεός.']
        })
      ]
    }
  ],
  'nt_jhn:1:14': [
    {
      expression: 'δόξαν ὡς μονογενοῦς παρὰ πατρός',
      translit: 'doxan hōs monogenous para patros',
      focusTerms: ['μονογενοῦς', 'πατρός', 'δόξαν'],
      simpleIntro: 'El adjetivo μονογενής (de μόνος «único» + γένος «clase/linaje/estirpe») aparece aquí en genitivo singular sin artículo tras ὡς («como de»).',
      sourceNote: 'Análisis léxico-morfológico sobre Nestle 1904 y entrada Strong G3439.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Sentido de unicidad de clase',
          translation: 'gloria como del hijo único / único en su clase de parte del Padre',
          correspondence: 'μονογενοῦς deriva primariamente de μόνος + γένος («único de su género/clase»).',
          syntaxStructure: 'Sintagma comparativo (ὡς) con genitivo anartro y complemento de origen (παρὰ πατρός).',
          morphCompat: 'Exacta: genitivo singular masculino.',
          syntaxCompat: 'Natural como genitivo descriptivo/posesivo dependiente de δόξαν.',
          semanticCompat: 'Concuerda con el uso en Heb 11:17 (Isaac respecto de Abrahán) y la literatura koiné.',
          contextCoherence: 'Armoniza con la frase inmediata «de parte del Padre».',
          pros: ['Evita derivar erróneamente la segunda raíz solo de γεννάω («engendrar»).'],
          objections: ['La tradición latina unigenitus consolidó «unigénito» en español.'],
          unexplained: ['La ausencia de la palabra explícita υἱοῦ («hijo») aquí se suple contextualmente por πατρός.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Traducción tradicional «unigénito»',
          translation: 'gloria como del unigénito del Padre',
          correspondence: 'Equivalente histórico proveniente del latín unigenitus.',
          syntaxStructure: 'Genitivo adjetival sustantivado contextualmente.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta.',
          semanticCompat: 'Posible por tradición léxica posterior, aunque los léxicos modernos (BDAG, Louw-Nida 58.52) destacan «único en su especie/hijo único».',
          contextCoherence: 'Frecuente en RVR1960, LBLA y TNM 1987/2019.',
          pros: ['Conserva el vínculo semántico familiar con «padre».'],
          objections: ['Puede inducir a pensar exclusivamente en generación biológica desde la etimología.'],
          unexplained: ['El uso de μονογενής en contextos donde no hay exclusividad de nacimiento literal (p. ej. Isaac en Heb 11:17).']
        })
      ]
    }
  ],
  'nt_jhn:3:2': [
    {
      expression: 'ἀπὸ θεοῦ ἐλήλυθας διδάσκαλος',
      translit: 'apo theou elēlythas didaskalos',
      focusTerms: ['θεοῦ', 'διδάσκαλος', 'ἐλήλυθας'],
      simpleIntro: 'Tanto θεοῦ (genitivo sin artículo tras preposición ἀπό) como διδάσκαλος (nominativo sin artículo) ilustran que en griego un sustantivo anartro puede funcionar como definido o como categoría descriptiva según su contexto.',
      sourceNote: 'Nestle 1904 + regla de sustantivos anartros.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Mejor respaldada en contexto',
          translation: 'has venido de Dios como maestro',
          correspondence: 'ἀπὸ θεοῦ (objeto de preposición definido por contexto) + διδάσκαλος (predicado nominal/aposición clasificadora).',
          syntaxStructure: 'PP (origen) + Verbo perfecto + Predicado/aposición en nominativo.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta: el sujeto está en ἐλήλυθας (2.ª sg.) y διδάσκαλος describe su rol.',
          semanticCompat: 'Refleja la distinción entre el referente único (θεοῦ tras preposición) y el rol descriptivo (διδάσκαλος).',
          contextCoherence: 'Alineada con el reconocimiento respetuoso de Nicodemo («Rabí»).',
          pros: ['Demuestra de forma práctica que la falta de artículo no opera igual en ἀπὸ θεοῦ que en διδάσκαλος.'],
          objections: ['Ninguna significativa en el plano gramatical.'],
          unexplained: ['No determina por sí misma el alcance cristológico pleno que Juan desarrolla más adelante en el capítulo.']
        })
      ]
    }
  ],
  'nt_tit:2:13': [
    {
      expression: 'τοῦ μεγάλου θεοῦ καὶ σωτῆρος ἡμῶν Ἰησοῦ Χριστοῦ',
      translit: 'tou megalou theou kai sōtēros hēmōn Iēsou Christou',
      focusTerms: ['θεοῦ', 'σωτῆρος', 'μεγάλου', 'Ἰησοῦ'],
      simpleIntro: 'Un solo artículo (τοῦ) precede a dos sustantivos singulares no propios (θεοῦ y σωτῆρος) unidos por καί («y»). El debate lingüístico gira en torno a si ambos títulos designan a un mismo referente o a dos.',
      sourceNote: 'MACULA Nestle 1904 + regla de Granville Sharp y análisis sintáctico de las cartas pastorales.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Un solo referente (favorecida por patrón TSKS)',
          translation: 'de nuestro gran Dios y Salvador, Jesucristo',
          correspondence: 'Artículo único τοῦ rigiendo a θεοῦ y σωτῆρος en singular, no propios, unidos por καί.',
          syntaxStructure: 'Sintagma genitivo único coordinado bajo un solo artículo (artículo + sust.1 + καί + sust.2).',
          morphCompat: 'Exacta: ambos núcleos están en genitivo singular masculino.',
          syntaxCompat: 'Alta: cumple las condiciones formales de la construcción TSKS (Granville Sharp).',
          semanticCompat: 'Coherente con la yuxtaposición inmediata de Ἰησοῦ Χριστοῦ en aposición.',
          contextCoherence: 'Apoyada por varios comentaristas y versiones (NVI, LBLA, NBLA, RVC).',
          pros: [
            'Aplica consistentemente el patrón artículo único + sust. sg. + καί + sust. sg. (cf. 2 Pe 1:1).',
            'Explica el uso del verbo/sustantivo ἐπιφάνεια («manifestación»), que en las Pastorales suele aplicarse a Cristo.'
          ],
          objections: [
            'El patrón tiene un margen de debate cuando intervienen pronombres posesivos (ἡμῶν) y nombres propios adyacentes (Ἰησοῦ Χριστοῦ).',
            'En otros pasajes paulinos se distingue con claridad entre «Dios» y «Cristo».'
          ],
          unexplained: [
            'Por qué Pablo no repite esa formulación exacta en sus epístolas principales indiscutidas.'
          ]
        }),
        alt({
          grade: 'A',
          shortLabel: 'Dos referentes distintos (gramaticalmente posible)',
          translation: 'del gran Dios y de nuestro Salvador, Cristo Jesús',
          correspondence: 'Separa τοῦ μεγάλου θεοῦ de σωτῆρος ἡμῶν Ἰησοῦ Χριστοῦ apoyándose en el uso paulino habitual y en ἡμῶν.',
          syntaxStructure: 'Dos sustantivos coordinados con un solo artículo que modifica primariamente al primero.',
          morphCompat: 'Compatible morfológicamente.',
          syntaxCompat: 'Menor apoyo en la regla estricta TSKS, aunque algunos autores citan excepciones por influencia del posesivo o nombres propios.',
          semanticCompat: 'Compatible con el uso frecuente de σωτήρ aplicado a Dios y a Cristo en Tito.',
          contextCoherence: 'Adoptada por versiones como TNM 1987/2019 y DHH (o en nota al pie en RVR/NVI).',
          pros: [
            'Mantiene la distinción habitual entre Dios Padre y Jesucristo presente en Tito 1:4 y otras cartas.',
            'Explica por qué ἡμῶν aparece junto a σωτῆρος.'
          ],
          objections: [
            'No explica fácilmente la ausencia de un segundo artículo τοῦ antes de σωτῆρος en un texto koiné estándar.'
          ],
          unexplained: [
            'La ausencia del segundo artículo que habría eliminado cualquier ambigüedad.'
          ]
        })
      ]
    }
  ],
  'nt_rom:9:5': [
    {
      expression: 'ὁ ὢν ἐπὶ πάντων θεὸς εὐλογητὸς εἰς τοὺς αἰῶνας',
      translit: 'ho ōn epi pantōn theos eulogētos eis tous aiōnas',
      focusTerms: ['θεὸς', 'θεός', 'εὐλογητὸς', 'εὐλογητός', 'ὢν'],
      simpleIntro: 'El griego antiguo original no tenía signos de puntuación modernos (puntos ni comas). La relación entre ὁ ὢν… y θεὸς εὐλογητός depende de si la cláusula se lee como continuación sobre el Mesías o como doxología independiente.',
      sourceNote: 'Nestle 1904 + crítica de puntuación textual del Nuevo Testamento.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Aposición / continuación sobre Cristo',
          translation: '…el Cristo, el cual es Dios sobre todas las cosas, bendito por los siglos',
          correspondence: 'Toma ὁ ὢν como participio sustantivado en aposición directa a ὁ Χριστός.',
          syntaxStructure: 'Cláusula participial continua sin ruptura de punto.',
          morphCompat: 'Exacta: ὁ ὢν (nom. sg. masc.) concuerda naturalmente con ὁ Χριστός (mismo género y número).',
          syntaxCompat: 'Alta: la fórmula ὁ ὢν normalmente refiere al antecedente inmediato previo.',
          semanticCompat: 'Coherente si se atribuye predicación divina o exalta el rol supremo del Mesías.',
          contextCoherence: 'Adoptada en RVR1960, LBLA, NBLA, NVI.',
          pros: ['Explicación más directa del participio articular ὁ ὢν.', 'El adjetivo εὐλογητός aparece después de θεός (en doxologías independientes suele ir antes).'],
          objections: ['Algunos exegetas señalan que Pablo suele reservar ὁ θεός/εὐλογητός para Dios Padre.'],
          unexplained: ['La rareza estadística de que Pablo cierre una lista de privilegios con esa afirmación exacta sobre el Mesías.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Doxología independiente (gramaticalmente posible)',
          translation: '…el Cristo. ¡Dios, que está sobre todo, sea bendito por los siglos!',
          correspondence: 'Coloca una pausa fuerte tras σάρκα y lee εὐλογητός con cópula implícita («sea bendito»).',
          syntaxStructure: 'Cláusula nominal independiente de bendición (verbo optativo «sea» implícito).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible: los manuscritos carecen de puntuación y permiten iniciar una oración nueva.',
          semanticCompat: 'Concuerda con la costumbre judía y paulina de concluir enumeraciones solemnes con una doxología a Dios.',
          contextCoherence: 'Adoptada en TNM 1987/2019 y como nota alternativa en varias biblias críticas (p. ej. NRSV, NAB).',
          pros: ['Armoniza con la teología paulina típica donde Dios Padre es llamado «bendito por los siglos» (2 Co 11:31; Rom 1:25).'],
          objections: ['Las doxologías independientes con εὐλογητός en LXX y NT suelen colocar εὐλογητός al inicio de la cláusula, no al final.', 'Deja un poco suelto el participio ὁ ὢν al inicio.'],
          unexplained: ['El orden θεὸς εὐλογητός en lugar de εὐλογητὸς ὁ θεός.']
        })
      ]
    }
  ],
  'nt_col:1:15': [
    {
      expression: 'πρωτότοκος πάσης κτίσεως',
      translit: 'prōtotokos pasēs ktiseōs',
      focusTerms: ['πρωτότοκος', 'πάσης', 'κτίσεως'],
      simpleIntro: 'El genitivo πάσης κτίσεως («de toda creación») unido al nominativo πρωτότοκος («primogénito») es un caso clásico donde el caso genitivo admite más de una función sintáctica (partitivo o comparativo/de preeminencia).',
      sourceNote: 'Nestle 1904 + sintaxis del genitivo griego.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Genitivo de preeminencia / subordinación',
          translation: 'el primogénito sobre toda creación / antes de toda creación',
          correspondence: 'Trata πάσης κτίσεως como genitivo de rango o comparación (el término superlativo/ordinal respecto a lo creado).',
          syntaxStructure: 'Nominativo + genitivo de comparación/subordinación.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible en koiné, especialmente si el contexto (v. 16: «en él fueron creadas todas las cosas») distingue al sujeto de lo creado.',
          semanticCompat: 'Coincide con el uso bíblico de «primogénito» como título de rango y preeminencia (Sal 89:27).',
          contextCoherence: 'Adoptada en NVI, NBLA, DHH («anterior a / por encima de»).',
          pros: ['Se apoya directamente en el argumento explicativo del v. 16 (ὅτι «porque en él fueron creadas todas las cosas»).'],
          objections: ['El genitivo comparativo suele acompañarse de adjetivos comparativos en -τερος, aunque πρωτότοκος tiene fuerza temporal/ordinal.'],
          unexplained: ['Por qué no se usó una preposición explícita como πρό si el autor solo quería decir «anterior a».']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Genitivo partitivo (gramaticalmente posible)',
          translation: 'el primogénito de toda la creación',
          correspondence: 'Vierte literalmente el genitivo manteniendo su posible valor partitivo (primero dentro de un conjunto).',
          syntaxStructure: 'Nominativo + genitivo partitivo/posesivo.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta en la construcción literal estándar de πρωτότοκος + genitivo.',
          semanticCompat: 'Compatible con el sentido literal «primer nacido dentro de un grupo» (p. ej. Rom 8:29 «primogénito entre muchos hermanos»).',
          contextCoherence: 'Presente literalmente en RVR1960, LBLA y TNM 1987/2019 (donde el matiz se interpreta desde v. 16 y Ap 3:14).',
          pros: ['Es la traducción más literal y neutra del genitivo griego sin añadir preposiciones.'],
          objections: ['Debe armonizarse con la frase inmediata del v. 16 («todas las cosas» vs «todas las demás cosas»).'],
          unexplained: ['La ambigüedad inherente de la expresión «de toda creación» en español.']
        })
      ]
    }
  ],
  'nt_col:1:16': [
    {
      expression: 'ἐν αὐτῷ ἐκτίσθη τὰ πάντα … δι᾽ αὐτοῦ καὶ εἰς αὐτόν',
      translit: 'en autō ektisthē ta panta … di autou kai eis auton',
      focusTerms: ['πάντα', 'ἐκτίσθη', 'αὐτῷ', 'αὐτοῦ'],
      simpleIntro: 'El uso de las tres preposiciones ἐν («en/por medio de»), διά («por medio de») y εἰς («para/hacia») junto a τὰ πάντα («todas las cosas») marca la relación entre el agente/medio y la totalidad mencionada.',
      sourceNote: 'Nestle 1904 + régimen preposicional griego.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Traducción directa sin palabra añadida',
          translation: 'en/por medio de él fueron creadas todas las cosas… mediante él y para él',
          correspondence: 'τὰ πάντα significa literalmente «todas las cosas»; no figura la palabra griega ἄλλα («otras/demás»).',
          syntaxStructure: 'PP(ἐν+dat) + verbo pasivo aoristo + sujeto neutro plural (τὰ πάντα).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta: sujeto neutro plural con verbo en singular (schema Atticum).',
          semanticCompat: 'Literal con el léxico de πᾶς.',
          contextCoherence: 'Usada en la mayoría de ediciones (RVR1960, LBLA, NVI, DHH).',
          pros: ['No introduce léxico ausente en el manuscrito griego.'],
          objections: ['Algunos traductores consideran que el v. 15 («primogénito de toda creación») implica implícitamente «todas las [demás] cosas».'],
          unexplained: ['La interpretación contextual de si «todas» incluye al sujeto o lo distingue del conjunto.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Con elipsis contextual «[demás]»',
          translation: 'por medio de él todas las [otras] cosas fueron creadas',
          correspondence: 'Interpreta que el sujeto queda excluido implícitamente del conjunto τὰ πάντα (comparado con usos como 1 Co 15:27 o Fil 2:9).',
          syntaxStructure: 'Elipsis inferida del contexto inmediato (v. 15).',
          morphCompat: 'La palabra «otras/demás» no está escrita en el texto griego (se suele señalar entre corchetes en ediciones honestas).',
          syntaxCompat: 'Compatible solo si el contexto del v. 15 se entiende como genitivo partitivo estricto.',
          semanticCompat: 'Posible como aclaración de sentido en algunos paralelos de πᾶς (p. ej. Lc 13:2; 1 Co 15:27).',
          contextCoherence: 'Usada por TNM 1987 (con corchetes) y TNM 2019 (sin corchetes en el texto principal).',
          pros: ['Busca coherencia interna con la lectura partitiva del v. 15 y la exclusión obvia del propio agente.'],
          objections: ['Requiere añadir una palabra ausente en el griego cuando no aparece un marcador expreso como ἐκτός («excepto», cf. 1 Co 15:27).'],
          unexplained: ['Por qué el autor no añadió ἄλλος o ἐκτός si buscaba explicitar esa exclusión.']
        })
      ]
    }
  ],
  'nt_heb:1:8': [
    {
      expression: 'ὁ θρόνος σου ὁ θεὸς εἰς τὸν αἰῶνα τοῦ αἰῶνος',
      translit: 'ho thronos sou ho theos eis ton aiōna tou aiōnos',
      focusTerms: ['θρόνος', 'θεὸς', 'θεός', 'αἰῶνα'],
      simpleIntro: 'Cita de Salmo 45:6 (LXX 44:7). La forma articulada ὁ θεός en nominativo puede funcionar como vocativo (apelación: «¡Oh Dios!») o como predicado nominal («Dios es tu trono»).',
      sourceNote: 'Nestle 1904 + sintaxis del nominativo apelativo en la Septuaginta (LXX).',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Nominativo por vocativo (favorecida en LXX/NT)',
          translation: 'Tu trono, oh Dios, es por los siglos de los siglos',
          correspondence: 'ὁ θεός en nominativo articulado con función vocativa (común en la LXX traduciendo אֱלֹהִים vocativo).',
          syntaxStructure: 'Sujeto (ὁ θρόνος σου) + vocativo (ὁ θεός) + PP (cópula «es» implícita).',
          morphCompat: 'Exacta: en koiné/LXX el nominativo articulado reemplaza frecuentemente al vocativo θεέ.',
          syntaxCompat: 'Alta: encaja con el estilo del Salmo 45 y la estructura con el contraste «pero acerca del Hijo» (v. 8) frente a «de los ángeles» (v. 7).',
          semanticCompat: 'Natural en estilo hímnico y real del salmo.',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, DHH y en la mayoría de traducciones académicas.',
          pros: ['Explicación directa de por qué el texto no usa un vocativo clásico separado.', 'Coincide con el uso frecuente de ὁ θεός vocativo en los Salmos griegos.'],
          objections: ['El v. 9 habla inmediatamente de «tu Dios» (ὁ θεός σου), por lo que algunos cuestionan aplicar «oh Dios» al rey humano del salmo original.'],
          unexplained: ['El alcance exacto del título aplicado originalmente al rey davídico en Sal 45.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Predicado nominal (gramaticalmente posible)',
          translation: 'Dios es tu trono por los siglos de los siglos',
          correspondence: 'Lee ὁ θεός como predicado nominal (o sujeto) de una cláusula nominal sin verbo expreso.',
          syntaxStructure: 'Sujeto (ὁ θρόνος σου) + predicado (ὁ θεός) + PP.',
          morphCompat: 'Exacta: ambos están en nominativo singular.',
          syntaxCompat: 'Posible en griego abstracto; sin embargo, al llevar ambos artículo y quedar ὁ θρόνος σου delante, no es la lectura más frecuente del paralelismo del salmo.',
          semanticCompat: 'Metáfora teológica comprensible («Dios es tu fundamento/apoyo»), aunque la expresión exacta «Dios es tu trono» no aparece en otros salmos.',
          contextCoherence: 'Presente en TNM 1987/2019 y como nota al pie en NRSV/RSV.',
          pros: ['Evita llamar literalmente «Dios» al rey humano en el Salmo 45 original y armoniza con «tu Dios» en el v. 9.'],
          objections: ['La frase paralela del salmo «el cetro de equidad es el cetro de tu reino» sugiere dirigirse al rey en vocativo («oh Dios/poderoso»).', 'La metáfora habitual de los Salmos es Dios como «roca/escudo», no como «trono».'],
          unexplained: ['Por qué la Septuaginta colocó el segundo término en una posición típica de vocativo.']
        })
      ]
    }
  ],
  'lxx_ps:45:6': [
    {
      expression: 'כִּסְאֲךָ אֱלֹהִים עוֹלָם וָעֶד',
      translit: 'kis’ăḵā ’ĕlōhîm ‘ōlām wā‘ed',
      focusTerms: ['אֱלֹהִים', 'כִּסְאֲךָ', 'עוֹלָם'],
      simpleIntro: 'Texto hebreo base citado en Hebreos 1:8 (en la Biblia hebrea corresponde a Salmo 45:7). Al ser una cláusula nominal sin verbo, la función de אֱלֹהִים admite varias construcciones sintácticas.',
      sourceNote: 'MACULA WLC (Salmo 45:7 MT ↔ 45:6 ES).',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Vocativo («oh Dios»)',
          translation: 'Tu trono, oh Dios, es eterno y para siempre',
          correspondence: 'אֱלֹהִים leído como vocativo interjectivo dirigido al rey/figura mesiánica.',
          syntaxStructure: 'Sujeto + Vocativo + Predicado adverbial/nominal.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Compatible con la lectura tradicional de la LXX (ὁ θεός).',
          semanticCompat: 'En hebreo antiguo אֱלֹהִים podía ocasionalmente aplicarse a jueces/gobernantes (cf. Sal 82:6).',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI.',
          pros: ['Explicación más simple del hebreo consonántico sin suponer elipsis de constructo.'],
          objections: ['En el contexto del salmo real, el v. 7 habla de «tu Dios».'],
          unexplained: ['Si el salmista usaba el término en sentido real/representativo o trascendente.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Cláusula nominal o constructo implícito',
          translation: 'Dios es tu trono / Tu trono [de] Dios es para siempre',
          correspondence: 'Lee אֱלֹהִים como predicado nominal o como genitivo tras sustantivo implícito («trono de Dios»).',
          syntaxStructure: 'Sujeto + Predicado nominal (o relación constructa elíptica).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible en poesía hebrea (el hebreo de Sal 45:7 admite «Dios es tu trono», cf. TNM 1987/2019).',
          semanticCompat: 'Reafirma la protección divina sobre el reinado davídico.',
          contextCoherence: 'Compatible con 1 Cr 29:23 («trono de Yájweh»).',
          pros: ['Respeta el uso teológico distintivo en el v. siguiente («tu Dios te ungió»).'],
          objections: ['La elipsis de un término en constructo no es la construcción más obvia si no se marca.'],
          unexplained: ['El texto no incluye preposición לְ ni verbo copulativo.']
        })
      ]
    }
  ],
  'lxx_ps:110:1': [
    {
      expression: 'נְאֻם יְהוָה לַאדֹנִי',
      translit: 'nĕ’um YHWH la’dōnî',
      focusTerms: ['יְהוָה', 'אֲדֹנִי', 'לַאדֹנִי', 'κύριος', 'κυρίῳ'],
      simpleIntro: 'El hebreo distingue con absoluta nitidez dos palabras diferentes: יְהוָה (el Nombre divino propio, YHWH) y אֲדֹנִי (la’dōnî, «mi señor/amo», término distinto del plural de majestad אֲדֹנָי). En la Septuaginta ambas se tradujeron con la misma palabra griega κύριος.',
      sourceNote: 'MACULA WLC + morfología hebrea (diferencia consonántica y de vocalización masorética).',
      evidenceType: EVIDENCE_TYPES.DIRECT,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Distinción léxica hebrea exacta',
          translation: 'Oráculo de Yájweh (YHWH) a mi señor',
          correspondence: 'יְהוָה = Tetragrámaton; לַאדֹנִי = preposición לְ + אָדוֹן («señor/amo») + sufijo 1.ª sg. («mi»).',
          syntaxStructure: 'Estado constructo (נְאֻם יְהוָה) + complemento preposicional dativo (לַאדֹנִי).',
          morphCompat: 'Exacta: la vocalización hireq (-î) en la’dōnî indica sufijo posesivo «mi señor» (título usado también para reyes/superiores humanos).',
          syntaxCompat: 'Exacta.',
          semanticCompat: 'Preserva la distinción inequívoca entre los dos participantes del oráculo.',
          contextCoherence: 'Adoptada en TNM 1987/2019 y versiones que diferencian «SEÑOR … mi señor».',
          pros: ['Conserva con precisión la diferencia léxica real del texto hebreo original.'],
          objections: ['Ninguna en el plano lingüístico; solo requiere explicar el uso posterior en LXX y NT griego.'],
          unexplained: ['Cómo se interpreta teológicamente el rango del segundo interlocutor («a mi diestra»).']
        }),
        alt({
          grade: 'B',
          shortLabel: 'Convención tradicional (LXX / RVR)',
          translation: 'Dijo el Señor a mi Señor',
          correspondence: 'Sigue la práctica griega de la LXX (εἶπεν ὁ κύριος τῷ κυρίῳ μου) sustituyendo YHWH por «el Señor».',
          syntaxStructure: 'Sujeto + objeto indirecto en dativo.',
          morphCompat: 'Pierde la distinción visual entre el Nombre propio יְהוָה y el título אָדוֹן.',
          syntaxCompat: 'Exacta.',
          semanticCompat: 'Comprensible en contexto cuando se usa mayúscula diferencial («SEÑOR» vs «Señor»).',
          contextCoherence: 'Común en RVR1960, NVI y traducciones clásicas.',
          pros: ['Mantiene la correspondencia directa con las citas griegas del Nuevo Testamento.'],
          objections: ['Sin nota o tipografía especial, un lector principiante puede pensar que el hebreo repite la misma palabra dos veces.'],
          unexplained: ['No muestra visualmente el Tetragrámaton יְהוָה presente en el original.']
        })
      ]
    }
  ],
  'lxx_gen:1:1': [
    {
      expression: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים',
      translit: 'bĕrē’šît bārā’ ’ĕlōhîm',
      focusTerms: ['בְּרֵאשִׁית', 'בָּרָא', 'אֱלֹהִים'],
      simpleIntro: 'La palabra בְּרֵאשִׁית no lleva vocalización de artículo definido (es בְּ- y no בָּ-) y puede entenderse como frase independiente («En el principio…») o como cláusula temporal dependiente («Cuando comenzó Dios a crear…»).',
      sourceNote: 'MACULA WLC (PP-V-S-O) + gramática hebrea clásica del estado constructo.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Cláusula independiente (tradición LXX y estándar)',
          translation: 'En el principio creó Dios los cielos y la tierra',
          correspondence: 'בְּרֵאשִׁית tomado como adverbial absoluto inicial seguido de qatal בָּרָא.',
          syntaxStructure: 'Cláusula verbal principal completa (PP-V-S-O).',
          morphCompat: 'Compatible: la ausencia de artículo en términos temporales iniciales es frecuente en poesía/prosa solemne.',
          syntaxCompat: 'Alta: coincide con la lectura antigua de la LXX (Ἐν ἀρχῇ ἐποίησεν).',
          semanticCompat: 'Expresa el acto inicial absoluto de la creación.',
          contextCoherence: 'Adoptada en RVR1960, LBLA, NVI, TNM 1987/2019.',
          pros: ['Respaldada por la versión griega más antigua (LXX) y la puntuación masorética tradicional.'],
          objections: ['Algunos hebraístas señalan que רֵאשִׁית normalmente aparece en estado constructo seguido de otro sustantivo o verbo subordinado.'],
          unexplained: ['La ausencia del artículo בָּרֵאשִׁית si se quiso expresar «en el principio» absoluto.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Cláusula temporal subordinada (gramaticalmente posible)',
          translation: 'Al principio, cuando Dios creó los cielos y la tierra…',
          correspondence: 'Lee בְּרֵאשִׁית en estado constructo ante la cláusula בָּרָא אֱלֹהִים (comparado con Gén 2:4).',
          syntaxStructure: 'Cláusula temporal dependiente cuyo verbo principal aparece en v. 2 o v. 3.',
          morphCompat: 'Compatible con la forma anartra בְּרֵאשִׁית.',
          syntaxCompat: 'Posible en hebreo clásico (p. ej. Oseas 1:2; algunos comentaristas medievales como Rashi).',
          semanticCompat: 'Contextualiza el estado de la tierra (v. 2) al momento de comenzar el acto creador.',
          contextCoherence: 'Usada en varias traducciones modernas (p. ej. NRSVue, JPS).',
          pros: ['Explica con naturalidad la ausencia de artículo en בְּרֵאשִׁית.'],
          objections: ['Alarga considerablemente la oración principal hasta el v. 3, rompiendo el estilo conciso del relato.'],
          unexplained: ['El verbo siguiente בָּרָא está vocalizado como finito qatal y no como infinitivo constructo (בְּרֹא).']
        })
      ]
    }
  ],
  'lxx_isa:9:6': [
    {
      expression: 'אֵל גִּבּוֹר אֲבִיעַד',
      translit: '’ēl gibbōr ’ăbî‘ad',
      focusTerms: ['אֵל', 'גִּבּוֹר', 'אֲבִיעַד'],
      simpleIntro: 'Nota de versificación: Isaías 9:6 en biblias españolas corresponde a Isaías 9:5 en el texto masorético hebreo (WLC). Los títulos honoríficos combinan nombres en aposición y estado constructo.',
      sourceNote: 'MACULA WLC (ISA 9:5 MT ↔ 9:6 ES) + léxico hebreo SDBH/Strong.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Títulos con sentido descriptivo/real («Dios Poderoso» / «Padre Eterno»)',
          translation: 'Dios fuerte / Dios Poderoso, Padre Eterno',
          correspondence: 'אֵל («dios / poderoso / Dios») + adjetivo גִּבּוֹר («fuerte/valiente/poderoso»); אֲבִי («padre de», constructo) + עַד («eternidad/perpetuidad»).',
          syntaxStructure: 'Pares nominales yuxtapuestos en cadena de títulos.',
          morphCompat: 'Exacta: אֵל es singular anartro; גִּבּוֹר es adjetivo intensivo; אֲבִיעַד es cadena constructa.',
          syntaxCompat: 'Exacta.',
          semanticCompat: 'En el hebreo bíblico אֵל suele designar a Dios (y excepcionalmente a un ser poderoso, p. ej. Ez 32:21).',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, TNM 1987/2019 («Dios Poderoso, Padre Eterno»).',
          pros: ['Conserva los dos núcleos léxicos hebreos reales sin alterar el texto.'],
          objections: ['El debate teológico no es sintáctico sino sobre cómo un título real davídico se aplica en el contexto profético.'],
          unexplained: ['La fraseología de «Padre Eterno» admite tanto sentido protector perpetuo («padre para siempre») como atributo eterno.']
        })
      ]
    }
  ],
  'lxx_mic:5:2': [
    {
      expression: 'וּמוֹצָאֹתָיו מִקֶּדֶם מִימֵי עוֹלָם',
      translit: 'ûmōṣā’ōtāyw miqqedem mîmê ‘ōlām',
      focusTerms: ['מוֹצָאֹתָיו', 'מִקֶּדֶם', 'עוֹלָם'],
      simpleIntro: 'Nota de versificación: Miqueas 5:2 en español corresponde a Miqueas 5:1 en el texto masorético (WLC). Las dos expresiones temporales מִקֶּדֶם y מִימֵי עוֹלָם tienen un campo semántico amplio («antigüedad remota», «tiempos inmemoriales» o «eternidad»).',
      sourceNote: 'MACULA WLC (MIC 5:1 MT ↔ 5:2 ES) + diccionarios hebreos.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Antigüedad / tiempos remotos',
          translation: 'cuyos orígenes son de tiempos antiguos, de días de antaño',
          correspondence: 'קֶדֶם = «antes / antaño / tiempos antiguos»; יְמֵי עוֹלָם = «días de tiempo indefinido / antigüedad remota».',
          syntaxStructure: 'Sujeto plural con sufijo («sus salidas/orígenes») + dos frases preposicionales paralelas.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta: paralelismo sinónimo hebreo.',
          semanticCompat: 'En el AT ambos términos describen con frecuencia épocas pasadas muy antiguas (p. ej. Am 9:11; Miq 7:14, 20; Is 63:9).',
          contextCoherence: 'Presente en TNM 1987/2019 y biblias críticas/académicas (p. ej. NRSV «from of old, from ancient days»).',
          pros: ['Refleja fielmente el paralelismo y el uso habitual de «días de olam» en los profetas.'],
          objections: ['No descarta por sí sola una lectura de duración indefinida mayor en un contexto mesiánico.'],
          unexplained: ['Si la frase apunta al linaje antiguo davídico o a un origen anterior a la historia.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Desde la eternidad',
          translation: 'cuyas salidas son desde el principio, desde los días de la eternidad',
          correspondence: 'Toma el extremo temporal absoluto del campo semántico de עוֹלָם.',
          syntaxStructure: 'Paralelismo temporal de origen.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta.',
          semanticCompat: 'Posible cuando el contexto habla de Dios eterno (Sal 90:2), aunque menos determinante al aparecer en plural «días de עוֹלָם».',
          contextCoherence: 'Presente en RVR1960, LBLA, NBLA.',
          pros: ['Recoge la lectura tradicional de la antigüedad sin límite especificado.'],
          objections: ['En hebreo bíblico «días de עוֹלָם» suele referirse a tiempos antiguos dentro de la historia, no siempre a eternidad metafísica absoluta.'],
          unexplained: ['El uso de la palabra «días» (יְמֵי) dentro de la expresión.']
        })
      ]
    }
  ]
};

// Alias for Masoretic verse numbering inside WLC
CURATED_EVALUATIONS['lxx_ps:45:7'] = CURATED_EVALUATIONS['lxx_ps:45:6'];
CURATED_EVALUATIONS['lxx_isa:9:5'] = CURATED_EVALUATIONS['lxx_isa:9:6'];
CURATED_EVALUATIONS['lxx_mic:5:1'] = CURATED_EVALUATIONS['lxx_mic:5:2'];

function normBasic(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0591-\u05C7]/g, '')
    .toLowerCase();
}

/**
 * Motor F: Evalúa traducciones alternativas justificadas para un versículo.
 * Combina análisis curados de pasajes clásicos con evaluadores dinámicos
 * para dativos sin preposición o cláusulas nominales anartras en cualquier pasaje.
 */
export function evaluateVerseTranslations({
  bookId = '',
  chapterKey = '',
  verseKey = '',
  words = [],
  wordMap = new Map(),
  constructions = []
} = {}) {
  const key = `${bookId}:${chapterKey}:${verseKey}`;
  const results = [];

  // 1. Curated neutral philological evaluations
  const curated = CURATED_EVALUATIONS[key] || [];
  for (const item of curated) {
    const focusNorms = (item.focusTerms || []).map(normBasic);
    const focusWordIds = words
      .filter((w) => focusNorms.some((fn) => normBasic(w.greekForm).includes(fn) || normBasic(w.lemma).includes(fn)))
      .map((w) => w.id);

    results.push({
      id: `eval_${key}_${results.length}`,
      expression: item.expression,
      translit: item.translit,
      simpleIntro: item.simpleIntro,
      focusWordIds,
      sourceNote: item.sourceNote,
      evidence: createEvidenceRecord({
        type: item.evidenceType || EVIDENCE_TYPES.POSSIBILITY,
        source: item.sourceNote,
        summary: `${item.alternatives.length} alternativa(s) lingüística(s) documentada(s) sin sesgo doctrinal.`,
        factors: ['Análisis comparativo morfológico, sintáctico, semántico y contextual']
      }),
      alternatives: item.alternatives
    });
  }

  // 2. Dynamic evaluations (only when genuine structural ambiguity exists and not already curated)
  if (!curated.length) {
    const bareDat = constructions.find((c) => c.id === 'gr_bare_dative');
    if (bareDat && bareDat.wordIds?.length) {
      const targetWord = words.find((w) => w.id === bareDat.wordIds[0]);
      if (targetWord) {
        results.push({
          id: `eval_dyn_dat_${targetWord.id}`,
          expression: `${targetWord.greekForm} («${targetWord.glossEs || 'dativo'}»)`,
          translit: targetWord.transliteration || '',
          simpleIntro: 'Este sustantivo o pronombre aparece en caso dativo sin una preposición inmediata. Según el verbo y el contexto puede expresar destinatario («a/para»), medio/instrumento («con/por») o ubicación («en»).',
          focusWordIds: [targetWord.id],
          sourceNote: 'Evaluador dinámico basado en morfología de caso dativo sin preposición.',
          evidence: createEvidenceRecord({
            type: EVIDENCE_TYPES.POSSIBILITY,
            source: 'Morfología griega (dativo simple)',
            summary: 'La morfología admite tres funciones frecuentes del dativo; el contexto decide.',
            factors: [`Forma: ${targetWord.greekForm}`, `Glosa actual: «${targetWord.glossEs}»`]
          }),
          alternatives: [
            alt({
              grade: 'A',
              shortLabel: 'Dativo de destinatario / interés',
              translation: `a / para ${targetWord.glossEs}`,
              correspondence: 'Valor propio de objeto indirecto o beneficio.',
              syntaxStructure: 'Complemento en dativo dependiente del verbo.',
              morphCompat: 'Exacta.',
              syntaxCompat: 'Frecuente con verbos de decir, dar, mostrar o creer.',
              semanticCompat: 'Depende de si el referente es personal/animado.',
              contextCoherence: 'Confirmar con las 14 versiones paralelas.',
              pros: ['Es la función más común cuando el término designa una persona.'],
              objections: ['Menos probable si el referente es una herramienta o lugar.'],
              unexplained: ['La valencia exacta del verbo puede inclinar a otra opción.']
            }),
            alt({
              grade: 'A',
              shortLabel: 'Dativo instrumental / de medio',
              translation: `con / por medio de ${targetWord.glossEs}`,
              correspondence: 'Valor heredado del antiguo caso instrumental.',
              syntaxStructure: 'Complemento circunstancial en dativo.',
              morphCompat: 'Exacta.',
              syntaxCompat: 'Natural con sustantivos de acción, virtud o herramienta.',
              semanticCompat: 'Encaja especialmente con objetos o cualidades (fe, gracia, espíritu, espada).',
              contextCoherence: 'Confirmar en las versiones paralelas.',
              pros: ['Explica el uso frecuente sin preposición para expresar causa o instrumento.'],
              objections: ['Menos natural con verbos de transferencia hacia una persona.'],
              unexplained: ['Requiere validar el sentido léxico del verbo rector.']
            }),
            alt({
              grade: 'A',
              shortLabel: 'Dativo locativo / de esfera',
              translation: `en ${targetWord.glossEs}`,
              correspondence: 'Valor heredado del antiguo caso locativo (lugar, tiempo o ámbito).',
              syntaxStructure: 'Circunstancial de ubicación o esfera.',
              morphCompat: 'Exacta.',
              syntaxCompat: 'Posible con términos de lugar, tiempo o ámbito espiritual/mental.',
              semanticCompat: 'Coherente con expresiones temporales («en aquel día») o de esfera.',
              contextCoherence: 'Confirmar con el resto del párrafo.',
              pros: ['Muy común en referencias de tiempo o lugar puntual.'],
              objections: ['No aplica si el término actúa claramente como agente o herramienta.'],
              unexplained: ['El matiz espacial frente al instrumental debe contrastarse con el contexto.']
            })
          ]
        });
      }
    }

    const colwell = constructions.find((c) => c.id === 'gr_colwell_pred_nom');
    if (colwell) {
      results.push({
        id: `eval_dyn_colwell_${bookId}_${chapterKey}_${verseKey}`,
        expression: colwell.snippet,
        translit: '',
        simpleIntro: 'Se detecta un predicado nominal sin artículo colocado antes del verbo copulativo. En griego esto permite evaluar matices de cualidad, definitud o clasificación según el contexto.',
        focusWordIds: colwell.wordIds || [],
        sourceNote: 'Evaluador dinámico sobre cláusula copulativa MACULA.',
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'MACULA (cláusula copulativa) + gramática del artículo',
          summary: 'Un predicado nominal anartro preverbal no determina automáticamente una única traducción.',
          factors: [colwell.textualEvidence || 'Predicado anartro preverbal']
        }),
        alternatives: [
          alt({
            grade: 'B',
            shortLabel: 'Enfoque cualitativo (frecuente)',
            translation: 'Expresión centrada en cualidad o naturaleza del sujeto',
            correspondence: 'La ausencia de artículo antepuesta destaca el carácter o clase.',
            syntaxStructure: 'P-VC-S con predicado anartro.',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Alta en predicados nominales preverbales.',
            semanticCompat: 'Depende del léxico del predicado.',
            contextCoherence: 'Contrastable en las versiones paralelas.',
            pros: ['Evita asumir mecánicamente «un/una» o identidad absoluta.'],
            objections: ['En español a veces exige paráfrasis o nota explicativa.'],
            unexplained: ['El alcance teológico o literario depende del capítulo completo.']
          }),
          alt({
            grade: 'A',
            shortLabel: 'Definido o indefinido según contexto',
            translation: 'Lectura definida («el…») o indefinida («un…») si el contexto la pide',
            correspondence: 'El griego no tiene artículo indefinido y puede omitir el definido por prominencia.',
            syntaxStructure: 'P-VC-S.',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Posible según la definitud contextual.',
            semanticCompat: 'Variable.',
            contextCoherence: 'Verificar versículos anteriores y posteriores.',
            pros: ['Cubre los casos donde el referente ya fue definido o pertenece a una categoría plural.'],
            objections: ['No debe forzarse solo por la ausencia o presencia del artículo.'],
            unexplained: ['Requiere contexto discursivo más amplio.']
          })
        ]
      });
    }
  }

  void wordMap;
  return results;
}
