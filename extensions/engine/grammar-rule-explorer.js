/**
 * Explorador de solo lectura de reglas gramaticales.
 * Combina data/greek_grammar_rules.json (54 reglas: 46 griegas + 8 hebreas)
 * con las bases de conocimiento expertas GREEK_RULES y HEBREW_RULES
 * sin modificar ningún archivo original.
 */
import { getExistingExpertRules } from './extension-adapter.js';

function detectRuleLanguage(rule) {
  const id = String(rule.id || '').toLowerCase();
  const cat = String(rule.category || '').toLowerCase();
  const title = String(rule.title || '').toLowerCase();
  if (id.startsWith('heb_') || cat.includes('hebreo') || title.includes('hebreo')) {
    return 'hebrew';
  }
  return 'greek';
}

function normalizeJsonRule(rule) {
  const language = detectRuleLanguage(rule);
  return {
    id: rule.id,
    language,
    sourceType: 'data/greek_grammar_rules.json',
    readOnly: true,
    title: rule.title || rule.id,
    category: rule.category || (language === 'hebrew' ? 'Hebreo Bíblico' : 'Griego Koiné'),
    subCategory: rule.subCategory || '',
    simpleSummary: rule.simpleSummary || '',
    detailedExplanation: rule.detailedExplanation || '',
    dummiesExplanation: rule.dummiesExplanation || '',
    rigorNote: rule.rigorNote || '',
    conditions: rule.conditions || ['Aplicable cuando la morfología del corpus concuerda con la descripción de la regla.'],
    exceptions: rule.exceptions || (rule.rigorNote ? [rule.rigorNote] : []),
    examples: (rule.concreteExamples || []).map((ex) => ({
      original: ex.greek || ex.hebrew || ex.text || '',
      literal: ex.literal || '',
      explanation: ex.explanation || ''
    })),
    bibleRefs: rule.bibleRefs || [],
    nonMatchingGuidance: rule.nonMatchingGuidance || 'Si el pasaje no cumple las condiciones morfológicas descritas, esta regla no debe forzarse para justificar una traducción.',
    limitations: rule.limitations || 'Regla descriptiva de referencia general; requiere verificación en el contexto inmediato.'
  };
}

function normalizeKbRule(rule, language) {
  return {
    id: rule.id,
    language,
    sourceType: rule.origin || (language === 'hebrew' ? 'hebrew-rules-kb.js' : 'greek-rules-kb.js'),
    readOnly: true,
    title: rule.title || rule.name || rule.id,
    category: rule.category || (language === 'hebrew' ? 'Regla experta hebrea' : 'Regla experta griega'),
    subCategory: rule.subCategory || 'Motor experto',
    simpleSummary: rule.simple || rule.summary || rule.description || '',
    detailedExplanation: rule.intermediate || rule.detailed || rule.description || '',
    dummiesExplanation: rule.simple || rule.summary || '',
    rigorNote: rule.technical || rule.rigorNote || '',
    conditions: Array.isArray(rule.conditions) ? rule.conditions : (rule.criteria ? [String(rule.criteria)] : []),
    exceptions: Array.isArray(rule.exceptions) ? rule.exceptions : [],
    examples: Array.isArray(rule.examples) ? rule.examples : [],
    bibleRefs: Array.isArray(rule.refs) ? rule.refs : (Array.isArray(rule.bibleRefs) ? rule.bibleRefs : []),
    nonMatchingGuidance: 'No aplica cuando faltan las condiciones obligatorias o concurre una excepción documentada.',
    limitations: Array.isArray(rule.limitations) ? rule.limitations.join(' ') : (rule.limitations || 'Basada en reglas explícitas sobre el corpus local; no reemplaza análisis contextual.')
  };
}

/**
 * Construye el catálogo unificado de reglas en modo solo lectura.
 */
export function buildReadOnlyRuleCatalog(rawGrammarRulesJson = []) {
  const expert = getExistingExpertRules();
  const seen = new Set();
  const unified = [];

  for (const r of expert.greek) {
    const norm = normalizeKbRule(r, 'greek');
    seen.add(`kb:${norm.id}`);
    unified.push(norm);
  }
  for (const r of expert.hebrew) {
    const norm = normalizeKbRule(r, 'hebrew');
    seen.add(`kb:${norm.id}`);
    unified.push(norm);
  }
  for (const r of (Array.isArray(rawGrammarRulesJson) ? rawGrammarRulesJson : [])) {
    const norm = normalizeJsonRule(r);
    if (!seen.has(`json:${norm.id}`)) {
      seen.add(`json:${norm.id}`);
      unified.push(norm);
    }
  }

  return unified;
}

export function queryRules(catalog = [], { language = 'all', category = 'all', sourceType = 'all', search = '', ruleId = null } = {}) {
  if (ruleId) {
    return catalog.filter((r) => r.id === ruleId);
  }
  const q = String(search || '').trim().toLowerCase();
  return catalog.filter((r) => {
    if (language !== 'all' && r.language !== language) return false;
    if (category !== 'all' && r.category !== category) return false;
    if (sourceType !== 'all' && r.sourceType !== sourceType) return false;
    if (q) {
      const hay = `${r.id} ${r.title} ${r.category} ${r.simpleSummary} ${r.detailedExplanation} ${r.rigorNote}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function summarizeRuleCatalog(catalog = []) {
  const byLanguage = { greek: 0, hebrew: 0 };
  const bySource = {};
  const categories = new Set();
  for (const r of catalog) {
    byLanguage[r.language] = (byLanguage[r.language] || 0) + 1;
    bySource[r.sourceType] = (bySource[r.sourceType] || 0) + 1;
    categories.add(r.category);
  }
  return {
    total: catalog.length,
    byLanguage,
    bySource,
    categories: [...categories].sort((a, b) => a.localeCompare(b, 'es'))
  };
}
