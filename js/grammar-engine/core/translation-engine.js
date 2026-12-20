import { HYPOTHESIS_STATUS } from './constants.js';

/**
 * Motor de traducción gramatical:
 * - Diferencia glosa orientativa (palabra por palabra), literal y alternativas justificadas.
 * - Nunca impone una traducción obligatoria cuando la gramática admite varias.
 * - No introduce interpretaciones teológicas.
 */
export function buildGrammaticalTranslations({
  words = [],
  language = 'greek',
  hypotheses = [],
  existingLiteral = null
}) {
  const isHeb = language === 'hebrew';
  const orderedGlosses = words
    .map((w) => {
      const g = String(w.glossEs || '').trim();
      if (!g || g === '-' || g.toLowerCase() === 'sin dato') {
        if (isHeb && (w.morphCode || '').startsWith('DirObjM')) return '[obj. dir.]';
        return `[${w.greekForm}]`;
      }
      return g;
    })
    .join(' ');

  const orientativa = orderedGlosses || 'Sin glosas suficientes para componer traducción orientativa.';

  const literalNote = existingLiteral
    ? {
        label: 'Traducción literal de referencia (del corpus local)',
        text: existingLiteral,
        basis: 'Texto literal provisto por la Tanda 1 (Génesis 1:1–5 LXX).'
      }
    : {
        label: 'Traducción morfológicamente orientativa',
        text: orientativa,
        basis: isHeb
          ? 'Secuencia palabra por palabra respetando el orden hebreo (de derecha a izquierda). No equivale todavía a español fluido.'
          : 'Secuencia palabra por palabra según las glosas del corpus local. En griego el orden puede diferir del español natural.'
      };

  const alternativeTranslations = [];
  for (const h of hypotheses) {
    if (h.status === HYPOTHESIS_STATUS.DISCARDED) continue;
    if (!h.translationImpact) continue;
    alternativeTranslations.push({
      hypothesisId: h.id,
      status: h.status,
      topic: h.topic,
      label: h.label,
      effect: h.translationImpact
    });
  }

  return {
    orientativa,
    literal: literalNote,
    naturalNote:
      'Para comparar traducciones naturales publicadas (sin confundir equivalencia literal con traducción idiomática), despliega arriba «Versiones bíblicas en paralelo».',
    alternatives: alternativeTranslations
  };
}
