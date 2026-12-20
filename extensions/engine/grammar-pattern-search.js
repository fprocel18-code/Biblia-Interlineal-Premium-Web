/**
 * Buscador universal de estructuras gramaticales paralelas (Griego Koiné y Hebreo Bíblico).
 * 100 % local, determinístico, reproducible y doctrinalmente neutral.
 * Clasifica resultados en: COINCIDENCIA_EXACTA, COINCIDENCIA_ALTA,
 * COINCIDENCIA_PARCIAL y PARALELO_CONTEXTUAL.
 */
import { parseGreekMorphology } from '../../js/grammar-engine/greek/greek-morphology.js';
import { parseHebrewMorphology } from '../../js/grammar-engine/hebrew/hebrew-morphology.js';
import { buildVerseWordDataList } from '../../js/ccat-parser.js';

export const MATCH_CLASSES = Object.freeze({
  EXACT: 'COINCIDENCIA_EXACTA',
  HIGH: 'COINCIDENCIA_ALTA',
  PARTIAL: 'COINCIDENCIA_PARCIAL',
  CONTEXTUAL: 'PARALELO_CONTEXTUAL'
});

/**
 * Construye una firma morfológica normalizada por idioma sin mezclar categorías
 * griegas y hebreas.
 */
export function buildMorphToken(word, language) {
  return language === 'hebrew' ? parseHebrewMorphology(word) : parseGreekMorphology(word);
}

/**
 * Catálogo general de patrones estructurales predefinidos (reutilizables en cualquier libro).
 * Ningún patrón está diseñado para un versículo privilegiado.
 */
export const BUILTIN_PATTERNS = Object.freeze([
  // Griego Koiné
  {
    id: 'gr_anarthrous_pred_cop',
    language: 'greek',
    label: 'Predicado nominal sin artículo antes de verbo copulativo',
    category: 'SINTAXIS_CLAUSAL',
    description: 'Sustantivo/adjetivo nominativo sin artículo seguido de verbo copulativo (εἰμί, γίγνομαι, ὑπάρχω).',
    requiredFeatures: ['hasNominalNom', 'hasNoArticleBefore', 'hasCopulativeAfter'],
    optionalFeatures: ['hasArticularNomAfter'],
    matcher: (tokens) => findGreekAnarthrousPredCop(tokens)
  },
  {
    id: 'gr_art_kai_single',
    language: 'greek',
    label: 'Artículo único + término + καί + término sin artículo',
    category: 'CONSTRUCCION',
    description: 'Secuencia sintáctica de un único artículo concordando en caso con dos términos unidos por καί.',
    requiredFeatures: ['hasArticle', 'hasKai', 'sameCaseTerms', 'noSecondArticle'],
    optionalFeatures: ['bothSingular', 'bothNonProper'],
    matcher: (tokens) => findGreekArtKai(tokens)
  },
  {
    id: 'gr_genitive_chain',
    language: 'greek',
    label: 'Sustantivo + modificador en genitivo (sin preposición)',
    category: 'SINTAXIS_NOMINAL',
    description: 'Cadena adnominal de sustantivo/participio seguido de término en caso genitivo.',
    requiredFeatures: ['headNominal', 'dependentGenitive', 'noPrepBefore'],
    optionalFeatures: ['actionHeadNoun'],
    matcher: (tokens) => findGreekGenitiveChain(tokens)
  },
  {
    id: 'gr_prep_phrase',
    language: 'greek',
    label: 'Sintagma preposicional (Preposición + caso regido)',
    category: 'SINTAXIS_PREPOSICIONAL',
    description: 'Preposición seguida de sustantivo/pronombre en genitivo, dativo o acusativo.',
    requiredFeatures: ['preposition', 'governedOblique'],
    optionalFeatures: ['noArticleInside'],
    matcher: (tokens) => findGreekPrepPhrase(tokens)
  },
  {
    id: 'gr_participle_construction',
    language: 'greek',
    label: 'Construcción participial (articular o circunstancial)',
    category: 'CONSTRUCCION',
    description: 'Participio griego en cualquier tiempo, voz y caso.',
    requiredFeatures: ['hasParticiple'],
    optionalFeatures: ['hasPrecedingArticle', 'inGenitive'],
    matcher: (tokens) => findGreekParticiple(tokens)
  },
  {
    id: 'gr_articular_infinitive',
    language: 'greek',
    label: 'Infinitivo articular (artículo neutro + infinitivo)',
    category: 'CONSTRUCCION',
    description: 'Artículo neutro (opcionalmente tras preposición) seguido de infinitivo.',
    requiredFeatures: ['neuterArticle', 'infinitive'],
    optionalFeatures: ['precedingPrep'],
    matcher: (tokens) => findGreekArticularInfinitive(tokens)
  },
  {
    id: 'gr_genitive_absolute',
    language: 'greek',
    label: 'Genitivo absoluto (nominal/pronombre + participio en genitivo)',
    category: 'CONSTRUCCION',
    description: 'Participio y referente ambos en genitivo sin preposición rectora.',
    requiredFeatures: ['genParticiple', 'genReferent', 'noPrep'],
    optionalFeatures: ['fullNumberGenderAgreement'],
    matcher: (tokens) => findGreekGenitiveAbsolute(tokens)
  },
  {
    id: 'gr_subj_verb_obj',
    language: 'greek',
    label: 'Sujeto (nom.) + verbo finito + objeto (acus.)',
    category: 'SINTAXIS_CLAUSAL',
    description: 'Cláusula transitiva con nominativo, verbo finito y acusativo sin preposición.',
    requiredFeatures: ['nominativeNominal', 'finiteVerb', 'accusativeDirect'],
    optionalFeatures: [],
    matcher: (tokens) => findGreekSVO(tokens)
  },

  // Hebreo Bíblico
  {
    id: 'heb_construct_chain',
    language: 'hebrew',
    label: 'Cadena en estado constructo (סְמִיכוּת)',
    category: 'SINTAXIS_NOMINAL',
    description: 'Uno o más términos en estado constructo unidos a un término absoluto siguiente.',
    requiredFeatures: ['constructToken', 'followingNominal'],
    optionalFeatures: ['hasArticleOnAbsolute'],
    matcher: (tokens) => findHebrewConstructChain(tokens)
  },
  {
    id: 'heb_et_direct_obj',
    language: 'hebrew',
    label: 'Objeto directo definido con marcador אֵת',
    category: 'SINTAXIS_VERBAL',
    description: 'Partícula DirObjM (אֵת) seguida de sustantivo o pronombre definido.',
    requiredFeatures: ['dirObjMarker', 'followingTarget'],
    optionalFeatures: ['hasFiniteVerbInClause'],
    matcher: (tokens) => findHebrewEtObj(tokens)
  },
  {
    id: 'heb_wayyiqtol_sequence',
    language: 'hebrew',
    label: 'Secuencia verbal narrativa Wayyiqtol',
    category: 'VERBOS',
    description: 'Verbo narrativo con vav consecutiva + imperfecto (CsI).',
    requiredFeatures: ['hasWayyiqtol'],
    optionalFeatures: ['hasExplicitSubject'],
    matcher: (tokens) => findHebrewWayyiqtol(tokens)
  },
  {
    id: 'heb_inf_abs_emphatic',
    language: 'hebrew',
    label: 'Infinitivo absoluto enfático (misma raíz)',
    category: 'CONSTRUCCION',
    description: 'Infinitivo absoluto seguido de verbo finito del mismo lema/Strong.',
    requiredFeatures: ['infAbs', 'finiteSameRoot'],
    optionalFeatures: [],
    matcher: (tokens) => findHebrewInfAbs(tokens)
  },
  {
    id: 'heb_nominal_verbless',
    language: 'hebrew',
    label: 'Cláusula nominal (sin verbo finito explícito)',
    category: 'SINTAXIS_CLAUSAL',
    description: 'Versículo sin verbo finito explícito donde sujeto y predicado se yuxtaponen.',
    requiredFeatures: ['noFiniteVerb', 'hasNominal'],
    optionalFeatures: ['hasPronoun'],
    matcher: (tokens) => findHebrewNominalClause(tokens)
  },
  {
    id: 'heb_elohim_sg_verb',
    language: 'hebrew',
    label: 'Sustantivo plural אֱלֹהִים + verbo 3.ª singular',
    category: 'CONCORDANCIA',
    description: 'Observación morfosintáctica de אֱלֹהִים (plural formal) junto a verbo 3.ª singular.',
    requiredFeatures: ['elohimPlural', 'verb3sg'],
    optionalFeatures: [],
    matcher: (tokens) => findHebrewElohimSg(tokens)
  }
]);

function hasArtBefore(tokens, idx, dist = 2) {
  for (let i = idx - 1; i >= Math.max(0, idx - dist); i--) {
    if (tokens[i].pos === 'article' && tokens[i].case === tokens[idx].case) return true;
    if (tokens[i].pos === 'verb' || tokens[i].pos === 'conjunction') break;
  }
  return false;
}

function hasPrepBefore(tokens, idx, dist = 3) {
  for (let i = idx - 1; i >= Math.max(0, idx - dist); i--) {
    if (tokens[i].pos === 'preposition') return tokens[i];
    if (tokens[i].pos === 'verb' || tokens[i].pos === 'conjunction') break;
  }
  return null;
}

function findGreekAnarthrousPredCop(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if ((t.pos !== 'noun' && t.pos !== 'adjective') || t.case !== 'nominativo') continue;
    if (hasArtBefore(tokens, i, 2)) continue;
    const copIdx = tokens.findIndex((c, idx) => idx > i && idx - i <= 3 && c.isCopulativeLemma);
    if (copIdx < 0) continue;
    const cop = tokens[copIdx];
    const artSubj = tokens.find((s, idx) => idx > copIdx && idx - copIdx <= 3 && s.case === 'nominativo' && s.pos === 'noun' && hasArtBefore(tokens, idx, 2));
    const shared = ['Nominal nominativo anartro preverbal', 'Verbo copulativo posterior'];
    if (artSubj) shared.push('Sujeto nominativo articulado posverbal');
    const differences = artSubj ? [] : ['Sin sujeto nominativo articulado inmediato después del verbo'];
    hits.push({
      matchedTokens: [t, cop, ...(artSubj ? [artSubj] : [])],
      matchClass: artSubj ? MATCH_CLASSES.EXACT : MATCH_CLASSES.HIGH,
      sharedFeatures: shared,
      differences,
      structureLabel: `${t.original} (anartro) + ${cop.original}${artSubj ? ` + … ${artSubj.original}` : ''}`
    });
  }
  return hits;
}

function findGreekArtKai(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    const art = tokens[i];
    if (art.pos !== 'article' || !art.case) continue;
    const kaiIdx = tokens.findIndex((t, idx) => idx > i + 1 && idx <= i + 4 && t.normalizedLemma === 'και');
    if (kaiIdx < 0 || kaiIdx + 1 >= tokens.length) continue;
    const term1 = tokens.slice(i + 1, kaiIdx).find((t) => t.pos === 'noun' || t.pos === 'participle' || t.pos === 'adjective');
    const term2 = tokens.slice(kaiIdx + 1, Math.min(tokens.length, kaiIdx + 3)).find((t) => t.pos === 'noun' || t.pos === 'participle' || t.pos === 'adjective' || t.pos === 'article');
    if (!term1 || !term2 || term2.pos === 'article') continue;
    if (term1.case !== art.case || term2.case !== art.case) continue;
    const bothSing = term1.number === 'singular' && term2.number === 'singular';
    const bothNonProper = !term1.isProper && !term2.isProper;
    const diffs = [];
    if (!bothSing) diffs.push('No ambos en singular (condición de excepción).');
    if (!bothNonProper) diffs.push('Incluye nombre propio (condición de excepción).');
    hits.push({
      matchedTokens: [art, term1, tokens[kaiIdx], term2],
      matchClass: bothSing && bothNonProper ? MATCH_CLASSES.EXACT : MATCH_CLASSES.PARTIAL,
      sharedFeatures: ['Artículo único', `Caso compartido (${art.case})`, 'Conjunción καί sin segundo artículo'],
      differences: diffs,
      structureLabel: `${art.original} ${term1.original} καί ${term2.original}`
    });
  }
  return hits;
}

function findGreekGenitiveChain(tokens) {
  const hits = [];
  for (let i = 1; i < tokens.length; i++) {
    const g = tokens[i];
    if (g.case !== 'genitivo' || g.pos === 'article' || g.pos === 'preposition') continue;
    if (hasPrepBefore(tokens, i, 2)) continue;
    const head = tokens.slice(Math.max(0, i - 3), i).reverse().find((h) => h.pos === 'noun' || h.pos === 'participle');
    if (!head) continue;
    const isExact = !hasArtBefore(tokens, i, 1) || head.pos === 'noun';
    hits.push({
      matchedTokens: [head, g],
      matchClass: isExact ? MATCH_CLASSES.HIGH : MATCH_CLASSES.PARTIAL,
      sharedFeatures: ['Núcleo nominal', 'Dependiente en genitivo sin preposición'],
      differences: head.pos === 'noun' ? [] : ['Núcleo es participio, no sustantivo'],
      structureLabel: `${head.original} … ${g.original} (gen.)`
    });
  }
  return hits;
}

function findGreekPrepPhrase(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].pos !== 'preposition') continue;
    const gov = tokens.slice(i + 1, Math.min(tokens.length, i + 4)).find(
      (n) => n.pos !== 'article' && (n.case === 'genitivo' || n.case === 'dativo' || n.case === 'acusativo')
    );
    if (!gov) continue;
    const artInside = tokens.slice(i + 1, tokens.indexOf(gov)).some((x) => x.pos === 'article');
    hits.push({
      matchedTokens: [tokens[i], gov],
      matchClass: MATCH_CLASSES.HIGH,
      sharedFeatures: [`Preposición (${tokens[i].lemma})`, `Caso regido (${gov.case})`],
      differences: artInside ? ['Incluye artículo entre preposición y nominal'] : ['Sin artículo (construcción anartra)'],
      structureLabel: `${tokens[i].original} … ${gov.original} (${gov.case})`
    });
  }
  return hits;
}

function findGreekParticiple(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    const p = tokens[i];
    if (p.pos !== 'participle') continue;
    const art = hasArtBefore(tokens, i, 2);
    hits.push({
      matchedTokens: [p],
      matchClass: art ? MATCH_CLASSES.EXACT : MATCH_CLASSES.HIGH,
      sharedFeatures: [`Participio (${p.tense || '—'}, ${p.voice || '—'}, ${p.case || '—'})`],
      differences: art ? ['Articular (atributivo o sustantivado)'] : ['Anartro (circunstancial/adverbial)'],
      structureLabel: `${art ? '[art.] ' : ''}${p.original}`
    });
  }
  return hits;
}

function findGreekArticularInfinitive(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    const inf = tokens[i];
    if (inf.pos !== 'infinitive') continue;
    const art = tokens.slice(Math.max(0, i - 3), i).reverse().find((t) => t.pos === 'article' && t.gender === 'neutro');
    if (!art) continue;
    const prep = hasPrepBefore(tokens, tokens.indexOf(art), 2);
    hits.push({
      matchedTokens: [...(prep ? [prep] : []), art, inf],
      matchClass: prep ? MATCH_CLASSES.EXACT : MATCH_CLASSES.HIGH,
      sharedFeatures: ['Artículo neutro', 'Infinitivo verbal', ...(prep ? [`Preposición (${prep.lemma})`] : [])],
      differences: prep ? [] : ['Sin preposición ante el artículo'],
      structureLabel: `${prep ? prep.original + ' ' : ''}${art.original} ${inf.original}`
    });
  }
  return hits;
}

function findGreekGenitiveAbsolute(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    const pt = tokens[i];
    if (pt.pos !== 'participle' || pt.case !== 'genitivo' || hasPrepBefore(tokens, i, 2)) continue;
    const head = tokens.find((t, idx) => idx !== i && Math.abs(idx - i) <= 3 && t.case === 'genitivo' && (t.pos === 'noun' || t.pos === 'pronoun') && !hasPrepBefore(tokens, idx, 2));
    if (!head) continue;
    const fullAgree = (!pt.number || !head.number || pt.number === head.number) && (!pt.gender || !head.gender || pt.gender === head.gender);
    hits.push({
      matchedTokens: [head, pt],
      matchClass: fullAgree ? MATCH_CLASSES.EXACT : MATCH_CLASSES.PARTIAL,
      sharedFeatures: ['Participio en genitivo', 'Referente en genitivo sin preposición'],
      differences: fullAgree ? [] : ['Concordancia incompleta en número o género'],
      structureLabel: `${head.original} ${pt.original}`
    });
  }
  return hits;
}

function findGreekSVO(tokens) {
  const subj = tokens.find((t) => t.case === 'nominativo' && t.pos === 'noun');
  const verb = tokens.find((t) => t.isFiniteVerb && !t.isCopulativeLemma);
  const obj = tokens.find((t, idx) => t.case === 'acusativo' && t.pos === 'noun' && !hasPrepBefore(tokens, idx, 2));
  if (!subj || !verb || !obj) return [];
  return [{
    matchedTokens: [subj, verb, obj],
    matchClass: MATCH_CLASSES.HIGH,
    sharedFeatures: ['Nominativo (sujeto candidato)', 'Verbo finito', 'Acusativo sin preposición (objeto candidato)'],
    differences: [],
    structureLabel: `${subj.original} · ${verb.original} · ${obj.original}`
  }];
}

function findHebrewConstructChain(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].state !== 'constructo') continue;
    const chain = [tokens[i]];
    let j = i + 1;
    while (j < tokens.length && chain.length < 5) {
      const next = tokens[j];
      if (next.pos === 'article') { chain.push(next); j++; continue; }
      if (next.pos === 'noun' || next.pos === 'adjective' || next.pos === 'numeral') {
        chain.push(next);
        if (next.state === 'constructo') { j++; continue; }
      }
      break;
    }
    if (chain.length >= 2) {
      hits.push({
        matchedTokens: chain,
        matchClass: chain.length >= 3 ? MATCH_CLASSES.EXACT : MATCH_CLASSES.HIGH,
        sharedFeatures: ['Estado constructo', `Cadena de ${chain.length} unidades`],
        differences: [],
        structureLabel: chain.map((c) => c.original).join(' ')
      });
      i = j;
    }
  }
  return hits;
}

function findHebrewEtObj(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].pos !== 'dir_obj_marker') continue;
    const target = tokens.slice(i + 1, Math.min(tokens.length, i + 4)).find((t) => t.pos === 'noun' || t.pos === 'pronoun');
    if (!target) continue;
    hits.push({
      matchedTokens: [tokens[i], target],
      matchClass: MATCH_CLASSES.EXACT,
      sharedFeatures: ['Marcador אֵת (DirObjM)', 'Sintagma nominal/pronominal definido'],
      differences: [],
      structureLabel: `${tokens[i].original} ${target.original}`
    });
  }
  return hits;
}

function findHebrewWayyiqtol(tokens) {
  const hits = [];
  for (const t of tokens) {
    if (t.pos === 'verb' && t.conjugation === 'wayyiqtol') {
      hits.push({
        matchedTokens: [t],
        matchClass: MATCH_CLASSES.EXACT,
        sharedFeatures: ['Conjugación wayyiqtol (vav consecutiva + imperfecto)', t.binyan ? `Binyan ${t.binyan}` : 'Verbo narrativo'],
        differences: [],
        structureLabel: `${t.original} (${t.binyan || 'verbo'})`
      });
    }
  }
  return hits;
}

function findHebrewInfAbs(tokens) {
  const hits = [];
  for (let i = 0; i < tokens.length; i++) {
    const inf = tokens[i];
    if (inf.conjugation !== 'infinitivo absoluto') continue;
    const mate = tokens.find(
      (v, idx) => idx !== i && Math.abs(idx - i) <= 3 && v.pos === 'verb' && v.conjugation !== 'infinitivo absoluto' &&
        ((v.strongsId && v.strongsId !== 'sin dato' && v.strongsId === inf.strongsId) ||
         (v.consonantalLemma && inf.consonantalLemma && v.consonantalLemma === inf.consonantalLemma))
    );
    if (!mate) continue;
    hits.push({
      matchedTokens: [inf, mate],
      matchClass: MATCH_CLASSES.EXACT,
      sharedFeatures: ['Infinitivo absoluto', 'Verbo finito de la misma raíz/Strong'],
      differences: [],
      structureLabel: `${inf.original} ${mate.original}`
    });
  }
  return hits;
}

function findHebrewNominalClause(tokens) {
  const finiteVerbs = tokens.filter((t) => t.pos === 'verb' && t.conjugation !== 'participio' && t.conjugation !== 'infinitivo constructo' && t.conjugation !== 'infinitivo absoluto');
  const nominals = tokens.filter((t) => t.pos === 'noun' || t.pos === 'pronoun' || t.pos === 'adjective');
  if (finiteVerbs.length > 0 || nominals.length < 2) return [];
  return [{
    matchedTokens: nominals.slice(0, 4),
    matchClass: MATCH_CLASSES.HIGH,
    sharedFeatures: ['Ausencia de verbo finito explícito', 'Yuxtaposición nominal'],
    differences: [],
    structureLabel: tokens.map((t) => t.original).join(' ')
  }];
}

function findHebrewElohimSg(tokens) {
  const e = tokens.find((t) => t.isElohimLikePlural);
  const v = tokens.find((t) => t.pos === 'verb' && t.number === 'singular' && t.person === '3');
  if (!e || !v) return [];
  return [{
    matchedTokens: [v, e],
    matchClass: MATCH_CLASSES.EXACT,
    sharedFeatures: ['אֱלֹהִים morfológicamente plural', 'Verbo finito en 3.ª singular'],
    differences: [],
    structureLabel: `${v.original} … ${e.original}`
  }];
}

/**
 * Busca coincidencias de un patrón (por ID predefinido o criterio morfológico libre)
 * en uno o varios libros cargados en memoria, sin filtrar por afinidad doctrinal.
 */
export function searchPatternsInBooks({
  books = [],
  patternId = null,
  customCriteria = null,
  maxResults = 150,
  sortBy = 'SCORE' // 'SCORE' | 'REF' | 'BOOK'
}) {
  const pattern = patternId ? BUILTIN_PATTERNS.find((p) => p.id === patternId) : null;
  if (!pattern && !customCriteria) {
    return { query: null, totalScannedVerses: 0, totalMatches: 0, countsByClass: {}, results: [] };
  }

  const targetLang = pattern ? pattern.language : (customCriteria.language || 'greek');
  const results = [];
  let totalScannedVerses = 0;

  for (const book of books) {
    const bookLang = book.testament === 'HEB' ? 'hebrew' : 'greek';
    if (bookLang !== targetLang) continue;

    for (const ch of book.chapters || []) {
      for (const vs of ch.vs || []) {
        totalScannedVerses++;
        const words = buildVerseWordDataList({ verse: vs, book, chapterKey: ch.c, verseKey: vs.v });
        const tokens = words.map((w) => buildMorphToken(w, targetLang));

        const hits = pattern
          ? pattern.matcher(tokens)
          : matchCustomCriteria(tokens, customCriteria);

        for (const hit of hits) {
          const scoreRank = hit.matchClass === MATCH_CLASSES.EXACT ? 4
            : hit.matchClass === MATCH_CLASSES.CONTEXTUAL ? 3
            : hit.matchClass === MATCH_CLASSES.HIGH ? 2 : 1;

          results.push({
            id: `${book.id}:${ch.c}:${vs.v}:${hit.matchedTokens.map((t) => t.position).join('-')}`,
            bookId: book.id,
            bookNameEs: book.nameEs || book.id,
            chapterKey: String(ch.c),
            verseKey: String(vs.v),
            ref: `${book.nameEs || book.id} ${vs.sp || `${ch.c}:${vs.v}`}`,
            language: targetLang,
            originalText: words.map((w) => w.greekForm).join(' '),
            glossPreview: words.map((w) => w.glossEs).join(' '),
            patternId: pattern ? pattern.id : 'custom',
            patternLabel: pattern ? pattern.label : customCriteria.label || 'Búsqueda morfológica libre',
            matchClass: hit.matchClass,
            scoreRank,
            structureLabel: hit.structureLabel,
            matchedWords: hit.matchedTokens.map((t) => ({
              position: t.position,
              form: t.original,
              lemma: t.lemma,
              morphCode: t.morphCode,
              gloss: t.glossEs,
              pos: t.pos
            })),
            sharedFeatures: hit.sharedFeatures,
            differences: hit.differences,
            dataSource: book.source || (targetLang === 'hebrew' ? 'Interlineal Hebreo AT (hgib)' : 'CCAT/TAGNT'),
            annotationType: targetLang === 'hebrew' ? 'Morfología hgib + inferencia por reglas' : 'Morfología corpus + inferencia por reglas',
            limitation: 'Una semejanza estructural no garantiza idéntico significado contextual; verifica siempre el contexto.'
          });
        }
      }
    }
  }

  // Ordenar de forma transparente
  if (sortBy === 'BOOK' || sortBy === 'REF') {
    results.sort((a, b) => a.bookId.localeCompare(b.bookId) || Number(a.chapterKey) - Number(b.chapterKey) || Number(a.verseKey) - Number(b.verseKey));
  } else {
    results.sort((a, b) => b.scoreRank - a.scoreRank || a.bookId.localeCompare(b.bookId) || Number(a.chapterKey) - Number(b.chapterKey) || Number(a.verseKey) - Number(b.verseKey));
  }

  const countsByClass = {};
  for (const r of results) {
    countsByClass[r.matchClass] = (countsByClass[r.matchClass] || 0) + 1;
  }

  return {
    query: pattern ? { id: pattern.id, label: pattern.label, language: pattern.language } : customCriteria,
    totalScannedVerses,
    totalMatches: results.length,
    countsByClass,
    results: results.slice(0, maxResults)
  };
}

function matchCustomCriteria(tokens, criteria = {}) {
  const hits = [];
  for (const t of tokens) {
    const checks = [];
    let matched = 0;
    let total = 0;
    if (criteria.pos) { total++; if (t.pos === criteria.pos) { matched++; checks.push(`Categoría: ${t.pos}`); } }
    if (criteria.case) { total++; if (t.case === criteria.case) { matched++; checks.push(`Caso: ${t.case}`); } }
    if (criteria.gender) { total++; if (t.gender === criteria.gender) { matched++; checks.push(`Género: ${t.gender}`); } }
    if (criteria.number) { total++; if (t.number === criteria.number) { matched++; checks.push(`Número: ${t.number}`); } }
    if (criteria.tense) { total++; if (t.tense === criteria.tense) { matched++; checks.push(`Tiempo: ${t.tense}`); } }
    if (criteria.voice) { total++; if (t.voice === criteria.voice) { matched++; checks.push(`Voz: ${t.voice}`); } }
    if (criteria.mood) { total++; if (t.mood === criteria.mood) { matched++; checks.push(`Modo: ${t.mood}`); } }
    if (criteria.binyan) { total++; if (t.binyan === criteria.binyan) { matched++; checks.push(`Binyan: ${t.binyan}`); } }
    if (criteria.conjugation) { total++; if (t.conjugation === criteria.conjugation) { matched++; checks.push(`Conjugación: ${t.conjugation}`); } }
    if (criteria.state) { total++; if (t.state === criteria.state) { matched++; checks.push(`Estado: ${t.state}`); } }
    if (criteria.lemma) {
      total++;
      if (t.lemma === criteria.lemma || t.normalizedLemma === criteria.lemma || t.consonantalLemma === criteria.lemma) {
        matched++;
        checks.push(`Lema: ${t.lemma}`);
      }
    }
    if (total === 0 || matched === 0) continue;
    if (matched === total) {
      hits.push({
        matchedTokens: [t],
        matchClass: MATCH_CLASSES.EXACT,
        sharedFeatures: checks,
        differences: [],
        structureLabel: `${t.original} (${t.morphCode})`
      });
    } else if (criteria.allowPartial && matched / total >= 0.5) {
      hits.push({
        matchedTokens: [t],
        matchClass: MATCH_CLASSES.PARTIAL,
        sharedFeatures: checks,
        differences: [`Cumple ${matched} de ${total} criterios solicitados.`],
        structureLabel: `${t.original} (${t.morphCode})`
      });
    }
  }
  return hits;
}
