/**
 * Calculadora 3 (Hebreo Bíblico): Analizador de preposiciones, partículas,
 * estado constructo (סְמִיכוּת), marcador אֵת y sufijos pronominales.
 * Estrictamente independiente del sistema de casos del griego.
 */
import { createLayeredBlock } from '../core/layered-explanation.js';

export function calculateHebrewRelations(expertReport) {
  const words = expertReport?.wordAnalyses || [];
  const deps = expertReport?.dependencies || [];

  const constructChains = [];
  const prepositionsAndParticles = [];
  const suffixes = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];

    // 1. Estado constructo (סְמִיכוּת)
    if (w.state === 'constructo') {
      const chain = [w];
      let j = i + 1;
      while (j < words.length && chain.length < 6) {
        const next = words[j];
        if (next.pos === 'article') { chain.push(next); j++; continue; }
        if (next.pos === 'noun' || next.pos === 'adjective' || next.pos === 'numeral') {
          chain.push(next);
          if (next.state === 'constructo') { j++; continue; }
        }
        break;
      }
      if (chain.length >= 2) {
        const rel = deps.find((d) => d.headId === w.id && d.rule.includes('Estado constructo'));
        constructChains.push({
          id: `construct:${w.id}`,
          tokens: chain.map((c) => ({ id: c.id, original: c.original, glossEs: c.glossEs, state: c.state })),
          label: chain.map((c) => c.original).join(' '),
          possibleRelations: rel?.alternatives || ['posesión', 'origen/fuente', 'cualidad/atributo', 'material', 'parte-todo', 'subjetivo/objetivo'],
          evidence: rel?.evidence || `«${w.original}» lleva etiqueta de estado constructo antes de «${chain[chain.length - 1].original}».`,
          provenance: 'INFERENCIA',
          explanation: createLayeredBlock({
            simple: `«${chain.map((c) => c.original).join(' ')}» es una cadena constructa: une las palabras como «${chain[0].glossEs} de ${chain[chain.length - 1].glossEs}».`,
            intermediate: `El estado constructo (סְמִיכוּת) enlaza prosódicamente los términos. La relación exacta entre ellos puede ser: ${(rel?.alternatives || ['posesión', 'origen', 'atributo']).join(', ')}.`,
            technical: `Tokens: ${chain.map((c) => `${c.original}[${c.morphCode}]`).join(' → ')} | Provenance: INFERENCIA desde etiquetas de estado hgib.`
          })
        });
        i = j - 1;
      }
    }

    // 2. Preposiciones, marcador אֵת y partículas
    if (w.pos === 'preposition' || w.pos === 'dir_obj_marker' || w.pos === 'conjunction' || w.pos === 'article') {
      const rel = deps.find((d) => d.headId === w.id || d.dependentId === w.id);
      prepositionsAndParticles.push({
        id: `rel:${w.id}`,
        original: w.original,
        kind: w.pos === 'dir_obj_marker' ? 'Marcador de objeto directo (אֵת)' : w.pos === 'preposition' ? 'Preposición' : w.pos === 'article' ? 'Artículo definido (הַ)' : 'Conjunción',
        glossEs: w.glossEs || '—',
        morphCode: w.morphCode || null,
        isInseparablePrefix: Boolean(w.isInseparablePrefix),
        linkedWord: rel ? (rel.headId === w.id ? rel.dependentText : rel.headText) : null,
        possibleSenses: w.pos === 'dir_obj_marker'
          ? ['Señala objeto directo definido (no confundir con homógrafo preposicional אֵת «con»).']
          : (rel?.alternatives?.length ? rel.alternatives : ['Relación contextual con la palabra siguiente.']),
        provenance: rel ? 'INFERENCIA' : 'DATO_DE_CORPUS',
        explanation: createLayeredBlock({
          simple: w.pos === 'dir_obj_marker'
            ? `«${w.original}» avisa que lo siguiente es un objeto directo concreto; casi nunca se traduce al español.`
            : `«${w.original}» (${w.glossEs}) enlaza palabras en la oración hebrea${rel ? ` (junto a «${rel.headId === w.id ? rel.dependentText : rel.headText}»)` : ''}.`,
          intermediate: `${w.morphAnalysisEs || w.pos}. ${rel ? rel.evidence : 'Sin dependencia inferida en la ventana inmediata.'}`,
          technical: `Código hgib=${w.morphCode || '—'} · PrefijoInseparable=${Boolean(w.isInseparablePrefix)} · Provenance=${rel ? 'INFERENCIA' : 'DATO_DE_CORPUS'}.`
        })
      });
    }

    // 3. Sufijos pronominales
    if (w.suffixPronoun) {
      suffixes.push({
        id: `suf:${w.id}`,
        original: w.original,
        hostPos: w.pos,
        suffixCode: w.suffixPronoun,
        suffixEs: w.suffixPronounEs || w.suffixPronoun,
        syntacticRole: w.pos === 'noun'
          ? 'Posesión o relación pronominal unida al sustantivo (p. ej. «su X»)'
          : w.pos === 'verb'
            ? 'Objeto directo o complemento pronominal unido al verbo'
            : w.pos === 'preposition' || w.pos === 'dir_obj_marker'
              ? 'Término pronominal regido por la preposición/marcador'
              : 'Sufijo pronominal',
        provenance: 'ANOTACION_MORFOLOGICA',
        explanation: createLayeredBlock({
          simple: `«${w.original}» lleva pegado un pronombre al final (${w.suffixPronounEs || w.suffixPronoun}).`,
          intermediate: `En un ${w.pos}, el sufijo ${w.suffixPronoun} (${w.suffixPronounEs || '—'}) suele cumplir función posesiva (en nombres) u objetiva (en verbos/preposiciones).`,
          technical: `Código hgib=${w.morphCode || '—'} | Sufijo=${w.suffixPronoun}.`
        })
      });
    }
  }

  return {
    calculatorId: 'calc_3_relations_hebrew',
    language: 'hebrew',
    verseId: expertReport?.verseId || 'unknown',
    constructChains,
    prepositionsAndParticles,
    suffixes,
    limitations: [
      'Análisis diseñado exclusivamente con categorías hebreas (sin casos nominativo/genitivo/dativo/acusativo/vocativo).',
      'La relación semántica dentro de una cadena constructa (posesión, atributo, origen, etc.) siempre se infiere del contexto.'
    ]
  };
}
