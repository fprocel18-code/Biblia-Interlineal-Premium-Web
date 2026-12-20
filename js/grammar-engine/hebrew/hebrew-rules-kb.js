/**
 * Base de reglas explícitas e independientes para HEBREO BÍBLICO.
 * NO importa ni aplica categorías gramaticales griegas.
 */

const INTERNAL_HEB_SOURCE = {
  type: 'INTERNAL',
  note: 'Regla interna de gramática descriptiva del hebreo bíblico; referencia bibliográfica específica pendiente de verificación documental.'
};

export const HEBREW_RULES = [
  {
    id: 'heb_non_destructive_vocalization',
    language: 'hebrew',
    category: 'FONETICA_Y_TEXTO',
    name: 'Preservación no destructiva de niqqud y cantilación',
    description: 'Mantiene intactos vocales masoréticas (niqqud), dagesh, shewa, acentos de cantilación, maqaf y sof pasuq.',
    necessaryConditions: ['Al menos una unidad hebrea con texto Unicode.'],
    linkedLibraryRuleId: 'heb_alfabeto_niqqud_rtl',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    hasRequiredData: (ctx) => ctx.tokens.length > 0,
    evaluate: (ctx) => {
      const vocalized = ctx.tokens.filter((t) => t.features.hasVocalization).length;
      const maqafCount = ctx.tokens.filter((t) => t.features.hasMaqaf).length;
      const cantCount = ctx.tokens.reduce((a, t) => a + t.features.cantillationCount, 0);
      return {
        matched: true,
        wordIds: [],
        conditionsChecked: [
          `Unidades con vocalización (niqqud): ${vocalized}/${ctx.tokens.length}.`,
          `Signos de cantilación (te'amim) preservados: ${cantCount}.`,
          `Unidades con maqaf (־): ${maqafCount}.`
        ],
        conclusion: `Texto hebreo normalizado de forma reversible sin destruir diacríticos ni estructura prosódica masorética.`
      };
    }
  },
  {
    id: 'heb_construct_chain',
    language: 'hebrew',
    category: 'SINTAXIS_NOMINAL',
    name: 'Cadena en estado constructo (סְמִיכוּת)',
    description: 'Identifica uno o varios sustantivos en estado constructo encadenados hasta su término absoluto.',
    necessaryConditions: ['Uno o más sustantivos/adjetivos marcados en estado constructo seguidos de término dependiente.'],
    linkedLibraryRuleId: 'heb_estado_constructo',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    pedagogicalNote: 'La cadena constructa expresa una relación amplia («de») que puede ser posesiva, de origen, atributo, material o parte-todo.',
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.state === 'constructo'),
    evaluate: (ctx) => {
      const chains = [];
      const toks = ctx.tokens;
      for (let i = 0; i < toks.length; i++) {
        if (toks[i].state !== 'constructo') continue;
        const chain = [toks[i]];
        let j = i + 1;
        // Saltar artículo (הַ) si aparece antes del absoluto
        while (j < toks.length && chain.length < 6) {
          const next = toks[j];
          if (next.pos === 'article') {
            chain.push(next);
            j++;
            continue;
          }
          if (next.pos === 'noun' || next.pos === 'adjective' || next.pos === 'numeral') {
            chain.push(next);
            if (next.state === 'constructo') {
              j++;
              continue;
            }
          }
          break;
        }
        if (chain.length >= 2) {
          chains.push(chain);
          i = j; // evitar duplicar la misma cadena
        }
      }
      if (!chains.length) return { matched: false };
      return {
        matched: true,
        wordIds: chains.flat().map((t) => t.id),
        conditionsChecked: [`Se detectaron ${chains.length} cadena(s) constructa(s).`],
        conclusion: 'La cadena constructa enlaza sustantivos sin preposición «de»; su sentido exacto (posesión, origen, cualidad, etc.) admite múltiples matices.',
        data: chains
      };
    }
  },
  {
    id: 'heb_et_direct_object',
    language: 'hebrew',
    category: 'SINTAXIS_VERBAL',
    name: 'Marcador de objeto directo definido (אֵת)',
    description: 'Detecta la partícula אֵת y localiza el sintagma definido que actúa como objeto directo.',
    necessaryConditions: ['Etiqueta DirObjM presente.'],
    linkedLibraryRuleId: 'heb_et_objeto_directo',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.pos === 'dir_obj_marker'),
    evaluate: (ctx) => {
      const pairs = [];
      for (let i = 0; i < ctx.tokens.length; i++) {
        if (ctx.tokens[i].pos !== 'dir_obj_marker') continue;
        const target = ctx.tokens.slice(i + 1, Math.min(ctx.tokens.length, i + 4)).find(
          (t) => t.pos === 'noun' || t.pos === 'pronoun' || t.pos === 'adjective'
        );
        pairs.push({ marker: ctx.tokens[i], target: target || null });
      }
      return {
        matched: true,
        wordIds: pairs.flatMap((p) => [p.marker.id, p.target?.id].filter(Boolean)),
        conditionsChecked: [`Detectados ${pairs.length} marcador(es) DirObjM (אֵת).`],
        conclusion: 'אֵת marca explícitamente un objeto directo definido (no se traduce de forma independiente al español).',
        data: pairs
      };
    }
  },
  {
    id: 'heb_verbal_system_aspect',
    language: 'hebrew',
    category: 'VERBOS',
    name: 'Sistema verbal hebreo (Binyanim y conjugaciones)',
    description: 'Analiza Qatal, Yiqtol, Wayyiqtol, Weqatal, participio e infinitivos junto al binyan sin reducirlos a un tiempo fijo.',
    necessaryConditions: ['Al menos un verbo hebreo identificado.'],
    linkedLibraryRuleId: 'heb_qatal_yiqtol_wayyiqtol',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.pos === 'verb'),
    evaluate: (ctx) => {
      const verbs = ctx.tokens.filter((t) => t.pos === 'verb');
      const wayyiqtols = verbs.filter((v) => v.conjugation === 'wayyiqtol');
      const weqatals = verbs.filter((v) => v.conjugation === 'weqatal');
      return {
        matched: true,
        wordIds: verbs.map((v) => v.id),
        conditionsChecked: [
          `Verbos totales: ${verbs.length}.`,
          `Wayyiqtol (narrativo): ${wayyiqtols.length} | Weqatal (secuencial): ${weqatals.length}.`
        ],
        conclusion: 'Las formas verbales hebreas codifican secuencia narrativa, aspecto, modalidad y voz/intensidad (binyan), no tiempos cronológicos idénticos a los del español.',
        data: verbs
      };
    }
  },
  {
    id: 'heb_cognate_infinitive_absolute',
    language: 'hebrew',
    category: 'CONSTRUCCIONES',
    name: 'Infinitivo absoluto enfático (misma raíz)',
    description: 'Reconoce un infinitivo absoluto acompañado de un verbo finito de la misma raíz para expresar énfasis o certeza.',
    necessaryConditions: ['Presencia de infinitivo absoluto y verbo finito cercano con la misma raíz/lema consonántico.'],
    linkedLibraryRuleId: 'heb_qatal_yiqtol_wayyiqtol',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.conjugation === 'infinitivo absoluto'),
    evaluate: (ctx) => {
      const hits = [];
      for (let i = 0; i < ctx.tokens.length; i++) {
        const inf = ctx.tokens[i];
        if (inf.conjugation !== 'infinitivo absoluto') continue;
        const mate = ctx.tokens.find(
          (v, idx) => idx !== i && Math.abs(idx - i) <= 3 && v.pos === 'verb' && v.conjugation !== 'infinitivo absoluto' &&
            (
              (v.strongsId && v.strongsId !== 'sin dato' && inf.strongsId && v.strongsId === inf.strongsId) ||
              (v.consonantalLemma && inf.consonantalLemma && v.consonantalLemma === inf.consonantalLemma)
            )
        );
        if (mate) hits.push({ inf, verb: mate });
      }
      if (!hits.length) return { matched: false };
      return {
        matched: true,
        wordIds: hits.flatMap((h) => [h.inf.id, h.verb.id]),
        conditionsChecked: ['Adyacencia de infinitivo absoluto + verbo finito de igual lema consonántico.'],
        conclusion: 'Construcción enfática típica del hebreo bíblico («ciertamente / en verdad + acción»).',
        data: hits
      };
    }
  },
  {
    id: 'heb_elohim_agreement',
    language: 'hebrew',
    category: 'CONCORDANCIA',
    name: 'Concordancia del sustantivo plural אֱלֹהִים con verbo singular',
    description: 'Evalúa de forma objetiva la presencia de un sustantivo morfológicamente plural (אֱלֹהִים) junto a un verbo en 3.ª singular.',
    necessaryConditions: ['Sustantivo אֱלֹהִים en plural y verbo finito cercano en 3.ª singular.'],
    linkedLibraryRuleId: 'heb_orden_vso_nominal',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    hasRequiredData: (ctx) => ctx.tokens.some((t) => t.isElohimLikePlural) && ctx.tokens.some((t) => t.pos === 'verb'),
    evaluate: (ctx) => {
      const toks = ctx.tokens;
      const clauses = ctx.clauses || [];
      const elohimCandidates = toks.filter((t, idx) => {
        if (!t.isElohimLikePlural) return false;
        const prev = idx > 0 ? toks[idx - 1] : null;
        if (prev && prev.state === 'constructo') return false;
        return true;
      });
      const vSingAll = toks.filter((t) => t.pos === 'verb' && t.number === 'singular' && t.person === '3');
      if (!elohimCandidates.length || !vSingAll.length) return { matched: false };

      let matchedElohim = [];
      let matchedVerbs = [];
      if (clauses.length) {
        for (const cl of clauses) {
          const clSet = new Set(cl.wordIds);
          const eIn = elohimCandidates.filter((t) => clSet.has(t.id));
          const vIn = vSingAll.filter((t) => clSet.has(t.id));
          if (eIn.length && vIn.length) {
            matchedElohim.push(...eIn);
            matchedVerbs.push(...vIn);
          }
        }
      } else {
        matchedElohim = elohimCandidates;
        matchedVerbs = vSingAll;
      }
      if (!matchedElohim.length || !matchedVerbs.length) return { matched: false };

      return {
        matched: true,
        wordIds: [...matchedElohim, ...matchedVerbs].map((t) => t.id),
        conditionsChecked: ['אֱלֹהִים (morf. plural, no regido en constructo) junto a verbo en 3.ª persona singular dentro de la misma cláusula.'],
        conclusion: 'Discordancia formal de número documentada en hebreo bíblico; el verbo singular orienta a un referente concebido como unidad (plural gramatical/intensivo/de majestad), conservando la observación morfológica.',
        data: { elohim: matchedElohim, vSing: matchedVerbs }
      };
    }
  },
  {
    id: 'heb_clause_order_vso_nominal',
    language: 'hebrew',
    category: 'SINTAXIS_CLAUSAL',
    name: 'Estructura clausal hebrea (VSO / X-VSO / Nominal)',
    description: 'Clasifica si la cláusula sigue orden narrativo VSO, adelanta un elemento (X-VSO) o es nominal (sin verbo finito).',
    necessaryConditions: ['Al menos una palabra en el versículo.'],
    linkedLibraryRuleId: 'heb_orden_vso_nominal',
    bibliographicSource: INTERNAL_HEB_SOURCE,
    hasRequiredData: (ctx) => ctx.tokens.length > 0,
    evaluate: (ctx) => {
      const verbs = ctx.tokens.filter((t) => t.pos === 'verb' && t.conjugation !== 'participio' && t.conjugation !== 'infinitivo constructo' && t.conjugation !== 'infinitivo absoluto');
      if (!verbs.length) {
        return {
          matched: true,
          wordIds: ctx.tokens.map((t) => t.id),
          conditionsChecked: ['Ausencia de verbo finito explícito en el versículo.'],
          conclusion: 'Cláusula nominal (sin verbo «ser/estar» explícito en presente).',
          data: { orderType: 'NOMINAL' }
        };
      }
      const firstContentIdx = ctx.tokens.findIndex((t) => t.pos !== 'conjunction');
      const vIdx = ctx.tokens.indexOf(verbs[0]);
      const isVso = firstContentIdx === vIdx;
      return {
        matched: true,
        wordIds: [verbs[0].id],
        conditionsChecked: [
          `Primer elemento no conjuntivo en posición ${firstContentIdx + 1}.`,
          `Primer verbo finito en posición ${vIdx + 1}.`
        ],
        conclusion: isVso
          ? 'Orden verbal narrativo estándar (VSO: Verbo–Sujeto–Objeto).'
          : 'Orden marcado X–Verbo: hay un constituyente adelantado antes del verbo (escenario, tiempo, tópico o énfasis).',
        data: { orderType: isVso ? 'VSO' : 'X_VSO', firstVerb: verbs[0] }
      };
    }
  }
];
