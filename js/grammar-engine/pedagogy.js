/**
 * Sistema H: Explicaciones pedagógicas de dos niveles (Sencilla + Técnica)
 * y desplegables progresivos conectados directamente a las 54 reglas de
 * data/greek_grammar_rules.json y al glosario de syntax-analyzer.js.
 */

const FEATURE_PEDAGOGY = {
  case: {
    nominativo: {
      simple: 'Señala de quién o de qué habla la frase (el protagonista o sujeto), o la descripción que se iguala con él mediante «ser/estar».',
      technical: 'Caso recto principal: marca sujeto de verbo finito, predicado nominal con verbos copulativos, aposición o nominativo titular/apelativo.',
      whyItMatters: 'En griego el orden de las palabras es flexible; confirmar el nominativo evita confundir al sujeto con el objeto.',
      commonMistake: 'Creer que la primera palabra de la oración siempre es el sujeto.',
      example: { text: 'ὁ λόγος', ref: 'Juan 1:1', note: 'Artículo + sustantivo en nominativo singular masculino funcionando como sujeto.' },
      relatedRuleIds: ['caso_nominativo', 'regla_colwell_predicado']
    },
    genitivo: {
      simple: 'El genitivo ayuda a entender cómo se relaciona un sustantivo con otro. Muchas veces expresa posesión («de»), pero no siempre significa que algo pertenece literalmente a alguien.',
      technical: 'Caso oblicuo que expresa dependencia nominal, origen, pertenencia, partición, contenido, comparación, tiempo/espacio o función subjetiva/objetiva.',
      whyItMatters: 'Define qué vínculo semántico une a dos nombres (por ejemplo, origen, cualidad, agente o relación).',
      commonMistake: 'Traducir mecánicamente todo genitivo como posesión literal («dueño de»).',
      example: { text: 'πνεῦμα θεοῦ', ref: 'Génesis 1:2 (LXX)', note: 'Genitivo de relación/origen dependiente de πνεῦμα.' },
      relatedRuleIds: ['caso_genitivo', 'genitivo_absoluto']
    },
    dativo: {
      simple: 'Cumple tres trabajos frecuentes que en español expresamos con «a/para» (destinatario), «con/por» (herramienta o medio) o «en» (lugar o esfera).',
      technical: 'Caso sincrético que reúne valores de dativo propio (objeto indirecto/interés), instrumental (medio/causa/modo) y locativo (ubicación/esfera/tiempo puntual).',
      whyItMatters: 'Un dativo sin preposición obliga a evaluar cuál de esos tres valores encaja mejor con el verbo y el contexto.',
      commonMistake: 'Asumir que todo dativo equivale exclusivamente a «para» o a «en».',
      example: { text: 'Τῇ γὰρ χάριτί', ref: 'Efesios 2:8', note: 'Dativo sin preposición con valor instrumental/base («por gracia»).' },
      relatedRuleIds: ['caso_dativo']
    },
    acusativo: {
      simple: 'Marca casi siempre quién o qué recibe directamente la acción del verbo (como «los platos» en «lavó los platos»). También indica duración o extensión.',
      technical: 'Caso del objeto directo de verbos transitivos, doble acusativo, extensión temporal/espacial, respeto y sujeto lógico del infinitivo.',
      whyItMatters: 'Distingue el objeto de la acción respecto del sujeto incluso cuando el objeto aparece al principio de la frase.',
      commonMistake: 'Suponer que todo verbo exige acusativo para su complemento (algunos rigen genitivo o dativo).',
      example: { text: 'τὸν κόσμον', ref: 'Juan 3:16', note: 'Objeto directo de ἠγάπησεν.' },
      relatedRuleIds: ['caso_acusativo']
    },
    vocativo: {
      simple: 'Es la forma usada para llamar directamente a alguien por su nombre o título («Señor», «Padre», «hermanos»).',
      technical: 'Caso de apelación o invocación directa. En plural coincide siempre con el nominativo.',
      whyItMatters: 'Indica que la frase se dirige directamente a un interlocutor en segunda persona.',
      commonMistake: 'Confundir un vocativo plural con el sujeto de la oración.',
      example: { text: 'πάτερ ἡμῶν', ref: 'Mateo 6:9', note: 'Vocativo singular de πατήρ.' },
      relatedRuleIds: ['caso_vocativo']
    }
  },
  tense: {
    presente: {
      simple: 'Muestra una acción vista por dentro, como un video en marcha: en desarrollo, habitual o repetida.',
      technical: 'Tema verbal de aspecto imperfectivo. En indicativo suele expresar tiempo presente (continuo, gnómico o histórico).',
      whyItMatters: 'Ayuda a notar si el autor destaca un proceso o práctica continua en lugar de un hecho cerrado.',
      commonMistake: 'Suponer que fuera del indicativo (participio/imperativo) el «presente» indica tiempo actual.',
      relatedRuleIds: ['tiempo_presente', 'aspecto_verbal_intro']
    },
    imperfecto: {
      simple: 'Es un video del pasado: muestra algo que estaba ocurriendo, se repetía o servía de escenario de fondo.',
      technical: 'Pasado de aspecto imperfectivo (solo modo indicativo). Expresa acción continua, iterativa, conativa o de trasfondo.',
      whyItMatters: 'Distingue el telón de fondo continuo frente a eventos puntuales narrados en aoristo.',
      commonMistake: 'Afirmar que el imperfecto siempre significa una acción interminable o inconclusa.',
      example: { text: 'ἦν ὁ λόγος', ref: 'Juan 1:1', note: 'Imperfecto de εἰμί que presenta existencia continua en el pasado.' },
      relatedRuleIds: ['tiempo_imperfecto', 'aspecto_verbal_intro']
    },
    aoristo: {
      simple: 'Funciona como una fotografía global de toda la acción: la presenta completa como un bloque, sin detenerse en su desarrollo interno.',
      technical: 'Aspecto perfectivo/global. En indicativo suele corresponder al pasado simple; en otros modos no codifica tiempo pasado por sí solo.',
      whyItMatters: 'Evita leer significados exagerados como «instantáneo» o «de una vez por todas» cuando el texto solo resume el hecho.',
      commonMistake: 'Traducir todo aoristo como algo ocurrido en un solo instante.',
      relatedRuleIds: ['tiempo_aoristo', 'aspecto_verbal_intro']
    },
    pluscuamperfecto: {
      simple: 'Igual que el perfecto, pero ubicado en el pasado: un resultado que ya había quedado vigente antes de otro hecho.',
      technical: 'Forma estativa con referencia temporal anterior (pasado del perfecto).',
      whyItMatters: 'Aclara la secuencia previa de estados en la narración.',
      commonMistake: 'Ignorar la idea de estado previo ya establecido.',
      relatedRuleIds: ['tiempo_perfecto_pluscuam']
    },
    perfecto: {
      simple: 'Combina un hecho ya completado con su resultado todavía vigente («está escrito», «ha quedado firme»).',
      technical: 'Aspecto estativo (en indicativo suele focalizar un estado resultante presente tras una acción previa).',
      whyItMatters: 'Señala que la consecuencia del acto sigue activa en el momento del relato.',
      commonMistake: 'Leerlo simplemente como un pasado simple igual al aoristo.',
      relatedRuleIds: ['tiempo_perfecto_pluscuam', 'aspecto_verbal_intro']
    },
    futuro: {
      simple: 'Apunta hacia adelante: predicciones, promesas, expectativas o mandatos solemnes («no matarás»).',
      technical: 'Forma verbal prospectiva/posterior (expectativa, volición o futuro gnómico/imperativo).',
      whyItMatters: 'Identifica lo que el hablante proyecta como posterior al momento de enunciación.',
      commonMistake: 'Tratar todo futuro como profecía técnica sin verificar si es mandato o consecuencia general.',
      relatedRuleIds: ['tiempo_futuro']
    }
  },
  voice: {
    activa: {
      simple: 'El sujeto es quien realiza la acción.',
      technical: 'Voz activa: el sujeto gramatical coincide con el agente o experimentador principal.',
      whyItMatters: 'Muestra directamente quién lleva la iniciativa en la cláusula.',
      commonMistake: 'Confundir el sujeto activo cuando hay otro nombre colocado al inicio por énfasis.',
      relatedRuleIds: ['voces_verbales']
    },
    'media/pasiva': {
      simple: 'Esta forma comparte la misma terminación para voz media y pasiva: el contexto decide si el sujeto actúa con interés propio o recibe la acción.',
      technical: 'Sincretismo morfológico de media/pasiva (presente, imperfecto y perfecto): su interpretación (media, deponente o pasiva) depende de la valencia verbal y el contexto.',
      whyItMatters: 'Exige observar si existe agente con ὑπό («por») o si el verbo tiene uso léxico deponente.',
      commonMistake: 'Suponer automáticamente sentido pasivo cuando se trata de un verbo deponente activo.',
      relatedRuleIds: ['voces_verbales']
    },
    media: {
      simple: 'El sujeto participa con especial implicación o interés propio en la acción.',
      technical: 'Voz media: destaca afectación o interés del sujeto (a veces léxicamente deponente en traducciones activas).',
      whyItMatters: 'En ciertos verbos matiza beneficio personal, decisión propia o reciprocidad.',
      commonMistake: 'Traducir toda voz media como reflexiva («se hizo a sí mismo»).',
      relatedRuleIds: ['voces_verbales']
    },
    pasiva: {
      simple: 'El sujeto recibe la acción realizada por otro agente (a veces implícito).',
      technical: 'Voz pasiva: promueve al paciente/tema a sujeto sintáctico; el agente puede expresarse con ὑπό + genitivo o permanecer tácito.',
      whyItMatters: 'Ayuda a identificar quién ejecuta realmente la acción cuando no es el sujeto gramatical.',
      commonMistake: 'Pensar que en voz pasiva el sujeto realiza la acción.',
      relatedRuleIds: ['voces_verbales']
    }
  },
  mood: {
    indicativo: {
      simple: 'Presenta una afirmación o pregunta como un hecho de la realidad.',
      technical: 'Modo de la factualidad/aserción; único modo griego que expresa tiempo absoluto de forma sistemática.',
      whyItMatters: 'Permite leer el tiempo verbal (pasado, presente, futuro) con valor temporal más directo.',
      commonMistake: 'Aplicar reglas de tiempo absoluto a los modos no indicativos.',
      relatedRuleIds: ['modos_verbales']
    },
    subjuntivo: {
      simple: 'Expresa meta («para que»), posibilidad («si acaso»), duda o exhortación («hagamos»).',
      technical: 'Modo de contingencia/irrealidad potencial, frecuente tras ἵνα, ὅπως, ἐάν y en prohibiciones con μή + aoristo.',
      whyItMatters: 'Avisa que el enunciado no describe un hecho ya asegurado, sino un objetivo o escenario posible.',
      commonMistake: 'Traducir un subjuntivo con certeza factual de indicativo.',
      relatedRuleIds: ['modos_verbales', 'clausulas_proposito_resultado', 'prohibiciones_imperativo_subjuntivo']
    },
    imperativo: {
      simple: 'Expresa una orden, instrucción, consejo firme o súplica.',
      technical: 'Modo volitivo de mandato o petición (en 2.ª y 3.ª persona).',
      whyItMatters: 'Distingue una instrucción directa de una descripción de hechos.',
      commonMistake: 'Asumir que presente vs aoristo en imperativo cambia el «cuándo»; en realidad enfoca el aspecto.',
      relatedRuleIds: ['modos_verbales', 'prohibiciones_imperativo_subjuntivo']
    },
    optativo: {
      simple: 'Expresa un deseo intenso o una posibilidad muy remota («¡de ningún modo suceda!»).',
      technical: 'Modo optativo residual en koiné (volitivo, potencial o indirecto).',
      whyItMatters: 'Marca énfasis afectivo o hipotético en construcciones poco frecuentes.',
      commonMistake: 'Pasar por alto su fuerza expresiva.',
      relatedRuleIds: ['modos_verbales']
    },
    infinitivo: {
      simple: 'Nombra la acción pura sin persona ni número («amar», «ir», «ver»). Puede completar otro verbo o formar cláusulas con artículo.',
      technical: 'Sustantivo verbal invariable; su sujeto lógico suele ir en acusativo. Articulado con preposición expresa tiempo, causa o meta.',
      whyItMatters: 'Identifica complementos verbales y cláusulas subordinadas compactas.',
      commonMistake: 'Atribuir tiempo pasado/presente automático al infinitivo griego.',
      relatedRuleIds: ['infinitivo_usos', 'infinitivo_articular_tiempo']
    },
    participio: {
      simple: 'Es una palabra híbrida: mitad verbo (tiene acción/aspecto y voz) y mitad adjetivo (concuerda con un nombre o se vuelve sustantivo con «el que…»).',
      technical: 'Adjetivo verbal con tiempo/aspecto y voz, más caso/género/número. Usos: atributivo, sustantivado, adverbial/circunstancial o perifrástico.',
      whyItMatters: 'Define si el participio describe a alguien («el que cree») o explica el cuándo/cómo/por qué del verbo principal.',
      commonMistake: 'Tratar el participio siempre como una acción principal independiente.',
      relatedRuleIds: ['participio_usos', 'genitivo_absoluto', 'construccion_perifrastica']
    }
  },
  binyan: {
    qal: {
      simple: 'Es el molde básico y sencillo del verbo hebreo: expresa la acción simple («creó», «dijo», «vio»).',
      technical: 'Binyan Qal (G-stem): tema simple activo (ocasionalmente estativo).',
      whyItMatters: 'Sirve como base para comparar los otros moldes (causativo, intensivo, reflexivo o pasivo).',
      commonMistake: 'Suponer que Qal siempre indica acción física intensa.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    niphal: {
      simple: 'Suele volver la acción pasiva («fue hecho»), reflexiva («se guardó») o de entrada en un estado.',
      technical: 'Binyan Niphal (N-stem): voz media/pasiva/reflexiva del tema simple.',
      whyItMatters: 'Cambia quién es el protagonista respecto al verbo simple en Qal.',
      commonMistake: 'Traducirlo siempre como pasivo estricto cuando el verbo tiene uso reflexivo o intransitivo.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    piel: {
      simple: 'A menudo da un matiz intensivo, repetido, declarativo o transitivo a la raíz.',
      technical: 'Binyan Piel (D-stem): tema activo con geminación de la segunda radical; valores factitivo, intensivo, denominativo o resultativo.',
      whyItMatters: 'Puede cambiar drásticamente el sentido léxico de una raíz respecto a Qal (p. ej. «hablar» vs «ordenar/destruir»).',
      commonMistake: 'Enseñar que Piel significa automáticamente «intensidad emocional».',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    pual: {
      simple: 'Es la pareja pasiva del molde Piel.',
      technical: 'Binyan Pual (Dp-stem): pasivo correspondiente al Piel.',
      whyItMatters: 'Muestra que el sujeto recibe la acción expresada por la raíz en tema D.',
      commonMistake: 'Ignorar su relación con el Piel.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    hiphil: {
      simple: 'Suele significar «hacer que otro haga» la acción (causativo) o declararla/mostrarla.',
      technical: 'Binyan Hiphil (H-stem): tema causativo/factitivo activo (y a veces estativo/denominativo).',
      whyItMatters: 'Explica por qué la misma raíz pasa de «vivir» a «hacer vivir» o de «oír» a «proclamar».',
      commonMistake: 'Forzar una traducción «hacer que…» en verbos que en Hiphil son ya léxicamente intransitivos o declarativos.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    hophal: {
      simple: 'Es la pareja pasiva del molde Hiphil («fue hecho que…»).',
      technical: 'Binyan Hophal (Hp-stem): pasivo del tema causativo Hiphil.',
      whyItMatters: 'Identifica a quien recibe una acción causativa.',
      commonMistake: 'Confundirlo con el pasivo simple.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    hithpael: {
      simple: 'Suele indicar una acción hecha sobre uno mismo (reflexiva), recíproca o reiterada.',
      technical: 'Binyan Hithpael (HtD-stem): tema reflexivo, recíproco o iterativo.',
      whyItMatters: 'Resalta que el sujeto se implica o se dirige la acción a sí mismo.',
      commonMistake: 'Reducirlo a un único sentido reflexivo en todos los verbos.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    peal: {
      simple: 'Es el molde básico en arameo bíblico (equivalente al Qal hebreo).',
      technical: 'Tema arameo Peal (G-stem): expresa la acción simple activa o estativa en pasajes de Daniel y Esdras.',
      whyItMatters: 'Marca que este pasaje está escrito en arameo bíblico, lengua hermana del hebreo.',
      commonMistake: 'Aplicar reglas exclusivas de prefijos/sufijos hebreos sin notar la morfología aramea.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    pael: {
      simple: 'Es el molde arameo equivalente al Piel hebreo (matiz factitivo o intensivo).',
      technical: 'Tema arameo Pael (D-stem): pareja aramea del Piel.',
      whyItMatters: 'Matiza acciones causativas o reiteradas en arameo bíblico.',
      commonMistake: 'Confundirlo con Peal cuando cambia el sentido léxico.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    haphel: {
      simple: 'Es el molde causativo arameo («hacer que alguien haga…»), equivalente al Hiphil hebreo.',
      technical: 'Tema arameo Haphel / Aphel (H/A-stem): tema causativo activo.',
      whyItMatters: 'Expresa causalidad en los capítulos arameos de Daniel y Esdras.',
      commonMistake: 'Pasar por alto el sentido causativo.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    aphel: {
      simple: 'Variante del molde causativo arameo (equivalente a Haphel / Hiphil).',
      technical: 'Tema arameo Aphel: causativo con prefijo alef en lugar de he.',
      whyItMatters: 'Identifica acción causativa en arameo bíblico.',
      commonMistake: 'Confundir el prefijo א de Aphel con el prefijo de 1.ª persona.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    ithpeel: {
      simple: 'Molde pasivo o reflexivo del Peal en arameo bíblico.',
      technical: 'Tema arameo Ithpeel (Gt-stem): contraparte pasiva/reflexiva del Peal.',
      whyItMatters: 'Indica que el sujeto recibe o experimenta la acción en textos arameos.',
      commonMistake: 'Confundirlo con el Hithpael hebreo.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    ithpaal: {
      simple: 'Molde pasivo o reflexivo del Pael en arameo bíblico.',
      technical: 'Tema arameo Ithpaal (Dt-stem): contraparte pasiva/reflexiva del Pael.',
      whyItMatters: 'Señala acción recibida o reflexiva en arameo bíblico.',
      commonMistake: 'Pasar por alto el cambio de voz.',
      relatedRuleIds: ['heb_binyanim_sistema']
    }
  },
  state: {
    constructo: {
      simple: 'Indica que esta palabra está «enlazada» con la palabra siguiente formando una relación tipo «X de Y» (como «palabra de Dios»).',
      technical: 'Estado constructo: primera pieza dependiente en una cadena genitiva hebrea (nunca lleva artículo propio; hereda definitud del último término absoluto).',
      whyItMatters: 'Determina si toda la frase es definida o indefinida aunque la primera palabra no tenga artículo הַ.',
      commonMistake: 'Buscar un artículo en la palabra en constructo para decidir si es definida.',
      relatedRuleIds: ['heb_estado_constructo']
    },
    absoluto: {
      simple: 'Es la forma normal e independiente del sustantivo o adjetivo hebreo (y cierra una cadena constructa).',
      technical: 'Estado absoluto: forma autónoma no subordinada directamente a un término genitivo siguiente.',
      whyItMatters: 'Si cierra una cadena constructa y es definido (artículo, nombre propio o sufijo), define a toda la cadena.',
      commonMistake: 'Creer que «absoluto» significa un sentido filosófico o absoluto.',
      relatedRuleIds: ['heb_estado_constructo']
    },
    determinado: {
      simple: 'Forma aramea con terminación «-א» al final que equivale al artículo definido «el / la».',
      technical: 'Estado determinado (enfático) en arameo bíblico: sufijo pospuesto -āʾ con función determinativa.',
      whyItMatters: 'En arameo el artículo va al final de la palabra (izquierda) en lugar de ir al principio como en hebreo.',
      commonMistake: 'Buscar un prefijo הַ delante de un sustantivo arameo para saber si es definido.',
      relatedRuleIds: ['heb_estado_constructo']
    }
  },
  heb_conj: {
    wayyiqtol: {
      simple: 'Es el motor principal de las historias del Antiguo Testamento: «y sucedió / entonces hizo».',
      technical: 'Forma narrativa wayyiqtol (vav consecutiva/conversiva + prefijada): vertebra secuencias narrativas normalmente pasadas.',
      whyItMatters: 'Marca la línea principal de avance en un relato hebreo.',
      commonMistake: 'Traducirlo como tiempo futuro solo porque su forma se parece al yiqtol.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    },
    weqatal: {
      simple: 'Conecta una acción siguiente en instrucciones, promesas o secuencias futuras («y harás…»).',
      technical: 'Forma weqatal (vav + qatal): suele continuar un yiqtol, imperativo o proyección futura/habitual.',
      whyItMatters: 'Explica por qué un verbo con forma de perfecto aparece con sentido futuro o instructivo.',
      commonMistake: 'Traducirlo en pasado dentro de una serie de mandatos o profecías.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    },
    qatal: {
      simple: 'Presenta una acción como un hecho completo o un estado establecido (en narración suele ser pasado).',
      technical: 'Conjugación sufijada (qatal / perfecto): aspecto perfectivo, tiempo dependiente del género literario y contexto.',
      whyItMatters: 'A menudo interrumpe la cadena wayyiqtol para dar trasfondo o énfasis al sujeto que va antes.',
      commonMistake: 'Equivaler siempre qatal a «pasado» en poesía y profecía.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    },
    yiqtol: {
      simple: 'Presenta una acción en curso, repetida, futura o deseada según el contexto.',
      technical: 'Conjugación prefijada (yiqtol / imperfecto): aspecto imperfectivo o modal/futuro.',
      whyItMatters: 'Puede señalar futuro, costumbre, posibilidad o mandato suave (yusivo/cohortativo).',
      commonMistake: 'Leer todo yiqtol estrictamente como futuro puntual.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    },
    imperativo: {
      simple: 'Expresa una orden directa, instrucción o súplica dirigida a la segunda persona.',
      technical: 'Modo imperativo hebreo (basado en el tema prefijado sin prefijo de persona).',
      whyItMatters: 'Identifica mandatos positivos directos (para prohibiciones el hebreo usa אַל o לֹא + yiqtol).',
      commonMistake: 'Buscar un imperativo con prefijo negativo cuando en hebreo las prohibiciones usan yiqtol.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    },
    'infinitivo absoluto': {
      simple: 'Forma verbal invariable que normalmente refuerza otro verbo para expresar seguridad («ciertamente harás»).',
      technical: 'Infinitivo absoluto hebreo: adverbial enfático junto a verbo finito cognado, o sustituto modal/imperativo.',
      whyItMatters: 'Aclara cuándo una aparente repetición de dos verbos expresa énfasis idiomático en español.',
      commonMistake: 'Traducirlo literalmente duplicando la palabra sin transmitir su énfasis.',
      relatedRuleIds: ['heb_binyanim_sistema']
    },
    infinitivo: {
      simple: 'Sustantivo verbal que suele combinarse con preposiciones para decir «para hacer», «al hacer» o «antes de hacer».',
      technical: 'Infinitivo constructo hebreo: admite prefijos preposicionales (לְ, בְּ, כְּ, מִ) y sufijos pronominales.',
      whyItMatters: 'Condensa en una sola palabra cláusulas de propósito, tiempo o complemento verbal.',
      commonMistake: 'Suponer que לְ + infinitivo siempre significa finalidad cuando puede ser complemento («diciendo»).',
      relatedRuleIds: ['heb_prefijos_inseparables']
    },
    participio: {
      simple: 'Describe a alguien haciendo una acción continua («el que crea / el que guarda») o funciona como predicado presente.',
      technical: 'Participio hebreo (activo o pasivo): adjetivo verbal con género y número; en cláusulas nominales suele expresar acción en curso.',
      whyItMatters: 'Es el recurso principal del hebreo para expresar acciones continuas en presente o describir oficios/títulos («creador», «pastor»).',
      commonMistake: 'Confundirlo con un verbo pasado finito por carecer de marcadores de tiempo propios.',
      relatedRuleIds: ['heb_orden_vso_nominal']
    },
    yusivo: {
      simple: 'Expresa un deseo, bendición o mandato suave dirigido normalmente a la 3.ª persona («haya luz», «que bendiga»).',
      technical: 'Yusivo (forma volitiva prefijada abreviada): expresa deseo, permiso o prohibición con אַל.',
      whyItMatters: 'Distingue una orden/deseo («¡sea!») de una mera predicción futura («será»).',
      commonMistake: 'Traducir un yusivo de creación o bendición como simple futuro informativo.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    },
    cohortativo: {
      simple: 'Expresa una resolución o invitación en primera persona («hagamos», «cantemos», «iré»).',
      technical: 'Cohortativo (1.ª persona + terminación volitiva -āh): marca deseo, determinación o exhortación.',
      whyItMatters: 'Señala intención deliberada o invitación compartida.',
      commonMistake: 'Leerlo como simple futuro neutro sin notar la fuerza volitiva.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    }
  }
};

/**
 * Notas contextuales predefinidas para palabras clave de alta relevancia
 * léxica, filológica o exegética en hebreo y griego.
 */
const KEY_LEMMA_NOTES = {
  // Hebreo
  'יְהוָה': 'Nombre propio distintivo del Dios de Israel (Tetragrámaton YHWH, H3068). Mientras el hebreo escribe las cuatro consonantes propias del Nombre divino, la tradición judía posterior lo leía como אֲדֹנָי y la Septuaginta griega solía traducirlo como κύριος («Señor»).',
  'אֱלֹהִים': 'Término hebreo H430 con terminación plural (-îm). Cuando se refiere al Dios único de Israel se construye con verbos, adjetivos y pronombres en singular (plural de majestad/intensidad). Según el contexto también puede designar dioses de las naciones o jueces/seres poderosos.',
  'רוּחַ': 'Término hebreo polisémico (H7307) cuyo campo semántico abarca «aliento», «viento/brisa», «ánimo/actitud» y «espíritu/fuerza activa». Su género gramatical suele ser femenino y solo el contexto define qué matiz predomina.',
  'נֶפֶשׁ': 'Sustantivo hebreo (H5315) que originalmente alude a garganta/aliento y designa en la Biblia hebrea al «ser viviente», la «vida», la «persona completa» o el «deseo/apetito». Rara vez equivale a un alma desencarnada de filosofía griega clásica.',
  'עוֹלָם': 'Término temporal hebreo (H5769) que expresa un horizonte temporal oculto o indefinido: puede referir a tiempos pasados muy remotos («desde la antigüedad»), duración de por vida, era o perpetuidad/eternidad según el contexto.',
  'חֶסֶד': 'Término clave de pacto (H2617): «amor leal», «misericordia fiel», «bondad comprometida». Combina afecto gratuito con fidelidad firme a una relación o promesa.',
  'בְּרִית': '«Pacto» o «alianza» (H1285): compromiso solemne con estipulaciones, promesas o vínculo estable entre Dios y personas/pueblo o entre seres humanos.',
  'תּוֹרָה': '«Instrucción», «enseñanza» o «ley» (H8451, de la raíz ירה «dirigir/enseñar»). Su sentido básico es guía o instrucción autoritativa más que un código meramente jurídico abstracto.',
  'שָׁלוֹם': '«Paz», «bienestar integral», «plenitud» o «integridad» (H7965). Va más allá de la simple ausencia de conflicto para abarcar prosperidad, armonía y salud completa.',
  'כָּבוֹד': '«Gloria», «honra», «peso» o «esplendor» (H3519, raíz «ser pesado/valioso»). Expresa la dignidad visible o la manifestación imponente de una persona o de Dios.',
  'אָדָם': '«Hombre», «ser humano» o «humanidad» (H120), y también el nombre propio Adán según el contexto y la presencia del artículo הָאָדָם.',
  'דָּבָר': '«Palabra», «asunto», «cosa» o «acontecimiento» (H1697). En hebreo abarca tanto lo que se pronuncia como el hecho o asunto mismo del relato.',
  'לֵב': '«Corazón» (H3820/H3824): en antropología bíblica hebrea designa el centro de la mente, voluntad, decisiones y pensamientos, además de los afectos.',
  'מָשִׁיחַ': '«Ungido» (H4899, de מָשַׁח «ungir con aceite»). Se aplica a reyes, sacerdotes y al futuro libertador prometido (transliterado «Mesías» y traducido al griego como Χριστός).',
  'צֶדֶק': '«Justicia», «rectitud» o «lo correcto/fiel» (H6664): ajuste fiel a una norma, relación de pacto o carácter recto.',
  'אֱמֶת': '«Verdad», «fidelidad» o «confiabilidad firme» (H571): lo que es estable, seguro y digno de confianza.',

  // Griego
  'θεός': '«Dios» o «divinidad» (G2316). En griego koiné su alcance definido, cualitativo o clasificador depende de la presencia del artículo (ὁ θεός), su función sintáctica (sujeto vs predicado nominal) y el contexto monoteísta bíblico.',
  'κύριος': '«Señor», «amo» o «dueño» (G2962). En la Septuaginta traduce tanto el Tetragrámaton יְהוָה (YHWH) como el título אָדוֹן («señor»); en el Nuevo Testamento se aplica a Dios Padre, a Jesucristo y, en sentido respetuoso, a amos o autoridades humanas.',
  'λόγος': '«Palabra», «mensaje», «relato», «razón» o «cuenta» (G3056). En Juan 1 funciona como título cristológico («la Palabra / el Verbo»), enlazando el habla creadora de Dios (Génesis 1) y la Sabiduría personificada (Proverbios 8).',
  'πνεῦμα': '«Espíritu», «aliento» o «viento» (G4151, género neutro). Equivale al hebreo רוּחַ; su género neutro explica por qué artículos y pronombres que concuerdan gramaticalmente con πνεῦμα aparecen en neutro.',
  'ψυχή': '«Vida», «ser», «persona» o «alma» (G5590). En la LXX y gran parte del NT hereda el campo semántico del hebreo נֶפֶשׁ («vida física», «persona entera», «yo interior»).',
  'σάρξ': '«Carne», «cuerpo humano», «naturaleza humana mortal» o «criterio puramente humano» (G4561). Pablo distingue entre existencia física ordinaria y una vida orientada por deseos egoístas.',
  'πίστις': '«Fe», «confianza», «fidelidad» o «convicción firme» (G4102). En frases como πίστις Ἰησοῦ Χριστοῦ conviene evaluar si funciona como fe depositada en Cristo o como fidelidad ejercida por Cristo.',
  'χάρις': '«Gracia», «favor inmerecido», «bondad generosa» o «gratitud» (G5485). En cartas paulinas sintetiza la iniciativa generosa de Dios y su efecto transformador.',
  'δικαιοσύνη': '«Justicia», «rectitud» o «declaración de justicia» (G1343). Refleja tanto la fidelidad salvadora de Dios como la conducta recta conforme a su voluntad.',
  'ἀγάπη': '«Amor» (G26): afecto guiado por principios, entrega leal y búsqueda activa del bien del otro.',
  'αἰών': '«Siglo», «época», «era» o «eternidad» (G165). Equivalente koiné frecuente del hebreo עוֹלָם; en plural («por los siglos de los siglos») refuerza duración ilimitada.',
  'ἀρχή': '«Principio», «comienzo», «origen», «autoridad» o «gobernante» (G746). Solo el contexto define si señala el inicio temporal de algo o una posición de mando/origen.',
  'νόμος': '«Ley», «norma» o «Torá» (G3551). Según tenga artículo o contexto, puede referirse a la Ley mosaica, al Pentateuco o a un principio general.',
  'ἐκκλησία': '«Congregación», «asamblea» o «iglesia» (G1577, literalmente «los convocados»). Traduce en la LXX al hebreo קָהָל («asamblea/congregación»).',
  'βασιλεία': '«Reino», «reinado» o «autoridad real» (G932). En los Evangelios destaca primariamente el ejercicio activo del gobierno real de Dios más que un territorio geográfico.',
  'δόξα': '«Gloria», «esplendor», «honor» o «opinión/reputación» (G1391). En la LXX traduce habitualmente al hebreo כָּבוֹד.',
  'ἀλήθεια': '«Verdad», «realidad auténtica» o «fidelidad» (G225).'
};

function stripBasicForLookup(s) {
  return String(s || '')
    .normalize('NFC')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[^\p{L}]/gu, '')
    .toLowerCase();
}

function findLemmaNote(lemma, surfaceForm) {
  const candidates = [lemma, surfaceForm].filter(Boolean);
  for (const cand of candidates) {
    if (KEY_LEMMA_NOTES[cand]) return KEY_LEMMA_NOTES[cand];
    const clean = stripBasicForLookup(cand);
    for (const [k, note] of Object.entries(KEY_LEMMA_NOTES)) {
      if (stripBasicForLookup(k) === clean) return note;
    }
  }
  return '';
}

function findMatch(bucket, rawValue) {
  if (!bucket || !rawValue) return null;
  const v = String(rawValue).toLowerCase();
  for (const [key, entry] of Object.entries(bucket)) {
    if (v.includes(key)) return entry;
  }
  return null;
}

export function getFeaturePedagogy(featureKey, value, lang = 'greek') {
  const v = String(value || '').toLowerCase();

  if (featureKey === 'pos') {
    if (v.includes('artículo') || v.includes('determinante')) {
      return {
        simple: 'Apunta a algo concreto («el, la, los, las») y ayuda a agrupar las palabras que pertenecen juntas.',
        technical: 'Artículo determinado; concuerda en caso, género y número y puede sustantivar adjetivos, participios o frases.',
        whyItMatters: 'Su presencia o ausencia afecta la definitud y la estructura de la frase, aunque no obliga por sí sola a una única traducción.',
        commonMistake: 'Pensar que en griego la ausencia de artículo obliga siempre a leer «un/una».',
        relatedRuleIds: lang === 'hebrew' ? ['heb_prefijos_inseparables'] : ['articulo_determinado', 'sustantivo_anartro']
      };
    }
    if (v.includes('marcador de objeto')) {
      return {
        simple: 'La palabrita אֵת no se traduce: es una flecha que señala al objeto directo definido en hebreo.',
        technical: 'Marcador de objeto directo definido (nota accusativi / DirObjM).',
        whyItMatters: 'Permite identificar con claridad qué recibe la acción del verbo aunque cambie el orden.',
        commonMistake: 'Confundir אֵת marcador de objeto con la preposición homógrafa אֵת («con»).',
        relatedRuleIds: ['heb_et_objeto_directo']
      };
    }
    if (v.includes('preposic')) {
      return {
        simple: 'Enlaza una palabra con otra indicando lugar, tiempo, dirección, causa o medio («en, con, hacia, desde»).',
        technical: 'Preposición cuyo significado exacto depende del caso que rige (en griego) o del contexto verbal (en hebreo).',
        whyItMatters: 'Una misma preposición griega cambia de matiz según se combine con genitivo, dativo o acusativo.',
        commonMistake: 'Traducir siempre una preposición con un único equivalente fijo.',
        relatedRuleIds: lang === 'hebrew' ? ['heb_prefijos_inseparables'] : ['preposiciones_regimen']
      };
    }
    if (v.includes('pronombre') || v.includes('relativo')) {
      return {
        simple: 'Sustituye a un nombre para señalar quién habla, de quién se habla o conectar dos cláusulas («él, este, quien, el cual»).',
        technical: 'Clase nominal deíctica/anafórica (personal, demostrativo, relativo, reflexivo, interrogativo o indefinido).',
        whyItMatters: 'Identificar su referente en el contexto es esencial para no confundir a los participantes.',
        commonMistake: 'Pasar por alto el referente anotado o confundir el relativo con el artículo.',
        relatedRuleIds: lang === 'hebrew' ? ['heb_sufijos_pronominales'] : ['pronombres_personales_reflexivos', 'pronombres_demostrativos_relativos']
      };
    }
    if (v.includes('adjetivo')) {
      return {
        simple: 'Describe una cualidad, cantidad o estado de un sustantivo.',
        technical: 'Adjetivo calificativo o determinativo; en griego su posición respecto al artículo suele distinguir uso atributivo, predicativo o sustantivado.',
        whyItMatters: 'Cambia entre describir («la buena casa») y afirmar («la casa es buena»).',
        commonMistake: 'Ignorar la posición respecto al artículo determinado.',
        relatedRuleIds: ['adjetivos_funciones']
      };
    }
    if (v.includes('sustantivo') || v.includes('nombre')) {
      return {
        simple: 'Nombra a una persona, ser, lugar, objeto o concepto («Dios», «palabra», «tierra», «vida»).',
        technical: lang === 'hebrew'
          ? 'Clase nominal con género, número y estado (absoluto o constructo), capaz de llevar prefijos inseparables o sufijos pronominales.'
          : 'Clase nominal declinada por caso, número y género; su función en la oración depende del caso gramatical más que de su posición.',
        whyItMatters: lang === 'hebrew'
          ? 'Comprobar si está en estado constructo o absoluto decide si forma una cadena «X de Y».'
          : 'El caso gramatical y la presencia o ausencia de artículo orientan su papel como sujeto, objeto o relación nominal.',
        commonMistake: lang === 'hebrew'
          ? 'Buscar un artículo propio en sustantivos en estado constructo o confundir plurales formales como אֱלֹהִים.'
          : 'Asumir que todo sustantivo sin artículo equivale automáticamente a «un/una».',
        relatedRuleIds: lang === 'hebrew' ? ['heb_estado_constructo'] : ['caso_nominativo', 'sustantivo_anartro']
      };
    }
    if (v.includes('verbo')) {
      return {
        simple: 'Expresa la acción, proceso o estado central de la frase («creó», «dijo», «era», «cree»).',
        technical: lang === 'hebrew'
          ? 'Núcleo predicativo hebreo definido por raíz trilítera, binyan (tema verbal) y conjugación (qatal, yiqtol, wayyiqtol, participio…).'
          : 'Núcleo predicativo griego flexionado en tiempo/aspecto, voz, modo, persona y número (o formas no finitas: infinitivo y participio).',
        whyItMatters: lang === 'hebrew'
          ? 'El binyan modifica la voz o causalidad de la raíz y la conjugación orienta el flujo narrativo o modal.'
          : 'El aspecto verbal (cómo se enfoca la acción) y el modo (hecho vs meta/posibilidad) son claves antes de fijar el tiempo.',
        commonMistake: lang === 'hebrew'
          ? 'Leer un wayyiqtol como futuro o reducir todos los binyanim a una sola traducción mecánica.'
          : 'Interpretar los tiempos griegos fuera del indicativo (p. ej. participio o imperativo) como tiempo cronológico absoluto.',
        relatedRuleIds: lang === 'hebrew' ? ['heb_qatal_yiqtol_wayyiqtol', 'heb_binyanim_sistema'] : ['aspecto_verbal_intro', 'modos_verbales']
      };
    }
    if (v.includes('conjun')) {
      return {
        simple: 'Es un puente lógico que une palabras u oraciones («y, pero, porque, para que, si, pues»).',
        technical: 'Conector discursivo coordinante (parataxis) o subordinante (hipotaxis: causa, propósito, condición, contraste).',
        whyItMatters: 'Marca la relación lógica entre cláusulas; en griego conectores como δέ, γάρ u οὖν suelen ir en segundo lugar (pospositivos).',
        commonMistake: 'Leer καί o וְ siempre como suma cronológica «y luego» cuando a veces introduce contraste («pero») o explicación («es decir»).',
        relatedRuleIds: lang === 'hebrew' ? ['heb_prefijos_inseparables'] : ['conjunciones_subordinacion', 'particulas_pospositivas']
      };
    }
    if (v.includes('adverb')) {
      return {
        simple: 'Precisa cuándo, dónde, cómo, cuánto o si ocurre una acción («en verdad, hoy, allí, no, muy»).',
        technical: 'Modificador invariable de verbos, adjetivos, otros adverbios o cláusulas completas (tiempo, lugar, modo, grado o negación).',
        whyItMatters: 'Un adverbio temporal o de negación puede cambiar el alcance de toda la cláusula (p. ej. οὐ frente a μή).',
        commonMistake: 'Pasar por alto adverbios pospositivos o la fuerza enfática de doble negación οὐ μή.',
        relatedRuleIds: lang === 'hebrew' ? [] : ['adverbios_negaciones']
      };
    }
    if (v.includes('partíc')) {
      return {
        simple: 'Palabra breve que da tono, negación, pregunta o énfasis a la oración («no, he aquí, ciertamente, acaso»).',
        technical: 'Partícula discursiva, modal, negativa o interrogativa que orienta la actitud del hablante o la estructura informativa.',
        whyItMatters: 'En griego distingue preguntas que esperan «sí» (οὐ) de las que esperan «no» (μή); en hebreo incluye negaciones y marcadores enfáticos.',
        commonMistake: 'Ignorar partículas breves que matizan si una frase afirma, pregunta o niega.',
        relatedRuleIds: lang === 'hebrew' ? ['heb_et_objeto_directo'] : ['particulas_pospositivas', 'interrogaciones_retoricas_respuestas']
      };
    }
    if (v.includes('interj')) {
      return {
        simple: 'Exclamación o llamado de atención para despertar el interés del lector («¡he aquí!», «¡miren!», «¡ay!»).',
        technical: 'Elemento exclamativo/presentativo (como הִנֵּה o ἰδού) que introduce algo relevante o inesperado en el relato.',
        whyItMatters: 'Avisa que lo que sigue merece atención especial o cambia el foco de la escena.',
        commonMistake: 'Tomarla como verbo de visión literal («mira con los ojos») cuando funciona como marcador narrativo.',
        relatedRuleIds: []
      };
    }
    if (v.includes('numer')) {
      return {
        simple: 'Expresa una cantidad exacta o un orden («uno, dos, siete, primero, tercero»).',
        technical: 'Numeral cardinal (cantidad) u ordinal (posición/rango); en griego solo los primeros numerales se declinan por completo.',
        whyItMatters: 'En contextos bíblicos «uno» (אֶחָד / εἷς) puede expresar unicidad numérica o unidad compuesta según el contexto.',
        commonMistake: 'Confundir numerales ordinales («primero») con cardinales («uno») o ignorar su concordancia de género.',
        relatedRuleIds: ['sustantivos_indeclinables']
      };
    }
  }

  if (featureKey === 'person') {
    if (v.includes('1')) {
      return {
        simple: '1.ª persona: habla el propio sujeto («yo» en singular o «nosotros» en plural).',
        technical: 'Participante emisor (1.ª persona gramatical), codificado en las desinencias verbales o pronombres.',
        whyItMatters: 'Identifica quién habla o se incluye en la acción sin necesidad de repetir el pronombre sujeto.',
        commonMistake: 'Ignorar si el verbo está en plural inclusivo («nosotros») frente al singular («yo»).',
        relatedRuleIds: ['pronombres_personales_reflexivos']
      };
    }
    if (v.includes('2')) {
      return {
        simple: '2.ª persona: la frase se dirige directamente a quien escucha («tú» en singular o «ustedes/vosotros» en plural).',
        technical: 'Participante interlocutor (2.ª persona gramatical). En hebreo y griego distingue claramente singular («tú») de plural («ustedes»).',
        whyItMatters: 'En español moderno «ustedes» o «tú» cambian el alcance individual frente al comunitario del mensaje.',
        commonMistake: 'Confundir un mandato dirigido a todo un grupo (2.ª plural) con uno dirigido a una sola persona (2.ª singular).',
        relatedRuleIds: ['pronombres_personales_reflexivos']
      };
    }
    if (v.includes('3')) {
      return {
        simple: '3.ª persona: habla acerca de alguien o algo («él, ella, ello» o «ellos, ellas»).',
        technical: 'Tercera persona gramatical (referente distinto del hablante y del oyente; sujeto tácito o expresado en nominativo/sujeto).',
        whyItMatters: 'Obliga a rastrear en el contexto inmediato quién es exactamente ese «él/ella/ellos».',
        commonMistake: 'Asumir el sujeto de una 3.ª persona sin revisar la cláusula o versículo anterior.',
        relatedRuleIds: ['caso_nominativo']
      };
    }
  }

  if (featureKey === 'degree') {
    if (v.includes('compar')) {
      return {
        simple: 'Grado comparativo: pone una cosa frente a otra («mayor que», «mejor», «más grande»).',
        technical: 'Grado comparativo (sufijos -τερος / -ων); suele regir genitivo de comparación o conjunción ἤ.',
        whyItMatters: 'Expresa superioridad o diferencia de grado respecto a otro término comparado (p. ej. μείζων μού «mayor que yo»).',
        commonMistake: 'Pasar por alto que en koiné algunos comparativos funcionan ocasionalmente con fuerza superlativa.',
        relatedRuleIds: ['adjetivos_comparacion_2term']
      };
    }
    if (v.includes('superl')) {
      return {
        simple: 'Grado superlativo: marca el nivel máximo («el más alto», «altísimo», «sumamente grande»).',
        technical: 'Grado superlativo (sufijos -τατος / -ιστος), con valor relativo («el mayor de…») o elativo («muy / sumamente…»).',
        whyItMatters: 'Distingue entre grado extremo absoluto y comparación sobre un conjunto.',
        commonMistake: 'No distinguir entre superlativo absoluto («muy santo») y relativo («el más grande de todos»).',
        relatedRuleIds: ['adjetivos_comparacion_2term']
      };
    }
  }

  if (featureKey === 'pgn') {
    return {
      simple: `Indica a la vez la persona, el género y el número de la forma hebrea (${value}).`,
      technical: `Anotación flexiva combinada Persona/Género/Número (${value}) para concordancia con sujeto, antecedente o sufijo.`,
      whyItMatters: 'En hebreo los verbos distinguen género (masculino/femenino) incluso en 2.ª y 3.ª persona, lo que ayuda a rastrear al protagonista.',
      commonMistake: 'Pasar por alto el género del verbo hebreo al identificar quién actúa.',
      relatedRuleIds: ['heb_orden_vso_nominal']
    };
  }

  if (featureKey === 'aspect') {
    return {
      simple: 'El aspecto es la «cámara» con la que el autor filma la acción: en proceso (imperfectivo), en bloque completo (perfectivo) o como estado resultante (estativo).',
      technical: 'Categoría aspectual derivada del tema temporal griego; más básica que el tiempo absoluto fuera del modo indicativo.',
      whyItMatters: 'Evita interpretaciones exageradas de los tiempos verbales griegos.',
      commonMistake: 'Confundir aspecto verbal con duración real en el reloj.',
      relatedRuleIds: ['aspecto_verbal_intro']
    };
  }

  if (featureKey === 'heb_prefix') {
    const prefixHints = [];
    if (v.includes('ו') || v.includes('y')) prefixHints.push('וְ («y / pero»)');
    if (v.includes('ה') || v.includes('art')) prefixHints.push('הַ («el / la»)');
    if (v.includes('ב') || v.includes('en')) prefixHints.push('בְּ («en / con / por»)');
    if (v.includes('ל') || v.includes('para')) prefixHints.push('לְ («a / para»)');
    if (v.includes('כ') || v.includes('como')) prefixHints.push('כְּ («como / según»)');
    if (v.includes('מ') || v.includes('de')) prefixHints.push('מִ («de / desde»)');
    const hintText = prefixHints.length ? ` Aquí interviene ${prefixHints.join(' y ')}.` : '';
    return {
      simple: `En hebreo, varias palabritas cortas («y», «el», «en», «a/para», «como», «de») se pegan directamente al inicio (derecha) de la palabra.${hintText}`,
      technical: `Prefijo inseparable unido gráficamente al morfema léxico principal (${value}).`,
      whyItMatters: 'Separar el prefijo permite encontrar la raíz real en el diccionario y ver si la preposición absorbe al artículo הַ.',
      commonMistake: 'Buscar la palabra completa con prefijo en el diccionario o ignorar que la vocal bajo בְּ/לְּ/כְּ puede esconder un artículo definido (בַּ = en el).',
      relatedRuleIds: ['heb_prefijos_inseparables']
    };
  }

  if (featureKey === 'heb_suffix') {
    return {
      simple: `En hebreo, los pronombres posesivos («mi, tu, su, nuestro») o de objeto se pegan al final (izquierda) de la palabra (${value}).`,
      technical: `Sufijo pronominal enclítico (${value}) adherido a sustantivos (posesivo/objetivo), preposiciones o verbos (objeto directo).`,
      whyItMatters: 'Identifica a qué persona, género y número remite la terminación y vuelve definida a toda la palabra.',
      commonMistake: 'No distinguir entre sufijo nominal posesivo («su casa») y sufijo verbal de objeto («lo guardó»).',
      relatedRuleIds: ['heb_sufijos_pronominales']
    };
  }

  if (featureKey === 'gender') {
    if (v.includes('neutr')) {
      return {
        simple: 'Género neutro: se usa frecuentemente para ideas, objetos, grupos o realidades vistas en conjunto (p. ej. πνεῦμα «espíritu», ἕν «una sola cosa»).',
        technical: 'Género gramatical neutro (griego). En plural nominativo neutro puede concordar con verbo en singular (schema Atticum).',
        whyItMatters: 'Un adjetivo o pronombre neutro (p. ej. ἕν frente a masculino εἷς) destaca unidad de propósito/cosa más que identidad de una sola persona.',
        commonMistake: 'Tratar el neutro como equivalente automático a «persona» o ignorar su concordancia con verbos singulares.',
        relatedRuleIds: ['estilo_indirecto_concordancia']
      };
    }
    return {
      simple: `Género ${v}: etiqueta gramatical que ayuda a emparejar artículos, adjetivos, participios y nombres (no siempre indica sexo biológico).`,
      technical: `Concordancia de género gramatical (${value}; masculino, femenino y neutro en griego; masculino/femenino en hebreo).`,
      whyItMatters: 'Permite conectar palabras que concuerdan entre sí aunque aparezcan separadas en la frase.',
      commonMistake: 'Interpretar el género gramatical de objetos o conceptos (como «espíritu» o «sabiduría») como sexo biológico literal.',
      relatedRuleIds: []
    };
  }

  if (featureKey === 'number') {
    if (v.includes('dual')) {
      return {
        simple: 'Número dual (hebreo): señala pares naturales de dos cosas, como «dos ojos», «dos manos» o «dos días».',
        technical: 'Categoría flexiva dual (terminación típica -ayim en hebreo), empleada para pares anatómicos, temporales o simétricos.',
        whyItMatters: 'Conserva la imagen de pareja o simetría propia del hebreo bíblico.',
        commonMistake: 'Confundir la terminación dual -ayim con un plural cualquiera.',
        relatedRuleIds: []
      };
    }
    if (v.includes('plural')) {
      return {
        simple: 'Número plural: habla normalmente de varios elementos, aunque en hebreo palabras como אֱלֹהִים («Dios») usan forma plural por majestad o plenitud.',
        technical: 'Categoría flexiva plural; en griego un sujeto neutro plural suele tomar verbo singular, y en hebreo אֱלֹהִים toma verbo singular cuando refiere al Dios único.',
        whyItMatters: 'Verificar el número del verbo acompañante aclara si un plural hebreo es numérico («dioses») o intensivo/de majestad («Dios»).',
        commonMistake: 'Asumir que un plural hebreo como אֱלֹהִים exige siempre traducción plural cuando su verbo y adjetivos están en singular.',
        relatedRuleIds: ['estilo_indirecto_concordancia']
      };
    }
    return {
      simple: 'Número singular: habla de un solo individuo, elemento o entidad colectiva vista como unidad.',
      technical: 'Categoría flexiva singular; puede designar un individuo único o un sustantivo colectivo («pueblo», «multitud»).',
      whyItMatters: 'Confirma la concordancia entre sujeto, verbo y modificadores.',
      commonMistake: 'Pasar por alto sustantivos colectivos en singular que agrupan a muchas personas.',
      relatedRuleIds: ['estilo_indirecto_concordancia']
    };
  }

  if (featureKey === 'case') return findMatch(FEATURE_PEDAGOGY.case, v);
  if (featureKey === 'tense') return findMatch(FEATURE_PEDAGOGY.tense, v);
  if (featureKey === 'voice') return findMatch(FEATURE_PEDAGOGY.voice, v);
  if (featureKey === 'mood') return findMatch(FEATURE_PEDAGOGY.mood, v);
  if (featureKey === 'binyan') return findMatch(FEATURE_PEDAGOGY.binyan, v);
  if (featureKey === 'state') return findMatch(FEATURE_PEDAGOGY.state, v);
  if (featureKey === 'heb_conj') return findMatch(FEATURE_PEDAGOGY.heb_conj, v);

  return null;
}

/**
 * Activa automáticamente las reglas más pertinentes de data/greek_grammar_rules.json
 * según la morfología, rol MACULA y construcciones detectadas.
 */
export function recommendRulesForContext({
  morphAnalysis = null,
  macula = null,
  constructions = [],
  allRules = [],
  max = 5
} = {}) {
  if (!Array.isArray(allRules) || !allRules.length) return [];
  const ruleById = new Map(allRules.map((r) => [r.id, r]));
  const ids = new Set();

  for (const c of constructions || []) {
    if (c.relatedRuleId) ids.add(c.relatedRuleId);
  }
  for (const f of morphAnalysis?.features || []) {
    for (const rid of f.relatedRuleIds || []) ids.add(rid);
  }

  const role = String(macula?.effectiveRole || '').toLowerCase();
  if (role === 'p' || role === 'vc') {
    ids.add('regla_colwell_predicado');
    ids.add('sustantivo_anartro');
  } else if (role === 's') {
    ids.add(morphAnalysis?.language === 'hebrew' ? 'heb_orden_vso_nominal' : 'caso_nominativo');
  } else if (role === 'o' && morphAnalysis?.language === 'hebrew') {
    ids.add('heb_et_objeto_directo');
  }

  const out = [];
  for (const id of ids) {
    const r = ruleById.get(id);
    if (r) out.push(r);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Construye los 7 desplegables progresivos para explicar cualquier palabra
 * seleccionada a un principiante sin ocultar el rigor técnico.
 */
export function buildProgressiveWordExplanation({
  word,
  macula = null,
  morphAnalysis = null,
  semanticAnalysis = null,
  syntaxGraph = null,
  constructions = [],
  translationComparisons = [],
  recommendedRules = []
} = {}) {
  const isHeb = word?.corpusSource === 'HEB';
  const gloss = word?.glossEs || 'sin glosa registrada';
  const lemma = morphAnalysis?.lemma || word?.lemma || '';
  const roleEs = macula?.effectiveRoleEs || '';

  const wordConstructions = (constructions || []).filter((c) =>
    !c.wordIds?.length || c.wordIds.includes(word?.id)
  );
  const keyFeature = (morphAnalysis?.features || []).find((f) => f.whyItMatters) || null;
  const mistakenFeatures = (morphAnalysis?.features || []).filter((f) => f.commonMistake);
  const relSummary = syntaxGraph?.wordRelations?.summary || '';
  const relevantAlts = (translationComparisons || []).filter((tc) =>
    !tc.focusWordIds?.length || tc.focusWordIds.includes(word?.id)
  );
  const lemmaNote = findLemmaNote(lemma, word?.greekForm);

  const steps = [
    {
      id: 'meaning',
      title: '1. ¿Qué significa?',
      summary: `«${gloss}»${lemma ? ` (lema: ${lemma})` : ''}`,
      body: [
        semanticAnalysis?.contextualNote || `En este versículo la forma se vierte contextualmente como «${gloss}». Consulta el diccionario Strong para distinguir su gama léxica general del uso puntual aquí.`,
        lemmaNote
      ].filter(Boolean).join(' '),
      extraItems: [
        semanticAnalysis?.lexicalSummary ? `Diccionario: ${semanticAnalysis.lexicalSummary}` : '',
        semanticAnalysis?.translationRange ? `Rango de uso: ${semanticAnalysis.translationRange}` : ''
      ].filter(Boolean)
    },
    {
      id: 'why_here',
      title: '2. ¿Por qué aparece aquí?',
      summary: roleEs ? `Función sintáctica: ${roleEs}` : 'Función estructural según el contexto del versículo',
      body: macula?.effectiveRoleDescEs
        || keyFeature?.whyItMatters
        || 'Su aparición responde al significado léxico y a la forma gramatical requerida por su cláusula.',
      extraItems: wordConstructions.slice(0, 3).map((c) => `Participa en: ${c.name}`)
    },
    {
      id: 'how_it_works',
      title: '3. ¿Cómo funciona?',
      summary: morphAnalysis?.hasMorphData ? `${morphAnalysis.features.length} rasgo(s) morfológico(s)` : 'Datos morfológicos limitados',
      body: keyFeature?.simple
        || (isHeb
          ? 'En hebreo conviene observar la raíz, el molde verbal (binyan), el estado (constructo/absoluto) y si lleva prefijos o sufijos pegados.'
          : 'En griego las terminaciones indican el papel gramatical (caso, género, número o tiempo/aspecto, voz y modo).'),
      extraItems: (morphAnalysis?.features || [])
        .filter((f) => f.simple)
        .slice(0, 5)
        .map((f) => `${f.label} (${f.value}): ${f.simple}`)
    },
    {
      id: 'relations',
      title: '4. ¿Qué relación tiene con las demás palabras?',
      summary: syntaxGraph?.wordRelations?.connectedCount
        ? `${syntaxGraph.wordRelations.connectedCount} vínculo(s) identificado(s) en el versículo`
        : 'Sin vínculos directos anotados en este token',
      body: relSummary || 'Selecciona otra palabra del versículo o abre el diagrama sintáctico interactivo para inspeccionar las cláusulas y los roles alineados.',
      extraItems: (syntaxGraph?.wordRelations?.links || []).slice(0, 4).map((lk) => `${lk.relationLabel}: ${lk.targetText}`)
    },
    {
      id: 'translations',
      title: '5. ¿Qué posibilidades de traducción permite?',
      summary: relevantAlts.length
        ? `${relevantAlts.length} expresión(es) comparada(s)`
        : 'Sin alternativas estructurales conflictivas destacadas',
      body: relevantAlts.length
        ? 'Esta palabra forma parte de una expresión analizada en «Comparación de posibilidades de traducción». Revisa los argumentos a favor y las objeciones de cada opción.'
        : 'No se registran alternativas gramaticales disputadas específicas para esta palabra en el evaluador automático. Puedes comparar las 14 versiones bíblicas paralelas del versículo.',
      extraItems: relevantAlts.flatMap((tc) =>
        (tc.alternatives || []).slice(0, 3).map((a) => `[${a.grade}] «${a.translation}» — ${a.shortLabel}`)
      )
    },
    {
      id: 'mistakes',
      title: '6. ¿Qué errores debemos evitar?',
      summary: mistakenFeatures.length + wordConstructions.length
        ? 'Advertencias filológicas clave'
        : 'Mantener cautela contextual',
      body: mistakenFeatures[0]?.commonMistake
        || wordConstructions[0]?.commonMistakes
        || 'No asumir que un único equivalente español funciona igual en todos los contextos ni convertir una posibilidad gramatical en prueba doctrinal.',
      extraItems: [
        ...mistakenFeatures.slice(1, 3).map((f) => `${f.label}: ${f.commonMistake}`),
        ...wordConstructions.slice(0, 2).map((c) => c.cannotProve ? `No demuestra por sí solo: ${c.cannotProve}` : '').filter(Boolean)
      ]
    },
    {
      id: 'technical',
      title: '7. ¿Qué dice la gramática técnica?',
      summary: recommendedRules.length
        ? `${recommendedRules.length} regla(s) vinculada(s) de la Biblioteca`
        : 'Resumen técnico de corpus',
      body: keyFeature?.technical
        || (macula?.ruleExplainEs || 'Consulta las reglas enlazadas en la Biblioteca Gramatical (54 reglas completas).'),
      extraItems: recommendedRules.map((r) => `${r.title} — ${r.simpleSummary}`),
      ruleIds: recommendedRules.map((r) => r.id)
    }
  ];

  return steps;
}
