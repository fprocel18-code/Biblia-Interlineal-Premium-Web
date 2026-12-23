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
      whyItMatters: 'Define qué vínculo semántico une a dos nombres (por ejemplo, origen, cualidad o relación).',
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
    perfecto: {
      simple: 'Combina un hecho ya completado con su resultado todavía vigente («está escrito», «ha quedado firme»).',
      technical: 'Aspecto estativo (en indicativo suele focalizar un estado resultante presente tras una acción previa).',
      whyItMatters: 'Señala que la consecuencia del acto sigue activa en el momento del relato.',
      commonMistake: 'Leerlo simplemente como un pasado simple igual al aoristo.',
      relatedRuleIds: ['tiempo_perfecto_pluscuam', 'aspecto_verbal_intro']
    },
    pluscuamperfecto: {
      simple: 'Igual que el perfecto, pero ubicado en el pasado: un resultado que ya había quedado vigente antes de otro hecho.',
      technical: 'Forma estativa con referencia temporal anterior (pasado del perfecto).',
      whyItMatters: 'Aclara la secuencia previa de estados en la narración.',
      commonMistake: 'Ignorar la idea de estado previo ya establecido.',
      relatedRuleIds: ['tiempo_perfecto_pluscuam']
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
      commonMistake: 'Ninguno grave; verificar siempre con el sujeto en nominativo.',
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
    weqatal: {
      simple: 'Conecta una acción siguiente en instrucciones, promesas o secuencias futuras («y harás…»).',
      technical: 'Forma weqatal (vav + qatal): suele continuar un yiqtol, imperativo o proyección futura/habitual.',
      whyItMatters: 'Explica por qué un verbo con forma de perfecto aparece con sentido futuro o instructivo.',
      commonMistake: 'Traducirlo en pasado dentro de una serie de mandatos o profecías.',
      relatedRuleIds: ['heb_qatal_yiqtol_wayyiqtol']
    }
  }
};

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
    if (v.includes('pronombre')) {
      return {
        simple: 'Sustituye a un nombre para señalar quién habla, de quién se habla o conectar dos cláusulas.',
        technical: 'Clase nominal deíctica/anafórica (personal, demostrativo, relativo, reflexivo, interrogativo o indefinido).',
        whyItMatters: 'Identificar su referente en el contexto es esencial para no confundir a los participantes.',
        commonMistake: 'Pasar por alto el referente anotado o confundir el relativo con el artículo.',
        relatedRuleIds: lang === 'hebrew' ? ['heb_sufijos_pronominales'] : ['pronombres_personales_reflexivos', 'pronombres_demostrativos_relativos']
      };
    }
    if (v.includes('adjetivo')) {
      return {
        simple: 'Describe una cualidad o estado de un sustantivo.',
        technical: 'Adjetivo calificativo o determinativo; en griego su posición respecto al artículo suele distinguir uso atributivo, predicativo o sustantivado.',
        whyItMatters: 'Cambia entre describir («la buena casa») y afirmar («la casa es buena»).',
        commonMistake: 'Ignorar la posición respecto al artículo determinado.',
        relatedRuleIds: ['adjetivos_funciones']
      };
    }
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
    return {
      simple: 'En hebreo, varias palabritas cortas («y», «el», «en», «a/para», «como», «de») se pegan directamente al inicio (derecha) de la palabra.',
      technical: 'Prefijo inseparable unido gráficamente al morfema léxico principal.',
      whyItMatters: 'Separar el prefijo permite encontrar la raíz real en el diccionario.',
      commonMistake: 'Buscar la palabra completa con prefijo en el diccionario.',
      relatedRuleIds: ['heb_prefijos_inseparables']
    };
  }

  if (featureKey === 'heb_suffix') {
    return {
      simple: 'En hebreo, los pronombres posesivos («mi, tu, su, nuestro») o de objeto se pegan al final (izquierda) de la palabra.',
      technical: 'Sufijo pronominal enclítico adherido a sustantivos (posesivo/subjetivo/objetivo), preposiciones o verbos (objeto).',
      whyItMatters: 'Identifica a qué persona, género y número remite la terminación.',
      commonMistake: 'No distinguir entre sufijo nominal posesivo y sufijo verbal de objeto.',
      relatedRuleIds: ['heb_sufijos_pronominales']
    };
  }

  if (featureKey === 'gender') {
    return {
      simple: 'Etiqueta gramatical que ayuda a emparejar artículos, adjetivos y nombres (no siempre indica sexo biológico).',
      technical: 'Concordancia de género gramatical (masculino, femenino y neutro en griego; masculino/femenino en hebreo).',
      whyItMatters: 'Permite conectar palabras que concuerdan aunque estén separadas.',
      commonMistake: 'Interpretar el género gramatical como sexo biológico literal.',
      relatedRuleIds: []
    };
  }

  if (featureKey === 'number') {
    return {
      simple: 'Indica si la palabra habla de uno (singular), varios (plural) o un par (dual en hebreo).',
      technical: 'Categoría flexiva de número gramatical; en griego un sujeto neutro plural puede combinarse con verbo singular.',
      whyItMatters: 'Es decisivo para la concordancia entre sujeto, verbo y modificadores.',
      commonMistake: 'Asumir que un plural hebreo como אֱלֹהִים exige siempre verbo plural (en singular actúa como plural intensivo/de majestad o título).',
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

  const steps = [
    {
      id: 'meaning',
      title: '1. ¿Qué significa?',
      summary: `«${gloss}»${lemma ? ` (lema: ${lemma})` : ''}`,
      body: semanticAnalysis?.contextualNote || `En este versículo la forma se vierte contextualmente como «${gloss}». Consulta el diccionario Strong para distinguir su gama léxica general del uso puntual aquí.`,
      extraItems: semanticAnalysis?.lexicalSummary ? [`Diccionario: ${semanticAnalysis.lexicalSummary}`] : []
    },
    {
      id: 'why_here',
      title: '2. ¿Por qué aparece aquí?',
      summary: roleEs ? `Función sintáctica: ${roleEs}` : 'Función estructural según el contexto del versículo',
      body: macula?.effectiveRoleDescEs
        || keyFeature?.whyItMatters
        || 'Su aparición responde al significado léxico y a la forma gramatical requerida por su cláusula.',
      extraItems: wordConstructions.slice(0, 2).map((c) => `Participa en: ${c.name}`)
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
        .slice(0, 4)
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
        ? `Esta palabra forma parte de una expresión analizada en «Comparación de posibilidades de traducción». Revisa los argumentos a favor y las objeciones de cada opción.`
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
