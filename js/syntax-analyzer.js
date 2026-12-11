import {
  isHebrewMorphCode,
  buildHebrewMorphDetail,
  buildHebrewSyntaxDetail,
  analyzeHebrewVerseSyntax,
  recommendHebrewRulesForWord
} from './hebrew-morph.js';

export const TERMINOLOGY_ENTRIES = [
  // Casos griegos
  ['Nominative', 'Nominativo', 'Casos (Griego)', 'Caso del sujeto, del predicado nominal y de la aposición o título.', 'La etiqueta de PROTAGONISTA: señala quién realiza la acción o de quién se habla.'],
  ['Genitive', 'Genitivo', 'Casos (Griego)', 'Caso de relación, procedencia, posesión, partición o separación.', 'La etiqueta del «DE / DESDE»: indica pertenencia, origen o separación («la casa DE Dios»).'],
  ['Dative', 'Dativo', 'Casos (Griego)', 'Caso de destinatario (objeto indirecto), instrumento/medio, modo o ubicación.', 'La etiqueta del «A / PARA / CON / EN»: responde a quién recibe algo, con qué se hace o dónde está.'],
  ['Accusative', 'Acusativo', 'Casos (Griego)', 'Caso del objeto directo, dirección espacial, extensión de tiempo y sujeto de infinitivo.', 'La etiqueta de «QUIEN RECIBE LA ACCIÓN»: responde a qué o a quién afecta directamente el verbo.'],
  ['Vocative', 'Vocativo', 'Casos (Griego)', 'Caso de apelación, invocación o llamada directa al interlocutor.', 'Sirve simplemente para llamar a alguien: «¡Señor!», «¡Hermanos!».'],
  ['Oblique Cases', 'Casos oblicuos', 'Casos (Griego)', 'Conjunto formado por genitivo, dativo y acusativo (por oposición al nominativo/vocativo).', 'Todos los casos que cumplen funciones de complemento (todo menos el sujeto y el vocativo).'],
  ['Predicate Nominative', 'Predicado nominal', 'Sintaxis nominal', 'Sustantivo o adjetivo en nominativo unido al sujeto por un verbo copulativo (εἰμί, γίγνομαι).', 'Lo que se dice del sujeto tras «ser/estar»: en «Dios es amor», «amor» es el predicado nominal.'],
  ['Apposition', 'Aposición', 'Sintaxis nominal', 'Palabra o frase colocada junto a otra en el mismo caso para aclararla o precisarla.', 'Una aclaración entre comas: «Pablo, apóstol de Jesucristo».'],

  // Artículo y definitud
  ['Definite Article', 'Artículo determinado', 'Artículo y Definitud', 'ὁ, ἡ, τό; concuerda en caso, número y género y puede sustantivar cualquier palabra o sintagma.', 'Nuestro «el, la, los, las», pero en griego además sirve de señal para emparejar palabras y convertir verbos en «el que…».'],
  ['Anarthrous', 'Anartro (sin artículo)', 'Artículo y Definitud', 'Sustantivo sin artículo; según el contexto puede ser definido, cualitativo o indefinido.', 'Palabra que va sin «el/la». ¡Ojo!: en griego NO significa automáticamente «un/una», muchas veces enfatiza la cualidad o esencia.'],
  ['Articular', 'Articular (con artículo)', 'Artículo y Definitud', 'Elemento acompañado de artículo determinado.', 'Simplemente significa que la palabra lleva «el/la/los/las» delante.'],
  ['Substantivized', 'Sustantivado', 'Artículo y Definitud', 'Adjetivo, participio, infinitivo o frase precedida de artículo que actúa como sustantivo.', 'Cuando pones «el» delante de otra palabra para volverla cosa o persona: «el creer» -> «el que cree».'],
  ['Colwell Pattern', 'Patrón de Colwell', 'Artículo y Definitud', 'En cláusulas copulativas, un predicado nominal definido o cualitativo delante del verbo tiende a ir sin artículo.', 'Explica por qué «θεὸς ἦν ὁ λόγος» (Jn 1:1) coloca «θεός» sin artículo delante del verbo para destacar su naturaleza divina.'],
  ['Granville Sharp Rule', 'Patrón Granville Sharp', 'Artículo y Definitud', 'Artículo único + sustantivo singular no propio + καί + sustantivo singular no propio refiere a una sola persona.', 'Como decir «el director y dueño»: un solo «el» une dos títulos para la misma persona.'],

  // Declinaciones y morfología nominal
  ['First Declension', 'Primera declinación', 'Morfología nominal', 'Paradigma de sustantivos mayormente femeninos con tema en -α o -η.', 'Familia de sustantivos casi siempre femeninos terminados en -α o -η (como ἀγάπη, δόξα).'],
  ['Second Declension', 'Segunda declinación', 'Morfología nominal', 'Paradigma de sustantivos masculinos/femeninos en -ος y neutros en -ον.', 'La familia más regular: masculinos en -ος (λόγος) y neutros en -ον (ἔργον).'],
  ['Third Declension', 'Tercera declinación', 'Morfología nominal', 'Paradigma de temas consonánticos o en vocal cerrada con alternancia de raíz.', 'Familia donde la raíz cambia un poco al añadir terminaciones (πνεῦμα, σάρξ, πίστις); guíate por su artículo.'],
  ['Indeclinable', 'Indeclinable', 'Morfología nominal', 'Palabra que conserva una forma fija en todos los casos (nombres hebreos/arameos y numerales).', 'Palabras como «Abraham» o «David» que no cambian de terminación; el artículo o preposición dicen su función.'],
  ['Gender (M/F/N)', 'Género gramatical', 'Morfología nominal', 'Clasificación formal en masculino, femenino o neutro (no siempre coincide con sexo biológico).', 'Categoría gramatical de la palabra; sirve para saber qué adjetivos o artículos concuerdan con ella.'],
  ['Number (S/P/D)', 'Número gramatical', 'Morfología nominal', 'Singular (uno), plural (varios) y dual residual (pares).', 'Indica si hablamos de uno solo (singular) o varios (plural).'],

  // Adjetivos y pronombres
  ['Attributive Position', 'Posición atributiva', 'Adjetivos y Pronombres', 'Adjetivo precedido de artículo junto al sustantivo («el buen pastor»).', 'Cuando el adjetivo describe una cualidad dentro del grupo nominal («la casa blanca»).'],
  ['Predicative Position', 'Posición predicativa', 'Adjetivos y Pronombres', 'Adjetivo sin artículo junto a un sustantivo articulado; forma predicación («el pastor ES bueno»).', 'Te avisa que hay un verbo «ser/estar» invisible afirmando la cualidad: «Dios ES bueno».'],
  ['Comparative / Superlative', 'Comparativo / Superlativo', 'Adjetivos y Pronombres', 'Grados de intensidad («más… que» con -τερος/-ων; «el más… / muy» con -τατος/-ιστος).', 'Equivale a «mayor / más grande» (comparativo) y «el más alto / altísimo» (superlativo).'],
  ['Personal Pronoun', 'Pronombre personal', 'Adjetivos y Pronombres', 'Sustituye a los participantes del discurso (ἐγώ, σύ, αὐτός, ἡμεῖς, ὑμεῖς).', 'Palabras cortas como yo, tú, él, nosotros, vosotros para no repetir nombres.'],
  ['Reflexive / Reciprocal', 'Reflexivo / Recíproco', 'Adjetivos y Pronombres', 'Reflexivo vuelve la acción al sujeto (ἑαυτόν); recíproco indica acción mutua (ἀλλήλους).', 'Reflexivo = «a sí mismo»; recíproco = «unos a otros».'],
  ['Demonstrative Pronoun', 'Pronombre demostrativo', 'Adjetivos y Pronombres', 'Señala proximidad o distancia discursiva (οὗτος «este», ἐκεῖνος «aquel»).', 'Sirve para señalar con el dedo: «este» (cerca) o «aquel» (lejos).'],
  ['Relative Pronoun', 'Pronombre relativo', 'Adjetivos y Pronombres', 'ὅς, ἥ, ὅ («quien, el cual, que»); concuerda en género/número con su antecedente y toma el caso de su cláusula.', 'El puente «que / el cual» para añadir información sobre alguien mencionado antes.'],
  ['Interrogative / Indefinite', 'Interrogativo / Indefinido', 'Adjetivos y Pronombres', 'τίς (con acento: «¿quién/qué?») frente a τις (enclítico: «alguien / cierto»).', 'Si lleva tilde (τίς) pregunta «¿quién?»; sin tilde (τις) significa «alguien / un cierto…».'],

  // Tiempos y aspecto verbal (Griego)
  ['Verbal Aspect', 'Aspecto verbal', 'Sistema Verbal (Griego)', 'Modo en que el hablante presenta la acción interna (imperfectivo, perfectivo/global o estativo).', 'No mide el reloj, sino la cámara: ¿ves la acción como película en curso, como foto completa o como resultado vigente?'],
  ['Present', 'Presente', 'Tiempos (Griego)', 'Tema de aspecto imperfectivo (acción en desarrollo, costumbre o presente histórico).', 'Acción que está pasando ahora o suele ocurrir («hace / está haciendo»); a veces relata algo pasado con viveza.'],
  ['Imperfect', 'Imperfecto', 'Tiempos (Griego)', 'Pasado de aspecto imperfectivo (solo en indicativo); acción continua, repetida o de trasfondo en el pasado.', 'Una película en marcha en el pasado: «estaba haciendo / solía ir / era».'],
  ['Future', 'Futuro', 'Tiempos (Griego)', 'Proyección temporal posterior, expectativa o mandato solemne («no matarás»).', 'Lo que va a ocurrir («hará / vendrá») o un mandamiento formal.'],
  ['Aorist', 'Aoristo', 'Tiempos (Griego)', 'Aspecto perfectivo/global: mira la acción entera como un todo. En indicativo suele ser pasado simple.', 'Equivale casi siempre a nuestro pasado simple («hizo / dijo»). Fuera del indicativo NO indica pasado sino «evento completo».'],
  ['2nd Aorist', 'Aoristo 2.º', 'Tiempos (Griego)', 'Aoristo que cambia la raíz en lugar de añadir -σα-; tiene exactamente el mismo valor que el aoristo 1.º.', 'Es solo otra forma de conjugar el aoristo cambiando la raíz (como en español «tener -> tuve»), con el mismo significado.'],
  ['Perfect', 'Perfecto', 'Tiempos (Griego)', 'Aspecto estativo: acción completada en el pasado cuyo resultado permanece vigente en el presente.', 'Algo que ocurrió antes y su efecto SIGUE VIVO hoy («está escrito y sigue vigente»).'],
  ['Pluperfect', 'Pluscuamperfecto', 'Tiempos (Griego)', 'Estado resultante vigente en un punto del pasado («ya había quedado hecho»).', 'Como el perfecto, pero en el pasado: «ya había sido construido».'],
  ['Augment / Reduplication', 'Aumento / Reduplicación', 'Sistema Verbal (Griego)', 'Prefijo ἐ-/alargamiento (indica pasado en indicativo) o repetición de consonante inicial (marca perfecto).', 'Una ἐ- al principio del verbo avisa «tiempo pasado»; dos sílabas repetidas al principio (λελυ-) avisan «perfecto».'],

  // Voces y modos
  ['Active Voice', 'Voz activa', 'Voces y Modos', 'El sujeto realiza la acción expresada por el verbo.', 'El sujeto hace la acción directamente («Dios creó»).'],
  ['Middle Voice', 'Voz media', 'Voces y Modos', 'El sujeto participa especialmente, actúa en su propio interés o se ve involucrado en la acción.', 'El sujeto hace la acción para sí mismo o sobre sí mismo («escogió para sí»).'],
  ['Passive Voice', 'Voz pasiva', 'Voces y Modos', 'El sujeto recibe o experimenta la acción realizada por otro agente.', 'El sujeto recibe la acción («fue bautizado / es amado»).'],
  ['Middle/Passive', 'Voz media o pasiva', 'Voces y Modos', 'Forma morfológica compartida entre voz media y pasiva en presente, imperfecto y perfecto.', 'La palabra tiene el mismo disfraz para media y pasiva; el contexto decide si es «para sí» o «recibido».'],
  ['Deponent', 'Verbo deponente', 'Voces y Modos', 'Verbo con morfología media/pasiva cuyo significado léxico es activo.', 'Verbo «disfrazado» de pasiva/media que en español se traduce normal en activa (ej. ἔρχομαι = «vengo»).'],
  ['Indicative', 'Modo indicativo', 'Voces y Modos', 'Modo de la afirmación o pregunta presentada como realidad factual.', 'Habla de hechos reales o preguntas directas («es / hizo / vendrá»).'],
  ['Subjunctive', 'Modo subjuntivo', 'Voces y Modos', 'Modo de la contingencia, propósito (ἵνα), exhortación («hagamos») o condición probable (ἐάν).', 'Expresa posibilidad, deseo o propósito («para que creas / si viniere»).'],
  ['Imperative', 'Modo imperativo', 'Voces y Modos', 'Modo de mandato, instrucción, ruego o prohibición.', 'Da una orden o súplica directa («¡ven! / ¡amaos!»).'],
  ['Optative', 'Modo optativo', 'Voces y Modos', 'Modo de deseo realizable o posibilidad remota (en NT p. ej. μὴ γένοιτο).', 'Expresa un ojalá o deseo enfático («¡de ningún modo! / ¡que así sea!»).'],

  // Formas no personales y construcciones
  ['Infinitive', 'Infinitivo', 'Formas no personales', 'Sustantivo verbal invariable (sin persona ni número); puede ir articulado con preposición.', 'El verbo puro acabado en -ar/-er/-ir («amar»); con ἐν τῷ significa «mientras…», con εἰς τό «para…».'],
  ['Articular Infinitive', 'Infinitivo articular', 'Formas no personales', 'Preposición + artículo neutro + infinitivo para expresar tiempo, causa o propósito.', 'Receta fija griega: ἐν τῷ + inf. («mientras…»), διὰ τό + inf. («porque…»), πρὸ τοῦ + inf. («antes de…»).'],
  ['Participle', 'Participio', 'Formas no personales', 'Adjetivo verbal con tiempo/voz y caso/número/género; puede ser atributivo, adverbial o sustantivado.', 'Palabra mitad verbo mitad adjetivo: con artículo es «el que…»; sin artículo es «mientras / después de / porque…».'],
  ['Genitive Absolute', 'Genitivo absoluto', 'Construcciones (Griego)', 'Sustantivo/pronombre + participio ambos en genitivo, independientes de la cláusula principal.', 'Escenario temporal aparte al inicio de la escena: «Mientras él aún hablaba…».'],
  ['Periphrastic', 'Construcción perifrástica', 'Construcciones (Griego)', 'Verbo εἰμί + participio para resaltar duración, estado o proceso continuo.', 'Usar dos palabras en vez de una para dar énfasis continuo: «estaba enseñando» (ἦν διδάσκων).'],
  ['Contract Verbs', 'Verbos contractos', 'Sistema Verbal (Griego)', 'Verbos en -άω, -έω, -όω cuyas vocales temáticas se contraen con las terminaciones.', 'Verbos cuya vocal final se fusiona con la siguiente para sonar fluido (como ποιέω -> ποιοῦμεν).'],
  ['Mi-Verbs', 'Verbos en -μι', 'Sistema Verbal (Griego)', 'Conjugación atemática antigua de alta frecuencia (εἰμί, δίδωμι, τίθημι, ἵστημι).', 'Un grupo pequeño de verbos muy usados (ser, dar, poner, estar) con formas más cortas.'],

  // Conectores, partículas, negaciones y discurso
  ['Prepositional Phrase', 'Sintagma preposicional', 'Conectores y Discurso', 'Preposición + término regido en genitivo, dativo o acusativo.', 'Bloque de preposición + sustantivo que dice dónde, cuándo, por qué o hacia dónde («en el principio»).'],
  ['Postpositive', 'Partícula pospositiva', 'Conectores y Discurso', 'Conector discursivo que no ocupa la primera posición de la cláusula (δέ, γάρ, οὖν, μέν).', 'Palabras como «pero / pues / por tanto» que van en 2.º lugar en griego, aunque en español se leen al principio.'],
  ['Negation (οὐ vs μή)', 'Negaciones (οὐ / μή / οὐ μή)', 'Conectores y Discurso', 'οὐ niega hechos en indicativo; μή niega mandatos, deseos o posibilidades; οὐ μή es negación enfática.', 'οὐ = «no» de hecho real; μή = «no» en órdenes o supuestos; οὐ μή = «¡jamás / de ninguna manera!».'],
  ['Final / Purpose Clause', 'Cláusula final (ἵνα / ὅπως)', 'Conectores y Discurso', 'Oración introducida por ἵνα u ὅπως + subjuntivo expresando meta o contenido.', 'Responde a «¿para qué?» («para que todo el que cree tenga vida eterna»).'],
  ['Conditional Clause', 'Oración condicional', 'Conectores y Discurso', 'Construcciones con εἰ (+ indicativo) o ἐάν (+ subjuntivo) para expresar condición y consecuencia.', 'Frases de «SI pasa A, entonces ocurre B» con distintos grados de certeza o hipótesis.'],
  ['Prominence / Fronting', 'Prominencia / Adelantamiento', 'Conectores y Discurso', 'Colocar un constituyente al principio de la frase griega para marcar tópico o foco informativo.', 'Poner una palabra primero que otras para resaltarla con rotulador fluorescente en el discurso.'],
  ['Constructio ad Sensum', 'Concordancia ad sensum', 'Conectores y Discurso', 'Concordancia según el sentido lógico en vez de la forma estricta (p. ej. sujeto neutro plural + verbo singular).', 'Regla curiosa: los grupos en neutro plural («las obras») llevan normalmente el verbo en singular.'],
  ['Crasis / Elision', 'Crasis / Elisión', 'Fonética y Texto', 'Fusión de dos palabras (κἀγώ = καί + ἐγώ) o supresión de vocal final ante vocal (ἀπʼ = ἀπό).', 'Atajos de escritura para que dos vocales no choquen, parecidos a «del» o «al» en español.'],
  ['Hebraism / Septuagintism', 'Hebraísmo (LXX)', 'Fonética y Texto', 'Giro griego moldeado sobre sintaxis hebrea (orden VSO, καί repetido, infinitivo calco).', 'Frases griegas de la Septuaginta que suenan a hebreo traducido palabra por palabra.'],

  // Hebreo Bíblico (AT)
  ['Niqqud', 'Vocales hebreas (Niqqud)', 'Hebreo Bíblico (AT)', 'Puntos y trazos masoréticos alrededor de las consonantes para fijar la vocalización tradicional.', 'Los puntitos y rayitas alrededor de las letras hebreas que indican las vocales al leer.'],
  ['RTL (Right-to-Left)', 'Lectura de derecha a izquierda', 'Hebreo Bíblico (AT)', 'Dirección natural de escritura y lectura del texto hebreo palabra por palabra y letra por letra.', 'En modo hebreo, la primera palabra del versículo está a la DERECHA y avanzas hacia la IZQUIERDA.'],
  ['VSO Order', 'Orden hebreo VSO', 'Hebreo Bíblico (AT)', 'Orden narrativo estándar en hebreo bíblico: Verbo primero, luego Sujeto, luego Objeto.', 'Primero va la acción y luego quién la hizo («Creó Dios los cielos»).'],
  ['Nominal Clause (Heb)', 'Cláusula nominal hebrea', 'Hebreo Bíblico (AT)', 'Oración sin verbo finito en presente donde sujeto y predicado se yuxtaponen directamente.', 'El verbo «ser/estar» en presente se sobreentiende sin escribirse («El Señor [es] mi pastor»).'],
  ['Construct State', 'Estado constructo', 'Hebreo Bíblico (AT)', 'Forma nominal ligada que expresa relación genitiva («X de Y») apoyándose en el término absoluto siguiente.', 'En vez de escribir la palabra «de», el primer sustantivo se pega al siguiente como un imán («Espíritu DE Dios»).'],
  ['Absolute State', 'Estado absoluto', 'Hebreo Bíblico (AT)', 'Forma independiente normal del sustantivo o adjetivo hebreo (cierra también una cadena constructa).', 'La forma normal e independiente del sustantivo cuando no va enlazado con «de…» al siguiente.'],
  ['Direct Object Marker (אֵת)', 'Marcador אֵת (DirObjM)', 'Hebreo Bíblico (AT)', 'Partícula sin traducción propia que antecede a un objeto directo definido.', 'Un cartelito que señala «la palabra que viene ahora recibe la acción del verbo»; no se traduce aparte.'],
  ['Inseparable Prefixes', 'Prefijos inseparables (וְ הַ בְּ לְ כְּ מִ)', 'Hebreo Bíblico (AT)', 'Conjunción, artículo y preposiciones cortas prefijadas directamente al inicio (derecha) de la palabra.', 'Palabras cortas («y, el/la, en, a/para, como, de») pegadas directamente al comienzo de la palabra hebrea.'],
  ['Pronominal Suffix', 'Sufijo pronominal', 'Hebreo Bíblico (AT)', 'Morfema al final (izquierda) de sustantivos (posesivo), preposiciones o verbos (objeto).', 'Una colita pegada al final que significa «mi, tu, su, nuestro, lo, le» dentro de la misma palabra.'],
  ['Binyan (Stem)', 'Binyan (tema verbal hebreo)', 'Hebreo Bíblico (AT)', 'Patrón morfológico de la raíz hebrea que define voz y matiz (Qal, Niphal, Piel, Pual, Hiphil, Hophal, Hithpael).', 'Cada uno de los 7 moldes donde se mete una raíz hebrea para volverla simple, pasiva, intensa, causativa o reflexiva.'],
  ['Qal', 'Binyan Qal (simple)', 'Hebreo Bíblico (AT)', 'Patrón verbal básico y más frecuente del hebreo: acción activa simple sin matiz causativo ni intensivo.', 'El molde más común y sencillo del verbo hebreo: «él creó», «él dijo», «él vio».'],
  ['Niphal', 'Binyan Niphal (pasivo/reflexivo)', 'Hebreo Bíblico (AT)', 'Patrón verbal pasivo o reflexivo correspondiente al Qal («ser visto / aparecerse»).', 'Vuelve pasiva o reflexiva la acción simple («fue creado / se escondió»).'],
  ['Piel / Pual', 'Binyanim Piel / Pual (intensivo)', 'Hebreo Bíblico (AT)', 'Piel indica acción intensiva o factitiva activa; Pual es su contraparte pasiva.', 'Molde de acción intensa o que deja algo en un estado («santificó / rompió en pedazos»).'],
  ['Hiphil / Hophal', 'Binyanim Hiphil / Hophal (causativo)', 'Hebreo Bíblico (AT)', 'Hiphil indica acción causativa («hacer que otro haga / separar / mostrar»); Hophal es su pasivo.', 'El molde del «hacer que pase»: por ejemplo «hizo brillar» o «hizo separación».'],
  ['Hithpael', 'Binyan Hithpael (reflexivo)', 'Hebreo Bíblico (AT)', 'Patrón reflexivo, recíproco o iterativo («santificarse a sí mismo», «caminar»).', 'El sujeto hace la acción sobre sí mismo o repetidamente («se santificó / anduvo paseándose»).'],
  ['Wayyiqtol', 'Wayyiqtol (narrativo)', 'Hebreo Bíblico (AT)', 'Vav consecutiva + imperfecto (CsI): encadena las acciones sucesivas de la narración pasada.', 'El motor de las historias del AT: significa «y luego hizo…», «y dijo…».'],
  ['Qatal / Yiqtol', 'Qatal (perfecto) / Yiqtol (imperfecto)', 'Hebreo Bíblico (AT)', 'Qatal marca acción completa/constatada; Yiqtol marca acción incompleta, futura, habitual o modal.', 'Qatal = hecho cerrado/terminado; Yiqtol = acción abierta, futura o en curso.'],
  ['Weqatal', 'Weqatal (secuencial)', 'Hebreo Bíblico (AT)', 'Vav + perfecto (CjP): encadena consecuencias, instrucciones futuras o hábitos tras un verbo previo.', 'Encadena lo que pasará o debe hacerse después («y entonces harás…»).'],
  ['Jussive / Cohortative', 'Yusivo / Cohortativo', 'Hebreo Bíblico (AT)', 'Formas volitivas de 3.ª persona («¡sea la luz!») y 1.ª persona («¡hagamos!»).', 'Formas hebreas de deseo o propuesta solemne: «¡que haya luz!» (yusivo) o «¡vamos a hacer!» (cohortativo).'],
  ['Maqaf / Sof Pasuq', 'Maqaf (־) / Sof Pasuq (׃)', 'Hebreo Bíblico (AT)', 'Guion alto que une palabras acentualmente (אֶת־) y dos puntos finales que cierran el versículo.', 'El guioncito alto pega palabras cortas para pronunciarlas juntas; los dos puntos marcan el punto final del versículo.']
].map(([englishTerm, spanishTerm, category, note, dummiesNote]) => ({
  englishTerm,
  spanishTerm,
  category,
  note,
  dummiesNote
}));

const TEGMC_PHRASE_MAP = [
  ['Verb', 'Verbo'], ['Noun', 'Sustantivo'], ['Adjective', 'Adjetivo'],
  ['Definite article', 'Artículo determinado'],
  ['Personal Pronoun', 'Pronombre personal'], ['Relative Pronoun', 'Pronombre relativo'],
  ['Demonstrative Pronoun', 'Pronombre demostrativo'], ['Interrogative Pronoun', 'Pronombre interrogativo'],
  ['Indefinite Pronoun', 'Pronombre indefinido'], ['Reflexive Pronoun', 'Pronombre reflexivo'],
  ['Possessive Pronoun', 'Pronombre posesivo'], ['Reciprocal Pronoun', 'Pronombre recíproco'],
  ['Preposition', 'Preposición'], ['Conjunction', 'Conjunción'], ['Adverb', 'Adverbio'],
  ['Particle', 'Partícula'], ['Interjection', 'Interjección'],
  ['Present', 'presente'], ['Imperfect', 'imperfecto'], ['Future', 'futuro'],
  ['2nd Aorist', 'aoristo 2.º'], ['Aorist', 'aoristo'], ['Pluperfect', 'pluscuamperfecto'],
  ['Perfect', 'perfecto'], ['Active', 'voz activa'], ['Middle/Passive', 'voz media o pasiva'],
  ['Middle', 'voz media'], ['Passive', 'voz pasiva'], ['NoVoice', 'sin marca de voz'],
  ['Indicative', 'indicativo'], ['Subjunctive', 'subjuntivo'], ['Imperative', 'imperativo'],
  ['Optative', 'optativo'], ['Infinitive', 'infinitivo'], ['Participle', 'participio'],
  ['Nominative', 'nominativo'], ['Genitive', 'genitivo'], ['Dative', 'dativo'],
  ['Accusative', 'acusativo'], ['Vocative', 'vocativo'],
  ['1st', '1.ª persona'], ['2nd', '2.ª persona'], ['3rd', '3.ª persona'],
  ['Singular', 'singular'], ['Plural', 'plural'], ['Dual', 'dual'],
  ['Masculine', 'masculino'], ['Feminine', 'femenino'], ['Neuter', 'neutro'],
  ['Comparative', 'comparativo'], ['Superlative', 'superlativo'], ['Indeclinable', 'indeclinable'],
  ['Proper', 'nombre propio'], ['Person', 'persona'], ['Location', 'lugar'], ['Title', 'título']
];

const MACULA_ROLE_MAP = {
  s: 'Sujeto (MACULA)',
  v: 'Verbo principal/núcleo (MACULA)',
  vc: 'Verbo copulativo (MACULA)',
  p: 'Predicado nominal / atributo (MACULA)',
  o: 'Objeto directo (MACULA)',
  o2: 'Segundo objeto / complemento (MACULA)',
  io: 'Objeto indirecto (MACULA)',
  adv: 'Modificador adverbial (MACULA)',
  aux: 'Auxiliar verbal (MACULA)'
};

export function getMaculaRoleSpanish(role) {
  return MACULA_ROLE_MAP[role] || '';
}

export function translateTegmcSummaryToSpanish(summaryEn) {
  if (!summaryEn || !summaryEn.trim()) return '';
  let out = summaryEn.trim();
  for (const [en, es] of TEGMC_PHRASE_MAP) {
    const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'g'), es);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function translateTegmcDescriptionRuleBased(descEn) {
  if (!descEn || !descEn.trim()) return '';
  let out = String(descEn)
    .replace(/PERSON OR THING/gi, 'persona o cosa')
    .replace(/people or things/gi, 'personas o cosas')
    .replace(/female person or thing/gi, 'persona o cosa de género femenino')
    .replace(/male person or thing/gi, 'persona o cosa de género masculino')
    .replace(/neuter thing/gi, 'realidad o concepto de género neutro')
    .replace(/DESCRIBING/g, 'Describe a')
    .replace(/that is doing something/gi, 'que actúa como sujeto o referente principal')
    .replace(/that is having something done to them/gi, 'que recibe directamente la acción verbal (objeto/extensión)')
    .replace(/related to \(e\.g\. 'of' \/ 'from'\)/gi, 'en relación de origen, posesión o pertenencia («de / desde»)')
    .replace(/an ACTION that was happening/gi, 'una acción que estaba desarrollándose en el pasado')
    .replace(/an ACTION that happened/gi, 'una acción presentada de manera global (aoristo)')
    .replace(/an ACTION happening/gi, 'una acción en curso o habitual')
    .replace(/done by a person or thing being discussed/gi, 'realizada por una 3.ª persona (él/ella/ello)');

  const fixes = [
    [/\b(en )?caso de nombre\b/gi, 'caso nominativo'],
    [/\baorist\b/gi, 'aoristo'],
    [/\baccusative\b/gi, 'acusativo'],
    [/\bnominative\b/gi, 'nominativo'],
    [/\bgenitive\b/gi, 'genitivo'],
    [/\bdative\b/gi, 'dativo'],
    [/\bvocative\b/gi, 'vocativo'],
    [/\bparticiple\b/gi, 'participio'],
    [/\binfinitive\b/gi, 'infinitivo'],
    [/\bsubjunctive\b/gi, 'subjuntivo'],
    [/\bimperative\b/gi, 'imperativo'],
    [/\boptative\b/gi, 'optativo']
  ];
  for (const [rx, rep] of fixes) {
    out = out.replace(rx, rep);
  }
  return out.trim();
}

function extractCaseLabel(lower) {
  if (lower.includes('nominativo')) return 'Nominativo';
  if (lower.includes('genitivo')) return 'Genitivo';
  if (lower.includes('dativo')) return 'Dativo';
  if (lower.includes('acusativo')) return 'Acusativo';
  if (lower.includes('vocativo')) return 'Vocativo';
  return null;
}

function extractNumberLabel(lower) {
  if (lower.includes('singular')) return 'Singular';
  if (lower.includes('plural')) return 'Plural';
  if (lower.includes('dual')) return 'Dual';
  return null;
}

function extractGenderLabel(lower) {
  if (lower.includes('masculino')) return 'Masculino';
  if (lower.includes('femenino')) return 'Femenino';
  if (lower.includes('neutro')) return 'Neutro';
  return null;
}

function extractPersonLabel(lower) {
  if (lower.includes('1.ª')) return '1.ª persona';
  if (lower.includes('2.ª')) return '2.ª persona';
  if (lower.includes('3.ª')) return '3.ª persona';
  return null;
}

function extractTenseLabel(lower) {
  if (lower.includes('presente')) return 'Presente';
  if (lower.includes('imperfecto')) return 'Imperfecto';
  if (lower.includes('pluscuamperfecto')) return 'Pluscuamperfecto';
  if (lower.includes('perfecto')) return 'Perfecto';
  if (lower.includes('aoristo')) return 'Aoristo';
  if (lower.includes('futuro')) return 'Futuro';
  return null;
}

function aspectFromTense(tense) {
  if (tense === 'Presente' || tense === 'Imperfecto') return 'Imperfectivo (proceso en desarrollo o habitual)';
  if (tense === 'Aoristo') return 'Perfectivo / global (evento visto como un todo)';
  if (tense === 'Perfecto' || tense === 'Pluscuamperfecto') return 'Estativo (acción previa con estado resultante)';
  if (tense === 'Futuro') return 'Expectativa / proyección posterior';
  return 'Aspecto verbal contextual';
}

function extractVoiceLabel(lower) {
  if (lower.includes('deponente')) return 'Deponente (forma media/pasiva, sentido activo)';
  if (lower.includes('media o pasiva')) return 'Media o pasiva (forma idéntica)';
  if (lower.includes('media')) return 'Media';
  if (lower.includes('pasiva')) return 'Pasiva';
  if (lower.includes('activa')) return 'Activa';
  return null;
}

function extractMoodLabel(lower) {
  if (lower.includes('indicativo')) return 'Indicativo';
  if (lower.includes('subjuntivo')) return 'Subjuntivo';
  if (lower.includes('imperativo')) return 'Imperativo';
  if (lower.includes('optativo')) return 'Optativo';
  return null;
}

function isArticleWord(w) {
  return (w.morphAnalysisEs || '').toLowerCase().includes('artículo');
}

function isPrepWord(w) {
  return (w.morphAnalysisEs || '').toLowerCase().includes('preposición') || w.morphCode === 'PREP' || w.morphCode === 'P';
}

function isFiniteVerb(w) {
  const a = (w.morphAnalysisEs || '').toLowerCase();
  return a.includes('verbo') && !a.includes('participio') && !a.includes('infinitivo');
}

export function buildWordMorphDetail(word, tegmc = null) {
  if (word.corpusSource === 'HEB' || isHebrewMorphCode(word.morphCode)) {
    return buildHebrewMorphDetail(word);
  }
  const code = String(word.morphCode || '').trim();
  const analysis = word.morphAnalysisEs || '';
  const lower = analysis.toLowerCase();
  const sourceLabel = word.corpusSource === 'NT' ? 'STEPBible TAGNT' : 'CCAT/CATSS lxxmorph';
  const fields = [];

  let posLabel = analysis.split(',')[0].trim() || 'Elemento gramatical';
  if (lower.includes('participio')) posLabel = 'Participio verbal';
  else if (lower.includes('infinitivo')) posLabel = 'Infinitivo verbal';
  else if (lower.includes('verbo')) posLabel = 'Verbo';
  else if (lower.includes('sustantivo')) posLabel = 'Sustantivo';
  else if (lower.includes('artículo')) posLabel = 'Artículo determinado';
  else if (lower.includes('adjetivo')) posLabel = 'Adjetivo';
  else if (lower.includes('pronombre')) posLabel = 'Pronombre';
  else if (lower.includes('preposición')) posLabel = 'Preposición';
  else if (lower.includes('conjunción')) posLabel = 'Conjunción';
  else if (lower.includes('partícula')) posLabel = 'Partícula';
  else if (lower.includes('adverbio')) posLabel = 'Adverbio';

  if (lower.includes('participio')) {
    const t = extractTenseLabel(lower);
    if (t) {
      fields.push(['Tiempo morfológico', t]);
      fields.push(['Aspecto verbal', aspectFromTense(t)]);
    }
    const v = extractVoiceLabel(lower); if (v) fields.push(['Voz', v]);
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
    fields.push(['Función', 'Adjetivo verbal (concuerda con un referente o va sustantivado)']);
  } else if (lower.includes('infinitivo')) {
    fields.push(['Lema', word.lemma]);
    const t = extractTenseLabel(lower);
    if (t) {
      fields.push(['Tiempo morfológico', t]);
      fields.push(['Aspecto verbal', aspectFromTense(t)]);
    }
    const v = extractVoiceLabel(lower); if (v) fields.push(['Voz', v]);
    fields.push(['Forma', 'No personal e invariable (sustantivo verbal)']);
  } else if (lower.includes('verbo')) {
    fields.push(['Lema', word.lemma]);
    const p = extractPersonLabel(lower); if (p) fields.push(['Persona', p]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const t = extractTenseLabel(lower);
    if (t) {
      fields.push(['Tiempo morfológico', t]);
      fields.push(['Aspecto verbal', aspectFromTense(t)]);
    }
    const v = extractVoiceLabel(lower); if (v) fields.push(['Voz', v]);
    const m = extractMoodLabel(lower); if (m) fields.push(['Modo', m]);
  } else if (lower.includes('sustantivo') || lower.includes('artículo')) {
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
    if (code.startsWith('N1')) fields.push(['Declinación', '1.ª declinación']);
    else if (code.startsWith('N2')) fields.push(['Declinación', '2.ª declinación']);
    else if (code.startsWith('N3')) fields.push(['Declinación', '3.ª declinación']);
  } else if (lower.includes('adjetivo')) {
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
    fields.push(['Grado', lower.includes('comparativo') ? 'Comparativo' : lower.includes('superlativo') ? 'Superlativo' : 'Positivo']);
  } else if (lower.includes('pronombre')) {
    fields.push(['Subclase', posLabel]);
    const p = extractPersonLabel(lower); if (p) fields.push(['Persona', p]);
    const c = extractCaseLabel(lower); if (c) fields.push(['Caso', c]);
    const n = extractNumberLabel(lower); if (n) fields.push(['Número', n]);
    const g = extractGenderLabel(lower); if (g) fields.push(['Género', g]);
  } else {
    fields.push(['Categoría', posLabel]);
    fields.push(['Flexión', 'Palabra invariable']);
  }

  return {
    posLabel,
    sourceLabel,
    morphCode: code,
    fields,
    tegmcSummaryEs: tegmc?.s ? translateTegmcSummaryToSpanish(tegmc.s) : null,
    tegmcDescriptionEn: tegmc?.d || null,
    tegmcDescriptionEs: tegmc?.d ? translateTegmcDescriptionRuleBased(tegmc.d) : null,
    tegmcExampleEn: tegmc?.e || null
  };
}

function buildGreekWordDummiesSummary(word, verseWords, maculaRoleLabel) {
  const analysis = (word.morphAnalysisEs || '').toLowerCase();
  const gloss = word.glossEs || word.lemma;
  const prev = verseWords.find((w) => w.position === word.position - 1);
  const next = verseWords.find((w) => w.position === word.position + 1);
  const nearbyPrep = verseWords.find((w) => w.position < word.position && word.position - w.position <= 3 && isPrepWord(w));
  const nearbyArt = verseWords.find((w) => w.position < word.position && word.position - w.position <= 2 && isArticleWord(w));

  if (analysis.includes('artículo')) {
    return next
      ? `Es el artículo «el/la/los/las» (${word.morphAnalysisEs.split(',').slice(1).join(',').trim()}). Funciona como un imán que señala e identifica a «${next.greekForm}» (${next.glossEs}) con el mismo caso, género y número.`
      : 'Artículo determinado griego: identifica y concuerda en caso, número y género con su sustantivo.';
  }
  if (isPrepWord(word)) {
    return next
      ? `Es la preposición «${gloss}». Se une con «${next.greekForm}» (${next.glossEs}) para indicar dónde, cuándo, cómo o hacia dónde ocurre la acción.`
      : `Es la preposición invariable «${gloss}» que introduce una relación espacial, temporal o lógica.`;
  }
  if (analysis.includes('participio')) {
    return nearbyArt
      ? `Es un participio con artículo («${nearbyArt.greekForm} ${word.greekForm}»): en español se lee como «el que ${gloss}» (sustantivado o describiendo a alguien).`
      : `Es un participio («${gloss}»): mitad verbo y mitad adjetivo. Se enlaza con el verbo principal para decir cuándo, cómo o por qué pasa («al ${gloss} / habiendo / porque…»).`;
  }
  if (analysis.includes('infinitivo')) {
    return nearbyArt && prev && isPrepWord(prev)
      ? `Construcción de preposición + artículo + infinitivo («${prev.greekForm} ${nearbyArt.greekForm} ${word.greekForm}»): funciona como una pequeña oración de tiempo, causa o propósito («mientras/para/porque ${gloss}»).`
      : `Es el verbo en forma pura (infinitivo «${gloss}»), sin persona: completa la idea de otro verbo o expresa finalidad («para…»).`;
  }
  if (analysis.includes('verbo')) {
    const t = extractTenseLabel(analysis);
    const v = extractVoiceLabel(analysis);
    const aspectHint = t === 'Aoristo'
      ? 'el aoristo mira toda la acción como un evento completo (como una foto cerrada)'
      : t === 'Imperfecto'
      ? 'el imperfecto muestra la acción en movimiento en el pasado («estaba… / solía…»)'
      : t === 'Presente'
      ? 'el presente muestra la acción como proceso continuo o habitual'
      : t === 'Perfecto'
      ? 'el perfecto indica algo hecho antes cuyo resultado sigue vigente hoy'
      : 'expresa expectativa o proyección';
    return `Es una palabra de acción («${gloss}»): ${extractPersonLabel(analysis) || ''} ${extractNumberLabel(analysis) || ''}. En griego, ${aspectHint}${v ? `, y está en ${v.toLowerCase()}` : ''}.`.replace(/\s+/g, ' ').trim();
  }
  if (analysis.includes('nominativo')) {
    if (maculaRoleLabel.includes('Predicado') || (verseWords.some((w) => ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι'].includes(w.lemma)) && !nearbyArt)) {
      return `Está en caso NOMINATIVO sin artículo: aquí describe qué es o qué cualidad tiene el sujeto («${gloss}»), no simplemente un objeto aparte.`;
    }
    return `Está en caso NOMINATIVO: lleva la etiqueta de PROTAGONISTA / SUJETO («${gloss}»), es decir, quien realiza la acción o de quien trata la frase.`;
  }
  if (analysis.includes('genitivo')) {
    return nearbyPrep
      ? `Está en caso GENITIVO acompañado de la preposición «${nearbyPrep.greekForm}» (${nearbyPrep.glossEs}): juntos forman un bloque («${nearbyPrep.glossEs} ${gloss}»).`
      : `Está en caso GENITIVO: piensa en la palabra «DE» o «DESDE» («de ${gloss}»), porque muestra pertenencia, origen o relación con el término anterior.`;
  }
  if (analysis.includes('dativo')) {
    return nearbyPrep
      ? `Está en caso DATIVO regido por «${nearbyPrep.greekForm}» (${nearbyPrep.glossEs}): juntos indican lugar, medio o destinatario («${nearbyPrep.glossEs} ${gloss}»).`
      : `Está en caso DATIVO: equivale a «a / para / con / en ${gloss}» (destinatario, herramienta con la que se hace o lugar).`;
  }
  if (analysis.includes('acusativo')) {
    return nearbyPrep
      ? `Está en caso ACUSATIVO tras la preposición «${nearbyPrep.greekForm}» (${nearbyPrep.glossEs}): juntos indican dirección o alcance («${nearbyPrep.glossEs} ${gloss}»).`
      : `Está en caso ACUSATIVO: lleva la etiqueta de QUIEN RECIBE LA ACCIÓN del verbo («${gloss}» es el objeto directo).`;
  }
  if (analysis.includes('vocativo')) {
    return `Está en caso VOCATIVO: sirve para llamar o dirigirse directamente a alguien («¡${gloss}!»).`;
  }
  if (['δέ', 'γάρ', 'οὖν', 'μέν'].includes(word.lemma)) {
    return `Es una partícula pospositiva («${gloss}»): aunque en griego se sienta en el 2.º asiento de la frase, en español se lee al principio («Pero / Pues / Por tanto…»).`;
  }
  if (analysis.includes('conjunción') || analysis.includes('partícula')) {
    return `Es un conector o partícula («${gloss}») que une ideas o marca contraste, razón o finalidad dentro de este versículo.`;
  }
  return `Palabra («${gloss}») que aporta detalle o conexión dentro de la estructura de este versículo.`;
}

export function buildWordSyntaxDetail(word, verseWords, macula = null) {
  if (word.corpusSource === 'HEB' || isHebrewMorphCode(word.morphCode)) {
    return buildHebrewSyntaxDetail(word, verseWords);
  }
  const analysis = (word.morphAnalysisEs || '').toLowerCase();
  const maculaRoleLabel = macula ? getMaculaRoleSpanish(macula.role) : '';
  const confirmedName = maculaRoleLabel ? 'MACULA Greek (SBLGNT · CC BY 4.0)' : null;

  const nearbyArticle = verseWords.find(
    (other) => other.position < word.position && word.position - other.position <= 3 && isArticleWord(other)
  );
  const nearbyPrep = verseWords.find(
    (other) => other.position < word.position && word.position - other.position <= 3 && isPrepWord(other)
  );
  const verbInClause = verseWords.find(isFiniteVerb);
  const hasCopulative = verseWords.some(
    (w) => ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι'].includes(w.lemma) ||
      ['ἦν', 'ἐστίν', 'ἐστί', 'εἰσίν', 'ἔσται'].includes(w.greekForm)
  );

  let role = 'Elemento contextual de la cláusula';
  const explanation = [];
  const alternatives = [];

  if (analysis.includes('participio')) {
    role = nearbyArticle ? `Participio sustantivado («el que…») junto a ${nearbyArticle.greekForm}` : 'Participio circunstancial o atributivo';
    explanation.push('Combina valor verbal (tiempo/aspecto y voz) con caso, número y género para concordar con su referente.');
    if (!nearbyArticle) alternatives.push('Circunstancial (temporal, causal, modal o concesivo según el contexto).');
  } else if (analysis.includes('infinitivo')) {
    role = 'Complemento verbal o infinitivo sustantivado';
    explanation.push('Expresa la acción verbal sin persona; puede completar un verbo principal o expresar finalidad.');
  } else if (analysis.includes('verbo')) {
    role = 'Núcleo predicativo de la cláusula';
    explanation.push('Verbo finito que articula la acción o estado de la proposición.');
  } else if (analysis.includes('sustantivo') || analysis.includes('adjetivo') || analysis.includes('pronombre')) {
    if (nearbyPrep && (analysis.includes('genitivo') || analysis.includes('dativo') || analysis.includes('acusativo'))) {
      role = `Término regido por la preposición «${nearbyPrep.greekForm}»`;
      explanation.push(`Forma un sintagma preposicional junto a «${nearbyPrep.greekForm}», precisando lugar, tiempo, medio, causa o relación.`);
      if (!nearbyArticle) explanation.push('Carece de artículo (común tras preposiciones; no lo vuelve automáticamente indefinido).');
    } else if (analysis.includes('nominativo')) {
      if (hasCopulative && !nearbyArticle && verbInClause && word.position < verbInClause.position) {
        role = 'Probable predicado nominal anartro preverbal';
        explanation.push(`Sustantivo nominativo sin artículo colocado antes del verbo copulativo «${verbInClause.greekForm}». En griego suele expresar cualidad, naturaleza o categoría del sujeto.`);
        alternatives.push('Cualitativo (énfasis en la esencia o carácter).');
        alternatives.push('Definido por contexto o indefinido si el discurso lo exigiera.');
      } else if (nearbyArticle) {
        role = `Sujeto o nominal identificado con artículo («${nearbyArticle.greekForm}»)`;
        explanation.push('Su caso nominativo y artículo lo señalan típicamente como el sujeto o tema del que trata la cláusula.');
        alternatives.push('En cláusulas copulativas, el término articulado tiende a ser el sujeto.');
      } else {
        role = 'Nominativo anartro (sujeto, predicado nominal o aposición)';
        explanation.push('Su terminación nominativa indica sujeto o predicado; la falta de artículo no implica automáticamente «un/una».');
      }
    } else if (analysis.includes('acusativo')) {
      role = 'Complemento directo o extensión adverbial';
      explanation.push('Recibe la acción de un verbo transitivo, expresa extensión o actúa como sujeto lógico de un infinitivo.');
    } else if (analysis.includes('genitivo')) {
      role = 'Modificador nominal / complemento en genitivo';
      explanation.push('Limita o relaciona a otro término («de/desde»). Puede ser posesivo, de origen, partitivo, subjetivo o de objeto según el contexto.');
      alternatives.push('Genitivo subjetivo vs genitivo objetivo cuando modifica a sustantivos de acción o sentimiento.');
    } else if (analysis.includes('dativo')) {
      role = 'Complemento indirecto, instrumental o locativo';
      explanation.push('Puede señalar destinatario («a/para»), medio/instrumento («con/por») o esfera/ubicación («en»).');
      alternatives.push('Dativo de interés/destinatario frente a dativo instrumental o causal.');
    } else if (analysis.includes('vocativo')) {
      role = 'Vocativo (apelación directa)';
      explanation.push('Sirve para llamar o interpelar directamente al destinatario dentro del discurso.');
    }
  } else if (analysis.includes('artículo')) {
    role = 'Determinante / sustantivador';
    explanation.push('Concuerda en caso, número y género con el sustantivo siguiente o sustantiva un participio, adjetivo, infinitivo o frase preposicional.');
  } else if (analysis.includes('preposición')) {
    role = 'Cabeza de sintagma preposicional';
    explanation.push('Rige el caso del término que le sigue; el matiz concreto depende de la combinación preposición + caso.');
  } else if (analysis.includes('partícula') || ['δέ', 'γάρ', 'οὖν', 'μέν'].includes(word.lemma)) {
    role = 'Marcador discursivo / conector pospositivo';
    explanation.push('Enlaza esta cláusula con la anterior expresando transición, explicación o contraste; por regla pospositiva no abre la oración.');
  } else {
    explanation.push('Su interpretación sintáctica depende de los términos con los que concuerda o a los que modifica en esta cláusula.');
  }

  if (maculaRoleLabel) role = maculaRoleLabel;
  const dummiesWordSummary = buildGreekWordDummiesSummary(word, verseWords, maculaRoleLabel);

  return {
    confirmedSourceRole: maculaRoleLabel || null,
    confirmedSourceName: confirmedName,
    contextualRole: role,
    contextualExplanation: explanation.join(' ').trim(),
    dummiesWordSummary,
    alternativeReadings: alternatives,
    louwNidaCode: macula?.louwNida || null,
    semanticFrame: macula?.frame || null,
    isContextualInferenceOnly: !maculaRoleLabel
  };
}

export function analyzeVerseSyntax(words, maculaMap = new Map()) {
  if (words.length && (words[0].corpusSource === 'HEB' || isHebrewMorphCode(words[0].morphCode))) {
    return analyzeHebrewVerseSyntax(words);
  }
  if (!words.length) {
    return {
      hasMaculaData: false,
      clauseSummary: 'Sin palabras cargadas en este versículo.',
      constructionSkeleton: '',
      constructionDummies: '',
      items: [],
      wordRoleTags: {},
      appliedRuleIds: []
    };
  }

  const macMap = maculaMap || new Map();
  let hasMacula = false;
  const roleTags = {};
  for (const w of words) {
    const m = macMap.get(w.id);
    const mRole = m ? getMaculaRoleSpanish(m.role) : '';
    if (mRole) {
      hasMacula = true;
      roleTags[w.id] = mRole.split(' (MACULA)')[0];
    } else {
      const det = buildWordSyntaxDetail(w, words, null);
      roleTags[w.id] = det.contextualRole.split(' (')[0].slice(0, 34);
    }
  }

  const verbs = words.filter(isFiniteVerb);
  const participles = words.filter((w) => (w.morphAnalysisEs || '').toLowerCase().includes('participio'));
  const infinitives = words.filter((w) => (w.morphAnalysisEs || '').toLowerCase().includes('infinitivo'));
  const preps = words.filter(isPrepWord);
  const postpositives = words.filter((w) => ['δέ', 'γάρ', 'οὖν', 'μέν'].includes(w.lemma));

  const appliedRuleIds = new Set();
  const items = [];

  const hasCopulative = words.some(
    (w) => ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι'].includes(w.lemma) ||
      ['ἦν', 'ἐστίν', 'ἐστί', 'εἰσίν', 'ἔσται'].includes(w.greekForm)
  );

  // Skeleton & Dummies overview of the sentence
  const macSubjects = words.filter((w) => macMap.get(w.id)?.role === 's');
  const macObjects = words.filter((w) => macMap.get(w.id)?.role === 'o');
  const macPreds = words.filter((w) => macMap.get(w.id)?.role === 'p');
  const nominatives = words.filter((w) => {
    const a = (w.morphAnalysisEs || '').toLowerCase();
    return a.includes('nominativo') && !a.includes('artículo');
  });
  const accusatives = words.filter((w) => {
    const a = (w.morphAnalysisEs || '').toLowerCase();
    const hasPrepRightBefore = words.some((p) => isPrepWord(p) && p.position < w.position && w.position - p.position <= 2);
    return a.includes('acusativo') && !a.includes('artículo') && !hasPrepRightBefore;
  });

  const subjWords = macSubjects.length ? macSubjects : nominatives;
  const objWords = macObjects.length ? macObjects : accusatives;

  let constructionSkeleton = '';
  let constructionDummies = '';

  if (verbs.length && hasCopulative && (macPreds.length || nominatives.length >= 2)) {
    const subjTxt = subjWords[0] ? `«${subjWords[0].greekForm}» (${subjWords[0].glossEs})` : 'sujeto contextual';
    const predTxt = macPreds[0]
      ? `«${macPreds[0].greekForm}» (${macPreds[0].glossEs})`
      : (nominatives[1] ? `«${nominatives[1].greekForm}» (${nominatives[1].glossEs})` : 'atributo');
    constructionSkeleton = `Cláusula copulativa: Sujeto ${subjTxt} + verbo «${verbs[0].greekForm}» + predicado nominal ${predTxt}.`;
    constructionDummies = `Este versículo funciona como una ficha descriptiva con el signo «=» (${verbs[0].glossEs}): nos dice qué ES o cómo ES el sujeto (${subjTxt}).`;
    appliedRuleIds.add('caso_nominativo');
  } else if (verbs.length) {
    const v0 = verbs[0];
    const sTxt = subjWords[0] ? `Sujeto: «${subjWords[0].greekForm}» (${subjWords[0].glossEs})` : 'Sujeto implícito en el verbo';
    const oTxt = objWords[0] ? ` · Objeto directo: «${objWords[0].greekForm}» (${objWords[0].glossEs})` : '';
    const vFirst = v0.position <= 2;
    constructionSkeleton = `Núcleo verbal: «${v0.greekForm}» (${v0.glossEs}) · ${sTxt}${oTxt}.`;
    constructionDummies = vFirst
      ? `El versículo abre poniendo en primer plano la acción («${v0.glossEs}»${subjWords[0] ? `, realizada por «${subjWords[0].glossEs}»` : ''}${objWords[0] ? ` sobre «${objWords[0].glossEs}»` : ''}). Recuerda que en griego el caso (terminación) y no el orden indica quién hace qué.`
      : `La frase identifica quién actúa (${subjWords[0] ? `«${subjWords[0].glossEs}»` : 'el sujeto del verbo'}), qué acción realiza («${v0.glossEs}»)${objWords[0] ? ` y qué recibe esa acción («${objWords[0].glossEs}»)` : ''}.`;
    appliedRuleIds.add('orden_palabras_prominencia');
  } else {
    constructionSkeleton = 'Expresión nominal o exclamativa sin verbo finito explícito.';
    constructionDummies = 'Este versículo presenta los términos enlazados por casos, artículos o preposiciones sin un verbo conjugado principal (común en saludos, títulos o enlaces con el versículo anterior).';
  }

  // 1. Prepositional Phrases detection
  for (const pr of preps.slice(0, 3)) {
    const governed = words.find(
      (w) => w.position > pr.position && w.position - pr.position <= 3 && !isArticleWord(w) &&
        ((w.morphAnalysisEs || '').toLowerCase().includes('genitivo') ||
         (w.morphAnalysisEs || '').toLowerCase().includes('dativo') ||
         (w.morphAnalysisEs || '').toLowerCase().includes('acusativo') ||
         (w.morphAnalysisEs || '').toLowerCase().includes('infinitivo'))
    );
    if (governed) {
      const govLower = (governed.morphAnalysisEs || '').toLowerCase();
      const isArtInf = govLower.includes('infinitivo') && words.some((a) => a.position > pr.position && a.position < governed.position && isArticleWord(a));
      const caseFound = extractCaseLabel(govLower);
      const rId = isArtInf ? 'infinitivo_articular_tiempo' : 'preposiciones_regimen';
      appliedRuleIds.add(rId);
      const span = words.filter((w) => w.position >= pr.position && w.position <= governed.position).map((w) => w.greekForm).join(' ');
      items.push({
        title: isArtInf
          ? `Infinitivo articular con preposición («${span}»)`
          : `Sintagma preposicional («${span}»)`,
        description: isArtInf
          ? `La preposición «${pr.greekForm}» + artículo neutro + infinitivo «${governed.greekForm}» forma una cláusula subordinada de tiempo, causa o finalidad.`
          : `«${pr.greekForm}» (${pr.glossEs}) rige a «${governed.greekForm}» (${governed.glossEs}) en caso ${caseFound || 'oblicuo'}. La combinación preposición + caso fija el matiz espacial, temporal o lógico.`,
        dummiesTip: isArtInf
          ? 'Receta griega: preposición + artículo + infinitivo se lee como «mientras / para / porque + verbo».'
          : `Lee este bloque junto («${pr.glossEs} ${governed.glossEs}»): funciona como una pieza que responde dónde, cuándo, por qué o cómo.`,
        greekSnippet: span,
        isConfirmedSource: true,
        ruleId: rId,
        parallelRefs: []
      });
    }
  }

  // 2. Copulative + Anarthrous Predicate (Colwell / Anarthrous) & Granville Sharp
  const anarthrousNouns = words.filter((w) => {
    const isNoun = (w.morphAnalysisEs || '').toLowerCase().includes('sustantivo');
    const hasArtBefore = words.some((prev) => prev.position < w.position && w.position - prev.position <= 2 && isArticleWord(prev));
    return isNoun && !hasArtBefore;
  });

  if (hasCopulative && anarthrousNouns.length) {
    const copVerbs = words.filter((w) => ['εἰμί', 'ειμι', 'γίγνομαι', 'γίνομαι'].includes(w.lemma) || ['ἦν', 'ἐστίν', 'ἐστί', 'εἰσίν', 'ἔσται'].includes(w.greekForm));
    const colwellCandidate = anarthrousNouns.find((n) => {
      if (!(n.morphAnalysisEs || '').toLowerCase().includes('nominativo')) return false;
      return copVerbs.some((cv) => cv.position > n.position && cv.position - n.position <= 3);
    });
    const noun = colwellCandidate || anarthrousNouns.find((n) => (n.morphAnalysisEs || '').toLowerCase().includes('nominativo')) || anarthrousNouns[0];
    const isPreverbal = Boolean(colwellCandidate);
    const rId = isPreverbal ? 'regla_colwell_predicado' : 'sustantivo_anartro';
    appliedRuleIds.add(rId);
    const mac = macMap.get(noun.id);
    const macRole = mac ? getMaculaRoleSpanish(mac.role) : '';
    items.push({
      title: isPreverbal
        ? `Predicado nominal preverbal sin artículo («${noun.greekForm}»)`
        : `Sustantivo anartro (sin artículo) con verbo copulativo`,
      description:
        `«${noun.greekForm}» (${noun.morphAnalysisEs}) aparece sin artículo junto al verbo copulativo. ` +
        (macRole ? `Dato MACULA: ${macRole}. ` : '') +
        'En griego la falta de artículo no lo vuelve automáticamente indefinido («un/una»): a menudo destaca la cualidad o naturaleza del sujeto.',
      dummiesTip: '¡Cuidado!: en griego NO existe la palabra «un/una». Omitir «el/la» aquí suele servir para describir qué clase o naturaleza es algo.',
      greekSnippet: noun.greekForm,
      isConfirmedSource: Boolean(macRole),
      ruleId: rId,
      parallelRefs: [
        { label: 'Juan 1:1', bookId: 'nt_jhn', chapterKey: '1', verseKey: '1' },
        { label: '1 Juan 4:8', bookId: 'nt_1jn', chapterKey: '4', verseKey: '8' }
      ]
    });
  }

  for (let i = 0; i + 3 < words.length; i++) {
    const w0 = words[i];
    if (!isArticleWord(w0)) continue;
    const artCase = extractCaseLabel((w0.morphAnalysisEs || '').toLowerCase());
    if (!artCase) continue;
    const artCaseLower = artCase.toLowerCase();
    const kaiIdx = words.findIndex((w, idx) => idx > i + 1 && idx <= i + 3 && w.lemma === 'καί');
    if (kaiIdx < 0 || kaiIdx + 1 >= words.length) continue;
    const w1 = words[kaiIdx - 1];
    const w3 = words[kaiIdx + 1];
    const a1 = (w1.morphAnalysisEs || '').toLowerCase();
    const a3 = (w3.morphAnalysisEs || '').toLowerCase();
    const sameCase1 = a1.includes(artCaseLower);
    const sameCase3 = a3.includes(artCaseLower);
    if (
      sameCase1 && sameCase3 &&
      (a1.includes('sustantivo') || a1.includes('participio')) && a1.includes('singular') &&
      (a3.includes('sustantivo') || a3.includes('participio')) && a3.includes('singular') &&
      !isArticleWord(w3)
    ) {
      appliedRuleIds.add('granville_sharp');
      const snippet = words.slice(i, kaiIdx + 2).map((w) => w.greekForm).join(' ');
      items.push({
        title: `Construcción Granville Sharp («${snippet}»)`,
        description: `Un único artículo («${w0.greekForm}») en ${artCase} rige a dos sustantivos/participios en singular y mismo caso unidos por καί sin repetir el artículo ante el segundo.`,
        dummiesTip: `Como decir «el jefe y maestro»: un solo «el» agrupa dos títulos en el mismo caso referidos a la misma persona o realidad.`,
        greekSnippet: snippet,
        isConfirmedSource: true,
        ruleId: 'granville_sharp',
        parallelRefs: [{ label: 'Tito 2:13', bookId: 'nt_tit', chapterKey: '2', verseKey: '13' }]
      });
      break;
    }
  }

  // 3. Genitive Absolute & Genitive Chains
  const genParticiple = participles.find((p) => (p.morphAnalysisEs || '').toLowerCase().includes('genitivo'));
  const genNounNearby = genParticiple && words.find(
    (w) => w.id !== genParticiple.id && Math.abs(w.position - genParticiple.position) <= 3 &&
      ((w.morphAnalysisEs || '').toLowerCase().includes('genitivo')) && !isPrepWord(w) && !isArticleWord(w)
  );
  if (genParticiple && genNounNearby) {
    appliedRuleIds.add('genitivo_absoluto');
    const pairTxt = genNounNearby.position < genParticiple.position
      ? `${genNounNearby.greekForm} ${genParticiple.greekForm}`
      : `${genParticiple.greekForm} ${genNounNearby.greekForm}`;
    items.push({
      title: `Posible genitivo absoluto («${pairTxt}»)`,
      description: `Un referente y un participio van juntos en caso genitivo para crear un marco temporal o circunstancial independiente («mientras / cuando…»).`,
      dummiesTip: 'Cuando un nombre y un participio aparecen juntos en genitivo, abren el telón de fondo de la escena («Mientras X hacía esto…»).',
      greekSnippet: pairTxt,
      isConfirmedSource: false,
      ruleId: 'genitivo_absoluto',
      parallelRefs: [{ label: 'Mateo 17:5', bookId: 'nt_mat', chapterKey: '17', verseKey: '5' }]
    });
  } else {
    // Normal genitive modifier chain (noun + genitive noun without prep)
    const genMod = words.find((w, idx) => {
      const a = (w.morphAnalysisEs || '').toLowerCase();
      if (!a.includes('genitivo') || isArticleWord(w) || isPrepWord(w)) return false;
      const hasPrepBefore = words.some((p) => isPrepWord(p) && p.position < w.position && w.position - p.position <= 2);
      const prevNoun = idx > 0 && words.slice(Math.max(0, idx - 3), idx).some((p) => (p.morphAnalysisEs || '').toLowerCase().includes('sustantivo'));
      return !hasPrepBefore && prevNoun;
    });
    if (genMod) {
      const head = words.find((p) => p.position < genMod.position && genMod.position - p.position <= 3 && (p.morphAnalysisEs || '').toLowerCase().includes('sustantivo'));
      appliedRuleIds.add('caso_genitivo');
      items.push({
        title: `Modificador en caso genitivo («${genMod.greekForm}»)`,
        description: head
          ? `«${genMod.greekForm}» (${genMod.glossEs}) está en genitivo especificando o limitando a «${head.greekForm}» (${head.glossEs}) con relación de «de / procedente de».`
          : `«${genMod.greekForm}» está en genitivo indicando pertenencia, origen o relación («de ${genMod.glossEs}»).`,
        dummiesTip: `Pon mentalmente «DE» delante de «${genMod.glossEs}» para conectarlo con la palabra anterior${head ? ` («${head.glossEs} de ${genMod.glossEs}»)` : ''}.`,
        greekSnippet: head ? `${head.greekForm} … ${genMod.greekForm}` : genMod.greekForm,
        isConfirmedSource: true,
        ruleId: 'caso_genitivo',
        parallelRefs: []
      });
    }
  }

  // 4. Case interplay: Nominative & Accusative
  if (nominatives.length && accusatives.length) {
    const subj = nominatives[0];
    const obj = accusatives[0];
    appliedRuleIds.add('caso_nominativo');
    appliedRuleIds.add('caso_acusativo');
    items.push({
      title: 'Roles por casos: nominativo (sujeto) y acusativo (objeto)',
      description: `«${subj.greekForm}» (${subj.glossEs}) va en nominativo y «${obj.greekForm}» (${obj.glossEs}) en acusativo. Las terminaciones marcan quién realiza la acción y quién la recibe, sin depender del orden.`,
      dummiesTip: `Aunque cambiaran de sitio en la frase, «${subj.glossEs}» lleva la etiqueta de quien actúa y «${obj.glossEs}» la de quien recibe la acción.`,
      greekSnippet: `${subj.greekForm} … ${obj.greekForm}`,
      isConfirmedSource: Boolean(macMap.get(subj.id)?.role || macMap.get(obj.id)?.role),
      ruleId: 'caso_nominativo',
      parallelRefs: [
        { label: 'Génesis 1:1', bookId: 'lxx_gen', chapterKey: '1', verseKey: '1' },
        { label: 'Juan 3:16', bookId: 'nt_jhn', chapterKey: '3', verseKey: '16' }
      ]
    });
  }

  // 5. Core Verbs, Aspect & Periphrastic Constructions
  if (verbs.length) {
    const v = verbs[0];
    const vl = (v.morphAnalysisEs || '').toLowerCase();
    let vRule = 'aspecto_verbal_intro';
    let aspectDesc = `El verbo «${v.greekForm}» (${v.morphAnalysisEs}) actúa como núcleo predicativo de la cláusula.`;
    let vDummies = `«${v.glossEs}» es el motor de la oración: nos dice qué ocurre y quién lo realiza.`;

    if (hasCopulative && participles.length && ['εἰμί', 'ειμι'].includes(v.lemma)) {
      vRule = 'construccion_perifrastica';
      aspectDesc = `Posible construcción perifrástica: «${v.greekForm}» + participio «${participles[0].greekForm}» para enfatizar duración o estado continuo.`;
      vDummies = `En lugar de un solo verbo, combina «estar» + participio (como decir en español «estaba ${participles[0].glossEs}»).`;
    } else if (vl.includes('aoristo')) {
      vRule = 'tiempo_aoristo';
      aspectDesc = `El verbo «${v.greekForm}» usa aoristo (aspecto perfectivo/global): presenta la acción como un evento completo de principio a fin.`;
      vDummies = `El aoristo funciona como una foto completa del evento («${v.glossEs}» como hecho redondo, sin alargarse en el proceso).`;
    } else if (vl.includes('imperfecto')) {
      vRule = 'tiempo_imperfecto';
      aspectDesc = `El verbo «${v.greekForm}» está en imperfecto (pasado imperfectivo): describe un proceso continuo, repetido o el trasfondo de la escena.`;
      vDummies = `Como una película en el pasado: «estaba ${v.glossEs}» o «solía ${v.glossEs}».`;
    } else if (vl.includes('presente')) {
      vRule = 'tiempo_presente';
      aspectDesc = `El verbo «${v.greekForm}» está en presente (aspecto imperfectivo): expresa acción en curso, verdad habitual o presente histórico.`;
      vDummies = `Muestra la acción en desarrollo («está ${v.glossEs}» / suele hacerlo).`;
    } else if (vl.includes('perfecto')) {
      vRule = 'tiempo_perfecto_pluscuam';
      aspectDesc = `El verbo «${v.greekForm}» está en perfecto (aspecto estativo): señala un acto pasado cuyo resultado permanece vigente.`;
      vDummies = `Indica algo que ocurrió antes pero su efecto SIGUE vivo ahora mismo.`;
    }

    appliedRuleIds.add(vRule);
    appliedRuleIds.add('aspecto_verbal_intro');
    items.push({
      title: `Verbo núcleo y aspecto verbal («${v.greekForm}»)`,
      description: aspectDesc,
      dummiesTip: vDummies,
      greekSnippet: v.greekForm,
      isConfirmedSource: true,
      ruleId: vRule,
      parallelRefs: []
    });
  }

  // 6. Participles & Infinitives
  if (participles.length) {
    const p = participles[0];
    const hasArt = words.some((prev) => prev.position < p.position && p.position - prev.position <= 2 && isArticleWord(prev));
    appliedRuleIds.add('participio_usos');
    items.push({
      title: hasArt ? `Participio sustantivado («${p.greekForm}»)` : `Participio circunstancial («${p.greekForm}»)`,
      description: hasArt
        ? `«${p.greekForm}» lleva artículo delante y actúa como sustantivo verbal («el que ${p.glossEs}»).`
        : `«${p.greekForm}» (${p.lemma}) es un participio sin artículo que modifica circunstancialmente la acción principal (tiempo, causa, modo o condición).`,
      dummiesTip: hasArt
        ? `Cuando un participio lleva artículo («el/la»), tradúcelo como «el que ${p.glossEs}».`
        : `Sin artículo, encájalo en la frase diciendo «al / después de / mientras / porque ${p.glossEs}».`,
      greekSnippet: p.greekForm,
      isConfirmedSource: true,
      ruleId: 'participio_usos',
      parallelRefs: [{ label: 'Mateo 28:19', bookId: 'nt_mat', chapterKey: '28', verseKey: '19' }]
    });
  } else if (infinitives.length) {
    const inf = infinitives[0];
    appliedRuleIds.add('infinitivo_usos');
    items.push({
      title: `Construcción con infinitivo («${inf.greekForm}»)`,
      description: `«${inf.greekForm}» (${inf.lemma}) es un infinitivo invariable que completa un verbo principal o indica finalidad.`,
      dummiesTip: `Es el verbo sin persona (terminado en -ar/-er/-ir en español): dice qué se quiere, puede o busca hacer.`,
      greekSnippet: inf.greekForm,
      isConfirmedSource: true,
      ruleId: 'infinitivo_usos',
      parallelRefs: [{ label: 'Filipenses 2:6', bookId: 'nt_php', chapterKey: '2', verseKey: '6' }]
    });
  }

  // 7. Subordination, Negations, Conditionals & Postpositives
  const purposeWord = words.find((w) => ['ἵνα', 'ὅπως', 'ὥστε'].includes(w.lemma));
  if (purposeWord) {
    appliedRuleIds.add('clausulas_proposito_resultado');
    items.push({
      title: `Cláusula de propósito o resultado («${purposeWord.greekForm}»)`,
      description: `«${purposeWord.greekForm}» introduce la finalidad («para que…»), el contenido tras verbos de petición o el resultado («de modo que…»).`,
      dummiesTip: `Es una señal de meta o consecuencia: lee lo que sigue preguntándote «¿para qué?» o «¿con qué resultado?».`,
      greekSnippet: purposeWord.greekForm,
      isConfirmedSource: true,
      ruleId: 'clausulas_proposito_resultado',
      parallelRefs: [{ label: 'Juan 3:16', bookId: 'nt_jhn', chapterKey: '3', verseKey: '16' }]
    });
  }

  const condWord = words.find((w) => ['εἰ', 'ἐάν', 'ἐὰν'].includes(w.lemma));
  if (condWord) {
    appliedRuleIds.add('oraciones_condicionales');
    items.push({
      title: `Oración condicional («${condWord.greekForm}»)`,
      description: `«${condWord.greekForm}» abre una condición («si…»). Con εἰ + indicativo presenta el caso como supuesto real para argumentar; con ἐάν + subjuntivo expresa condición eventual.`,
      dummiesTip: `Equivale al «SI pasa esto…» en español.`,
      greekSnippet: condWord.greekForm,
      isConfirmedSource: true,
      ruleId: 'oraciones_condicionales',
      parallelRefs: []
    });
  }

  const negWords = words.filter((w) => ['οὐ', 'οὐκ', 'οὐχ', 'μή', 'μὴ', 'οὐχί'].includes(w.greekForm.toLowerCase()) || ['οὐ', 'μή'].includes(w.lemma));
  if (negWords.length) {
    const hasDoubleNeg = words.some((w, i) => w.lemma === 'οὐ' && words[i + 1]?.lemma === 'μή');
    appliedRuleIds.add('adverbios_negaciones');
    items.push({
      title: hasDoubleNeg ? 'Doble negación enfática (οὐ μή)' : `Negación (${negWords.map((n) => n.greekForm).join(', ')})`,
      description: hasDoubleNeg
        ? 'οὐ μή juntos refuerzan la negación al máximo («de ninguna manera / jamás»).'
        : 'οὐ niega hechos objetivos (normalmente con indicativo), mientras μή niega mandatos, deseos, supuestos o infinitivos/participios.',
      dummiesTip: hasDoubleNeg
        ? 'En griego dos «no» seguidos NO se cancelan: multiplican la fuerza («¡de ningún modo!»).'
        : 'οὐ = «no» de un hecho; μή = «no» de una orden, duda o posibilidad.',
      greekSnippet: negWords[0].greekForm,
      isConfirmedSource: true,
      ruleId: 'adverbios_negaciones',
      parallelRefs: []
    });
  }

  if (postpositives.length) {
    const pp = postpositives[0];
    appliedRuleIds.add('particulas_pospositivas');
    items.push({
      title: `Partícula pospositiva («${pp.greekForm}»)`,
      description: `«${pp.greekForm}» ocupa la segunda posición de su cláusula por regla griega, pero en español se coloca al inicio («Pero / Pues / Por tanto»).`,
      dummiesTip: `Palabra «tímida»: siempre va en 2.º lugar en griego, aunque al traducir la pasas al 1.er lugar.`,
      greekSnippet: pp.greekForm,
      isConfirmedSource: true,
      ruleId: 'particulas_pospositivas',
      parallelRefs: [{ label: 'Efesios 2:8', bookId: 'nt_eph', chapterKey: '2', verseKey: '8' }]
    });
  }

  const partsSummary = [`${words.length} palabras: ${verbs.length} verbo(s) finito(s)`];
  if (participles.length) partsSummary.push(`, ${participles.length} participio(s)`);
  if (infinitives.length) partsSummary.push(`, ${infinitives.length} infinitivo(s)`);
  if (preps.length) partsSummary.push(`, ${preps.length} preposición(es)`);
  partsSummary.push('.');
  partsSummary.push(
    hasMacula
      ? ' Análisis apoyado por MACULA Greek (SBLGNT) y nuestra biblioteca de reglas.'
      : ' Construcción deducida con nuestra biblioteca de reglas morfosintácticas.'
  );

  return {
    hasMaculaData: hasMacula,
    clauseSummary: partsSummary.join(''),
    constructionSkeleton,
    constructionDummies,
    items,
    wordRoleTags: roleTags,
    appliedRuleIds: [...appliedRuleIds]
  };
}

export function recommendRulesForWord(word, verseWords) {
  if (word.corpusSource === 'HEB' || isHebrewMorphCode(word.morphCode)) {
    return recommendHebrewRulesForWord(word);
  }
  const analysis = (word.morphAnalysisEs || '').toLowerCase();
  const code = (word.morphCode || '').toUpperCase();
  const rec = new Set();

  if (analysis.includes('artículo')) {
    rec.add('articulo_determinado');
  } else if (analysis.includes('sustantivo')) {
    const hasArtBefore = verseWords.some(
      (it) => it.position < word.position && word.position - it.position <= 3 && isArticleWord(it)
    );
    if (!hasArtBefore) rec.add('sustantivo_anartro');
    if (analysis.includes('nominativo')) rec.add('caso_nominativo');
    else if (analysis.includes('genitivo')) rec.add('caso_genitivo');
    else if (analysis.includes('dativo')) rec.add('caso_dativo');
    else if (analysis.includes('acusativo')) rec.add('caso_acusativo');
    else if (analysis.includes('vocativo')) rec.add('caso_vocativo');

    if (code.startsWith('N1')) rec.add('primera_declinacion');
    else if (code.startsWith('N2')) rec.add('segunda_declinacion');
    else if (code.startsWith('N3')) rec.add('tercera_declinacion');
    else if (code === 'N' || code.endsWith('-PRI')) rec.add('sustantivos_indeclinables');
  } else if (analysis.includes('participio')) {
    rec.add('participio_usos');
    if (analysis.includes('genitivo')) rec.add('genitivo_absoluto');
  } else if (analysis.includes('infinitivo')) {
    rec.add('infinitivo_usos');
    const hasPrepArt = verseWords.some((it) => it.position < word.position && word.position - it.position <= 2 && isArticleWord(it));
    if (hasPrepArt) rec.add('infinitivo_articular_tiempo');
  } else if (analysis.includes('verbo')) {
    rec.add('aspecto_verbal_intro');
    if (analysis.includes('aoristo')) rec.add('tiempo_aoristo');
    else if (analysis.includes('imperfecto')) rec.add('tiempo_imperfecto');
    else if (analysis.includes('presente')) rec.add('tiempo_presente');
    else if (analysis.includes('perfecto')) rec.add('tiempo_perfecto_pluscuam');
    else if (analysis.includes('futuro')) rec.add('tiempo_futuro');
    if (analysis.includes('subjuntivo') || analysis.includes('imperativo') || analysis.includes('optativo')) rec.add('modos_verbales');
    if (analysis.includes('media') || analysis.includes('pasiva') || analysis.includes('deponente')) rec.add('voces_verbales');
    if (code.startsWith('V2') || code.startsWith('V3') || code.startsWith('V4')) rec.add('verbos_contractos');
    if (/^V[56789]/.test(code) || ['εἰμί', 'δίδωμι', 'τίθημι', 'ἵστημι'].includes(word.lemma)) rec.add('verbos_en_mi_irregulares');
  } else if (analysis.includes('adjetivo')) {
    rec.add('adjetivos_funciones');
    if (analysis.includes('comparativo') || analysis.includes('superlativo') || code.startsWith('A1B')) rec.add('adjetivos_comparacion_2term');
  } else if (analysis.includes('pronombre')) {
    if (analysis.includes('relativo') || analysis.includes('demostrativo') || analysis.includes('interrogativo') || analysis.includes('indefinido')) {
      rec.add('pronombres_demostrativos_relativos');
    } else {
      rec.add('pronombres_personales_reflexivos');
    }
  } else if (analysis.includes('preposición') || code === 'PREP' || code === 'P') {
    rec.add('preposiciones_regimen');
  } else if (analysis.includes('partícula') || ['δέ', 'γάρ', 'οὖν', 'μέν'].includes(word.lemma)) {
    rec.add('particulas_pospositivas');
  } else if (analysis.includes('conjunción') || code === 'CONJ') {
    if (['ἵνα', 'ὅπως', 'ὥστε'].includes(word.lemma)) rec.add('clausulas_proposito_resultado');
    else if (['εἰ', 'ἐάν'].includes(word.lemma)) rec.add('oraciones_condicionales');
    else rec.add('conjunciones_subordinacion');
  } else if (analysis.includes('adverbio') || code === 'ADV') {
    rec.add('adverbios_negaciones');
  }

  if (rec.size === 0) rec.add('orden_palabras_prominencia');
  return [...rec];
}
