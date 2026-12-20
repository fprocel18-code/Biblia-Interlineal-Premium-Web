/**
 * Motor explícito de reglas gramaticales.
 * Ejecuta reglas estructuradas separadas de la interfaz, comprueba condiciones
 * necesarias y excepciones, y detecta conflictos sin ocultarlos.
 */
export function evaluateRules(rules = [], context, trace) {
  const results = [];
  const applied = [];
  const skipped = [];
  const conflicts = [];

  const activeRules = rules.filter((r) => r.enabled !== false);

  for (const rule of activeRules) {
    // 1. Verificar si existen datos requeridos
    if (typeof rule.hasRequiredData === 'function' && !rule.hasRequiredData(context)) {
      skipped.push({
        ruleId: rule.id,
        name: rule.name,
        reason: rule.missingDataMessage || 'Faltan datos requeridos para verificar las condiciones de esta regla.'
      });
      continue;
    }

    // 2. Comprobar condiciones necesarias
    let evalResult = null;
    try {
      evalResult = rule.evaluate(context);
    } catch (err) {
      skipped.push({
        ruleId: rule.id,
        name: rule.name,
        reason: `No se pudo evaluar la regla por error controlado: ${err.message}`
      });
      continue;
    }

    if (!evalResult || !evalResult.matched) {
      continue;
    }

    // 3. Registrar resultado estructurado
    const entry = {
      ruleId: rule.id,
      language: rule.language,
      category: rule.category,
      name: rule.name,
      description: rule.description,
      conclusion: evalResult.conclusion || rule.conclusion || '',
      conditionsChecked: evalResult.conditionsChecked || rule.necessaryConditions || [],
      exceptionsChecked: evalResult.exceptionsTriggered || [],
      wordIds: evalResult.wordIds || [],
      bibliographicSource: rule.bibliographicSource || {
        type: 'INTERNAL',
        note: 'Regla interna basada en gramática descriptiva estándar; referencia bibliográfica específica pendiente de documentación.'
      },
      pedagogicalNote: rule.pedagogicalNote || '',
      linkedLibraryRuleId: rule.linkedLibraryRuleId || null,
      scopePriority: rule.scopePriority || 1,
      conflictKey: evalResult.conflictKey || null,
      conflictValue: evalResult.conflictValue || null,
      data: evalResult.data || null
    };

    applied.push(entry);
    results.push(entry);

    if (trace) {
      trace.record(
        'REGLAS',
        `Regla aplicada: ${rule.name}`,
        entry.conclusion,
        { ruleIds: [rule.id], wordIds: entry.wordIds, kind: 'RULE' }
      );
    }
  }

  // 4. Detectar conflictos entre reglas aplicadas que compartan conflictKey pero conclusiones incompatibles
  const byConflictKey = new Map();
  for (const r of applied) {
    if (!r.conflictKey) continue;
    if (!byConflictKey.has(r.conflictKey)) byConflictKey.set(r.conflictKey, []);
    byConflictKey.get(r.conflictKey).push(r);
  }

  for (const [conflictKey, group] of byConflictKey.entries()) {
    const distinctValues = new Set(group.map((g) => g.conflictValue));
    if (distinctValues.size > 1) {
      const conflictObj = {
        conflictKey,
        ruleIds: group.map((g) => g.ruleId),
        ruleNames: group.map((g) => g.name),
        values: [...distinctValues],
        resolution: 'CONSERVADAS_AMBAS',
        explanation:
          `Las reglas ${group.map((g) => `«${g.name}»`).join(' y ')} aportan conclusiones distintas sobre el mismo elemento (${conflictKey}). ` +
          'El motor NO oculta el conflicto ni escoge la primera regla ejecutada: conserva ambas posibilidades para evaluación contextual.'
      };
      conflicts.push(conflictObj);
      if (trace) {
        trace.record(
          'CONFLICTOS',
          `Conflicto entre reglas (${conflictKey})`,
          conflictObj.explanation,
          { ruleIds: conflictObj.ruleIds, kind: 'CONFLICT' }
        );
      }
    }
  }

  return { applied, skipped, conflicts, results };
}
