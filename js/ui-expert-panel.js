import { esc, ICONS } from './utils.js';
import { EXPLANATION_LEVELS, HYPOTHESIS_STATUS } from './grammar-engine/core/constants.js';
import { pickExplanationLevel } from './grammar-engine/core/explanation-builder.js';
import { pickClauseSummary } from './grammar-engine/core/clause-analysis-builder.js';
import { getLocalEngineReadiness } from './grammar-engine/offline/offline-manager.js';
import { ensureUIResult, sanitizeNaturalText } from './grammar-engine/core/linguistic-presenter.js';
import { selectVerseLibraryExplanations } from './grammar-engine/core/explanation-selector.js';
import {
  buildWordLookup,
  enrichQuotedText,
  collectQuotedWordEntries,
  renderWordPronGlossChips,
  lookupSingleToken
} from '../extensions/engine/word-display-helper.js';

export const EXPERT_AI_PROMPT = `[Quiero que realices un análisis bíblico completamente objetivo, imparcial y profundo del siguiente pasaje.

Mi prioridad es descubrir qué quiso comunicar originalmente el escritor bíblico. No quiero que defiendas una doctrina religiosa, una denominación, una tradición teológica ni una interpretación preconcebida.

Debes analizar el pasaje considerando conjuntamente el idioma original, la gramática, la sintaxis, el contexto inmediato, el contexto histórico y el conjunto de las Escrituras.

PRINCIPIOS FUNDAMENTALES:

Primero: no permitas que una regla gramatical determine por sí sola la interpretación definitiva de un pasaje. La gramática es una herramienta fundamental, pero debe examinarse junto con el contexto y la intención del escritor.

Segundo: no favorezcas automáticamente la interpretación tradicional o mayoritaria. Tampoco favorezcas una interpretación minoritaria simplemente por ser diferente. Todas deben evaluarse por la calidad de sus argumentos.

Tercero: cuando existan dos o más interpretaciones posibles, presenta cada una con sus mejores argumentos. No debilites artificialmente una postura para favorecer otra.

Cuarto: distingue claramente entre lo que la gramática demuestra, lo que solamente permite, lo que el contexto favorece y lo que constituye una conclusión teológica.

Quinto: si una regla gramatical parece favorecer una interpretación, investiga sus condiciones de aplicación, sus excepciones y sus limitaciones. No la conviertas en una regla absoluta.

Sexto: concede al contexto bíblico la importancia que merece. Examina cómo el mismo escritor utiliza las palabras, los títulos y las expresiones que aparecen en el pasaje estudiado.

Séptimo: cuando el tema esté relacionado con la identidad de Dios, Jesucristo y el Espíritu Santo, examina también los textos donde aparecen sus relaciones, funciones, autoridad, origen, dependencia, envío y distinción. No selecciones únicamente los versículos que favorecen una determinada doctrina.

Octavo: presta especial atención a los pasajes paralelos y a las expresiones que el mismo autor utiliza en otros lugares. Una palabra debe interpretarse considerando cómo la utiliza ese escritor y no solamente según una definición aislada de diccionario.

Noveno: no confundas una posibilidad gramatical con una conclusión demostrada. Si dos interpretaciones son posibles, explica qué evidencias adicionales permiten determinar cuál es más probable.

Décimo: analiza también los argumentos contrarios. Si el contexto parece favorecer una interpretación diferente de la que sugiere la lectura gramatical más habitual, investiga esa tensión sin ocultarla.

UNDÉCIMO: no utilices argumentos circulares. Es decir, no des por correcta una interpretación porque coincide con una doctrina y después utilices esa misma doctrina para demostrar que la interpretación es correcta.

DUODÉCIMO: cuando existan diferentes traducciones posibles, explica qué elementos del idioma original respaldan cada una y qué consecuencias tiene cada traducción.

DECIMOTERCERO: no presentes el consenso académico como prueba definitiva. Puedes mencionarlo, pero debes explicar los argumentos lingüísticos y contextuales que lo respaldan y también las objeciones existentes.

DECIMOCUARTO: si la evidencia no permite llegar a una conclusión definitiva, dilo claramente. No inventes certezas para cerrar una discusión.

FORMA DE PRESENTAR EL ANÁLISIS:

Explica todo con lenguaje sencillo y coloquial, como si estuvieras conversando con alguien que no tiene conocimientos de griego, hebreo ni teología.

Cada término técnico debe explicarse antes de utilizarlo.

Utiliza ejemplos cotidianos para facilitar la comprensión.

No utilices títulos ni subtítulos. Desarrolla la explicación mediante muchos párrafos bien conectados.

Escribe todos los números y símbolos en palabras.

Termina con una conclusión que distinga claramente entre:

- Lo que el texto afirma expresamente.
- Lo que la gramática permite.
- Lo que el contexto favorece.
- Qué interpretación explica mejor el conjunto de las evidencias.
- Qué aspectos siguen siendo discutibles.

No fuerces una conclusión doctrinal. La prioridad es la fidelidad al texto bíblico.

Extensión: exactamente dos mil palabras.]`;

const expertCopyCache = new Map();

function formatHypothesisGroupText(g, lines) {
  lines.push(`  • Tema: ${g.topic}${g.hasTie ? ' [Alternativas compatibles]' : ''}`);
  if (g.hasTie && (g.ambiguityNote || g.tieExplanation)) {
    lines.push(`    Nota: ${sanitizeNaturalText(g.ambiguityNote || g.tieExplanation)}`);
  } else if (g.uncertaintySummary) {
    lines.push(`    Observación: ${sanitizeNaturalText(g.uncertaintySummary)}`);
  }
  for (const h of g.hypotheses || []) {
    lines.push(`    - [${h.status}] ${h.label}: ${h.proposal}`);
    if (h.linguisticAssessment) {
      lines.push(`      Valoración lingüística: ${h.linguisticAssessment}`);
    }
    for (const ev of h.favorableEvidence || []) {
      lines.push(`      Evidencia favorable: ${ev.label} — ${ev.detail} (${ev.source})`);
    }
    for (const d of h.difficulties || []) {
      lines.push(`      Dificultad / límite: ${d}`);
    }
    for (const c of h.contradictions || []) {
      lines.push(`      Descartada: ${c.examinedInterpretation}. Por qué parecía posible: ${c.whyItSeemedPossible}. Condición incumplida: ${c.conditionFailed}. Por qué importa: ${c.whyItMatters}.${c.remainingAlternatives?.length ? ` Alternativas abiertas: ${c.remainingAlternatives.join('; ')}.` : ''}`);
    }
  }
}

export function buildExpertAnalysisCopyText({
  expertReport: rawReport,
  words = [],
  refLabel = '',
  level = EXPLANATION_LEVELS.SIMPLE,
  libraryRuleTitles = [],
  prompt = EXPERT_AI_PROMPT
}) {
  const expertReport = ensureUIResult(rawReport);
  if (!expertReport) return '';
  const isHeb = expertReport.language === 'hebrew';
  const wordLookup = buildWordLookup(words, expertReport.wordAnalyses || []);
  const lines = [];

  lines.push(prompt || EXPERT_AI_PROMPT);
  lines.push('');
  lines.push(`ANÁLISIS GRAMATICAL DEL VERSÍCULO${refLabel ? `: ${refLabel}` : ''}`);
  lines.push(`Idioma: ${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}`);
  if (expertReport.originalText) {
    lines.push(`Texto original: ${expertReport.originalText}`);
  }
  lines.push(`Fuente de sintaxis: ${expertReport.hasAnnotatedSyntaxCorpus ? expertReport.annotatedCorpusName : 'Inferencia por reglas locales'}`);

  const summaryText = pickExplanationLevel(expertReport.summaryExplanations, level);
  if (summaryText) {
    lines.push('');
    lines.push('RESUMEN GENERAL');
    lines.push(summaryText);
  }

  const clauseAnalyses = expertReport.clauseAnalyses || [];
  if (clauseAnalyses.length) {
    lines.push('');
    lines.push(`ANÁLISIS ORACIÓN POR ORACIÓN (${clauseAnalyses.length})`);
    for (const ca of clauseAnalyses) {
      lines.push('');
      lines.push(`--- Oración ${ca.index}/${ca.totalClauses} (${ca.type})${ca.connector ? ` · conector: ${ca.connector}` : ''} ---`);
      lines.push(`Texto: ${ca.originalText}`);
      const cSum = pickClauseSummary(ca, level);
      if (cSum) lines.push(`Resumen: ${cSum}`);

      if (ca.root) {
        const rootHit = ca.root.text ? lookupSingleToken(ca.root.text, wordLookup) : null;
        lines.push(`Núcleo: ${ca.root.text || '∅'}${rootHit?.translit ? ` (${rootHit.translit})` : ''} «${ca.root.gloss || ''}» — ${ca.root.role || ''}`);
      }
      if (ca.children?.length) {
        lines.push('Roles sintácticos:');
        for (const ch of ca.children) {
          const chHit = lookupSingleToken(ch.text, wordLookup);
          lines.push(`  - ${ch.text}${chHit?.translit ? ` (${chHit.translit})` : ''} «${ch.gloss}» — ${ch.role}${ch.headText ? ` → ${ch.headText}` : ''}`);
        }
      }
      if (ca.prepositionalPhrases?.length) {
        lines.push(`Sintagmas preposicionales: ${ca.prepositionalPhrases.map((p) => `${p.span}${p.caseLabel ? ` (${p.caseLabel})` : ''}`).join('; ')}`);
      }

      lines.push('Traducciones gramaticales:');
      lines.push(`  - Orientativa (literal por orden): «${ca.translations?.orientativa || ''}»`);
      if (ca.translations?.variants?.length) {
        for (const v of ca.translations.variants) {
          lines.push(`  - [${v.status}] ${v.label}: ${v.effect}`);
        }
      } else {
        lines.push('  - Sin variantes gramaticales adicionales detectadas.');
      }

      if (ca.hypothesisGroups?.length) {
        lines.push(`Interpretaciones gramaticales (${ca.hypothesisGroups.length} tema${ca.hypothesisGroups.length === 1 ? '' : 's'}):`);
        for (const g of ca.hypothesisGroups) {
          formatHypothesisGroupText(g, lines);
        }
      }
    }
  }

  const verseLevelGroups = expertReport.verseLevelHypothesisGroups || [];
  if (verseLevelGroups.length) {
    lines.push('');
    lines.push('INTERPRETACIONES DE ALCANCE GLOBAL');
    for (const g of verseLevelGroups) {
      formatHypothesisGroupText(g, lines);
    }
  }

  if (expertReport.translations?.literal?.label?.includes('referencia') && expertReport.translations?.literal?.text) {
    lines.push('');
    lines.push(`${expertReport.translations.literal.label}: ${expertReport.translations.literal.text}`);
  }

  const missing = expertReport.missingDataNotices || [];
  if (missing.length) {
    lines.push('');
    lines.push('LÍMITES DEL CORPUS LOCAL');
    for (const m of missing) {
      lines.push(`- ${m.missingItem}: ${m.whatCannotBeDetermined}`);
    }
  }

  const conflicts = expertReport.ruleConflicts || [];
  if (conflicts.length) {
    lines.push('');
    lines.push('CONFLICTOS ENTRE REGLAS');
    for (const c of conflicts) {
      lines.push(`- ${c.explanation}`);
    }
  }

  const libGuide = selectVerseLibraryExplanations(expertReport, { refLabel, depth: 1 });
  if (libGuide?.dynamicConclusion) {
    lines.push('');
    lines.push('SÍNTESIS LINGÜÍSTICA DEL PASAJE');
    lines.push(sanitizeNaturalText(libGuide.dynamicConclusion));
  }
  if (libGuide?.entries?.length) {
    lines.push('');
    lines.push('EXPLICACIONES DE REFERENCIA APLICABLES');
    for (const entry of libGuide.entries) {
      lines.push(`- ${entry.title}: ${sanitizeNaturalText(entry.brief)}`);
    }
  }

  if (libraryRuleTitles?.length) {
    lines.push('');
    lines.push(`REGLAS DE LA BIBLIOTECA DETECTADAS: ${libraryRuleTitles.join('; ')}`);
  }

  return lines.join('\n').trim();
}

export function getExpertCopyTextByScope(scopeId) {
  return expertCopyCache.get(scopeId) || '';
}

function statusBadgeClass(status) {
  if (status === HYPOTHESIS_STATUS.SUPPORTED) return 'expert-badge supported';
  if (status === HYPOTHESIS_STATUS.POSSIBLE) return 'expert-badge possible';
  if (status === HYPOTHESIS_STATUS.DISCARDED) return 'expert-badge discarded';
  return 'expert-badge indeterminate';
}

function renderHypothesisCard(h, lookup = null) {
  const fmt = (txt) => (lookup ? enrichQuotedText(txt, lookup) : esc(txt));
  return `
    <div class="expert-hyp-card">
      <div class="expert-hyp-head">
        <strong style="font-size:12px;flex:1">${fmt(h.label)}</strong>
        <span class="${statusBadgeClass(h.status)}">${esc(h.status)}</span>
      </div>
      ${h.linguisticAssessment ? `
        <div class="muted" style="font-size:11px;line-height:16px">${fmt(h.linguisticAssessment)}</div>
      ` : ''}
      <div style="font-size:12px;line-height:19px;color:var(--text-primary);white-space:pre-line">${fmt(h.proposal)}</div>

      ${h.favorableEvidence?.length ? `
        <div class="expert-sublist" style="line-height:18px">
          <span class="expert-sublabel">Por qué tiene respaldo:</span>
          ${h.favorableEvidence.map((ev) => `
            <div style="white-space:pre-line">• <strong>${fmt(ev.label)}</strong>: ${fmt(ev.detail)} <span class="muted">(${esc(ev.source)})</span></div>
          `).join('')}
        </div>
      ` : ''}

      ${h.difficulties?.length ? `
        <div class="expert-sublist" style="line-height:18px">
          <span class="expert-sublabel">Qué límites o dudas conviene revisar:</span>
          ${h.difficulties.map((d) => `<div style="white-space:pre-line">• ${fmt(d)}</div>`).join('')}
        </div>
      ` : ''}

      ${h.contradictions?.length ? `
        <div class="expert-rejection-box">
          <strong>¿Por qué se descarta esta interpretación?</strong>
          ${h.contradictions.map((c) => `
            <div style="margin-top:3px">
              <div><strong>Examinada:</strong> ${fmt(c.examinedInterpretation)}</div>
              <div><strong>Por qué parecía posible:</strong> ${fmt(c.whyItSeemedPossible)}</div>
              <div><strong>Condición incumplida:</strong> ${fmt(c.conditionFailed)}</div>
              <div><strong>Por qué importa:</strong> ${fmt(c.whyItMatters)}</div>
              ${c.remainingAlternatives?.length ? `<div><strong>Alternativas abiertas:</strong> ${fmt(c.remainingAlternatives.join('; '))}</div>` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderHypothesisGroupCard(g, { isHeb, wordLookup, fmt }) {
  const groupTexts = [g.topic || '', ...(g.hypotheses || []).map((h) => h.proposal || '')];
  const groupEntries = collectQuotedWordEntries(groupTexts, wordLookup);
  const ambiguityText = g.ambiguityNote || g.tieExplanation || '';
  return `
    <div class="expert-hyp-group">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <strong style="font-size:12px;color:var(--text-primary)">${fmt(g.topic)}</strong>
        ${g.hasTie ? `<span class="expert-badge tie">Alternativas compatibles</span>` : ''}
      </div>
      ${renderWordPronGlossChips(groupEntries, isHeb, { clickable: true })}
      ${g.hasTie && ambiguityText ? `
        <div class="alert-tertiary-box" style="padding:8px 10px;font-size:12px;line-height:18px;white-space:pre-line">${fmt(ambiguityText)}</div>
      ` : (!g.hasTie && g.uncertaintySummary ? `
        <div class="muted" style="font-size:11px;line-height:16px">${fmt(g.uncertaintySummary)}</div>
      ` : '')}
      <div class="expert-hyp-grid">
        ${g.hypotheses.map((h) => renderHypothesisCard(h, wordLookup)).join('')}
      </div>
    </div>
  `;
}

function renderClauseCard(ca, {
  isHeb,
  level,
  showAlternatives,
  wordLookup,
  fmt,
  scopeId
}) {
  const scriptCls = isHeb ? 'hebrew-font' : 'greek-font';
  const dir = isHeb ? 'rtl' : 'ltr';
  const clauseSummary = pickClauseSummary(ca, level);
  const rootHit = ca.root?.text ? lookupSingleToken(ca.root.text, wordLookup) : null;
  const rootTranslit = rootHit?.translit || '';
  const groups = ca.hypothesisGroups || [];
  const prepList = ca.prepositionalPhrases || [];
  const variants = ca.translations?.variants || [];
  const clauseDomId = `expert-cl-${scopeId}-${ca.index}`;

  return `
    <section class="expert-clause-card" id="${esc(clauseDomId)}">
      <!-- 1. Clause header -->
      <div class="expert-clause-head">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0">
          <span class="expert-clause-num">Oración ${ca.index}/${ca.totalClauses}</span>
          <span class="expert-tree-pill">${esc(ca.type)}</span>
          ${ca.connector ? `<span class="muted" style="font-size:11px">conector: <strong class="${scriptCls}">${esc(ca.connector)}</strong></span>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          ${ca.hasTie ? `<span class="expert-badge tie">Empate</span>` : ''}
          ${ca.activeAltCount > 0 ? `<span class="mono-font muted" style="font-size:10px">${ca.activeAltCount} alternativa(s)</span>` : ''}
          ${ca.discardedCount > 0 ? `<span class="expert-badge discarded">${ca.discardedCount} descartada(s)</span>` : ''}
        </div>
      </div>

      <!-- Original clause text -->
      <div class="expert-clause-text ${scriptCls}" style="direction:${dir}">${esc(ca.originalText)}</div>

      <!-- Summary at selected explanation level -->
      ${clauseSummary ? `
        <div style="font-size:12px;line-height:17px;color:var(--text-secondary)">${fmt(clauseSummary)}</div>
      ` : ''}

      <!-- Unified syntactic skeleton & clickable word roles (replaces redundant word-by-word map) -->
      <div class="expert-clause-syntax">
        <div class="expert-tree-root">
          <span class="expert-micro-label">Núcleo:</span>
          <button type="button" class="expert-tree-node is-root" ${ca.root?.id ? `data-word-id="${esc(ca.root.id)}"` : 'disabled'}>
            <strong class="${scriptCls}" style="font-size:13px">${esc(ca.root?.text || '∅')}</strong>
            ${rootTranslit ? `<span class="muted" style="font-size:10px;font-style:italic">${esc(rootTranslit)}</span>` : ''}
            <span class="muted">«${esc(ca.root?.gloss || '')}»</span>
            <span class="expert-node-role">${esc(ca.root?.role || '')}</span>
          </button>
        </div>
        ${ca.children?.length ? `
          <div class="expert-tree-children" style="direction:${dir}">
            ${ca.children.map((ch) => {
              const chHit = lookupSingleToken(ch.text, wordLookup);
              const chTranslit = chHit?.translit || '';
              const headHit = ch.headText ? lookupSingleToken(ch.headText, wordLookup) : null;
              return `
                <button type="button" class="expert-tree-node" style="direction:ltr" data-word-id="${esc(ch.id)}" title="Toca para inspeccionar «${esc(ch.text)}»">
                  <span class="${scriptCls}" style="font-weight:700">${esc(ch.text)}</span>
                  ${chTranslit ? `<span class="muted" style="font-size:10px;font-style:italic">${esc(chTranslit)}</span>` : ''}
                  <span class="muted">«${esc(ch.gloss)}»</span>
                  <span class="expert-node-role">${esc(ch.role)}</span>
                  ${ch.headText ? `<span class="muted" style="font-size:10px">→ ${esc(ch.headText)}${headHit?.translit ? ` (${esc(headHit.translit)})` : ''}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}
        ${prepList.length ? `
          <div class="expert-inline-prep">
            <span class="expert-micro-label">Prep.:</span>
            ${prepList.map((p) => `
              <span class="expert-prep-chip">
                <strong class="${scriptCls}">${esc(p.span)}</strong>${p.caseLabel ? ` <span class="muted">(${esc(p.caseLabel)})</span>` : ''}
              </span>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <!-- 2. Grammatical Translations for THIS sentence -->
      <div class="expert-clause-block">
        <span class="expert-block-title">Traducciones gramaticales de esta oración</span>
        <div class="expert-translation-main">
          <strong>Orientativa (literal por orden):</strong>
          <span>«${esc(ca.translations?.orientativa || '')}»</span>
        </div>
        ${variants.length ? `
          <div class="expert-variant-list">
            <span class="expert-sublabel">Lecturas según cada interpretación gramatical:</span>
            ${variants.map((v) => `
              <div class="expert-variant-item">
                <span class="${statusBadgeClass(v.status)}" style="font-size:9px;padding:1px 4px">${esc(v.status)}</span>
                <span><strong>${fmt(v.label)}:</strong> ${fmt(v.effect)}</span>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="muted" style="font-size:11px">Sin variantes gramaticales adicionales detectadas para esta oración.</div>
        `}
      </div>

      <!-- 3. Grammatical Interpretations / Hypotheses for THIS sentence -->
      ${groups.length ? `
        <div class="expert-clause-block">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
            <span class="expert-block-title">Interpretaciones gramaticales (${groups.length} tema${groups.length === 1 ? '' : 's'})</span>
          </div>
          ${showAlternatives ? `
            <div style="display:flex;flex-direction:column;gap:6px">
              ${groups.map((g) => renderHypothesisGroupCard(g, { isHeb, wordLookup, fmt })).join('')}
            </div>
          ` : `
            <div class="muted" style="font-size:11px">
              Interpretaciones ocultas temporalmente (${ca.activeAltCount} alternativa(s) abierta(s)). Pulsa «Mostrar interpretaciones» arriba para verlas.
            </div>
          `}
        </div>
      ` : ''}
    </section>
  `;
}

/**
 * Renderiza el Motor Gramatical Experto ordenado cláusula por cláusula
 * (oración por oración), agrupando en cada oración:
 * 1. Estructura sintáctica y roles (interactivos)
 * 2. Traducciones gramaticales (orientativa y variantes según interpretación)
 * 3. Interpretaciones gramaticales posibles (respaldadas, posibles, empatadas, descartadas)
 */
export function renderExpertAnalysisSection({
  expertReport: rawReport,
  words = [],
  refLabel = '',
  libraryRuleTitles = [],
  level = EXPLANATION_LEVELS.SIMPLE,
  showTrace = false,
  showAlternatives = true,
  showGuide = false,
  guideDepth = 1,
  appState = null,
  scopeId = 'corpus'
}) {
  const expertReport = ensureUIResult(rawReport);
  if (!expertReport) return '';
  const effectiveLevel = EXPLANATION_LEVELS.SIMPLE;
  const activeDepth = guideDepth === 3 ? 3 : (guideDepth === 2 ? 2 : 1);
  const libGuide = selectVerseLibraryExplanations(expertReport, {
    refLabel,
    depth: activeDepth
  });

  expertCopyCache.set(scopeId, buildExpertAnalysisCopyText({
    expertReport,
    words,
    refLabel,
    level: effectiveLevel,
    libraryRuleTitles,
    prompt: EXPERT_AI_PROMPT
  }));

  const isHeb = expertReport.language === 'hebrew';
  const wordLookup = buildWordLookup(words, expertReport.wordAnalyses || []);
  const fmt = (txt) => enrichQuotedText(txt, wordLookup);
  const summaryText = pickExplanationLevel(expertReport.summaryExplanations, effectiveLevel);
  const clauseAnalyses = expertReport.clauseAnalyses || [];
  const verseLevelGroups = expertReport.verseLevelHypothesisGroups || [];
  const totalGroups = (expertReport.hypothesisGroups || []).length;
  const totalActiveAlts = (expertReport.hypothesisGroups || []).reduce((acc, g) => acc + Math.max(0, g.activeCount - 1), 0);
  const missing = expertReport.missingDataNotices || [];
  const conflicts = expertReport.ruleConflicts || [];
  const readiness = appState ? getLocalEngineReadiness(appState) : null;
  const hasRefLiteral = Boolean(
    expertReport.translations?.literal?.label?.includes('referencia') &&
    expertReport.translations?.literal?.text
  );

  return `
    <div class="expert-panel" data-expert-scope="${esc(scopeId)}">
      <!-- Header & Copy Action -->
      <div class="expert-header-row">
        <div>
          <strong style="font-size:12px;color:var(--primary)">
            Análisis gramatical · ${isHeb ? 'Hebreo Bíblico' : 'Griego Koiné'}
          </strong>
          <div class="muted" style="font-size:10px">
            ${clauseAnalyses.length} oración${clauseAnalyses.length === 1 ? '' : 'es'}
            ${expertReport.hasAnnotatedSyntaxCorpus ? ` · ${esc(expertReport.annotatedCorpusName)}` : ' · Inferencia por reglas locales'}
          </div>
        </div>
        <div class="expert-level-switch" role="group" aria-label="Exportación">
          <button type="button" class="pill-btn" data-copy-expert="${esc(scopeId)}" title="Copiar el análisis y el prompt para IA al portapapeles" style="display:inline-flex;align-items:center;gap:4px">
            ${ICONS.copy}
            <span>Copiar el análisis</span>
          </button>
        </div>
      </div>

      <!-- Summary & Quick Clause Nav -->
      <div class="subtle-box" style="display:flex;flex-direction:column;gap:6px">
        <div style="font-size:12px;line-height:17px;color:var(--text-primary)">${fmt(summaryText)}</div>
        ${(clauseAnalyses.length > 1 || totalGroups > 0) ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
            ${clauseAnalyses.length > 1 ? `
              <div class="flow-row" style="gap:4px">
                ${clauseAnalyses.map((ca) => `
                  <button type="button" class="pill-btn" data-scroll-expert-clause="expert-cl-${esc(scopeId)}-${ca.index}" style="min-height:24px;padding:2px 7px;font-size:10px">
                    Oración ${ca.index}${ca.activeAltCount > 0 ? ` · ${ca.activeAltCount} alt.` : ''}
                  </button>
                `).join('')}
              </div>
            ` : '<span></span>'}
            ${totalGroups > 0 ? `
              <button type="button" class="pill-btn" data-toggle-expert-alts="${esc(scopeId)}" style="min-height:24px;padding:2px 8px;font-size:10px">
                ${showAlternatives ? `Ocultar interpretaciones (${totalActiveAlts} alt.)` : `Mostrar interpretaciones (${totalActiveAlts} alt.)`}
              </button>
            ` : ''}
          </div>
        ` : ''}
      </div>

      <!-- Clause-by-Clause Ordered Analysis -->
      ${clauseAnalyses.length ? `
        <div class="expert-clauses-stack">
          ${clauseAnalyses.map((ca) => renderClauseCard(ca, {
            isHeb,
            level: effectiveLevel,
            showAlternatives,
            wordLookup,
            fmt,
            scopeId
          })).join('')}
        </div>
      ` : ''}

      <!-- Any verse-level hypotheses not tied to a single clause -->
      ${verseLevelGroups.length && showAlternatives ? `
        <div class="expert-clause-card">
          <div class="expert-clause-head">
            <span class="expert-clause-num">Alcance global del versículo</span>
          </div>
          ${verseLevelGroups.map((g) => renderHypothesisGroupCard(g, { isHeb, wordLookup, fmt })).join('')}
        </div>
      ` : ''}

      <!-- Optional Reference Literal Translation (Tanda 1) -->
      ${hasRefLiteral ? `
        <div class="subtle-box" style="font-size:12px">
          <strong>${esc(expertReport.translations.literal.label)}:</strong>
          ${fmt(expertReport.translations.literal.text)}
          <div class="muted" style="font-size:10px;margin-top:2px">${fmt(expertReport.translations.naturalNote)}</div>
        </div>
      ` : ''}

      <!-- Missing Data Transparency -->
      ${missing.length ? `
        <div class="alert-tertiary-box">
          <strong style="font-size:11px">Límites del corpus local</strong>
          ${missing.map((m) => `
            <div style="margin-top:3px;font-size:11px;line-height:15px">
              <strong>${fmt(m.missingItem)}:</strong> ${fmt(m.whatCannotBeDetermined)}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- Applied Master Linguistic Explanation Library Accordion -->
      ${libGuide ? `
        <div class="accordion-section">
          <button type="button" class="accordion-trigger" data-toggle-expert-guide="${esc(scopeId)}">
            <div style="min-width:0;flex:1">
              <div class="accordion-title" style="font-size:12px">Guía lingüística aplicada</div>
              <div class="accordion-subtitle">
                ${libGuide.entries.length} explicación${libGuide.entries.length === 1 ? '' : 'es'} pertinente${libGuide.entries.length === 1 ? '' : 's'} para este versículo
                ${libGuide.statusSummary ? ` · ${esc(libGuide.statusSummary.title.replace(/^Resultado:\s*/i, ''))}` : ''}
              </div>
            </div>
            <span>${showGuide ? ICONS.expandLess : ICONS.expandMore}</span>
          </button>

          ${showGuide ? `
            <div class="accordion-body">
              <div class="flow-row" style="gap:4px;align-items:center" role="group" aria-label="Profundidad de explicación">
                <span class="muted" style="font-size:11px;margin-right:2px">Profundidad:</span>
                ${[[1, 'Breve'], [2, 'Detallada'], [3, 'Contextual']].map(([d, label]) => `
                  <button type="button" class="pill-btn${activeDepth === d ? ' active' : ''}" data-expert-guide-depth="${d}" style="min-height:24px;padding:2px 8px;font-size:10px${activeDepth === d ? ';background:var(--primary);color:var(--on-primary)' : ''}">
                    ${label}
                  </button>
                `).join('')}
              </div>

              ${libGuide.statusSummary ? `
                <div class="subtle-box" style="font-size:11px;line-height:17px">
                  <strong>${esc(libGuide.statusSummary.title.replace(/^Resultado:\s*/i, 'Estado del análisis: '))}</strong>
                  <div style="margin-top:2px">${esc(sanitizeNaturalText(libGuide.statusSummary.text))}</div>
                </div>
              ` : ''}

              ${libGuide.dynamicConclusion ? `
                <div class="subtle-box" style="font-size:12px;line-height:18px">
                  <strong>Síntesis de este versículo</strong>
                  <div style="margin-top:2px">${fmt(sanitizeNaturalText(libGuide.dynamicConclusion))}</div>
                </div>
              ` : ''}

              ${libGuide.dynamicAmbiguity ? `
                <div class="alert-tertiary-box" style="font-size:11px;line-height:17px">
                  <strong>Alternativas abiertas en el pasaje</strong>
                  <div style="margin-top:2px">${fmt(sanitizeNaturalText(libGuide.dynamicAmbiguity))}</div>
                </div>
              ` : ''}

              ${libGuide.entries.map((entry) => `
                <div class="subtle-box" style="font-size:12px;line-height:18px">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap">
                    <strong style="font-size:12px;color:var(--primary)">${esc(entry.title)}</strong>
                    ${entry.reason ? `<span class="muted" style="font-size:10px">${esc(entry.reason)}</span>` : ''}
                  </div>
                  <div style="margin-top:3px;color:var(--text-primary)">${fmt(sanitizeNaturalText(entry.text))}</div>
                </div>
              `).join('')}

              ${libGuide.warnings?.length ? `
                <div class="alert-tertiary-box" style="font-size:11px;line-height:17px">
                  <strong style="font-size:11px">Advertencias lingüísticas relevantes</strong>
                  ${libGuide.warnings.map((w) => `
                    <div style="margin-top:4px">
                      <strong>${esc(w.title)}:</strong> ${esc(sanitizeNaturalText(w.text))}
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${libGuide.glossary?.length ? `
                <div class="subtle-box" style="font-size:11px;line-height:17px">
                  <strong>Términos gramaticales usados aquí</strong>
                  ${libGuide.glossary.map((g) => `
                    <div style="margin-top:3px">• <strong>${esc(g.term)}:</strong> ${esc(g.definition)}</div>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Linguistic Foundations Accordion (no internal math traces) -->
      <div class="accordion-section">
        <button type="button" class="accordion-trigger" data-toggle-expert-trace="${esc(scopeId)}">
          <div style="min-width:0;flex:1">
            <div class="accordion-title" style="font-size:12px">Base lingüística y límites del análisis</div>
            <div class="accordion-subtitle">
              ${expertReport.observations?.corpusNotice ? esc(expertReport.observations.corpusNotice) : 'Análisis local basado en morfología y reglas gramaticales'}
            </div>
          </div>
          <span>${showTrace ? ICONS.expandLess : ICONS.expandMore}</span>
        </button>

        ${showTrace ? `
          <div class="accordion-body">
            ${conflicts.length ? `
              <div class="alert-tertiary-box">
                <strong>Tensiones gramaticales detectadas</strong>
                ${conflicts.map((c) => `<div style="font-size:11px;margin-top:3px">• ${fmt(c.explanation)}</div>`).join('')}
              </div>
            ` : ''}

            <div class="subtle-box" style="font-size:11px;line-height:17px">
              <div><strong>Origen del análisis sintáctico:</strong> ${esc(expertReport.observations?.corpusNotice || 'Inferencia gramatical local.')}</div>
              ${expertReport.observations?.hebrewParallelismDetected ? `<div style="margin-top:4px">Se observaron indicios de paralelismo estructural entre cláusulas contiguas del versículo.</div>` : ''}
              ${expertReport.correlativePairs?.length ? `<div style="margin-top:4px">Construcciones correlativas reconocidas: ${expertReport.correlativePairs.map((p) => esc(p.label)).join('; ')}.</div>` : ''}
            </div>

            ${readiness ? `
              <div class="subtle-box" style="margin-top:4px">
                <strong style="font-size:11px">Estado de recursos locales del motor (${esc(readiness.storageMode)})</strong>
                <div class="expert-readiness-grid">
                  ${readiness.resources.map((r) => `
                    <div class="expert-readiness-item">
                      <span class="${r.ready ? 'expert-dot ok' : 'expert-dot warn'}"></span>
                      <span style="font-size:11px">${esc(r.name)}${r.note ? ` <span class="muted">(${esc(r.note)})</span>` : ''}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}
