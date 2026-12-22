import {
  isHebrewMorphCode,
  buildHebrewMorphDetail
} from './hebrew-morph.js';

export const TERMINOLOGY_ENTRIES = [
  // Casos griegos
  ['Nominative', 'Nominativo', 'Casos (Griego)', 'Caso del sujeto, del predicado nominal y de la aposición o título.', 'Imagina que cada palabra en una escena lleva un chaleco de trabajo distinto. El nominativo es el chaleco de protagonista: señala de quién o de qué estamos hablando en la oración. No importa si la persona está corriendo o simplemente sentada; si la frase gira alrededor de ella, lleva este chaleco.\n\nTambién se usa cuando el verbo solo dice ser o estar para describir al protagonista, como cuando dices la mesa es grande. En griego nunca adivines al protagonista solo por ir primero en la fila: siempre confirma que lleve la terminación de nominativo.'],
  ['Genitive', 'Genitivo', 'Casos (Griego)', 'Caso de relación, procedencia, posesión, partición o separación.', 'El genitivo es el chaleco que muestra un vínculo o relación entre dos palabras. La pista más rápida para empezar es traducirlo con la palabra de, como en la bicicleta de Luis o la puerta de la casa, porque muchas veces sí indica dueño o pertenencia.\n\nPero no te quedes corto pensando que solo sirve para dueños. En la vida diaria también decimos el vaso de agua, que es contenido, o el amor de madre, que puede ser el amor que ella da o el que recibe. Además, el genitivo indica origen, separación o una parte sacada de un grupo grande.'],
  ['Dative', 'Dativo', 'Casos (Griego)', 'Caso de destinatario (objeto indirecto), instrumento/medio, modo o ubicación.', 'El dativo es el chaleco todoterreno del griego, porque junta en una sola forma tres trabajos que en español expresamos con distintas palabritas cortas. Primero, avisa a quién va dirigido algo, como en le traje pan a mi amigo. Segundo, señala la herramienta o el medio, como en abrió la puerta con la llave. Tercero, ubica el lugar o el momento, como en nos vemos en la esquina.\n\nPor eso no conviene casarlo con una sola traducción fija. Cuando veas un dativo sin preposición delante, prueba cuál idea suena más natural en la conversación: destinatario, herramienta o lugar.'],
  ['Accusative', 'Acusativo', 'Casos (Griego)', 'Caso del objeto directo, dirección espacial, extensión de tiempo y sujeto de infinitivo.', 'El acusativo es el chaleco de quien recibe directamente la acción del verbo. Si dices Sara lavó los platos o el niño pateó el balón, los platos y el balón reciben la acción en directo, así que en griego llevarían este chaleco.\n\nTambién sirve para marcar cuánto dura algo o cuánta distancia se recorre, como caminar toda la tarde, y en frases con un verbo en infinitivo suele indicar quién realiza esa acción. Solo recuerda que unos pocos verbos especiales, como oír o creer, prefieren otros casos.'],
  ['Vocative', 'Vocativo', 'Casos (Griego)', 'Caso de apelación, invocación o llamada directa al interlocutor.', 'El vocativo es la forma que usas cuando llamas directamente a alguien para hablarle de frente. Es exactamente lo que haces en casa cuando gritas: mamá, ya llegué, o en la calle cuando dices: amigo, espera un segundo.\n\nEn los textos bíblicos aparece muchísimo en oraciones, discursos y conversaciones cuando alguien dice Señor, Maestro o hermanos. Cuando le hablas a varias personas a la vez, suele escribirse igual que el nominativo, así que la historia te deja ver el tono de llamada.'],
  ['Oblique Cases', 'Casos oblicuos', 'Casos (Griego)', 'Conjunto formado por genitivo, dativo y acusativo (por oposición al nominativo/vocativo).', 'Cuando los libros hablan de casos oblicuos, no te asustes por el nombre raro. Es solo una forma rápida de meter en una misma bolsa a todos los casos que cumplen trabajo de complemento, es decir, todos menos el protagonista y la llamada directa.\n\nEn griego esa bolsa contiene tres chalecos: el genitivo, el dativo y el acusativo. Imagina un equipo de trabajo donde el nominativo lleva el micrófono principal y los casos oblicuos le pasan las herramientas, el lugar y el objeto sobre el que trabaja.'],
  ['Predicate Nominative', 'Predicado nominal', 'Sintaxis nominal', 'Sustantivo o adjetivo en nominativo unido al sujeto por un verbo copulativo (εἰμί, γίγνομαι).', 'Un predicado nominal es la palabra que usamos después de un verbo como ser o estar para describir o identificar al protagonista. En la frase mi vecino es panadero, el protagonista es mi vecino y el predicado nominal es panadero.\n\nComo ese verbo funciona como un puente igualador, en griego tanto el protagonista como su descripción llevan el chaleco de nominativo. Fijarse en cuál lleva artículo y cuál va adelante ayuda muchísimo a saber qué palabra identifica al tema y cuál resalta su cualidad.'],
  ['Apposition', 'Aposición', 'Sintaxis nominal', 'Palabra o frase colocada junto a otra en el mismo caso para aclararla o precisarla.', 'Una aposición es simplemente una aclaración que pones justo al lado de un nombre para precisar de quién hablas, casi siempre entre comas. Por ejemplo, cuando presentas a alguien diciendo: conozco a Carlos, el mecánico de la esquina, esa segunda parte es la aposición.\n\nEn griego esa aclaración se pone el mismo uniforme de caso gramatical que el nombre principal, como ocurre en Pablo, apóstol de Jesucristo. Así ambos pedazos quedan amarrados sin dejar duda de que hablan de la misma persona.'],

  // Artículo y definitud
  ['Definite Article', 'Artículo determinado', 'Artículo y Definitud', 'ὁ, ἡ, τό; concuerda en caso, número y género y puede sustantivar cualquier palabra o sintagma.', 'El artículo determinado es nuestra palabrita cotidiana el, la, los o las. Sirve para apuntar a algo concreto que tanto tú como quien te escucha ya tienen en mente. No es lo mismo decir pásame una silla cualquiera que decir pásame la silla roja.\n\nEn griego esta palabrita hace trabajo doble: cambia de forma para coincidir con su nombre y ayudarte a emparejar palabras, aunque estén separadas. Además, colocada delante de un adjetivo, un participio o una frase, los convierte en el nombre de algo, como el que cree o lo bueno.'],
  ['Anarthrous', 'Anartro (sin artículo)', 'Artículo y Definitud', 'Sustantivo sin artículo; según el contexto puede ser definido, cualitativo o indefinido.', 'Decir que una palabra es anartra suena técnico, pero solo significa que vino sin artículo delante, es decir, sin el, la, los o las. Es un detalle importante porque muchas personas creen por error que si falta el artículo automáticamente hay que leer un o una.\n\nEn español tampoco ponemos siempre el artículo: decimos Pedro es profesor o vivo en paz. Del mismo modo, en griego una palabra sin artículo puede ser indefinida, puede ser totalmente definida por la historia o por un nombre propio, o puede destacar la cualidad y esencia de algo.'],
  ['Articular', 'Articular (con artículo)', 'Artículo y Definitud', 'Elemento acompañado de artículo determinado.', 'Articular es justo lo contrario de anartro: simplemente quiere decir que la palabra sí trae su artículo determinado delante, como el, la, los o las. Es una etiqueta cortita para describir si el artículo está presente o ausente.\n\nPor ejemplo, cuando lees la palabra padre acompañada del artículo el, decimos que está en forma articular. Ese pequeño detalle ayuda a notar si el escritor apunta a alguien específico, ya mencionado antes en el relato, o si agrupa una frase entera como una sola unidad.'],
  ['Substantivized', 'Sustantivado', 'Artículo y Definitud', 'Adjetivo, participio, infinitivo o frase precedida de artículo que actúa como sustantivo.', 'Una palabra sustantivada es cualquier adjetivo, verbo o frase que al ponerle el artículo el, la o lo delante empieza a funcionar como si fuera el nombre de una persona o cosa. En español lo hacemos todo el día sin notarlo cuando decimos los valientes, los pobres o lo importante.\n\nAl griego le encanta este atajo porque ahorra muchas palabras. Si pone el artículo delante del participio creer, en un solo golpe dice el que cree; si lo pone delante de bueno, dice lo bueno o el bueno.'],
  ['Colwell Pattern', 'Patrón de Colwell', 'Artículo y Definitud', 'En cláusulas copulativas, un predicado nominal definido o cualitativo delante del verbo tiende a ir sin artículo.', 'El patrón de Colwell explica una costumbre curiosa del griego cuando alguien usa el verbo ser o estar y decide poner la descripción antes del verbo, como diciendo médico es Pedro en vez de Pedro es médico. En esa posición adelantada, muchas veces el griego le quita el artículo el o la a la palabra descriptiva.\n\nEsa ausencia de artículo no obliga a traducir un médico cualquiera ni tampoco garantiza siempre una identidad total. Estudios más cuidadosos muestran que con frecuencia ese orden adelantado sin artículo busca destacar la cualidad o naturaleza del protagonista, como resaltar qué clase de ser o persona es.'],
  ['Granville Sharp Rule', 'Patrón Granville Sharp', 'Artículo y Definitud', 'Artículo único + sustantivo singular no propio + καί + sustantivo singular no propio refiere a una sola persona.', 'Piensa en cuando un anfitrión presenta a alguien diciendo: les presento al director y entrenador del club. Al usar un solo artículo al principio, todos entienden que es una misma persona haciendo dos papeles. En cambio, si dice al director y al entrenador, todos ven a dos personas distintas.\n\nEl patrón Granville Sharp describe esa misma idea en griego cuando un solo artículo precede a dos sustantivos o participios en singular, que no son nombres propios, unidos por la palabrita que significa y. Eso sí, no aplica si son plurales, nombres propios o si la segunda palabra trae su propio artículo, y siempre conviene revisar el contexto.'],

  // Declinaciones y morfología nominal
  ['First Declension', 'Primera declinación', 'Morfología nominal', 'Paradigma de sustantivos mayormente femeninos con tema en -α o -η.', 'Una declinación es una familia de nombres que comparten terminaciones parecidas para indicar qué trabajo hacen en la frase. La primera declinación es la primera de esas familias, y reúne sobre todo sustantivos femeninos que en su forma básica terminan con sonido de a o de e larga, como amor o gloria.\n\nSolo ten un pequeño cuidado: dentro de esta misma familia viven algunas palabras masculinas muy famosas que terminan parecido, como profeta o discípulo. Por eso el mejor truco para no equivocarte es mirar el artículo que llevan delante.'],
  ['Second Declension', 'Segunda declinación', 'Morfología nominal', 'Paradigma de sustantivos masculinos/femeninos en -ος y neutros en -ον.', 'La segunda declinación es la familia más ordenada y amigable del griego. Aquí se encuentran casi todos los nombres masculinos terminados en os, como palabra o Dios, y muchísimos nombres neutros terminados en on, como obra o hijo pequeño. También hay un puñado de nombres femeninos con esa terminación.\n\nComo sus cambios de terminación siguen un patrón muy estable, aprender las colitas de esta familia te abre la puerta para reconocer de inmediato a cientos de palabras en cualquier capítulo del Nuevo Testamento.'],
  ['Third Declension', 'Tercera declinación', 'Morfología nominal', 'Paradigma de temas consonánticos o en vocal cerrada con alternancia de raíz.', 'La tercera declinación es la familia más variada del griego porque agrupa nombres cuya raíz termina en consonante o en vocales cerradas como i o u. Aquí viven palabras tan cotidianas y profundas como espíritu, carne, padre, luz, ciudad y fe.\n\nSu truco es que la forma básica a veces esconde la consonante real de la raíz, igual que cuando un animal esconde las patas. Por eso conviene mirar su forma de genitivo o fijarse en el artículo que la acompaña para identificar su papel sin enredos.'],
  ['Indeclinable', 'Indeclinable', 'Morfología nominal', 'Palabra que conserva una forma fija en todos los casos (nombres hebreos/arameos y numerales).', 'Una palabra indeclinable es aquella que se queda congelada en una sola forma y nunca cambia su terminación, haga el trabajo que haga en la frase. Pasa sobre todo con nombres propios venidos del hebreo o del arameo, como Abraham, David o Israel, y con varios números.\n\nEs parecido a cuando en español usamos palabras extranjeras que no cambian en plural. Para saber qué papel cumplen en griego, simplemente miras el artículo que va antes o la preposición que las acompaña.'],
  ['Gender (M/F/N)', 'Género gramatical', 'Morfología nominal', 'Clasificación formal en masculino, femenino o neutro (no siempre coincide con sexo biológico).', 'El género gramatical clasifica cada nombre en masculino, femenino o neutro. En español tenemos dos, como el libro y la mesa, aunque claramente una mesa no es una mujer; simplemente es una etiqueta del idioma para que las palabras hagan juego entre sí.\n\nEn griego existe además el género neutro, que suele usarse para ideas, objetos o acciones vistas en conjunto. Conocer el género te sirve como pegamento visual para saber qué artículo y qué adjetivo pertenecen a cada nombre dentro de una frase larga.'],
  ['Number (S/P/D)', 'Número gramatical', 'Morfología nominal', 'Singular (uno), plural (varios) y dual residual (pares).', 'El número gramatical te dice de cuántos estamos hablando. Es la diferencia más fácil del mundo: singular cuando hablamos de uno solo, como una oveja, y plural cuando hablamos de varios, como muchas ovejas.\n\nEn el griego más antiguo existía también un número dual para hablar de parejas naturales, como dos manos o dos ojos, aunque en la época de la Biblia casi ya no se usaba. Hoy te basta distinguir con calma entre uno y varios.'],

  // Adjetivos y pronombres
  ['Attributive Position', 'Posición atributiva', 'Adjetivos y Pronombres', 'Adjetivo precedido de artículo junto al sustantivo («el buen pastor»).', 'La posición atributiva es cuando el adjetivo va abrazado directamente por el artículo junto al nombre al que describe, igual que en español decimos la casa blanca o el buen pastor. El objetivo no es hacer una frase nueva, sino darte un detalle dentro del mismo grupito de palabras.\n\nImagina que hay tres carritos en la calle y alguien te señala diciendo dame el carro rojo. Ese adjetivo rojo solo identifica de cuál carro específico se habla.'],
  ['Predicative Position', 'Posición predicativa', 'Adjetivos y Pronombres', 'Adjetivo sin artículo junto a un sustantivo articulado; forma predicación («el pastor ES bueno»).', 'La posición predicativa ocurre cuando el adjetivo se queda fuera del abrazo directo del artículo junto a un nombre que sí lleva artículo. En griego ese orden funciona como una alarma amable que te avisa que hay un verbo ser o estar invisible en medio.\n\nPor eso, en vez de leer simplemente el pastor bueno, lo entiendes como una afirmación completa: el pastor es bueno. Ese pequeño cambio de lugar transforma una simple etiqueta en una declaración entera.'],
  ['Comparative / Superlative', 'Comparativo / Superlativo', 'Adjetivos y Pronombres', 'Grados de intensidad («más… que» con -τερος/-ων; «el más… / muy» con -τατος/-ιστος).', 'Son los dos escalones que usamos para comparar cosas en la vida diaria. El grado comparativo pone una cosa frente a otra para decir que es mayor, mejor o más grande, como cuando dices esta caja es más pesada que aquella.\n\nEl grado superlativo sube hasta el techo para señalar el máximo nivel: el más alto, altísimo o muy grande. Solo recuerda que en el griego popular de la Biblia el comparativo a veces se usa también con tono fuerte de superlativo.'],
  ['Personal Pronoun', 'Pronombre personal', 'Adjetivos y Pronombres', 'Sustituye a los participantes del discurso (ἐγώ, σύ, αὐτός, ἡμεῖς, ὑμεῖς).', 'Un pronombre personal es una palabrita corta que sustituye el nombre de una persona para no repetirlo todo el tiempo: yo, tú, él, ella, nosotros o ustedes. Imagina qué cansado sería decir Juan fue a la tienda de Juan para comprar el pan de Juan.\n\nEn griego, como el verbo ya avisa quién hace la acción en su propia terminación, cuando el autor decide escribir además yo o tú como protagonista casi siempre es para darle énfasis, como decir yo mismo fui.'],
  ['Reflexive / Reciprocal', 'Reflexivo / Recíproco', 'Adjetivos y Pronombres', 'Reflexivo vuelve la acción al sujeto (ἑαυτόν); recíproco indica acción mutua (ἀλλήλους).', 'Son dos palabritas muy fáciles de diferenciar si piensas en un espejo frente a un abrazo. El pronombre reflexivo funciona como un espejo: la acción rebota y vuelve a la misma persona que la hizo, como cuando alguien se cuida a sí mismo.\n\nEl pronombre recíproco funciona como un abrazo o un apretón de manos: la acción va de ida y vuelta entre varias personas, como amarse unos a otros o ayudarse mutuamente.'],
  ['Demonstrative Pronoun', 'Pronombre demostrativo', 'Adjetivos y Pronombres', 'Señala proximidad o distancia discursiva (οὗτος «este», ἐκεῖνος «aquel»).', 'Los pronombres demostrativos son las palabras que usamos como si señaláramos con el dedo. Si tocas el libro que tienes sobre la mesa dices este; si apuntas al árbol del final de la calle dices aquel.\n\nSirven para indicar distancia física o para enfocar la atención del lector en una idea cercana o anterior dentro de la conversación. Cuando acompañan a un nombre con artículo en griego, se colocan fuera del artículo para destacarlos mejor.'],
  ['Relative Pronoun', 'Pronombre relativo', 'Adjetivos y Pronombres', 'ὅς, ἥ, ὅ («quien, el cual, que»); concuerda en género/número con su antecedente y toma el caso de su cláusula.', 'Un pronombre relativo es el puente que une dos ideas seguidas para que no suenen cortadas. En lugar de decir compré una camisa, la camisa era azul, usas el puente y dices compré una camisa la cual era azul.\n\nEn griego ese puente toma el género y el número de la palabra a la que señala hacia atrás, pero lleva el chaleco de caso gramatical que necesite dentro de su propio pedacito de frase.'],
  ['Interrogative / Indefinite', 'Interrogativo / Indefinido', 'Adjetivos y Pronombres', 'τίς (con acento: «¿quién/qué?») frente a τις (enclítico: «alguien / cierto»).', 'Es una pareja de palabras casi gemelas en griego que se distinguen por una sola tilde diminuta. La versión interrogativa lleva acento agudo siempre y sirve para preguntar quién o qué, como en una charla donde quieres saber el nombre de alguien.\n\nLa versión indefinida no lleva acento propio porque se apoya en la palabra vecina, y significa alguien, alguno o un cierto hombre. Así que un solo acento cambia una pregunta en una afirmación general.'],

  // Tiempos y aspecto verbal (Griego)
  ['Verbal Aspect', 'Aspecto verbal', 'Sistema Verbal (Griego)', 'Modo en que el hablante presenta la acción interna (imperfectivo, perfectivo/global o estativo).', 'El aspecto verbal es la cámara con la que el hablante decide filmar una acción, mucho antes de mirar el reloj. No se trata de si algo duró cinco minutos o diez años en la vida real, sino de cómo quiere que tú lo veas.\n\nPuede mostrarte la escena como un video en marcha por dentro, como una sola foto completa tomada desde arriba, o como un resultado ya encendido que sigue vigente. Entender esa cámara te evita sacar conclusiones forzadas sobre los verbos.'],
  ['Present', 'Presente', 'Tiempos (Griego)', 'Tema de aspecto imperfectivo (acción en desarrollo, costumbre o presente histórico).', 'El presente griego es como activar el video en vivo: te muestra una acción en desarrollo, algo que se repite o una costumbre diaria. Por ejemplo, decir él camina puede señalar que lo hace ahora mismo o que suele caminar todas las tardes.\n\nA veces, en relatos emocionantes, el narrador usa el presente para contar un hecho pasado y hacerlo sentir cerquita, igual que cuando un amigo cuenta una anécdota y dice entonces abro la puerta y lo veo. Fuera de las afirmaciones reales, solo expresa ese enfoque de proceso continuo.'],
  ['Imperfect', 'Imperfecto', 'Tiempos (Griego)', 'Pasado de aspecto imperfectivo (solo en indicativo); acción continua, repetida o de trasfondo en el pasado.', 'El imperfecto es como reproducir en video una escena del pasado. Solo aparece en afirmaciones reales y te coloca en medio de algo que estaba ocurriendo, que solía repetirse por costumbre o que servía de fondo mientras pasaba otro suceso.\n\nPor ejemplo, al decir mientras él estaba enseñando, se acercaron muchos, el imperfecto pinta el fondo en movimiento. No significa necesariamente que la acción jamás terminó; solo muestra que el autor quiso mostrarla en pleno desarrollo.'],
  ['Future', 'Futuro', 'Tiempos (Griego)', 'Proyección temporal posterior, expectativa o mandato solemne («no matarás»).', 'El futuro griego apunta hacia adelante, hacia algo que todavía va a suceder después del momento en que se habla. Es la forma natural para predicciones, promesas y planes, como decir mañana llegaremos temprano.\n\nEn los textos bíblicos también se usa muchísimo para dar mandamientos solemnes, igual que cuando en español le decimos a alguien no robarás o respetarás a tus padres. Casi siempre se reconoce por el sonido de una ese escondida antes del final.'],
  ['Aorist', 'Aoristo', 'Tiempos (Griego)', 'Aspecto perfectivo/global: mira la acción entera como un todo. En indicativo suele ser pasado simple.', 'La palabra aoristo significa sin límite señalado y funciona como la cámara fotográfica del griego. Muestra una acción completa como un solo paquete cerrado, sin abrirla para enseñar cada paso interno.\n\nEn afirmaciones reales suele corresponder a nuestro pasado simple, como dijo o hizo. Fuera de ahí, en órdenes, deseos o participios, no indica pasado sino solo vista global. Ojo: nunca pienses que significa algo instantáneo de un segundo; puede resumir muchos años enteros.'],
  ['2nd Aorist', 'Aoristo 2.º', 'Tiempos (Griego)', 'Aoristo que cambia la raíz en lugar de añadir -σα-; tiene exactamente el mismo valor que el aoristo 1.º.', 'El aoristo segundo no es un tiempo distinto ni más importante que el aoristo primero. Es simplemente otra manera de construir el mismo aoristo cambiando un poquito la raíz del verbo en lugar de pegarle el sufijo habitual.\n\nEs igual que en español: para la mayoría de los verbos formamos el pasado con terminaciones regulares como amé o canté, pero en otros cambiamos la raíz como en tener y tuve, o poner y puse. La receta cambia, pero el sabor y el significado son exactamente los mismos.'],
  ['Perfect', 'Perfecto', 'Tiempos (Griego)', 'Aspecto estativo: acción completada en el pasado cuyo resultado permanece vigente en el presente.', 'El tiempo perfecto es como mostrar una foto del plato roto que todavía sigue en el piso. Combina una acción ya realizada en el pasado con un estado firme que continúa vivo en el presente.\n\nPor eso en español suelen traducirlo con frases como está escrito, está guardado o ha quedado listo. No te dice únicamente que ocurrió algo antes, sino que sus efectos siguen pesando hoy mismo.'],
  ['Pluperfect', 'Pluscuamperfecto', 'Tiempos (Griego)', 'Estado resultante vigente en un punto del pasado («ya había quedado hecho»).', 'El pluscuamperfecto funciona igual que el perfecto, solo que retrocediendo un paso en la película. Describe un resultado que ya había quedado firme y vigente en un momento anterior del pasado.\n\nImagina decir: cuando llegamos al estadio, las puertas ya habían quedado cerradas. No solo cuenta el hecho de cerrar, sino la situación ya terminada que encontraron al llegar.'],
  ['Augment / Reduplication', 'Aumento / Reduplicación', 'Sistema Verbal (Griego)', 'Prefijo ἐ-/alargamiento (indica pasado en indicativo) o repetición de consonante inicial (marca perfecto).', 'Son dos pequeñas banderas que el verbo griego coloca al principio para darte pistas rápidas antes de terminar de leerlo. El aumento suele ser una letra e o una vocal alargada al comienzo, y te avisa que el verbo está contando un hecho del pasado.\n\nLa reduplicación consiste en repetir la primera consonante al inicio con una vocal e en medio, como un eco cortito. Esa bandera te avisa que estás delante de un tiempo perfecto, o sea, un resultado que sigue vigente.'],

  // Voces y modos
  ['Active Voice', 'Voz activa', 'Voces y Modos', 'El sujeto realiza la acción expresada por el verbo.', 'La voz activa es la más directa de todas: el protagonista de la oración es quien realiza la acción con sus propias manos. Si dices el carpintero arregló la silla, el carpintero actúa directamente.\n\nEs la forma más común en cualquier conversación diaria y en la mayoría de las narraciones, donde el foco está en quién hace qué.'],
  ['Middle Voice', 'Voz media', 'Voces y Modos', 'El sujeto participa especialmente, actúa en su propio interés o se ve involucrado en la acción.', 'La voz media muestra que el protagonista no solo hace la acción, sino que está involucrado personalmente en ella, muchas veces porque la realiza para su propio beneficio o interés. Piensa en la diferencia entre elegir un libro para un cliente y elegir un libro para ti mismo.\n\nNo siempre significa hacerse algo a uno mismo frente al espejo; muy seguido simplemente resalta la participación cercana o el interés propio de quien actúa.'],
  ['Passive Voice', 'Voz pasiva', 'Voces y Modos', 'El sujeto recibe o experimenta la acción realizada por otro agente.', 'En la voz pasiva se invierten los papeles de la cámara: el protagonista no realiza la acción, sino que la recibe de parte de otra persona o fuerza. Si dices la carta fue entregada por el mensajero, el centro de atención es la carta que recibió la entrega.\n\nSirve muchísimo cuando importa más quien vive el resultado que quien provocó el hecho, o cuando el autor no necesita nombrar a quien lo causó.'],
  ['Middle/Passive', 'Voz media o pasiva', 'Voces y Modos', 'Forma morfológica compartida entre voz media y pasiva en presente, imperfecto y perfecto.', 'En varios tiempos griegos, como el presente, el imperfecto y el perfecto, la voz media y la voz pasiva se ponen exactamente el mismo uniforme. Escritas fuera de una frase se ven idénticas, igual que una palabra española que sirve para dos cosas.\n\nPor suerte, en cuanto lees el resto de la oración se nota enseguida cuál encaja: si el protagonista actúa con interés propio es media, y si recibe la acción de otro es pasiva.'],
  ['Deponent', 'Verbo deponente', 'Voces y Modos', 'Verbo con morfología media/pasiva cuyo significado léxico es activo.', 'Un verbo deponente es un verbo que se viste con traje de voz media o pasiva, pero en realidad trabaja con sentido completamente activo. Es como alguien que siempre va a la oficina con ropa deportiva aunque realice un trabajo totalmente normal.\n\nEn griego pasa con verbos famosísimos y diarios como venir, ir o responder. Al leerlos en español simplemente los traduces en voz activa normal sin inventar un sentido pasivo forzado.'],
  ['Indicative', 'Modo indicativo', 'Voces y Modos', 'Modo de la afirmación o pregunta presentada como realidad factual.', 'El modo indicativo es la forma de hablar que usamos cuando afirmamos o preguntamos hechos concretos de la realidad, como hoy hace sol, ayer vino mi hermano o mañana saldremos temprano.\n\nEn griego tiene un papel especial porque es el único modo donde el verbo marca con firmeza si algo ocurre en pasado, presente o futuro. En los demás modos manda el aspecto, o sea, cómo enfocas la acción.'],
  ['Subjunctive', 'Modo subjuntivo', 'Voces y Modos', 'Modo de la contingencia, propósito (ἵνα), exhortación («hagamos») o condición probable (ἐάν).', 'El modo subjuntivo sale a escena cuando no afirmas un hecho seguro, sino que hablas de una meta, una posibilidad, una duda o un ánimo compartido. En español se siente en frases como para que vengas, si acaso llueve o vamos a ayudar.\n\nEn griego suele reconocerse porque estira sus vocales para que suenen más largas y aparece muy seguido detrás de las palabritas que significan para que, si acaso o cuando.'],
  ['Imperative', 'Modo imperativo', 'Voces y Modos', 'Modo de mandato, instrucción, ruego o prohibición.', 'El modo imperativo es el tono de la orden, la instrucción, el consejo firme o la súplica sincera. Es exactamente lo que usas cuando dices cierra la puerta, escucha con calma o por favor ayúdame.\n\nEn griego la diferencia entre usar presente o aoristo en una orden no depende del reloj sino de la cámara: puede enfocar mantener una práctica constante o realizar el acto visto en conjunto.'],
  ['Optative', 'Modo optativo', 'Voces y Modos', 'Modo de deseo realizable o posibilidad remota (en NT p. ej. μὴ γένοιτο).', 'El modo optativo es el modo de los deseos profundos y los ojalá, aunque en el Nuevo Testamento aparece poquísimas veces. Cuando sí sale, suele tener mucha fuerza emocional.\n\nLa expresión más famosa que usa este modo en la Biblia es la que traducimos como de ningún modo suceda o Dios no lo permita. Es como poner las manos juntas expresando un anhelo o un rechazo sincero.'],

  // Formas no personales y construcciones
  ['Infinitive', 'Infinitivo', 'Formas no personales', 'Sustantivo verbal invariable (sin persona ni número); puede ir articulado con preposición.', 'El infinitivo es el verbo sin traje de persona ni de cantidad: no dice quién ni cuándo, solo nombra la acción pura, igual que en español cantar, correr o dormir.\n\nEn griego suele completar otros verbos como querer descansar o poder entrar. Además, si le pones delante una preposición y el artículo neutro, se convierte en un atajo elegante para decir mientras ocurría, porque pasó o antes de que sucediera.'],
  ['Articular Infinitive', 'Infinitivo articular', 'Formas no personales', 'Preposición + artículo neutro + infinitivo para expresar tiempo, causa o propósito.', 'Es una receta práctica muy común del griego que mezcla tres ingredientes: una preposición, el artículo neutro y un infinitivo. Juntos crean una cláusula pequeña de tiempo, causa o propósito sin dar tantos rodeos.\n\nPor ejemplo, sirve para decir al caminar, por haber visto, antes de llegar o para enseñar. Funciona igual que los atajos cotidianos del español donde decimos al entrar en vez de en el momento en que entró.'],
  ['Participle', 'Participio', 'Formas no personales', 'Adjetivo verbal con tiempo/voz y caso/número/género; puede ser atributivo, adverbial o sustantivado.', 'Un participio es una palabra doble: trabaja mitad como verbo y mitad como adjetivo. Como verbo muestra una acción con su aspecto y su voz; como adjetivo lleva género, número y caso para hacer juego con la palabra que acompaña.\n\nSi lleva un artículo delante, describe o nombra a la persona, como el que cree. Si va sin artículo unido a un verbo principal, explica el cómo, cuándo o por qué de la escena, como al salir de casa o estando alegre.'],
  ['Genitive Absolute', 'Genitivo absoluto', 'Construcciones (Griego)', 'Sustantivo/pronombre + participio ambos en genitivo, independientes de la cláusula principal.', 'El genitivo absoluto es una escena de fondo que el griego coloca aparte del protagonista principal para situarte en el tiempo o la causa. Imagina decir: habiendo salido el sol, empezamos el viaje. El sol hizo una cosa y nosotros hicimos otra.\n\nComo ese pequeño grupo lleva su propio protagonista distinto al resto de la oración, el griego pone tanto al protagonista como al participio en caso genitivo. Al leerlo en español suele sonar natural con mientras, cuando o después de que.'],
  ['Periphrastic', 'Construcción perifrástica', 'Construcciones (Griego)', 'Verbo εἰμί + participio para resaltar duración, estado o proceso continuo.', 'Una construcción perifrástica es simplemente usar dos palabras para decir una sola acción verbal con más fuerza de duración o de estado. En español lo hacemos todo el día cuando decimos estoy estudiando en lugar de estudio, o está roto en lugar de se rompió.\n\nEl griego logra lo mismo uniendo el verbo ser o estar con un participio. Si usa participio presente resalta una acción en pleno desarrollo; si usa participio perfecto resalta un estado que se mantiene firme.'],
  ['Contract Verbs', 'Verbos contractos', 'Sistema Verbal (Griego)', 'Verbos en -άω, -έω, -όω cuyas vocales temáticas se contraen con las terminaciones.', 'Cuando dos vocales seguidas se encuentran en una conversación rápida, la boca tiende a fundirlas en un solo sonido cómodo, igual que en español decimos al en lugar de a el. Eso es exactamente lo que hacen los verbos contractos en griego.\n\nSu vocal final choca con la terminación del presente o del imperfecto y se derriten juntas, dejando muchas veces un acento con forma de olita llamado circunflejo como pista. En los demás tiempos ya no se funden y suelen sonar más largas.'],
  ['Mi-Verbs', 'Verbos en -μι', 'Sistema Verbal (Griego)', 'Conjugación atemática antigua de alta frecuencia (εἰμί, δίδωμι, τίθημι, ἵστημι).', 'En todos los idiomas los verbos que la gente dice mil veces al día tienden a salirse de los moldes comunes, como pasa en español con soy, fui y era. En griego existe un grupito chiquito pero muy frecuente llamado verbos en mi.\n\nSon palabras clave como ser o estar, dar, poner y estar de pie. Pegan sus terminaciones directamente a la raíz sin vocal de relleno en medio, por eso sus formas se ven un poco más cortas y directas al leer.'],

  // Conectores, partículas, negaciones y discurso
  ['Prepositional Phrase', 'Sintagma preposicional', 'Conectores y Discurso', 'Preposición + término regido en genitivo, dativo o acusativo.', 'Un sintagma preposicional es simplemente un bloque cortito formado por una preposición, como en, con, desde o hacia, más la palabra que la acompaña. Nunca caminan sueltas; siempre trabajan como pareja.\n\nEse bloque responde a preguntas muy concretas de la vida diaria: dónde pasó, hacia dónde iba, cuándo ocurrió, con qué herramienta o por qué motivo. Por ejemplo, en el principio o hacia la casa.'],
  ['Postpositive', 'Partícula pospositiva', 'Conectores y Discurso', 'Conector discursivo que no ocupa la primera posición de la cláusula (δέ, γάρ, οὖν, μέν).', 'Una partícula pospositiva es una palabrita de enlace muy educada que jamás se sienta en la primera silla de la oración griega: siempre espera al segundo lugar, justo detrás de la primera palabra.\n\nPasa con conectores tan frecuentes como pero, pues y por tanto. Si los leyeras en ese mismo lugar literal sonaría raro en español, así que al traducir los movemos con naturalidad al comienzo de la frase.'],
  ['Negation (οὐ vs μή)', 'Negaciones (οὐ / μή / οὐ μή)', 'Conectores y Discurso', 'οὐ niega hechos en indicativo; μή niega mandatos, deseos o posibilidades; οὐ μή es negación enfática.', 'El griego usa dos palabras distintas para decir que no según el tono del mensaje. La primera niega hechos reales y concretos, como decir hoy no llovió. La segunda niega órdenes, deseos, metas o casos hipotéticos, como decir no salgas todavía.\n\nY cuando el escritor junta las dos seguidas para cerrar la puerta con doble candado, no se cancelan entre sí: gritan con fuerza total de ningún modo o jamás pasará.'],
  ['Final / Purpose Clause', 'Cláusula final (ἵνα / ὅπως)', 'Conectores y Discurso', 'Oración introducida por ἵνα u ὅπως + subjuntivo expresando meta o contenido.', 'Una cláusula final no quiere decir la última oración del capítulo; en gramática, final viene de finalidad, o sea, meta u objetivo. Responde directamente a la pregunta para qué se hizo algo.\n\nImagina decir: ahorramos todo el año para que podamos viajar juntos. En griego ese enlace casi siempre arranca con las palabritas hina o hopos seguidas de un verbo en subjuntivo, aunque a veces también sirve para introducir lo que alguien pide o ruega.'],
  ['Conditional Clause', 'Oración condicional', 'Conectores y Discurso', 'Construcciones con εἰ (+ indicativo) o ἐάν (+ subjuntivo) para expresar condición y consecuencia.', 'Una oración condicional es el típico plan con la palabra si: si estudias, pasas el examen; si llueve, nos quedamos en casa. Sirve para poner una condición y mostrar qué consecuencia sigue.\n\nEl griego distingue con mucha claridad si el que habla da la condición por supuesta para argumentar, si la plantea como algo irreal que no ocurrió o si la deja abierta como una posibilidad futura.'],
  ['Prominence / Fronting', 'Prominencia / Adelantamiento', 'Conectores y Discurso', 'Colocar un constituyente al principio de la frase griega para marcar tópico o foco informativo.', 'Como en griego los casos gramaticales ya aclaran quién hace qué, el autor puede mover las palabras de lugar para destacar lo más importante. Adelantar una palabra al inicio de la oración es como pasarle un marcador fluorescente para que sea lo primero que mires.\n\nEs parecido a decir: a mí nadie me avisó, en lugar de nadie me avisó a mí. Las dos dicen lo mismo, pero al poner a mí al frente sientes dónde está el verdadero énfasis.'],
  ['Constructio ad Sensum', 'Concordancia ad sensum', 'Conectores y Discurso', 'Concordancia según el sentido lógico en vez de la forma estricta (p. ej. sujeto neutro plural + verbo singular).', 'Es una expresión latina que simplemente significa concordancia según el sentido real en lugar de la forma estricta de la palabra. Igual que en español a veces decimos la gente llegaron temprano porque pensamos en varias personas aunque la palabra gente esté en singular.\n\nEn griego pasa algo parecido con nombres de grupos como multitud, y también con el famoso giro donde varios objetos neutros juntos se combinan con un verbo en singular porque el autor los mira como un solo bloque.'],
  ['Crasis / Elision', 'Crasis / Elisión', 'Fonética y Texto', 'Fusión de dos palabras (κἀγώ = καί + ἐγώ) o supresión de vocal final ante vocal (ἀπʼ = ἀπό).', 'Son dos atajos de escritura para evitar el choque incómodo de vocales al hablar corrido, parecidos a cuando en español juntamos de y el para decir del. En la elisión se recorta la vocal final de una palabra ante otra vocal y se deja un apóstrofo como marquita.\n\nEn la crasis se da un paso más allá y dos palabras vecinas se derriten juntas en una sola palabra nueva, como cuando y yo se pronuncian y escriben pegados. Al buscarlas en el diccionario simplemente se vuelven a separar.'],
  ['Hebraism / Septuagintism', 'Hebraísmo (LXX)', 'Fonética y Texto', 'Giro griego moldeado sobre sintaxis hebrea (orden VSO, καί repetido, infinitivo calco).', 'Cuando alguien traduce un libro muy querido de un idioma a otro intentando respetar hasta el ritmo original, a veces el nuevo texto conserva sabores del idioma madre. Un hebraísmo es un giro griego que suena claramente al estilo hebreo.\n\nEn la Septuaginta, que es el Antiguo Testamento traducido al griego, y también en partes del Nuevo Testamento, se nota en frases que empiezan seguido con el verbo, en cadenas repetidas con la palabra y, y en expresiones literales como por mano de.'],

  // Hebreo Bíblico (AT)
  ['Niqqud', 'Vocales hebreas (Niqqud)', 'Hebreo Bíblico (AT)', 'Puntos y trazos masoréticos alrededor de las consonantes para fijar la vocalización tradicional.', 'Los textos hebreos originales de hace miles de años se escribían solo con consonantes, algo parecido a cuando en un mensaje rápido escribes q tal y cualquier amigo entiende las vocales de memoria.\n\nPara asegurar que esa pronunciación antigua nunca se perdiera, unos estudiosos llamados masoretas añadieron un sistema de puntitos y rayitas alrededor de las letras llamado niqqud. No tocaron ninguna consonante original: solo pusieron señales claras para saber qué vocal suena en cada sílaba.'],
  ['RTL (Right-to-Left)', 'Lectura de derecha a izquierda', 'Hebreo Bíblico (AT)', 'Dirección natural de escritura y lectura del texto hebreo palabra por palabra y letra por letra.', 'La lectura de derecha a izquierda significa que empiezas el renglón por el lado derecho y vas caminando con los ojos hacia la izquierda, al revés de como lees un libro en español. Ocurre tanto con las palabras en la línea como con las letras dentro de cada palabra.\n\nAl principio se siente curioso, igual que manejar por el otro carril en otro país, pero en pocos minutos tu cerebro se acostumbra y sigues el orden real del texto hebreo sin esfuerzo.'],
  ['VSO Order', 'Orden hebreo VSO', 'Hebreo Bíblico (AT)', 'Orden narrativo estándar en hebreo bíblico: Verbo primero, luego Sujeto, luego Objeto.', 'En español solemos contar las historias poniendo primero a quien actúa y después la acción: Dios creó los cielos. El hebreo narrativo suele invertir ese inicio y pone primero la acción, luego al protagonista y al final al objeto: creó Dios los cielos.\n\nCuando el escritor hebreo decide cambiar ese orden normal y saca al protagonista hacia el frente antes del verbo, generalmente está haciendo una pausa, presentando un trasfondo o marcando un contraste importante.'],
  ['Nominal Clause (Heb)', 'Cláusula nominal hebrea', 'Hebreo Bíblico (AT)', 'Oración sin verbo finito en presente donde sujeto y predicado se yuxtaponen directamente.', 'En una conversación presente, al hebreo le gusta ahorrar palabras y no escribe el verbo ser o estar. En vez de decir el Señor es mi pastor, simplemente pone las dos piezas juntas una al lado de la otra: el Señor, mi pastor.\n\nEn español hacemos lo mismo en letreros o respuestas rápidas, como decir peligro, piso mojado, o listo el café. Aunque no escribas el verbo ser, el cerebro entiende la unión de inmediato.'],
  ['Construct State', 'Estado constructo', 'Hebreo Bíblico (AT)', 'Forma nominal ligada que expresa relación genitiva («X de Y») apoyándose en el término absoluto siguiente.', 'Como el hebreo no usa una palabra aparte para decir de, enlaza dos nombres seguidos haciendo que el primero se apoye en el segundo y a menudo suene más cortito. Esa primera palabra apoyada está en estado constructo, que simplemente significa palabra enlazada.\n\nPiensa en cuando decimos rapidito fin de semana como si fuera una sola pieza. En hebreo la primera palabra nunca lleva artículo delante; para saber si toda la pareja es específica, miras solo la última palabra de la fila.'],
  ['Absolute State', 'Estado absoluto', 'Hebreo Bíblico (AT)', 'Forma independiente normal del sustantivo o adjetivo hebreo (cierra también una cadena constructa).', 'El estado absoluto es simplemente el traje normal e independiente de un nombre hebreo cuando no está intentando pegarse con la idea de de a la palabra siguiente.\n\nEs la forma básica que ves en el diccionario y también la palabra que cierra una cadena de palabras enlazadas. Si esa última palabra en estado absoluto lleva artículo o es un nombre propio, le contagia esa precisión a todo el grupo.'],
  ['Direct Object Marker (אֵת)', 'Marcador אֵת (DirObjM)', 'Hebreo Bíblico (AT)', 'Partícula sin traducción propia que antecede a un objeto directo definido.', 'Como el hebreo no cambia las terminaciones de los nombres para avisar quién recibe la acción del verbo, inventó una palabrita muy corta llamada et que no se traduce al español.\n\nSu único trabajo es funcionar como una flecha fluorescente que señala al objeto directo cuando este es específico o definido. Ojo: no la confundas con otra palabra hebrea escrita igual que funciona como preposición y significa con.'],
  ['Inseparable Prefixes', 'Prefijos inseparables (וְ הַ בְּ לְ כְּ מִ)', 'Hebreo Bíblico (AT)', 'Conjunción, artículo y preposiciones cortas prefijadas directamente al inicio (derecha) de la palabra.', 'En lugar de escribir muchas palabritas sueltas separadas por espacios, el hebreo pega varias de ellas directamente al comienzo, es decir, al lado derecho de la palabra principal. A esas piezas pegadas se las llama prefijos inseparables.\n\nSon apenas seis piececitas muy comunes que significan y, el o la, en, a o para, como o según, y de o desde. Incluso pueden apilarse varias juntas en una sola palabra larga, como vagones unidos de un mismo tren.'],
  ['Pronominal Suffix', 'Sufijo pronominal', 'Hebreo Bíblico (AT)', 'Morfema al final (izquierda) de sustantivos (posesivo), preposiciones o verbos (objeto).', 'Si los prefijos se pegan al comienzo de la palabra hebrea, los sufijos pronominales se pegan al final, que en hebreo queda al lado izquierdo. En vez de decir mi casa en dos palabras, dicen una sola palabra con una colita al final que significa mi.\n\nCuando esa colita se pega a un nombre indica dueño: mi, tu, su o nuestro. Cuando se pega a un verbo o preposición indica a quién afecta o acompaña, parecido a cuando en español decimos cuéntanos o dímelo.'],
  ['Binyan (Stem)', 'Binyan (tema verbal hebreo)', 'Hebreo Bíblico (AT)', 'Patrón morfológico de la raíz hebrea que define voz y matiz (Qal, Niphal, Piel, Pual, Hiphil, Hophal, Hithpael).', 'Binyan significa literalmente construcción o molde. En hebreo casi todas las raíces verbales están hechas de tres consonantes fijas, como una bola de plastilina que puedes meter en siete moldes distintos para darle un sentido nuevo.\n\nSegún el molde elegido, la misma raíz puede expresar una acción simple, pasiva, intensa, hacer que otro la haga o hacerla sobre uno mismo. Así el hebreo multiplica su vocabulario de forma ingeniosa sin inventar mil raíces diferentes.'],
  ['Qal', 'Binyan Qal (simple)', 'Hebreo Bíblico (AT)', 'Patrón verbal básico y más frecuente del hebreo: acción activa simple sin matiz causativo ni intensivo.', 'El molde qal es el más común y sencillo de todo el idioma hebreo; su nombre incluso significa ligero o simple. Aquí el verbo expresa la acción básica tal como sale del diccionario, sin adornos intensivos ni causativos.\n\nEs la forma que ves en narraciones directas como creó, dijo, vio o caminó. Si entiendes el qal, ya tienes la base más grande de los verbos del Antiguo Testamento.'],
  ['Niphal', 'Binyan Niphal (pasivo/reflexivo)', 'Hebreo Bíblico (AT)', 'Patrón verbal pasivo o reflexivo correspondiente al Qal («ser visto / aparecerse»).', 'El molde niphal suele ser la pareja pasiva o reflexiva del molde simple. Si en qal la idea es ver o esconder, en niphal cambia a ser visto o esconderse a uno mismo.\n\nImagina una lámpara: encenderla es acción simple, mientras que quedar encendida o aparecer iluminada se acerca al sabor que transmite el molde niphal según cada raíz.'],
  ['Piel / Pual', 'Binyanim Piel / Pual (intensivo)', 'Hebreo Bíblico (AT)', 'Piel indica acción intensiva o factitiva activa; Pual es su contraparte pasiva.', 'Estos dos moldes trabajan en pareja para darle fuerza extra a la acción. El piel suele volver la acción intensa, repetida o enfocada en producir un estado nuevo, como romper algo en muchos pedazos o declarar santo.\n\nEl pual es simplemente su versión pasiva, o sea, recibir esa acción intensa o quedar en ese estado. Igual que con los demás moldes, siempre conviene revisar el diccionario para confirmar el sentido exacto de cada raíz.'],
  ['Hiphil / Hophal', 'Binyanim Hiphil / Hophal (causativo)', 'Hebreo Bíblico (AT)', 'Hiphil indica acción causativa («hacer que otro haga / separar / mostrar»); Hophal es su pasivo.', 'El molde hiphil expresa hacer que alguien o algo realice la acción, como hacer brillar una luz, hacer oír un aviso o hacer que una persona reine. Piensa en quien enciende el interruptor para que la lámpara alumbre.\n\nEl molde hophal es su pareja pasiva: describe a quien recibe esa acción provocada por otro, como ser hecho reinar o ser conducido hasta un lugar.'],
  ['Hithpael', 'Binyan Hithpael (reflexivo)', 'Hebreo Bíblico (AT)', 'Patrón reflexivo, recíproco o iterativo («santificarse a sí mismo», «caminar»).', 'El molde hithpael suele mostrar una acción que el protagonista hace sobre sí mismo, que ocurre entre varios mutuamente o que se repite una y otra vez. Por ejemplo, santificarse a sí mismo o caminar paseándose de un lado para otro.\n\nVisualízalo como una persona preparándose frente al espejo o andando sin prisa por un jardín: la acción envuelve y acompaña de cerca al propio protagonista.'],
  ['Wayyiqtol', 'Wayyiqtol (narrativo)', 'Hebreo Bíblico (AT)', 'Vav consecutiva + imperfecto (CsI): encadena las acciones sucesivas de la narración pasada.', 'El wayyiqtol es el verdadero motor de las historias del Antiguo Testamento. Combina una pequeña marca parecida a la palabra y con el molde verbal imperfecto para ir encadenando un suceso detrás del otro en el pasado.\n\nEs lo que produce ese ritmo tan clásico de los relatos bíblicos: y dijo, y fue, y vio, y llamó. Cada eslabón empuja la narración hacia el siguiente paso como las escenas de una película.'],
  ['Qatal / Yiqtol', 'Qatal (perfecto) / Yiqtol (imperfecto)', 'Hebreo Bíblico (AT)', 'Qatal marca acción completa/constatada; Yiqtol marca acción incompleta, futura, habitual o modal.', 'En lugar de dividir el tiempo de manera rígida entre pasado, presente y futuro como el español, el hebreo usa dos grandes miradas. El qatal presenta una acción vista como ya completa o cerrada, y en historias suele traducirse en pasado.\n\nEl yiqtol presenta una acción todavía abierta, incompleta, habitual, posible o futura. Aprender a mirar si la acción está cerrada o abierta te ayuda a captar mucho mejor tanto relatos como poesías.'],
  ['Weqatal', 'Weqatal (secuencial)', 'Hebreo Bíblico (AT)', 'Vav + perfecto (CjP): encadena consecuencias, instrucciones futuras o hábitos tras un verbo previo.', 'El weqatal es el hermano del wayyiqtol, solo que en vez de mirar hacia el pasado suele mirar hacia adelante: encadena consecuencias, promesas, costumbres o instrucciones una detrás de la otra.\n\nImagina una receta de cocina o una serie de consejos: mezclarás la harina, y luego agregarás el agua, y entonces amasarás. Ese ritmo de pasos futuros o sucesivos es exactamente el trabajo del weqatal.'],
  ['Jussive / Cohortative', 'Yusivo / Cohortativo', 'Hebreo Bíblico (AT)', 'Formas volitivas de 3.ª persona («¡sea la luz!») y 1.ª persona («¡hagamos!»).', 'Son dos formas hebreas llenas de voluntad, deseo o propuesta. El yusivo se dirige a una tercera persona para expresar que algo ocurra, como en la famosa frase sea la luz o que venga.\n\nEl cohortativo se usa en primera persona, casi siempre plural, para proponer o animar a hacer algo juntos, como vamos a construir o hagamos esto. Es la forma respetuosa y firme de invitar a actuar.'],
  ['Maqaf / Sof Pasuq', 'Maqaf (־) / Sof Pasuq (׃)', 'Hebreo Bíblico (AT)', 'Guion alto que une palabras acentualmente (אֶת־) y dos puntos finales que cierran el versículo.', 'Son dos señales visuales muy prácticas de la escritura hebrea antigua. El maqaf es un guioncito dibujado en la parte alta que pega dos palabras cortas para que se lean juntas de un solo golpe de voz, sin pausar entre ellas.\n\nEl sof pasuq son dos puntitos en forma de columna colocados al final de cada versículo. Hacen exactamente el mismo trabajo que nuestro punto final: te avisan con claridad que la idea del versículo ha llegado a su cierre.']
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

