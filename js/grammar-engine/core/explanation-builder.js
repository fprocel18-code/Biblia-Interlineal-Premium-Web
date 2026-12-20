import { EXPLANATION_LEVELS } from './constants.js';

/**
 * Constructor dinámico de explicaciones pedagógicas en 3 niveles:
 * - SIMPLE: comprensible para principiantes sin jerga sin definir.
 * - INTERMEDIATE: explicación gramatical equilibrada con ejemplos de función.
 * - TECHNICAL: terminología filológica precisa, códigos y alcance de reglas.
 *
 * El nivel SOLO cambia la redacción, nunca el resultado del motor.
 */
export function buildLayeredExplanation({ simple, intermediate, technical }) {
  return {
    [EXPLANATION_LEVELS.SIMPLE]: String(simple || intermediate || technical || '').trim(),
    [EXPLANATION_LEVELS.INTERMEDIATE]: String(intermediate || simple || technical || '').trim(),
    [EXPLANATION_LEVELS.TECHNICAL]: String(technical || intermediate || simple || '').trim()
  };
}

export function pickExplanationLevel(layered, level = EXPLANATION_LEVELS.SIMPLE) {
  if (!layered) return '';
  if (typeof layered === 'string') return layered;
  return layered[level] || layered[EXPLANATION_LEVELS.SIMPLE] || '';
}

export function buildSentenceExplanationSummary({
  language,
  words,
  clauses,
  constructions,
  hypothesisGroups,
  missingDataNotices
}) {
  const isHeb = language === 'hebrew';
  const langName = isHeb ? 'hebreo bíblico' : 'griego koiné';
  const tiedGroups = (hypothesisGroups || []).filter((g) => g.hasTie);
  const altCount = (hypothesisGroups || []).reduce((acc, g) => acc + Math.max(0, g.activeCount - 1), 0);

  const simpleParts = [];
  const interParts = [];
  const techParts = [];

  if (!words.length) {
    return buildLayeredExplanation({
      simple: 'No hay palabras cargadas para analizar en este versículo.',
      intermediate: 'No hay unidades léxicas en este versículo.',
      technical: 'Vector de tokens vacío.'
    });
  }

  simpleParts.push(
    isHeb
      ? `Este versículo en ${langName} se lee de derecha a izquierda y tiene ${words.length} unidades.`
      : `Este versículo en ${langName} tiene ${words.length} palabras.`
  );
  if (clauses.length === 1) {
    simpleParts.push(`Forma 1 oración principal: ${clauses[0].summarySimple || clauses[0].label}.`);
  } else if (clauses.length > 1) {
    simpleParts.push(`Se divide en ${clauses.length} cláusulas conectadas.`);
  }
  if (constructions.length) {
    simpleParts.push(`Incluye ${constructions.length} construcción(es) gramatical(es) destacada(s): ${constructions.slice(0, 3).map((c) => c.title).join(', ')}.`);
  }
  if (altCount > 0) {
    simpleParts.push(`¡Importante! Hay ${altCount} lectura(s) gramatical(es) alternativa(s) válida(s) que el motor conserva sin forzar una sola.`);
  }

  interParts.push(
    `Análisis en ${langName}: ${words.length} unidades segmentadas en ${clauses.length} cláusula(s).`
  );
  if (constructions.length) {
    interParts.push(`Construcciones identificadas: ${constructions.map((c) => c.title).join('; ')}.`);
  }
  if (tiedGroups.length) {
    interParts.push(`Empates gramaticales conservados: ${tiedGroups.map((g) => g.topic).join(', ')}.`);
  }
  if (missingDataNotices.length) {
    interParts.push(`Limitaciones de datos detectadas: ${missingDataNotices.length} aviso(s) de información insuficiente.`);
  }

  techParts.push(
    `Segmentación (${langName}): ${words.length} tokens, ${clauses.length} cláusula(s), ${constructions.length} construcción(es), ${hypothesisGroups.length} tema(s) de hipótesis.`
  );
  if (tiedGroups.length) {
    techParts.push(`Política MULTIPLE_VALID_INTERPRETATIONS_POLICY activa: ${tiedGroups.length} tema(s) en empate objetivo.`);
  }
  if (missingDataNotices.length) {
    techParts.push(`Restricciones de evidencia: ${missingDataNotices.map((m) => m.missingItem).join(' | ')}.`);
  }

  return buildLayeredExplanation({
    simple: simpleParts.join(' '),
    intermediate: interParts.join(' '),
    technical: techParts.join(' ')
  });
}
