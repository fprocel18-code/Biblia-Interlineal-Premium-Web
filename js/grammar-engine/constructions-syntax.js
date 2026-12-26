/**
 * Motores C, D y E:
 * - Motor C: Explorador sintáctico interactivo (reutiliza directamente árboles MACULA).
 * - Motor D: Construcciones gramaticales griegas y hebreas (9 dimensiones académicas).
 * - Motor E: Análisis semántico contextual (separa significado léxico y contextual).
 */
import { EVIDENCE_TYPES, createEvidenceRecord } from './evidence.js';
import { formatStrongEntrySpanish } from '../strongs-repo.js';

function normGr(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}]/gu, '');
}

function getWordCase(w, m) {
  const raw = String(m?.caseEs || w?.morphAnalysisEs || '').toLowerCase();
  if (raw.includes('nominativ')) return 'nom';
  if (raw.includes('genitiv')) return 'gen';
  if (raw.includes('dativ')) return 'dat';
  if (raw.includes('acusativ')) return 'acc';
  if (raw.includes('vocativ')) return 'voc';
  return '';
}

function getWordPos(w, m) {
  const raw = String(m?.classEs || w?.morphAnalysisEs || '').toLowerCase();
  if (raw.includes('artículo') || raw.includes('determinante')) return 'art';
  if (raw.includes('sustantivo') || raw.includes('nombre')) return 'noun';
  if (raw.includes('adjetivo')) return 'adj';
  if (raw.includes('pronombre')) return 'pron';
  if (raw.includes('participio') || String(m?.moodEs || '').toLowerCase().includes('participio')) return 'ptcp';
  if (raw.includes('infinitivo') || String(m?.moodEs || '').toLowerCase().includes('infinitivo')) return 'inf';
  if (raw.includes('verbo')) return 'verb';
  if (raw.includes('preposic')) return 'prep';
  if (raw.includes('conjunc')) return 'conj';
  return '';
}

function isGreekArticle(w, m) {
  const form = normGr(w?.greekForm || '');
  return getWordPos(w, m) === 'art' || ['ο', 'η', 'το', 'του', 'της', 'τω', 'τη', 'τον', 'την', 'οι', 'αι', 'τα', 'των', 'τοις', 'ταις', 'τους', 'τας'].includes(form);
}

function isCopulaVerb(w, m) {
  if (['ptcp', 'inf'].includes(getWordPos(w, m))) return false;
  const baseStrong = String(w?.strongsId || '').replace(/[A-Za-z]+$/, '');
  if (baseStrong === 'G1510' || baseStrong === 'G1096') return true;
  const lem = normGr(w?.lemma || m?.lemma || '');
  if (['ειμι', 'γινομαι', 'γιγνομαι'].includes(lem)) return true;
  const form = normGr(w?.greekForm || '');
  return ['ειμι', 'ει', 'εστι', 'εστιν', 'εσμεν', 'εστε', 'εισι', 'εισιν', 'ην', 'ης', 'ημεν', 'ητε', 'ησαν', 'εσται', 'εσονται', 'εγενετο', 'εγενοντο', 'εγενηθη', 'γεγονεν'].includes(form);
}

function hasPrecedingArticle(words, wordMap, idx) {
  if (idx <= 0) return false;
  const prev = words[idx - 1];
  const prevM = wordMap.get(prev.id) || null;
  if (isGreekArticle(prev, prevM)) return true;
  if (idx >= 2 && ['adj', 'adv'].includes(getWordPos(prev, prevM))) {
    const prev2 = words[idx - 2];
    const prev2M = wordMap.get(prev2.id) || null;
    if (isGreekArticle(prev2, prev2M)) return true;
  }
  return false;
}

/**
 * Motor C: construye un grafo interactivo de relaciones sintácticas para el
 * versículo usando directamente MACULA (sin reconstruir heurísticamente).
 */
export function buildInteractiveSyntaxGraph(words = [], wordMap = new Map(), verseSummary = null, selectedWordId = null) {
  const byMaculaId = new Map();
  for (const w of words) {
    const m = wordMap.get(w.id);
    if (m?.id) byMaculaId.set(m.id, w);
  }

  const relatedIds = new Set();
  const links = [];

  if (selectedWordId) {
    const selWord = words.find((w) => w.id === selectedWordId);
    const selMac = wordMap.get(selectedWordId);
    if (selMac) {
      const pushTargets = (arr, relationLabel) => {
        for (const t of arr || []) {
          const targetWord = t.id ? byMaculaId.get(t.id) : null;
          if (targetWord && targetWord.id !== selectedWordId) {
            relatedIds.add(targetWord.id);
          }
          links.push({
            relationLabel,
            targetWordId: targetWord?.id || null,
            targetText: t.text || t.ref || t.id || '',
            glossEs: t.glossEs || targetWord?.glossEs || '',
            inVerse: Boolean(t.inVerse)
          });
        }
      };

      for (const fe of selMac.frameEntries || []) {
        pushTargets(fe.targets, fe.label || 'Argumento');
      }
      pushTargets(selMac.subjTargets, 'Sujeto referido (subjref)');
      pushTargets(selMac.referentTargets, 'Referente (referent)');
      pushTargets(selMac.participantTargets, 'Participante');

      // Reverse lookup: other words in the same verse pointing to this word
      if (selMac.id) {
        for (const w of words) {
          if (w.id === selectedWordId) continue;
          const m = wordMap.get(w.id);
          if (!m) continue;
          const points = [
            ...(m.frameEntries || []).flatMap((fe) => (fe.targets || []).map((t) => ({ id: t.id, label: `Referido por ${w.greekForm} (${fe.label})` }))),
            ...(m.subjTargets || []).map((t) => ({ id: t.id, label: `Sujeto de ${w.greekForm}` })),
            ...(m.referentTargets || []).map((t) => ({ id: t.id, label: `Referido por ${w.greekForm}` }))
          ];
          for (const p of points) {
            if (p.id === selMac.id) {
              relatedIds.add(w.id);
              links.push({
                relationLabel: p.label,
                targetWordId: w.id,
                targetText: w.greekForm,
                glossEs: w.glossEs || '',
                inVerse: true
              });
            }
          }
        }
      }
    }

    // Group clause siblings sharing the same MACULA clause (when available)
    if (selWord && selMac?.effectiveRole) {
      for (const w of words) {
        if (w.id === selectedWordId) continue;
        const m = wordMap.get(w.id);
        if (m?.effectiveRole && ['s', 'v', 'vc', 'p', 'o'].includes(m.effectiveRole) && !relatedIds.has(w.id)) {
          // Only keep compact core clause peer list
          if (relatedIds.size < 6 && selMac.effectiveRole !== m.effectiveRole) {
            relatedIds.add(w.id);
          }
        }
      }
    }
  }

  // Interactive diagram nodes mapped straight from MACULA clauses
  const rawClauses = verseSummary?.clauses || [];
  const clauses = rawClauses.some((c) => !c.isContainerOnly && c.hasAlignedConstituents)
    ? rawClauses.filter((c) => !c.isContainerOnly)
    : rawClauses;

  const diagramClauses = clauses.slice(0, 6).map((cl, idx) => ({
    index: idx + 1,
    rule: cl.rule || '',
    label: cl.ruleLabelEs || cl.clauseTypeEs || `Cláusula ${idx + 1}`,
    explain: cl.ruleExplainEs || '',
    hasAligned: Boolean(cl.hasAlignedConstituents && cl.constituents?.length),
    constituents: (cl.constituents || []).map((c) => {
      const matchedIds = words
        .filter((w) => {
          const m = wordMap.get(w.id);
          if (!m) return false;
          const cleanC = (c.text || '').replace(/\s+/g, '');
          const cleanW = (m.text || m.unicode || '').replace(/\s+/g, '');
          return cleanW && cleanC.includes(cleanW);
        })
        .map((w) => w.id);
      return {
        ...c,
        wordIds: matchedIds,
        isActive: Boolean(selectedWordId && matchedIds.includes(selectedWordId))
      };
    })
  }));

  const uniqueLinks = [];
  const seenLink = new Set();
  for (const lk of links) {
    const key = `${lk.relationLabel}|${lk.targetWordId || lk.targetText}`;
    if (!seenLink.has(key)) {
      seenLink.add(key);
      uniqueLinks.push(lk);
    }
  }

  const summary = uniqueLinks.length
    ? `MACULA registra ${uniqueLinks.length} relación(es) directa(s) para esta palabra dentro del árbol y las referencias de participantes.`
    : relatedIds.size
      ? `Esta palabra comparte roles principales dentro de la cláusula con ${relatedIds.size} término(s) resaltado(s).`
      : '';

  return {
    hasSyntaxTree: Boolean(verseSummary?.hasSyntaxTree),
    isHebrew: Boolean(verseSummary?.isHebrew),
    diagramClauses,
    relatedWordIds: [...relatedIds],
    wordRelations: {
      connectedCount: uniqueLinks.length,
      links: uniqueLinks,
      summary
    }
  };
}

/**
 * Motor D: Detecta construcciones gramaticales reales en el versículo
 * con las 9 dimensiones académicas exigidas (sin reglas dogmáticas).
 */
export function detectVerseConstructions({
  words = [],
  wordMap = new Map(),
  verseSummary = null,
  bookId = '',
  chapterKey = '',
  verseKey = ''
} = {}) {
  if (!words.length) return [];
  const isHeb = words[0]?.corpusSource === 'HEB';
  const out = [];
  const add = (c) => {
    if (!out.some((x) => x.id === c.id && (x.snippet || '') === (c.snippet || ''))) {
      out.push(c);
    }
  };

  if (isHeb) {
    // 1. Estado constructo
    const constructWords = words.filter((w) => {
      const m = wordMap.get(w.id);
      return String(m?.stateEs || w.morphAnalysisEs || '').toLowerCase().includes('constructo')
        && !String(w.morphAnalysisEs || '').toLowerCase().includes('infinitivo');
    });
    if (constructWords.length) {
      add({
        id: 'heb_construct_state',
        name: 'Estado constructo (cadena genitiva hebrea)',
        language: 'hebrew',
        relatedRuleId: 'heb_estado_constructo',
        wordIds: constructWords.map((w) => w.id),
        snippet: constructWords.slice(0, 4).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'MACULA WLC / morfología hebrea',
          summary: `${constructWords.length} forma(s) marcada(s) en estado constructo.`,
          factors: ['Etiqueta morfológica de estado constructo en el corpus']
        }),
        technicalDef: 'Relación sintáctica de anexión nominal donde el término regente (nomen regens) adopta forma constructa y depende del término absoluto siguiente (nomen rectum).',
        simpleDef: 'Dos nombres se «enlazan» para decir «X de Y» sin necesidad de escribir la palabra «de».',
        conditions: 'Sustantivo o adjetivo marcado en estado constructo seguido de su término absoluto.',
        bibleExample: 'דְּבַר יְהוָה («palabra de Yájweh»).',
        textualEvidence: constructWords.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'Algunas cadenas incluyen más de dos palabras o terminan en sufijo pronominal; en poesía puede ser descriptivo y no posesivo.',
        commonMistakes: 'Buscar el artículo הַ delante del primer sustantivo para decidir si toda la frase es definida.',
        canProve: 'Que existe dependencia nominal estrecha entre el término constructo y el término siguiente.',
        cannotProve: 'El matiz semántico exacto del enlace (posesión, cualidad, origen, materia u objeto) sin analizar el contexto.'
      });
    }

    // 2. Wayyiqtol
    const wayy = words.filter((w) => /wayyiqtol|CsI/i.test(w.morphCode || '') || /wayyiqtol/i.test(w.morphAnalysisEs || ''));
    if (wayy.length) {
      add({
        id: 'heb_wayyiqtol',
        name: 'Wayyiqtol (narrativo consecutivo)',
        language: 'hebrew',
        relatedRuleId: 'heb_qatal_yiqtol_wayyiqtol',
        wordIds: wayy.map((w) => w.id),
        snippet: wayy.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${wayy.length} verbo(s) narrativo(s) wayyiqtol detectado(s).`,
          factors: ['Etiqueta morfológica CsI / wayyiqtol']
        }),
        technicalDef: 'Conjugación prefijada con conjunción vav consecutiva que vertebra la secuencia narrativa principal.',
        simpleDef: 'Es el motor de la narración hebrea: «y dijo», «y creó», «y sucedió».',
        conditions: 'Prefijo וַ + verbo prefijado con vocalización narrativa.',
        bibleExample: 'וַיֹּאמֶר אֱלֹהִים («y dijo Dios», Génesis 1:3).',
        textualEvidence: wayy.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'No siempre implica secuencia cronológica estricta; a veces resume o retoma un relato.',
        commonMistakes: 'Traducirlo como futuro por parecerse gráficamente al yiqtol.',
        canProve: 'Que el verbo funciona dentro de la línea narrativa principal o secuencial.',
        cannotProve: 'Por sí solo que la acción sea cronológicamente posterior en todos los contextos.'
      });
    }

    // 3. Qatal / Yiqtol
    const qatal = words.filter((w) => /-P-|perfecto \(qatal\)/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    const yiqtol = words.filter((w) => !wayy.includes(w) && /-I-|imperfecto \(yiqtol\)/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    if (qatal.length) {
      add({
        id: 'heb_qatal',
        name: 'Conjugación Qatal (perfecto hebreo)',
        language: 'hebrew',
        relatedRuleId: 'heb_qatal_yiqtol_wayyiqtol',
        wordIds: qatal.map((w) => w.id),
        snippet: qatal.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${qatal.length} forma(s) qatal documentada(s).`,
          factors: ['Etiqueta morfológica P / qatal']
        }),
        technicalDef: 'Conjugación sufijada hebrea asociada primariamente al aspecto perfectivo o a estados establecidos.',
        simpleDef: 'Presenta una acción como un hecho completo o una situación firme.',
        conditions: 'Verbo con sufijos personales de la conjugación qatal.',
        bibleExample: 'בָּרָא אֱלֹהִים («creó Dios», Génesis 1:1).',
        textualEvidence: qatal.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'En poesía, profecía y cláusulas condicionales puede expresar presente gnómico o certeza futura (perfecto profético).',
        commonMistakes: 'Asumir que qatal significa siempre pasado simple.',
        canProve: 'La forma flexiva sufijada del verbo.',
        cannotProve: 'El tiempo absoluto fuera del marco narrativo.'
      });
    }
    if (yiqtol.length) {
      add({
        id: 'heb_yiqtol',
        name: 'Conjugación Yiqtol (imperfecto hebreo)',
        language: 'hebrew',
        relatedRuleId: 'heb_qatal_yiqtol_wayyiqtol',
        wordIds: yiqtol.map((w) => w.id),
        snippet: yiqtol.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${yiqtol.length} forma(s) yiqtol documentada(s).`,
          factors: ['Etiqueta morfológica I / yiqtol']
        }),
        technicalDef: 'Conjugación prefijada empleada para aspecto imperfectivo, tiempo futuro, acciones habituales o valores modales.',
        simpleDef: 'Presenta una acción abierta, habitual, futura o deseada.',
        conditions: 'Verbo con prefijos personales de la conjugación yiqtol.',
        bibleExample: 'יֵדְעוּ («conozcan / sepan», Salmo 83:19).',
        textualEvidence: yiqtol.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'En contexto narrativo o poético puede referir a acciones repetidas en el pasado o a deseos (yusivo).',
        commonMistakes: 'Forzar siempre una traducción en tiempo futuro.',
        canProve: 'La morfología prefijada de acción no completada o modal.',
        cannotProve: 'La distinción entre futuro, habitual o yusivo sin contexto.'
      });
    }

    // 4. Cláusula nominal hebrea (sin verbo finito)
    const nominalClauses = (verseSummary?.clauses || []).filter((cl) =>
      !cl.isContainerOnly && /^S-P$|^P-S$|^S-PP-P|^P-PP-S|S-P/i.test(cl.rule || '')
    );
    if (nominalClauses.length) {
      add({
        id: 'heb_nominal_clause',
        name: 'Cláusula nominal hebrea (sin verbo finito)',
        language: 'hebrew',
        relatedRuleId: 'heb_orden_vso_nominal',
        wordIds: [],
        snippet: nominalClauses[0].preview || nominalClauses[0].rule,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'MACULA WLC (árbol sintáctico)',
          summary: `MACULA anota ${nominalClauses.length} cláusula(s) de sujeto + predicado nominal sin verbo copulativo expreso.`,
          factors: [`Regla sintáctica MACULA: ${nominalClauses.map((c) => c.rule).join(', ')}`]
        }),
        technicalDef: 'Oración verbless donde sujeto y predicado nominal/preposicional se yuxtaponen; en traducción española suele suplirse el verbo «ser/estar».',
        simpleDef: 'El hebreo junta directamente sujeto y descripción sin escribir «es/está», como decir «el Señor, mi pastor».',
        conditions: 'Cláusula sin verbo finito ni cópula explícita.',
        bibleExample: 'יְהוָה רֹעִי («Yájweh [es] mi pastor», Salmo 23:1).',
        textualEvidence: nominalClauses.map((c) => `${c.rule}: ${c.preview}`).join(' | '),
        exceptions: 'El tiempo verbal suplido (es, era, será) depende del contexto discursivo.',
        commonMistakes: 'Suponer que el texto original contiene un verbo «ser» explícito o ignorar el tiempo del contexto.',
        canProve: 'Que el autor establece una relación de identificación, clasificación o ubicación entre sujeto y predicado.',
        cannotProve: 'El tiempo verbal español exacto ni una equivalencia filosófica más allá del contexto.'
      });
    }

    // 5. Infinitivo constructo / absoluto
    const infAbs = words.filter((w) => /InfAbs|infinitivo absoluto/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    const infCons = words.filter((w) => !infAbs.includes(w) && /-Inf\b|infinitivo constructo/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    if (infAbs.length) {
      add({
        id: 'heb_inf_abs',
        name: 'Infinitivo absoluto hebreo',
        language: 'hebrew',
        relatedRuleId: 'heb_binyanim_sistema',
        wordIds: infAbs.map((w) => w.id),
        snippet: infAbs.map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${infAbs.length} infinitivo(s) absoluto(s) presente(s).`,
          factors: ['Etiqueta morfológica InfAbs']
        }),
        technicalDef: 'Forma verbal invariable que refuerza un verbo finito cognado (énfasis/certeza), expresa acción continua o funciona como imperativo.',
        simpleDef: 'Refuerza la acción verbal, como decir «ciertamente morirás» o «bendiciendo bendeciré».',
        conditions: 'Etiqueta InfAbs, frecuentemente junto a un verbo de la misma raíz.',
        bibleExample: 'מוֹת תָּמוּת («ciertamente morirás», Génesis 2:17).',
        textualEvidence: infAbs.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'No siempre acompaña a un verbo finito; a veces equivale a un mandato directo.',
        commonMistakes: 'Traducirlo literalmente repitiendo el infinitivo en español sin explicar su fuerza enfática.',
        canProve: 'Un recurso enfático o modal propio del hebreo bíblico.',
        cannotProve: 'Un significado léxico diferente al de la raíz verbal.'
      });
    }
    if (infCons.length) {
      add({
        id: 'heb_inf_cons',
        name: 'Infinitivo constructo hebreo',
        language: 'hebrew',
        relatedRuleId: 'heb_binyanim_sistema',
        wordIds: infCons.map((w) => w.id),
        snippet: infCons.map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${infCons.length} infinitivo(s) constructo(s) presente(s).`,
          factors: ['Etiqueta morfológica Inf']
        }),
        technicalDef: 'Sustantivo verbal enlazable con preposiciones (לְ, בְּ, כְּ) y sufijos pronominales para expresar propósito, tiempo o complemento.',
        simpleDef: 'Equivale a «para hacer», «al hacer» o «cuando hizo».',
        conditions: 'Etiqueta Inf en morfología hebrea.',
        bibleExample: 'לִשְׁמֹר («para guardar»).',
        textualEvidence: infCons.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'Con בְּ o כְּ suele indicar simultaneidad temporal más que finalidad.',
        commonMistakes: 'Traducir siempre לְ + infinitivo como propósito cuando a veces es epexegético o declarativo («diciendo»).',
        canProve: 'Subordinación verbal compacta (propósito, tiempo o complemento).',
        cannotProve: 'El sujeto del infinitivo sin revisar el contexto o sufijo.'
      });
    }

    // 6. Marcador אֵת
    const etWords = words.filter((w) => /DirObjM/i.test(w.morphCode || '') || /marcador de objeto/i.test(w.morphAnalysisEs || ''));
    if (etWords.length) {
      add({
        id: 'heb_et_marker',
        name: 'Marcador de objeto directo definido (אֵת)',
        language: 'hebrew',
        relatedRuleId: 'heb_et_objeto_directo',
        wordIds: etWords.map((w) => w.id),
        snippet: etWords.map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'MACULA WLC / morfología hebrea',
          summary: `${etWords.length} aparición(es) del marcador אֵת.`,
          factors: ['Etiqueta morfológica DirObjM / om']
        }),
        technicalDef: 'Partícula no traducible (nota accusativi) que precede típicamente a un objeto directo definido.',
        simpleDef: 'Una flecha silenciosa que señala qué recibe directamente la acción del verbo.',
        conditions: 'Presencia de אֵת clasificado como marcador de objeto (no como preposición «con»).',
        bibleExample: 'אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ (Génesis 1:1).',
        textualEvidence: etWords.map((w) => `${w.greekForm}`).join(', '),
        exceptions: 'No todo objeto directo definido lleva אֵת (sobre todo en poesía), y אֵת homógrafa puede significar «con».',
        commonMistakes: 'Traducir אֵת como «con» cuando es marcador de objeto.',
        canProve: 'Que el elemento marcado funciona típicamente como objeto directo definido.',
        cannotProve: 'Un sentido místico o alegórico de las letras alef-tav.'
      });
    }

    // 7. Weqatal y formas volitivas (imperativo / yusivo / cohortativo)
    const weqatal = words.filter((w) => /weqatal|CsP/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    if (weqatal.length) {
      add({
        id: 'heb_weqatal',
        name: 'Weqatal (secuencia instructiva, habitual o futura)',
        language: 'hebrew',
        relatedRuleId: 'heb_qatal_yiqtol_wayyiqtol',
        wordIds: weqatal.map((w) => w.id),
        snippet: weqatal.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${weqatal.length} forma(s) weqatal detectada(s).`,
          factors: ['Etiqueta morfológica CsP / weqatal']
        }),
        technicalDef: 'Conjunción vav + conjugación sufijada (qatal) que hereda la proyección temporal o modal de un yiqtol o imperativo previo.',
        simpleDef: 'Aunque parece un verbo «pasado», la «y» pegada delante lo proyecta hacia el futuro o una instrucción: «y harás…», «y sucederá…».',
        conditions: 'Prefijo וְ seguido de qatal en secuencia futura, habitual o instructiva.',
        bibleExample: 'וְאָהַבְתָּ אֵת יְהוָה אֱלֹהֶיךָ («y amarás a Yájweh tu Dios», Deuteronomio 6:5).',
        textualEvidence: weqatal.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'No todo vav + qatal es weqatal; a veces es simplemente «y + pasado» (wěqatal copulativo).',
        commonMistakes: 'Traducir el verbo en tiempo pasado dentro de una serie de mandatos o promesas proféticas.',
        canProve: 'Continuidad sintáctica respecto a la instrucción o proyección futura previa.',
        cannotProve: 'Un matiz temporal aislado sin revisar la cláusula que lo precede.'
      });
    }

    const volitives = words.filter((w) => /imperativo|yusivo|cohortativo|-Imp|Juss|Coh/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    if (volitives.length) {
      add({
        id: 'heb_volitive',
        name: 'Modo volitivo hebreo (imperativo / yusivo / cohortativo)',
        language: 'hebrew',
        relatedRuleId: 'heb_qatal_yiqtol_wayyiqtol',
        wordIds: volitives.map((w) => w.id),
        snippet: volitives.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${volitives.length} forma(s) volitiva(s) (mandato, deseo o resolución).`,
          factors: ['Etiqueta de imperativo / yusivo / cohortativo']
        }),
        technicalDef: 'Sistema volitivo hebreo: cohortativo (1.ª pers. «hagamos»), imperativo (2.ª pers. «haz/haced») y yusivo (3.ª pers. «sea/haga»).',
        simpleDef: 'Expresa una orden directa, un deseo solemne («¡sea la luz!») o una invitación («hagamos»).',
        conditions: 'Morfología imperativa, yusiva o cohortativa.',
        bibleExample: 'יְהִי אוֹר («¡haya luz!», Génesis 1:3) · נַעֲשֶׂה אָדָם («hagamos al ser humano», Génesis 1:26).',
        textualEvidence: volitives.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'En algunos contextos el yusivo coincide gráficamente con el yiqtol ordinario.',
        commonMistakes: 'Traducir un yusivo de bendición o mandato como simple predicción futura neutra.',
        canProve: 'Intención volitiva (mandato, deseo, invitación o prohibición con אַל).',
        cannotProve: 'El grado exacto de autoridad o cortesía sin atender al contexto narrativo.'
      });
    }

    // 8. Participio hebreo
    const hebPtcps = words.filter((w) => /participio|-Prtc/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    if (hebPtcps.length) {
      add({
        id: 'heb_participle',
        name: 'Participio hebreo (acción continua, oficio o descriptor)',
        language: 'hebrew',
        relatedRuleId: 'heb_orden_vso_nominal',
        wordIds: hebPtcps.map((w) => w.id),
        snippet: hebPtcps.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${hebPtcps.length} participio(s) hebreo(s) en el versículo.`,
          factors: ['Etiqueta morfológica de participio']
        }),
        technicalDef: 'Adjetivo verbal hebreo con género, número y estado; expresa acción en desarrollo (presente/pasado continuo), característica habitual o sustantivo de agente («el que… / creador / pastor»).',
        simpleDef: 'Muestra una acción en marcha («estaba cerniéndose») o describe un rol estable («el que guarda», «mi pastor»).',
        conditions: 'Participio activo o pasivo en morfología hebrea.',
        bibleExample: 'מְרַחֶפֶת עַל־פְּנֵי הַמָּיִם («se movía / cernía sobre las aguas», Génesis 1:2).',
        textualEvidence: hebPtcps.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'No codifica tiempo absoluto por sí solo; toma el marco temporal del contexto (pasado, presente o futuro inminente).',
        commonMistakes: 'Asumir que todo participio hebreo indica exclusivamente tiempo presente.',
        canProve: 'Aspecto durativo/descriptivo o función sustantivada/adjetival.',
        cannotProve: 'Tiempo cronológico fijo sin mirar los verbos o marcadores vecinos.'
      });
    }

    // 9. Prefijos inseparables y sufijos pronominales
    const hebPrefixes = words.filter((w) => /^(Art|Prep-[blkm]|Cj-w)/i.test(w.morphCode || '') || /prefijo inseparable/i.test(w.morphAnalysisEs || ''));
    if (hebPrefixes.length) {
      add({
        id: 'heb_inseparable_prefixes',
        name: 'Prefijos inseparables hebreos (וְ, הַ, בְּ, לְ, כְּ, מִ)',
        language: 'hebrew',
        relatedRuleId: 'heb_prefijos_inseparables',
        wordIds: hebPrefixes.map((w) => w.id),
        snippet: hebPrefixes.slice(0, 5).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Segmentación morfológica AT',
          summary: `${hebPrefixes.length} prefijo(s) inseparable(s) segmentado(s) en este versículo.`,
          factors: ['Segmentación de conjunción, artículo o preposición inseparable']
        }),
        technicalDef: 'Morfemas proclíticos unidos al inicio de la palabra hebrea: וְ («y/pero»), הַ («el/la»), בְּ («en/con»), לְ («a/para»), כְּ («como/según»), מִ («de/desde»).',
        simpleDef: 'Son palabritas cortas pegadas al borde derecho de la palabra; separarlas deja ver la raíz real.',
        conditions: 'Prefijos proclíticos segmentados en el texto hebreo.',
        bibleExample: 'בְּרֵאשִׁית («en principio») · הַשָּׁמַיִם («los cielos»).',
        textualEvidence: hebPrefixes.slice(0, 5).map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'Cuando בְּ, לְ o כְּ llevan vocal «a» (pataj/qamets), suelen haber absorbido un artículo הַ oculto («en el…»).',
        commonMistakes: 'Pasar por alto el artículo definido escondido en la vocalización de una preposición inseparable.',
        canProve: 'La relación lógica o preposicional introducida delante de la palabra.',
        cannotProve: 'Un único equivalente fijo en español (p. ej. בְּ puede ser «en», «con» o «por»).'
      });
    }

    const hebSuffixes = words.filter((w) => /\|\s*[123][mfc][sp]|\bsufijo pronominal/i.test(`${w.morphCode} ${w.morphAnalysisEs}`));
    if (hebSuffixes.length) {
      add({
        id: 'heb_pronominal_suffixes',
        name: 'Sufijos pronominales enclíticos («mi, tu, su / lo, le»)',
        language: 'hebrew',
        relatedRuleId: 'heb_sufijos_pronominales',
        wordIds: hebSuffixes.map((w) => w.id),
        snippet: hebSuffixes.slice(0, 4).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología hebrea AT',
          summary: `${hebSuffixes.length} palabra(s) con sufijo pronominal adherido.`,
          factors: ['Etiqueta de sufijo pronominal']
        }),
        technicalDef: 'Pronombre adherido al final de sustantivo (posesivo/genitivo), preposición (complemento) o verbo (objeto directo).',
        simpleDef: 'En lugar de escribir «mi», «tu», «su» o «lo» por separado, el hebreo pega esa colita al final izquierdo de la palabra.',
        conditions: 'Sufijo pronominal de 1.ª, 2.ª o 3.ª persona registrado en la morfología.',
        bibleExample: 'דְּבָרוֹ («su palabra») · שְׁמוֹ («su nombre»).',
        textualEvidence: hebSuffixes.slice(0, 4).map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'Con sustantivos de acción puede ser genitivo subjetivo («su amor [hacia otros]») u objetivo («el amor [hacia él]»).',
        commonMistakes: 'No distinguir si el sufijo pegado a un nombre es posesivo o si el sufijo pegado a un verbo indica objeto directo.',
        canProve: 'Persona, género y número del pronombre enclítico y definitud del sustantivo que lo porta.',
        cannotProve: 'El antecedente fuera de la oración sin rastrear el contexto inmediato.'
      });
    }

    // 10. אֱלֹהִים (forma plural con verbo/contexto singular)
    const elohimWords = words.filter((w) => String(w.strongsId || '').toUpperCase() === 'H430');
    if (elohimWords.length) {
      add({
        id: 'heb_elohim_plural',
        name: 'Término אֱלֹהִים (morfología plural, concordancia contextual)',
        language: 'hebrew',
        relatedRuleId: 'heb_orden_vso_nominal',
        wordIds: elohimWords.map((w) => w.id),
        snippet: elohimWords.map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'Léxico H430 + concordancia verbal',
          summary: 'אֱלֹהִים lleva terminación plural -îm; el verbo/adjetivo del contexto determina si designa al Dios único (singular) o plural numérico.',
          factors: [`Strong H430 presente (${elohimWords.length} vez/veces)`]
        }),
        technicalDef: 'Plural morfológico de majestad/intensidad o abstracción (cuando rige verbo o adjetivo singular) frente a plural numérico («dioses», «jueces» o «seres divinos») cuando concuerda en plural.',
        simpleDef: 'Aunque אֱלֹהִים termina en plural (-im), cuando habla del Dios de Israel los verbos que lo acompañan están en singular («creó», «dijo»).',
        conditions: 'Aparición de אֱלֹהִים (H430) en el versículo.',
        bibleExample: 'בָּרָא אֱלֹהִים («creó [sg.] Dios [forma pl.]», Génesis 1:1).',
        textualEvidence: elohimWords.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'En algunos pasajes (como Gén 20:13; 35:7 o contextos politeístas/corte celestial como Sal 82) la concordancia o el contexto exigen evaluación cuidadosa.',
        commonMistakes: 'Usar la terminación -îm por sí sola como prueba automática de pluralidad de personas o, a la inversa, olvidar pasajes donde sí significa «dioses / poderosos».',
        canProve: 'Que la palabra posee morfología formal plural y exige revisar el número de su verbo y adjetivos.',
        cannotProve: 'Por pura terminación morfológica un dogma posterior sobre la naturaleza interna de Dios.'
      });
    }

    // 11. Adelantamiento preverbal en hebreo (S-V / O-V frente a VSO estándar)
    const frontedClauses = (verseSummary?.clauses || []).filter((cl) =>
      !cl.isContainerOnly && /^(S-V|O-V|S-.*-V|O-.*-V)/i.test(cl.rule || '')
    );
    if (frontedClauses.length) {
      add({
        id: 'heb_vso_fronting',
        name: 'Adelantamiento preverbal en hebreo (foco, contraste o trasfondo)',
        language: 'hebrew',
        relatedRuleId: 'heb_orden_vso_nominal',
        wordIds: [],
        snippet: frontedClauses[0].preview || frontedClauses[0].rule,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'MACULA WLC (orden de constituyentes)',
          summary: `MACULA muestra orden preverbal (${frontedClauses.map((c) => c.rule).join(', ')}) distinto del VSO narrativo típico.`,
          factors: [`Regla sintáctica MACULA: ${frontedClauses.map((c) => c.rule).join(', ')}`]
        }),
        technicalDef: 'Alteración del orden narrativo habitual VSO (Verbo-Sujeto-Objeto) colocando el sujeto u objeto antes del verbo finito (típicamente S-qatal o X-yiqtol) para marcar tópico nuevo, contraste, circunstancia previa o énfasis.',
        simpleDef: 'En las historias hebreas suele ir primero el verbo («dijo Dios»); cuando el escritor pone primero al protagonista o al objeto, quiere resaltarlo, hacer un contraste o dar un dato de fondo.',
        conditions: 'Cláusula MACULA WLC donde Sujeto (S) u Objeto (O) antecede al Verbo (V).',
        bibleExample: 'וְהָאָרֶץ הָיְתָה תֹהוּ וָבֹהוּ («Y la tierra estaba desordenada y vacía», Génesis 1:2).',
        textualEvidence: frontedClauses.map((c) => `${c.rule}: ${c.preview}`).join(' | '),
        exceptions: 'En poesía y oraciones interrogativas o negativas, el orden distinto de VSO es muy común y no siempre implica contraste fuerte.',
        commonMistakes: 'Ignorar el cambio de ritmo narrativo cuando se interrumpe la cadena wayyiqtol.',
        canProve: 'Que el constituyente adelantado ocupa posición informativa prominente o de trasfondo.',
        cannotProve: 'Por sí solo un énfasis teológico exclusivo si la cláusula es simplemente descriptiva o poética.'
      });
    }

    return out;
  }

  // === GRIEGO (NT y LXX) ===
  const copulativeClauses = (verseSummary?.clauses || []).filter((cl) =>
    !cl.isContainerOnly && (cl.constituents || []).some((c) => c.role === 'vc')
  );

  // 1. Cláusula copulativa / Nominativo predicativo / Patrón de Colwell
  for (const cl of copulativeClauses) {
    const pConst = (cl.constituents || []).find((c) => c.role === 'p');
    const vcConst = (cl.constituents || []).find((c) => c.role === 'vc');
    const sConst = (cl.constituents || []).find((c) => c.role === 's');
    const pIdx = (cl.constituents || []).indexOf(pConst);
    const vcIdx = (cl.constituents || []).indexOf(vcConst);
    if (pConst && vcConst) {
      const pWords = words.filter((w) => wordMap.get(w.id)?.effectiveRole === 'p' && normGr(pConst.text).includes(normGr(w.greekForm)));
      const pMainNoun = pWords.find((w) => getWordPos(w, wordMap.get(w.id)) === 'noun');
      const isPreverbal = pIdx >= 0 && vcIdx >= 0 && pIdx < vcIdx;
      const isAnarthrous = Boolean(pMainNoun && !pWords.some((w) => isGreekArticle(w, wordMap.get(w.id))));

      add({
        id: isPreverbal && isAnarthrous ? 'gr_colwell_pred_nom' : 'gr_pred_nom',
        name: isPreverbal && isAnarthrous
          ? 'Predicado nominal anartro preverbal (patrón de Colwell)'
          : 'Cláusula copulativa con predicado nominal',
        language: 'greek',
        relatedRuleId: isPreverbal && isAnarthrous ? 'regla_colwell_predicado' : 'caso_nominativo',
        wordIds: pWords.map((w) => w.id),
        snippet: `${pConst.text} | ${vcConst.text}${sConst ? ` | ${sConst.text}` : ''}`,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: `MACULA ${verseSummary?.edition || ''} (cláusula ${cl.rule})`,
          summary: isPreverbal && isAnarthrous
            ? 'Predicado nominal sin artículo colocado antes del verbo copulativo.'
            : 'Construcción copulativa anotada directamente por MACULA.',
          factors: [
            `Orden de constituyentes: ${cl.rule}`,
            `Predicado: «${pConst.text}»`,
            `Verbo copulativo: «${vcConst.text}»`,
            isAnarthrous ? 'Ausencia de artículo en el predicado' : 'Estructura copulativa'
          ]
        }),
        technicalDef: isPreverbal && isAnarthrous
          ? 'Predicado nominal anartro antepuesto al verbo copulativo (εἰμί/γίνομαι). La observación de Colwell indica tendencia estadística en predicados definidos preverbales, pero estudios posteriores (Harner, Wallace) muestran que muchos predicados anartros preverbales son primariamente cualitativos.'
          : 'Estructura en la que un predicado nominal se une al sujeto mediante un verbo copulativo (εἰμί, γίνομαι) para identificarlo, clasificarlo o atribuirle una cualidad.',
        simpleDef: isPreverbal && isAnarthrous
          ? 'La descripción va antes del verbo «era/es» y no lleva artículo («el/la»). Esto suele destacar la cualidad o naturaleza del sujeto, no obliga a leer «un» ni a igualar dos identidades.'
          : 'Usa el verbo «ser/estar» como puente igualador entre el sujeto y lo que se dice de él.',
        conditions: 'Presencia de verbo copulativo (vc) y predicado (p) en la misma cláusula; para patrón de Colwell, predicado nominal anartro preverbal.',
        bibleExample: 'θεὸς ἦν ὁ λόγος (Juan 1:1) · πνεῦμα ὁ θεός (Juan 4:24).',
        textualEvidence: `Regla ${cl.rule}: ${cl.preview}`,
        exceptions: 'La ausencia de artículo no demuestra automáticamente ni sentido indefinido («un…») ni sentido definido estricto («el…»).',
        commonMistakes: 'Convertir automáticamente un predicado anartro preverbal en prueba obligatoria de definitud absoluta o de indefinitud.',
        canProve: 'Que el elemento «p» predica una clasificación, identidad o cualidad respecto al sujeto «s» y goza de prominencia cuando se adelanta al verbo.',
        cannotProve: 'Por pura sintaxis, una única interpretación doctrinal sobre la naturaleza metafísica del referente sin análisis contextual.'
      });
    }
  }

  // 1b. Cláusula copulativa conservadora en LXX (sin árbol wg MACULA)
  if (!copulativeClauses.length && words[0]?.corpusSource === 'LXX') {
    for (let i = 0; i < words.length; i++) {
      const vWord = words[i];
      if (!isCopulaVerb(vWord, null)) continue;
      const baseStrong = String(vWord.strongsId || '').replace(/[A-Za-z]+$/, '') || (normGr(vWord.lemma).startsWith('γι') ? 'G1096' : 'G1510');
      const nearbyNom = words
        .slice(Math.max(0, i - 4), Math.min(words.length, i + 5))
        .filter((w) => w.id !== vWord.id && getWordCase(w, null) === 'nom' && ['noun', 'adj', 'pron', 'art'].includes(getWordPos(w, null)));
      const nomHead = nearbyNom.find((w) => ['noun', 'adj'].includes(getWordPos(w, null)));
      if (!nomHead) continue;

      const nomIdx = words.indexOf(nomHead);
      const isPreverbal = nomIdx >= 0 && nomIdx < i;
      const hasArt = hasPrecedingArticle(words, wordMap, nomIdx);
      const snippetWords = words.slice(Math.min(nomIdx, i), Math.max(nomIdx, i) + 1);

      add({
        id: isPreverbal && !hasArt ? 'gr_lxx_copulative_preverbal' : 'gr_lxx_copulative',
        name: isPreverbal && !hasArt
          ? 'Posible cláusula copulativa con nominativo anartro preverbal (LXX)'
          : 'Posible cláusula copulativa en griego LXX',
        language: 'greek',
        relatedRuleId: isPreverbal && !hasArt ? 'regla_colwell_predicado' : 'caso_nominativo',
        wordIds: [nomHead.id, vWord.id],
        snippet: snippetWords.map((w) => w.greekForm).join(' '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'Morfología CCAT (LXX) + secuencia griega',
          summary: 'Verbo copulativo (εἰμί/γίνομαι) próximo a término en caso nominativo (sin árbol sintáctico MACULA en LXX).',
          factors: [
            `Verbo copulativo: ${vWord.greekForm} (${baseStrong})`,
            `Término en nominativo: ${nomHead.greekForm}`,
            isPreverbal ? 'Posición anterior al verbo' : 'Posición posterior al verbo',
            hasArt ? 'Precedido de artículo' : 'Sin artículo inmediato'
          ]
        }),
        technicalDef: 'Secuencia en la Septuaginta donde un verbo copulativo (εἰμί o γί(γ)νομαι) aparece junto a un nominativo sin preposición. Sin un árbol sintáctico MACULA propio de la LXX, la distinción entre sujeto y predicado se evalúa de modo preliminar y por contexto.',
        simpleDef: 'Hay un verbo «ser/llegar a ser» junto a un sustantivo o adjetivo en nominativo; el contexto (y la comparación con el hebreo WLC) ayuda a confirmar cuál funciona como sujeto y cuál como descripción.',
        conditions: 'Verbo finito de εἰμί (G1510) o γί(γ)νομαι (G1096) acompañado de nombre o adjetivo en nominativo en su entorno inmediato.',
        bibleExample: 'πνεῦμα ὁ θεός (Juan 4:24) · φῶς ἐγένετο (Génesis 1:3 LXX).',
        textualEvidence: `${nomHead.greekForm} («${nomHead.glossEs}») + ${vWord.greekForm} («${vWord.glossEs}»)`,
        exceptions: 'Al no haber árbol sintáctico MACULA para la LXX, dos nominativos alrededor de εἰμί pueden requerir verificar la cláusula en el texto completo o en el paralelo hebreo WLC.',
        commonMistakes: 'Dar por definitivo el rol sujeto/predicado sin revisar si hay otro nominativo o si la cláusula continúa en el versículo.',
        canProve: 'Presencia morfológica de cópula griega y nominativo compatible.',
        cannotProve: 'De forma mecánica la estructura jerárquica completa de la cláusula sin análisis contextual.'
      });
      break;
    }
  }

  // 2. Patrón artículo único + sustantivo sg + καί + sustantivo sg (Granville Sharp)
  for (let i = 0; i < words.length - 3; i++) {
    const wArt = words[i];
    const mArt = wordMap.get(wArt.id);
    if (!isGreekArticle(wArt, mArt)) continue;
    // Find first noun after optional adjectives
    let idx1 = i + 1;
    while (idx1 < words.length && ['adj', 'adv'].includes(getWordPos(words[idx1], wordMap.get(words[idx1].id)))) idx1++;
    if (idx1 >= words.length - 2) continue;
    const w1 = words[idx1];
    const m1 = wordMap.get(w1.id);
    if (getWordPos(w1, m1) !== 'noun') continue;
    // Allow optional possessive pronoun between w1 and καί
    let idxKai = idx1 + 1;
    if (idxKai < words.length && getWordPos(words[idxKai], wordMap.get(words[idxKai].id)) === 'pron') idxKai++;
    if (idxKai >= words.length - 1 || normGr(words[idxKai].greekForm) !== 'και') continue;
    let idx2 = idxKai + 1;
    while (idx2 < words.length && ['adj', 'adv'].includes(getWordPos(words[idx2], wordMap.get(words[idx2].id)))) idx2++;
    if (idx2 >= words.length) continue;
    const w2 = words[idx2];
    const m2 = wordMap.get(w2.id);
    if (getWordPos(w2, m2) !== 'noun') continue;

    const num1 = String(m1?.numberEs || w1.morphAnalysisEs || '').toLowerCase();
    const num2 = String(m2?.numberEs || w2.morphAnalysisEs || '').toLowerCase();
    const c1 = getWordCase(w1, m1);
    const c2 = getWordCase(w2, m2);
    if (!c1 || c1 !== c2) continue;
    const bothSingular = num1.includes('singular') && num2.includes('singular');
    const isProper1 = String(m1?.typeEs || '').toLowerCase().includes('propio');
    const isProper2 = String(m2?.typeEs || '').toLowerCase().includes('propio');
    const meetsSharp = bothSingular && !isProper1 && !isProper2;

    add({
      id: meetsSharp ? 'gr_granville_sharp' : 'gr_shared_article_kai',
      name: meetsSharp
        ? 'Construcción de artículo único + καί (patrón Granville Sharp)'
        : 'Sustantivos coordinados bajo artículo único (no cumple Granville Sharp)',
      language: 'greek',
      relatedRuleId: 'granville_sharp',
      wordIds: [wArt.id, w1.id, words[idxKai].id, w2.id],
      snippet: words.slice(i, idx2 + 1).map((w) => w.greekForm).join(' '),
      evidence: createEvidenceRecord({
        type: meetsSharp ? EVIDENCE_TYPES.GROUNDED : EVIDENCE_TYPES.POSSIBILITY,
        source: 'Morfología + secuencia textual',
        summary: meetsSharp
          ? 'Cumple los requisitos formales: artículo único + sustantivo sg. no propio + καί + sustantivo sg. no propio en el mismo caso.'
          : 'Comparte un solo artículo, pero no cumple todas las restricciones formales (plural o nombre propio).',
        factors: [
          `Artículo inicial: ${wArt.greekForm}`,
          `Caso compartido: ${c1}`,
          bothSingular ? 'Ambos términos en singular' : 'Al menos un término no es singular',
          isProper1 || isProper2 ? 'Incluye nombre propio (excepción)' : 'Sin nombres propios detectados en los dos núcleos'
        ]
      }),
      technicalDef: 'La construcción TSKS (artículo + sustantivo + καί + sustantivo) en singular, no propios e impersonales/personales según Wallace, tiende a señalar un único referente bajo dos descripciones.',
      simpleDef: 'Es como decir «el director y entrenador» (un solo artículo = normalmente una persona con dos papeles) frente a «el director y el entrenador» (dos artículos).',
      conditions: 'Un único artículo rige dos sustantivos o participios en el mismo caso, singulares y que no sean nombres propios.',
      bibleExample: 'τοῦ μεγάλου θεοῦ καὶ σωτῆρος ἡμῶν (Tito 2:13) · τοῦ θεοῦ ἡμῶν καὶ σωτῆρος (2 Pedro 1:1).',
      textualEvidence: words.slice(i, idx2 + 1).map((w) => `${w.greekForm} («${w.glossEs}»)`).join(' · '),
      exceptions: 'No aplica a plurales, nombres propios ni términos abstractos/impersonales. En algunos textos el contexto incluye también un nombre propio adyacente debatido (p. ej. Ἰησοῦ Χριστοῦ).',
      commonMistakes: 'Aplicar la regla a pares con nombres propios, plurales o cuando existe un segundo artículo.',
      canProve: 'Que ambos términos están unidos bajo una misma unidad articular y favorecen una lectura correferencial cuando cumplen las restricciones.',
      cannotProve: 'De forma aislada y absoluta la imposibilidad de un referente distinto cuando intervienen modificadores debatidos en el contexto.'
    });
  }

  // 3. Genitivo absoluto
  const genPtcps = words.filter((w) => {
    const m = wordMap.get(w.id);
    return getWordPos(w, m) === 'ptcp' && getWordCase(w, m) === 'gen' && !hasPrecedingArticle(words, wordMap, words.indexOf(w));
  });
  for (const pt of genPtcps) {
    const idx = words.indexOf(pt);
    const nearbyGenNoun = words.slice(Math.max(0, idx - 3), Math.min(words.length, idx + 3))
      .find((w) => w.id !== pt.id && getWordCase(w, wordMap.get(w.id)) === 'gen' && ['noun', 'pron'].includes(getWordPos(w, wordMap.get(w.id))));
    if (nearbyGenNoun) {
      add({
        id: 'gr_genitive_absolute',
        name: 'Posible genitivo absoluto',
        language: 'greek',
        relatedRuleId: 'genitivo_absoluto',
        wordIds: [nearbyGenNoun.id, pt.id],
        snippet: `${nearbyGenNoun.greekForm} … ${pt.greekForm}`,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'Morfología (caso + participio)',
          summary: 'Coincidencia de sustantivo/pronombre en genitivo y participio anartro en genitivo.',
          factors: [`Participio en genitivo: ${pt.greekForm}`, `Término en genitivo próximo: ${nearbyGenNoun.greekForm}`]
        }),
        technicalDef: 'Construcción participial circunstancial en genitivo (sujeto propio + participio) sintácticamente independiente de la cláusula principal.',
        simpleDef: 'Escena de fondo temporal o causal («mientras…», «cuando…», «después de que…»).',
        conditions: 'Participio anartro en genitivo concordando con sustantivo/pronombre en genitivo ajeno al sujeto/objeto principal.',
        bibleExample: 'πολλῶν δὲ ἐρχομένων («mientras venían muchos»).',
        textualEvidence: `${nearbyGenNoun.greekForm} («${nearbyGenNoun.glossEs}») + ${pt.greekForm} («${pt.glossEs}»)`,
        exceptions: 'A veces el sustantivo y participio en genitivo modifican simplemente a otro nombre en genitivo (no son absolutos).',
        commonMistakes: 'Asumir que todo par genitivo + participio es genitivo absoluto sin comprobar su independencia.',
        canProve: 'Coincidencia morfológica compatible con una cláusula participial de trasfondo.',
        cannotProve: 'El matiz exacto (tiempo vs causa vs concesión) ni independencia total sin verificar la cláusula principal.'
      });
    }
  }

  // 4. Participios (atributivos/sustantivados vs circunstanciales)
  const ptcps = words.filter((w) => getWordPos(w, wordMap.get(w.id)) === 'ptcp');
  if (ptcps.length) {
    const subst = ptcps.filter((w) => hasPrecedingArticle(words, wordMap, words.indexOf(w)));
    const circ = ptcps.filter((w) => !hasPrecedingArticle(words, wordMap, words.indexOf(w)));
    if (subst.length) {
      add({
        id: 'gr_subst_participle',
        name: 'Participio articular (atributivo o sustantivado)',
        language: 'greek',
        relatedRuleId: 'participio_usos',
        wordIds: subst.map((w) => w.id),
        snippet: subst.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'Morfología + presencia de artículo',
          summary: `${subst.length} participio(s) precedido(s) de artículo determinado.`,
          factors: ['Artículo + participio en secuencia']
        }),
        technicalDef: 'Participio regido por artículo determinado que identifica o clasifica a un referente («el que…», «el cual es…»).',
        simpleDef: 'Un verbo con artículo delante que funciona como nombre o etiqueta descriptiva: «el que cree», «el que es».',
        conditions: 'Artículo determinado inmediatamente delante (o con modificador intercalado) del participio.',
        bibleExample: 'πᾶς ὁ πιστεύων («todo el que cree», Juan 3:16).',
        textualEvidence: subst.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'El artículo puede separar al participio del sustantivo al que modifica (uso atributivo).',
        commonMistakes: 'Traducirlo como verbo principal independiente ignorando el artículo.',
        canProve: 'Que el participio cumple función nominal o atributiva dentro del sintagma.',
        cannotProve: 'Tiempo absoluto independiente del verbo principal.'
      });
    }
    if (circ.length && !genPtcps.length) {
      add({
        id: 'gr_circ_participle',
        name: 'Participio anartro (circunstancial o perifrástico)',
        language: 'greek',
        relatedRuleId: 'participio_usos',
        wordIds: circ.map((w) => w.id),
        snippet: circ.slice(0, 3).map((w) => w.greekForm).join(' · '),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'Morfología',
          summary: `${circ.length} participio(s) sin artículo en el versículo.`,
          factors: ['Participio sin artículo precedente']
        }),
        technicalDef: 'Participio adverbial que añade circunstancias de tiempo, modo, medio, causa, condición o concesión al verbo principal.',
        simpleDef: 'Explica el cuándo, cómo, por qué o mientras ocurre la acción principal.',
        conditions: 'Participio sin artículo determinado en relación con un verbo finito.',
        bibleExample: 'προσδεχόμενοι τὴν μακαρίαν ἐλπίδα («esperando la dichosa esperanza», Tito 2:13).',
        textualEvidence: circ.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
        exceptions: 'Combinado con εἰμί puede formar una construcción perifrástica.',
        commonMistakes: 'Traducir el participio siempre como gerundio («-ndo») aunque el contexto pida «cuando/porque/al».',
        canProve: 'Dependencia sintáctica respecto al verbo o núcleo de la cláusula.',
        cannotProve: 'Una única relación lógica (tiempo vs causa vs concesión) sin leer el contexto.'
      });
    }
  }

  // 5. Infinitivo articular
  for (let i = 0; i < words.length - 1; i++) {
    const inf = words[i + 1];
    if (getWordPos(inf, wordMap.get(inf.id)) !== 'inf') continue;
    const prev = words[i];
    if (isGreekArticle(prev, wordMap.get(prev.id))) {
      const prev2 = i > 0 ? words[i - 1] : null;
      const isPrep = prev2 && getWordPos(prev2, wordMap.get(prev2.id)) === 'prep';
      add({
        id: 'gr_articular_inf',
        name: isPrep ? 'Infinitivo articular con preposición' : 'Infinitivo sustantivado',
        language: 'greek',
        relatedRuleId: 'infinitivo_articular_tiempo',
        wordIds: isPrep ? [prev2.id, prev.id, inf.id] : [prev.id, inf.id],
        snippet: `${isPrep ? `${prev2.greekForm} ` : ''}${prev.greekForm} ${inf.greekForm}`,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Morfología + secuencia sintáctica',
          summary: 'Artículo neutro seguido directamente de infinitivo.',
          factors: [isPrep ? `Preposición: ${prev2.greekForm}` : 'Sin preposición inmediata', `Infinitivo: ${inf.greekForm}`]
        }),
        technicalDef: 'El artículo neutro sustantiva el infinitivo; con preposiciones (ἐν, διά, εἰς, πρός, πρό, μετά) forma cláusulas adverbiales compactas.',
        simpleDef: 'Atajo griego para decir «al hacer», «porque hizo», «antes de hacer» o «para hacer».',
        conditions: 'Artículo neutro (τό/τοῦ/τῷ) + infinitivo.',
        bibleExample: 'ἐν τῷ ἐλθεῖν («al venir / mientras venía»).',
        textualEvidence: `${isPrep ? `${prev2.greekForm} ` : ''}${prev.greekForm} ${inf.greekForm}`,
        exceptions: 'El sujeto del infinitivo suele aparecer en acusativo dentro de la misma construcción.',
        commonMistakes: 'Traducir el artículo neutro literalmente como «el» delante del verbo.',
        canProve: 'Que el infinitivo opera como sustantivo verbal regido por el artículo o la preposición.',
        cannotProve: 'El sujeto si no figura un acusativo expreso.'
      });
    }
  }

  // 6. Cláusulas con genitivo o dativo sin preposición (solo si hay muestra clara)
  const bareDatives = words.filter((w, i) => {
    const m = wordMap.get(w.id);
    if (getWordCase(w, m) !== 'dat' || !['noun', 'pron'].includes(getWordPos(w, m))) return false;
    const prev = i > 0 ? words[i - 1] : null;
    const prev2 = i > 1 ? words[i - 2] : null;
    const underPrep = (prev && getWordPos(prev, wordMap.get(prev.id)) === 'prep')
      || (prev && isGreekArticle(prev, wordMap.get(prev.id)) && prev2 && getWordPos(prev2, wordMap.get(prev2.id)) === 'prep');
    return !underPrep;
  });
  if (bareDatives.length) {
    add({
      id: 'gr_bare_dative',
      name: 'Dativo sin preposición (evaluar destinatario / instrumento / locativo)',
      language: 'greek',
      relatedRuleId: 'caso_dativo',
      wordIds: bareDatives.map((w) => w.id),
      snippet: bareDatives.slice(0, 3).map((w) => w.greekForm).join(' · '),
      evidence: createEvidenceRecord({
        type: EVIDENCE_TYPES.POSSIBILITY,
        source: 'Morfología (caso dativo sin preposición previa)',
        summary: `${bareDatives.length} sustantivo/pronombre en dativo sin preposición inmediata.`,
        factors: ['Ausencia de preposición inmediatamente antes del dativo']
      }),
      technicalDef: 'Un dativo simple puede desempeñar función de destinatario/interés (objeto indirecto), instrumental (medio/causa/modo) o locativo (esfera/lugar/tiempo).',
      simpleDef: 'Como no lleva preposición delante, el contexto decide si conviene traducir «a/para», «con/por» o «en».',
      conditions: 'Sustantivo o pronombre en caso dativo sin preposición rectora inmediata.',
      bibleExample: 'τῷ κυρίῳ μου (Salmo 110:1 LXX) · τῇ χάριτι (Efesios 2:8).',
      textualEvidence: bareDatives.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
      exceptions: 'Un verbo específico puede regir dativo léxicamente (p. ej. πιστεύω, ἀκολουθέω, δουλεύω).',
      commonMistakes: 'Asumir automáticamente «en» o «para» sin comprobar la valencia del verbo.',
      canProve: 'Que el término está morfológicamente en dativo.',
      cannotProve: 'Un único valor semántico (instrumental vs interés vs locativo) sin analizar el verbo y contexto.'
    });
  }

  // 7. Cláusulas condicionales / finales
  const hasHina = words.some((w) => normGr(w.greekForm) === 'ινα' || normGr(w.greekForm) === 'οπως');
  if (hasHina) {
    add({
      id: 'gr_purpose_clause',
      name: 'Cláusula con ἵνα / ὅπως (propósito, resultado o contenido)',
      language: 'greek',
      relatedRuleId: 'clausulas_proposito_resultado',
      wordIds: words.filter((w) => ['ινα', 'οπως'].includes(normGr(w.greekForm))).map((w) => w.id),
      snippet: words.filter((w) => ['ινα', 'οπως'].includes(normGr(w.greekForm))).map((w) => w.greekForm).join(', '),
      evidence: createEvidenceRecord({
        type: EVIDENCE_TYPES.DIRECT,
        source: 'Texto fuente / conjunción subordinante',
        summary: 'Presencia de ἵνα u ὅπως introduciendo cláusula subordinada.',
        factors: ['Conjunción subordinante detectada']
      }),
      technicalDef: 'Construcción subordinada habitualmente con subjuntivo que expresa propósito («para que»), resultado consecutivo, contenido tras verbos de petición o exhortación.',
      simpleDef: 'Responde a «¿para qué?» o introduce lo que alguien pide o busca.',
      conditions: 'Conjunción ἵνα / ὅπως en la cláusula.',
      bibleExample: 'ἵνα πᾶς ὁ πιστεύων… (Juan 3:16).',
      textualEvidence: 'ἵνα / ὅπως presente en este versículo.',
      exceptions: 'No todo ἵνα es propósito estricto; puede introducir contenido epexegético o resultado.',
      commonMistakes: 'Traducir siempre ἵνα como propósito intencional fuerte.',
      canProve: 'Relación de subordinación respecto a la cláusula matriz.',
      cannotProve: 'La distinción fina entre propósito y resultado sin leer el contexto.'
    });
  }

  const hasCond = words.some((w) => ['ει', 'εαν'].includes(normGr(w.greekForm)));
  if (hasCond) {
    add({
      id: 'gr_conditional',
      name: 'Oración condicional (εἰ / ἐάν)',
      language: 'greek',
      relatedRuleId: 'oraciones_condicionales',
      wordIds: words.filter((w) => ['ει', 'εαν'].includes(normGr(w.greekForm))).map((w) => w.id),
      snippet: words.filter((w) => ['ει', 'εαν'].includes(normGr(w.greekForm))).map((w) => w.greekForm).join(', '),
      evidence: createEvidenceRecord({
        type: EVIDENCE_TYPES.DIRECT,
        source: 'Texto fuente',
        summary: 'Partícula condicional εἰ o ἐάν presente.',
        factors: ['Conjunción condicional detectada']
      }),
      technicalDef: 'Prótasis condicional cuyo grado de suposición (1.ª, 2.ª o 3.ª clase) depende de la partícula y el modo verbal.',
      simpleDef: 'Plantea una condición («si…») que lleva a una consecuencia.',
      conditions: 'Presencia de εἰ o ἐάν.',
      bibleExample: 'εἰ υἱὸς εἶ τοῦ θεοῦ (Mateo 4:3).',
      textualEvidence: words.filter((w) => ['ει', 'εαν'].includes(normGr(w.greekForm))).map((w) => `${w.greekForm}`).join(', '),
      exceptions: 'En 1.ª clase («εἰ + indicativo»), «supuesto como real» no implica que el autor crea necesariamente que sea verdad.',
      commonMistakes: 'Traducir toda condicional de 1.ª clase como «puesto que» o «ya que» automáticamente.',
      canProve: 'Existencia de una estructura lógica condición-consecuencia.',
      cannotProve: 'La veracidad factual de la condición sin apoyo contextual.'
    });
  }

  // 8. Negación enfática οὐ μή
  for (let i = 0; i < words.length - 1; i++) {
    if (normGr(words[i].greekForm) === 'ου' && normGr(words[i + 1].greekForm) === 'μη') {
      add({
        id: 'gr_double_neg',
        name: 'Negación enfática (οὐ μή)',
        language: 'greek',
        relatedRuleId: 'adverbios_negaciones',
        wordIds: [words[i].id, words[i + 1].id],
        snippet: `${words[i].greekForm} ${words[i + 1].greekForm}`,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.DIRECT,
          source: 'Secuencia léxica',
          summary: 'Doble negación griega enfática (no se cancelan entre sí).',
          factors: ['Secuencia consecutiva οὐ + μή']
        }),
        technicalDef: 'Construcción de negación reforzada, normalmente con subjuntivo aoristo o futuro indicativo.',
        simpleDef: 'Equivale a «de ningún modo», «nunca jamás» o «ciertamente no».',
        conditions: 'οὐ seguido de μή.',
        bibleExample: 'οὐ μὴ ἀπόλωνται («jamás perecerán», Juan 10:28).',
        textualEvidence: `${words[i].greekForm} ${words[i + 1].greekForm}`,
        exceptions: 'Ninguna en cuanto a no cancelarse: siempre niega con énfasis.',
        commonMistakes: 'Aplicar lógica española/matemática pensando que dos negaciones afirman.',
        canProve: 'Énfasis retórico de negación.',
        cannotProve: 'Por sí sola un matiz dogmático ajeno al verbo negado.'
      });
    }
  }

  // 9. Construcción perifrástica (εἰμί + participio)
  const copulaWords = words.filter((w) => isCopulaVerb(w, wordMap.get(w.id)));
  if (copulaWords.length && ptcps.length) {
    const nearbyPtcp = ptcps.find((pt) => copulaWords.some((cw) => Math.abs(words.indexOf(pt) - words.indexOf(cw)) <= 4));
    if (nearbyPtcp) {
      const cw = copulaWords.find((c) => Math.abs(words.indexOf(nearbyPtcp) - words.indexOf(c)) <= 4);
      add({
        id: 'gr_periphrastic',
        name: 'Posible construcción perifrástica (εἰμί + participio)',
        language: 'greek',
        relatedRuleId: 'construccion_perifrastica',
        wordIds: [cw.id, nearbyPtcp.id],
        snippet: `${cw.greekForm} … ${nearbyPtcp.greekForm}`,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.POSSIBILITY,
          source: 'Morfología + proximidad léxica',
          summary: 'Verbo εἰμί próximo a un participio en la misma cláusula.',
          factors: [`Verbo: ${cw.greekForm}`, `Participio: ${nearbyPtcp.greekForm}`]
        }),
        technicalDef: 'Combinación de verbo copulativo εἰμί + participio (presente o perfecto) funcionando como una unidad predicativa para destacar acción continua o estado resultante.',
        simpleDef: 'Dos palabras trabajan juntas como «estaba enseñando» o «ha quedado escrito», dando mayor relieve a la duración o al estado firme.',
        conditions: 'Forma finita de εἰμί acompañada de participio concordante (habitualmente anartro).',
        bibleExample: 'ἦν διδάσκων («estaba enseñando», Marcos 1:22) · ἐστὶν γεγραμμένον («está escrito»).',
        textualEvidence: `${cw.greekForm} («${cw.glossEs}») + ${nearbyPtcp.greekForm} («${nearbyPtcp.glossEs}»)`,
        exceptions: 'Si el participio lleva artículo o actúa como predicado adjetival independiente, no es una perífrasis verbal.',
        commonMistakes: 'Traducir por separado «era» y luego el participio cuando juntos forman un solo verbo compuesto.',
        canProve: 'Proximidad morfológica compatible con predicación perifrástica.',
        cannotProve: 'Un énfasis místico especial si en ese autor la perífrasis es ya un giro estilístico habitual (como en Lucas/Hechos).'
      });
    }
  }

  // 10. Prohibición con μή + imperativo / subjuntivo
  const meWords = words.filter((w) => normGr(w.greekForm) === 'μη');
  if (meWords.length) {
    const prohibTarget = words.find((w) => {
      const m = wordMap.get(w.id);
      const moodRaw = String(m?.moodEs || w.morphAnalysisEs || '').toLowerCase();
      return moodRaw.includes('imperativ') || moodRaw.includes('subjuntiv');
    });
    if (prohibTarget) {
      add({
        id: 'gr_prohibition',
        name: 'Prohibición o negación modal (μή + imperativo / subjuntivo)',
        language: 'greek',
        relatedRuleId: 'prohibiciones_imperativo_subjuntivo',
        wordIds: [...meWords.map((w) => w.id), prohibTarget.id],
        snippet: `${meWords[0].greekForm} … ${prohibTarget.greekForm}`,
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'Morfología + partícula μή',
          summary: 'Partícula μή combinada con verbo en modo imperativo o subjuntivo.',
          factors: [`Negación: ${meWords[0].greekForm}`, `Verbo modal: ${prohibTarget.greekForm}`]
        }),
        technicalDef: 'Las prohibiciones directas en griego suelen usar μή + imperativo presente (a menudo «deja de hacer» o norma general) o μή + subjuntivo aoristo («no comiences / no hagas»).',
        simpleDef: 'Indica una orden negativa («no hagas»); el tiempo griego ayuda a distinguir entre frenar algo en marcha o evitar realizar el acto.',
        conditions: 'Presencia de μή con verbo en imperativo o subjuntivo.',
        bibleExample: 'μὴ φοβοῦ («no sigas teniendo miedo», Lucas 1:30) · μὴ εἰσενέγκῃς («no nos metas», Mateo 6:13).',
        textualEvidence: `${meWords[0].greekForm} + ${prohibTarget.greekForm} («${prohibTarget.glossEs}»)`,
        exceptions: 'No todo μή + imperativo presente exige «deja de…» si el destinatario aún no ha empezado la acción (prohibición general).',
        commonMistakes: 'Aplicar rígidamente la regla de «deja de hacer» sin comprobar si la escena muestra que la acción ya estaba ocurriendo.',
        canProve: 'Que se trata de una negación volitiva o modal (no una simple negación factual con οὐ).',
        cannotProve: 'Por pura morfología que la persona ya estaba cometiendo la falta si el contexto indica prevención general.'
      });
    }
  }

  // 11. Voz pasiva
  const passiveVerbs = words.filter((w) => {
    const m = wordMap.get(w.id);
    const vRaw = String(m?.voiceEs || w.morphAnalysisEs || '').toLowerCase();
    return vRaw.includes('pasiv') && !vRaw.includes('media/pasiva');
  });
  if (passiveVerbs.length) {
    add({
      id: 'gr_passive_voice',
      name: 'Voz pasiva (sujeto paciente y posible agente implícito)',
      language: 'greek',
      relatedRuleId: 'voces_verbales',
      wordIds: passiveVerbs.map((w) => w.id),
      snippet: passiveVerbs.slice(0, 3).map((w) => w.greekForm).join(' · '),
      evidence: createEvidenceRecord({
        type: EVIDENCE_TYPES.DIRECT,
        source: 'Morfología verbal griega',
        summary: `${passiveVerbs.length} forma(s) explícitamente marcada(s) en voz pasiva.`,
        factors: ['Etiqueta morfológica de voz pasiva']
      }),
      technicalDef: 'Voz pasiva explícita (frecuente en aoristo y futuro pasivos en -θη-): el sujeto sintáctico recibe la acción. Si no hay agente expreso con ὑπό + genitivo, puede ser un «pasivo divino» o general.',
      simpleDef: 'El protagonista recibe la acción («fue creado», «fueron perdonados»). Si no se nombra quién la hizo, el contexto sugiere al agente.',
      conditions: 'Verbo o participio con morfología explícitamente pasiva.',
      bibleExample: 'ἐν αὐτῷ ἐκτίσθη τὰ πάντα («en él fueron creadas todas las cosas», Colosenses 1:16).',
      textualEvidence: passiveVerbs.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
      exceptions: 'Algunos verbos deponentes pasivos (como ἀπεκρίθη «respondió» o ἐπορεύθη «fue») tienen forma pasiva pero significado léxico activo.',
      commonMistakes: 'Traducir un deponente pasivo como pasivo artificial o suponer agente divino cuando el contexto habla de otro agente humano.',
      canProve: 'La forma flexiva pasiva (o deponente de forma pasiva) del verbo.',
      cannotProve: 'La identidad del agente si este no aparece explícito en la cláusula.'
    });
  }

  // 12. Cláusula relativa
  const relProns = words.filter((w) => {
    const m = wordMap.get(w.id);
    const posRaw = String(m?.classEs || m?.typeEs || w.morphAnalysisEs || '').toLowerCase();
    return posRaw.includes('relativo') || ['ος', 'η', 'ο', 'ου', 'ης', 'ω', 'ον', 'ην', 'οι', 'αι', 'α', 'ων', 'οις', 'αις', 'ους', 'ας', 'οστις', 'ητις', 'οτι'].includes(normGr(w.greekForm)) && posRaw.includes('pronom');
  });
  if (relProns.length) {
    add({
      id: 'gr_relative_clause',
      name: 'Cláusula relativa (ὅς, ἥ, ὅ / ὅστις)',
      language: 'greek',
      relatedRuleId: 'pronombres_demostrativos_relativos',
      wordIds: relProns.map((w) => w.id),
      snippet: relProns.slice(0, 3).map((w) => w.greekForm).join(' · '),
      evidence: createEvidenceRecord({
        type: EVIDENCE_TYPES.DIRECT,
        source: 'Morfología / MACULA',
        summary: `${relProns.length} pronombre(s) relativo(s) en el versículo.`,
        factors: ['Pronombre relativo detectado']
      }),
      technicalDef: 'El pronombre relativo toma género y número de su antecedente, pero su caso corresponde normalmente a su función dentro de la cláusula subordinada (salvo atracción de caso).',
      simpleDef: 'Une una descripción adicional («quien», «el cual», «lo que») a un nombre ya mencionado antes.',
      conditions: 'Presencia de pronombre relativo ὅς/ἥ/ὅ o ὅστις.',
      bibleExample: 'ὅς ἐστιν εἰκὼν τοῦ θεοῦ («el cual es imagen de Dios», Colosenses 1:15).',
      textualEvidence: relProns.map((w) => `${w.greekForm} («${w.glossEs}»)`).join(', '),
      exceptions: 'A veces el pronombre relativo atrae el caso del antecedente (atracción del relativo), o carece de antecedente expreso («el que…»).',
      commonMistakes: 'Confundir el relativo ὅ/ἥ (con espíritu áspero y acento) con el artículo ὁ/ἡ, o perder de vista su antecedente.',
      canProve: 'Relación de subordinación descriptiva o definitoria respecto a un referente.',
      cannotProve: 'Por sí sola cuál de dos antecedentes cercanos del mismo género es el aludido sin análisis discursivo.'
    });
  }

  // 13. Hebraísmos en la Septuaginta (LXX)
  if (words[0]?.corpusSource === 'LXX') {
    const firstNorm = normGr(words[0]?.greekForm || '');
    const secondNorm = normGr(words[1]?.greekForm || '');
    const hasKaiEgeneto = firstNorm === 'και' && ['εγενετο', 'ειπεν', 'εποιησεν', 'εγενηθη'].includes(secondNorm);
    const hasLegonQuote = words.some((w) => normGr(w.greekForm) === 'λεγων' || normGr(w.greekForm) === 'λεγοντες');
    const hasEnCheiri = words.some((w, idx) => normGr(w.greekForm) === 'εν' && words[idx + 1] && normGr(words[idx + 1].greekForm).startsWith('χειρ'));
    if (hasKaiEgeneto || hasLegonQuote || hasEnCheiri) {
      add({
        id: 'gr_lxx_hebraism',
        name: 'Hebraísmo o calco sintáctico de la Septuaginta (LXX)',
        language: 'greek',
        relatedRuleId: 'orden_palabras_prominencia',
        wordIds: hasKaiEgeneto ? [words[0].id, words[1].id] : [],
        snippet: hasKaiEgeneto ? `${words[0].greekForm} ${words[1].greekForm}` : (hasEnCheiri ? 'ἐν χειρί' : 'λέγων (calco de לֵאמֹר)'),
        evidence: createEvidenceRecord({
          type: EVIDENCE_TYPES.GROUNDED,
          source: 'Sintaxis comparada LXX ↔ Hebreo',
          summary: 'Giro griego moldeado literalmente sobre la sintaxis hebrea subyacente.',
          factors: [
            hasKaiEgeneto ? 'Inicio narrativo καί + verbo (calco de wayyiqtol)' : '',
            hasLegonQuote ? 'Participio λέγων citativo (calco de לֵאמֹר)' : '',
            hasEnCheiri ? 'Locución ἐν χειρί («por medio de»)' : ''
          ].filter(Boolean)
        }),
        technicalDef: 'Calco sintáctico o semántico en el griego de la LXX por traducción fiel palabra por palabra del original hebreo (parataxis con καί, verbos en posición inicial VSO, λέγων introduciendo cita directa tras לֵאמֹר).',
        simpleDef: 'El traductor griego conservó el sabor del hebreo original, como empezar seguido con «y aconteció / y dijo» o usar «diciendo» para abrir comillas.',
        conditions: 'Texto de la Septuaginta con marcadores sintácticos heredados del hebreo.',
        bibleExample: 'καὶ εἶπεν ὁ θεός (Génesis 1:3 LXX) · λέγων (calco de לֵאמֹר).',
        textualEvidence: 'Compárese directamente con la edición Hebreo Masorético (WLC) de este mismo versículo.',
        exceptions: 'Con el tiempo varios de estos giros pasaron también al estilo bíblico del Nuevo Testamento (especialmente Lucas/Hechos y Apocalipsis).',
        commonMistakes: 'Leer estos giros como griego clásico elegante sin notar el trasfondo hebreo.',
        canProve: 'Influencia directa de la estructura hebrea en el estilo griego de la traducción.',
        cannotProve: 'Un error gramatical, ya que era un recurso deliberado de fidelidad literal en la LXX.'
      });
    }
  }

  // Ensure curated pasajes metadata is available cleanly if bookId matches
  void bookId; void chapterKey; void verseKey;
  return out;
}

/**
 * Motor E: Análisis semántico contextual.
 * Distingue explícitamente el significado de diccionario (léxico) del
 * significado contextual en el versículo actual.
 */
export function buildSemanticAnalysis({
  word,
  macula = null,
  strongEntry = null,
  concReport = null
} = {}) {
  if (!word) return null;
  const isHeb = word.corpusSource === 'HEB';
  const rawStrong = strongEntry ? formatStrongEntrySpanish(strongEntry) : '';
  const defLine = rawStrong.split('\n').find((l) => l.startsWith('Definición:')) || '';
  const useLine = rawStrong.split('\n').find((l) => l.startsWith('Uso / traducción:')) || '';
  const lexicalSummary = defLine ? defLine.replace(/^Definición:\s*/, '').trim() : '';
  const translationRange = useLine ? useLine.replace(/^Uso \/ traducción:\s*/, '').trim() : '';

  const semanticDomains = [];
  if (macula?.domain) semanticDomains.push({ label: 'Dominio (LN)', value: macula.domain });
  if (macula?.louwNida) semanticDomains.push({ label: 'Louw-Nida', value: macula.louwNida });
  if (!macula && word.ntBridge?.domain) {
    semanticDomains.push({ label: 'Dominio (LN · ref. NT)', value: word.ntBridge.domain });
  }
  if (!macula && word.ntBridge?.louwNida) {
    semanticDomains.push({ label: 'Louw-Nida (ref. NT)', value: word.ntBridge.louwNida });
  }
  if (macula?.lexdomain) semanticDomains.push({ label: 'Dominio léxico (SDBH)', value: macula.lexdomain });
  if (macula?.coredomain) semanticDomains.push({ label: 'Dominio central', value: macula.coredomain });
  if (macula?.sdbh) semanticDomains.push({ label: 'Código SDBH', value: macula.sdbh });
  if (macula?.sensenumber) semanticDomains.push({ label: 'N.º de acepción', value: macula.sensenumber });

  const totalOcc = concReport
    ? concReport.otVerseCount + concReport.ntVerseCount
    : (word.otherLxxUses?.totalInGenesis || 0);

  const ntOccNote = !macula && word.ntBridge?.ntOccCount
    ? ` En el Nuevo Testamento griego este lema aparece ${word.ntBridge.ntOccCount} vez/veces${word.ntBridge.ntSample?.ref ? ` (p. ej. ${word.ntBridge.ntSample.ref})` : ''}.`
    : '';
  const contextualNote = `En este pasaje el interlineal vierte «${word.glossEs || 'sin dato'}». No todas las acepciones registradas en el diccionario Strong aplican simultáneamente: el sentido válido aquí queda restringido por la sintaxis y el contexto inmediato.${ntOccNote}`;

  const hasMaculaSemantic = Boolean(macula && (macula.domain || macula.louwNida || macula.lexdomain || macula.coredomain || macula.sdbh));
  const hasNtBridgeSemantic = Boolean(!macula && (word.ntBridge?.domain || word.ntBridge?.louwNida));
  const hasSemanticDomain = semanticDomains.length > 0;
  const evType = (hasMaculaSemantic || lexicalSummary)
    ? EVIDENCE_TYPES.DIRECT
    : hasNtBridgeSemantic
      ? EVIDENCE_TYPES.GROUNDED
      : EVIDENCE_TYPES.UNDETERMINED;

  return {
    language: isHeb ? 'hebrew' : 'greek',
    strongCode: word.strongsId || strongEntry?.code || '',
    contextualGloss: word.glossEs || 'sin dato',
    lexicalSummary,
    translationRange,
    semanticDomains,
    totalOccurrences: totalOcc,
    bookOccurrences: word.otherLxxUses?.totalInGenesis || 0,
    contextualNote,
    warning: 'Advertencia semántica: el significado de diccionario reúne todos los usos posibles de un lema; evitar la falacia de «totalidad de significados» en un solo versículo.',
    evidence: createEvidenceRecord({
      type: evType,
      source: hasMaculaSemantic
        ? `Strong ${word.strongsId || ''} + ${macula?.edition === 'WLC' ? 'SDBH/WLC' : 'Louw-Nida/Nestle 1904'}`.trim()
        : hasNtBridgeSemantic
          ? `Strong ${word.strongsId || ''} + Léxico NT (Nestle 1904 · referencia léxica)`.trim()
          : (lexicalSummary ? `Diccionario Strong (${word.strongsId || ''})` : 'Solo glosa interlineal'),
      summary: hasMaculaSemantic
        ? `Dominios semánticos documentados (${semanticDomains.length}) y entrada léxica.`
        : hasNtBridgeSemantic
          ? `Dominios semánticos compartidos del NT griego (${semanticDomains.length}) como referencia léxica.`
          : (lexicalSummary ? 'Entrada léxica Strong disponible; sin código de dominio semántico para este token.' : 'Solo se dispone de la glosa contextual del interlineal.'),
      factors: [
        lexicalSummary ? 'Definición Strong disponible' : 'Sin entrada Strong cargada aún',
        hasMaculaSemantic
          ? `${semanticDomains.length} campo(s) semántico(s) MACULA`
          : hasNtBridgeSemantic
            ? `${semanticDomains.length} campo(s) Louw-Nida compartidos con NT griego`
            : 'Sin códigos de dominio semántico'
      ]
    })
  };
}
