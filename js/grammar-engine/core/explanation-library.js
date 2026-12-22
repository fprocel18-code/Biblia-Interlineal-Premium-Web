/**
 * Biblioteca Maestra de Explicaciones Lingüísticas (276 entradas).
 * Griego koiné y hebreo bíblico — 100 % local, sin IA externa ni APIs.
 *
 * Estructura extensible: cada entrada conserva categoría, idioma, etiquetas
 * de construcción, nivel de profundidad sugerido (1=breve, 2=detallada,
 * 3=contextual), variables dinámicas y párrafos originales verbatim.
 */

export const MASTER_EXPLANATION_ENTRIES = [
  {
    "id": 1,
    "part": "I",
    "partTitle": "EXPLICACIONES GENERALES DEL ANÁLISIS LINGÜÍSTICO",
    "section": null,
    "title": "¿Qué significa analizar gramaticalmente una palabra?",
    "paragraphs": [
      "El análisis gramatical permite identificar las características lingüísticas de una palabra dentro de su idioma original. No se limita a proporcionar una traducción, sino que examina su forma, su categoría gramatical, su relación con otras palabras y la función que desempeña dentro de la oración.",
      "Una palabra puede tener varias posibilidades de traducción dependiendo de su forma y de su contexto. Por eso, para determinar su significado dentro de un pasaje, es necesario examinar conjuntamente la morfología, la sintaxis y la semántica.",
      "La traducción de una palabra aislada no siempre representa todo lo que esa palabra comunica dentro de una construcción."
    ],
    "placeholders": [],
    "category": "general",
    "language": "both",
    "level": 1,
    "tags": [
      "intro"
    ]
  },
  {
    "id": 2,
    "part": "I",
    "partTitle": "EXPLICACIONES GENERALES DEL ANÁLISIS LINGÜÍSTICO",
    "section": null,
    "title": "La diferencia entre morfología, sintaxis y semántica",
    "paragraphs": [
      "El análisis morfológico estudia la estructura y las características gramaticales de las palabras. Permite reconocer, por ejemplo, si una forma es un sustantivo, un verbo, un adjetivo o un participio, así como sus características de género, número, caso, tiempo, modo, voz y persona, cuando correspondan.",
      "El análisis sintáctico estudia cómo se relacionan las palabras entre sí. Determina qué elementos funcionan como sujeto, predicado, complemento, modificador, atributo o parte de una construcción gramatical más amplia.",
      "El análisis semántico estudia el significado que adquieren las palabras y las construcciones dentro de un contexto determinado.",
      "Estas tres dimensiones están relacionadas, pero no son equivalentes. Una forma morfológica puede admitir varias funciones sintácticas y una misma construcción puede adquirir diferentes matices semánticos dependiendo del contexto."
    ],
    "placeholders": [],
    "category": "general",
    "language": "both",
    "level": 1,
    "tags": [
      "intro"
    ]
  },
  {
    "id": 3,
    "part": "I",
    "partTitle": "EXPLICACIONES GENERALES DEL ANÁLISIS LINGÜÍSTICO",
    "section": null,
    "title": "Por qué una traducción no puede determinarse mediante una palabra aislada",
    "paragraphs": [
      "Las palabras no funcionan de manera independiente dentro del discurso. Su significado puede estar condicionado por la construcción en la que aparecen, por las palabras que las acompañan, por el verbo que las gobierna y por el desarrollo del argumento.",
      "Por esta razón, una traducción adecuada debe considerar tanto las características propias de la palabra como su función dentro de la expresión completa.",
      "Cuando una palabra admite varias traducciones, no debe seleccionarse automáticamente la primera acepción del diccionario. Deben examinarse las posibilidades que resultan compatibles con la construcción y el contexto."
    ],
    "placeholders": [],
    "category": "general",
    "language": "both",
    "level": 3,
    "tags": [
      "intro"
    ]
  },
  {
    "id": 4,
    "part": "I",
    "partTitle": "EXPLICACIONES GENERALES DEL ANÁLISIS LINGÜÍSTICO",
    "section": null,
    "title": "Diferencia entre posibilidad gramatical y probabilidad contextual",
    "paragraphs": [
      "Una interpretación puede ser gramaticalmente posible sin ser necesariamente la más adecuada para un pasaje concreto.",
      "La posibilidad gramatical indica que una interpretación no contradice la estructura del idioma.",
      "La preferencia contextual indica que una interpretación explica mejor el uso de la construcción dentro del pasaje examinado.",
      "Por tanto, el análisis debe evitar presentar todas las posibilidades gramaticales como si tuvieran la misma fuerza interpretativa."
    ],
    "placeholders": [],
    "category": "general",
    "language": "both",
    "level": 3,
    "tags": [
      "intro"
    ]
  },
  {
    "id": 5,
    "part": "I",
    "partTitle": "EXPLICACIONES GENERALES DEL ANÁLISIS LINGÜÍSTICO",
    "section": null,
    "title": "Cómo debe entenderse el resultado del análisis",
    "paragraphs": [
      "El resultado representa una evaluación lingüística de las interpretaciones examinadas. No debe confundirse con una demostración absoluta de que una traducción es la única posible.",
      "Cuando los datos permiten una conclusión clara, la aplicación debe explicarla directamente. Cuando existen alternativas razonables, debe mostrar las diferencias entre ellas y señalar qué elementos favorecen cada interpretación.",
      "La incertidumbre debe expresarse de manera transparente, sin convertir una valoración interna del motor en una certeza lingüística que los datos no justifican."
    ],
    "placeholders": [],
    "category": "general",
    "language": "both",
    "level": 3,
    "tags": [
      "intro"
    ]
  },
  {
    "id": 6,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Función de los sustantivos",
    "paragraphs": [
      "El sustantivo identifica personas, objetos, lugares, conceptos, cualidades o realidades abstractas. Dentro de una oración puede desempeñar diferentes funciones dependiendo de su caso y de su relación con los demás elementos.",
      "El reconocimiento de un sustantivo no determina por sí solo su función sintáctica. Para establecerla es necesario examinar el verbo, los modificadores, los artículos y los demás elementos que intervienen en la construcción."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "noun"
    ]
  },
  {
    "id": 7,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Género gramatical",
    "paragraphs": [
      "El género gramatical permite clasificar los sustantivos y los elementos que concuerdan con ellos como masculinos, femeninos o neutros.",
      "En griego koiné, el género gramatical no siempre corresponde al sexo biológico ni determina por sí mismo la naturaleza de una persona o entidad.",
      "Un sustantivo neutro puede referirse a una persona, una realidad abstracta, un objeto o un conjunto de elementos, dependiendo de su significado léxico y del contexto.",
      "La concordancia de género ayuda a identificar las relaciones entre palabras, especialmente entre sustantivos, artículos, adjetivos y participios."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "gender"
    ]
  },
  {
    "id": 8,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Número gramatical",
    "paragraphs": [
      "El número indica si una forma se presenta como singular, plural o, en determinados paradigmas, dual en la historia de la lengua.",
      "El singular identifica normalmente una unidad, mientras que el plural presenta una pluralidad.",
      "Sin embargo, el número gramatical no siempre coincide con el número de entidades que una expresión representa en sentido discursivo. Los sustantivos colectivos, las expresiones genéricas y determinadas construcciones pueden requerir una interpretación contextual."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "number"
    ]
  },
  {
    "id": 9,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Caso nominativo",
    "paragraphs": [
      "El nominativo se utiliza frecuentemente para identificar el sujeto de una oración, pero no debe definirse exclusivamente como el caso del sujeto.",
      "También puede aparecer en construcciones de predicado nominal, aposición y otras estructuras particulares.",
      "Para identificar su función debe examinarse la relación del sustantivo con el verbo y con los demás elementos de la oración.",
      "Cuando un sustantivo nominativo aparece junto a un verbo copulativo, puede funcionar como atributo o predicado nominal, dependiendo de la estructura."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "case:nominativo"
    ]
  },
  {
    "id": 10,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Caso genitivo",
    "paragraphs": [
      "El genitivo expresa diversas relaciones semánticas y sintácticas. Puede indicar posesión, pertenencia, origen, relación, separación, descripción, contenido, comparación y otras conexiones.",
      "La traducción mediante la preposición «de» puede ser adecuada en numerosos casos, pero no explica por sí sola la relación expresada.",
      "Para determinar su función debe examinarse si depende de un sustantivo, un adjetivo, un verbo o una preposición.",
      "Cuando depende de un sustantivo, puede establecer una relación posesiva, descriptiva, objetiva, subjetiva o de otra naturaleza.",
      "Cuando depende de una preposición, su interpretación debe considerar el significado de la preposición y la construcción completa."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "case:genitivo"
    ]
  },
  {
    "id": 11,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Caso dativo",
    "paragraphs": [
      "El dativo griego puede expresar distintas relaciones, entre ellas destinatario, receptor, instrumento, medio, ubicación, interés, referencia y otras funciones.",
      "No debe traducirse automáticamente como «a», «para» o «con».",
      "Para interpretar correctamente un dativo es necesario considerar el significado del sustantivo, el verbo o preposición que lo rige, su posición sintáctica y el contexto.",
      "Cuando el dativo expresa un instrumento o medio, identifica aquello mediante lo cual se realiza una acción.",
      "Cuando expresa destinatario, identifica a quién se dirige o beneficia una acción.",
      "Cuando expresa ubicación, señala el ámbito o lugar en el que se desarrolla una situación.",
      "Estas funciones no deben tratarse como equivalentes."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "case:dativo"
    ]
  },
  {
    "id": 12,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Caso acusativo",
    "paragraphs": [
      "El acusativo aparece frecuentemente como objeto directo, aunque también puede expresar extensión temporal, extensión espacial, dirección, relación y otras funciones.",
      "Su identificación no debe limitarse a la traducción «a» o a la categoría de complemento directo.",
      "Debe examinarse el verbo que lo acompaña, la naturaleza semántica del sustantivo y la construcción completa.",
      "Un acusativo de extensión puede indicar cuánto dura una acción o hasta dónde se extiende una realidad.",
      "Un acusativo de relación puede delimitar el aspecto respecto del cual se realiza una afirmación."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "case:acusativo"
    ]
  },
  {
    "id": 13,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "A. Sustantivos",
    "title": "Caso vocativo",
    "paragraphs": [
      "El vocativo se utiliza para dirigirse directamente a una persona o entidad.",
      "Su función es apelativa y debe distinguirse de la función de sujeto.",
      "Cuando aparece dentro de un discurso, puede señalar el destinatario de una exhortación, pregunta, saludo o declaración."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "case:vocativo"
    ]
  },
  {
    "id": 14,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "B. Artículos",
    "title": "Función del artículo griego",
    "paragraphs": [
      "El artículo griego no equivale siempre al artículo definido español. Su función es más amplia y puede intervenir en la identificación, determinación, referencia y sustantivación de expresiones.",
      "Su presencia o ausencia debe examinarse dentro de la construcción completa.",
      "La existencia de un artículo no significa automáticamente que el sustantivo tenga un referente único o conocido para todos los participantes del discurso.",
      "La ausencia de artículo tampoco convierte automáticamente un sustantivo en indefinido."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "article"
    ]
  },
  {
    "id": 15,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "B. Artículos",
    "title": "Sustantivo con artículo",
    "paragraphs": [
      "Cuando un sustantivo aparece acompañado de artículo, el artículo puede contribuir a identificar la expresión como definida o determinada dentro del discurso.",
      "Sin embargo, la definitud debe examinarse considerando la construcción, el contexto y las características semánticas del sustantivo."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "article:present"
    ]
  },
  {
    "id": 16,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "B. Artículos",
    "title": "Sustantivo sin artículo",
    "paragraphs": [
      "La ausencia de artículo puede aparecer en construcciones indefinidas, cualitativas, predicativas, nombres propios, expresiones preposicionales y otros entornos gramaticales.",
      "Por tanto, no debe aplicarse una regla automática según la cual todo sustantivo sin artículo deba traducirse con «un», «una» o «unos».",
      "Tampoco debe suponerse que todo sustantivo sin artículo es cualitativo.",
      "La interpretación depende de la estructura sintáctica y del contexto."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "article:absent",
      "anarthrous"
    ]
  },
  {
    "id": 17,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "B. Artículos",
    "title": "Artículo con función sustantivadora",
    "paragraphs": [
      "El artículo puede convertir una palabra o una expresión en una unidad con función nominal.",
      "Cuando acompaña a un adjetivo, participio, infinitivo u otra expresión, puede permitir que toda la construcción desempeñe una función propia de un sustantivo.",
      "La aplicación debe identificar qué elemento está siendo sustantivado y qué función desempeña el conjunto."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "article:substantivizer"
    ]
  },
  {
    "id": 18,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "B. Artículos",
    "title": "Concordancia del artículo",
    "paragraphs": [
      "El artículo concuerda normalmente con el sustantivo al que determina en género, número y caso.",
      "Esta concordancia constituye una herramienta importante para reconocer relaciones sintácticas, especialmente cuando existen varias palabras próximas.",
      "No obstante, la proximidad por sí sola no demuestra que un artículo determine al sustantivo más cercano. La concordancia y la estructura deben evaluarse conjuntamente."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "article:agreement"
    ]
  },
  {
    "id": 19,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "C. Adjetivos",
    "title": "Función del adjetivo",
    "paragraphs": [
      "El adjetivo aporta información descriptiva, clasificatoria o identificadora sobre un sustantivo.",
      "Puede aparecer en posición atributiva o predicativa y también puede sustantivarse mediante el artículo u otros recursos de la lengua.",
      "Su significado debe interpretarse de acuerdo con el sustantivo que modifica y con la función que desempeña dentro de la oración."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "adjective"
    ]
  },
  {
    "id": 20,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "C. Adjetivos",
    "title": "Posición atributiva",
    "paragraphs": [
      "En posición atributiva, el adjetivo caracteriza directamente al sustantivo.",
      "El adjetivo forma parte de la expresión nominal y contribuye a especificar o describir al referente.",
      "Para identificar esta función deben examinarse la presencia del artículo, la concordancia y la disposición de los elementos."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "adjective:attributive"
    ]
  },
  {
    "id": 21,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "C. Adjetivos",
    "title": "Posición predicativa",
    "paragraphs": [
      "En posición predicativa, el adjetivo atribuye una característica al referente sin integrarse necesariamente en la misma estructura atributiva.",
      "Puede funcionar como predicado nominal o como complemento predicativo.",
      "La posición predicativa no implica automáticamente indefinitud ni ausencia de artículo."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "adjective:predicative"
    ]
  },
  {
    "id": 22,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "C. Adjetivos",
    "title": "Adjetivo sustantivado",
    "paragraphs": [
      "Un adjetivo puede funcionar como sustantivo cuando la construcción permite interpretar la cualidad como una entidad, persona, grupo o concepto.",
      "La aplicación debe distinguir entre un adjetivo que modifica a un sustantivo expreso y un adjetivo que funciona como núcleo de una expresión nominal."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "adjective:substantivized"
    ]
  },
  {
    "id": 23,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "D. Pronombres",
    "title": "Función de los pronombres",
    "paragraphs": [
      "Los pronombres permiten identificar, recuperar, señalar o sustituir referentes dentro del discurso.",
      "Su interpretación depende de su forma gramatical y de la relación que mantienen con los participantes y elementos mencionados anteriormente.",
      "No debe asignarse un referente exclusivamente por proximidad. La continuidad temática, la concordancia, la estructura y el sentido del discurso también deben considerarse."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "pronoun"
    ]
  },
  {
    "id": 24,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "D. Pronombres",
    "title": "Pronombres personales",
    "paragraphs": [
      "Los pronombres personales identifican participantes del discurso.",
      "Pueden funcionar como sujeto, complemento, objeto de preposición u otros constituyentes.",
      "En griego, la flexión verbal puede expresar la persona y el número del sujeto, por lo que un pronombre explícito puede cumplir una función enfática, contrastiva o discursiva, aunque no siempre."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "pronoun:personal"
    ]
  },
  {
    "id": 25,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "D. Pronombres",
    "title": "Pronombres demostrativos",
    "paragraphs": [
      "Los demostrativos señalan o identifican referentes dentro de una situación discursiva.",
      "Pueden recuperar elementos anteriores, introducir referentes o establecer contrastes.",
      "Su interpretación debe considerar el contexto y no limitarse a las equivalencias «este», «ese» o «aquel»."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "pronoun:demonstrative"
    ]
  },
  {
    "id": 26,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "D. Pronombres",
    "title": "Pronombres relativos",
    "paragraphs": [
      "Los pronombres relativos introducen construcciones subordinadas que aportan información acerca de un referente.",
      "Su caso depende de su función dentro de la cláusula relativa, no necesariamente de la función que desempeña el antecedente en la oración principal.",
      "La concordancia de género y número suele relacionarlos con su antecedente, mientras que el caso refleja su función sintáctica interna."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "pronoun:relative",
      "clause:relative"
    ]
  },
  {
    "id": 27,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "D. Pronombres",
    "title": "Pronombres interrogativos e indefinidos",
    "paragraphs": [
      "Los interrogativos solicitan identificar información desconocida.",
      "Los indefinidos hacen referencia a personas, objetos o cantidades sin identificarlos de manera específica.",
      "Debe distinguirse cuidadosamente la forma interrogativa, la relativa y la indefinida cuando sus paradigmas presentan similitudes."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "pronoun:interrogative_indefinite"
    ]
  },
  {
    "id": 28,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Identificación del verbo",
    "paragraphs": [
      "El verbo constituye un elemento central en la organización de la oración. Puede expresar acción, estado, acontecimiento, proceso, relación o situación.",
      "Su análisis debe considerar el lema, la forma conjugada, el tiempo, el aspecto, el modo, la voz, la persona y el número.",
      "La traducción de un verbo no debe derivarse exclusivamente de su forma morfológica. También debe considerar su significado léxico y los complementos que admite."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "verb"
    ]
  },
  {
    "id": 29,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Tiempo verbal y aspecto",
    "paragraphs": [
      "En griego koiné, las formas verbales codifican información temporal y aspectual, pero no debe suponerse que cada tiempo corresponde de manera rígida a un momento cronológico.",
      "El presente suele asociarse con una presentación imperfectiva de la situación, aunque su valor depende del contexto.",
      "El aoristo presenta normalmente la situación desde una perspectiva global o perfectiva, sin describir internamente su desarrollo.",
      "El perfecto suele presentar un estado resultante o una situación con relevancia presente, aunque su interpretación concreta depende del verbo y del contexto.",
      "El pluscuamperfecto puede presentar una situación anterior desde un punto de referencia pasado.",
      "El futuro presenta una situación posterior desde la perspectiva del discurso.",
      "Estas explicaciones describen tendencias generales y no sustituyen el análisis contextual."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "verb:tense_aspect"
    ]
  },
  {
    "id": 30,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Presente de indicativo",
    "paragraphs": [
      "El presente de indicativo suele presentar una situación desde una perspectiva imperfectiva.",
      "Puede describir una acción en desarrollo, una situación habitual, una afirmación general, un estado o una situación vigente.",
      "No debe traducirse automáticamente como una acción que ocurre exactamente en el instante en que habla el autor.",
      "Su valor temporal y aspectual debe determinarse mediante el contexto."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "tense:presente",
      "mood:indicativo"
    ]
  },
  {
    "id": 31,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Aoristo",
    "paragraphs": [
      "El aoristo presenta normalmente la situación de manera global, sin enfocar necesariamente sus fases internas.",
      "No debe identificarse automáticamente con una acción puntual, instantánea o realizada una sola vez.",
      "Puede aparecer en relatos, declaraciones, afirmaciones generales y otros contextos.",
      "La interpretación de su referencia temporal depende del modo verbal, la construcción y el contexto discursivo."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "tense:aoristo"
    ]
  },
  {
    "id": 32,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Imperfecto",
    "paragraphs": [
      "El imperfecto presenta generalmente una situación pasada desde una perspectiva imperfectiva.",
      "Puede describir acciones en desarrollo, hábitos, situaciones repetidas o estados dentro de un marco pasado.",
      "La interpretación concreta depende del verbo y de la estructura narrativa."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "tense:imperfecto"
    ]
  },
  {
    "id": 33,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Perfecto",
    "paragraphs": [
      "El perfecto presenta una situación desde una perspectiva que puede destacar el estado resultante o la relevancia de un acontecimiento anterior.",
      "No debe reducirse automáticamente a la fórmula «ocurrió en el pasado y sus efectos continúan».",
      "La relación entre acontecimiento, resultado y estado debe determinarse considerando el verbo, la construcción y el uso contextual."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "tense:perfecto"
    ]
  },
  {
    "id": 34,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Modo indicativo",
    "paragraphs": [
      "El indicativo presenta normalmente una afirmación, pregunta o declaración dentro del discurso.",
      "Su empleo no garantiza por sí solo que una proposición sea verdadera en sentido filosófico o que el hablante esté describiendo un acontecimiento verificable.",
      "Debe distinguirse el modo gramatical de la valoración de verdad de la proposición."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "mood:indicativo"
    ]
  },
  {
    "id": 35,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Modo subjuntivo",
    "paragraphs": [
      "El subjuntivo aparece en construcciones que pueden expresar finalidad, eventualidad, expectativa, exhortación y otras relaciones.",
      "Su interpretación depende de los elementos que lo introducen y de la estructura de la cláusula.",
      "No debe traducirse automáticamente como una posibilidad incierta."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "mood:subjuntivo"
    ]
  },
  {
    "id": 36,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Modo optativo",
    "paragraphs": [
      "El optativo puede expresar deseo, potencialidad, posibilidad o determinadas relaciones subordinadas.",
      "Su valor debe identificarse dentro de la construcción específica."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "mood:optativo"
    ]
  },
  {
    "id": 37,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Modo imperativo",
    "paragraphs": [
      "El imperativo expresa una orden, exhortación, instrucción o mandato, según el contexto.",
      "La fuerza comunicativa de una forma imperativa no depende exclusivamente de su morfología. También puede verse influida por la relación entre los participantes, el discurso y el contexto."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "mood:imperativo"
    ]
  },
  {
    "id": 38,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Voz activa",
    "paragraphs": [
      "La voz activa presenta normalmente al sujeto como participante que realiza, inicia o produce la situación expresada por el verbo.",
      "Sin embargo, la relación semántica entre el sujeto y la acción depende del significado léxico del verbo."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "voice:activa"
    ]
  },
  {
    "id": 39,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Voz media",
    "paragraphs": [
      "La voz media presenta una relación particular entre el sujeto y la situación expresada por el verbo.",
      "Puede reflejar participación especial del sujeto, afectación, interés, implicación o construcciones lexicalizadas.",
      "No debe traducirse automáticamente como «a sí mismo».",
      "Tampoco debe interpretarse siempre como una acción reflexiva.",
      "Es necesario examinar el verbo, su paradigma, sus usos documentados y el contexto."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "voice:media"
    ]
  },
  {
    "id": 40,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Voz pasiva",
    "paragraphs": [
      "La voz pasiva presenta normalmente al sujeto como participante afectado por la situación verbal.",
      "El agente puede estar expresado, omitido o ser irrelevante para el propósito discursivo.",
      "Debe distinguirse la pasividad gramatical de la mera presencia de un sujeto que recibe una acción."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "voice:pasiva"
    ]
  },
  {
    "id": 41,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Formas medias y pasivas coincidentes",
    "paragraphs": [
      "En determinados tiempos y formas del griego, la morfología media y pasiva coincide.",
      "Cuando esto sucede, la forma aislada no permite distinguir completamente entre ambas interpretaciones.",
      "La aplicación debe utilizar el significado léxico del verbo, sus construcciones documentadas y el contexto para evaluar cuál interpretación resulta más adecuada.",
      "No debe presentar dos análisis como igualmente probables simplemente porque comparten una misma terminación morfológica."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "voice:mp_syncretism"
    ]
  },
  {
    "id": 42,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Persona y número verbal",
    "paragraphs": [
      "La persona indica la relación del sujeto con los participantes del discurso.",
      "La primera persona se relaciona con el hablante, la segunda con el destinatario y la tercera con otro participante o referente.",
      "El número identifica si el sujeto gramatical se presenta como singular o plural.",
      "La concordancia verbal debe examinarse con atención, especialmente cuando existen sujetos coordinados, sustantivos neutros plurales o construcciones especiales."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "verb:agreement"
    ]
  },
  {
    "id": 43,
    "part": "II",
    "partTitle": "EXPLICACIONES DE MORFOLOGÍA DEL GRIEGO KOINÉ",
    "section": "E. Verbos",
    "title": "Concordancia de neutros plurales con verbo singular",
    "paragraphs": [
      "En griego, un sujeto neutro plural puede aparecer con un verbo en singular.",
      "Este fenómeno constituye una característica gramatical reconocida y no debe tratarse automáticamente como un error de concordancia.",
      "Cuando aparezca esta estructura, la aplicación debe identificar el sujeto neutro plural y explicar que el verbo singular es compatible con el uso griego.",
      "No debe convertir automáticamente el sujeto en singular en su traducción ni ignorar la pluralidad de sus componentes."
    ],
    "placeholders": [],
    "category": "morphology",
    "language": "greek",
    "level": 2,
    "tags": [
      "neuter_plural_singular_verb"
    ]
  },
  {
    "id": 44,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Qué es un participio",
    "paragraphs": [
      "El participio es una forma verbal que combina características verbales y adjetivales.",
      "Como forma verbal, puede conservar información de aspecto, voz y relación con los complementos del verbo.",
      "Como forma adjetival, presenta concordancia de género, número y caso, y puede modificar un sustantivo o funcionar como parte de una expresión nominal.",
      "Por tanto, un participio no debe analizarse como si fuera simplemente un verbo conjugado ni como si fuera siempre un adjetivo."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle"
    ]
  },
  {
    "id": 45,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio atributivo",
    "paragraphs": [
      "El participio atributivo caracteriza o identifica a un sustantivo.",
      "Su función consiste en añadir información acerca del referente nominal.",
      "La relación se establece mediante concordancia y estructura sintáctica."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:attributive"
    ]
  },
  {
    "id": 46,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio sustantivado",
    "paragraphs": [
      "El participio sustantivado funciona como núcleo de una expresión nominal.",
      "Puede referirse a una persona, grupo, entidad o realidad identificada mediante la acción o estado que expresa el verbo.",
      "Cuando aparece con artículo, la construcción puede identificar una expresión nominal completa."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:substantivized"
    ]
  },
  {
    "id": 47,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio circunstancial",
    "paragraphs": [
      "El participio circunstancial añade información acerca de las circunstancias en que se desarrolla la acción principal.",
      "Puede expresar relaciones temporales, causales, condicionales, concesivas, instrumentales o de otra naturaleza.",
      "La forma morfológica no siempre permite identificar de manera exclusiva la relación circunstancial.",
      "Por eso, la aplicación debe evaluar la conexión lógica entre el participio y el verbo principal."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:circumstantial"
    ]
  },
  {
    "id": 48,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio temporal",
    "paragraphs": [
      "Un participio puede expresar una relación temporal con el verbo principal.",
      "Puede presentar una situación anterior, simultánea o, en determinados contextos, posterior.",
      "La relación temporal debe examinarse considerando el aspecto del participio, el verbo principal y la secuencia discursiva."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:temporal"
    ]
  },
  {
    "id": 49,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio causal",
    "paragraphs": [
      "Un participio puede presentar la razón o causa por la cual se produce la situación principal.",
      "Esta interpretación debe estar respaldada por una relación lógica y contextual entre las dos situaciones.",
      "No basta con que el participio describa una acción anterior para clasificarlo automáticamente como causal."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:causal"
    ]
  },
  {
    "id": 50,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio concesivo",
    "paragraphs": [
      "Un participio puede presentar una circunstancia que contrasta con la situación principal.",
      "La interpretación concesiva suele estar favorecida por el contexto, las relaciones discursivas o determinadas partículas.",
      "No debe atribuirse una relación concesiva sin evidencia suficiente."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:concessive"
    ]
  },
  {
    "id": 51,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio instrumental",
    "paragraphs": [
      "Un participio puede presentar el medio mediante el cual se realiza la acción principal.",
      "Para identificar esta función debe examinarse si la situación descrita por el participio constituye el procedimiento o medio de realización de la acción principal."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:instrumental"
    ]
  },
  {
    "id": 52,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Participio complementario",
    "paragraphs": [
      "Determinados verbos pueden acompañarse de participios que completan o especifican su significado.",
      "En estos casos, el participio mantiene una relación estrecha con el verbo rector.",
      "La aplicación debe distinguirlo de un participio circunstancial independiente."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:complementary"
    ]
  },
  {
    "id": 53,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Relación temporal del participio",
    "paragraphs": [
      "El aspecto del participio no debe confundirse mecánicamente con el tiempo cronológico de la acción.",
      "El participio presente suele presentar una perspectiva imperfectiva.",
      "El participio aoristo suele presentar una perspectiva perfectiva.",
      "El participio perfecto puede destacar un estado resultante.",
      "La relación temporal real con el verbo principal debe determinarse mediante la construcción completa."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:aspect"
    ]
  },
  {
    "id": 54,
    "part": "III",
    "partTitle": "PARTICIPIOS GRIEGOS",
    "section": null,
    "title": "Concordancia del participio",
    "paragraphs": [
      "El participio atributivo o sustantivado presenta concordancia de género, número y caso con el elemento nominal correspondiente.",
      "Esta concordancia ayuda a identificar su referente y su función.",
      "Sin embargo, cuando existen varios posibles antecedentes, debe examinarse la estructura sintáctica y no utilizar únicamente la proximidad."
    ],
    "placeholders": [],
    "category": "participle",
    "language": "greek",
    "level": 2,
    "tags": [
      "participle:agreement"
    ]
  },
  {
    "id": 55,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Qué es el infinitivo",
    "paragraphs": [
      "El infinitivo es una forma verbal no personal que puede desempeñar diferentes funciones sintácticas.",
      "Puede completar el significado de otro verbo, expresar finalidad, consecuencia, contenido, propósito o formar parte de construcciones nominales.",
      "Aunque no presenta flexión personal como un verbo finito, conserva características verbales como el aspecto y la posibilidad de llevar complementos."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive"
    ]
  },
  {
    "id": 56,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Infinitivo articular",
    "paragraphs": [
      "El infinitivo puede aparecer acompañado de un artículo neutro que lo convierte en una expresión nominal.",
      "La construcción permite que una forma verbal desempeñe funciones propias de un sintagma nominal.",
      "Su interpretación depende de la preposición que lo acompaña, su relación con el verbo principal y el contexto."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:articular"
    ]
  },
  {
    "id": 57,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Construcción εἰς τὸ + infinitivo",
    "paragraphs": [
      "La construcción εἰς τὸ seguida de infinitivo puede expresar finalidad, resultado u otras relaciones dependiendo del contexto.",
      "Cuando comunica finalidad, presenta el propósito hacia el cual se dirige una acción.",
      "Cuando comunica consecuencia, presenta el resultado que se produce o deriva de una situación.",
      "No debe interpretarse automáticamente como final ni como consecutiva.",
      "La aplicación debe comparar ambas posibilidades y explicar cuál está mejor respaldada por la relación lógica entre las cláusulas."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:eis_to"
    ]
  },
  {
    "id": 58,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Infinitivo final",
    "paragraphs": [
      "Un infinitivo puede expresar el propósito de una acción.",
      "En esta interpretación, responde a la pregunta de para qué se realiza la situación principal.",
      "Debe existir una relación de finalidad coherente entre la acción principal y la situación expresada por el infinitivo."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:final"
    ]
  },
  {
    "id": 59,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Infinitivo consecutivo",
    "paragraphs": [
      "Un infinitivo puede expresar el resultado o consecuencia de la situación principal.",
      "En esta interpretación, la cláusula infinitiva presenta lo que resulta de la situación anterior.",
      "La interpretación consecutiva debe distinguirse de la finalidad, especialmente cuando el contexto presenta un resultado producido y no una intención previa."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:consecutive"
    ]
  },
  {
    "id": 60,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Infinitivo complementario",
    "paragraphs": [
      "El infinitivo puede completar el significado de determinados verbos, adjetivos o sustantivos.",
      "En esta función, no expresa necesariamente una finalidad independiente, sino que forma parte del contenido requerido o permitido por el elemento rector."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:complementary"
    ]
  },
  {
    "id": 61,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Infinitivo con función nominal",
    "paragraphs": [
      "El infinitivo puede desempeñar funciones semejantes a las de un sustantivo, como sujeto, objeto o complemento.",
      "Cuando aparece con artículo, la aplicación debe analizar la expresión completa y no limitarse a describir el infinitivo como una forma verbal aislada."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:nominal"
    ]
  },
  {
    "id": 62,
    "part": "IV",
    "partTitle": "INFINITIVOS GRIEGOS",
    "section": null,
    "title": "Sujeto y objeto del infinitivo",
    "paragraphs": [
      "El infinitivo puede tener un sujeto expreso o implícito.",
      "Cuando aparece un acusativo asociado al infinitivo, puede funcionar como su sujeto, dependiendo de la construcción.",
      "No debe clasificarse automáticamente como objeto directo del verbo principal."
    ],
    "placeholders": [],
    "category": "infinitive",
    "language": "greek",
    "level": 2,
    "tags": [
      "infinitive:subject"
    ]
  },
  {
    "id": 63,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Función de las preposiciones",
    "paragraphs": [
      "Las preposiciones establecen relaciones entre los elementos de una oración.",
      "Su interpretación depende de la preposición, el caso del sustantivo que la acompaña, el significado de la expresión completa y el contexto.",
      "Una misma preposición puede expresar relaciones diferentes según el caso y la construcción.",
      "La aplicación debe analizar el sintagma preposicional completo y no asignar significado basándose únicamente en la primera palabra."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "preposition"
    ]
  },
  {
    "id": 64,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición ἀπό",
    "paragraphs": [
      "La preposición ἀπό aparece normalmente con genitivo y puede expresar separación, procedencia, origen, punto de partida o relaciones temporales.",
      "Su interpretación debe considerar el elemento del cual se establece la separación o el punto de partida.",
      "En construcciones temporales, puede señalar el comienzo de un período o acontecimiento.",
      "En expresiones de origen, puede indicar procedencia o fuente.",
      "En contextos de separación, puede señalar aquello de lo que algo se aleja o distingue.",
      "La traducción debe seleccionarse considerando la relación completa y no mediante una equivalencia fija."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:ἀπό"
    ]
  },
  {
    "id": 65,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición ἐκ / ἐξ",
    "paragraphs": [
      "Esta preposición se utiliza normalmente con genitivo y puede expresar procedencia, origen, fuente, interior a exterior y otras relaciones.",
      "Debe distinguirse de ἀπό, aunque en determinados contextos sus significados puedan aproximarse.",
      "No se debe imponer una diferencia absoluta entre ambas sin examinar el uso contextual."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:ἐκ"
    ]
  },
  {
    "id": 66,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición εἰς",
    "paragraphs": [
      "La preposición εἰς aparece normalmente con acusativo y puede expresar dirección, destino, movimiento hacia un punto, propósito, resultado o referencia.",
      "Su valor depende de la construcción.",
      "Cuando introduce una expresión espacial, puede señalar dirección o destino.",
      "Cuando aparece en construcciones abstractas, puede expresar finalidad, resultado o relación."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:εἰς"
    ]
  },
  {
    "id": 67,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición ἐν",
    "paragraphs": [
      "La preposición ἐν aparece normalmente con dativo y puede expresar ubicación, ámbito, esfera, medio, instrumento y otras relaciones.",
      "La interpretación debe considerar el verbo y la naturaleza semántica del complemento.",
      "No debe traducirse automáticamente como «en» cuando la construcción expresa un medio o instrumento."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:ἐν"
    ]
  },
  {
    "id": 68,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición διά",
    "paragraphs": [
      "Con genitivo, διά suele expresar medio, instrumento o causa mediadora.",
      "Con acusativo, puede expresar causa o razón.",
      "La aplicación debe identificar el caso y examinar la relación semántica concreta.",
      "No debe confundir el medio por el cual ocurre una acción con la causa que la produce."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:διά"
    ]
  },
  {
    "id": 69,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición πρός",
    "paragraphs": [
      "Puede expresar dirección, orientación, relación, proximidad o referencia, dependiendo del caso y la construcción.",
      "La aplicación debe analizar su complemento y el verbo asociado."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:πρός"
    ]
  },
  {
    "id": 70,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición ὑπό",
    "paragraphs": [
      "Puede expresar agente, causa, ubicación bajo algo u otras relaciones.",
      "Con genitivo aparece frecuentemente en construcciones pasivas para identificar al agente.",
      "No debe interpretarse como agente en todos los contextos."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:ὑπό"
    ]
  },
  {
    "id": 71,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición σύν",
    "paragraphs": [
      "Expresa frecuentemente asociación o acompañamiento y aparece normalmente con dativo.",
      "Debe distinguirse entre acompañamiento personal, asociación instrumental y otras relaciones contextuales."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:σύν"
    ]
  },
  {
    "id": 72,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición μετά",
    "paragraphs": [
      "Su significado puede variar según el caso.",
      "Con genitivo suele expresar acompañamiento o asociación.",
      "Con acusativo suele expresar una relación temporal posterior.",
      "La interpretación debe considerar la estructura y el contexto."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:μετά"
    ]
  },
  {
    "id": 73,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición κατά",
    "paragraphs": [
      "Puede expresar dirección, distribución, referencia, conformidad, oposición y otras relaciones.",
      "Su significado no debe determinarse sin examinar el caso y la construcción completa."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:κατά"
    ]
  },
  {
    "id": 74,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición ἐπί",
    "paragraphs": [
      "Puede expresar ubicación, contacto, dirección, base, fundamento, ocasión o relación temporal.",
      "El caso que acompaña a la preposición contribuye a determinar su función."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:ἐπί"
    ]
  },
  {
    "id": 75,
    "part": "V",
    "partTitle": "PREPOSICIONES GRIEGAS",
    "section": null,
    "title": "Preposición διά, ἐν y εἰς: distinción entre causa, medio y resultado",
    "paragraphs": [
      "La aplicación debe distinguir tres relaciones:",
      "La causa identifica la razón por la cual sucede algo.",
      "El medio identifica aquello mediante lo cual se realiza una acción.",
      "El resultado identifica la situación que se produce como consecuencia de otra.",
      "Aunque estas relaciones pueden aparecer en construcciones próximas, no son equivalentes."
    ],
    "placeholders": [],
    "category": "preposition",
    "language": "greek",
    "level": 2,
    "tags": [
      "prep:cause_means_result"
    ]
  },
  {
    "id": 76,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Identificación del sujeto",
    "paragraphs": [
      "El sujeto es el constituyente del que se predica una acción, estado o característica.",
      "En griego, normalmente se identifica mediante el nominativo, aunque existen construcciones especiales.",
      "La aplicación debe identificar el sujeto a partir de la relación sintáctica con el verbo y no únicamente mediante el caso o la proximidad."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "subject"
    ]
  },
  {
    "id": 77,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Predicado verbal",
    "paragraphs": [
      "El predicado verbal expresa la situación que se atribuye al sujeto.",
      "Su núcleo suele ser un verbo finito, que puede estar acompañado de objetos, complementos, modificadores y cláusulas subordinadas."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "predicate:verbal"
    ]
  },
  {
    "id": 78,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Predicado nominal",
    "paragraphs": [
      "El predicado nominal atribuye una identidad, característica o clasificación al sujeto.",
      "Puede estar formado por un verbo copulativo y un sustantivo, adjetivo u otra expresión nominal.",
      "La aplicación debe distinguir el sujeto del atributo, incluso cuando ambos aparecen en nominativo."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "predicate:nominal"
    ]
  },
  {
    "id": 79,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Complemento directo",
    "paragraphs": [
      "El complemento directo representa frecuentemente el participante afectado o implicado directamente por la acción verbal.",
      "En griego suele expresarse mediante acusativo, pero existen otras construcciones.",
      "Debe determinarse considerando el significado del verbo y su estructura de complementación."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "object:direct"
    ]
  },
  {
    "id": 80,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Complemento indirecto",
    "paragraphs": [
      "El complemento indirecto identifica frecuentemente al destinatario, receptor o beneficiario de una acción.",
      "Puede expresarse mediante dativo u otras construcciones.",
      "No todo dativo es complemento indirecto."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "object:indirect"
    ]
  },
  {
    "id": 81,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Aposición",
    "paragraphs": [
      "La aposición consiste en una expresión que identifica, explica o precisa otra expresión nominal.",
      "Ambos elementos pueden referirse al mismo referente.",
      "La aplicación debe distinguir entre aposición y coordinación, especialmente cuando aparecen varios sustantivos en el mismo caso."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "apposition"
    ]
  },
  {
    "id": 82,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Coordinación",
    "paragraphs": [
      "La coordinación une elementos gramaticales que desempeñan funciones relacionadas o equivalentes.",
      "Puede unir palabras, expresiones nominales, verbos, cláusulas u oraciones.",
      "La aplicación debe identificar exactamente qué unidades están coordinadas.",
      "No debe asumir que dos palabras próximas están coordinadas simplemente porque aparecen juntas."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "coordination"
    ]
  },
  {
    "id": 83,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Construcción τε … καί",
    "paragraphs": [
      "La combinación τε … καί puede establecer una relación coordinada entre dos o más elementos.",
      "Su función debe identificarse examinando el alcance de la coordinación.",
      "Puede unir sustantivos, adjetivos, expresiones o cláusulas.",
      "Cuando aparece dentro de un sintagma nominal, la aplicación debe determinar si los elementos forman un sujeto compuesto, un predicado coordinado u otra estructura.",
      "No debe tratar cada elemento coordinado como una oración independiente."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "correlative:te_kai"
    ]
  },
  {
    "id": 84,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Construcción μέν … δέ",
    "paragraphs": [
      "La construcción μέν … δέ establece frecuentemente una relación entre dos miembros del discurso.",
      "Puede expresar contraste, correspondencia, distribución o progresión argumentativa.",
      "La primera parte no debe interpretarse de forma aislada de la segunda.",
      "La aplicación debe identificar los dos miembros relacionados y explicar la función discursiva de la construcción."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "correlative:men_de"
    ]
  },
  {
    "id": 85,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Construcción οὐ … ἀλλά",
    "paragraphs": [
      "Esta combinación puede expresar negación seguida de contraste o corrección.",
      "La segunda parte puede reemplazar, precisar o contrastar la primera.",
      "La aplicación debe identificar qué elemento está siendo negado y qué elemento se presenta como alternativa."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "correlative:ou_alla"
    ]
  },
  {
    "id": 86,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Construcción οὐ μόνον … ἀλλὰ καί",
    "paragraphs": [
      "Puede expresar una relación de ampliación enfática.",
      "La primera expresión establece una afirmación que se extiende mediante la segunda.",
      "La aplicación debe analizar el alcance de los elementos coordinados."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "correlative:ou_monon"
    ]
  },
  {
    "id": 87,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Oraciones subordinadas",
    "paragraphs": [
      "Una cláusula subordinada depende sintáctica o discursivamente de otra cláusula.",
      "Puede desempeñar una función sustantiva, adjetiva o circunstancial.",
      "La aplicación debe distinguir entre la oración principal y las cláusulas subordinadas sin confundir la cantidad de cláusulas con la cantidad de oraciones independientes."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:subordinate"
    ]
  },
  {
    "id": 88,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas relativas",
    "paragraphs": [
      "Las cláusulas relativas aportan información sobre un antecedente.",
      "Pueden restringir su referencia o añadir información explicativa.",
      "La aplicación debe identificar el antecedente y la función del pronombre relativo dentro de la cláusula."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:relative"
    ]
  },
  {
    "id": 89,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas causales",
    "paragraphs": [
      "Las cláusulas causales explican la razón o fundamento de una afirmación.",
      "La relación causal puede estar expresada por conjunciones, partículas, participios u otros recursos.",
      "No debe identificarse una cláusula como causal únicamente porque aparece antes de una afirmación."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:causal"
    ]
  },
  {
    "id": 90,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas finales",
    "paragraphs": [
      "Las cláusulas finales expresan el propósito de una acción o situación.",
      "La aplicación debe identificar la relación de finalidad entre la cláusula principal y la subordinada."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:final"
    ]
  },
  {
    "id": 91,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas consecutivas",
    "paragraphs": [
      "Las cláusulas consecutivas presentan el resultado de una situación anterior.",
      "La aplicación debe distinguir el resultado producido de la intención que pudo precederlo."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:consecutive"
    ]
  },
  {
    "id": 92,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas condicionales",
    "paragraphs": [
      "Las cláusulas condicionales establecen una relación entre una condición y una consecuencia.",
      "La aplicación debe identificar el alcance de la condición y la relación entre las dos partes.",
      "No debe confundir una condición gramatical con una afirmación de que la condición necesariamente ocurrió."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:conditional"
    ]
  },
  {
    "id": 93,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas concesivas",
    "paragraphs": [
      "Las concesivas presentan una circunstancia que contrasta con la afirmación principal.",
      "Pueden introducir una situación que no impide que ocurra lo expresado en la cláusula principal."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:concessive"
    ]
  },
  {
    "id": 94,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Cláusulas temporales",
    "paragraphs": [
      "Las cláusulas temporales sitúan una situación con respecto a otra.",
      "Pueden expresar anterioridad, simultaneidad o posterioridad.",
      "La aplicación debe determinar la relación temporal a partir de la conjunción, el aspecto verbal y el contexto."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "clause:temporal"
    ]
  },
  {
    "id": 95,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Alcance de los modificadores",
    "paragraphs": [
      "Un modificador puede afectar a una palabra, un sintagma o una cláusula completa.",
      "La aplicación debe identificar su alcance real.",
      "No debe atribuir una expresión adjetival o adverbial al elemento más cercano sin comprobar concordancia y estructura."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "modifier_scope"
    ]
  },
  {
    "id": 96,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Elipsis",
    "paragraphs": [
      "La elipsis consiste en omitir un elemento que puede recuperarse mediante la estructura o el contexto.",
      "La aplicación debe distinguir entre una omisión gramaticalmente reconocible y una palabra que simplemente no aparece.",
      "No debe insertar automáticamente elementos ausentes en el texto original.",
      "Cuando una traducción requiere explicitar un elemento elíptico, debe indicarlo como recurso de traducción y no presentarlo como palabra original."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "ellipsis"
    ]
  },
  {
    "id": 97,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Orden de palabras",
    "paragraphs": [
      "El orden de palabras en griego koiné permite cierta flexibilidad y puede reflejar organización informativa, énfasis, contraste y estructura discursiva.",
      "Sin embargo, no toda inversión del orden normal expresa énfasis.",
      "La aplicación debe analizar la posición de los elementos junto con su función sintáctica y el contexto."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "word_order"
    ]
  },
  {
    "id": 98,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Énfasis sintáctico",
    "paragraphs": [
      "El énfasis puede expresarse mediante orden de palabras, repetición, partículas, pronombres explícitos y otros recursos.",
      "La presencia de una forma en posición destacada puede sugerir énfasis, pero debe existir evidencia suficiente.",
      "La aplicación no debe atribuir énfasis especial a toda palabra que aparece al principio de una oración."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "emphasis"
    ]
  },
  {
    "id": 99,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Concordancia",
    "paragraphs": [
      "La concordancia relaciona elementos que comparten características gramaticales.",
      "Puede manifestarse en género, número, caso y persona.",
      "Es una herramienta fundamental para identificar relaciones sintácticas, pero debe combinarse con el análisis semántico y estructural."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "agreement"
    ]
  },
  {
    "id": 100,
    "part": "VI",
    "partTitle": "CONSTRUCCIONES SINTÁCTICAS GRIEGAS",
    "section": null,
    "title": "Estructuras con más de una cláusula",
    "paragraphs": [
      "Una oración puede contener varias cláusulas relacionadas jerárquicamente.",
      "La aplicación debe representar estas relaciones sin separar artificialmente una cláusula subordinada como si fuera una oración independiente.",
      "Debe identificar qué cláusula contiene el verbo principal, cuáles dependen de ella y qué función desempeña cada una."
    ],
    "placeholders": [],
    "category": "syntax",
    "language": "greek",
    "level": 2,
    "tags": [
      "multi_clause"
    ]
  },
  {
    "id": 101,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Significado léxico y significado contextual",
    "paragraphs": [
      "El significado léxico corresponde al conjunto de sentidos documentados de una palabra.",
      "El significado contextual corresponde al sentido que adquiere dentro de una aparición específica.",
      "Una palabra puede tener varias acepciones, pero no necesariamente las activa todas cada vez que aparece.",
      "La aplicación debe seleccionar los sentidos compatibles con la construcción y el contexto, evitando acumular definiciones que no corresponden al pasaje."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": [
      "lexical_vs_contextual"
    ]
  },
  {
    "id": 102,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Polisemia",
    "paragraphs": [
      "La polisemia consiste en que una misma palabra posee varios sentidos relacionados.",
      "El contexto ayuda a identificar cuál de esos sentidos se utiliza en una aparición concreta.",
      "La aplicación debe evitar presentar todos los sentidos del diccionario como si fueran simultáneamente parte del significado del texto."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": [
      "polysemy"
    ]
  },
  {
    "id": 103,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Homonimia",
    "paragraphs": [
      "La homonimia se produce cuando formas iguales o semejantes corresponden a unidades léxicas diferentes.",
      "Para distinguirlas se debe considerar la forma, el lema, la morfología y el contexto."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": [
      "homonymy"
    ]
  },
  {
    "id": 104,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Campo semántico",
    "paragraphs": [
      "El campo semántico reúne palabras relacionadas por su significado.",
      "La pertenencia a un campo semántico puede ayudar a interpretar una expresión, pero no determina automáticamente el sentido de cada palabra."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": [
      "semantic_field"
    ]
  },
  {
    "id": 105,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Colocaciones",
    "paragraphs": [
      "Las colocaciones son combinaciones recurrentes de palabras.",
      "El uso habitual de una palabra junto a determinados verbos, sustantivos o preposiciones puede aportar información para interpretar una aparición concreta.",
      "La aplicación debe utilizar datos documentados y evitar inventar asociaciones frecuentes."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": [
      "collocation"
    ]
  },
  {
    "id": 106,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Restricciones semánticas",
    "paragraphs": [
      "Algunos verbos y construcciones seleccionan determinados tipos de participantes.",
      "Por ejemplo, un verbo de percepción puede requerir una entidad percibida, mientras que un verbo de movimiento puede relacionarse con una dirección o destino.",
      "Estas restricciones ayudan a descartar interpretaciones incompatibles con el significado del verbo."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": [
      "semantic_restriction"
    ]
  },
  {
    "id": 107,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Metáfora",
    "paragraphs": [
      "Una expresión metafórica utiliza un dominio de significado para representar otro.",
      "La aplicación debe identificar una posible metáfora cuando el sentido literal resulte inadecuado o cuando existan indicios contextuales claros.",
      "No debe convertir automáticamente toda expresión abstracta en metáfora."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": []
  },
  {
    "id": 108,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Metonimia",
    "paragraphs": [
      "La metonimia utiliza una expresión para referirse a otra realidad relacionada.",
      "Puede existir una relación entre autor y obra, causa y efecto, lugar y habitantes, continente y contenido, entre otras.",
      "La aplicación debe explicar la relación cuando exista evidencia suficiente."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": []
  },
  {
    "id": 109,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Uso literal y figurado",
    "paragraphs": [
      "Una palabra puede utilizarse en sentido literal o figurado.",
      "La interpretación debe considerar la coherencia de la expresión, el contexto y los usos documentados.",
      "El sentido figurado no debe imponerse simplemente porque una interpretación literal resulte teológicamente incómoda."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": []
  },
  {
    "id": 110,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Intensidad semántica",
    "paragraphs": [
      "Algunas palabras expresan grados de intensidad.",
      "La aplicación debe distinguir entre significado básico, intensificación contextual y recursos retóricos.",
      "No debe añadir expresiones como «absolutamente», «completamente» o «sin excepción» si la forma y el contexto no lo justifican."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": []
  },
  {
    "id": 111,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Sinónimos aproximados",
    "paragraphs": [
      "Dos palabras pueden compartir parte de su significado sin ser completamente equivalentes.",
      "La aplicación debe explicar las diferencias de uso, construcción y matiz cuando sean relevantes."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": []
  },
  {
    "id": 112,
    "part": "VII",
    "partTitle": "SEMÁNTICA Y LÉXICO GRIEGO",
    "section": null,
    "title": "Falsos equivalentes de traducción",
    "paragraphs": [
      "Una palabra griega puede traducirse mediante diferentes palabras españolas dependiendo del contexto.",
      "Por eso, dos traducciones que utilizan palabras españolas distintas no necesariamente representan interpretaciones griegas incompatibles.",
      "La aplicación debe comparar las relaciones semánticas y sintácticas, no únicamente las palabras españolas elegidas."
    ],
    "placeholders": [],
    "category": "semantics",
    "language": "greek",
    "level": 3,
    "tags": []
  },
  {
    "id": 113,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Sustantivo anartro y predicado nominal",
    "paragraphs": [
      "La ausencia de artículo en un sustantivo no permite concluir automáticamente que sea indefinido.",
      "En determinadas construcciones, especialmente en predicados nominales, un sustantivo anartro puede tener valor cualitativo, definido o indefinido.",
      "Para determinar su función es necesario examinar su posición, la presencia del verbo copulativo, la estructura del sujeto y el contexto.",
      "La aplicación debe presentar las interpretaciones que realmente sean compatibles con la construcción, sin aplicar reglas mecánicas."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "anarthrous_predicate_noun"
    ]
  },
  {
    "id": 114,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Predicado nominal antes del verbo copulativo",
    "paragraphs": [
      "Cuando un predicado nominal aparece antes del verbo copulativo, su posición puede ser relevante para el análisis.",
      "Sin embargo, el orden no demuestra por sí solo que sea definido, indefinido o cualitativo.",
      "La aplicación debe considerar el artículo, la relación con el sujeto y el contexto."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "preverbal_predicate_noun"
    ]
  },
  {
    "id": 115,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Valor cualitativo de un sustantivo",
    "paragraphs": [
      "Un sustantivo puede destacar la naturaleza, característica o cualidad asociada con el referente.",
      "El valor cualitativo no significa necesariamente que el sustantivo sea indefinido.",
      "La aplicación debe diferenciar entre la identidad del referente y la característica que la expresión atribuye."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "qualitative_noun"
    ]
  },
  {
    "id": 116,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Relación entre sujeto y predicado nominal",
    "paragraphs": [
      "En una construcción copulativa, el sujeto y el predicado nominal pueden compartir género, número y caso.",
      "Sin embargo, la concordancia no siempre permite identificar por sí sola cuál es el sujeto.",
      "La posición, la estructura discursiva y la naturaleza de los elementos también deben considerarse."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "copulative_subject_predicate"
    ]
  },
  {
    "id": 117,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Artículo repetido y coordinación",
    "paragraphs": [
      "Cuando una construcción coordinada presenta repetición del artículo, puede existir una relación de identificación, distribución o contraste entre los elementos.",
      "La repetición no debe interpretarse automáticamente como una prueba de identidad o diferencia ontológica.",
      "La aplicación debe examinar la estructura nominal y el contexto."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "repeated_article_coord"
    ]
  },
  {
    "id": 118,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Ausencia de artículo en una expresión coordinada",
    "paragraphs": [
      "Cuando una construcción contiene dos sustantivos coordinados y solo uno lleva artículo, debe determinarse el alcance del artículo.",
      "No debe suponerse que ambos sustantivos tienen necesariamente la misma definitud ni que se refieren necesariamente a entidades distintas.",
      "La relación debe evaluarse mediante la construcción y el contexto."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "single_article_coord",
      "granville_sharp"
    ]
  },
  {
    "id": 119,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Concordancia del adjetivo con sustantivos coordinados",
    "paragraphs": [
      "Cuando un adjetivo acompaña a sustantivos coordinados, la aplicación debe examinar si modifica a ambos, a uno de ellos o si forma parte de una estructura predicativa.",
      "La concordancia y el orden ayudan a establecer la relación, pero deben evaluarse conjuntamente."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "adj_coord_agreement"
    ]
  },
  {
    "id": 120,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Diferencia entre θεότης y θειότης",
    "paragraphs": [
      "Las palabras θεότης y θειότης deben tratarse como unidades léxicas distintas.",
      "Aunque están relacionadas etimológica y semánticamente, no deben confundirse ni considerarse intercambiables sin analizar su uso.",
      "La aplicación debe conservar la diferencia entre ambas formas y utilizar sus respectivos lemas y datos lexicográficos.",
      "No debe transferir automáticamente a una palabra las conclusiones obtenidas del uso de la otra."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "lemma:θεότης",
      "lemma:θειότης"
    ]
  },
  {
    "id": 121,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Alcance de una negación",
    "paragraphs": [
      "La negación puede afectar a una palabra, un sintagma, una cláusula o una proposición completa.",
      "La aplicación debe determinar su alcance sintáctico y semántico.",
      "No debe interpretar una negación como si afectara necesariamente a todos los elementos de la oración."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "negation_scope"
    ]
  },
  {
    "id": 122,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Referencia anafórica",
    "paragraphs": [
      "Una expresión anafórica recupera un referente mencionado anteriormente.",
      "La aplicación debe identificar los posibles antecedentes y evaluar cuál mantiene mayor coherencia gramatical y discursiva."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "anaphoric"
    ]
  },
  {
    "id": 123,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Referencia catafórica",
    "paragraphs": [
      "Una expresión catafórica anticipa un elemento que se identifica posteriormente.",
      "La aplicación debe reconocer estas relaciones cuando la estructura del discurso las respalde."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "cataphoric"
    ]
  },
  {
    "id": 124,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Referencia deíctica",
    "paragraphs": [
      "Las expresiones deícticas identifican referentes mediante la situación comunicativa, el espacio, el tiempo o los participantes.",
      "Su interpretación puede requerir información del contexto histórico y discursivo."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "deictic"
    ]
  },
  {
    "id": 125,
    "part": "VIII",
    "partTitle": "EXPLICACIONES ESPECIALIZADAS DE CONSTRUCCIONES IMPORTANTES",
    "section": null,
    "title": "Ambigüedad de alcance",
    "paragraphs": [
      "Una expresión puede relacionarse con más de un constituyente.",
      "La aplicación debe identificar las posibles relaciones y determinar si la sintaxis permite resolver la ambigüedad.",
      "Cuando no sea posible resolverla con seguridad, debe conservarse como cuestión abierta."
    ],
    "placeholders": [],
    "category": "specialized",
    "language": "greek",
    "level": 3,
    "tags": [
      "scope_ambiguity"
    ]
  },
  {
    "id": 126,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Raíz hebrea",
    "paragraphs": [
      "La raíz hebrea suele estar formada por una secuencia de consonantes que constituye la base léxica de numerosas palabras relacionadas.",
      "Muchas raíces son trilíteras, aunque existen otros patrones.",
      "La raíz contribuye al significado general, pero no determina por sí sola el significado exacto de cada palabra derivada.",
      "Para identificar el sentido de una forma se deben considerar la raíz, el patrón morfológico, la categoría gramatical y el contexto."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:root"
    ]
  },
  {
    "id": 127,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Patrón morfológico",
    "paragraphs": [
      "El patrón morfológico describe la organización de consonantes y vocales que permite formar distintas palabras a partir de una raíz.",
      "Un mismo patrón puede intervenir en diferentes raíces y producir significados relacionados, aunque no siempre idénticos.",
      "La aplicación debe identificar el patrón cuando los datos morfológicos lo permitan."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:pattern"
    ]
  },
  {
    "id": 128,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Prefijos y sufijos",
    "paragraphs": [
      "El hebreo utiliza prefijos y sufijos para expresar relaciones gramaticales y formar diferentes tipos de palabras.",
      "Pueden señalar persona, número, género, posesión, relación preposicional, conjunción u otras características.",
      "La aplicación debe separar correctamente estos elementos sin perder la identidad de la palabra completa."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:affixes"
    ]
  },
  {
    "id": 129,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Vocalización",
    "paragraphs": [
      "La vocalización aporta información sobre la pronunciación y puede contribuir a identificar la forma gramatical.",
      "Los signos vocálicos deben conservarse en la presentación del texto cuando la fuente los incluya.",
      "No deben eliminarse durante la normalización de los datos utilizados por el motor."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:vocalization"
    ]
  },
  {
    "id": 130,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Consonantes y formas originales",
    "paragraphs": [
      "El análisis debe conservar la forma consonántica original de la palabra.",
      "Las transformaciones internas utilizadas para comparar formas no deben modificar el texto mostrado al usuario."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:consonants"
    ]
  },
  {
    "id": 131,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Dagesh",
    "paragraphs": [
      "El dagesh es un signo diacrítico que puede desempeñar distintas funciones fonológicas y morfológicas.",
      "Su presencia debe interpretarse según la consonante, la tradición de vocalización y la estructura de la palabra.",
      "No debe asignársele una función única en todos los casos."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:dagesh"
    ]
  },
  {
    "id": 132,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Maqaf",
    "paragraphs": [
      "El maqaf une gráficamente determinadas palabras dentro de una unidad prosódica o acentual.",
      "La aplicación debe conservarlo en el texto original y distinguirlo de un guion ordinario."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:maqaf"
    ]
  },
  {
    "id": 133,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Artículo definido hebreo",
    "paragraphs": [
      "El artículo definido hebreo se expresa normalmente mediante un prefijo unido al sustantivo.",
      "Puede afectar a la vocalización y producir cambios consonánticos según el entorno fonológico.",
      "La aplicación debe identificar el artículo como elemento morfológico unido a la palabra.",
      "No debe separarlo como si fuera necesariamente una palabra independiente."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:article"
    ]
  },
  {
    "id": 134,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Género y número en hebreo",
    "paragraphs": [
      "Los sustantivos y adjetivos hebreos presentan distinciones de género y número.",
      "La concordancia contribuye a identificar las relaciones dentro de la expresión nominal.",
      "Sin embargo, existen irregularidades, formas colectivas y excepciones que deben ser consideradas."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:gender_number"
    ]
  },
  {
    "id": 135,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Estado absoluto",
    "paragraphs": [
      "El estado absoluto presenta normalmente un sustantivo sin la relación constructa que lo vincula a otro sustantivo.",
      "Puede aparecer como una expresión nominal independiente o dentro de otras construcciones.",
      "Su interpretación depende del contexto."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:state_absolute"
    ]
  },
  {
    "id": 136,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Estado constructo",
    "paragraphs": [
      "El estado constructo establece una relación entre dos sustantivos, en la que el primero se encuentra vinculado al segundo.",
      "La construcción puede expresar posesión, pertenencia, relación, contenido, origen, descripción u otras conexiones.",
      "No debe traducirse automáticamente mediante una relación posesiva.",
      "El significado debe determinarse considerando ambos sustantivos y el contexto."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:state_construct"
    ]
  },
  {
    "id": 137,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Cadena constructa",
    "paragraphs": [
      "Una cadena constructa puede estar formada por varios sustantivos relacionados.",
      "La aplicación debe identificar los límites de la cadena y determinar qué relaciones se establecen entre sus componentes.",
      "No debe analizar cada sustantivo de forma aislada."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:construct_chain"
    ]
  },
  {
    "id": 138,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Adjetivos hebreos",
    "paragraphs": [
      "Los adjetivos pueden modificar sustantivos y concordar con ellos en género, número y determinación, según la construcción.",
      "La aplicación debe distinguir entre adjetivos atributivos, predicativos y sustantivados."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:adjective"
    ]
  },
  {
    "id": 139,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Pronombres sufijados",
    "paragraphs": [
      "Los pronombres sufijados pueden expresar posesión, objeto u otras relaciones según la categoría de la palabra a la que se unen.",
      "La aplicación debe identificar el referente del sufijo y la función que desempeña dentro de la construcción."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:suffix_pronoun"
    ]
  },
  {
    "id": 140,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Preposiciones inseparables",
    "paragraphs": [
      "Determinadas preposiciones hebreas se unen gráficamente a la palabra siguiente.",
      "La aplicación debe reconocerlas como elementos morfológicos y distinguirlas de la raíz."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:inseparable_prep"
    ]
  },
  {
    "id": 141,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "A. Estructura de las palabras hebreas",
    "title": "Conjunción waw",
    "paragraphs": [
      "La conjunción waw puede unir palabras, frases y cláusulas.",
      "Su función no se limita a la traducción «y».",
      "Dependiendo del contexto y de la construcción verbal, puede intervenir en secuencias narrativas, relaciones discursivas y otras estructuras."
    ],
    "placeholders": [],
    "category": "hebrew_morphology",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:waw"
    ]
  },
  {
    "id": 142,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Raíz verbal",
    "paragraphs": [
      "La raíz verbal constituye la base léxica del verbo.",
      "El significado de una raíz puede desarrollarse en diferentes patrones verbales.",
      "No debe asignarse a todos los patrones una traducción fija independiente del uso documentado."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:verb_root"
    ]
  },
  {
    "id": 143,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Binyanim",
    "paragraphs": [
      "Los binyanim son patrones de formación verbal que contribuyen a expresar diferentes relaciones de voz, valencia y significado.",
      "No deben entenderse como equivalencias mecánicas de las categorías activa, pasiva y reflexiva del español.",
      "Cada binyan debe analizarse considerando su uso real con la raíz correspondiente."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan"
    ]
  },
  {
    "id": 144,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Qal",
    "paragraphs": [
      "El Qal constituye el patrón verbal básico y más frecuente.",
      "Puede expresar acciones, estados y otros significados dependiendo de la raíz.",
      "No debe traducirse siempre como voz activa sin considerar los usos lexicalizados."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:qal"
    ]
  },
  {
    "id": 145,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Nifal",
    "paragraphs": [
      "El Nifal puede expresar relaciones pasivas, medias, reflexivas, intransitivas o lexicalizadas.",
      "Su interpretación debe determinarse según la raíz y el contexto.",
      "No debe asignarse automáticamente la traducción «ser hecho» a todas sus formas."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:nifal"
    ]
  },
  {
    "id": 146,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Piel",
    "paragraphs": [
      "El Piel puede expresar acciones intensivas, factitivas, causativas, denominativas u otros desarrollos léxicos.",
      "No todas las raíces en Piel tienen un significado intensivo.",
      "La aplicación debe utilizar el significado documentado del verbo."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:piel"
    ]
  },
  {
    "id": 147,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Pual",
    "paragraphs": [
      "El Pual suele estar relacionado con formas pasivas del Piel.",
      "Sin embargo, el significado concreto depende de la raíz y del uso léxico."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:pual"
    ]
  },
  {
    "id": 148,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Hifil",
    "paragraphs": [
      "El Hifil suele presentar relaciones causativas, factitivas o de otro tipo.",
      "Puede expresar que un participante causa, produce o hace que ocurra una situación.",
      "No debe traducirse automáticamente mediante «hacer que» en todos los casos."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:hifil"
    ]
  },
  {
    "id": 149,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Hofal",
    "paragraphs": [
      "El Hofal suele funcionar como una forma pasiva relacionada con el Hifil.",
      "La aplicación debe reconocer su relación morfológica sin asumir que todas las raíces presentan un uso idéntico."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:hofal"
    ]
  },
  {
    "id": 150,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Hitpael",
    "paragraphs": [
      "El Hitpael puede expresar acciones reflexivas, recíprocas, medias o lexicalizadas.",
      "Su valor debe determinarse a partir de la raíz, la forma y el contexto."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:binyan:hitpael"
    ]
  },
  {
    "id": 151,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Perfecto hebreo",
    "paragraphs": [
      "El perfecto hebreo presenta una forma verbal tradicionalmente asociada con el aspecto perfecto, aunque su interpretación discursiva puede variar.",
      "Puede aparecer en narraciones, declaraciones, descripciones, situaciones pasadas y otros entornos.",
      "No debe equipararse mecánicamente con el pretérito perfecto del español."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:perfect"
    ]
  },
  {
    "id": 152,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Imperfecto hebreo",
    "paragraphs": [
      "El imperfecto hebreo puede expresar situaciones no completadas, futuras, habituales, modales o relacionadas con la secuencia narrativa.",
      "Su interpretación depende de la construcción y el contexto.",
      "No debe traducirse siempre como futuro."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:imperfect"
    ]
  },
  {
    "id": 153,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Wayyiqtol",
    "paragraphs": [
      "La construcción wayyiqtol es característica de muchas secuencias narrativas.",
      "Suele contribuir al desarrollo de acontecimientos dentro de un relato.",
      "La aplicación debe reconocer su función narrativa y distinguirla de otras formas imperfectivas."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:wayyiqtol"
    ]
  },
  {
    "id": 154,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Weqatal",
    "paragraphs": [
      "La construcción weqatal puede intervenir en secuencias, instrucciones, predicciones y otros contextos.",
      "Su interpretación depende del tipo de discurso y de la estructura verbal."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:weqatal"
    ]
  },
  {
    "id": 155,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Cohortativo",
    "paragraphs": [
      "El cohortativo expresa normalmente voluntad, intención o exhortación en primera persona.",
      "Debe interpretarse considerando quién habla y la relación con los demás participantes."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:cohortative"
    ]
  },
  {
    "id": 156,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Yusivo",
    "paragraphs": [
      "El yusivo puede expresar deseo, exhortación, permiso o mandato indirecto, dependiendo del contexto.",
      "La aplicación debe distinguirlo de otras formas verbales que pueden tener funciones comunicativas semejantes."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:jussive"
    ]
  },
  {
    "id": 157,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Imperativo hebreo",
    "paragraphs": [
      "El imperativo expresa normalmente una orden, instrucción o exhortación dirigida al destinatario.",
      "Su fuerza comunicativa puede variar según el contexto."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:imperative"
    ]
  },
  {
    "id": 158,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Infinitivo absoluto",
    "paragraphs": [
      "El infinitivo absoluto puede desempeñar distintas funciones, entre ellas intensificación, énfasis, continuidad o relación con otra forma verbal.",
      "No debe traducirse automáticamente como un infinitivo español."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:infinitive_abs"
    ]
  },
  {
    "id": 159,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Infinitivo constructo",
    "paragraphs": [
      "El infinitivo constructo puede funcionar como una forma verbal nominalizada.",
      "Puede recibir complementos y participar en construcciones temporales, causales, finales y otras relaciones.",
      "La aplicación debe analizar su relación con los elementos que lo acompañan."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:infinitive_const"
    ]
  },
  {
    "id": 160,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Participio hebreo",
    "paragraphs": [
      "El participio hebreo puede funcionar como adjetivo, sustantivo o forma verbal.",
      "Puede expresar una acción, estado, característica o participante dentro del discurso.",
      "Su función debe determinarse por la construcción y el contexto."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:conj:participle"
    ]
  },
  {
    "id": 161,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Voz y valencia verbal hebrea",
    "paragraphs": [
      "La valencia verbal determina cuántos participantes y qué tipos de complementos admite un verbo.",
      "La aplicación debe distinguir entre sujeto, objeto, complemento y participante implícito.",
      "Los binyanim pueden modificar la estructura de participantes, pero no de manera idéntica para todas las raíces."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:valency"
    ]
  },
  {
    "id": 162,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Verbos débiles",
    "paragraphs": [
      "Los verbos débiles pueden presentar alteraciones en sus consonantes radicales según el patrón y la conjugación.",
      "La aplicación debe reconocer las transformaciones morfológicas sin confundirlas con raíces diferentes."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:weak_verb"
    ]
  },
  {
    "id": 163,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Verbos geminados",
    "paragraphs": [
      "Los verbos geminados presentan una estructura radical con consonantes repetidas.",
      "Pueden sufrir cambios morfológicos en determinadas formas.",
      "La aplicación debe considerar estos patrones durante la identificación del lema."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:geminate"
    ]
  },
  {
    "id": 164,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Verbos huecos",
    "paragraphs": [
      "Los verbos huecos presentan una consonante radical débil en la posición central.",
      "Su conjugación puede modificar la forma visible de la raíz.",
      "El motor debe reconstruir la relación entre la forma superficial y el lema."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:hollow"
    ]
  },
  {
    "id": 165,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Verbos de primera yod o nun",
    "paragraphs": [
      "Algunos verbos presentan cambios relacionados con la consonante inicial de la raíz.",
      "La identificación debe considerar los patrones específicos de conjugación."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:i_yod_nun"
    ]
  },
  {
    "id": 166,
    "part": "IX",
    "partTitle": "MORFOLOGÍA Y GRAMÁTICA DEL HEBREO BÍBLICO",
    "section": "B. Sistema verbal hebreo",
    "title": "Concordancia verbal hebrea",
    "paragraphs": [
      "La forma verbal puede expresar persona, género y número.",
      "La aplicación debe identificar el sujeto mediante la concordancia y la estructura sintáctica.",
      "No debe asumir que el sujeto siempre aparece explícitamente."
    ],
    "placeholders": [],
    "category": "hebrew_verb",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:agreement"
    ]
  },
  {
    "id": 167,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Orden de palabras hebreo",
    "paragraphs": [
      "El hebreo bíblico presenta diferentes patrones de orden de palabras.",
      "La estructura puede variar entre narración, poesía, discurso y otras formas literarias.",
      "La aplicación debe identificar la función de los elementos y no imponer un orden rígido del español."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:word_order"
    ]
  },
  {
    "id": 168,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Construcción nominal",
    "paragraphs": [
      "Las expresiones nominales hebreas pueden estar formadas por sustantivos, adjetivos, artículos, pronombres y cadenas constructas.",
      "La aplicación debe identificar sus componentes y relaciones."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:nominal_phrase"
    ]
  },
  {
    "id": 169,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Oraciones nominales",
    "paragraphs": [
      "El hebreo bíblico puede presentar oraciones nominales sin verbo copulativo expreso en determinados contextos.",
      "La aplicación no debe insertar automáticamente un verbo hebreo inexistente.",
      "Cuando el español requiere una cópula para expresar la relación, puede incorporarla como recurso de traducción, distinguiéndola del texto original."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:nominal_clause"
    ]
  },
  {
    "id": 170,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Oraciones verbales",
    "paragraphs": [
      "Las oraciones verbales se organizan alrededor de un verbo y sus participantes.",
      "La aplicación debe identificar la relación entre verbo, sujeto y complementos."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:verbal_clause"
    ]
  },
  {
    "id": 171,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Construcciones de posesión",
    "paragraphs": [
      "La posesión puede expresarse mediante cadenas constructas, pronombres sufijados y otras estructuras.",
      "No debe reducirse toda relación entre dos sustantivos a posesión estricta."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:possession"
    ]
  },
  {
    "id": 172,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Paralelismo hebreo",
    "paragraphs": [
      "La poesía hebrea utiliza con frecuencia estructuras paralelas.",
      "Puede repetir, desarrollar, contrastar o complementar una idea mediante dos o más líneas.",
      "La aplicación debe reconocer estas relaciones cuando analiza poesía y no tratar cada línea como una afirmación completamente independiente."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:parallelism"
    ]
  },
  {
    "id": 173,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Paralelismo sinónimo",
    "paragraphs": [
      "El paralelismo sinónimo presenta expresiones que comunican ideas relacionadas o parcialmente equivalentes.",
      "La segunda línea puede reforzar o desarrollar la primera."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:parallelism:synonymous"
    ]
  },
  {
    "id": 174,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Paralelismo antitético",
    "paragraphs": [
      "El paralelismo antitético presenta contraste entre dos expresiones o proposiciones.",
      "La aplicación debe identificar los elementos contrastados."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:parallelism:antithetic"
    ]
  },
  {
    "id": 175,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Paralelismo sintético",
    "paragraphs": [
      "El paralelismo sintético desarrolla o completa una idea mediante una segunda línea.",
      "No requiere que ambas líneas sean sinónimas."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:parallelism:synthetic"
    ]
  },
  {
    "id": 176,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Merismo",
    "paragraphs": [
      "El merismo utiliza dos extremos o elementos representativos para comunicar una totalidad.",
      "La aplicación debe identificarlo cuando exista evidencia textual suficiente."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:merism"
    ]
  },
  {
    "id": 177,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Repetición enfática",
    "paragraphs": [
      "La repetición de palabras o estructuras puede reforzar una idea, establecer cohesión o producir énfasis.",
      "No debe interpretarse toda repetición como intensificación automática."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:repetition"
    ]
  },
  {
    "id": 178,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Elipsis hebrea",
    "paragraphs": [
      "El hebreo bíblico puede omitir elementos recuperables por el contexto o la estructura.",
      "La aplicación debe distinguir la omisión gramatical de la ausencia real de información."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:ellipsis"
    ]
  },
  {
    "id": 179,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Discurso directo",
    "paragraphs": [
      "El discurso directo reproduce palabras atribuidas a un hablante.",
      "La aplicación debe identificar los límites del discurso y los participantes."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:direct_speech"
    ]
  },
  {
    "id": 180,
    "part": "X",
    "partTitle": "RELACIONES SINTÁCTICAS DEL HEBREO",
    "section": null,
    "title": "Discurso indirecto",
    "paragraphs": [
      "El discurso indirecto comunica el contenido de una declaración sin reproducir necesariamente sus palabras de forma literal.",
      "La aplicación debe analizar la relación entre el verbo introductorio y la cláusula dependiente."
    ],
    "placeholders": [],
    "category": "hebrew_syntax",
    "language": "hebrew",
    "level": 2,
    "tags": [
      "heb:indirect_speech"
    ]
  },
  {
    "id": 181,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto inmediato",
    "paragraphs": [
      "El contexto inmediato comprende las palabras, frases y cláusulas que rodean directamente a la expresión examinada.",
      "Permite identificar relaciones gramaticales, referentes, contrastes y conexiones semánticas.",
      "La aplicación debe utilizarlo para evitar interpretaciones aisladas que contradigan la estructura de la oración."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:immediate"
    ]
  },
  {
    "id": 182,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto de la oración",
    "paragraphs": [
      "El contexto de la oración permite comprender cómo se relacionan las cláusulas y los constituyentes.",
      "Debe identificarse la afirmación principal y la función de los elementos subordinados."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:sentence"
    ]
  },
  {
    "id": 183,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto del párrafo",
    "paragraphs": [
      "El contexto del párrafo permite comprender el desarrollo del argumento y la función de cada afirmación.",
      "Una palabra puede tener un significado léxicamente posible que no sea el más adecuado para el argumento del párrafo."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:paragraph"
    ]
  },
  {
    "id": 184,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto del libro bíblico",
    "paragraphs": [
      "El contexto del libro permite considerar el propósito literario, los temas, el vocabulario y las formas de argumentación características del escritor.",
      "No debe utilizarse para imponer una interpretación cuando la construcción gramatical contradice esa lectura."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:book"
    ]
  },
  {
    "id": 185,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto histórico",
    "paragraphs": [
      "El contexto histórico puede ayudar a comprender referentes, costumbres, instituciones, expresiones y situaciones comunicativas.",
      "Debe distinguirse entre información histórica documentada y reconstrucciones hipotéticas."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:historical"
    ]
  },
  {
    "id": 186,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto literario",
    "paragraphs": [
      "El contexto literario permite identificar el género, el estilo, las convenciones y los recursos retóricos del pasaje.",
      "La interpretación de una expresión poética no siempre debe seguir los mismos criterios que una afirmación narrativa o argumentativa."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:literary"
    ]
  },
  {
    "id": 187,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Contexto discursivo",
    "paragraphs": [
      "El contexto discursivo examina cómo se relacionan las afirmaciones dentro del argumento.",
      "Permite identificar introducciones, explicaciones, contrastes, conclusiones, ejemplos y progresiones."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:discourse"
    ]
  },
  {
    "id": 188,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Referencia contextual",
    "paragraphs": [
      "La aplicación debe identificar a qué persona, objeto, concepto o acontecimiento se refiere una expresión.",
      "Cuando existan varios antecedentes posibles, debe comparar su concordancia y continuidad discursiva."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:reference"
    ]
  },
  {
    "id": 189,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Coherencia argumentativa",
    "paragraphs": [
      "Una interpretación debe explicar cómo se integra la expresión en el razonamiento del pasaje.",
      "La coherencia argumentativa no puede sustituir a la gramática, pero puede ayudar a seleccionar entre interpretaciones gramaticalmente compatibles."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": [
      "context:coherence"
    ]
  },
  {
    "id": 190,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Uso del autor",
    "paragraphs": [
      "Cuando existan datos suficientes, la aplicación puede comparar el uso de una palabra o construcción en otros pasajes del mismo escritor.",
      "Esta comparación debe considerar la fecha, el género, el contexto y las posibles diferencias de significado.",
      "No debe asumir que un escritor utiliza siempre una palabra con exactamente el mismo sentido."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 191,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Paralelos dentro del mismo libro",
    "paragraphs": [
      "Los paralelos dentro del mismo libro pueden ayudar a identificar patrones léxicos y sintácticos.",
      "Deben utilizarse como evidencia complementaria y no como sustitutos del análisis del pasaje concreto."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 192,
    "part": "XI",
    "partTitle": "CONTEXTO Y DISCURSO",
    "section": null,
    "title": "Paralelos dentro del mismo corpus",
    "paragraphs": [
      "Los usos documentados en otros textos pueden aportar información acerca de una palabra o construcción.",
      "La aplicación debe distinguir entre frecuencia de uso, similitud estructural y equivalencia contextual."
    ],
    "placeholders": [],
    "category": "context",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 193,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Evaluación de interpretaciones alternativas",
    "paragraphs": [
      "Cuando una construcción admite varias interpretaciones, la aplicación debe evaluarlas por separado.",
      "Para cada interpretación debe identificar:",
      "* Qué elementos gramaticales la permiten. * Qué elementos la favorecen. * Qué elementos la debilitan. * Qué dificultades presenta. * Cómo se integra en el contexto.",
      "No debe presentar alternativas sin explicar sus diferencias."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 194,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Interpretación gramaticalmente compatible",
    "paragraphs": [
      "Una interpretación es gramaticalmente compatible cuando no contradice las características morfológicas y sintácticas de la construcción.",
      "La compatibilidad no significa que sea necesariamente la interpretación más probable."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 195,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Interpretación contextualmente favorecida",
    "paragraphs": [
      "Una interpretación está contextualmente favorecida cuando explica mejor el sentido del pasaje y su relación con el discurso.",
      "Debe existir evidencia concreta que permita justificar esa preferencia."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 196,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Interpretación débilmente respaldada",
    "paragraphs": [
      "Una interpretación puede ser formalmente posible, pero contar con escaso apoyo contextual o léxico.",
      "La aplicación debe señalar esta diferencia sin presentarla como imposible."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 197,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Interpretación incompatible",
    "paragraphs": [
      "Una interpretación debe descartarse cuando contradice una característica gramatical obligatoria o una relación sintáctica demostrable.",
      "El descarte debe explicar qué elemento resulta incompatible.",
      "No debe descartarse una interpretación simplemente porque contradice una preferencia doctrinal o una traducción tradicional."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 198,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Comparación de dos traducciones",
    "paragraphs": [
      "Cuando se comparan dos traducciones, la aplicación debe identificar qué decisiones lingüísticas explican sus diferencias.",
      "Debe distinguir entre:",
      "* Diferencias de vocabulario. * Diferencias de estructura. * Diferencias de explicitación. * Diferencias de interpretación. * Diferencias derivadas de decisiones editoriales.",
      "No debe asumir que toda diferencia de traducción representa una discrepancia en el texto griego o hebreo."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 199,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Elementos añadidos en una traducción",
    "paragraphs": [
      "Una traducción puede incorporar palabras que no aparecen expresamente en el original para hacer explícita una relación implícita o producir una expresión natural en el idioma receptor.",
      "La aplicación debe distinguir entre palabras presentes en el original y elementos añadidos para facilitar la comprensión.",
      "No debe clasificar automáticamente toda palabra añadida como incorrecta."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 200,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Elementos omitidos en una traducción",
    "paragraphs": [
      "Una traducción puede omitir elementos que considera redundantes o que no requieren una equivalencia explícita en el idioma receptor.",
      "La aplicación debe identificar cuándo una omisión afecta una distinción gramatical, semántica o discursiva relevante."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 201,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Diferencia entre traducción formal y funcional",
    "paragraphs": [
      "Una traducción formal intenta conservar de manera más visible la estructura y las relaciones del idioma original.",
      "Una traducción funcional prioriza la comunicación natural del sentido en el idioma receptor.",
      "Ambos enfoques presentan ventajas y limitaciones.",
      "La aplicación debe explicar las decisiones concretas sin asumir que uno de los enfoques es siempre superior."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 202,
    "part": "XII",
    "partTitle": "COMPARACIÓN DE INTERPRETACIONES",
    "section": null,
    "title": "Diferencia entre traducción e interpretación",
    "paragraphs": [
      "La traducción intenta expresar el contenido del texto en otra lengua.",
      "La interpretación explica el sentido que se atribuye a ese contenido dentro de un contexto.",
      "Una traducción puede reflejar una interpretación particular, pero ambas operaciones no deben confundirse."
    ],
    "placeholders": [],
    "category": "comparison",
    "language": "both",
    "level": 3,
    "tags": []
  },
  {
    "id": 203,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Evidencia morfológica",
    "paragraphs": [
      "La evidencia morfológica procede de las características formales de la palabra.",
      "Incluye su lema, categoría, caso, género, número, tiempo, aspecto, modo, voz y persona.",
      "Es especialmente importante para determinar qué análisis son compatibles con la forma."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "evidence:morphology"
    ]
  },
  {
    "id": 204,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Evidencia sintáctica",
    "paragraphs": [
      "La evidencia sintáctica procede de la relación entre las palabras y las cláusulas.",
      "Incluye concordancia, régimen, posición, coordinación, subordinación y estructura de complementación."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "evidence:syntax"
    ]
  },
  {
    "id": 205,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Evidencia léxica",
    "paragraphs": [
      "La evidencia léxica procede de los significados documentados de una palabra y de sus patrones de uso.",
      "No debe confundirse una acepción posible del diccionario con el significado efectivo de una aparición concreta."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "evidence:lexical"
    ]
  },
  {
    "id": 206,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Evidencia contextual",
    "paragraphs": [
      "La evidencia contextual procede del pasaje, el argumento, el género y el uso discursivo.",
      "Debe utilizarse para discriminar interpretaciones compatibles con la gramática."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "evidence:context"
    ]
  },
  {
    "id": 207,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Evidencia comparativa",
    "paragraphs": [
      "La evidencia comparativa procede de construcciones paralelas y usos documentados.",
      "Su fuerza depende de la similitud real entre los ejemplos comparados."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "evidence:comparative"
    ]
  },
  {
    "id": 208,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Explicación de una conclusión sólida",
    "paragraphs": [
      "La interpretación seleccionada cuenta con apoyo convergente de la morfología, la sintaxis y el contexto.",
      "Los elementos principales de la construcción apuntan en una misma dirección y no se observan contradicciones relevantes."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "conclusion:solid"
    ]
  },
  {
    "id": 209,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Explicación de una conclusión probable",
    "paragraphs": [
      "La interpretación seleccionada presenta un respaldo lingüístico favorable, aunque existen aspectos que permiten considerar alternativas.",
      "La aplicación debe identificar qué elementos sustentan la preferencia y qué cuestiones permanecen abiertas."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "conclusion:probable"
    ]
  },
  {
    "id": 210,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Explicación de una conclusión provisional",
    "paragraphs": [
      "Los datos disponibles permiten formular una interpretación inicial, pero no justifican una conclusión firme.",
      "La aplicación debe explicar qué información adicional podría ayudar a resolver la cuestión."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "conclusion:provisional"
    ]
  },
  {
    "id": 211,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Explicación de una ambigüedad real",
    "paragraphs": [
      "La construcción admite más de una interpretación porque determinados elementos formales no permiten distinguir completamente entre ellas.",
      "La aplicación debe describir las alternativas y explicar qué información podría favorecer una de ellas."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "ambiguity:real"
    ]
  },
  {
    "id": 212,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Explicación de una ambigüedad aparente",
    "paragraphs": [
      "Una palabra o forma puede parecer ambigua cuando se examina de manera aislada, pero la construcción completa permite identificar su función.",
      "En estos casos, la aplicación debe resolver la ambigüedad mediante la concordancia, la sintaxis y el contexto."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "ambiguity:apparent"
    ]
  },
  {
    "id": 213,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Diferencia entre empate matemático y empate lingüístico",
    "paragraphs": [
      "Dos interpretaciones pueden recibir la misma valoración numérica por el funcionamiento interno del sistema.",
      "Sin embargo, eso no demuestra que tengan exactamente el mismo respaldo lingüístico.",
      "La aplicación debe evitar presentar un empate matemático como una equivalencia interpretativa objetiva."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "tie:math_vs_linguistic"
    ]
  },
  {
    "id": 214,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Explicación de datos insuficientes",
    "paragraphs": [
      "Cuando la información morfológica, léxica o contextual no permite determinar una función con suficiente seguridad, la aplicación debe indicarlo expresamente.",
      "No debe completar la información mediante suposiciones no verificadas."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "missing_data"
    ]
  },
  {
    "id": 215,
    "part": "XIII",
    "partTitle": "EXPLICACIONES DE EVIDENCIA Y CONFIANZA",
    "section": null,
    "title": "Ausencia de evidencia",
    "paragraphs": [
      "La falta de evidencia a favor de una interpretación no constituye siempre evidencia concluyente en contra.",
      "La aplicación debe distinguir entre una hipótesis que contradice los datos y otra que simplemente no cuenta con suficiente información."
    ],
    "placeholders": [],
    "category": "evidence",
    "language": "both",
    "level": 3,
    "tags": [
      "absence_of_evidence"
    ]
  },
  {
    "id": 216,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre la traducción automática de casos",
    "paragraphs": [
      "No debe asignarse una traducción fija a cada caso griego.",
      "El nominativo, genitivo, dativo y acusativo desempeñan diferentes funciones según la construcción.",
      "La aplicación debe identificar primero la función sintáctica y después seleccionar la traducción adecuada."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:cases"
    ]
  },
  {
    "id": 217,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre el artículo",
    "paragraphs": [
      "La presencia o ausencia de artículo no determina por sí sola la definitud o indefinitud de una expresión.",
      "La aplicación debe considerar la construcción completa."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:article"
    ]
  },
  {
    "id": 218,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre el aspecto verbal",
    "paragraphs": [
      "No debe equipararse automáticamente el aoristo con una acción instantánea ni el presente con una acción que ocurre en el momento de hablar.",
      "La interpretación debe considerar el aspecto, el tiempo, el modo y el contexto."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:aspect"
    ]
  },
  {
    "id": 219,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre la voz verbal",
    "paragraphs": [
      "No debe interpretarse toda forma media como reflexiva ni toda forma pasiva como una acción realizada por un agente externo explícito."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:voice"
    ]
  },
  {
    "id": 220,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre el participio",
    "paragraphs": [
      "No todos los participios expresan tiempo, causa o finalidad.",
      "La función debe identificarse mediante la sintaxis y el contexto."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:participle"
    ]
  },
  {
    "id": 221,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre el infinitivo",
    "paragraphs": [
      "No todos los infinitivos expresan propósito.",
      "Pueden desempeñar funciones nominales, complementarias, finales, consecutivas y otras."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:infinitive"
    ]
  },
  {
    "id": 222,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las preposiciones",
    "paragraphs": [
      "Una preposición no debe interpretarse mediante una equivalencia fija.",
      "El caso, el complemento y la construcción completa son determinantes."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:preposition"
    ]
  },
  {
    "id": 223,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las raíces hebreas",
    "paragraphs": [
      "La raíz de una palabra no determina por sí sola su significado contextual.",
      "El patrón morfológico y el uso léxico son igualmente importantes."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:heb_root"
    ]
  },
  {
    "id": 224,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre los binyanim",
    "paragraphs": [
      "Los binyanim no deben traducirse mediante equivalencias automáticas.",
      "Su función puede variar según la raíz y el uso documentado."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:binyan"
    ]
  },
  {
    "id": 225,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las traducciones españolas",
    "paragraphs": [
      "La estructura del español no reproduce necesariamente la estructura del griego o del hebreo.",
      "Una traducción puede reorganizar palabras sin cambiar la relación fundamental expresada en el original."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:spanish_order"
    ]
  },
  {
    "id": 226,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las doctrinas religiosas",
    "paragraphs": [
      "El análisis lingüístico debe desarrollarse independientemente de las conclusiones doctrinales.",
      "La aplicación no debe favorecer ni rechazar una interpretación por su compatibilidad con una tradición religiosa.",
      "Debe evaluar las formas, las construcciones, los significados documentados y el contexto.",
      "Cuando un texto tenga implicaciones doctrinales, debe separar claramente lo que el idioma expresa de las conclusiones teológicas que diferentes lectores puedan extraer."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:doctrinal_neutrality"
    ]
  },
  {
    "id": 227,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre los diccionarios",
    "paragraphs": [
      "Un diccionario presenta sentidos posibles y usos documentados.",
      "No determina automáticamente cuál de ellos aparece en un versículo concreto."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:lexicon"
    ]
  },
  {
    "id": 228,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las frecuencias",
    "paragraphs": [
      "La frecuencia de una forma o construcción puede aportar información, pero no demuestra por sí sola su significado en una aparición concreta.",
      "La aplicación debe utilizar datos de corpus reales y distinguir frecuencia general de frecuencia contextual."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:frequency"
    ]
  },
  {
    "id": 229,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las reglas gramaticales",
    "paragraphs": [
      "Las reglas gramaticales deben aplicarse dentro de sus condiciones reales.",
      "No deben convertirse tendencias generales en prohibiciones absolutas."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:rules"
    ]
  },
  {
    "id": 230,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre los paralelos bíblicos",
    "paragraphs": [
      "Un pasaje paralelo puede ayudar a comprender otro, pero la similitud temática no garantiza identidad gramatical ni semántica."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:parallels"
    ]
  },
  {
    "id": 231,
    "part": "XIV",
    "partTitle": "ADVERTENCIAS LINGÜÍSTICAS",
    "section": null,
    "title": "Advertencia sobre las reconstrucciones",
    "paragraphs": [
      "Cuando una explicación requiere reconstruir un elemento omitido o una relación implícita, debe identificarse como reconstrucción interpretativa.",
      "No debe presentarse como una palabra que aparece expresamente en el original."
    ],
    "placeholders": [],
    "category": "warning",
    "language": "both",
    "level": 3,
    "tags": [
      "warn:reconstruction"
    ]
  },
  {
    "id": 232,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué el motor seleccionó esta interpretación?",
    "paragraphs": [
      "El motor ha seleccionado esta interpretación porque los elementos gramaticales y sintácticos de la construcción son compatibles con ella y el contexto aporta respaldo adicional.",
      "La explicación debe mostrar cuáles son los elementos decisivos, evitando limitarse a presentar una conclusión sin justificación."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 233,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué se descartó otra interpretación?",
    "paragraphs": [
      "La alternativa examinada presenta una dificultad relacionada con [JUSTIFICACIÓN].",
      "Aunque puede parecer posible al observar una palabra aislada, la construcción completa proporciona elementos que favorecen otra lectura."
    ],
    "placeholders": [
      "JUSTIFICACIÓN"
    ],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 234,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué una palabra tiene más de una traducción?",
    "paragraphs": [
      "Una palabra puede presentar varios sentidos y equivalencias dependiendo de la construcción.",
      "La traducción seleccionada corresponde al uso que mejor se ajusta al pasaje examinado."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 235,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué el orden de las palabras es diferente en español?",
    "paragraphs": [
      "El griego y el hebreo no organizan siempre los constituyentes de la misma manera que el español.",
      "Por ello, una traducción natural puede cambiar el orden de las palabras para conservar la relación sintáctica y el significado."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 236,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué una palabra no se traduce literalmente?",
    "paragraphs": [
      "En ocasiones, la equivalencia literal produce una expresión poco natural o no comunica correctamente la función de la construcción.",
      "La traducción debe conservar el significado y las relaciones gramaticales, no reproducir mecánicamente cada palabra."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 237,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué el motor presenta varias alternativas?",
    "paragraphs": [
      "La forma o construcción permite más de una interpretación lingüísticamente compatible.",
      "El motor presenta las alternativas para mostrar qué aspectos están establecidos y cuáles requieren valoración contextual."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 238,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Por qué una alternativa tiene mayor respaldo?",
    "paragraphs": [
      "La alternativa seleccionada explica mejor la relación entre los elementos de la construcción y se integra con mayor coherencia en el contexto.",
      "La aplicación debe mostrar los argumentos concretos que sustentan esa preferencia."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 239,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una palabra sea sustantivada?",
    "paragraphs": [
      "Significa que una forma que normalmente funciona como adjetivo, participio u otra categoría está desempeñando una función nominal dentro de la construcción."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 240,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que un verbo sea transitivo?",
    "paragraphs": [
      "Un verbo transitivo presenta normalmente una estructura en la que interviene un objeto o participante afectado.",
      "La transitividad debe analizarse según el uso del verbo y no únicamente mediante su traducción española."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 241,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que un verbo sea intransitivo?",
    "paragraphs": [
      "Un verbo intransitivo no requiere necesariamente un objeto directo para completar su construcción básica.",
      "Puede aparecer acompañado de otros complementos sin dejar de ser intransitivo."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 242,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una construcción sea atributiva?",
    "paragraphs": [
      "Significa que un elemento caracteriza o identifica a un sustantivo dentro de una expresión nominal."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 243,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una construcción sea predicativa?",
    "paragraphs": [
      "Significa que un elemento atribuye una característica, identidad o condición a un sujeto u otro referente."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 244,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una cláusula sea subordinada?",
    "paragraphs": [
      "Significa que depende sintáctica o discursivamente de otra cláusula y desempeña una función dentro de una estructura mayor."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 245,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una expresión sea instrumental?",
    "paragraphs": [
      "Significa que identifica el medio mediante el cual se realiza una acción o se produce una situación."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 246,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una expresión sea causal?",
    "paragraphs": [
      "Significa que identifica la razón o causa de una situación."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 247,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una expresión sea consecutiva?",
    "paragraphs": [
      "Significa que presenta un resultado o consecuencia producido por una situación anterior."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 248,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una expresión sea final?",
    "paragraphs": [
      "Significa que presenta el propósito u objetivo de una acción."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 249,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una forma sea ambigua?",
    "paragraphs": [
      "Significa que sus características permiten más de una interpretación y que la forma aislada no basta para resolver la diferencia."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 250,
    "part": "XV",
    "partTitle": "EXPLICACIONES DIDÁCTICAS PARA EL USUARIO",
    "section": null,
    "title": "¿Qué significa que una interpretación sea más probable?",
    "paragraphs": [
      "Significa que cuenta con mayor respaldo de los elementos lingüísticos y contextuales examinados, sin que eso implique necesariamente que todas las demás alternativas sean imposibles."
    ],
    "placeholders": [],
    "category": "didactic",
    "language": "both",
    "level": 1,
    "tags": [
      "didactic"
    ]
  },
  {
    "id": 251,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación general de una palabra",
    "paragraphs": [
      "La palabra [PALABRA], cuyo lema es [LEMA], presenta una forma gramatical que permite identificarla como [CATEGORÍA_GRAMATICAL].",
      "Sus características morfológicas son [CARACTERÍSTICAS].",
      "Dentro de la construcción examinada desempeña la función de [FUNCIÓN].",
      "Esta función se determina mediante su relación con [PALABRA_RELACIONADA] y con la estructura general de la cláusula.",
      "En este contexto, su traducción más adecuada es [TRADUCCIÓN], porque [JUSTIFICACIÓN]."
    ],
    "placeholders": [
      "PALABRA",
      "LEMA",
      "CATEGORÍA_GRAMATICAL",
      "CARACTERÍSTICAS",
      "FUNCIÓN",
      "PALABRA_RELACIONADA",
      "TRADUCCIÓN",
      "JUSTIFICACIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:word"
    ]
  },
  {
    "id": 252,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de un sustantivo",
    "paragraphs": [
      "El sustantivo [PALABRA] pertenece al lema [LEMA] y aparece en [CASO], [GÉNERO] y [NÚMERO].",
      "Su caso permite examinar su relación sintáctica con los demás elementos, pero no determina por sí solo una traducción específica.",
      "En esta construcción funciona como [FUNCIÓN], relacionado con [PALABRA_RELACIONADA]."
    ],
    "placeholders": [
      "PALABRA",
      "LEMA",
      "CASO",
      "GÉNERO",
      "NÚMERO",
      "FUNCIÓN",
      "PALABRA_RELACIONADA"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:noun"
    ]
  },
  {
    "id": 253,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de un verbo",
    "paragraphs": [
      "La forma verbal [PALABRA] procede del lema [LEMA].",
      "Su morfología indica [TIEMPO], [MODO], [VOZ], [PERSONA] y [NÚMERO].",
      "El aspecto verbal presenta la situación desde una perspectiva [EXPLICACIÓN_ASPECTUAL].",
      "Dentro de la cláusula funciona como [FUNCIÓN].",
      "Su interpretación debe considerar también los complementos y participantes que acompañan al verbo."
    ],
    "placeholders": [
      "PALABRA",
      "LEMA",
      "TIEMPO",
      "MODO",
      "VOZ",
      "PERSONA",
      "NÚMERO",
      "EXPLICACIÓN_ASPECTUAL",
      "FUNCIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:verb"
    ]
  },
  {
    "id": 254,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de un adjetivo",
    "paragraphs": [
      "El adjetivo [PALABRA] procede del lema [LEMA] y presenta concordancia en [GÉNERO], [NÚMERO] y [CASO].",
      "Su función es [FUNCIÓN].",
      "Modifica o caracteriza a [PALABRA_RELACIONADA] y aporta la información semántica de [SIGNIFICADO_CONTEXTUAL]."
    ],
    "placeholders": [
      "PALABRA",
      "LEMA",
      "GÉNERO",
      "NÚMERO",
      "CASO",
      "FUNCIÓN",
      "PALABRA_RELACIONADA",
      "SIGNIFICADO_CONTEXTUAL"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:adjective"
    ]
  },
  {
    "id": 255,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de un participio",
    "paragraphs": [
      "La forma [PALABRA] es un participio derivado del lema [LEMA].",
      "Su morfología presenta [ASPECTO], [VOZ], [GÉNERO], [NÚMERO] y [CASO].",
      "Como forma verbal conserva la capacidad de expresar una situación y relacionarse con complementos.",
      "Como forma adjetival establece una relación de concordancia con [PALABRA_RELACIONADA].",
      "En este pasaje su función es [FUNCIÓN], con un valor contextual [VALOR_CONTEXTUAL]."
    ],
    "placeholders": [
      "PALABRA",
      "LEMA",
      "ASPECTO",
      "VOZ",
      "GÉNERO",
      "NÚMERO",
      "CASO",
      "PALABRA_RELACIONADA",
      "FUNCIÓN",
      "VALOR_CONTEXTUAL"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:participle"
    ]
  },
  {
    "id": 256,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de un infinitivo",
    "paragraphs": [
      "La forma [PALABRA] es un infinitivo del lema [LEMA].",
      "Se integra en la construcción [CONSTRUCCIÓN] y desempeña la función de [FUNCIÓN].",
      "Su relación con [VERBO_PRINCIPAL] permite interpretar la expresión como [INTERPRETACIÓN]."
    ],
    "placeholders": [
      "PALABRA",
      "LEMA",
      "CONSTRUCCIÓN",
      "FUNCIÓN",
      "VERBO_PRINCIPAL",
      "INTERPRETACIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:infinitive"
    ]
  },
  {
    "id": 257,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de un sintagma preposicional",
    "paragraphs": [
      "La expresión [CONSTRUCCIÓN] está formada por la preposición [PREPOSICIÓN] y su complemento [COMPLEMENTO].",
      "La preposición establece una relación de [RELACIÓN_SEMÁNTICA].",
      "El caso del complemento y su relación con [VERBO_PRINCIPAL] favorecen la interpretación [INTERPRETACIÓN]."
    ],
    "placeholders": [
      "CONSTRUCCIÓN",
      "PREPOSICIÓN",
      "COMPLEMENTO",
      "RELACIÓN_SEMÁNTICA",
      "VERBO_PRINCIPAL",
      "INTERPRETACIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:preposition"
    ]
  },
  {
    "id": 258,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de una coordinación",
    "paragraphs": [
      "La construcción [CONSTRUCCIÓN] coordina [ELEMENTO_A] con [ELEMENTO_B].",
      "Ambos elementos mantienen una relación sintáctica de [RELACIÓN].",
      "La aplicación identifica el alcance de la coordinación mediante la concordancia y la estructura de la cláusula."
    ],
    "placeholders": [
      "CONSTRUCCIÓN",
      "ELEMENTO_A",
      "ELEMENTO_B",
      "RELACIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:coordination"
    ]
  },
  {
    "id": 259,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de una subordinación",
    "paragraphs": [
      "La cláusula [CLÁUSULA] depende de [CLÁUSULA_PRINCIPAL].",
      "Su función es [FUNCIÓN_SUBORDINADA].",
      "La relación entre ambas cláusulas es [RELACIÓN].",
      "Por ello, la expresión debe interpretarse como parte de una estructura sintáctica integrada y no como una oración independiente."
    ],
    "placeholders": [
      "CLÁUSULA",
      "CLÁUSULA_PRINCIPAL",
      "FUNCIÓN_SUBORDINADA",
      "RELACIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:subordination"
    ]
  },
  {
    "id": 260,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de una ambigüedad",
    "paragraphs": [
      "La construcción permite considerar dos interpretaciones:",
      "La primera, [HIPÓTESIS_A], se apoya en [EVIDENCIA_A].",
      "La segunda, [HIPÓTESIS_B], se apoya en [EVIDENCIA_B].",
      "La diferencia principal está en [DIFERENCIA].",
      "El contexto favorece [RESULTADO], aunque [LIMITACIÓN] debe mantenerse como una cuestión abierta."
    ],
    "placeholders": [
      "HIPÓTESIS_A",
      "EVIDENCIA_A",
      "HIPÓTESIS_B",
      "EVIDENCIA_B",
      "DIFERENCIA",
      "RESULTADO",
      "LIMITACIÓN"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:ambiguity"
    ]
  },
  {
    "id": 261,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de una interpretación descartada",
    "paragraphs": [
      "La interpretación [HIPÓTESIS] se ha descartado porque presenta una incompatibilidad con [ELEMENTO_GRAMATICAL].",
      "La dificultad no procede de una preferencia doctrinal ni de una traducción determinada, sino de la relación lingüística que establece la construcción."
    ],
    "placeholders": [
      "HIPÓTESIS",
      "ELEMENTO_GRAMATICAL"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:discarded"
    ]
  },
  {
    "id": 262,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de una traducción",
    "paragraphs": [
      "La traducción [TRADUCCIÓN] intenta conservar la relación expresada por [CONSTRUCCIÓN].",
      "Para ello utiliza [DECISIÓN_DE_TRADUCCIÓN].",
      "Aunque no reproduce necesariamente el orden original, mantiene [RELACIÓN_SEMÁNTICA_O_SINTÁCTICA]."
    ],
    "placeholders": [
      "TRADUCCIÓN",
      "CONSTRUCCIÓN",
      "DECISIÓN_DE_TRADUCCIÓN",
      "RELACIÓN_SEMÁNTICA_O_SINTÁCTICA"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:translation"
    ]
  },
  {
    "id": 263,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación de una diferencia entre traducciones",
    "paragraphs": [
      "Las traducciones [TRADUCCIÓN_A] y [TRADUCCIÓN_B] presentan una diferencia en [ELEMENTO].",
      "La diferencia puede proceder de [CAUSA].",
      "El texto original permite identificar [DATO_GRAMATICAL], mientras que la elección entre ambas formulaciones requiere considerar [CONTEXTO]."
    ],
    "placeholders": [
      "TRADUCCIÓN_A",
      "TRADUCCIÓN_B",
      "ELEMENTO",
      "CAUSA",
      "DATO_GRAMATICAL",
      "CONTEXTO"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:translation_diff"
    ]
  },
  {
    "id": 264,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Explicación del contexto",
    "paragraphs": [
      "La expresión [PALABRA_O_CONSTRUCCIÓN] debe interpretarse dentro del desarrollo del pasaje.",
      "Los elementos anteriores establecen [RELACIÓN].",
      "Los elementos posteriores desarrollan [RELACIÓN].",
      "Esta conexión contextual favorece la interpretación [RESULTADO]."
    ],
    "placeholders": [
      "PALABRA_O_CONSTRUCCIÓN",
      "RELACIÓN",
      "RESULTADO"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:context"
    ]
  },
  {
    "id": 265,
    "part": "XVI",
    "partTitle": "PLANTILLAS PARA EXPLICACIONES DINÁMICAS",
    "section": null,
    "title": "Conclusión general del análisis",
    "paragraphs": [
      "El análisis de [PALABRA_O_CONSTRUCCIÓN] permite establecer que [CONCLUSIÓN_GRAMATICAL].",
      "La estructura sintáctica indica [CONCLUSIÓN_SINTÁCTICA].",
      "El significado contextual favorece [CONCLUSIÓN_SEMÁNTICA].",
      "Por tanto, la traducción [TRADUCCIÓN] cuenta con respaldo lingüístico debido a [JUSTIFICACIÓN].",
      "La principal cuestión que permanece abierta es [CUESTIÓN_PENDIENTE]."
    ],
    "placeholders": [
      "PALABRA_O_CONSTRUCCIÓN",
      "CONCLUSIÓN_GRAMATICAL",
      "CONCLUSIÓN_SINTÁCTICA",
      "CONCLUSIÓN_SEMÁNTICA",
      "TRADUCCIÓN",
      "JUSTIFICACIÓN",
      "CUESTIÓN_PENDIENTE"
    ],
    "category": "template",
    "language": "both",
    "level": 2,
    "tags": [
      "tpl:conclusion"
    ]
  },
  {
    "id": 266,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: análisis confirmado",
    "paragraphs": [
      "La estructura gramatical está suficientemente identificada. La forma, la concordancia y la relación sintáctica permiten establecer su función dentro de la cláusula."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:confirmed"
    ]
  },
  {
    "id": 267,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: análisis favorecido",
    "paragraphs": [
      "La interpretación seleccionada cuenta con el respaldo más sólido entre las alternativas examinadas. Los elementos gramaticales y el contexto favorecen esta lectura."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:favored"
    ]
  },
  {
    "id": 268,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: análisis con alternativas",
    "paragraphs": [
      "La construcción permite más de una interpretación. Se muestran las alternativas que cuentan con respaldo lingüístico y las diferencias que existen entre ellas."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:alternatives"
    ]
  },
  {
    "id": 269,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: análisis limitado",
    "paragraphs": [
      "Los datos disponibles permiten identificar algunas características de la construcción, pero no son suficientes para determinar con seguridad todos sus matices."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:limited"
    ]
  },
  {
    "id": 270,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: información morfológica incompleta",
    "paragraphs": [
      "La forma examinada presenta información insuficiente para establecer una identificación morfológica completa. Se requiere verificar el texto fuente o los datos del corpus."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:incomplete_morph"
    ]
  },
  {
    "id": 271,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: función sintáctica pendiente",
    "paragraphs": [
      "La categoría morfológica está identificada, pero la función sintáctica requiere examinar una unidad mayor de la oración."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:pending_syntax"
    ]
  },
  {
    "id": 272,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: alternativa no compatible",
    "paragraphs": [
      "La alternativa examinada no resulta compatible con una característica obligatoria de la forma o de la construcción."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:incompatible"
    ]
  },
  {
    "id": 273,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: diferencia de traducción",
    "paragraphs": [
      "La diferencia observada corresponde a una decisión de traducción y no necesariamente a una diferencia en el texto original."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:translation_diff"
    ]
  },
  {
    "id": 274,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: ambigüedad morfológica",
    "paragraphs": [
      "La forma superficial admite más de una identificación morfológica. La construcción y el contexto deben utilizarse para evaluar las posibilidades."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:ambig_morph"
    ]
  },
  {
    "id": 275,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: ambigüedad sintáctica",
    "paragraphs": [
      "La forma morfológica está identificada, pero existen varias relaciones sintácticas posibles."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:ambig_syntax"
    ]
  },
  {
    "id": 276,
    "part": "XVII",
    "partTitle": "PLANTILLAS DE RESULTADOS PARA LA INTERFAZ",
    "section": null,
    "title": "Resultado: ambigüedad semántica",
    "paragraphs": [
      "La construcción permite más de un matiz de significado. El contexto ayuda a evaluar cuál corresponde mejor al pasaje."
    ],
    "placeholders": [],
    "category": "result",
    "language": "both",
    "level": 1,
    "tags": [
      "res:ambig_semantic"
    ]
  }
];

const ENTRY_INDEX = new Map(MASTER_EXPLANATION_ENTRIES.map((e) => [e.id, e]));
const TAG_INDEX = new Map();
for (const entry of MASTER_EXPLANATION_ENTRIES) {
  for (const tag of entry.tags || []) {
    if (!TAG_INDEX.has(tag)) TAG_INDEX.set(tag, []);
    TAG_INDEX.get(tag).push(entry);
  }
}

/**
 * Permite ampliar la biblioteca dinámicamente sin modificar el motor principal.
 */
export function registerExplanationEntry(entry) {
  if (!entry || entry.id == null || !entry.title || !Array.isArray(entry.paragraphs)) {
    throw new Error("Entrada de explicación inválida: se requieren id, title y paragraphs[].");
  }
  const normalized = {
    id: entry.id,
    part: entry.part || "EXT",
    partTitle: entry.partTitle || "EXTENSIÓN",
    section: entry.section || null,
    title: String(entry.title),
    category: entry.category || "general",
    language: entry.language || "both",
    level: entry.level || 2,
    tags: Array.isArray(entry.tags) ? [...entry.tags] : [],
    placeholders: Array.isArray(entry.placeholders) ? [...entry.placeholders] : [],
    paragraphs: entry.paragraphs.map((p) => String(p))
  };
  ENTRY_INDEX.set(normalized.id, normalized);
  for (const tag of normalized.tags) {
    if (!TAG_INDEX.has(tag)) TAG_INDEX.set(tag, []);
    const list = TAG_INDEX.get(tag);
    const idx = list.findIndex((x) => x.id === normalized.id);
    if (idx >= 0) list[idx] = normalized;
    else list.push(normalized);
  }
  return normalized;
}

export function getExplanationEntry(id) {
  return ENTRY_INDEX.get(id) || null;
}

export function getExplanationsByTag(tag, language = null) {
  const list = TAG_INDEX.get(tag) || [];
  if (!language) return list;
  return list.filter((e) => e.language === "both" || e.language === language);
}

export function getExplanationsByCategory(category, language = null) {
  return MASTER_EXPLANATION_ENTRIES.filter((e) =>
    e.category === category && (!language || e.language === "both" || e.language === language)
  );
}

export const EXPLANATION_LIBRARY_STATS = Object.freeze({
  totalEntries: MASTER_EXPLANATION_ENTRIES.length,
  greekEntries: MASTER_EXPLANATION_ENTRIES.filter((e) => e.language === "greek").length,
  hebrewEntries: MASTER_EXPLANATION_ENTRIES.filter((e) => e.language === "hebrew").length,
  sharedEntries: MASTER_EXPLANATION_ENTRIES.filter((e) => e.language === "both").length
});

/**
 * Glosario accesible para explicar términos técnicos en su primera aparición
 * (PARTE XVIII de la Biblioteca Maestra).
 */
export const GLOSSARY_TERMS = Object.freeze([
  { key: "anartro", match: /\banartr[oa]s?\b/i, term: "Anartro", definition: "Sustantivo que aparece sin artículo definido en el texto original; no significa automáticamente que sea indefinido." },
  { key: "predicativo", match: /\bpredicativ[oa]s?\b/i, term: "Predicativo", definition: "Elemento que atribuye una característica, condición o identidad a un sujeto u otro referente." },
  { key: "atributivo", match: /\batributiv[oa]s?\b/i, term: "Atributivo", definition: "Elemento que describe o especifica directamente a un sustantivo dentro de la misma expresión nominal." },
  { key: "sustantivado", match: /\bsustantivad[oa]s?\b/i, term: "Sustantivado", definition: "Adjetivo, participio, infinitivo u otra forma que funciona como sustantivo dentro de la oración." },
  { key: "instrumental", match: /\binstrumental(?:es)?\b/i, term: "Instrumental", definition: "Expresión que indica el medio o herramienta mediante el cual se realiza una acción." },
  { key: "consecutivo", match: /\bconsecutiv[oa]s?\b/i, term: "Consecutivo", definition: "Expresión que señala el resultado o consecuencia que se deriva de otra situación." },
  { key: "aspecto perfectivo", match: /\baspecto\s+perfectiv[oa]\b|\bperfectiv[oa]\b/i, term: "Aspecto perfectivo", definition: "Forma de presentar una acción como un todo completo, sin enfocarse en sus fases internas." },
  { key: "aspecto imperfectivo", match: /\baspecto\s+imperfectiv[oa]\b|\bimperfectiv[oa]\b/i, term: "Aspecto imperfectivo", definition: "Forma de presentar una acción como proceso en desarrollo, habitual o repetido." },
  { key: "aposición", match: /\baposici[oó]n\b/i, term: "Aposición", definition: "Expresión colocada junto a otra para identificarla, explicarla o precisarla con respecto al mismo referente." },
  { key: "elipsis", match: /\belipsis\b|\bel[ií]ptic[oa]s?\b/i, term: "Elipsis", definition: "Omisión de una palabra que el contexto o la estructura gramatical permiten sobreentender." },
  { key: "binyan", match: /\bbinyan(?:im)?\b/i, term: "Binyan", definition: "Patrón verbal del hebreo que modifica la voz, la relación con los participantes o el sentido de la raíz." },
  { key: "estado constructo", match: /\b(?:estado\s+constructo|cadena\s+constructa|constructo)\b/i, term: "Estado constructo", definition: "Unión gramatical entre dos o más sustantivos hebreos donde el primero queda ligado al siguiente." },
  { key: "wayyiqtol", match: /\bwayyiqtol\b/i, term: "Wayyiqtol", definition: "Forma verbal hebrea con waw narrativa muy usada para encadenar acontecimientos en un relato." },
  { key: "weqatal", match: /\bweqatal\b/i, term: "Weqatal", definition: "Forma verbal hebrea de secuencia usada en instrucciones, predicciones o desarrollos posteriores." },
  { key: "sincretismo", match: /\bsincretismo\b|medias\s+y\s+pasivas\s+coincidentes/i, term: "Formas coincidentes", definition: "Una misma terminación gramatical sirve para más de una función (por ejemplo, voz media o pasiva)." },
  { key: "paralelismo", match: /\bparalelismo\b/i, term: "Paralelismo", definition: "Recurso poético hebreo en el que dos o más líneas se repiten, desarrollan o contrastan entre sí." }
]);

/**
 * Sustituye variables entre corchetes ([PALABRA], [LEMA], etc.) con datos reales.
 * Regla de honestidad: nunca deja marcadores literales en la salida ni inventa
 * valores faltantes. Si una oración requiere un marcador ausente, se omite.
 */
export function resolveTemplatePlaceholders(paragraphsOrText, values = {}) {
  const list = Array.isArray(paragraphsOrText) ? paragraphsOrText : [String(paragraphsOrText || "")];
  const resolved = [];
  for (const rawPara of list) {
    const tokens = [...rawPara.matchAll(/\[([A-ZÁÉÍÓÚÑ_]+)\]/g)];
    let skip = false;
    let out = rawPara;
    for (const m of tokens) {
      const key = m[1];
      const val = values[key];
      if (val === undefined || val === null || String(val).trim() === "") {
        skip = true;
        break;
      }
      out = out.split(m[0]).join(String(val).trim());
    }
    if (!skip) {
      // Garantizar que ningún marcador residual [VAR] llegue a la interfaz
      const cleaned = out.replace(/\[[A-ZÁÉÍÓÚÑ_]+\]/g, "").replace(/\s{2,}/g, " ").trim();
      if (cleaned) resolved.push(cleaned);
    }
  }
  return resolved;
}

/**
 * Detecta términos técnicos presentes en los textos visibles que aún no han
 * sido explicados en esta vista, para mostrar definiciones breves una sola vez.
 */
export function detectGlossaryTerms(texts = [], alreadyShownKeys = new Set()) {
  const combined = (Array.isArray(texts) ? texts : [String(texts || "")]).join(" ");
  if (!combined) return [];
  const found = [];
  for (const item of GLOSSARY_TERMS) {
    if (alreadyShownKeys.has(item.key)) continue;
    if (item.match.test(combined)) {
      alreadyShownKeys.add(item.key);
      found.push({ key: item.key, term: item.term, definition: item.definition });
    }
  }
  return found;
}
