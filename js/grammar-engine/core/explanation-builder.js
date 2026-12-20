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

  const numToWords = (n) => {
    const base = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
      'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
      'veintiuna', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve', 'treinta'];
    if (n >= 0 && n < base.length) return base[n];
    return String(n);
  };

  simpleParts.push(
    isHeb
      ? `Este versículo en ${langName} se lee de derecha a izquierda y tiene ${numToWords(words.length)} palabras o piezas.`
      : `Este versículo en ${langName} tiene ${numToWords(words.length)} palabras.`
  );
  if (clauses.length === 1) {
    const cleanClause = String(clauses[0].summarySimple || clauses[0].label || '').replace(/\.+\s*$/, '');
    simpleParts.push(`Todo el versículo forma una sola oración completa: ${cleanClause}.`);
  } else if (clauses.length > 1) {
    simpleParts.push(`Está dividido en ${numToWords(clauses.length)} oraciones conectadas entre sí para que puedas revisarlas una por una.`);
  }
  if (constructions.length) {
    const cLabel = constructions.length === 1
      ? 'Aquí aparece una construcción gramatical especial que merece mirada atenta'
      : `Aquí aparecen ${numToWords(constructions.length)} construcciones gramaticales especiales que merecen mirada atenta`;
    simpleParts.push(`${cLabel}: ${constructions.slice(0, 3).map((c) => c.title).join(', ')}.`);
  }
  if (altCount > 0) {
    const aLabel = altCount === 1
      ? 'abierta una lectura alternativa válida'
      : `abiertas ${numToWords(altCount)} lecturas alternativas válidas`;
    simpleParts.push(`Algo muy importante: la gramática deja ${aLabel}, así que no forzamos una sola respuesta y te mostramos cada opción con calma.`);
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
