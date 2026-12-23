import { fetchJsonOrGz } from './data-loader.js';
import { stripGreekDiacritics } from './ccat-parser.js';
import { stripHebrewMarks } from './hebrew-morph.js';

const MACULA_IDB_NAME = 'bip-macula-cache-v1';
const MACULA_IDB_VERSION = 1;
const MACULA_STORE_BOOKS = 'books';
const MAX_MEMORY_BOOKS = 4;

let indexPromise = null;
let indexData = null;
let idbPromise = null;
const memoryBookCache = new Map();
const inFlightBooks = new Map();

// Technical label maps (exact descriptive Spanish labels for MACULA codes — never inventing lexical meanings)
export const MACULA_ROLE_LABELS = {
  s: 'Sujeto',
  v: 'Verbo principal / núcleo',
  vc: 'Verbo copulativo',
  p: 'Predicado nominal / atributo',
  o: 'Objeto directo',
  o2: 'Segundo objeto / complemento',
  io: 'Objeto indirecto',
  adv: 'Modificador adverbial',
  aux: 'Auxiliar verbal',
  pp: 'Complemento preposicional'
};

export const MACULA_ROLE_DESCRIPTIONS = {
  s: 'Quien realiza o protagoniza la acción o aquello de lo que se afirma algo.',
  v: 'Acción o estado central de la cláusula.',
  vc: 'Verbo de enlace (como «ser» o «estar») que une al sujeto con su atributo.',
  p: 'Atributo, cualidad o identificación que se afirma del sujeto.',
  o: 'Persona o cosa que recibe directamente la acción del verbo.',
  o2: 'Segundo complemento directo o predicado de objeto.',
  io: 'Destinatario o beneficiario indirecto de la acción.',
  adv: 'Precisa modo, tiempo, lugar, causa, propósito o circunstancia.',
  aux: 'Verbo auxiliar que apoya al verbo principal.',
  pp: 'Grupo encabezado por una preposición que indica relación espacial, temporal o lógica.'
};

export const MACULA_CLASS_LABELS = {
  noun: 'Sustantivo',
  verb: 'Verbo',
  adj: 'Adjetivo',
  adjp: 'Sintagma adjetival',
  adv: 'Adverbio',
  advp: 'Sintagma adverbial',
  pron: 'Pronombre',
  prep: 'Preposición',
  conj: 'Conjunción',
  cj: 'Conjunción',
  cjp: 'Sintagma conjuntivo',
  det: 'Artículo / determinante',
  art: 'Artículo determinado',
  ptcl: 'Partícula',
  part: 'Partícula',
  num: 'Numeral',
  nump: 'Sintagma numeral',
  intj: 'Interjección',
  ij: 'Interjección',
  ijp: 'Sintagma interjectivo',
  rel: 'Relativo',
  relp: 'Cláusula / grupo relativo',
  cl: 'Cláusula',
  np: 'Sintagma nominal',
  pp: 'Sintagma preposicional',
  vp: 'Sintagma verbal',
  ap: 'Sintagma adjetival',
  cp: 'Sintagma conjuntivo',
  om: 'Marcador de objeto',
  x: 'Elemento especial',
  other: 'Sin clasificar'
};

export const MACULA_CLASS_DESCRIPTIONS = {
  noun: 'Nombre de personas, cosas, ideas o lugares.',
  verb: 'Expresa acción, proceso o estado.',
  adj: 'Describe o califica a un sustantivo.',
  adjp: 'Conjunto de palabras que funciona como adjetivo.',
  adv: 'Modifica a un verbo, adjetivo u otro adverbio.',
  advp: 'Conjunto de palabras con función adverbial.',
  pron: 'Sustituye o señala a un sustantivo.',
  prep: 'Conecta palabras indicando relación (en, con, hacia, de…).',
  conj: 'Une palabras, frases u oraciones (y, pero, porque…).',
  cj: 'Une palabras, frases u oraciones.',
  cjp: 'Enlace conjuntivo formado por una o más palabras.',
  det: 'Determina o identifica al sustantivo (el, la, los…).',
  art: 'Identifica a un sustantivo como conocido o específico.',
  ptcl: 'Palabra breve que matiza énfasis, negación o pregunta.',
  part: 'Palabra breve que matiza énfasis, negación o pregunta.',
  num: 'Expresa cantidad u orden.',
  nump: 'Grupo de palabras que expresa una cifra o cantidad.',
  intj: 'Exclamación o llamado de atención (he aquí, ¡ay!).',
  ij: 'Exclamación o llamado de atención.',
  ijp: 'Grupo interjectivo o exclamativo.',
  rel: 'Introduce una oración que describe a una palabra anterior (que, quien…).',
  relp: 'Grupo encabezado por un pronombre relativo.',
  cl: 'Unidad de oración con predicación completa o dependiente.',
  np: 'Grupo centrado en un sustantivo y sus modificadores.',
  pp: 'Grupo formado por una preposición y su complemento.',
  vp: 'Grupo centrado en un verbo y sus complementos cercanos.',
  ap: 'Grupo centrado en un adjetivo.',
  cp: 'Grupo encabezado por una conjunción.',
  om: 'Partícula hebrea (אֵת) que marca el objeto directo definido.',
  x: 'Token sin clasificación léxica estándar en el corpus.',
  other: 'Sin etiqueta de categoría en esta edición compacta.'
};

export const MACULA_TYPE_LABELS = {
  adjective: 'Adjetivo',
  adverbial: 'Adverbial',
  affirmation: 'Afirmativo',
  'cardinal number': 'Número cardinal',
  cohortative: 'Cohortativo (exhortación 1.ª persona)',
  common: 'Común',
  'definite article': 'Artículo definido',
  demonstrative: 'Demostrativo',
  'direct object marker': 'Marcador de objeto directo',
  'directional he': 'He direccional (hacia…)',
  exhortation: 'Exhortación',
  gentilic: 'Gentilicio',
  imperative: 'Imperativo (orden o ruego)',
  indefinite: 'Indefinido',
  'infinitive absolute': 'Infinitivo absoluto (énfasis)',
  'infinitive construct': 'Infinitivo constructo',
  interjection: 'Interjección',
  interrogative: 'Interrogativo',
  jussive: 'Yusivo (deseo o mandato suave)',
  negative: 'Negativo',
  'ordinal number': 'Número ordinal',
  'paragogic he': 'He paragógica (énfasis)',
  'paragogic nun': 'Nun paragógica (énfasis)',
  'participle active': 'Participio activo',
  'participle passive': 'Participio pasivo',
  personal: 'Personal',
  possessive: 'Posesivo',
  pronominal: 'Pronominal',
  proper: 'Nombre propio',
  qatal: 'Qatal (aspecto perfectivo / acción completada)',
  relative: 'Relativo',
  wayyiqtol: 'Wayyiqtol (narrativa secuencial hebrea)',
  weqatal: 'Weqatal (secuencia / futuro o mandato)',
  yiqtol: 'Yiqtol (aspecto imperfectivo / en proceso o futuro)'
};

export const MACULA_FEATURE_LABELS = {
  case: {
    nominative: 'Nominativo',
    genitive: 'Genitivo',
    dative: 'Dativo',
    accusative: 'Acusativo',
    vocative: 'Vocativo'
  },
  gender: {
    masculine: 'Masculino',
    feminine: 'Femenino',
    neuter: 'Neutro',
    both: 'Común / ambos',
    common: 'Común'
  },
  number: {
    singular: 'Singular',
    plural: 'Plural',
    dual: 'Dual'
  },
  person: {
    first: '1.ª persona',
    second: '2.ª persona',
    third: '3.ª persona'
  },
  tense: {
    present: 'Presente',
    imperfect: 'Imperfecto',
    future: 'Futuro',
    aorist: 'Aoristo',
    perfect: 'Perfecto',
    pluperfect: 'Pluscuamperfecto'
  },
  voice: {
    active: 'Activa',
    middle: 'Media',
    passive: 'Pasiva',
    middlepassive: 'Media/pasiva'
  },
  mood: {
    indicative: 'Indicativo',
    subjunctive: 'Subjuntivo',
    imperative: 'Imperativo',
    optative: 'Optativo',
    infinitive: 'Infinitivo',
    participle: 'Participio'
  },
  state: {
    absolute: 'Estado absoluto',
    construct: 'Estado constructo',
    determined: 'Estado determinado'
  },
  stem: {
    qal: 'Qal',
    niphal: 'Niphal',
    piel: 'Piel',
    pual: 'Pual',
    hiphil: 'Hiphil',
    hophal: 'Hophal',
    hithpael: 'Hithpael',
    peal: 'Peal (arameo)',
    pael: 'Pael (arameo)',
    haphel: 'Haphel (arameo)',
    ithpeel: 'Ithpeel (arameo)',
    ithpaal: 'Ithpaal (arameo)',
    aphel: 'Aphel (arameo)'
  },
  degree: {
    comparative: 'Comparativo',
    superlative: 'Superlativo'
  },
  junction: {
    apposition: 'Aposición (aclara o renombra al término anterior)',
    parataxis: 'Parataxis / coordinación (ideas al mismo nivel)',
    subordination: 'Subordinación (depende de otra cláusula)'
  },
  clauseType: {
    nominalized: 'Cláusula nominalizada (actúa como sustantivo)',
    'nominalized-clause': 'Cláusula nominalizada (actúa como sustantivo)',
    relative: 'Cláusula relativa (describe a un nombre anterior)',
    verbless: 'Cláusula nominal sin verbo expreso',
    participial: 'Cláusula participial',
    infinitival: 'Cláusula de infinitivo',
    main: 'Cláusula principal',
    subordinate: 'Cláusula subordinada'
  },
  predication: {
    elided: 'Verbo sobreentendido (elidido en el texto original)',
    equative: 'Predicación ecuativa («A es B»)',
    existential: 'Predicación existencial («hay / existe»)',
    verbless: 'Oración nominal sin verbo expreso (se sobreentiende «ser/estar»)'
  }
};

// Predefined plain-Spanish dictionary covering all common named MACULA constructions
const MACULA_RULE_DICT = {
  PrepNp: ['Preposición + grupo nominal', 'Una preposición seguida de su complemento (por ejemplo: «en el principio», «con Dios»).'],
  NPofNP: ['Relación «de» (genitivo / constructo)', 'Un sustantivo precisado o poseído por otro (por ejemplo: «la gloria del gran Dios»).'],
  DetNP: ['Artículo + grupo nominal', 'El artículo determinado identifica y delimita el nombre y sus modificadores.'],
  OmpNP: ['Marcador de objeto + grupo nominal', 'En hebreo, la partícula אֵת señala explícitamente qué nombre es el objeto directo definido.'],
  'Np-Appos': ['Aposición nominal', 'Dos expresiones equivalentes puestas juntas para aclarar o identificar al mismo referente (p. ej. «Cristo Jesús»).'],
  ClCl: ['Cláusula dentro de cláusula', 'Una cláusula subordinada o dependiente que complementa a otra cláusula principal.'],
  ClCl2: ['Cláusula encadenada (dependiente)', 'Relación entre dos cláusulas donde la segunda amplía, explica o continúa a la primera.'],
  CLaCL: ['Cláusulas coordinadas («y / pero»)', 'Dos cláusulas unidas por una conjunción al mismo nivel sintáctico.'],
  ClaCL: ['Cláusulas coordinadas («y / pero»)', 'Dos cláusulas unidas por una conjunción al mismo nivel sintáctico.'],
  'Conj-CL': ['Conjunción + cláusula', 'Oración introducida por un conector (y, pero, porque, pues…) que la une con lo anterior.'],
  NpAdjp: ['Nombre + adjetivo', 'Un sustantivo seguido por un adjetivo o frase que lo describe.'],
  AdjpNp: ['Adjetivo + nombre', 'Un adjetivo delante del sustantivo, a menudo para darle relieve descriptivo.'],
  V2CL: ['Verbo + cláusula subordinada', 'El verbo principal introduce una oración completa como complemento o explicación.'],
  PrepCL: ['Preposición + cláusula', 'Una preposición (como «para», «al», «antes de») introduce toda una cláusula.'],
  NpaNp: ['Nombres coordinados («y / o»)', 'Dos grupos nominales unidos por una conjunción.'],
  relCL: ['Cláusula relativa', 'Oración encabezada por un relativo («que», «quien», «el cual») que describe a un referente anterior.'],
  QuanNP: ['Cuantificador + grupo nominal', 'Una palabra de cantidad (todo, muchos, alguno…) que abarca al nombre siguiente.'],
  NpRelp: ['Nombre + cláusula relativa', 'Un sustantivo seguido de una descripción introducida por «que / quien».'],
  NpPp: ['Nombre + frase preposicional', 'Un sustantivo precisado por un complemento con preposición.'],
  'sub-CL': ['Cláusula subordinada', 'Oración dependiente que cumple una función (causa, fin, condición, tiempo) dentro de otra mayor.'],
  DetAdjp: ['Artículo + adjetivo', 'El artículo convierte al adjetivo en un grupo determinado («el grande», «lo bueno»).'],
  Np2CL: ['Nombre seguido de cláusula', 'Un sustantivo desarrollado por una cláusula completa.'],
  NumpNP: ['Numeral + grupo nominal', 'Un número que cuantifica al sustantivo siguiente.'],
  P2CL: ['Predicado + cláusula', 'Un predicado que introduce o enlaza una cláusula subordinada.'],
  cjpCLx: ['Conjunción + cláusula expandida', 'Conector lógico (como «porque», «para que», «si») que encabeza una cláusula dependiente.'],
  DetCL: ['Artículo + cláusula nominalizada', 'El artículo convierte toda la cláusula en una expresión equivalente a un sustantivo («el que…», «lo que…»).'],
  PPandPP: ['Frases preposicionales coordinadas', 'Dos complementos preposicionales unidos por una conjunción.'],
  PpPp: ['Frases preposicionales en serie', 'Dos o más complementos preposicionales seguidos que precisan circunstancias.'],
  CL2NP: ['Cláusula que funciona como nombre', 'Toda una oración usada en el lugar de un sustantivo (p. ej. «el que cree»).'],
  NpNump: ['Nombre + numeral', 'Un sustantivo seguido de su número o cantidad.'],
  PtclCL: ['Partícula + cláusula', 'Una partícula (negación, énfasis o pregunta) que modifica a toda la oración.'],
  DetAdj: ['Artículo + adjetivo', 'El artículo determina directamente a un adjetivo.'],
  Intj2CL: ['Interjección + cláusula', 'Exclamación o llamado de atención («he aquí», «en verdad») que introduce una oración.'],
  'NP-CL': ['Grupo nominal + cláusula', 'Sustantivo acompañado de una oración que lo explica o amplía.'],
  PP2CL: ['Frase preposicional + cláusula', 'Un complemento preposicional seguido de una cláusula relacionada.'],
  NumpNump: ['Numeral compuesto', 'Dos expresiones numéricas combinadas (p. ej. «veintiuno», «ciento veinte»).'],
  'that-VP': ['Cláusula de contenido («que / para que»)', 'Construcción verbal dependiente que expresa contenido, propósito o resultado (frecuente tras «que», ἵνα o כִּי).'],
  'All-NP': ['«Todo» + grupo nominal', 'Expresión de totalidad que precede al sustantivo.'],
  'NP-all': ['Grupo nominal + «todo»', 'Sustantivo seguido de una palabra de totalidad que lo abarca.'],
  NPDet: ['Grupo nominal con artículo', 'Sustantivo modificado con determinante específico.'],
  NounX: ['Sustantivo extendido', 'Sustantivo unido a una partícula o elemento enclítico/adicional.'],
  AdvpNp: ['Adverbio + grupo nominal', 'Un adverbio que enfoca o matiza al grupo nominal siguiente.'],
  VerbX: ['Verbo extendido', 'Verbo combinado con una partícula o elemento inseparable.'],
  CL2Adjp: ['Cláusula con función adjetival', 'Una cláusula (normalmente participial) que describe a un sustantivo.'],
  CjpCjp: ['Conjunciones combinadas', 'Dos conectores seguidos que matizan la relación lógica (p. ej. «pero si», «y también»).'],
  ofNPNP: ['Cadena de posesión / genitivo', 'Varios sustantivos encadenados en relación «de».'],
  CLandCL2: ['Cláusulas coordinadas', 'Dos o más cláusulas unidas por conjunción.'],
  NpCL: ['Grupo nominal + cláusula', 'Nombre seguido de una cláusula que lo amplía o explica.'],
  DetNump: ['Artículo + numeral', 'El artículo determina una cifra o cantidad específica.'],
  PpRelp: ['Frase preposicional + relativa', 'Complemento preposicional desarrollado por una cláusula relativa.'],
  ppCL: ['Frase preposicional + cláusula', 'Complemento preposicional que introduce o enmarca una cláusula.'],
  Relp2Np: ['Relativa que describe a un nombre', 'Una expresión relativa vinculada directamente a un grupo nominal.'],
  NumpAndNump: ['Numerales coordinados', 'Dos números unidos por conjunción («y»).'],
  Nump2NP: ['Numeral unido a nombre', 'Cantidad que determina al sustantivo siguiente.'],
  O2CL: ['Segundo objeto en cláusula', 'El segundo complemento del verbo es una oración completa.'],
  'NP-Demo': ['Grupo nominal + demostrativo', 'Sustantivo seguido de «este / ese / aquel» para señalarlo con énfasis.'],
  'Demo-NP': ['Demostrativo + grupo nominal', '«Este / ese / aquel» colocado delante del sustantivo.'],
  S2CL: ['Sujeto en forma de cláusula', 'Una cláusula entera ocupa la función de sujeto de la oración.'],
  cjpNp: ['Conjunción + grupo nominal', 'Un conector seguido de un sustantivo o frase nominal.'],
  AdjpaAdjp: ['Adjetivos coordinados', 'Dos adjetivos unidos por una conjunción («y / o»).'],
  Relp2CL: ['Relativa + cláusula', 'Una cláusula relativa enlazada con una oración principal o siguiente.'],
  AdvX: ['Adverbio extendido', 'Adverbio acompañado de partícula o elemento adicional.'],
  NPDetAdj: ['Sustantivo + artículo + adjetivo', 'Patrón clásico para destacar una cualidad del nombre definido.'],
  notCLbutCL2CL: ['Contraste «no… sino…»', 'Dos cláusulas en oposición donde se niega una y se afirma la otra.'],
  notNPbutNP: ['Contraste «no… sino…» entre nombres', 'Dos grupos nominales opuestos (negación seguida de afirmación).'],
  VPandVP: ['Verbos / sintagmas verbales coordinados', 'Dos acciones unidas por una conjunción.'],
  AdjpofNp: ['Adjetivo + «de» + nombre', 'Un adjetivo precisado por un complemento nominal.'],
  NpInf: ['Nombre + infinitivo', 'Un sustantivo acompañado de un infinitivo que explica su acción o propósito.'],
  BeVerb: ['Construcción con verbo «ser / estar»', 'Predicación copulativa o existencial.'],
  PronNP: ['Pronombre + grupo nominal', 'Un pronombre unido a un sustantivo para reforzar o precisar identidad.'],
  OmpRelp: ['Marcador de objeto + relativa', 'En hebreo, אֵת señala como objeto directo a toda una cláusula relativa.'],
  AdvpCL: ['Adverbio + cláusula', 'Un adverbio que enmarca o matiza a toda la oración.'],
  ADV2CL: ['Adverbial + cláusula', 'Un complemento circunstancial unido a una cláusula.'],
  cjpPp: ['Conjunción + frase preposicional', 'Un conector seguido de un complemento preposicional.'],
  relNp: ['Relativo + grupo nominal', 'Una expresión relativa ligada a un sustantivo.'],
  RelpandRelp: ['Relativas coordinadas', 'Dos cláusulas relativas unidas por conjunción.'],
  AdvpandAdvp: ['Adverbios coordinados', 'Dos adverbios unidos por conjunción.'],
  np2advp: ['Nombre con uso adverbial', 'Un grupo nominal que funciona indicando tiempo, modo o medida.'],
  advp2np: ['Adverbio que modifica a un nombre', 'Un adverbio unido directamente a un grupo nominal.'],
  ClClCl: ['Cadena de cláusulas', 'Tres cláusulas estrechamente vinculadas dentro de la misma oración.'],
  aCLaCL: ['Cláusulas unidas por conjunción inicial', 'Serie de cláusulas coordinadas encabezadas por conjunción.'],
  aNpaNp: ['Nombres en serie coordinada', 'Serie de grupos nominales unidos por conjunción.'],
  notPPbutPP: ['Contraste «no… sino…» (preposicional)', 'Dos complementos preposicionales en oposición (niega uno y afirma otro).'],
  notCLbutCL: ['Contraste «no… sino…» (cláusulas)', 'Dos cláusulas en oposición donde se niega una y se afirma la otra.'],
  notADVbutADV: ['Contraste «no… sino…» (adverbiales)', 'Dos expresiones circunstanciales en oposición.'],
  VerbBe: ['Verbo «ser / estar»', 'Construcción con verbo copulativo o existencial.'],
  IjpX: ['Exclamación extendida', 'Interjección o llamado de atención acompañado de partícula.'],
  NpPron: ['Nombre + pronombre', 'Sustantivo reforzado o precisado por un pronombre.'],
  intjNP: ['Exclamación + grupo nominal', 'Interjección o llamado de atención dirigido a un nombre (p. ej. «¡ay de…!»).'],
  'NP-Prep': ['Nombre + preposición', 'Grupo nominal seguido de una preposición que enlaza con su complemento.'],
  PpandAdvp: ['Frase preposicional y adverbial coordinadas', 'Complemento preposicional unido a un adverbio mediante conjunción.'],
  AdvpandPp: ['Adverbial y frase preposicional coordinadas', 'Adverbio unido a un complemento preposicional mediante conjunción.'],
  ADVaADV: ['Adverbiales coordinados', 'Dos modificadores adverbiales unidos por conjunción.'],
  NpPart: ['Nombre + participio', 'Sustantivo acompañado de un participio que describe su acción o estado.'],
  AdjpDative: ['Adjetivo + dativo', 'Adjetivo precisado por un complemento en caso dativo (a quién / para quién).'],
  DativeAdjp: ['Dativo + adjetivo', 'Complemento en dativo seguido de un adjetivo.']
};

const CLAUSE_SLOT_LABELS = {
  S: 'Sujeto',
  V: 'Verbo',
  VC: 'Verbo copulativo',
  P: 'Predicado nominal',
  O: 'Objeto directo',
  O2: 'Segundo objeto',
  IO: 'Objeto indirecto',
  ADV: 'Adverbial',
  PP: 'Preposicional',
  AUX: 'Auxiliar'
};

const RULE_ELEMENT_LABELS = {
  np: 'grupo nominal',
  pp: 'frase preposicional',
  vp: 'grupo verbal',
  cl: 'cláusula',
  advp: 'adverbial',
  adv: 'adverbial',
  adjp: 'adjetival',
  adj: 'adjetivo',
  nump: 'numeral',
  relp: 'relativa',
  cjp: 'conjunción',
  conj: 'conjunción',
  ijp: 'interjección',
  omp: 'marcador de objeto',
  det: 'artículo',
  p: 'predicado',
  s: 'sujeto',
  o: 'objeto',
  v: 'verbo'
};

function groupConsecutiveLabels(tokens) {
  const grouped = [];
  for (const label of tokens) {
    const prev = grouped[grouped.length - 1];
    if (prev && prev.label === label) {
      prev.count++;
    } else {
      grouped.push({ label, count: 1 });
    }
  }
  return grouped.map((g) => (g.count > 1 ? `${g.label} (×${g.count})` : g.label));
}

export function describeMaculaRuleEs(rawRule) {
  const rule = String(rawRule || '').trim();
  if (!rule) return { label: '', explanation: '', code: '' };

  if (MACULA_RULE_DICT[rule]) {
    const [label, explanation] = MACULA_RULE_DICT[rule];
    return { label, explanation, code: rule };
  }

  // Case-insensitive exact lookup
  const lowerKey = Object.keys(MACULA_RULE_DICT).find((k) => k.toLowerCase() === rule.toLowerCase());
  if (lowerKey) {
    const [label, explanation] = MACULA_RULE_DICT[lowerKey];
    return { label, explanation, code: rule };
  }

  // 1. Hyphenated clause order patterns (e.g., V-O, P-VC-S, V-S-ADV-ADV, ADV-ADV-V-ADV-ADV)
  if (/^(?:(?:S|V|VC|P|O|O2|IO|ADV|PP|AUX)(?:-(?:S|V|VC|P|O|O2|IO|ADV|PP|AUX))*)$/.test(rule)) {
    const slots = rule.split('-');
    const readable = groupConsecutiveLabels(slots.map((s) => CLAUSE_SLOT_LABELS[s] || s));
    const label = readable.join(' + ');
    let explanation = 'Orden en que el corpus organiza los elementos de esta cláusula.';
    if (slots.includes('VC') && slots.includes('P')) {
      explanation = slots.indexOf('P') < slots.indexOf('S')
        ? 'Oración de enlace («ser/estar») que coloca primero el atributo o predicado para darle énfasis.'
        : 'Oración de enlace («ser/estar») que presenta al sujeto seguido de su atributo o predicado.';
    } else if (slots.includes('P') && slots.includes('S') && !slots.includes('V')) {
      explanation = 'Oración nominal sin verbo expreso (se sobreentiende «ser/estar»).';
    } else if (slots.length === 2 && slots[0] === 'V' && slots[1] === 'O') {
      explanation = 'Estructura verbal en la que la acción principal va seguida de lo que recibe esa acción.';
    } else if (slots.length === 2 && slots[0] === 'O' && slots[1] === 'V') {
      explanation = 'El objeto aparece delante del verbo, destacando sobre qué recae la acción.';
    } else if (slots.length === 2 && slots[0] === 'V' && slots[1] === 'S') {
      explanation = 'Verbo al inicio seguido de quien realiza la acción (orden muy común en griego y hebreo).';
    } else if (slots.length === 2 && slots[0] === 'S' && slots[1] === 'V') {
      explanation = 'Orden directo: quien realiza la acción aparece antes del verbo.';
    } else if (slots[0] === 'ADV' || slots[0] === 'PP') {
      explanation = 'Comienza con un dato circunstancial (tiempo, modo, lugar o condición) antes del núcleo de la cláusula.';
    } else if (slots[0] === 'O' || slots[0] === 'O2' || slots[0] === 'IO') {
      explanation = 'Coloca un complemento al principio de la cláusula para destacarlo antes del verbo.';
    } else if (slots.includes('O') && slots.includes('V')) {
      explanation = 'Cláusula con acción verbal y objeto directo junto con sus demás complementos en este orden.';
    }
    return { label, explanation, code: rule };
  }

  // 2. Coordinated lists: Conj<N><Element> (e.g. Conj3Np, Conj4CL, Conj6P)
  const conjM = /^Conj(\d+)([A-Za-z]+)$/i.exec(rule);
  if (conjM) {
    const key = conjM[2].toLowerCase();
    const pluralInfo = {
      cl: ['cláusulas', 'unidas'],
      pp: ['frases preposicionales', 'unidas'],
      np: ['grupos nominales', 'unidos'],
      vp: ['grupos verbales', 'unidos'],
      advp: ['adverbiales', 'unidos'],
      adv: ['adverbiales', 'unidos'],
      adjp: ['adjetivos', 'unidos'],
      adj: ['adjetivos', 'unidos'],
      relp: ['cláusulas relativas', 'unidas'],
      p: ['predicados', 'unidos'],
      s: ['sujetos', 'unidos'],
      o: ['objetos', 'unidos'],
      v: ['verbos', 'unidos']
    }[key] || ['elementos', 'unidos'];
    return {
      label: `Serie coordinada de ${conjM[1]} ${pluralInfo[0]}`,
      explanation: `Agrupa ${conjM[1]} ${pluralInfo[0]} ${pluralInfo[1]} mediante conjunciones.`,
      code: rule
    };
  }

  // 3. Alternatives: EitherOr<N><Element> or Either<A>Or<B>
  const eitherM = /^EitherOr(\d*)([A-Za-z]+)$/i.exec(rule);
  if (eitherM) {
    const elem = RULE_ELEMENT_LABELS[eitherM[2].toLowerCase()] || 'elementos';
    return {
      label: `Alternativa «o… o…» (${elem})`,
      explanation: `Presenta una elección o disyuntiva entre ${elem}.`,
      code: rule
    };
  }
  if (/^Either.+Or.+/i.test(rule)) {
    return {
      label: 'Alternativa «o… o…»',
      explanation: 'Presenta una relación disyuntiva o de elección entre dos elementos.',
      code: rule
    };
  }

  // 4. Repeated pairs/series (e.g. NpNpNp, NPaNPNP, PpPp, ClClCl, CLandCL...)
  if (/^(?:np|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Grupos nominales en serie',
      explanation: 'Dos o más sustantivos o grupos nominales enlazados o yuxtapuestos.',
      code: rule
    };
  }
  if (/^(?:pp|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Frases preposicionales en serie',
      explanation: 'Dos o más complementos preposicionales encadenados o coordinados.',
      code: rule
    };
  }
  if (/^(?:cl|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Cláusulas encadenadas o coordinadas',
      explanation: 'Varias cláusulas unidas en secuencia dentro de la misma oración.',
      code: rule
    };
  }
  if (/^(?:nump|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Expresión numérica compuesta',
      explanation: 'Varios numerales combinados para indicar una cantidad.',
      code: rule
    };
  }
  if (/^(?:adjp|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Adjetivos en serie',
      explanation: 'Varios adjetivos encadenados o coordinados.',
      code: rule
    };
  }
  if (/^(?:advp|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Adverbiales en serie',
      explanation: 'Varios modificadores adverbiales seguidos o coordinados.',
      code: rule
    };
  }
  if (/^(?:relp|a|and|\d)+$/i.test(rule) && rule.length >= 4) {
    return {
      label: 'Cláusulas relativas en serie',
      explanation: 'Dos o más construcciones relativas enlazadas.',
      code: rule
    };
  }

  // 5. Generic fallback for rare compound rules (e.g. 2Advp_h1, Vp2Np, PpNump2, RelpNp)
  const cleanTokens = rule
    .replace(/_h\d+$/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/(\d+)/g, ' $1 ')
    .replace(/[-_]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      const low = t.toLowerCase();
      if (low === '2' || low === 'to') return '→';
      if (low === 'a' || low === 'and') return 'y';
      if (low === 'of') return 'de';
      return RULE_ELEMENT_LABELS[low] || CLAUSE_SLOT_LABELS[t.toUpperCase()] || '';
    })
    .filter(Boolean);

  if (cleanTokens.length >= 2) {
    const label = cleanTokens.join(' ').replace(/\s+/g, ' ');
    return {
      label: label.charAt(0).toUpperCase() + label.slice(1),
      explanation: 'Combinación sintáctica registrada en el árbol del corpus MACULA.',
      code: rule
    };
  }

  return {
    label: `Construcción sintáctica`,
    explanation: 'Agrupación gramatical registrada directamente en el corpus MACULA.',
    code: rule
  };
}

export function isValidMaculaRole(role) {
  const key = String(role || '').trim().toLowerCase();
  return Boolean(key && MACULA_ROLE_LABELS[key]);
}

export function formatMaculaRoleEs(role) {
  const key = String(role || '').trim().toLowerCase();
  return MACULA_ROLE_LABELS[key] || '';
}

export function formatMaculaRoleDescEs(role) {
  const key = String(role || '').trim().toLowerCase();
  return MACULA_ROLE_DESCRIPTIONS[key] || '';
}

export function formatMaculaClassEs(cls) {
  const key = String(cls || '').trim().toLowerCase();
  return MACULA_CLASS_LABELS[key] || (cls ? String(cls) : '');
}

export function formatMaculaClassDescEs(cls) {
  const key = String(cls || '').trim().toLowerCase();
  return MACULA_CLASS_DESCRIPTIONS[key] || '';
}

export function formatMaculaTypeEs(typeVal) {
  const key = String(typeVal || '').trim().toLowerCase();
  return MACULA_TYPE_LABELS[key] || (typeVal ? String(typeVal) : '');
}

export function formatMaculaFeatureEs(category, value) {
  if (!value) return '';
  if (category === 'type') return formatMaculaTypeEs(value);
  const map = MACULA_FEATURE_LABELS[category];
  if (!map) return String(value);
  return map[String(value).trim().toLowerCase()] || String(value);
}

export function getMaculaGlossaryEntries() {
  return [
    ['Sujeto', MACULA_ROLE_DESCRIPTIONS.s],
    ['Verbo principal', MACULA_ROLE_DESCRIPTIONS.v],
    ['Verbo copulativo', MACULA_ROLE_DESCRIPTIONS.vc],
    ['Predicado nominal', MACULA_ROLE_DESCRIPTIONS.p],
    ['Objeto directo', MACULA_ROLE_DESCRIPTIONS.o],
    ['Objeto indirecto', MACULA_ROLE_DESCRIPTIONS.io],
    ['Adverbial', MACULA_ROLE_DESCRIPTIONS.adv],
    ['Preposicional', MACULA_ROLE_DESCRIPTIONS.pp],
    ['Aposición', 'Dos expresiones seguidas que nombran o aclaran a la misma persona o cosa.'],
    ['Cláusula', 'Unidad con sentido propio dentro de una oración (puede ser principal o subordinada).'],
    ['Marcador de objeto (hebreo)', 'La partícula אֵת señala explícitamente al objeto directo definido.']
  ];
}

function lruGet(map, key) {
  if (!map.has(key)) return undefined;
  const val = map.get(key);
  map.delete(key);
  map.set(key, val);
  return val;
}

function lruSet(map, key, val, limit) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  if (map.size > limit) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
}

function openMaculaIdb() {
  if (idbPromise) return idbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(MACULA_IDB_NAME, MACULA_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MACULA_STORE_BOOKS)) {
          db.createObjectStore(MACULA_STORE_BOOKS, { keyPath: 'cacheKey' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

async function idbGetBook(cacheKey) {
  const db = await openMaculaIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MACULA_STORE_BOOKS, 'readonly');
      const req = tx.objectStore(MACULA_STORE_BOOKS).get(cacheKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutBook(cacheKey, sha256, rawPayload) {
  const db = await openMaculaIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MACULA_STORE_BOOKS, 'readwrite');
      tx.objectStore(MACULA_STORE_BOOKS).put({
        cacheKey,
        sha256: sha256 || null,
        storedAt: Date.now(),
        payload: rawPayload
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function clearMaculaMemoryCache() {
  memoryBookCache.clear();
}

export async function loadMaculaIndex() {
  if (indexData) return indexData;
  if (indexPromise) return indexPromise;
  indexPromise = fetchJsonOrGz('macula/index.json?v=66', { cache: 'no-store' })
    .then((data) => {
      indexData = data;
      indexPromise = null;
      return data;
    })
    .catch(() => {
      indexPromise = null;
      return null;
    });
  return indexPromise;
}

export function getMaculaBookMetaSync(bookId) {
  return indexData?.books?.[bookId] || null;
}

export async function getMaculaBookMeta(bookId) {
  const idx = await loadMaculaIndex();
  return idx?.books?.[bookId] || null;
}

function parseRefChapterVerse(ref) {
  const m = /\s+(\d+):(\d+)$/.exec(String(ref || '').trim());
  if (!m) return null;
  return `${parseInt(m[1], 10)}:${parseInt(m[2], 10)}`;
}

function parseRefWordOrder(ref) {
  const m = /!(\d+)$/.exec(String(ref || '').trim());
  return m ? parseInt(m[1], 10) : 999999;
}

function indexWordAliases(byId, wordObj) {
  const id = wordObj?.attributes?.id;
  if (!id) return;
  byId.set(id, wordObj);
  // Hebrew MACULA frame/subjref/participantref omit the leading 'o' prefix
  if (id.startsWith('o')) {
    byId.set(id.slice(1), wordObj);
  }
}

function normalizeBookPayload(raw, meta) {
  const versesMap = new Map();
  const edition = raw?.edition || meta?.edition || '';
  const language = raw?.language || meta?.language || '';
  const isHebrew = language === 'hbo' || edition === 'WLC';

  for (const v of raw?.verses || []) {
    const cv = parseRefChapterVerse(v.reference);
    if (!cv) continue;

    // Canonical surface order: sort by ref !<tokenNum>, then id
    const sortedWords = [...(v.words || [])].sort((a, b) => {
      const oa = parseRefWordOrder(a?.attributes?.ref);
      const ob = parseRefWordOrder(b?.attributes?.ref);
      if (oa !== ob) return oa - ob;
      return String(a?.attributes?.id || '').localeCompare(String(b?.attributes?.id || ''));
    });

    const byId = new Map();
    for (const w of sortedWords) {
      indexWordAliases(byId, w);
    }

    // Build syntax path & parent-group metadata for every word leaf in the verse
    const syntaxPaths = new Map();
    const walkSyntax = (node, ancestors) => {
      if (!node) return;
      if (node.type === 'word') {
        const wid = node.attributes?.id;
        if (wid) {
          syntaxPaths.set(wid, ancestors);
        }
        return;
      }
      if (node.type === 'group') {
        const attrs = node.attributes || {};
        const kids = node.children || [];
        const rawRole = isValidMaculaRole(attrs.role) ? attrs.role : '';
        const rawRule = attrs.rule || attrs.Rule || '';
        const ruleInfo = describeMaculaRuleEs(rawRule);
        // Skip empty single-child wrappers and completely unlabeled glue nodes (G[])
        const isPureWrapper = kids.length === 1 && kids[0]?.type === 'group' && !attrs.junction;
        const isUnlabeledGlue = !attrs.class && !rawRole && !rawRule && !attrs.junction && !attrs.predication;
        if (isPureWrapper || isUnlabeledGlue) {
          if (isPureWrapper) {
            walkSyntax(kids[0], ancestors);
          } else {
            for (const child of kids) walkSyntax(child, ancestors);
          }
          return;
        }
        const spanTokens = collectGroupTokens(node);
        const spanLeafIds = collectGroupLeafIds(node);
        const preview = spanTokens.length > 14 ? `${spanTokens.slice(0, 14).join(' ')}…` : spanTokens.join(' ');
        const groupInfo = {
          class: attrs.class || '',
          classEs: formatMaculaClassEs(attrs.class),
          role: rawRole,
          roleEs: formatMaculaRoleEs(rawRole),
          roleDescEs: formatMaculaRoleDescEs(rawRole),
          rule: rawRule,
          ruleLabelEs: ruleInfo.label,
          ruleExplainEs: ruleInfo.explanation,
          clauseType: attrs.clauseType || attrs.clausetype || '',
          clauseTypeEs: formatMaculaFeatureEs('clauseType', attrs.clauseType || attrs.clausetype),
          junction: attrs.junction || '',
          junctionEs: formatMaculaFeatureEs('junction', attrs.junction),
          predication: attrs.predication || '',
          predicationEs: formatMaculaFeatureEs('predication', attrs.predication),
          articular: attrs.articular === 'true',
          head: attrs.head === 'true',
          nodeId: attrs.nodeId || '',
          type: attrs.type || '',
          wordCount: spanTokens.length,
          leafIds: spanLeafIds,
          preview
        };
        const nextAnc = [...ancestors, groupInfo];
        for (const child of kids) {
          walkSyntax(child, nextAnc);
        }
      }
    };
    for (const root of v.syntax || []) {
      walkSyntax(root, []);
    }

    versesMap.set(cv, {
      reference: v.reference,
      book: v.book || meta?.maculaCode || '',
      edition,
      language,
      isHebrew,
      wordCount: sortedWords.length,
      text: v.text || null,
      words: sortedWords,
      syntax: v.syntax || [],
      byId,
      syntaxPaths
    });
  }

  return {
    bookId: meta?.bookId || '',
    maculaCode: raw?.book || meta?.maculaCode || '',
    edition,
    language,
    isHebrew,
    sourceKind: 'FULL_MACULA',
    attribution: isHebrew
      ? 'MACULA Hebrew Linguistic Datasets (WLC)'
      : 'MACULA Greek Linguistic Datasets (Nestle 1904 · CC BY 4.0)',
    verses: versesMap
  };
}

const NT_BOOK_NUMBERS = {
  nt_mat: 40, nt_mrk: 41, nt_luk: 42, nt_jhn: 43, nt_act: 44,
  nt_rom: 45, nt_1co: 46, nt_2co: 47, nt_gal: 48, nt_eph: 49,
  nt_php: 50, nt_col: 51, nt_1th: 52, nt_2th: 53, nt_1ti: 54,
  nt_2ti: 55, nt_tit: 56, nt_phm: 57, nt_heb: 58, nt_jas: 59,
  nt_1pe: 60, nt_2pe: 61, nt_1jn: 62, nt_2jn: 63, nt_3jn: 64,
  nt_jud: 65, nt_rev: 66
};

export function parseMaculaNodeId(nodeId) {
  const m = /^[no]?(\d{2})(\d{3})(\d{3})(\d{3})/.exec(String(nodeId || '').trim());
  if (!m) return null;
  return {
    bookNum: parseInt(m[1], 10),
    chapter: parseInt(m[2], 10),
    verse: parseInt(m[3], 10),
    wordNum: parseInt(m[4], 10)
  };
}

function normalizeSblgntFallback(json, meta) {
  const versesMap = new Map();
  const bookNum = NT_BOOK_NUMBERS[meta?.bookId] || 0;
  for (const [cv, arr] of Object.entries(json || {})) {
    if (!Array.isArray(arr)) continue;
    const [chStr, vsStr] = String(cv).split(':');
    const chNum = parseInt(chStr, 10);
    const vsNum = parseInt(vsStr, 10);
    const words = arr.map((t, idx) => {
      const canonicalId = bookNum && Number.isFinite(chNum) && Number.isFinite(vsNum)
        ? `n${String(bookNum).padStart(2, '0')}${String(chNum).padStart(3, '0')}${String(vsNum).padStart(3, '0')}${String(idx + 1).padStart(3, '0')}`
        : `sbl_${meta.maculaCode}_${cv}_${idx + 1}`;
      return {
        type: 'word',
        text: t[0] || '',
        attributes: {
          id: canonicalId,
          ref: `${meta.maculaCode} ${cv}!${idx + 1}`,
          normalized: t[0] || '',
          role: t[1] || '',
          frame: t[2] || '',
          ln: t[3] || '',
          subjref: t[4] || ''
        }
      };
    });
    const byId = new Map();
    for (const w of words) {
      byId.set(w.attributes.id, w);
    }
    versesMap.set(cv, {
      reference: `${meta.maculaCode} ${cv}`,
      book: meta.maculaCode,
      edition: 'SBLGNT',
      language: 'grc',
      isHebrew: false,
      wordCount: words.length,
      text: null,
      words,
      syntax: [],
      byId,
      syntaxPaths: new Map()
    });
  }
  return {
    bookId: meta?.bookId || '',
    maculaCode: meta?.maculaCode || '',
    edition: 'SBLGNT',
    language: 'grc',
    isHebrew: false,
    sourceKind: 'SBLGNT_FALLBACK',
    attribution: 'MACULA Greek Linguistic Datasets (SBLGNT · CC BY 4.0)',
    verses: versesMap
  };
}

export async function loadMaculaBook(bookId) {
  const cleanId = String(bookId || '').trim();
  if (!cleanId) return null;

  const cached = lruGet(memoryBookCache, cleanId);
  if (cached !== undefined) return cached;

  if (inFlightBooks.has(cleanId)) return inFlightBooks.get(cleanId);

  const task = (async () => {
    const meta = await getMaculaBookMeta(cleanId);
    let result = null;

    if (meta?.available && meta.path) {
      const cacheKey = `${cleanId}:${meta.edition}`;
      let raw = null;
      const stored = await idbGetBook(cacheKey);
      if (stored && stored.payload && (!meta.sha256 || stored.sha256 === meta.sha256)) {
        raw = stored.payload;
      } else {
        raw = await fetchJsonOrGz(meta.path);
        // Save asynchronously to IndexedDB for fast offline reuse across sessions
        idbPutBook(cacheKey, meta.sha256, raw).catch(() => {});
      }
      result = normalizeBookPayload(raw, meta);
    } else if (meta?.fallbackPath) {
      const sbl = await fetchJsonOrGz(meta.fallbackPath);
      result = normalizeSblgntFallback(sbl, meta);
    }

    lruSet(memoryBookCache, cleanId, result, MAX_MEMORY_BOOKS);
    inFlightBooks.delete(cleanId);
    return result;
  })().catch(() => {
    inFlightBooks.delete(cleanId);
    return null;
  });

  inFlightBooks.set(cleanId, task);
  return task;
}

function normalizeTokenForMatch(rawText, isHebrew) {
  if (!rawText) return '';
  if (isHebrew) {
    return stripHebrewMarks(rawText)
      .replace(/[\u05BE\u05C0\u05C3\u05C6.,;:!?()[\]{}"'׳״\s]/g, '');
  }
  return stripGreekDiacritics(rawText)
    .replace(/ς/g, 'σ')
    .replace(/^[·.,;¶[\]()ʼ'"’\s]+|[·.,;¶[\]()ʼ'"’\s]+$/g, '');
}

function resolveIdList(rawIds, verseData, bookData = null, ilByMaculaId = null) {
  if (!rawIds) return [];
  const tokens = String(rawIds).split(/[;\s]+/).filter(Boolean);
  const out = [];
  const seen = new Set();
  for (const tok of tokens) {
    if (seen.has(tok)) continue;
    seen.add(tok);
    const bareTok = tok.replace(/^o/, '');
    const hit = verseData?.byId?.get(tok) || verseData?.byId?.get(bareTok);
    if (hit) {
      const hitId = hit.attributes?.id || tok;
      const ilHit = ilByMaculaId?.get(hitId) || ilByMaculaId?.get(hitId.replace(/^o/, ''));
      out.push({
        id: hitId,
        text: ilHit?.greekForm || hit.text || '',
        glossEs: ilHit?.glossEs || '',
        ref: hit.attributes?.ref || '',
        lemma: ilHit?.lemma || hit.attributes?.lemma || '',
        inVerse: true
      });
      continue;
    }

    // Try resolving cross-verse target within the same loaded book
    const parsed = parseMaculaNodeId(tok);
    let crossHit = null;
    if (parsed && bookData?.verses) {
      const targetVerse = bookData.verses.get(`${parsed.chapter}:${parsed.verse}`);
      if (targetVerse) {
        crossHit = targetVerse.byId?.get(tok) || targetVerse.byId?.get(bareTok) || null;
      }
    }
    if (crossHit) {
      out.push({
        id: crossHit.attributes?.id || tok,
        text: crossHit.text || '',
        glossEs: '',
        ref: crossHit.attributes?.ref || formatMaculaIdAsRef(tok),
        lemma: crossHit.attributes?.lemma || '',
        inVerse: false
      });
    } else {
      out.push({
        id: tok,
        text: '',
        glossEs: '',
        ref: formatMaculaIdAsRef(tok),
        lemma: '',
        inVerse: false
      });
    }
  }
  return out;
}

export function formatMaculaIdAsRef(nodeId) {
  // e.g. n45001019011 -> ch 1, v 19, w 11 | o080010010091 -> ch 1, v 1, w 9
  const parsed = parseMaculaNodeId(nodeId);
  if (!parsed) return String(nodeId || '');
  return `${parsed.chapter}:${parsed.verse}!${parsed.wordNum}`;
}

function parseFrameEntries(frameStr, verseData, bookData = null, ilByMaculaId = null) {
  if (!frameStr) return [];
  const parts = String(frameStr).trim().split(/\s+/).filter(Boolean);
  const out = [];
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const role = part.slice(0, colon);
    const targetsRaw = part.slice(colon + 1);
    const targets = resolveIdList(targetsRaw, verseData, bookData, ilByMaculaId);
    const roleLabelMap = {
      A0: 'Agente / Sujeto (A0)',
      A1: 'Paciente / Objeto (A1)',
      A2: 'Receptor / Destino (A2)',
      A3: 'Origen / Complemento (A3)',
      A4: 'Término (A4)'
    };
    out.push({
      code: role,
      label: roleLabelMap[role] || role,
      targets
    });
  }
  return out;
}

function buildPhraseInterlinear(leafIds, verseData, ilByMaculaId = null, maxTokens = 28) {
  const tokens = [];
  const translitParts = [];
  const glossParts = [];
  const ids = Array.isArray(leafIds) ? leafIds : [];
  let truncated = false;

  for (const rawId of ids) {
    if (!rawId) continue;
    const bareId = rawId.replace(/^o/, '');
    const macWord = verseData?.byId?.get(rawId) || verseData?.byId?.get(bareId) || null;
    const ilWord = ilByMaculaId?.get(rawId) || ilByMaculaId?.get(bareId) || null;
    const form = macWord?.text || ilWord?.greekForm || '';
    const translit = String(ilWord?.transliteration || macWord?.attributes?.transliteration || '').trim();
    const rawGloss = String(ilWord?.glossEs || '').trim();
    const gloss = rawGloss && rawGloss !== '-' && rawGloss !== '—' ? rawGloss : '';

    if (!form && !gloss) continue;
    if (tokens.length >= maxTokens) {
      truncated = true;
      break;
    }
    tokens.push({ form, translit, gloss });
    if (translit) translitParts.push(translit);
    if (gloss) glossParts.push(gloss);
  }

  return {
    tokens,
    truncated,
    translitSummary: translitParts.join(' '),
    glossSummary: glossParts.join(' ').replace(/\s+/g, ' ').trim()
  };
}

function enrichWordRecord(macWord, verseData, bookData, ilByMaculaId = null) {
  const a = macWord?.attributes || {};
  const id = a.id || '';
  const rawSyntaxPath = verseData?.syntaxPaths?.get(id) || [];
  const syntaxPath = rawSyntaxPath.map((g) => {
    const il = buildPhraseInterlinear(g.leafIds, verseData, ilByMaculaId, 16);
    return {
      ...g,
      tokens: il.tokens,
      truncated: il.truncated,
      translitSummary: il.translitSummary,
      glossSummary: il.glossSummary
    };
  });
  const nearestRoleGroup = [...syntaxPath].reverse().find((g) => g.role) || null;
  const effectiveRole = isValidMaculaRole(a.role) ? a.role : (nearestRoleGroup?.role || '');
  const effectiveRoleSource = isValidMaculaRole(a.role) ? 'direct' : (nearestRoleGroup ? 'group' : null);
  const wordRuleInfo = describeMaculaRuleEs(a.rule || '');

  return {
    sourceKind: bookData.sourceKind,
    edition: bookData.edition,
    attribution: bookData.attribution,
    language: bookData.language,
    isHebrew: bookData.isHebrew,
    reference: a.ref || verseData.reference,
    id,
    text: macWord.text || '',
    normalized: a.normalized || a.unicode || macWord.text || '',
    unicode: a.unicode || '',
    lemma: a.lemma || '',
    stronglemma: a.stronglemma || '',
    transliteration: a.transliteration || '',
    strong: a.strong || '',
    strongnumberx: a.strongnumberx || '',
    morph: a.morph || '',
    pos: a.pos || '',
    class: a.class || '',
    classEs: formatMaculaClassEs(a.class || a.pos),
    classDescEs: formatMaculaClassDescEs(a.class || a.pos),
    type: a.type || '',
    typeEs: formatMaculaTypeEs(a.type),
    case: a.case || '',
    caseEs: formatMaculaFeatureEs('case', a.case),
    gender: a.gender || '',
    genderEs: formatMaculaFeatureEs('gender', a.gender),
    number: a.number || '',
    numberEs: formatMaculaFeatureEs('number', a.number),
    person: a.person || '',
    personEs: formatMaculaFeatureEs('person', a.person),
    tense: a.tense || '',
    tenseEs: formatMaculaFeatureEs('tense', a.tense),
    voice: a.voice || '',
    voiceEs: formatMaculaFeatureEs('voice', a.voice),
    mood: a.mood || '',
    moodEs: formatMaculaFeatureEs('mood', a.mood),
    state: a.state || '',
    stateEs: formatMaculaFeatureEs('state', a.state),
    stem: a.stem || '',
    stemEs: formatMaculaFeatureEs('stem', a.stem),
    degree: a.degree || '',
    degreeEs: formatMaculaFeatureEs('degree', a.degree),
    role: isValidMaculaRole(a.role) ? a.role : '',
    roleEs: formatMaculaRoleEs(a.role),
    effectiveRole,
    effectiveRoleEs: formatMaculaRoleEs(effectiveRole),
    effectiveRoleDescEs: formatMaculaRoleDescEs(effectiveRole),
    effectiveRoleSource,
    louwNida: a.ln || '',
    domain: a.domain || '',
    sdbh: a.sdbh || '',
    lexdomain: a.lexdomain || '',
    coredomain: a.coredomain || '',
    sensenumber: a.sensenumber || '',
    greekParallel: a.greek || '',
    greekStrongParallel: a.greekstrong || '',
    frame: a.frame || '',
    frameEntries: parseFrameEntries(a.frame, verseData, bookData, ilByMaculaId),
    subjRef: a.subjref || '',
    subjTargets: resolveIdList(a.subjref, verseData, bookData, ilByMaculaId),
    referent: a.referent || '',
    referentTargets: resolveIdList(a.referent, verseData, bookData, ilByMaculaId),
    participantRef: a.participantref || '',
    participantTargets: resolveIdList(a.participantref, verseData, bookData, ilByMaculaId),
    junction: a.junction || '',
    junctionEs: formatMaculaFeatureEs('junction', a.junction),
    discontinuous: a.discontinuous === 'true',
    rule: a.rule || '',
    ruleLabelEs: wordRuleInfo.label,
    ruleExplainEs: wordRuleInfo.explanation,
    gloss: a.gloss || a.english || a.englishgloss || '',
    syntaxPath,
    // Backward compatibility properties for existing code paths
    normalizedWord: a.normalized || macWord.text || '',
    subjRefRaw: a.subjref || ''
  };
}

function alignWordsToVerseData(verseData, bookData, words) {
  const macWords = verseData?.words || [];
  const matchedPairs = [];
  const ilByMaculaId = new Map();
  let exactMatches = 0;
  let cursor = 0;

  if (words && words.length && macWords.length) {
    for (const word of words) {
      const wNorm = normalizeTokenForMatch(word.greekForm, bookData.isHebrew);
      if (!wNorm) continue;

      let matchedIdx = -1;
      let isExact = false;
      const limit = Math.min(macWords.length, cursor + 6);
      for (let i = cursor; i < limit; i++) {
        const candidateText = macWords[i].text || '';
        if (!candidateText) continue; // skip implicit empty-text morphemes in surface matching
        const mNorm = normalizeTokenForMatch(candidateText, bookData.isHebrew);
        if (mNorm === wNorm) {
          matchedIdx = i;
          isExact = true;
          break;
        }
      }
      // Fallback: check slightly wider window for Hebrew maqaf variations
      if (matchedIdx < 0 && bookData.isHebrew) {
        const wideLimit = Math.min(macWords.length, cursor + 10);
        for (let i = cursor; i < wideLimit; i++) {
          const candidateText = macWords[i].text || '';
          if (!candidateText) continue;
          const mNorm = normalizeTokenForMatch(candidateText, true);
          if (mNorm && (mNorm.includes(wNorm) || wNorm.includes(mNorm))) {
            matchedIdx = i;
            break;
          }
        }
      }

      if (matchedIdx >= 0) {
        const mw = macWords[matchedIdx];
        const mid = mw?.attributes?.id || '';
        if (mid) {
          ilByMaculaId.set(mid, word);
          if (mid.startsWith('o')) ilByMaculaId.set(mid.slice(1), word);
        }
        matchedPairs.push([word.id, mw]);
        if (isExact) exactMatches++;
        cursor = matchedIdx + 1;
      }
    }
  }
  return { matchedPairs, ilByMaculaId, exactMatches };
}

function getVersificationCandidateKeys(bookData, chapterKey, verseKey) {
  const ch = parseInt(chapterKey, 10);
  const vs = parseInt(verseKey, 10);
  if (!Number.isFinite(ch) || !Number.isFinite(vs) || !bookData?.verses) return [];

  const directKey = `${ch}:${vs}`;
  const out = [];
  const seen = new Set([directKey]);
  const pushIfExists = (key) => {
    if (!seen.has(key) && bookData.verses.has(key)) {
      seen.add(key);
      out.push(key);
    }
  };

  // Same-chapter offsets (covers Psalms superscriptions, Exodus, Numbers, Job, etc.)
  for (const delta of [1, -1, 2, -2, 3, -3]) {
    if (vs + delta >= 1) pushIfExists(`${ch}:${vs + delta}`);
  }

  // Cross-chapter boundary offsets (e.g. Mal 4:5 -> 3:23, Joel 2:28 -> 3:1, Dan 4:1 -> 3:31)
  const prevCh = ch - 1;
  const nextCh = ch + 1;
  for (const k of bookData.verses.keys()) {
    const [kc, kv] = k.split(':').map((n) => parseInt(n, 10));
    if (kc === prevCh || (kc === nextCh && kv <= 6)) {
      if (kc === prevCh) {
        // Keep only late verses of previous chapter after sorting below
        out.push(k);
      } else {
        pushIfExists(k);
      }
    }
  }

  // Filter previous-chapter entries to the last 10 verses so scan stays instant
  const prevMax = out
    .filter((k) => parseInt(k.split(':')[0], 10) === prevCh)
    .reduce((m, k) => Math.max(m, parseInt(k.split(':')[1], 10)), 0);

  return [...new Set(out)].filter((k) => {
    const [kc, kv] = k.split(':').map((n) => parseInt(n, 10));
    if (kc === prevCh) return kv >= Math.max(1, prevMax - 9);
    return true;
  });
}

export function matchMaculaVerse(bookData, chapterKey, verseKey, words) {
  const chNum = parseInt(chapterKey, 10);
  const vsNum = parseInt(verseKey, 10);
  const directCv = `${chNum || chapterKey}:${vsNum || verseKey}`;
  let verseData = bookData?.verses?.get(directCv) || bookData?.verses?.get(`${chapterKey}:${verseKey}`) || null;
  let chosenCv = verseData ? directCv : null;

  const totalWords = (words || []).filter((w) => normalizeTokenForMatch(w.greekForm, bookData?.isHebrew)).length;
  let bestAlign = verseData ? alignWordsToVerseData(verseData, bookData, words) : { matchedPairs: [], ilByMaculaId: new Map(), exactMatches: 0 };

  // When Hebrew WLC direct verse is missing or poorly aligned, check neighboring Masoretic verses by real token overlap
  const needsFallback = bookData?.isHebrew && totalWords >= 3 && (
    !verseData || (bestAlign.exactMatches / totalWords) < 0.55
  );

  if (needsFallback) {
    const wordNormSet = new Set(
      (words || [])
        .map((w) => normalizeTokenForMatch(w.greekForm, true))
        .filter((s) => s && s.length >= 2)
    );
    const candidates = getVersificationCandidateKeys(bookData, chapterKey, verseKey)
      .map((k) => {
        const cv = bookData.verses.get(k);
        let hits = 0;
        for (const mw of cv?.words || []) {
          const mn = normalizeTokenForMatch(mw.text || '', true);
          if (mn && mn.length >= 2 && wordNormSet.has(mn)) hits++;
        }
        return { key: k, data: cv, hits };
      })
      .filter((c) => c.hits >= 2)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 4);

    for (const cand of candidates) {
      const trial = alignWordsToVerseData(cand.data, bookData, words);
      const trialRatio = trial.exactMatches / totalWords;
      const betterCount = trial.exactMatches > bestAlign.exactMatches + 1;
      const muchBetterFromMissing = !verseData && trial.exactMatches >= 2;
      if ((trialRatio >= 0.55 && betterCount) || muchBetterFromMissing) {
        verseData = cand.data;
        chosenCv = cand.key;
        bestAlign = trial;
      }
    }
  }

  const wordMap = new Map();
  if (!verseData || !verseData.words?.length) {
    return { wordMap, verseSummary: null };
  }

  for (const [wordId, mw] of bestAlign.matchedPairs) {
    wordMap.set(wordId, enrichWordRecord(mw, verseData, bookData, bestAlign.ilByMaculaId));
  }

  const verseSummary = buildVerseMaculaSyntaxSummary(verseData, bookData, bestAlign.ilByMaculaId);
  if (verseSummary && chosenCv && chosenCv !== directCv) {
    verseSummary.masoreticRef = chosenCv;
    verseSummary.versificationNote = `En la numeración hebrea masorética (WLC), este versículo corresponde a ${chosenCv}.`;
  }
  return { wordMap, verseSummary };
}

function collectGroupTokens(node) {
  if (!node) return [];
  if (node.type === 'word') {
    return node.text ? [node.text] : [];
  }
  const out = [];
  for (const child of node.children || []) {
    out.push(...collectGroupTokens(child));
  }
  return out;
}

function collectGroupLeafIds(node) {
  if (!node) return [];
  if (node.type === 'word') {
    return node.attributes?.id ? [node.attributes.id] : [];
  }
  const out = [];
  for (const child of node.children || []) {
    out.push(...collectGroupLeafIds(child));
  }
  return out;
}

export function buildVerseMaculaSyntaxSummary(verseData, bookData, ilByMaculaId = null) {
  if (!verseData) return null;

  const roleBuckets = {
    v: [],
    vc: [],
    s: [],
    p: [],
    o: [],
    o2: [],
    io: [],
    adv: [],
    pp: []
  };
  const posCounts = {};
  const posDescriptions = {};

  for (const w of verseData.words) {
    const a = w.attributes || {};
    const cls = a.class || a.pos || 'other';
    const clsEs = formatMaculaClassEs(cls);
    posCounts[clsEs] = (posCounts[clsEs] || 0) + 1;
    if (!posDescriptions[clsEs]) {
      posDescriptions[clsEs] = formatMaculaClassDescEs(cls);
    }

    if (isValidMaculaRole(a.role) && roleBuckets[a.role]) {
      const il = buildPhraseInterlinear(a.id ? [a.id] : [], verseData, ilByMaculaId, 4);
      roleBuckets[a.role].push({
        id: a.id || '',
        text: w.text || '',
        lemma: a.lemma || '',
        ref: a.ref || '',
        role: a.role,
        roleEs: formatMaculaRoleEs(a.role),
        isGroup: false,
        tokens: il.tokens,
        translit: il.translitSummary,
        glossEs: il.glossSummary
      });
    }
  }

  // Deduplicate single-child multi-verse wrapper ancestors so fragments like Tito 2:13
  // show the real verse clause & real object instead of repeating the whole verse 6 times.
  const wrappedRoles = [];
  const clauses = [];
  const seenClauseSpans = new Set();

  const walkRoles = (node, depth = 0, isInsideRealBranch = false) => {
    if (!node || node.type !== 'group') return;
    const a = node.attributes || {};
    const kids = node.children || [];
    const tokens = collectGroupTokens(node);
    const phrase = tokens.join(' ').trim();
    const leafIds = collectGroupLeafIds(node);
    const spanKey = leafIds.join('|');
    const rule = a.rule || a.Rule || '';

    // Single-child group wrapping the exact same span as its child (common when a sentence spans verses)
    const isSingleChildWrapper =
      kids.length === 1 &&
      kids[0]?.type === 'group' &&
      !a.junction;

    if (isSingleChildWrapper) {
      if (!isInsideRealBranch && isValidMaculaRole(a.role)) {
        wrappedRoles.push(formatMaculaRoleEs(a.role).toLowerCase());
      }
      walkRoles(kids[0], depth, isInsideRealBranch);
      return;
    }

    // Collect meaningful phrase/clause role annotations (skip wrappers, whole-verse clause repeats, & duplicates)
    const isWholeVerseClause = a.class === 'cl' && tokens.length >= verseData.words.length && depth <= 1;
    if (isValidMaculaRole(a.role) && roleBuckets[a.role] && depth <= 5 && phrase && !isWholeVerseClause) {
      const exists = roleBuckets[a.role].some((item) => item.text === phrase);
      if (!exists) {
        const il = buildPhraseInterlinear(leafIds, verseData, ilByMaculaId, 24);
        roleBuckets[a.role].push({
          id: a.nodeId || '',
          text: phrase,
          lemma: '',
          ref: '',
          role: a.role,
          roleEs: formatMaculaRoleEs(a.role),
          isGroup: true,
          rule,
          tokens: il.tokens,
          truncated: il.truncated,
          translit: il.translitSummary,
          glossEs: il.glossSummary
        });
      }
    }

    // Collect unique meaningful clause nodes (deduplicated by exact word span!)
    if (a.class === 'cl' && phrase && spanKey && !seenClauseSpans.has(spanKey)) {
      seenClauseSpans.add(spanKey);
      const ruleInfo = describeMaculaRuleEs(rule);
      const ct = a.clauseType || a.clausetype || '';
      const ctEs = formatMaculaFeatureEs('clauseType', ct);
      const roleValid = isValidMaculaRole(a.role) ? a.role : '';
      const il = buildPhraseInterlinear(leafIds, verseData, ilByMaculaId, 28);

      // Build aligned direct constituent blocks (Sujeto / Verbo copulativo / Predicado nominal / Objeto / etc.)
      const constituents = [];
      let childClauseCount = 0;
      let roleChildCount = 0;
      for (const kid of kids) {
        if (!kid) continue;
        // Unwrap single-child unlabeled glue wrappers around a child if present
        let effKid = kid;
        while (effKid.type === 'group' && (effKid.children || []).length === 1 && effKid.children[0]?.type === 'group' && !effKid.attributes?.role) {
          effKid = effKid.children[0];
        }
        const ka = effKid.attributes || {};
        const kLeafIds = collectGroupLeafIds(effKid);
        if (!kLeafIds.length) continue;
        const kIl = buildPhraseInterlinear(kLeafIds, verseData, ilByMaculaId, 24);
        const kText = collectGroupTokens(effKid).join(' ').trim();
        if (!kText && !kIl.glossSummary) continue;

        const kRoleValid = isValidMaculaRole(ka.role) ? ka.role : '';
        if (kRoleValid) roleChildCount++;
        if (ka.class === 'cl') childClauseCount++;
        const kCls = String(ka.class || ka.pos || '').toLowerCase();
        const isConn = !kRoleValid && ['cj', 'conj', 'cjp', 'ptcl', 'part', 'ij', 'ijp', 'intj'].includes(kCls);
        const kRoleEs = kRoleValid
          ? formatMaculaRoleEs(kRoleValid)
          : isConn
          ? formatMaculaClassEs(kCls)
          : (kCls === 'cl' ? 'Cláusula' : formatMaculaClassEs(kCls) || 'Elemento');

        constituents.push({
          role: kRoleValid || (isConn ? 'conn' : 'other'),
          roleEs: kRoleEs,
          isConnector: isConn,
          isClause: kCls === 'cl',
          text: kText,
          translit: kIl.translitSummary,
          glossEs: kIl.glossSummary,
          truncated: kIl.truncated,
          wordCount: kLeafIds.length
        });
      }

      const isContainerOnly = roleChildCount === 0 && (
        childClauseCount >= 2 ||
        /^Conj\d+CL$|^CLaCL$|^ClaCL$|^CLandCL/i.test(rule)
      );

      clauses.push({
        clauseType: ct,
        clauseTypeEs: ctEs,
        rule,
        ruleLabelEs: ruleInfo.label,
        ruleExplainEs: ruleInfo.explanation,
        role: roleValid,
        roleEs: formatMaculaRoleEs(roleValid),
        roleExplainEs: formatMaculaRoleDescEs(roleValid),
        predication: a.predication || '',
        predicationEs: formatMaculaFeatureEs('predication', a.predication),
        junction: a.junction || '',
        junctionEs: formatMaculaFeatureEs('junction', a.junction),
        wordCount: tokens.length,
        depth,
        preview: tokens.length > 24 ? `${tokens.slice(0, 24).join(' ')}…` : phrase,
        tokens: il.tokens,
        truncated: il.truncated,
        translit: il.translitSummary,
        glossEs: il.glossSummary,
        hasAlignedConstituents: roleChildCount >= 2 || (roleChildCount >= 1 && constituents.length >= 2),
        isContainerOnly,
        constituents: isContainerOnly ? [] : constituents
      });
    }

    for (const child of kids) {
      walkRoles(child, depth + 1, true);
    }
  };

  let hadTopWrappers = false;
  for (const root of verseData.syntax || []) {
    if (root?.type === 'group' && (root.children || []).length === 1 && root.children[0]?.type === 'group') {
      hadTopWrappers = true;
    }
    walkRoles(root, 0, false);
  }

  let parentContextNote = '';
  if (hadTopWrappers) {
    const uniqueWrapRoles = [...new Set(wrappedRoles.filter(Boolean))];
    parentContextNote = uniqueWrapRoles.length
      ? `Este versículo forma parte de una oración más amplia que abarca varios versículos (en el contexto general aparece encadenado como: ${uniqueWrapRoles.join(', ')}). Abajo se muestra únicamente la estructura propia de este versículo.`
      : 'Este versículo forma parte de una oración más amplia que continúa desde versículos cercanos. Abajo se muestra únicamente la estructura propia de este versículo.';
  }

  return {
    reference: verseData.reference,
    edition: bookData.edition,
    sourceKind: bookData.sourceKind,
    attribution: bookData.attribution,
    language: bookData.language,
    isHebrew: bookData.isHebrew,
    wordCount: verseData.words.length,
    syntaxGroupCount: (verseData.syntax || []).length,
    hasSyntaxTree: (verseData.syntax || []).length > 0,
    parentContextNote,
    posCounts,
    posDescriptions,
    roleBuckets,
    clauses: clauses.slice(0, 12)
  };
}
