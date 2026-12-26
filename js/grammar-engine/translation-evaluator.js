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
  ],
  'lxx_gen:1:2': [
    {
      expression: 'וְרוּחַ אֱלֹהִים מְרַחֶפֶת עַל־פְּנֵי הַמָּיִם',
      translit: 'wĕrûaḥ ’ĕlōhîm mĕraḥepet ‘al-pĕnê hammāyim',
      focusTerms: ['רוּחַ', 'אֱלֹהִים', 'מְרַחֶפֶת', 'πνεῦμα', 'θεοῦ', 'ἐπεφέρετο'],
      simpleIntro: 'El sustantivo femenino רוּחַ (rûaḥ) significa tanto «espíritu/aliento» como «viento», y אֱלֹהִים puede funcionar como genitivo de origen («de Dios») o como superlativo hebreo («imponente/poderoso»).',
      sourceNote: 'MACULA WLC (Gén 1:2) + LXX + léxico de רוּחַ (H7307).',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Espíritu / fuerza activa de Dios',
          translation: 'y el Espíritu de Dios / la fuerza activa de Dios se movía sobre la faz de las aguas',
          correspondence: 'רוּחַ en su acepción de «espíritu/aliento divino» + participio Piel femenino מְרַחֶפֶת («cerniéndose / moviéndose»).',
          syntaxStructure: 'Cadena constructa רוּחַ אֱלֹהִים + participio femenino concorde.',
          morphCompat: 'Exacta: רוּחַ es femenino singular y rige el participio femenino מְרַחֶפֶת.',
          syntaxCompat: 'Alta: concuerda con la lectura antigua de la LXX (πνεῦμα θεοῦ) y el paralelismo con el v. 3 (la palabra creadora de Dios).',
          semanticCompat: 'Coherente con Sal 33:6 y 104:30 («envías tu espíritu, son creados»).',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, TNM 1987/2019.',
          pros: ['Respaldada por la Septuaginta (πνεῦμα θεοῦ) y por el uso teológico de רוּחַ en la creación.'],
          objections: ['Algunos comentaristas señalan que en v. 2 se describe el estado caótico previo a la luz mediante fenómenos físicos.'],
          unexplained: ['Si la imagen de «cernerse» (cf. Dt 32:11) evoca cuidado personal o agitación sobre las aguas.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Viento impetuoso / viento de Dios',
          translation: 'y un viento impetuoso / un viento de Dios soplaba sobre las aguas',
          correspondence: 'רוּחַ («viento») + אֱלֹהִים usado ocasionalmente en hebreo como intensificador («viento grandísimo», cf. Jon 3:3 «ciudad grande ante Dios»).',
          syntaxStructure: 'Cadena constructa con posible valor elativo o instrumental.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible en hebreo clásico (p. ej. Sal 36:6 «montes de Dios» = montes altísimos).',
          semanticCompat: 'Compatible con el vocabulario meteorológico de תֹהוּ וָבֹהוּ («desolación y vacío») y תְהוֹם («abismo»).',
          contextCoherence: 'Adoptada en algunas traducciones modernas y notas marginales (p. ej. NBLA nota, NRSV «wind from God»).',
          pros: ['Explica el contraste con la calma o separación posterior de las aguas en los vv. 6–9.'],
          objections: ['El verbo רחף (Piel) significa «revolotear/cernerse» (Dt 32:11), menos típico de un huracán o viento violento.'],
          unexplained: ['Por qué la tradición judía más antigua (LXX y tárgumes) prefirió mayormente «espíritu» o «aliento».']
        })
      ]
    }
  ],
  'lxx_gen:1:26': [
    {
      expression: 'נַעֲשֶׂה אָדָם בְּצַלְמֵנוּ כִּדְמוּתֵנוּ',
      translit: 'na‘ăśeh ’ādām bĕṣalmēnû kidmûtēnû',
      focusTerms: ['נַעֲשֶׂה', 'בְּצַלְמֵנוּ', 'כִּדְמוּתֵנוּ', 'ποιήσωμεν'],
      simpleIntro: 'El verbo נַעֲשֶׂה («hagamos») y los sufijos -נוּ («nuestro») están en 1.ª persona plural, mientras que en el versículo siguiente (v. 27) los verbos «creó» (וַיִּבְרָא) y «su imagen» regresan al singular.',
      sourceNote: 'MACULA WLC (Gén 1:26–27) + gramática hebrea del cohortativo plural.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Deliberación divina / plural de plenitud o corte celestial',
          translation: 'Hagamos al ser humano a nuestra imagen, conforme a nuestra semejanza',
          correspondence: 'Cohortativo plural נַעֲשֶׂה; la gramática hebrea admite tres explicaciones principales del plural: (1) diálogo con la corte/sabiduría celestial (cf. Job 38:7; 1 Re 22:19), (2) plural deliberativo interno («voy a hacer / decidamos») o (3) plural de majestad.',
          syntaxStructure: 'Cohortativo 1.ª pl. + objeto directo אָדָם + dos frases preposicionales con sufijo 1.ª pl.',
          morphCompat: 'Exacta: la forma verbal es 1.ª común plural.',
          syntaxCompat: 'Alta: en el v. 27 inmediato tanto el verbo («creó») como el sufijo («su imagen») pasan estrictamente a singular.',
          semanticCompat: 'Compatible con el uso bíblico de plurales deliberativos en pasajes como Gén 11:7 e Isaías 6:8.',
          contextCoherence: 'Todas las biblias traducen literalmente «hagamos … nuestra»; el debate radica en a quién se incluye en el «nosotros».',
          pros: ['Respeta exactamente el texto hebreo sin suavizar el cambio de plural (v. 26) a singular (v. 27).'],
          objections: ['Ninguna en la traducción literal; solo debe evitarse afirmar que la pura forma plural de 1.ª persona define por sí sola un dogma posterior.'],
          unexplained: ['Qué interlocutores específicos (consejo celestial, Hijo/Sabiduría o deliberación interna) contempla el narrador.']
        })
      ]
    }
  ],
  'lxx_gen:2:7': [
    {
      expression: 'וַיְהִי הָאָדָם לְנֶפֶשׁ חַיָּה',
      translit: 'wayĕhî hā’ādām lĕnepeš ḥayyâ',
      focusTerms: ['נֶפֶשׁ', 'חַיָּה', 'הָאָדָם', 'ψυχὴν', 'ζῶσαν'],
      simpleIntro: 'La misma expresión hebrea נֶפֶשׁ חַיָּה se usa en Génesis 1:20, 21, 24 para los animales y en Génesis 2:7 para el ser humano. El término נֶפֶשׁ (nephesh / LXX ψυχή) significa aquí el ser completo vivo.',
      sourceNote: 'MACULA WLC (Gén 2:7; cf. 1:20, 24) + léxico H5315.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Ser viviente / alma viviente (sentido holístico hebreo)',
          translation: 'y el hombre llegó a ser un ser viviente / un alma viviente',
          correspondence: 'הָיָה לְ («llegar a ser / convertirse en») + נֶפֶשׁ חַיָּה («ser vivo que respira»).',
          syntaxStructure: 'Wayyiqtol de היה + sujeto + complemento preposicional de resultado con לְ.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta: הָיָה + לְ expresa transformación en un estado resultante.',
          semanticCompat: 'Coincide con el uso previo en Gén 1:20, 24 y con la antropología hebrea unitaria (el hombre no «recibe» una nephesh aparte, sino que «llega a ser» una).',
          contextCoherence: 'Presente en TNM, NVI, DHH («ser viviente») y RVR1960/LBLA («alma viviente» en sentido bíblico).',
          pros: ['Muestra la continuidad terminológica exacta entre los relatos de Génesis 1 y 2.'],
          objections: ['En español moderno «alma» suele evocarse como entidad incorpórea, lo que puede oscurecer el uso hebreo original si no se aclara.'],
          unexplained: ['La diferencia cualitativa respecto a los animales se expresa por la imagen de Dios (1:26) y el aliento directo (2:7), no por la palabra נֶפֶשׁ.']
        })
      ]
    }
  ],
  'lxx_exod:3:14': [
    {
      expression: 'אֶהְיֶה אֲשֶׁר אֶהְיֶה',
      translit: '’ehyeh ’ăšer ’ehyeh',
      focusTerms: ['אֶהְיֶה', 'אֲשֶׁר', 'ὤν', 'εἰμί'],
      simpleIntro: 'El verbo אֶהְיֶה es un yiqtol (imperfecto) en 1.ª persona singular de הָיָה («ser / llegar a ser / estar presente»). La repetición con אֲשֶׁר admite lecturas dinámicas («Llegaré a ser / Estaré») o existenciales («Soy el que soy»).',
      sourceNote: 'MACULA WLC (Éx 3:14) + LXX (ἐγώ εἰμι ὁ ὤν) + morfología del yiqtol.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Sentido dinámico / imperfectivo hebreo',
          translation: 'Yo seré lo que seré / Yo llegaré a ser lo que decida ser / Estaré con ustedes como estaré',
          correspondence: 'Yiqtol 1.ª sg. de הָיָה (cf. v. 12 inmediato: כִּי אֶהְיֶה עִמָּךְ «ciertamente estaré contigo»).',
          syntaxStructure: 'Yiqtol + relativo אֲשֶׁר + yiqtol (construcción idem per idem que expresa fidelidad dinámica o libertad soberana).',
          morphCompat: 'Exacta: refleja el aspecto imperfectivo abierto del yiqtol hebreo.',
          syntaxCompat: 'Alta: enlaza con el uso del mismo verbo אֶהְיֶה en Éx 3:12 y Os 1:9.',
          semanticCompat: 'Destaca la presencia activa y fidelidad salvadora de Dios en la historia (vinculada al nombre יְהוָה en el v. 15).',
          contextCoherence: 'Presente en TNM 2019 («Yo Llegaré a Ser Lo Que Decida Ser»), NVI nota y biblias académicas (NRSV/JPS «I will be what I will be»).',
          pros: ['Conserva el aspecto no completado del yiqtol y su vínculo verbal directo con el v. 12.'],
          objections: ['En español el presente «Yo soy» tiene gran arraigo litúrgico y filosófico desde la Septuaginta.'],
          unexplained: ['Si el matiz principal es «estaré presente activamente» o «llegaré a ser lo necesario».']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Lectura estativa / tradición LXX',
          translation: 'Yo soy el que soy',
          correspondence: 'Lee el yiqtol con valor estativo/atemporal presente, siguiendo la línea de la LXX (ἐγώ εἰμι ὁ ὤν «Yo soy el que es») y la Vulgata.',
          syntaxStructure: 'Relación ecuativa atemporal con verbo en yiqtol.',
          morphCompat: 'Posible cuando el yiqtol expresa verdad general o estado permanente.',
          syntaxCompat: 'Posible, aunque la construcción idem per idem hebrea suele dejar la acción abierta o voluntaria más que meramente ontológica.',
          semanticCompat: 'Subraya la existencia inmutable y eterna de Dios.',
          contextCoherence: 'Presente en RVR1960, LBLA, NBLA, NVI.',
          pros: ['Es la forma clásica más conocida y enlaza con la interpretación de la Septuaginta griega.'],
          objections: ['La LXX cambió la 1.ª persona de la segunda forma a participio (ὁ ὤν «el que es»), modificando la simetría verbal hebrea.'],
          unexplained: ['Por qué el v. 12 inmediatamente anterior traduce la misma palabra אֶהְיֶה como futuro («estaré contigo»).']
        })
      ]
    }
  ],
  'lxx_deut:6:4': [
    {
      expression: 'יְהוָה אֱלֹהֵינוּ יְהוָה אֶחָד',
      translit: 'YHWH ’ĕlōhênû YHWH ’eḥād',
      focusTerms: ['יְהוָה', 'אֱלֹהֵינוּ', 'אֶחָד', 'κύριος', 'εἷς'],
      simpleIntro: 'El Shemá es una cláusula nominal sin verbo explícito «es». Los cuatro términos admiten cuatro combinaciones sintácticas ligeramente distintas para dividir sujeto y predicado.',
      sourceNote: 'MACULA WLC (Dt 6:4) + gramática de la cláusula nominal hebrea.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Dos cláusulas nominales paralelas',
          translation: 'Yájweh (el SEÑOR) es nuestro Dios; Yájweh es uno solo',
          correspondence: 'Divide en dos predicaciones paralelas: [S: YHWH | P: nuestro Dios] y [S: YHWH | P: uno/único].',
          syntaxStructure: 'Dos cláusulas verbless coordinadas por asindeton.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Muy natural en el paralelismo hebreo; respeta la presencia de sufijo en אֱלֹהֵינוּ.',
          semanticCompat: 'Afirma tanto la relación de pacto («nuestro Dios») como la exclusividad/unidad de YHWH («uno/único», cf. Zac 14:9).',
          contextCoherence: 'Presente en TNM, NVI, RVR1960/LBLA (con leves variaciones de puntuación).',
          pros: ['Explicación equilibrada que no deja ningún nombre en aposición ambigua.'],
          objections: ['Algunos prefieren unir los tres primeros términos como un solo sujeto compuesto.'],
          unexplained: ['Si אֶחָד destaca principalmente unicidad exclusiva («el único») o integridad indivisa («uno»).']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Aposición inicial + predicado único',
          translation: 'Yájweh nuestro Dios, Yájweh uno es',
          correspondence: 'Toma «Yájweh nuestro Dios» como aposición o invocación y «Yájweh uno [es]» como proclamación central.',
          syntaxStructure: 'Sujeto con aposición + predicado numeral.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Compatible con la puntuación acentual masorética (tifja bajo אֱלֹהֵינוּ).',
          semanticCompat: 'Resalta la confesión de fe monoteísta frente a los múltiples baales locales.',
          contextCoherence: 'Presente en RVR1960, LBLA y la cita de Marcos 12:29.',
          pros: ['Conserva el ritmo exacto de los acentos masoréticos (te’amim).'],
          objections: ['En español «Yájweh uno es» resulta ligeramente arcaico frente a «es uno solo».'],
          unexplained: ['La ausencia de verbo expreso deja abiertas ambas particiones sintácticas.']
        })
      ]
    }
  ],
  'lxx_ps:8:5': [
    {
      expression: 'וַתְּחַסְּרֵהוּ מְּעַט מֵאֱלֹהִים',
      translit: 'watĕḥassĕrēhû mĕ‘aṭ mē’ĕlōhîm',
      focusTerms: ['אֱלֹהִים', 'מְּעַט', 'ἀγγέλους'],
      simpleIntro: 'Nota de versificación: Salmo 8:5 en español corresponde a Salmo 8:6 en el texto hebreo. El término מֵאֱלֹהִים puede traducirse literalmente «que Dios / seres divinos» o seguir a la LXX («que los ángeles»), citada luego en Hebreos 2:7.',
      sourceNote: 'MACULA WLC (Sal 8:6 MT ↔ 8:5 ES) + LXX Sal 8:6 + Hebreos 2:7.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Sentido hebreo amplio («seres divinos / Dios»)',
          translation: 'Le hiciste poco menor que Dios / que los seres celestiales (divinos)',
          correspondence: 'מֵ- (preposición comparativa «más que») + אֱלֹהִים (que en contextos celestiales designa a Dios o a seres celestiales/angelicales, cf. Sal 82:1; Job 1:6).',
          syntaxStructure: 'Verbo wayyiqtol Piel + adverbio + complemento comparativo con מִן.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Exacta con el hebreo consonántico.',
          semanticCompat: 'En el Salterio אֱלֹהִים puede designar tanto a Dios como a seres espirituales subordinados (p. ej. Sal 97:7 donde la LXX también traduce «ángeles»).',
          contextCoherence: 'Presente en RVR1960/LBLA («Dios»), NVI («seres celestiales») y TNM («los que son como Dios»).',
          pros: ['Mantiene la correspondencia directa con el término hebreo אֱלֹהִים sin sustituirlo.'],
          objections: ['Si se traduce «que Dios» literalmente, puede sonar paradójico decir «poco menor que Dios» respecto a seres finitos.'],
          unexplained: ['La razón exacta por la cual la LXX y el Nuevo Testamento (Heb 2:7) eligieron ἀγγέλους («ángeles»).']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Lectura de la LXX y Hebreos 2:7 («ángeles»)',
          translation: 'Le hiciste un poco inferior a los ángeles',
          correspondence: 'Traduce אֱלֹהִים como «ángeles / mensajeros celestiales», siguiendo la interpretación antigua de la Septuaginta (παρ᾽ ἀγγέλους).',
          syntaxStructure: 'Comparativo traducido interpretativamente según el marco celestial.',
          morphCompat: 'Interpretación semántica de אֱלֹהִים como habitantes de la corte celestial.',
          syntaxCompat: 'Respaldada por la tradición interpretativa judía alejandrina (LXX) y la epístola a los Hebreos.',
          semanticCompat: 'Evita colocar al ser humano casi al mismo nivel que el Creador supremo.',
          contextCoherence: 'Presente en RVR1960, DHH y citas en Hebreos 2:7.',
          pros: ['Armoniza directamente el Antiguo Testamento con la cita de Hebreos 2:7.'],
          objections: ['No es la glosa léxica más literal de אֱלֹהִים cuando el usuario lee el hebreo WLC directo.'],
          unexplained: ['Si el salmista pensaba en ángeles específicos o en la dignidad real delegada en Génesis 1:26.']
        })
      ]
    }
  ],
  'lxx_ps:23:1': [
    {
      expression: 'יְהוָה רֹעִי לֹא אֶחְסָר',
      translit: 'YHWH rō‘î lō’ ’eḥsār',
      focusTerms: ['יְהוָה', 'רֹעִי', 'אֶחְסָר', 'κύριος', 'ποιμαίνει'],
      simpleIntro: 'Ejemplo clásico de cláusula nominal hebrea: «Yájweh, mi pastor» no lleva verbo «es» escrito, y רֹעִי es un participio Qal («el que me pastorea») con sufijo posesivo «mi».',
      sourceNote: 'MACULA WLC (Sal 23:1) + análisis de cláusulas nominales.',
      evidenceType: EVIDENCE_TYPES.DIRECT,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Cláusula nominal con cópula suplida',
          translation: 'Yájweh (el SEÑOR) es mi pastor; nada me faltará',
          correspondence: 'יְהוָה (sujeto) + רֹעִי (participio sustantivado en constructo + sufijo 1.ª sg.) + לֹא אֶחְסָר (negación + yiqtol).',
          syntaxStructure: 'Cláusula nominal S-P seguida de cláusula verbal Neg-V.',
          morphCompat: 'Exacta: רֹעִי funciona como nombre verbal («pastor mío» o «el que me pastorea», cf. LXX ποιμαίνει με).',
          syntaxCompat: 'Exacta en hebreo.',
          semanticCompat: 'Combina la identidad relacional con la acción continua de cuidar y guiar.',
          contextCoherence: 'Presente en todas las traducciones españolas.',
          pros: ['Ilustra claramente por qué las cláusulas nominales hebreas suplen el verbo «ser» en español.'],
          objections: ['Ninguna en el plano lingüístico.'],
          unexplained: ['Ninguna ambigüedad relevante; el matiz verbal del participio explica la traducción verbal de la LXX («me pastorea»).']
        })
      ]
    }
  ],
  'lxx_ps:83:18': [
    {
      expression: 'אַתָּה שִׁמְךָ יְהוָה לְבַדֶּךָ עֶלְיוֹן עַל־כָּל־הָאָרֶץ',
      translit: '’attâ šimĕḵā YHWH lĕbaddĕḵā ‘elyôn ‘al-kol-hā’āreṣ',
      focusTerms: ['שִׁמְךָ', 'יְהוָה', 'לְבַדֶּךָ', 'עֶלְיוֹן'],
      simpleIntro: 'Nota de versificación: Salmo 83:18 en español corresponde a 83:19 en el texto masorético (WLC). Es una cláusula nominal enfática que combina pronombre independiente (אַתָּה «tú»), «tu nombre» (שִׁמְךָ), el Tetragrámaton יְהוָה y «tú solo» (לְבַדֶּךָ).',
      sourceNote: 'MACULA WLC (Sal 83:19 MT ↔ 83:18 ES).',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Cláusula nominal de identificación exclusiva',
          translation: 'que tú, cuyo nombre es Yájweh (Jehová / el SEÑOR), tú solo eres el Altísimo sobre toda la tierra',
          correspondence: 'שִׁמְךָ יְהוָה funciona como cláusula relativa/apositiva descriptiva de אַתָּה, y עֶלְיוֹן como predicado nominal.',
          syntaxStructure: 'Cláusula de contenido con כִּי + sujeto enfático + aposición nominal + predicado.',
          morphCompat: 'Exacta: לְבַדֶּךָ lleva sufijo 2.ª sg. masc. concordando con אַתָּה.',
          syntaxCompat: 'Alta: enfatiza la identidad exclusiva de YHWH frente a las naciones enemigas.',
          semanticCompat: 'Preserva el uso explícito de «nombre» (שֵׁם) ligado al Tetragrámaton יְהוָה.',
          contextCoherence: 'Presente en TNM, RVR1960, LBLA, NVI (con distintas convenciones para el Tetragrámaton).',
          pros: ['Conserva intacto el contraste retórico del salmo entre las naciones y el Dios llamado יְהוָה.'],
          objections: ['Algunas versiones sustituyen יְהוָה por «el SEÑOR», lo cual atenúa la referencia explícita a «tu nombre».'],
          unexplained: ['Solo varía entre las versiones la convención tipográfica para verter el Tetragrámaton.']
        })
      ]
    }
  ],
  'lxx_prov:8:22': [
    {
      expression: 'יְהוָה קָנָנִי רֵאשִׁית דַּרְכּוֹ',
      translit: 'YHWH qānānî rē’šît darkô',
      focusTerms: ['קָנָנִי', 'רֵאשִׁית', 'יְהוָה', 'ἔκτισέν'],
      simpleIntro: 'El verbo hebreo קָנָה (qānâ, H7069) abarca los sentidos de «adquirir/poseer» y «producir/dar origen/crear» (cf. Gén 4:1; Dt 32:6). La Septuaginta lo vertió con ἔκτισεν («creó»).',
      sourceNote: 'MACULA WLC (Pr 8:22) + LXX + léxico H7069.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Sentido de originar / producir / crear (LXX)',
          translation: 'Yájweh me produjo / me creó como principio de su camino',
          correspondence: 'קָנָה en su acepción de «originar / engendrar / crear» (como en Gén 14:19 «Creador/Hacedor de cielos y tierra» y Dt 32:6), apoyado por LXX ἔκτισεν y el paralelismo inmediato con vv. 24–25 (חוללתי «fui dada a luz / producida»).',
          syntaxStructure: 'S-V(qatal+suf.1sg)-ADV (sustantivo adverbial o segundo objeto רֵאשִׁית).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta en el marco poético del discurso de la Sabiduría personificada (vv. 22–31).',
          semanticCompat: 'Armoniza con los verbos paralelos de los versículos 23–25 («fui establecida», «fui dada a luz»).',
          contextCoherence: 'Adoptada en TNM 1987/2019, DHH («me creó») y comentada en notas de varias biblias críticas.',
          pros: ['Respaldada por la traducción antigua de la Septuaginta (ἔκτισεν) y por el paralelismo interno de Pr 8:24–25.'],
          objections: ['En la mayoría de apariciones bíblicas en prosa, el verbo קָנָה significa «comprar» o «adquirir».'],
          unexplained: ['Hasta qué punto la Sabiduría poética de Proverbios 8 representa un atributo personificado o una figura personal literal.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Sentido frecuente de poseer / adquirir',
          translation: 'El SEÑOR me poseía al principio de su camino',
          correspondence: 'Usa la acepción estadística más frecuente de קָנָה («adquirir, poseer como propio»).',
          syntaxStructure: 'S-V-ADV.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible si רֵאשִׁית דַּרְכּוֹ se entiende como acusativo temporal («al principio de su camino») en vez de aposición objetiva.',
          semanticCompat: 'Presenta a la Sabiduría como posesión inherente de Dios desde antes de sus obras.',
          contextCoherence: 'Presente en RVR1960, LBLA, NBLA.',
          pros: ['Evita el sentido de «adquirir» como si Dios careciera antes de sabiduría, leyéndolo como «poseer».'],
          objections: ['Los verbos siguientes (vv. 24–25, «nacer/ser dada a luz») hablan de surgimiento, no solo de posesión estática.', 'La LXX antigua no lo entendió como «poseer» sino como «crear».'],
          unexplained: ['Por qué la Sabiduría habría sido «adquirida» en un punto si fuera un atributo eterno inseparable.']
        })
      ]
    }
  ],
  'lxx_isa:7:14': [
    {
      expression: 'הִנֵּה הָעַלְמָה הָרָה וְיֹלֶדֶת בֵּן',
      translit: 'hinnēh hā‘almâ hārâ wĕyōledet bēn',
      focusTerms: ['הָעַלְמָה', 'הָרָה', 'וְיֹלֶדֶת', 'παρθένος'],
      simpleIntro: 'El término hebreo עַלְמָה (‘almâ, H5959) designa a una «joven en edad casadera» (a diferencia del término técnico específico בְּתוּלָה para «virgen»). La Septuaginta eligió el término griego παρθένος («virgen»), citado luego en Mateo 1:23.',
      sourceNote: 'MACULA WLC (Is 7:14) + LXX + léxico H5959 / G3933.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Sentido léxico hebreo directo («la joven»)',
          translation: 'He aquí que la joven concebirá y dará a luz un hijo',
          correspondence: 'הָעַלְמָה (con artículo: una joven específica conocida en la escena o la joven en edad núbil) + adjetivo הָרָה («encinta / por concebir») + participio activo יֹלֶדֶת.',
          syntaxStructure: 'Presentativo הִנֵּה + cláusula nominal/participial con fuerza inminente o presente.',
          morphCompat: 'Exacta: עַלְמָה significa mujer joven casadera (cf. Gén 24:43; Éx 2:8; Pr 30:19).',
          syntaxCompat: 'Alta: encaja con el signo histórico inmediato dado al rey Acaz (vv. 15–16).',
          semanticCompat: 'En el AT ninguna aparición de עַלְמָה exige exclusión semántica de mujer casada, aunque normalmente supone una joven aún no madre.',
          contextCoherence: 'Presente en TNM, DHH, NRSV («young woman») y notas de NVI/LBLA.',
          pros: ['Refleja con precisión el alcance real del vocabulario hebreo sin retroproyectar el griego al texto masorético.'],
          objections: ['Oscurece el vínculo léxico directo con la cita de Mateo 1:23 si el lector no consulta la LXX.'],
          unexplained: ['La identidad histórica exacta de la joven en la corte de Acaz (esposa de Acaz o del profeta).']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Traducción desde la LXX / cumplimiento en Mateo 1:23',
          translation: 'He aquí que la virgen concebirá y dará a luz un hijo',
          correspondence: 'Sigue la traducción de la Septuaginta griega (ἡ παρθένος), empleada luego en el Evangelio de Mateo.',
          syntaxStructure: 'Igual estructura sintáctica proyectada a cumplimiento mesiánico.',
          morphCompat: 'La palabra hebrea puede aplicarse a una joven virgen (cf. Gén 24:43 sobre Rebeca), aunque no es el término exclusivo para virginidad.',
          syntaxCompat: 'Compatible como lectura tipológica o de doble cumplimiento.',
          semanticCompat: 'Justificada en el plano de la tradición LXX y NT.',
          contextCoherence: 'Presente en RVR1960, LBLA, NBLA, NVI.',
          pros: ['Mantiene la correspondencia verbal directa entre Isaías 7:14 y Mateo 1:23.'],
          objections: ['Un lector de hebreo debe saber que הָעַלְמָה no significa técnicamente «virgen» en sentido estricto sino «mujer joven».'],
          unexplained: ['Cómo sería un signo de aliento inmediato para Acaz (v. 16) si la concepción ocurriera siglos después sin referente cercano.']
        })
      ]
    }
  ],
  'lxx_isa:40:3': [
    {
      expression: 'קוֹל קוֹרֵא בַּמִּדְבָּר פַּנּוּ דֶּרֶךְ יְהוָה',
      translit: 'qôl qôrē’ bammidbār pannû derek YHWH',
      focusTerms: ['קוֹל', 'קוֹרֵא', 'בַּמִּדְבָּר', 'ἐρήμῳ', 'βοῶντος'],
      simpleIntro: 'La frase preposicional בַּמִּדְבָּר («en el desierto») puede unirse al participio que va antes (como hacen la LXX y los Evangelios: «voz que clama en el desierto») o al imperativo que sigue (como sugieren los acentos masoréticos y el paralelismo hebreo: «en el desierto, preparad…»).',
      sourceNote: 'MACULA WLC (Is 40:3) + acentos te’amim masoréticos + LXX / Mateo 3:3.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Paralelismo hebreo (puntuación masorética)',
          translation: 'Voz de uno que clama: «En el desierto, preparen el camino de Yájweh; hagan recta en la llanura árida una calzada…»',
          correspondence: 'Empareja «en el desierto» (בַּמִּדְבָּר) con «en la llanura árida» (בָּעֲרָבָה) en el segundo hemistiquio.',
          syntaxStructure: 'Paralelismo poético sinónimo A-B / A’-B’.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta: respeta la división de acentos masoréticos (zaqef qaton en קוֹרֵא) y el paralelismo perfecto de la poesía hebrea.',
          semanticCompat: 'El camino se construye precisamente a través del desierto para el retorno de Babilonia.',
          contextCoherence: 'Presente en TNM, NVI, LBLA (en nota), DHH y traducciones académicas.',
          pros: ['Conserva la simetría poética exacta entre «desierto» y «estepa/llanura árida».'],
          objections: ['Los Evangelios (Mt 3:3; Mc 1:3; Lc 3:4; Jn 1:23) siguen la división de la LXX conectando «en el desierto» con «clama».'],
          unexplained: ['Ninguna dificultad interna en el hebreo; la divergencia surge al citarlo desde la LXX.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'División de la LXX y Evangelios',
          translation: 'Voz del que clama en el desierto: «Preparad el camino del Señor»',
          correspondence: 'Une בַּמִּדְבָּר al participio precedente קוֹרֵא («el que clama en el desierto»), tal como aparece en la LXX (φωνὴ βοῶντος ἐν τῇ ἐρήμῳ).',
          syntaxStructure: 'Frase preposicional modificando al participio anterior.',
          morphCompat: 'Exacta en el texto consonántico sin signos de puntuación.',
          syntaxCompat: 'Posible sintácticamente en el hebreo no puntuado y consolidada por el uso neotestamentario.',
          semanticCompat: 'Describe el escenario real de Juan el Bautista predicando en el desierto de Judea.',
          contextCoherence: 'Presente en RVR1960, LBLA y citas del NT.',
          pros: ['Mantiene la uniformidad entre Isaías 40:3 y las citas de Mateo, Marcos, Lucas y Juan.'],
          objections: ['Rompe el paralelismo poético directo entre בַּמִּדְבָּר («en el desierto») y בָּעֲרָבָה («en la llanura desierta») en el mismo versículo.'],
          unexplained: ['El porqué de la pausa acentual masorética antes de בַּמִּדְבָּר.']
        })
      ]
    }
  ],
  'lxx_dan_th:7:13': [
    {
      expression: 'כְּבַר אֱנָשׁ אָתֵה הֲוָה',
      translit: 'kĕbar ’ĕnāš ’ātēh hăwâ',
      focusTerms: ['בַר', 'אֱנָשׁ', 'עֲנָנֵי', 'υἱὸς', 'ἀνθρώπου'],
      simpleIntro: 'Pasaje escrito en arameo bíblico (no hebreo). La partícula comparativa כְּ («como») precede a בַר אֱנָשׁ («hijo de hombre», modismo semítico para «ser humano»), distinguido de las figuras bestiales previas del capítulo 7.',
      sourceNote: 'MACULA WLC Arameo (Dn 7:13) + LXX/Teodoción.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Expresión aramea fiel («alguien como un hijo de hombre»)',
          translation: 'con las nubes de los cielos venía alguien como un hijo de hombre (como un ser humano)',
          correspondence: 'כְּ («como») + בַר אֱנָשׁ («hijo de hombre», estado constructo arameo) + participio Peal + auxiliar הֲוָה (perífrasis aramea «venía»).',
          syntaxStructure: 'Frase preposicional comparativa + construcción perifrástica participial.',
          morphCompat: 'Exacta en arameo bíblico.',
          syntaxCompat: 'Exacta: contrasta con las cuatro bestias simbólicas (vv. 3–7).',
          semanticCompat: 'En los Evangelios Jesús adopta «el Hijo del Hombre» vinculándolo directamente con esta escena de Daniel 7:13–14.',
          contextCoherence: 'Presente en todas las traducciones; es clave notar que el original arameo lleva la partícula comparativa כְּ («como»).',
          pros: ['Aclara tanto la lengua aramea del capítulo como la perífrasis verbal continua «venía».'],
          objections: ['Ninguna en el plano filológico.'],
          unexplained: ['La relación entre el «uno como hijo de hombre» individual y «los santos del Altísimo» en el v. 27 se interpreta contextualmente.']
        })
      ]
    }
  ],
  'lxx_zech:12:10': [
    {
      expression: 'וְהִבִּיטוּ אֵלַי אֵת אֲשֶׁר־דָּקָרוּ',
      translit: 'wĕhibbîṭû ’ēlay ’ēt ’ăšer-dāqārû',
      focusTerms: ['אֵלַי', 'דָּקָרוּ', 'ἐπιβλέψονται', 'κατωρχήσαντο'],
      simpleIntro: 'El hablante en 1.ª persona es YHWH («sobre mí» / «hacia mí» אֵלַי), pero la segunda parte («a quien traspasaron» / «y harán duelo por él» עָלָיו) cambia a 3.ª persona («por él»), generando una tensión gramatical muy estudiada.',
      sourceNote: 'MACULA WLC (Zac 12:10) + variantes manuscritas hebreas + Jn 19:37.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Lectura masorética estándar («hacia mí, a quien traspasaron»)',
          translation: 'y mirarán hacia mí, a aquel a quien traspasaron, y harán duelo por él',
          correspondence: 'אֵלַי («hacia mí», 1.ª sg.) + אֵת אֲשֶׁר־דָּקָרוּ («a aquel a quien traspasaron») + עָלָיו («por él», 3.ª sg.).',
          syntaxStructure: 'Weqatal + complemento de dirección (1.ª pers.) + objeto directo relativo (3.ª pers. implícita).',
          morphCompat: 'Exacta con el texto consonántico masorético mayoritario.',
          syntaxCompat: 'Posible entendiendo אֵת אֲשֶׁר como «respecto a aquel a quien» (o apositivo complejo); explica el cambio de persona hacia «por él».',
          semanticCompat: 'En Juan 19:37 se cita la segunda parte «mirarán al que traspasaron» (ὄψονται εἰς ὃν ἐξεκέντησαν) sin la 1.ª persona «mí».',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI («a mí, al que traspasaron»).',
          pros: ['Conserva sin enmienda la lectura mayoritaria del Texto Masorético.'],
          objections: ['Resulta sintácticamente brusco pasar de «mirarán a mí» a «llorarán por él» en la misma oración.'],
          unexplained: ['Por qué la cita en Juan 19:37 lee «hacia aquel» (εἰς ὃν) en 3.ª persona en lugar de «hacia mí».']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Variante manuscrita / lectura en 3.ª persona («hacia aquel»)',
          translation: 'mirarán hacia aquel a quien traspasaron, y harán duelo por él',
          correspondence: 'Variantes en varios manuscritos hebreos tardíos y reflejo en citas griegas (אֵלָיו «hacia él» en vez de אֵלַי «hacia mí»).',
          syntaxStructure: 'Mantiene coherencia constante en 3.ª persona («hacia él… por él»).',
          morphCompat: 'Solo difiere en una letra final (ו frente a י en אֵלָיו/אֵלַי).',
          syntaxCompat: 'Suaviza la concordancia sintáctica con «harán duelo por él» (עָלָיו).',
          semanticCompat: 'Armoniza literalmente con la cita de Juan 19:37.',
          contextCoherence: 'Adoptada en TNM 1987/2019 y algunas biblias críticas (p. ej. NRSV «on the one whom»).',
          pros: ['Explica el paso natural a «llorarán por él» y coincide con la cita de Juan 19:37.'],
          objections: ['El testimonio manuscrito hebreo más antiguo y mayoritario (Códice de Leningrado/Alepo) lee אֵלַי («a mí»).'],
          unexplained: ['Si el cambio en copias posteriores fue corrección estilística o preservación de una variante antigua.']
        })
      ]
    }
  ],
  'nt_mat:16:18': [
    {
      expression: 'σὺ εἶ Πέτρος, καὶ ἐπὶ ταύτῃ τῇ πέτρᾳ',
      translit: 'sy ei Petros, kai epi tautē tē petra',
      focusTerms: ['Πέτρος', 'πέτρᾳ', 'ταύτῃ'],
      simpleIntro: 'Juego de palabras entre Πέτρος (sustantivo masculino, nombre propio «Pedro / piedra suelta o fragmento de roca») y πέτρα (sustantivo femenino, «roca madre / peña maciza»), precedido por el demostrativo ταύτῃ («esta»).',
      sourceNote: 'Nestle 1904 (Mt 16:18) + léxico G4074 / G4073.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Distinción léxica masculino vs femenino',
          translation: 'Tú eres Pedro (piedra), y sobre esta roca (peña) edificaré mi congregación',
          correspondence: 'Πέτρος (G4074, masc., piedra/roca) frente a ταύτῃ τῇ πέτρᾳ (G4073, fem., masa rocosa sólida, cf. Mt 7:24).',
          syntaxStructure: 'Juego paronomástico con cambio de género y determinante demostrativo ταύτῃ.',
          morphCompat: 'Exacta: Πέτρος está en masculino (obligado como nombre de varón) y πέτρᾳ en femenino.',
          syntaxCompat: 'Admite dos lecturas históricas: (1) distingue a Pedro como «piedra» frente a la confesión/Cristo como «roca», o (2) apunta al propio Pedro usando la palabra estándar para peña de cimiento (y en arameo subyacente habría sido כֵּיפָא «Cefas» en ambos casos).',
          semanticCompat: 'En el griego clásico existía distinción entre πέτρος (piedra manejable) y πέτρα (peña fija), aunque en koiné a veces se superponen.',
          contextCoherence: 'Todas las versiones reflejan «Pedro … esta roca».',
          pros: ['Hace visible el juego verbal griego imposible de reproducir sin nota en español.'],
          objections: ['En arameo (lengua probable del diálogo original) la misma palabra כֵּיפָא (Cefas) habría servido para ambos términos.'],
          unexplained: ['La sintaxis por sí sola no cierra la cuestión eclesiológica de si «esta roca» refiere a la confesión, a Cristo o al apóstol Pedro.']
        })
      ]
    }
  ],
  'nt_luk:23:43': [
    {
      expression: 'ἀμήν σοι λέγω σήμερον μετ᾽ ἐμοῦ ἔσῃ',
      translit: 'amēn soi legō sēmeron met’ emou esē',
      focusTerms: ['σήμερον', 'λέγω', 'ἔσῃ'],
      simpleIntro: 'Los manuscritos unciales griegos antiguos carecían de signos de puntuación modernos (dos puntos o comas). El adverbio σήμερον («hoy») está entre dos verbos: λέγω («te digo») y ἔσῃ («estarás»).',
      sourceNote: 'Nestle 1904 (Lc 23:43) + crítica de puntuación griega.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: '«Hoy» modificando a «estarás» (puntuación estándar)',
          translation: 'De cierto te digo: hoy estarás conmigo en el paraíso',
          correspondence: 'Coloca la pausa antes de σήμερον («hoy»).',
          syntaxStructure: 'Fórmula solemne ἀμήν σοι λέγω + cláusula temporal (σήμερον) + futuro ἔσῃ.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta: en los Evangelios, la fórmula «en verdad te digo» (ἀμήν σοι/ὑμῖν λέγω) aparece más de 70 veces y nunca va acompañada de «hoy» modificando a «digo».',
          semanticCompat: 'Responde a la petición inmediata del malhechor contrastando «cuando vengas en tu reino» con «hoy».',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, DHH, NBLA.',
          pros: ['Se apoya en el patrón estadístico uniforme de la fórmula ἀμήν σοι λέγω en todo el Evangelio de Lucas y los sinópticos.'],
          objections: ['Quienes leen «en el paraíso» como estado futuro tras la resurrección objetan que Jesús mismo no ascendió al Padre ese mismo viernes (Jn 20:17) sino estuvo tres días en el sepulcro/Hades.'],
          unexplained: ['Qué entendían Jesús y el malhechor por «paraíso» ese mismo día frente al Hades/Seol.']
        }),
        alt({
          grade: 'A',
          shortLabel: '«Hoy» modificando a «te digo» (puntuación alternativa)',
          translation: 'En verdad te digo hoy: estarás conmigo en el Paraíso',
          correspondence: 'Coloca la pausa después de σήμερον («hoy»), uniéndolo al verbo λέγω (patrón paralelo al estilo del AT en Dt 4:26; 30:18 «te declaro hoy»).',
          syntaxStructure: 'Fórmula con énfasis temporal («te lo aseguro hoy mismo») + promesa futura.',
          morphCompat: 'Exacta en un manuscrito sin puntuación (como el Códice Vaticano/Sinaítico, aunque algunos manuscritos con puntuación tardía varían).',
          syntaxCompat: 'Posible gramaticalmente dado que σήμερον puede modificar a λέγω (cf. Hch 20:26; 26:29), aunque es inusual dentro de la fórmula fija ἀμήν σοι λέγω.',
          semanticCompat: 'Armoniza con la teología de resurrección futura en el Reino («acuérdate de mí cuando vengas en tu reino») y la estancia de Jesús en el sepulcro hasta el tercer día.',
          contextCoherence: 'Adoptada en TNM 1987/2019 y en la versión antigua de Cureton siriaco.',
          pros: ['Coherente con la pregunta del malhechor («cuando vengas en tu reino») y con el intervalo de tres días hasta la resurrección.'],
          objections: ['Se aparta del patrón habitual de ἀμήν σοι λέγω sin adverbio temporal intermedio en los Evangelios griegos.'],
          unexplained: ['Por qué Lucas no escribió ὅτι delante de σήμερον o detrás de σήμερον para despejar la ambigüedad.']
        })
      ]
    }
  ],
  'nt_jhn:1:3': [
    {
      expression: 'χωρὶς αὐτοῦ ἐγένετο οὐδὲ ἕν. ὃ γέγονεν ἐν αὐτῷ ζωὴ ἦν',
      translit: 'chōris autou egeneto oude hen. ho gegonen en autō zōē ēn',
      focusTerms: ['ἐγένετο', 'γέγονεν', 'ζωὴ'],
      simpleIntro: 'Como los manuscritos más antiguos carecen de punto firme entre v. 3 y v. 4, la cláusula relativa ὃ γέγονεν («lo que ha llegado a existir») puede cerrar el v. 3 o iniciar el v. 4.',
      sourceNote: 'Nestle 1904 (Jn 1:3–4) + aparato crítico textual.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Punto después de ὃ γέγονεν (edición crítica moderna NA28)',
          translation: 'sin él ni siquiera una cosa llegó a existir. Lo que ha llegado a existir, por medio de él era vida',
          correspondence: 'Sujeto ὃ γέγονεν (perfecto: lo que ha llegado a existir) iniciado en v. 4, lectura preferida en UBS5/NA28 y por varios Padres antiguos.',
          syntaxStructure: 'Cláusula relativa sustantivada al inicio de oración (sujeto/tópico de ἐν αὐτῷ ζωὴ ἦν).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta: mantiene la cadencia rítmica típica del prólogo de Juan (concatenación por palabra final: «existir → lo que ha existido → vida → luz»).',
          semanticCompat: 'Presenta a la Palabra como fuente de vida de todo lo creado.',
          contextCoherence: 'Presente en TNM 2019, NVI, DHH, NRSV.',
          pros: ['Conserva el estilo literario escalonado característico de Juan 1:1–5.'],
          objections: ['La frase «lo que ha existido en él era vida» exige explicar cómo lo creado «era vida» (en sentido de tener su vida/sustento en él).'],
          unexplained: ['Las variantes patrísticas también divergían según su debate cristológico en los siglos III–IV.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Punto antes de ὃ γέγονεν (puntuación tradicional)',
          translation: 'sin él nada de lo que ha sido hecho, fue hecho. En él estaba la vida',
          correspondence: 'Toma ὃ γέγονεν como cierre enfático del v. 3 y comienza el v. 4 directamente con ἐν αὐτῷ ζωὴ ἦν.',
          syntaxStructure: 'Cláusula relativa dependiente de οὐδὲ ἕν («ni una sola cosa de lo que ha sido hecho»).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible, aunque dejaría ἐν αὐτῷ ζωὴ ἦν sin enlace rítmico tras el cierre enfático.',
          semanticCompat: 'Muy clara en español: distingue nítidamente entre toda la creación (v. 3) y la vida inherente en el Logos (v. 4).',
          contextCoherence: 'Presente en RVR1960, LBLA, NBLA.',
          pros: ['Lectura sintáctica muy transparente en español sin ambigüedad sobre si la creación «era vida».'],
          objections: ['El grupo οὐδὲ ἕν ὃ γέγονεν rompe ligeramente el patrón de paralelismo en escalera del prólogo.'],
          unexplained: ['La presencia de una pausa marcada tras οὐδὲ ἕν en importantes manuscritos críticos.']
        })
      ]
    }
  ],
  'nt_jhn:1:18': [
    {
      expression: 'μονογενὴς θεὸς ὁ ὢν εἰς τὸν κόλπον τοῦ πατρός',
      translit: 'monogenēs theos ho ōn eis ton kolpon tou patros',
      focusTerms: ['μονογενὴς', 'θεὸς', 'θεός', 'υἱός'],
      simpleIntro: 'Existe aquí una célebre variante textual entre los manuscritos griegos más antiguos (P66, P75, א, B, C*: μονογενὴς θεός «dios/Dios unigénito») y la mayoría bizantina posterior (ὁ μονογενὴς υἱός «el Hijo unigénito»). Además, en μονογενὴς θεός ambos términos carecen de artículo.',
      sourceNote: 'MACULA Nestle 1904 (Jn 1:18) + crítica textual del NT.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Texto crítico antiguo (μονογενὴς θεός)',
          translation: 'el dios unigénito / Dios único engendrado, que está en el seno del Padre',
          correspondence: 'Lectura de los papiros del siglo II–III (P66, P75) y códices alejandrinos más antiguos; μονογενὴς θεός sin artículo delante seguido del participio articular ὁ ὢν.',
          syntaxStructure: 'Sujeto anartro cualitativo/titular + participio articular descriptivo.',
          morphCompat: 'Exacta en Nestle 1904 / NA28.',
          syntaxCompat: 'Alta en crítica textual (lectio difficilior): es mucho más probable que escribas posteriores cambiaran «Dios unigénito» por la frase familiar «Hijo unigénito» (cf. Jn 3:16) que a la inversa.',
          semanticCompat: 'Cierra el prólogo retomando el título θεός del v. 1 y vinculándolo con la intimidad filial («en el seno del Padre»).',
          contextCoherence: 'Adoptada en LBLA, NBLA, NVI, TNM 1987/2019 («dios unigénito»).',
          pros: ['Respaldada por los testigos griegos más tempranos y por el criterio crítico de lectura más difícil.'],
          objections: ['En español la ausencia de artículo en θεός vuelve a plantear los mismos matices («el Dios unigénito» vs «el dios unigénito») que en Jn 1:1c.'],
          unexplained: ['La ausencia de la expresión exacta μονογενὴς θεός en otros versículos del Evangelio de Juan.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Lectura mayoritaria / Textus Receptus (ὁ μονογενὴς υἱός)',
          translation: 'el unigénito Hijo, que está en el seno del Padre',
          correspondence: 'Lectura de la gran mayoría de manuscritos bizantinos, A, C3 y versiones antiguas latinas/siríacas.',
          syntaxStructure: 'Sujeto articulado ὁ μονογενὴς υἱός.',
          morphCompat: 'Exacta en edición TR.',
          syntaxCompat: 'Coincide con la fraseología joánica habitual (Jn 1:14; 3:16, 18; 1 Jn 4:9).',
          semanticCompat: 'Forma pareja directa con τοῦ πατρός («del Padre») al final de la misma frase.',
          contextCoherence: 'Presente en RVR1960, RVC.',
          pros: ['Armoniza con la pareja Padre–Hijo y con todos los demás usos de μονογενής en Juan.'],
          objections: ['Los manuscritos alejandrinos más tempranos (P66, P75, א, B) apoyan θεός, no υἱός.'],
          unexplained: ['Por qué los papiros del siglo II–III habrían introducido una frase tan inusual como μονογενὴς θεός si el original dijera υἱός.']
        })
      ]
    }
  ],
  'nt_jhn:8:58': [
    {
      expression: 'πρὶν Ἀβραὰμ γενέσθαι ἐγώ εἰμι',
      translit: 'prin Abraam genesthai egō eimi',
      focusTerms: ['γενέσθαι', 'ἐγώ', 'εἰμι', 'εἰμί'],
      simpleIntro: 'Contrasta dos verbos: γενέσθαι (infinitivo aoristo de γίνομαι «llegar a existir / nacer») y ἐγώ εἰμι (presente indicativo de εἰμί «yo soy / yo existo»). El debate lingüístico versa sobre cómo verter un presente griego tras una cláusula temporal anterior al pasado.',
      sourceNote: 'Nestle 1904 (Jn 8:58) + gramática del presente de existencia continua.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Presente absoluto / evocación de Éxodo 3:14 LXX',
          translation: 'Antes que Abrahán naciera, Yo soy',
          correspondence: 'Vierte ἐγώ εἰμι literalmente en presente como fórmula absoluta (comparada con el uso de ἐγώ εἰμι en Isaías 43:10; 46:4 LXX y Jn 8:24, 28).',
          syntaxStructure: 'Infinitivo temporal con πρίν + cláusula principal en presente indicativo con pronombre enfático ἐγώ.',
          morphCompat: 'Exacta: εἰμί está morfológicamente en presente indicativo.',
          syntaxCompat: 'Posible como presente estativo/absoluto que rompe la secuencia temporal para recalcar existencia continua o título.',
          semanticCompat: 'Explica la reacción inmediata de los oyentes al recoger piedras (v. 59) si percibieron una afirmación divina.',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, DHH.',
          pros: ['Conserva intacto el contraste verbal literal «llegar a ser» vs «yo soy».'],
          objections: ['En español «antes que naciera, yo soy» suena gramaticalmente cortado; por otro lado, en la LXX Éxodo 3:14 dice ἐγώ εἰμι ὁ ὤν, no solo ἐγώ εἰμι.'],
          unexplained: ['Si la reacción del v. 59 se debió solo a la fórmula «yo soy» o al conjunto de las afirmaciones de Jn 8:56–58.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Presente de acción/existencia pasada hasta el presente',
          translation: 'Antes que Abrahán llegara a existir, yo he sido (ya existía)',
          correspondence: 'Lee ἐγώ εἰμι como presente de estado extendido desde el pasado (como en Jn 14:9 τοσοῦτον χρόνον μεθ᾽ ὑμῶν εἰμι «tanto tiempo he estado con ustedes», o Sal 90:2 LXX σὺ εἶ).',
          syntaxStructure: 'Presente durativo con referencia temporal anterior (πρίν + infinitivo aoristo).',
          morphCompat: 'Compatible con el uso documentado del presente griego junto a expresiones de anterioridad/duración (cf. Jn 15:27 ἀπ᾽ ἀρχῆς μετ᾽ ἐμοῦ ἐστε).',
          syntaxCompat: 'Natural en español cuando se responde a la pregunta cronológica del v. 57 («¿no tienes aún cincuenta años?»).',
          semanticCompat: 'Afirma preexistencia anterior a Abrahán sin forzar la sintaxis española.',
          contextCoherence: 'Presente en TNM 1987/2019 y en la traducción de varias biblias en idiomas modernos (p. ej. AT, Moffatt, NAB nota).',
          pros: ['Responde directamente a la cuestión cronológica planteada en el v. 57 y concuerda con el presente durativo de Jn 14:9 y 15:27.'],
          objections: ['Atenúa en español el eco directo con las fórmulas absolutas ἐγώ εἰμι presentes en Jn 8:24 y 8:28.'],
          unexplained: ['Si la ausencia de un predicado explícito aquí buscaba intencionalmente un eco de Isaías LXX (אֲנִי הוּא → ἐγώ εἰμι).']
        })
      ]
    }
  ],
  'nt_jhn:10:30': [
    {
      expression: 'ἐγὼ καὶ ὁ πατὴρ ἕν ἐσμεν',
      translit: 'egō kai ho patēr hen esmen',
      focusTerms: ['ἕν', 'πατὴρ', 'ἐσμεν'],
      simpleIntro: 'El numeral ἕν («uno») está en género NEUTRO singular, no en masculino (εἷς). En griego, cuando se afirma que dos personas son «uno» en sentido de una misma persona, se usaría el masculino; el neutro ἕν expresa «una sola cosa» o unidad de acción/propósito/esencia.',
      sourceNote: 'MACULA Nestle 1904 (Jn 10:30) + morfología de género neutro.',
      evidenceType: EVIDENCE_TYPES.DIRECT,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Numeral neutro («una sola cosa / unidad»)',
          translation: 'El Padre y yo somos uno (una sola cosa)',
          correspondence: 'ἐγὼ καὶ ὁ πατήρ (sujeto compuesto) + verbo plural ἐσμεν («somos») + predicado neutro ἕν («uno / una cosa»).',
          syntaxStructure: 'Sujeto compuesto + verbo copulativo 1.ª pl. + predicado nominal neutro.',
          morphCompat: 'Exacta: el verbo es plural («somos») y el predicado ἕν es neutro (cf. Jn 17:11, 21–22; 1 Co 3:8).',
          syntaxCompat: 'Exacta: impide leer «una sola persona» (que requeriría masculino εἷς).',
          semanticCompat: 'El contexto inmediato (vv. 28–29: nadie las arrebatará de mi mano / de la mano del Padre) y el paralelo de Jn 17:21–22 muestran unidad de propósito/poder (y otros comentaristas añaden unidad de naturaleza).',
          contextCoherence: 'Presente en todas las biblias; el género neutro explica por qué no significa identidad de persona.',
          pros: ['Dato morfológico directo e indiscutible: ἕν es neutro y ἐσμεν está en plural.'],
          objections: ['Ninguna en el plano gramatical; el alcance teológico entre unidad funcional o esencial se evalúa por el contexto.'],
          unexplained: ['La sintaxis muestra que no son la misma persona, pero no decide por sí sola el límite entre unidad de voluntad/obra y unidad de esencia.']
        })
      ]
    }
  ],
  'nt_jhn:14:28': [
    {
      expression: 'ὁ πατὴρ μείζων μού ἐστιν',
      translit: 'ho patēr meizōn mou estin',
      focusTerms: ['μείζων', 'μού', 'πατὴρ'],
      simpleIntro: 'El adjetivo comparativo μείζων («mayor») rige el pronombre en caso genitivo de comparación μού («que yo»).',
      sourceNote: 'Nestle 1904 (Jn 14:28) + grado comparativo con genitivo.',
      evidenceType: EVIDENCE_TYPES.DIRECT,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Comparativo directo con genitivo',
          translation: 'el Padre es mayor que yo',
          correspondence: 'Sujeto (ὁ πατήρ) + predicado comparativo (μείζων) + genitivo de comparación (μού) + cópula (ἐστιν).',
          syntaxStructure: 'Cláusula copulativa con grado comparativo.',
          morphCompat: 'Exacta: μείζων concuerda en nominativo singular masculino con ὁ πατήρ.',
          syntaxCompat: 'Exacta y sin ambigüedad sintáctica.',
          semanticCompat: 'Compara el rango o posición entre el Padre y el Hijo; las distintas tradiciones exegéticas evalúan si refiere a su estado encarnado/mediador o a su relación de origen/subordinación.',
          contextCoherence: 'Presente de forma uniforme en todas las versiones españolas.',
          pros: ['Construcción griega completamente transparente.'],
          objections: ['Ninguna en la traducción; la interpretación se apoya en el contexto del discurso de despedida (Jn 14–17).'],
          unexplained: ['El alcance específico (funcional/encarnacional frente a ontológico) excede la mera gramática de la cláusula.']
        })
      ]
    }
  ],
  'nt_jhn:20:28': [
    {
      expression: 'Ὁ κύριός μου καὶ ὁ θεός μου',
      translit: 'ho kyrios mou kai ho theos mou',
      focusTerms: ['κύριός', 'θεός', 'μου'],
      simpleIntro: 'Dos sustantivos nominativos con artículo propio cada uno (ὁ κύριός … καὶ ὁ θεός) unidos tras el verbo «le dijo» (εἶπεν αὐτῷ). En koiné el nominativo articulado puede funcionar como vocativo exclamativo.',
      sourceNote: 'Nestle 1904 (Jn 20:28) + sintaxis del nominativo apelativo.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Nominativo con función vocativa dirigida a Jesús',
          translation: '¡Señor mío y Dios mío!',
          correspondence: 'El verbo introductorio dice explícitamente «respondió Tomás y le dijo [a él, αὐτῷ]». En griego bíblico es habitual usar nominativos articulados como vocativos enfáticos.',
          syntaxStructure: 'Dos sintagmas nominales articulados coordinados con función apelativa.',
          morphCompat: 'Exacta: ambos núcleos llevan artículo y posesivo μου.',
          syntaxCompat: 'Alta: responde directamente a αὐτῷ («a él»).',
          semanticCompat: 'Expresión solemne que reconoce señorío y divinidad; los distintos intérpretes debaten si Tomás atribuye el título «Dios» directamente a Jesús resucitado o si exclama un reconocimiento teofánico ante la presencia divina en él.',
          contextCoherence: 'Uniforme en las versiones españolas.',
          pros: ['Explica claramente el nominativo articulado en función vocativa tras εἶπεν αὐτῷ.'],
          objections: ['Ninguna en la traducción literal; solo debe recordarse que Jn 20:31 concluye inmediatamente resumiendo el propósito del libro («que Jesús es el Cristo, el Hijo de Dios»).'],
          unexplained: ['El alcance cristológico exacto frente a las declaraciones previas del mismo capítulo (p. ej. 20:17 «mi Dios y vuestro Dios»).']
        })
      ]
    }
  ],
  'nt_act:2:38': [
    {
      expression: 'μετανοήσατε … εἰς ἄφεσιν τῶν ἁμαρτιῶν ὑμῶν',
      translit: 'metanoēsate … eis aphesin tōn hamartiōn hymōn',
      focusTerms: ['μετανοήσατε', 'βαπτισθήτω', 'εἰς', 'ἄφεσιν'],
      simpleIntro: 'La preposición εἰς («para / hacia / con miras a») enlaza los mandatos «arrepentíos y bautícese cada uno» con «el perdón de vuestros pecados». Además cambia de 2.ª persona plural («arrepentíos») a 3.ª singular («bautícese cada uno»).',
      sourceNote: 'Nestle 1904 (Hch 2:38) + régimen de la preposición εἰς.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Valor final / de propósito («para perdón»)',
          translation: 'para el perdón de sus pecados',
          correspondence: 'εἰς + acusativo ἄφεσιν en su uso estándar de finalidad o meta (cf. Mt 26:28 «derramada para perdón de pecados»).',
          syntaxStructure: 'Frase preposicional de propósito dependiente de la acción verbal previa.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta: es el sentido ampliamente mayoritario de εἰς ἄφεσιν en todo el Nuevo Testamento (Mc 1:4; Lc 3:3; Mt 26:28).',
          semanticCompat: 'Presenta el perdón como finalidad vinculada al arrepentimiento y al bautismo en el nombre de Jesús.',
          contextCoherence: 'Presente en casi todas las versiones (RVR1960, LBLA, NVI, TNM, DHH).',
          pros: ['Coherente con la frase idéntica de Mateo 26:28 y Marcos 1:4.'],
          objections: ['Algunos autores buscan leer εἰς en sentido causal («a causa del perdón ya recibido») para armonizar con textos sobre fe previa al bautismo.'],
          unexplained: ['Si εἰς ἄφεσιν se vincula principalmente con «arrepentíos» o con ambos verbos juntos.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Valor causal o de referencia («con motivo de»)',
          translation: 'en vista de / a causa del perdón de sus pecados',
          correspondence: 'Propone un uso causal menos común de εἰς (comparado con Mt 12:41 «se arrepintieron a la predicación de Jonás»).',
          syntaxStructure: 'Frase preposicional con posible matiz causal o referencial.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible solo de forma marginal, pues en Mt 12:41 el término regido es un evento predicativo, mientras que en Mt 26:28 εἰς ἄφεσιν ἁμαρτιῶν significa claramente «para perdón».',
          semanticCompat: 'Enfatiza la respuesta al perdón ya otorgado por fe.',
          contextCoherence: 'Adoptada en algunos comentarios teológicos, rara vez en el texto principal de las traducciones.',
          pros: ['Destaca el papel del arrepentimiento interior junto al rito externo.'],
          objections: ['El paralelo exacto de Mt 26:28 («derramada para perdón de pecados») demuestra que εἰς ἄφεσιν expresa propósito o resultado, no causa previa.'],
          unexplained: ['Por qué Lucas no usó διά («por causa de») si hubiera querido indicar causa retrospectiva.']
        })
      ]
    }
  ],
  'nt_rom:3:22': [
    {
      expression: 'δικαιοσύνη δὲ θεοῦ διὰ πίστεως Ἰησοῦ Χριστοῦ',
      translit: 'dikaiosynē de theou dia pisteōs Iēsou Christou',
      focusTerms: ['πίστεως', 'Ἰησοῦ', 'Χριστοῦ', 'δικαιοσύνη'],
      simpleIntro: 'La expresión πίστεως Ἰησοῦ Χριστοῦ es un caso clásico de genitivo ambiguo en Pablo: puede ser genitivo OBJETIVO («fe en Jesucristo») o genitivo SUBJETIVO («la fidelidad de Jesucristo»).',
      sourceNote: 'Nestle 1904 (Rom 3:22) + sintaxis del genitivo con sustantivos de acción.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Genitivo objetivo («por medio de la fe en Jesucristo»)',
          translation: 'la justicia de Dios por medio de la fe en Jesucristo para todos los que creen',
          correspondence: 'Ἰησοῦ Χριστοῦ funciona como objeto de la fe ejercida por el creyente.',
          syntaxStructure: 'PP(διά + genitivo) + genitivo objetivo nominal.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta en la teología paulina habitual (cf. Gál 2:16 donde aparece junto a «nosotros también hemos creído en Cristo Jesús»).',
          semanticCompat: 'Explica el enlace inmediato «para todos los que creen (εἰς πάντας τοὺς πιστεύοντας)».',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, TNM 1987/2019.',
          pros: ['En el contexto de Romanos 3–4 Pablo enfatiza reiteradamente la fe que el ser humano deposita en Cristo/Dios.'],
          objections: ['Quienes favorecen el genitivo subjetivo señalan que decir «fe en Cristo para todos los que creen» suena ligeramente repetitivo.'],
          unexplained: ['Por qué Pablo no incluyó aquí la preposición εἰς o ἐν delante de Ἰησοῦ Χριστοῦ (aunque tampoco siempre es obligatoria con sustantivos).']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Genitivo subjetivo («fidelidad de Jesucristo»)',
          translation: 'la justicia de Dios mediante la fidelidad de Jesucristo para todos los que creen',
          correspondence: 'Toma Ἰησοῦ Χριστοῦ como sujeto que ejerce la fidelidad/fe (πίστις = «fidelidad», como en Rom 3:3 τὴν πίστιν τοῦ θεοῦ «la fidelidad de Dios»).',
          syntaxStructure: 'Genitivo subjetivo (el poseedor del sustantivo realiza la acción implícita).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Posible y muy defendida en estudios paulinos recientes (cf. Rom 5:19 «por la obediencia de uno»).',
          semanticCompat: 'Evita redundancia con «para todos los que creen» y enlaza con Rom 3:3 (fidelidad de Dios) y 3:25–26.',
          contextCoherence: 'Presente en notas de varias biblias críticas (p. ej. NRSV, NET, NBLA nota).',
          pros: ['Resuelve la aparente repetición dentro del mismo versículo y conecta con la fidelidad obediente de Cristo en Rom 5.'],
          objections: ['En el v. 26 inmediatamente posterior, τῆς πίστεως Ἰησοῦ parece corresponder a «el que es de la fe de/en Jesús», y en Rom 4 la fe es claramente la actitud del creyente.'],
          unexplained: ['En el corpus paulino existen argumentos sólidos para ambos matices (incluso algunos hablan de un sentido abarcador).']
        })
      ]
    }
  ],
  'nt_rom:5:12': [
    {
      expression: 'καὶ οὕτως εἰς πάντας ἀνθρώπους ὁ θάνατος διῆλθεν, ἐφ᾽ ᾧ πάντες ἥμαρτον',
      translit: 'kai houtōs eis pantas anthrōpous ho thanatos diēlthen, eph’ hō pantes hēmarton',
      focusTerms: ['ἐφ᾽', 'ᾧ', 'ἥμαρτον', 'πάντες'],
      simpleIntro: 'La locución ἐφ᾽ ᾧ (preposición ἐπί + dativo del relativo ᾧ) puede funcionar como conjunción causal («porque / puesto que») o como pronombre relativo con antecedente («en quien», cf. Vulgata in quo).',
      sourceNote: 'Nestle 1904 (Rom 5:12) + régimen de ἐπί + dativo.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Conjunción causal («porque todos pecaron»)',
          translation: 'y así la muerte pasó a todos los hombres, porque todos pecaron',
          correspondence: 'ἐφ᾽ ᾧ usado en koiné como locución conjuntiva causal/condicional («sobre la base de que / porque», cf. 2 Co 5:4; Fil 3:12; 4:10).',
          syntaxStructure: 'Cláusula subordinada causal con relativo neutro lexicalizado ἐφ᾽ ᾧ.',
          morphCompat: 'Exacta: el relativo ᾧ es neutro singular (no tiene un antecedente masculino cercano inmediato sin saltar varias palabras).',
          syntaxCompat: 'Alta: corresponde al uso regular de ἐφ᾽ ᾧ en el resto de las cartas de Pablo.',
          semanticCompat: 'Enlaza la universalidad de la muerte tanto con la entrada del pecado por Adán como con la condición pecadora universal.',
          contextCoherence: 'Presente en casi todas las versiones modernas (RVR1960, LBLA, NVI, DHH, TNM).',
          pros: ['Explicación lingüística estándar en todos los léxicos modernos de griego koiné (BDAG).'],
          objections: ['La lectura tradicional latina (Vulgata in quo) influyó históricamente en interpretaciones de pecado original imputado directamente «en Adán».'],
          unexplained: ['En el contexto del v. 13–14, cómo se relaciona el pecado de «todos» con quienes no pecaron a semejanza de la transgresión de Adán.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Relativo masculino («en quien» — lectura latina clásica)',
          translation: '…en quien todos pecaron',
          correspondence: 'Trata a ᾧ como masculino refiriéndose hacia atrás a «un solo hombre» (δι᾽ ἑνὸς ἀνθρώπου) al inicio del versículo.',
          syntaxStructure: 'Cláusula relativa con antecedente distante.',
          morphCompat: 'Morfológicamente ᾧ es ambiguo (masculino o neutro en dativo).',
          syntaxCompat: 'Baja: en griego el antecedente «un solo hombre» está separado por tres cláusulas intermedias, y ἐπί + dativo rara vez significa ubicación personal «en alguien» (eso exigiría ἐν ᾧ).',
          semanticCompat: 'Refleja la solidaridad corporativa con Adán desarrollada en los vv. 15–19.',
          contextCoherence: 'Presente solo en notas históricas y en traducciones basadas en la Vulgata latina.',
          pros: ['Conecta directamente con el argumento corporativo de Rom 5:18–19.'],
          objections: ['La preposición griega es ἐπί, no ἐν, y los demás usos paulinos de ἐφ᾽ ᾧ son conjuntivos («porque / por cuanto»).'],
          unexplained: ['Por qué Pablo habría saltado diez palabras atrás en lugar de escribir ἐν ᾧ.']
        })
      ]
    }
  ],
  'nt_php:2:6': [
    {
      expression: 'ὃς ἐν μορφῇ θεοῦ ὑπάρχων οὐχ ἁρπαγμὸν ἡγήσατο τὸ εἶναι ἴσα θεῷ',
      translit: 'hos en morphē theou hyparchōn ouch harpagmon hēgēsato to einai isa theō',
      focusTerms: ['μορφῇ', 'ὑπάρχων', 'ἁρπαγμὸν', 'ἴσα'],
      simpleIntro: 'Tres expresiones clave en este himno: (1) μορφῇ («forma / condición característica» frente a esquema externo), (2) ἁρπαγμόν (sustantivo raro: «robo/usurpación» vs «botín/algo a qué aferrarse») y (3) el infinitivo sustantivado τὸ εἶναι ἴσα θεῷ («el ser igual a Dios / como Dios»).',
      sourceNote: 'Nestle 1904 (Fil 2:6) + estudios léxicos de ἁρπαγμός (G725) e ἴσα (G2470).',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Sentido de retención («no consideró algo a qué aferrarse»)',
          translation: 'aunque existía en forma de Dios, no consideró el ser igual a Dios como algo a qué aferrarse',
          correspondence: 'ἁρπαγμός en sentido pasivo/idiomático («cosa que retener celosamente / ventaja de la cual aprovecharse»), coherente con el contraste del v. 7 («sino que se despojó a sí mismo»).',
          syntaxStructure: 'Participio concesivo (ὑπάρχων) + verbo de juicio (ἡγήσατο) + doble acusativo (objeto τὸ εἶναι ἴσα θεῷ + predicado ἁρπαγμόν).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta: encaja con la estructura retórica de contraste «no… sino que…» (οὐχ… ἀλλά): tenía un estatus elevado, pero no se aferró a él.',
          semanticCompat: 'Armoniza con el ejemplo ético de humildad del v. 3–5 («no buscando lo suyo propio»).',
          contextCoherence: 'Presente en LBLA, NVI, NBLA, DHH («no se aferró»).',
          pros: ['Explica el contraste fluido entre v. 6 y v. 7 («sino que se vació / despojó a sí mismo»).'],
          objections: ['El término ἁρπαγμός derivado de ἁρπάζω («arrebatar») significa activamente «rapiña/robo/usurpación» en otros contextos antiguos.'],
          unexplained: ['Si τὸ εἶναι ἴσα θεῷ describe algo que ya poseía y renunció a exhibir, o un rango superior que no buscó arrebatar.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Sentido activo («usurpación / arrebato»)',
          translation: 'aunque existía en la forma de Dios, no pensó en usurpación / no dio consideración a una usurpación, a saber, que debía ser igual a Dios',
          correspondence: 'Toma ἁρπαγμός en su sentido activo más directo («acto de arrebatar / usurpación / robo», cf. Strong G725).',
          syntaxStructure: 'Doble acusativo donde ἁρπαγμόν expresa el acto ilícito de usurpar igualdad.',
          morphCompat: 'Exacta según la formación morfológica de los sustantivos en -μός (sustantivos de acción).',
          syntaxCompat: 'Posible si la concesión del v. 6a («existiendo en forma de Dios») contrasta con intentar además «ser igual a Dios» (como Adán en Gén 3).',
          semanticCompat: 'Presente en RVR1960 («no estimó el ser igual a Dios como cosa a qué aferrarse» / RVR1909 «por usurpación») y TNM («no dio consideración a una usurpación»).',
          contextCoherence: 'Refleja la humildad de Cristo frente a la ambición de usurpar rango divino.',
          pros: ['Respeta la morfología de acción activa de los nombres en -μός («acto de arrebatar»).'],
          objections: ['Si nunca había poseído ese rango antes, resulta menos evidente en qué sentido «se vació / despojó» (ἑαυτὸν ἐκένωσεν) en el v. 7, salvo que se refiera a despojarse de su forma celestial/gloria previa.'],
          unexplained: ['La relación exacta entre «forma de Dios» (v. 6a) e «igual a Dios» (v. 6b).']
        })
      ]
    }
  ],
  'nt_col:2:9': [
    {
      expression: 'πᾶν τὸ πλήρωμα τῆς θεότητος σωματικῶς',
      translit: 'pan to plērōma tēs theotētos sōmatikōs',
      focusTerms: ['πλήρωμα', 'θεότητος', 'σωματικῶς'],
      simpleIntro: 'Usa el sustantivo abstracto θεότης («divinidad / cualidad divina / deidad», G2320, distinto de θειότης en Rom 1:20) y el adverbio σωματικῶς («corporalmente»).',
      sourceNote: 'Nestle 1904 (Col 2:9) + léxico G2320 / G4985.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'C',
          shortLabel: 'Plenitud de la divinidad/cualidad divina',
          translation: 'en él habita corporalmente toda la plenitud de la Deidad / de la cualidad divina',
          correspondence: 'πλήρωμα («plenitud») + genitivo τῆς θεότητος («de la divinidad/Deidad») + presente κατοικεῖ («habita») + σωματικῶς («corporalmente»).',
          syntaxStructure: 'PP(ἐν + dat) + Verbo presente + Sujeto neutro (πᾶν τὸ πλήρωμα) + Adverbio.',
          morphCompat: 'Exacta: θεότης es el sustantivo abstracto formado sobre θεός («divinidad/naturaleza divina»).',
          syntaxCompat: 'Exacta (ver Col 1:19 paralelo: «plugo que en él habitara toda plenitud»).',
          semanticCompat: 'El presente κατοικεῖ indica morada permanente, y σωματικῶς puede referir al cuerpo físico glorificado de Cristo o a la realidad concreta frente a las sombras de Col 2:17.',
          contextCoherence: 'Presente en RVR1960/LBLA («Deidad») y TNM («cualidad divina»).',
          pros: ['Aclara la diferencia léxica real entre θεότης (Col 2:9) y θειότης (Rom 1:20) y el paralelo inmediato con Col 1:19.'],
          objections: ['Ninguna en la traducción literal; solo varía la elección estilística en español entre «Deidad» y «cualidad divina».'],
          unexplained: ['El matiz exacto de σωματικῶς (referido al cuerpo de Cristo frente a las «sombras» legales del v. 17).']
        })
      ]
    }
  ],
  'nt_1ti:3:16': [
    {
      expression: 'ὃς ἐφανερώθη ἐν σαρκί',
      translit: 'hos ephanerōthē en sarki',
      focusTerms: ['ὃς', 'ὅς', 'ἐφανερώθη', 'σαρκί'],
      simpleIntro: 'Variante textual famosa entre manuscritos antiguos (א*, A*, C*, F, G: ὅς «quien / aquel que») y manuscritos bizantinos posteriores (θεός «Dios»), causada por la similitud gráfica de las abreviaturas unciales OC («quien») y ΘC (nomen sacrum de θεός).',
      sourceNote: 'MACULA Nestle 1904 (1 Ti 3:16) + crítica textual uncial.',
      evidenceType: EVIDENCE_TYPES.GROUNDED,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Texto crítico antiguo (ὅς «aquel que / él»)',
          translation: 'El cual (Aquel que) fue manifestado en carne',
          correspondence: 'Pronombre relativo ὅς sin antecedente inmediato expreso (citando un himno cristológico primitivo tras τὸ τῆς εὐσεβείας μυστήριον).',
          syntaxStructure: 'Cláusula relativa hímnica con seis verbos en aoristo pasivo.',
          morphCompat: 'Exacta: en Nestle 1904 y en todos los manuscritos griegos anteriores al siglo V–VI figura ὅς.',
          syntaxCompat: 'Alta: explica fácilmente el paso a θεός (escribas añadieron el trazo horizontal de ΘC sobre OC para «aclarar» el sujeto masculino tras el sustantivo neutro μυστήριον).',
          semanticCompat: 'Coherente con los seis versos paralelos del himno («manifestado… justificado… visto… proclamado… creído… recibido arriba»).',
          contextCoherence: 'Presente en LBLA, NBLA, NVI, TNM 1987/2019, DHH.',
          pros: ['Respaldada por los mejores testigos griegos antiguos y por todas las versiones primitivas (siríaca, copta, latina).'],
          objections: ['Gramaticalmente ὅς masculino tras μυστήριον neutro resulta abrupto si no se nota que introduce una cita hímnica sobre Cristo.'],
          unexplained: ['De qué himno o confesión litúrgica anterior de la iglesia primitiva tomó Pablo estas seis líneas.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Lectura bizantina / Textus Receptus (θεός «Dios»)',
          translation: 'Dios fue manifestado en carne',
          correspondence: 'Lectura del Textus Receptus y manuscritos griegos tardíos (ΘΣ / θεός).',
          syntaxStructure: 'Oración principal independiente con sujeto θεός.',
          morphCompat: 'Exacta en la edición TR.',
          syntaxCompat: 'Evita la concordancia abrupta entre género neutro (μυστήριον) y pronombre masculino (ὅς).',
          semanticCompat: 'Afirma directamente la encarnación divina.',
          contextCoherence: 'Presente en RVR1960.',
          pros: ['Sujeto explícito claro en español sin tener que suplir «Aquel que».'],
          objections: ['Los manuscritos unciales más antiguos (Sinaítico, Alejandrino y Efraemi original) presentan ὅς, no θεός.'],
          unexplained: ['Cómo se habría perdido θεός en todas las traducciones antiguas (latina, siríaca, copta) si hubiera estado en el autógrafo.']
        })
      ]
    }
  ],
  'nt_2pe:1:1': [
    {
      expression: 'τοῦ θεοῦ ἡμῶν καὶ σωτῆρος Ἰησοῦ Χριστοῦ',
      translit: 'tou theou hēmōn kai sōtēros Iēsou Christou',
      focusTerms: ['θεοῦ', 'σωτῆρος', 'Ἰησοῦ', 'Χριστοῦ'],
      simpleIntro: 'Construcción paralela a Tito 2:13: un solo artículo (τοῦ) precede a dos sustantivos singulares no propios en genitivo (θεοῦ y σωτῆρος) unidos por καί («y»).',
      sourceNote: 'Nestle 1904 (2 Pe 1:1) + patrón TSKS (Granville Sharp).',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'B',
          shortLabel: 'Un solo referente (patrón TSKS / Granville Sharp)',
          translation: 'de nuestro Dios y Salvador Jesucristo',
          correspondence: 'Artículo único τοῦ rigiendo a ambos sustantivos singulares no propios en genitivo.',
          syntaxStructure: 'Sintagma genitivo único coordinado bajo un solo artículo.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta: cumple aún más nítidamente que Tito 2:13 el patrón TSKS porque ἡμῶν está unido al primer sustantivo y el v. 11 repite la misma estructura exacta para «nuestro Señor y Salvador Jesucristo».',
          semanticCompat: 'Paralela al v. 11 del mismo capítulo y a 2 Pe 2:20; 3:18.',
          contextCoherence: 'Presente en RVR1960, LBLA, NVI, NBLA.',
          pros: ['El paralelismo exacto dentro de la propia epístola (2 Pe 1:11; 3:18) apoya fuertemente la unidad de referente aquí.'],
          objections: ['En el v. 2 inmediatamente siguiente se vuelve a distinguir entre «Dios» y «Jesús nuestro Señor», lo cual lleva a algunos traductores a separar también ambos títulos en el v. 1.'],
          unexplained: ['Por qué el v. 2 distingue ambos nombres justo después de unir los títulos en el v. 1.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Dos referentes distintos (por contexto del v. 2)',
          translation: 'de nuestro Dios y del Salvador Jesucristo',
          correspondence: 'Lee «nuestro Dios» como el Padre y «Salvador Jesucristo» como segundo participante, apoyándose en el v. 2 inmediato.',
          syntaxStructure: 'Dos sustantivos coordinados con artículo omitido ante el segundo título familiar.',
          morphCompat: 'Compatible morfológicamente.',
          syntaxCompat: 'Menor apoyo en la regla estricta TSKS; apela a que σωτήρ junto a Ἰησοῦ Χριστοῦ funcionaba casi como título propio conocido.',
          semanticCompat: 'Armoniza con el saludo paralelo del v. 2 («de Dios y de Jesús nuestro Señor»).',
          contextCoherence: 'Presente en TNM 1987/2019 y como alternativa en algunas notas críticas.',
          pros: ['Mantiene la distinción de participantes entre los vv. 1 y 2.'],
          objections: ['Requiere explicar por qué el autor sí puso artículo único exactamente igual que en 2 Pe 1:11 («de nuestro Señor y Salvador Jesucristo»).'],
          unexplained: ['La simetría estructural con 2 Pe 1:11, 2:20 y 3:18 donde los dos títulos pertenecen indiscutiblemente a una sola persona.']
        })
      ]
    }
  ],
  'nt_1jn:5:20': [
    {
      expression: 'καὶ ἐσμὲν ἐν τῷ ἀληθινῷ, ἐν τῷ υἱῷ αὐτοῦ Ἰησοῦ Χριστῷ. οὗτός ἐστιν ὁ ἀληθινὸς θεὸς καὶ ζωὴ αἰώνιος',
      translit: 'kai esmen en tō alēthinō, en tō hyiō autou Iēsou Christō. houtos estin ho alēthinos theos kai zōē aiōnios',
      focusTerms: ['οὗτός', 'ἀληθινὸς', 'θεὸς', 'ζωὴ', 'αἰώνιος'],
      simpleIntro: 'El pronombre demostrativo οὗτος («este») puede señalar al antecedente gramatical más cercano («su Hijo Jesucristo») o al sujeto discursivo principal repetido tres veces en el versículo («el que es verdadero», es decir, Dios).',
      sourceNote: 'Nestle 1904 (1 Jn 5:20) + referencia anafórica de οὗτος.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Antecedente inmediato («Jesucristo»)',
          translation: '…en su Hijo Jesucristo. Este es el verdadero Dios y la vida eterna',
          correspondence: 'Remite οὗτος al nombre propio inmediatamente anterior en la cláusula (Ἰησοῦ Χριστῷ).',
          syntaxStructure: 'Demostrativo sujeto refiriéndose al término inmediato precedente.',
          morphCompat: 'Exacta: οὗτος es nominativo singular masculino, concordando con Ἰησοῦς Χριστός (o con ὁ ἀληθινός).',
          syntaxCompat: 'Posible por proximidad lineal; además en 1 Jn 1:2 la «vida eterna» estaba con el Padre y se manifestó en el Hijo.',
          semanticCompat: 'Enlaza ambos predicados («verdadero Dios» y «vida eterna») con el Hijo.',
          contextCoherence: 'Adoptada en interpretaciones que subrayan la referencia inmediata a Cristo.',
          pros: ['Regla simple de proximidad inmediata del antecedente.'],
          objections: ['En el mismo versículo el Hijo es llamado «su Hijo» (τοῦ υἱοῦ αὐτοῦ), lo que distingue explícitamente al Hijo respecto de «el que es verdadero».', 'En 2 Jn 7 el mismo autor usa οὗτος refiriéndose a un antecedente anterior más lejano y prominente, no al sustantivo inmediato.'],
          unexplained: ['Cómo sería «su Hijo» el mismo referente que «el que es verdadero» si el versículo dice que el Hijo nos dio entendimiento para conocer al que es verdadero.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Antecedente temático («el que es verdadero» / el Padre)',
          translation: '…y estamos en el que es verdadero, por medio de su Hijo Jesucristo. Este es el Dios verdadero y vida eterna',
          correspondence: 'Remite οὗτος al sujeto central de las tres cláusulas previas: τὸν ἀληθινόν / ἐν τῷ ἀληθινῷ («el que es verdadero», cf. Jn 17:3).',
          syntaxStructure: 'Demostrativo anafórico apuntando al tópico discursivo dominante del versículo.',
          morphCompat: 'Exacta: ὁ ἀληθινός también es singular masculino.',
          syntaxCompat: 'Alta: el adjetivo ἀληθινός («verdadero») aparece tres veces en el v. 20 creando un enlace explícito entre «conocer al verdadero → estar en el verdadero → este es el verdadero Dios».',
          semanticCompat: 'Armoniza estrechamente con Juan 17:3 («que te conozcan a ti, el único Dios verdadero, y a Jesucristo, a quien enviaste»).',
          contextCoherence: 'Presente en TNM y en comentarios que destacan la coherencia con Jn 17:3 y 1 Jn 5:21 («guardaos de los ídolos»).',
          pros: ['Respeta la repetición triple de ἀληθινός en el versículo y su paralelo exacto con Jn 17:3.'],
          objections: ['Exige ver «en su Hijo Jesucristo» como aposición o medio instrumental respecto a «en el que es verdadero».'],
          unexplained: ['En la traducción literal «Este es el verdadero Dios», la frase griega conserva la misma ambigüedad referencial para ambos lectores.']
        })
      ]
    }
  ],
  'nt_rev:3:14': [
    {
      expression: 'ἡ ἀρχὴ τῆς κτίσεως τοῦ θεοῦ',
      translit: 'hē archē tēs ktiseōs tou theou',
      focusTerms: ['ἀρχὴ', 'κτίσεως', 'θεοῦ'],
      simpleIntro: 'El sustantivo ἀρχή (G746) tiene dos sentidos principales en griego: (1) «principio / comienzo» (en un sentido pasivo o partitivo de lo primero creado) y (2) «origen / fuente / gobernante / causa activa» (cf. Col 1:18; Ap 21:6).',
      sourceNote: 'Nestle 1904 (Ap 3:14) + léxico de ἀρχή (G746) + genitivo.',
      evidenceType: EVIDENCE_TYPES.POSSIBILITY,
      alternatives: [
        alt({
          grade: 'A',
          shortLabel: 'Sentido activo («origen / soberano / fuente»)',
          translation: 'el origen / la fuente / el soberano de la creación de Dios',
          correspondence: 'ἀρχή en sentido activo de «fuente originadora» o «autoridad gobernante» (como en Ap 21:6; 22:13 y Lucas 12:11 «autoridades»).',
          syntaxStructure: 'Nominativo articulado + genitivo objetivo («el que da origen a / gobierna sobre la creación»).',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Compatible con el uso de ἀρχή en el propio Apocalipsis (21:6; 22:13) donde Dios y Cristo son llamados «el Principio y el Fin» (ἡ ἀρχὴ καὶ τὸ τέλος).',
          semanticCompat: 'Armoniza con Juan 1:3 y Colosenses 1:16 respecto al papel mediador en la creación.',
          contextCoherence: 'Presente en NVI («el soberano»), NBLA («el origen»), LBLA nota.',
          pros: ['Coincide con los otros títulos con ἀρχή dentro del mismo libro de Apocalipsis (1:8; 21:6; 22:13).'],
          objections: ['En el contexto de Ap 3:14 falta τὸ τέλος («el fin»), y la fórmula ἡ ἀρχὴ τῆς κτίσεως en prosa griega suele sonar a «el comienzo de la creación».'],
          unexplained: ['Si el autor empleó ἀρχή aquí exactamente igual que en Ap 22:13 o en un sentido distinto.']
        }),
        alt({
          grade: 'A',
          shortLabel: 'Sentido literal temporal/partitivo («principio / comienzo»)',
          translation: 'el principio de la creación de Dios',
          correspondence: 'Toma ἀρχή en su sentido básico y más frecuente («comienzo, inicio, primero de una serie»).',
          syntaxStructure: 'Nominativo + genitivo partitivo o de referencia.',
          morphCompat: 'Exacta.',
          syntaxCompat: 'Alta como lectura literal neutra (es el equivalente directo habitual de ἀρχή en griego).',
          semanticCompat: 'Relacionado frecuentemente por comentaristas con Proverbios 8:22 (LXX ἀρχὴν ὁδῶν αὐτοῦ) y Colosenses 1:15 («primogénito de toda creación»).',
          contextCoherence: 'Presente literalmente en RVR1960, LBLA y TNM 1987/2019.',
          pros: ['Es la traducción más literal y directa de las palabras griegas sin añadir interpretación.'],
          objections: ['En español «principio de la creación» conserva la misma ambigüedad que el griego: puede significar «primer ser creado» o «causa que inicia la creación».'],
          unexplained: ['Cómo equilibrar el sentido partitivo con Juan 1:3 («sin él nada fue hecho»).']
        })
      ]
    }
  ]
};

// Alias for Masoretic verse numbering inside WLC
CURATED_EVALUATIONS['lxx_ps:8:6'] = CURATED_EVALUATIONS['lxx_ps:8:5'];
CURATED_EVALUATIONS['lxx_ps:45:7'] = CURATED_EVALUATIONS['lxx_ps:45:6'];
CURATED_EVALUATIONS['lxx_ps:83:19'] = CURATED_EVALUATIONS['lxx_ps:83:18'];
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

    const sharp = constructions.find((c) => c.id === 'gr_granville_sharp');
    if (sharp && results.length < 3) {
      results.push({
        id: `eval_dyn_sharp_${bookId}_${chapterKey}_${verseKey}`,
        expression: sharp.snippet,
        translit: '',
        simpleIntro: 'Un solo artículo precede a dos sustantivos singulares no propios unidos por καί («y»). Conviene comparar si describen a un único referente o a dos aspectos/personas.',
        focusWordIds: sharp.wordIds || [],
        sourceNote: 'Evaluador dinámico de construcción artículo único + καί (TSKS).',
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'Morfología griega (patrón TSKS)',
          summary: 'Construcción de artículo único + sustantivo sg. + καί + sustantivo sg.',
          factors: [sharp.textualEvidence || 'Dos sustantivos singulares bajo un solo artículo']
        }),
        alternatives: [
          alt({
            grade: 'B',
            shortLabel: 'Un solo referente (favorecida por patrón TSKS)',
            translation: 'Ambos términos designan a la misma persona o entidad bajo dos facetas',
            correspondence: 'La ausencia de segundo artículo agrupa ambos sustantivos como unidad.',
            syntaxStructure: 'Artículo + sust. sg. + καί + sust. sg.',
            morphCompat: 'Exacta: ambos términos comparten caso y número singular.',
            syntaxCompat: 'Alta cuando ambos nombres son personales no propios.',
            semanticCompat: 'Confirmar en el contexto que no son términos abstractos impersonales.',
            contextCoherence: 'Contrastable en las 14 versiones paralelas.',
            pros: ['Aplica la regla descriptiva general del artículo único en koiné.'],
            objections: ['Pierde fuerza si intervienen nombres propios adyacentes o términos plurales/abstractos.'],
            unexplained: ['El grado de énfasis en cada título por separado.']
          }),
          alt({
            grade: 'A',
            shortLabel: 'Aspectos distintos o posible separación contextual',
            translation: 'Lectura que distingue ambos elementos si el contexto o modificadores lo sugieren',
            correspondence: 'En algunos contextos el segundo término omite el artículo por brevedad o por ir acompañado de posesivo/nombre propio.',
            syntaxStructure: 'Coordinación bajo artículo inicial compartido.',
            morphCompat: 'Compatible.',
            syntaxCompat: 'Menor peso formal en TSKS clásico, pero evaluable si hay modificadores.',
            semanticCompat: 'Depende del vocabulario del pasaje.',
            contextCoherence: 'Comparar con los versículos inmediatos del mismo capítulo.',
            pros: ['Evita aplicar reglas estadísticas de forma mecánica sin leer el párrafo completo.'],
            objections: ['Debe explicar por qué el autor omitió el segundo artículo.'],
            unexplained: ['La ausencia del segundo artículo que habría despejado toda duda.']
          })
        ]
      });
    }

    const artInf = constructions.find((c) => c.id === 'gr_articular_inf');
    if (artInf && results.length < 3) {
      results.push({
        id: `eval_dyn_artinf_${bookId}_${chapterKey}_${verseKey}`,
        expression: artInf.snippet,
        translit: '',
        simpleIntro: 'Un artículo neutro precede a un infinitivo griego (con o sin preposición). En español no se traduce literalmente «el + verbo», sino como una cláusula de tiempo, causa o propósito.',
        focusWordIds: artInf.wordIds || [],
        sourceNote: 'Evaluador dinámico de infinitivo articular.',
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'Morfología griega (artículo neutro + infinitivo)',
          summary: 'Construcción compacta que equivale a una oración subordinada en español.',
          factors: [artInf.textualEvidence || 'Artículo neutro + infinitivo']
        }),
        alternatives: [
          alt({
            grade: 'C',
            shortLabel: 'Equivalente subordinado natural en español',
            translation: 'al / mientras / para / porque + verbo conjugado',
            correspondence: 'ἐν τῷ = «al / mientras»; εἰς τό / πρὸς τό = «para»; διὰ τό = «porque»; πρὸ τοῦ = «antes de que».',
            syntaxStructure: 'Preposición + artículo neutro + infinitivo (+ sujeto en acusativo si aparece).',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Exacta en koiné y frecuente en LXX (traduciendo בְּ/לְ + infinitivo hebreo).',
            semanticCompat: 'La preposición rectora define normalmente la relación lógica.',
            contextCoherence: 'Contrastable en las versiones paralelas.',
            pros: ['Evita traducciones rígidas y conserva el matiz temporal, causal o final exacto.'],
            objections: ['Ninguna en el plano lingüístico.'],
            unexplained: ['El sujeto de la acción si no aparece en acusativo expreso.']
          })
        ]
      });
    }

    const genAbs = constructions.find((c) => c.id === 'gr_genitive_absolute');
    if (genAbs && results.length < 3) {
      results.push({
        id: `eval_dyn_genabs_${bookId}_${chapterKey}_${verseKey}`,
        expression: genAbs.snippet,
        translit: '',
        simpleIntro: 'Se detecta un posible genitivo absoluto (sustantivo y participio en genitivo sin artículo). Como los participios circunstanciales no llevan conector explícito, el contexto decide el matiz temporal o lógico.',
        focusWordIds: genAbs.wordIds || [],
        sourceNote: 'Evaluador dinámico de genitivo absoluto.',
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'Morfología griega (genitivo + participio)',
          summary: 'Participio anartro en genitivo concordando con nombre/pronombre en genitivo.',
          factors: [genAbs.textualEvidence || 'Par en genitivo']
        }),
        alternatives: [
          alt({
            grade: 'B',
            shortLabel: 'Matiz temporal (el más frecuente)',
            translation: 'mientras / cuando / después de que ocurría esto…',
            correspondence: 'En tiempo presente destaca simultaneidad («mientras»); en aoristo suele indicar anterioridad («después de»).',
            syntaxStructure: 'Cláusula participial de trasfondo en genitivo.',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Alta en narraciones (Evangelios y Hechos).',
            semanticCompat: 'Sitúa la escena de fondo antes o durante el verbo principal.',
            contextCoherence: 'Verificar en las versiones paralelas.',
            pros: ['Es la lectura más común en narrativa griega.'],
            objections: ['En pasajes argumentativos puede expresar causa o concesión.'],
            unexplained: ['Si solo marca tiempo o incluye también una razón lógica.']
          }),
          alt({
            grade: 'A',
            shortLabel: 'Matiz causal o concesivo',
            translation: 'ya que / porque / aunque ocurría esto…',
            correspondence: 'El participio circunstancial admite también lectura causal o concesiva según la relación de ideas.',
            syntaxStructure: 'Cláusula participial adverbial.',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Posible si la escena explica por qué ocurrió la acción principal o un contraste.',
            semanticCompat: 'Depende de la relación lógica entre las dos cláusulas.',
            contextCoherence: 'Confirmar leyendo el versículo previo y el siguiente.',
            pros: ['Recoge los matices lógicos no meramente temporales del participio griego.'],
            objections: ['No debe forzarse si no hay nexo causal claro en el párrafo.'],
            unexplained: ['El grado de intención causal depende del discurso completo.']
          })
        ]
      });
    }

    const circPtcp = constructions.find((c) => c.id === 'gr_circ_participle');
    if (circPtcp && !genAbs && results.length < 3) {
      results.push({
        id: `eval_dyn_ptcp_${bookId}_${chapterKey}_${verseKey}`,
        expression: circPtcp.snippet,
        translit: '',
        simpleIntro: 'Aparece un participio griego sin artículo (circunstancial). Aunque en español suele traducirse con gerundio («-ndo»), en realidad admite varios enlaces lógicos según la relación con el verbo principal.',
        focusWordIds: circPtcp.wordIds || [],
        sourceNote: 'Evaluador dinámico de participios circunstanciales.',
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'Morfología (participio anartro)',
          summary: 'Participio sin artículo modificando la acción de un verbo principal.',
          factors: [circPtcp.textualEvidence || 'Participio anartro']
        }),
        alternatives: [
          alt({
            grade: 'B',
            shortLabel: 'Temporal o modal («al / cuando / -ndo»)',
            translation: 'cuando / mientras / haciendo esto…',
            correspondence: 'Participio presente = acción simultánea; participio aoristo = acción previa o coincidente.',
            syntaxStructure: 'Participio adverbial concordado con un participante de la cláusula.',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Alta como lectura básica en narración e instrucción.',
            semanticCompat: 'Evita gerundios de posterioridad incorrectos en español.',
            contextCoherence: 'Contrastable en las versiones paralelas.',
            pros: ['Mantiene la relación aspectual correcta entre el participio y el verbo principal.'],
            objections: ['Un simple gerundio en español a veces oculta una relación causal o condicional clara.'],
            unexplained: ['Si expresa también medio o motivo además de tiempo.']
          }),
          alt({
            grade: 'A',
            shortLabel: 'Causal, instrumental o condicional («porque / mediante / si»)',
            translation: 'porque / por medio de / si / aunque…',
            correspondence: 'En cartas argumentativas el participio adverbial expresa con frecuencia causa, medio o condición.',
            syntaxStructure: 'Participio circunstancial lógico.',
            morphCompat: 'Exacta.',
            syntaxCompat: 'Posible cuando el verbo principal es una exhortación o conclusión.',
            semanticCompat: 'Aclara el argumento del autor en español natural.',
            contextCoherence: 'Comprobar en el flujo del párrafo.',
            pros: ['Suele producir traducciones más claras en epístolas que un gerundio ambiguo.'],
            objections: ['Exige elegir una sola relación lógica donde el griego dejó varias abiertas.'],
            unexplained: ['El matiz preciso depende del argumento del pasaje.']
          })
        ]
      });
    }

    // Dynamic evaluators for Hebrew (WLC)
    const isHebVerse = words[0]?.corpusSource === 'HEB';
    if (isHebVerse) {
      const nomClause = constructions.find((c) => c.id === 'heb_nominal_clause');
      if (nomClause && results.length < 3) {
        results.push({
          id: `eval_dyn_heb_nom_${bookId}_${chapterKey}_${verseKey}`,
          expression: nomClause.snippet,
          translit: '',
          simpleIntro: 'Se detecta una cláusula nominal hebrea sin verbo copulativo escrito («ser/estar»). En español hay que suplir el verbo y decidir su tiempo (es / era / será) según el contexto del relato o poesía.',
          focusWordIds: nomClause.wordIds || [],
          sourceNote: 'Evaluador dinámico sobre cláusula nominal MACULA WLC.',
          evidence: createEvidenceRecord({
            type: EVIDENCE_TYPES.GROUNDED,
            source: 'MACULA WLC (cláusula sin verbo finito)',
            summary: 'El tiempo del verbo «ser/estar» suplido en español procede del contexto discursivo, no de una palabra separada.',
            factors: [nomClause.textualEvidence || 'Cláusula nominal']
          }),
          alternatives: [
            alt({
              grade: 'C',
              shortLabel: 'Verbo «ser/estar» suplido por contexto',
              translation: 'Sujeto + [es / era / está / será] + predicado',
              correspondence: 'En presente/verdad general se suple «es/está»; dentro de narración pasada suele suplirse «era/estaba».',
              syntaxStructure: 'Yuxtaposición directa de Sujeto y Predicado nominal/preposicional.',
              morphCompat: 'Exacta: en hebreo no falta nada; es la estructura normal.',
              syntaxCompat: 'Exacta.',
              semanticCompat: 'El orden S-P suele identificar o describir; el orden P-S suele enfatizar la cualidad del predicado.',
              contextCoherence: 'Contrastable en las 14 versiones paralelas.',
              pros: ['Evita buscar un verbo hebreo inexistente y aclara por qué algunas biblias varían entre «es» y «era».'],
              objections: ['Ninguna en el plano lingüístico.'],
              unexplained: ['El tiempo exacto depende de los verbos de los versículos vecinos.']
            })
          ]
        });
      }

      const construct = constructions.find((c) => c.id === 'heb_construct_state');
      if (construct && results.length < 3) {
        results.push({
          id: `eval_dyn_heb_const_${bookId}_${chapterKey}_${verseKey}`,
          expression: construct.snippet,
          translit: '',
          simpleIntro: 'Aparecen sustantivos en estado constructo («X de Y»). Como el hebreo usa esta misma estructura para varios vínculos lógicos, conviene evaluar si «de» significa posesión, cualidad, origen o contenido.',
          focusWordIds: construct.wordIds || [],
          sourceNote: 'Evaluador dinámico de cadena constructa hebrea.',
          evidence: createEvidenceRecord({
            type: EVIDENCE_TYPES.POSSIBILITY,
            source: 'Morfología hebrea (estado constructo)',
            summary: 'La cadena constructa expresa dependencia nominal; el contexto precisa la relación semántica.',
            factors: [construct.textualEvidence || 'Estado constructo']
          }),
          alternatives: [
            alt({
              grade: 'B',
              shortLabel: 'Posesión, origen o relación directa («X de Y»)',
              translation: 'X de Y (pertenencia o procedencia)',
              correspondence: 'Enlace genitivo estándar entre término constructo y absoluto.',
              syntaxStructure: 'Cadena constructa (nomen regens + nomen rectum).',
              morphCompat: 'Exacta.',
              syntaxCompat: 'Alta en prosa y títulos.',
              semanticCompat: 'Funciona cuando el segundo término es una persona, autor o lugar.',
              contextCoherence: 'Confirmar con las versiones paralelas.',
              pros: ['Mantiene la correspondencia léxica directa del hebreo.'],
              objections: ['En poesía o sustantivos abstractos, una traducción literal con «de» puede quedar rígida.'],
              unexplained: ['Si el enlace con un sustantivo de acción es subjetivo u objetivo.']
            }),
            alt({
              grade: 'A',
              shortLabel: 'Valor descriptivo o cualitativo («X [adjetivo]»)',
              translation: 'Construcción adjetival o de materia/propósito (p. ej. «monte santo» por «monte de santidad»)',
              correspondence: 'El hebreo tiene pocos adjetivos y usa con frecuencia un sustantivo en constructo + sustantivo abstracto para expresar cualidad.',
              syntaxStructure: 'Genitivo epexegético / atributivo hebreo.',
              morphCompat: 'Exacta.',
              syntaxCompat: 'Frecuente en literatura poética, profética y sapiencial.',
              semanticCompat: 'Produce español más idiomático (p. ej. «espíritu santo / espíritu de santidad»).',
              contextCoherence: 'Frecuente en NVI, DHH y NTV frente a la literalidad de RVR1960/LBLA.',
              pros: ['Explica diferencias estilísticas entre biblias literales y biblias dinámicas.'],
              objections: ['Suaviza la forma constructa original del hebreo.'],
              unexplained: ['El grado de énfasis retórico que pierde el sustantivo abstracto al volverse adjetivo.']
            })
          ]
        });
      }

      const infAbs = constructions.find((c) => c.id === 'heb_inf_abs');
      if (infAbs && results.length < 3) {
        results.push({
          id: `eval_dyn_heb_infabs_${bookId}_${chapterKey}_${verseKey}`,
          expression: infAbs.snippet,
          translit: '',
          simpleIntro: 'Aparece un infinitivo absoluto hebreo. Cuando acompaña a un verbo de la misma raíz, expresa seguridad, intensidad o insistencia y no debe traducirse duplicando literalmente el verbo sin sentido en español.',
          focusWordIds: infAbs.wordIds || [],
          sourceNote: 'Evaluador dinámico de infinitivo absoluto hebreo.',
          evidence: createEvidenceRecord({
            type: EVIDENCE_TYPES.GROUNDED,
            source: 'Morfología hebrea (InfAbs)',
            summary: 'Recurso idiomático de énfasis o certeza en hebreo bíblico.',
            factors: [infAbs.textualEvidence || 'Infinitivo absoluto']
          }),
          alternatives: [
            alt({
              grade: 'C',
              shortLabel: 'Énfasis adverbial idiomático',
              translation: 'ciertamente / sin falta / de seguro + verbo',
              correspondence: 'Vierte el refuerzo morfológico del infinitivo absoluto con un adverbio español natural.',
              syntaxStructure: 'Infinitivo absoluto + verbo finito cognado (o uso autónomo modal).',
              morphCompat: 'Exacta.',
              syntaxCompat: 'Exacta en el idioma hebreo.',
              semanticCompat: 'Comunica con claridad la certeza o intensidad pretendida por el texto.',
              contextCoherence: 'Adoptada en la mayoría de versiones modernas.',
              pros: ['Evita calcos artificiales como «muriendo morirás» y aclara su origen gramatical.'],
              objections: ['Ninguna en el plano lingüístico.'],
              unexplained: ['Si el matiz predominante es certeza absoluta o acción continua/progresiva (cuando va después del verbo).']
            })
          ]
        });
      }

      // Key polysemic Hebrew lemmas (רוּחַ, נֶפֶשׁ, עוֹלָם) when not covered yet
      if (results.length < 3) {
        const polyHeb = words.find((w) => ['H7307', 'H5315', 'H5769'].includes(String(w.strongsId || '').toUpperCase()));
        if (polyHeb) {
          const code = String(polyHeb.strongsId || '').toUpperCase();
          if (code === 'H7307') {
            results.push({
              id: `eval_dyn_heb_ruach_${polyHeb.id}`,
              expression: `${polyHeb.greekForm} («${polyHeb.glossEs}»)`,
              translit: polyHeb.transliteration || 'rûaḥ',
              simpleIntro: 'El sustantivo רוּחַ (H7307) posee un campo semántico amplio («aliento / viento / ánimo / espíritu»). Las versiones en español eligen entre estas opciones según el contexto físico, psicológico o espiritual.',
              focusWordIds: [polyHeb.id],
              sourceNote: 'Evaluador léxico contextual (H7307 רוּחַ).',
              evidence: createEvidenceRecord({
                type: EVIDENCE_TYPES.POSSIBILITY,
                source: 'Strong H7307 + contexto del versículo',
                summary: 'Un mismo término hebreo cubre viento, respiración, disposición mental y espíritu.',
                factors: [`Forma: ${polyHeb.greekForm}`, `Glosa actual: «${polyHeb.glossEs}»`]
              }),
              alternatives: [
                alt({
                  grade: 'B',
                  shortLabel: 'Espíritu / fuerza activa / ánimo',
                  translation: 'espíritu / ánimo / actitud',
                  correspondence: 'Acepción incorpórea o disposicional de רוּחַ.',
                  syntaxStructure: 'Sustantivo femenino singular.',
                  morphCompat: 'Exacta.',
                  syntaxCompat: 'Compatible.',
                  semanticCompat: 'Adecuada cuando el sujeto es Dios o la disposición interior humana.',
                  contextCoherence: 'Contrastable en las versiones paralelas.',
                  pros: ['Recoge el uso teológico y psicológico principal.'],
                  objections: ['Menos literal si el versículo describe aire en movimiento o respiración física.'],
                  unexplained: ['El matiz exacto depende del verbo y los paralelos del versículo.']
                }),
                alt({
                  grade: 'A',
                  shortLabel: 'Viento / aliento físico',
                  translation: 'viento / aliento / soplo',
                  correspondence: 'Acepción física originaria de רוּחַ (aire en movimiento).',
                  syntaxStructure: 'Sustantivo femenino singular.',
                  morphCompat: 'Exacta.',
                  syntaxCompat: 'Compatible.',
                  semanticCompat: 'Adecuada en contextos meteorológicos o de respiración vital (p. ej. Gén 8:1; Ecl 3:19).',
                  contextCoherence: 'Contrastable en las versiones paralelas.',
                  pros: ['Evita espiritualizar un pasaje donde el autor describe viento o aliento literal.'],
                  objections: ['No aplica cuando el contexto habla de pensamiento o espíritu profético.'],
                  unexplained: ['En ciertos pasajes poéticos ambos matices («soplo» y «espíritu») resuenan juntos.']
                })
              ]
            });
          } else if (code === 'H5315') {
            results.push({
              id: `eval_dyn_heb_nephesh_${polyHeb.id}`,
              expression: `${polyHeb.greekForm} («${polyHeb.glossEs}»)`,
              translit: polyHeb.transliteration || 'nepeš',
              simpleIntro: 'El término נֶפֶשׁ (H5315) significa en hebreo bíblico «vida», «ser», «persona» o «deseo/alma» (con sufijo pronominal suele equivaler simplemente a «yo / él mismo»).',
              focusWordIds: [polyHeb.id],
              sourceNote: 'Evaluador léxico contextual (H5315 נֶפֶשׁ).',
              evidence: createEvidenceRecord({
                type: EVIDENCE_TYPES.POSSIBILITY,
                source: 'Strong H5315 + antropología hebrea',
                summary: 'Las versiones alternan entre «alma», «vida», «persona» o pronombre personal según el contexto.',
                factors: [`Forma: ${polyHeb.greekForm}`, `Glosa actual: «${polyHeb.glossEs}»`]
              }),
              alternatives: [
                alt({
                  grade: 'B',
                  shortLabel: 'Vida / persona / ser completo',
                  translation: 'vida / persona / ser / deseo',
                  correspondence: 'Refleja la concepción unitaria hebrea donde נֶפֶשׁ designa al ser vivo entero o su vida/deseo.',
                  syntaxStructure: 'Sustantivo femenino.',
                  morphCompat: 'Exacta.',
                  syntaxCompat: 'Exacta.',
                  semanticCompat: 'Frecuente en traducciones modernas (NVI, DHH, TNM 2019, NBLA) para evitar equívocos filosóficos.',
                  contextCoherence: 'Confirmar en las versiones paralelas.',
                  pros: ['Aclara con naturalidad usos donde נֶפֶשׁ puede morir, comer o equivaler a «mí mismo».'],
                  objections: ['Pierde en español la etiqueta tradicional uniforme «alma» para rastrear el término.'],
                  unexplained: ['Qué aspecto concreto (vida física, emoción o persona entera) destaca el versículo.']
                }),
                alt({
                  grade: 'A',
                  shortLabel: 'Traducción concordante tradicional («alma»)',
                  translation: 'alma',
                  correspondence: 'Mantiene un único equivalente español uniforme en toda la Biblia.',
                  syntaxStructure: 'Sustantivo femenino.',
                  morphCompat: 'Exacta.',
                  syntaxCompat: 'Exacta.',
                  semanticCompat: 'Presente en RVR1960, LBLA y TNM 1987.',
                  contextCoherence: 'Confirmar en las versiones paralelas.',
                  pros: ['Permite notar cada aparición del mismo término hebreo en español.'],
                  objections: ['En español actual «alma» suele entenderse como parte inmaterial separada, lo que no coincide con muchos contextos de נֶפֶשׁ.'],
                  unexplained: ['La diferencia entre sus usos físicos (garganta/vida/cadáver) y afectivos.']
                })
              ]
            });
          } else if (code === 'H5769') {
            results.push({
              id: `eval_dyn_heb_olam_${polyHeb.id}`,
              expression: `${polyHeb.greekForm} («${polyHeb.glossEs}»)`,
              translit: polyHeb.transliteration || '‘ōlām',
              simpleIntro: 'El sustantivo עוֹלָם (H5769) designa un tiempo cuyo límite queda oculto o indefinido: puede referirse al pasado remoto («desde la antigüedad»), duración de por vida o futuro sin fin («para siempre / eternidad»).',
              focusWordIds: [polyHeb.id],
              sourceNote: 'Evaluador léxico contextual (H5769 עוֹלָם).',
              evidence: createEvidenceRecord({
                type: EVIDENCE_TYPES.POSSIBILITY,
                source: 'Strong H5769 + preposición acompañante',
                summary: 'El horizonte temporal de עוֹלָם depende de la preposición (מֵעוֹלָם / לְעוֹלָם) y de la naturaleza del sujeto.',
                factors: [`Forma: ${polyHeb.greekForm}`, `Glosa actual: «${polyHeb.glossEs}»`]
              }),
              alternatives: [
                alt({
                  grade: 'A',
                  shortLabel: 'Tiempo indefinido / duración continua',
                  translation: 'para siempre / por tiempo indefinido / de largo tiempo',
                  correspondence: 'Abarca tanto permanencia sin fin como duración prolongada hasta el término natural de la institución o vida (cf. Éx 21:6; 1 Sa 1:22).',
                  syntaxStructure: 'Frase preposicional o cadena constructa con עוֹלָם.',
                  morphCompat: 'Exacta.',
                  syntaxCompat: 'Exacta.',
                  semanticCompat: 'El sujeto (Dios vs siervo humano vs estatuto) determina si el límite es absoluto o relativo a una era.',
                  contextCoherence: 'Contrastable en las versiones paralelas.',
                  pros: ['Explica por qué el mismo término se aplica tanto a Dios eterno como a un siervo «para siempre» durante toda su vida.'],
                  objections: ['Ninguna en el plano filológico; solo debe evitarse minimizar pasajes sobre Dios donde sí expresa eternidad real.'],
                  unexplained: ['La duración exacta cuando la institución histórica aludida tuvo un cierre posterior.']
                })
              ]
            });
          }
        }
      }
    }
  }

  void wordMap;
  return results;
}
