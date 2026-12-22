/**
 * Base de reglas explícitas e independientes para griego koiné.
 * Cero referencias bibliográficas inventadas: solo fuentes verificadas locales
 * o la marca explícita INTERNAL cuando es regla gramatical descriptiva interna.
 */

const INTERNAL_SOURCE = {
  type: 'INTERNAL',
  note: 'Regla interna de gramática descriptiva del griego koiné; cita bibliográfica específica (autor/página) pendiente de verificación documental.'
};

function hasNearbyArticle(tokens, idx, maxDist = 2) {
  for (let i = idx - 1; i >= Math.max(0, idx - maxDist); i--) {
    const t = tokens[i];
    if (t.pos === 'article') {
      const target = tokens[idx];
      const agrees =
        (!t.case || !target.case || t.case === target.case) &&
        (!t.number || !target.number || t.number === target.number) &&
        (!t.gender || !target.gender || t.gender === target.gender);
      if (agrees) return t;
    }
    if (t.pos === 'verb' || t.pos === 'conjunction') break;
  }
  return null;
}

function hasNearbyPrep(tokens, idx, maxDist = 3) {
  for (let i = idx - 1; i >= Math.max(0, idx - maxDist); i--) {
    const t = tokens[i];
    if (t.pos === 'preposition') return t;
    if (t.pos === 'verb' || t.pos === 'conjunction') break;
  }
  return null;
}

export const GREEK_RULES = [
  {
    id: 'gr_case_morph_vs_function',
    language: 'greek',
    category: 'CASOS',
    name: 'Distinción entre caso morfológico y función sintáctica',
    description: 'Evita identificar automáticamente todo genitivo como posesión o todo dativo como destinatario.',
    necessaryConditions: ['Existencia de al menos un nominal en caso oblicuo (genitivo o dativo).'],
    linkedLibraryRuleId: 'caso_genitivo',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'La terminación del caso delimita el abanico de funciones posibles; la construcción concreta decide cuáles siguen abiertas.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.case === 'genitivo' || t.case === 'dativo'),
    evaluate: (ctx) => {
      const obliques = ctx.tokens.filter((t) => (t.case === 'genitivo' || t.case === 'dativo') && t.pos !== 'article');
      if (!obliques.length) return { matched: false };
      return {
        matched: true,
        wordIds: obliques.map((t) => t.id),
        conditionsChecked: [`Se detectaron ${obliques.length} término(s) en genitivo/dativo.`],
        conclusion: 'Los casos oblicuos requieren evaluar funciones múltiples (posesión, origen, relación, instrumento, locativo, etc.) según el contexto y el régimen preposicional.'
      };
    }
  },
  {
    id: 'gr_anarthrous_copulative_predicate',
    language: 'greek',
    category: 'ARTICULO_Y_DEFINITUD',
    name: 'Predicado nominal anartro preverbal en cláusula copulativa',
    description: 'Evalúa sustantivos/adjetivos nominativos sin artículo situados delante de un verbo copulativo (εἰμί, γίγνομαι).',
    necessaryConditions: [
      'Verbo copulativo presente en la cláusula.',
      'Sustantivo o adjetivo en nominativo sin artículo antes del verbo copulativo.',
      'No confundir ausencia de artículo con indefinición automática.'
    ],
    linkedLibraryRuleId: 'regla_colwell_predicado',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'La posición preverbal y la falta de artículo hacen plausibles múltiples lecturas (cualitativa, definida por contexto o indefinida según discurso).',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.isCopulativeLemma) && ctx.tokens.some((t) => t.case === 'nominativo'),
    evaluate: (ctx) => {
      const matches = [];
      for (let i = 0; i < ctx.tokens.length; i++) {
        const t = ctx.tokens[i];
        if (t.pos !== 'noun' || t.case !== 'nominativo') continue;
        if (hasNearbyArticle(ctx.tokens, i, 2)) continue;
        // Buscar verbo copulativo posterior dentro de la misma cláusula
        const copIdx = ctx.tokens.findIndex((c, idx) => idx > i && idx - i <= 3 && c.isCopulativeLemma);
        if (copIdx < 0) continue;
        const cop = ctx.tokens[copIdx];
        const postArtSubject = ctx.tokens.find((s, idx) => idx > copIdx && idx - copIdx <= 3 && s.case === 'nominativo' && s.pos === 'noun' && hasNearbyArticle(ctx.tokens, idx, 2));
        matches.push({ predicate: t, copulative: cop, subject: postArtSubject || null });
      }
      if (!matches.length) return { matched: false };
      return {
        matched: true,
        wordIds: matches.flatMap((m) => [m.predicate.id, m.copulative.id, m.subject?.id].filter(Boolean)),
        conditionsChecked: [
          'Verbo copulativo localizado tras el nominal.',
          'Nominal en nominativo sin artículo concordante.',
          'Se evita asumir indefinición automática por falta de artículo.'
        ],
        conclusion: `Se identificó ${matches.length} candidato(s) de predicado nominal anartro preverbal; deben mantenerse abiertas las hipótesis cualitativa, definida por contexto e indefinida.`,
        data: matches
      };
    }
  },
  {
    id: 'gr_granville_sharp_strict',
    language: 'greek',
    category: 'CONSTRUCCIONES',
    name: 'Verificación estricta del patrón artículo único + καί (Granville Sharp)',
    description: 'Comprueba todas las condiciones estrictas y las excepciones (nombres propios, plurales, indeterminación de referentes).',
    necessaryConditions: [
      'Un solo artículo seguido de sustantivo/participio + καί + sustantivo/participio sin artículo.',
      'Mismo caso y número singular en ambos términos.',
      'Ninguno de los términos es nombre propio.'
    ],
    linkedLibraryRuleId: 'granville_sharp',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'Si falla una condición (p. ej. plural o nombre propio), la aplicación estricta del patrón debe descartarse con justificación explícita.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.pos === 'article') && ctx.tokens.some((t) => t.normalizedLemma === 'και'),
    evaluate: (ctx) => {
      const candidates = [];
      const tokens = ctx.tokens;
      for (let i = 0; i < tokens.length; i++) {
        const art = tokens[i];
        if (art.pos !== 'article' || !art.case) continue;
        const kaiIdx = tokens.findIndex((t, idx) => idx > i + 1 && idx <= i + 4 && t.normalizedLemma === 'και');
        if (kaiIdx < 0 || kaiIdx + 1 >= tokens.length) continue;
        const term1 = tokens.slice(i + 1, kaiIdx).find((t) => t.pos === 'noun' || t.pos === 'participle' || t.pos === 'adjective');
        const term2 = tokens.slice(kaiIdx + 1, Math.min(tokens.length, kaiIdx + 3)).find((t) => t.pos === 'noun' || t.pos === 'participle' || t.pos === 'adjective' || t.pos === 'article');
        if (!term1 || !term2 || term2.pos === 'article') continue;
        if (term1.case !== art.case || term2.case !== art.case) continue;

        const failures = [];
        if (term1.number !== 'singular' || term2.number !== 'singular') {
          failures.push('Uno o ambos términos están en plural (excepción documentada: el patrón estricto exige singular).');
        }
        if (term1.isProper || term2.isProper) {
          failures.push('Al menos uno de los términos parece nombre propio (excepción: el patrón estricto excluye nombres propios).');
        }
        if (term1.pos === 'adjective' || term2.pos === 'adjective') {
          failures.push('Interviene un adjetivo; conviene confirmar si funciona como sustantivado o atributivo.');
        }

        candidates.push({
          art,
          term1,
          kai: tokens[kaiIdx],
          term2,
          strictValid: failures.length === 0,
          failures
        });
      }
      if (!candidates.length) return { matched: false };
      return {
        matched: true,
        wordIds: candidates.flatMap((c) => [c.art.id, c.term1.id, c.kai.id, c.term2.id]),
        conditionsChecked: [
          'Artículo único antes del primer término.',
          'Concordancia de caso entre artículo y ambos términos unidos por καί.',
          'Revisión de número singular y exclusión de nombres propios.'
        ],
        exceptionsTriggered: candidates.flatMap((c) => c.failures),
        conclusion: candidates.some((c) => c.strictValid)
          ? 'Un sintagma cumple las condiciones formales estrictas de artículo único + καί; se mantienen igualmente abiertas las lecturas referenciales compatibles.'
          : 'Un sintagma se asemeja superficialmente al patrón artículo único + καί, pero incumple condiciones estrictas y queda descartado como aplicación automática.',
        data: candidates
      };
    }
  },
  {
    id: 'gr_genitive_absolute',
    language: 'greek',
    category: 'CONSTRUCCIONES',
    name: 'Genitivo absoluto',
    description: 'Detecta participio + sustantivo/pronombre ambos en genitivo formando una cláusula circunstancial.',
    necessaryConditions: [
      'Participio en genitivo.',
      'Sustantivo o pronombre cercano en genitivo con el que concuerda.',
      'Sin preposición inmediata que rija dicho genitivo.'
    ],
    linkedLibraryRuleId: 'genitivo_absoluto',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'Si el sujeto del genitivo absoluto reaparece como argumento de la cláusula principal, se registra como excepción/observación.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.pos === 'participle' && t.case === 'genitivo'),
    evaluate: (ctx) => {
      const tokens = ctx.tokens;
      const found = [];
      for (let i = 0; i < tokens.length; i++) {
        const pt = tokens[i];
        if (pt.pos !== 'participle' || pt.case !== 'genitivo') continue;
        if (hasNearbyPrep(tokens, i, 2)) continue;
        const head = tokens.find(
          (t, idx) => idx !== i && Math.abs(idx - i) <= 3 && t.case === 'genitivo' &&
            (t.pos === 'noun' || t.pos === 'pronoun') && !hasNearbyPrep(tokens, idx, 2)
        );
        if (!head) continue;
        const numberMatch = !pt.number || !head.number || pt.number === head.number;
        const genderMatch = !pt.gender || !head.gender || pt.gender === head.gender;
        found.push({ participle: pt, subject: head, fullAgreement: numberMatch && genderMatch });
      }
      if (!found.length) return { matched: false };
      return {
        matched: true,
        wordIds: found.flatMap((f) => [f.participle.id, f.subject.id]),
        conditionsChecked: [
          'Participio en genitivo sin preposición rectora.',
          'Nominal/pronombre en genitivo próximo.',
          'Comprobación de concordancia de número y género.'
        ],
        conclusion: `Se identificó ${found.length} candidato(s) de genitivo absoluto; su valor circunstancial (temporal, causal, concesivo) debe presentarse como alternativas.`,
        data: found
      };
    }
  },
  {
    id: 'gr_articular_infinitive',
    language: 'greek',
    category: 'CONSTRUCCIONES',
    name: 'Infinitivo articular (con o sin preposición)',
    description: 'Reconoce artículo neutro + infinitivo (p. ej. ἐν τῷ, εἰς τό, διὰ τό, πρὸ τοῦ).',
    necessaryConditions: ['Infinitivo precedido por artículo neutro (y opcionalmente preposición).'],
    linkedLibraryRuleId: 'infinitivo_articular_tiempo',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'La preposición fija el tipo de relación subordinada: tiempo, propósito o causa.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.pos === 'infinitive'),
    evaluate: (ctx) => {
      const tokens = ctx.tokens;
      const found = [];
      for (let i = 0; i < tokens.length; i++) {
        const inf = tokens[i];
        if (inf.pos !== 'infinitive') continue;
        const art = tokens.slice(Math.max(0, i - 3), i).reverse().find((t) => t.pos === 'article' && t.gender === 'neutro');
        if (!art) continue;
        const artIdx = tokens.indexOf(art);
        const prep = tokens.slice(Math.max(0, artIdx - 2), artIdx).reverse().find((t) => t.pos === 'preposition') || null;
        found.push({ inf, art, prep });
      }
      if (!found.length) return { matched: false };
      return {
        matched: true,
        wordIds: found.flatMap((f) => [f.prep?.id, f.art.id, f.inf.id].filter(Boolean)),
        conditionsChecked: ['Artículo neutro localizado antes de infinitivo.'],
        conclusion: 'Construcción de infinitivo articular que sustantiva la acción verbal o introduce una cláusula subordinada.',
        data: found
      };
    }
  },
  {
    id: 'gr_periphrastic',
    language: 'greek',
    category: 'CONSTRUCCIONES',
    name: 'Construcción perifrástica (εἰμί + participio)',
    description: 'Evalúa formas de εἰμί combinadas con un participio en nominativo.',
    necessaryConditions: ['Forma de εἰμί presente.', 'Participio en nominativo (sin artículo) cercano.'],
    linkedLibraryRuleId: 'construccion_perifrastica',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'No todo εἰμί + participio es perifrástico: también puede ser cópula + participio predicativo/sustantivado.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.isCopulativeLemma) && ctx.tokens.some((t) => t.pos === 'participle'),
    evaluate: (ctx) => {
      const tokens = ctx.tokens;
      const found = [];
      for (let i = 0; i < tokens.length; i++) {
        const v = tokens[i];
        if (!['ειμι', 'εἰμί'].includes(v.normalizedLemma) && !['ειμι', 'ην', 'εστιν', 'εστι', 'εισιν', 'εσται'].includes(v.normalized)) continue;
        const pt = tokens.find(
          (p, idx) => idx !== i && Math.abs(idx - i) <= 4 && p.pos === 'participle' && p.case === 'nominativo'
        );
        if (!pt) continue;
        const ptArt = hasNearbyArticle(tokens, tokens.indexOf(pt), 2);
        found.push({ cop: v, participle: pt, hasArticle: Boolean(ptArt) });
      }
      if (!found.length) return { matched: false };
      return {
        matched: true,
        wordIds: found.flatMap((f) => [f.cop.id, f.participle.id]),
        conditionsChecked: ['Forma de εἰμί cercana a un participio en nominativo.'],
        exceptionsTriggered: found.filter((f) => f.hasArticle).map(() => 'El participio lleva artículo: es más compatible con predicado sustantivado que con perífrasis pura.'),
        conclusion: 'Posible construcción perifrástica; se conserva también la alternativa de cópula + participio atributivo/predicativo.',
        data: found
      };
    }
  },
  {
    id: 'gr_verbal_aspect_vs_time',
    language: 'greek',
    category: 'VERBOS',
    name: 'Distinción entre aspecto verbal y tiempo cronológico',
    description: 'Evita reducir automáticamente el tiempo morfológico griego (aoristo, presente, perfecto) a tiempo cronológico.',
    necessaryConditions: ['Al menos un verbo, participio o infinitivo con tiempo morfológico identificado.'],
    linkedLibraryRuleId: 'aspecto_verbal_intro',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'Fuera del modo indicativo, el tiempo griego expresa principalmente aspecto (imperfectivo, perfectivo, estativo), no cronología absoluta.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => Boolean(t.tense)),
    evaluate: (ctx) => {
      const nonInd = ctx.tokens.filter((t) => t.tense && t.mood && t.mood !== 'indicativo');
      const ind = ctx.tokens.filter((t) => t.tense && t.mood === 'indicativo');
      if (!nonInd.length && !ind.length) return { matched: false };
      return {
        matched: true,
        wordIds: [...nonInd, ...ind].map((t) => t.id),
        conditionsChecked: [
          `Verbos/formas en indicativo: ${ind.length}.`,
          `Formas fuera de indicativo (subj./imp./opt./part./inf.): ${nonInd.length}.`
        ],
        conclusion: nonInd.length
          ? 'Existen formas no indicativas donde el tiempo morfológico expresa aspecto (no tiempo cronológico absoluto).'
          : 'En modo indicativo interactúan aspecto y referencia temporal según el contexto discursivo.'
      };
    }
  },
  {
    id: 'gr_double_negation',
    language: 'greek',
    category: 'PARTICULAS_Y_NEGACION',
    name: 'Doble negación enfática (οὐ μή)',
    description: 'Reconoce la secuencia οὐ μή como negación reforzada en griego.',
    necessaryConditions: ['Secuencia inmediata o casi inmediata de οὐ seguida de μή.'],
    linkedLibraryRuleId: 'adverbios_negaciones',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'En griego koiné οὐ μή refuerza la negación («de ningún modo»), en lugar de anularla.',
    hasRequiredData: (ctx) => ctx.tokens.length >= 2,
    evaluate: (ctx) => {
      const found = [];
      for (let i = 0; i + 1 < ctx.tokens.length; i++) {
        if (['ου', 'ουκ', 'ουχ'].includes(ctx.tokens[i].normalized) && ['μη'].includes(ctx.tokens[i + 1].normalized)) {
          found.push([ctx.tokens[i], ctx.tokens[i + 1]]);
        }
      }
      if (!found.length) return { matched: false };
      return {
        matched: true,
        wordIds: found.flat().map((t) => t.id),
        conditionsChecked: ['Adyacencia de οὐ + μή confirmada.'],
        conclusion: 'Doble negación enfática (οὐ μή): niega de forma categórica, no afirmativa.'
      };
    }
  },
  {
    id: 'gr_neuter_plural_singular_verb',
    language: 'greek',
    category: 'CONCORDANCIA',
    name: 'Concordancia ad sensum (neutro plural + verbo singular)',
    description: 'Reconoce sujetos en neutro plural que se construyen con verbo en 3.ª persona singular.',
    necessaryConditions: ['Sujeto/nominativo neutro plural y verbo finito en 3.ª singular.'],
    linkedLibraryRuleId: 'estilo_indirecto_concordancia',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'En griego los plurales neutros suelen concebirse como un conjunto y por eso llevan verbo en singular.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.case === 'nominativo' && t.gender === 'neutro' && t.number === 'plural') &&
      ctx.tokens.some((t) => t.isFiniteVerb && t.person === '3' && t.number === 'singular'),
    evaluate: (ctx) => {
      const np = ctx.tokens.filter((t) => t.case === 'nominativo' && t.gender === 'neutro' && t.number === 'plural' && t.pos !== 'article');
      const v3s = ctx.tokens.filter((t) => t.isFiniteVerb && t.person === '3' && t.number === 'singular');
      if (!np.length || !v3s.length) return { matched: false };
      return {
        matched: true,
        wordIds: [...np, ...v3s].map((t) => t.id),
        conditionsChecked: ['Presencia simultánea de nominativo neutro plural y verbo 3.ª singular.'],
        conclusion: 'Posible concordancia clásica neutro plural + verbo singular (no es un error gramatical).'
      };
    }
  },
  {
    id: 'gr_postpositive_particles',
    language: 'greek',
    category: 'DISCURSO',
    name: 'Partículas pospositivas (δέ, γάρ, οὖν, μέν)',
    description: 'Identifica conectores discursivos que ocupan la 2.ª posición griega pero abren la cláusula en español.',
    necessaryConditions: ['Presencia de δέ, γάρ, οὖν o μέν.'],
    linkedLibraryRuleId: 'particulas_pospositivas',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'El valor exacto (contrastivo vs continuativo para δέ) depende del discurso.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => ['δε', 'γαρ', 'ουν', 'μεν'].includes(t.normalizedLemma)),
    evaluate: (ctx) => {
      const hits = ctx.tokens.filter((t) => ['δε', 'γαρ', 'ουν', 'μεν'].includes(t.normalizedLemma));
      return {
        matched: true,
        wordIds: hits.map((t) => t.id),
        conditionsChecked: [`Detectadas ${hits.length} partícula(s) pospositiva(s).`],
        conclusion: 'Las partículas pospositivas enlazan la cláusula con el contexto previo y suelen reordenarse al inicio en la traducción al español.'
      };
    }
  },
  {
    id: 'gr_correlative_conjunctions',
    language: 'greek',
    category: 'COORDINACION',
    name: 'Conjunciones correlativas (τε…καί, μέν…δέ, οὔτε…οὔτε)',
    description: 'Identifica coordinaciones correlativas estrechas para evitar segmentar erróneamente καί o δέ como inicio de nueva cláusula independiente.',
    necessaryConditions: ['Presencia de un par correlativo dentro de la misma ventana sintáctica.'],
    linkedLibraryRuleId: 'particulas_pospositivas',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'En τε…καί, ambos elementos coordinan constituyentes dentro de un solo bloque sintáctico (p. ej. un sujeto compuesto o una pareja de conceptos).',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => ['τε', 'μεν', 'ουτε', 'μητε', 'ειτε'].includes(t.normalizedLemma)),
    evaluate: (ctx) => {
      const tokens = ctx.tokens;
      const pairs = [];
      const used = new Set();
      for (let i = 0; i < tokens.length; i++) {
        if (used.has(i)) continue;
        const k = tokens[i].normalizedLemma;
        if (k === 'τε') {
          const j = tokens.findIndex((n, idx) => idx > i && idx - i <= 8 && n.normalizedLemma === 'και');
          if (j > i) {
            used.add(i); used.add(j);
            pairs.push({ type: 'TE_KAI', first: tokens[i], second: tokens[j] });
          }
        } else if (k === 'μεν') {
          const j = tokens.findIndex((n, idx) => idx > i && idx - i <= 14 && n.normalizedLemma === 'δε');
          if (j > i) {
            used.add(i); used.add(j);
            pairs.push({ type: 'MEN_DE', first: tokens[i], second: tokens[j] });
          }
        } else if (['ουτε', 'μητε', 'ειτε'].includes(k)) {
          const j = tokens.findIndex((n, idx) => idx > i && idx - i <= 10 && n.normalizedLemma === k);
          if (j > i) {
            used.add(i); used.add(j);
            pairs.push({ type: k.toUpperCase(), first: tokens[i], second: tokens[j] });
          }
        }
      }
      if (!pairs.length) return { matched: false };
      return {
        matched: true,
        wordIds: pairs.flatMap((p) => [p.first.id, p.second.id]),
        conditionsChecked: pairs.map((p) => `Par correlativo detectado: «${p.first.original}» … «${p.second.original}» (${p.type}).`),
        conclusion: `Se identificaron ${pairs.length} construcción(es) correlativa(s); las conjunciones emparejadas coordinan elementos estrechamente vinculados y no implican ruptura clausal automática.`,
        data: pairs
      };
    }
  },
  {
    id: 'gr_dative_functions',
    language: 'greek',
    category: 'CASOS',
    name: 'Evaluación funcional del dativo sin preposición',
    description: 'Evalúa alternativas legítimas para un dativo libre (instrumental/medio, locativo/esfera, objeto indirecto o modo/causa).',
    necessaryConditions: ['Sustantivo o adjetivo sustantivado en caso dativo sin preposición rectora inmediata.'],
    linkedLibraryRuleId: 'caso_dativo',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'Un dativo sin preposición nunca debe reducirse automáticamente a «a/para»; con nombres inanimados u obras/instrumentos suele ser instrumental o locativo.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.case === 'dativo' && t.pos !== 'article'),
    evaluate: (ctx) => {
      const tokens = ctx.tokens;
      const found = [];
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.case !== 'dativo' || (t.pos !== 'noun' && t.pos !== 'pronoun' && t.pos !== 'participle')) continue;
        if (hasNearbyPrep(tokens, i, 3)) continue;
        found.push(t);
      }
      if (!found.length) return { matched: false };
      return {
        matched: true,
        wordIds: found.map((t) => t.id),
        conditionsChecked: [`Detectados ${found.length} término(s) en dativo sin preposición rectora.`],
        conclusion: 'Dativo libre: deben evaluarse funciones instrumentales/medio, locativas/esfera, objeto indirecto y modo/causa según el lema y el verbo.',
        data: found
      };
    }
  },
  {
    id: 'gr_participle_functions',
    language: 'greek',
    category: 'VERBOS',
    name: 'Evaluación multifuncional de participios griegos',
    description: 'Evalúa si un participio opera como atributivo, sustantivado, circunstancial (temporal/causal/instrumental/concesivo) o suplementario.',
    necessaryConditions: ['Al menos un participio presente en el versículo.'],
    linkedLibraryRuleId: 'participio_circunstancial',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'La función participial se evalúa combinando concordancia, artículo, verbo principal, aspecto y contexto mediante PART(H) = aA + bV + cT + dF + eC.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.pos === 'participle'),
    evaluate: (ctx) => {
      const tokens = ctx.tokens;
      const items = [];
      for (let i = 0; i < tokens.length; i++) {
        const pt = tokens[i];
        if (pt.pos !== 'participle') continue;
        const art = hasNearbyArticle(tokens, i, 2);
        const headNoun = tokens.slice(Math.max(0, i - 8), i).reverse().find(
          (n) => (n.pos === 'noun' || n.pos === 'adjective' || n.pos === 'pronoun') &&
            n.case && pt.case && n.case === pt.case &&
            (!n.number || !pt.number || n.number === pt.number) &&
            (!n.gender || !pt.gender || n.gender === pt.gender)
        ) || null;
        items.push({ participle: pt, hasArticle: Boolean(art), headNoun });
      }
      if (!items.length) return { matched: false };
      return {
        matched: true,
        wordIds: items.map((x) => x.participle.id),
        conditionsChecked: [`Evaluados ${items.length} participio(s) griegos.`],
        conclusion: 'Cada participio se evalúa por concordancia, relación verbal, aspecto, artículo y contexto sin depender de una sola señal aislada.',
        data: items
      };
    }
  },
  {
    id: 'gr_voice_mp_syncretism',
    language: 'greek',
    category: 'VERBOS',
    name: 'Sincretismo morfológico medio/pasivo (independiente del corpus)',
    description: 'Reconoce que en presente, imperfecto, perfecto y pluscuamperfecto las terminaciones media y pasiva son formalmente idénticas aunque el corpus elija una sola etiqueta.',
    necessaryConditions: ['Verbo, participio o infinitivo con sincretismo medio/pasivo real.'],
    linkedLibraryRuleId: 'voces_griegas',
    bibliographicSource: INTERNAL_SOURCE,
    pedagogicalNote: 'La etiqueta del corpus (p. ej. pasiva) es una decisión interpretativa/editorial; la morfología por sí sola conserva abiertas las lecturas media y pasiva.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.isVoiceAmbiguous || t.hasVoiceSyncretism),
    evaluate: (ctx) => {
      const hits = ctx.tokens.filter((t) => t.isVoiceAmbiguous || t.hasVoiceSyncretism);
      if (!hits.length) return { matched: false };
      return {
        matched: true,
        wordIds: hits.map((t) => t.id),
        conditionsChecked: hits.map((t) => `«${t.original}» (${t.morphCode}): forma en ${t.tense} con sincretismo M/P (etiqueta corpus: ${t.corpusAnnotatedVoice || t.voice}).`),
        conclusion: `Se identificaron ${hits.length} forma(s) con sincretismo morfológico medio/pasivo; la etiqueta del corpus no debe presentarse como prueba formal exclusiva de una sola voz.`,
        data: hits
      };
    }
  }
];
