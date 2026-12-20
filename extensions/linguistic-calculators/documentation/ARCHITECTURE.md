# Calculadoras Lingüísticas — Arquitectura Complementaria

Este módulo amplía **Biblia Interlineal Premium Web** de manera **100 % aditiva** dentro de `extensions/linguistic-calculators/`. Ningún archivo original del proyecto ni de las extensiones previas ha sido modificado, eliminado, renombrado o movido.

## Acceso a la interfaz

- Web / servidor local: `/extensions/linguistic-calculators/ui/calculators.html`
- Enlaces directos de navegación hacia `../../index.html` (lector principal original) y `../studio.html` (Estudio Gramatical Extendido).
- **Límite documentado de integración:** dado que `index.html`, `sw.js`, `package.json` y `scripts/prepare-web.mjs` están protegidos contra modificaciones, esta interfaz opera como **herramienta complementaria independiente** (no añade botones dentro del lector original ni se copia automáticamente al `www/` del APK Android hasta que se autorice editar `scripts/prepare-web.mjs`).

## Motores e índices reutilizados (sin duplicación)

| Módulo nuevo | Motores / datos originales reutilizados |
| --- | --- |
| `core/calculator-adapter.js` | `js/grammar-engine/core/grammar-engine.js`, `js/ccat-parser.js`, `extensions/engine/*.js`, `extensions/learning/*.js` |
| `greek/greek-morphology-calc.js` (Calc. 1) | `analyzeVerseExpert()`, `data/diccionario_griego_strong.json`, `data/macula_nt/*.json.gz` |
| `greek/greek-verb-calc.js` (Calc. 2) | `analyzeVerseExpert()`, cláusulas de `greek-syntax.js` |
| `greek/greek-case-prep-calc.js` (Calc. 3) | Dependencias y sentidos preposicionales de `greek-syntax.js` |
| `hebrew/hebrew-morphology-calc.js` (Calc. 1) | `analyzeVerseExpert()`, `data/diccionario_hebreo_strong.json` (sin casos griegos) |
| `hebrew/hebrew-verb-calc.js` (Calc. 2) | `parseHebrewMorphology()`, `data/diccionario_hebreo_strong.json` |
| `hebrew/hebrew-relations-calc.js` (Calc. 3) | Dependencias de `hebrew-syntax.js` (constructo, `אֵת`, prefijos y sufijos) |
| `syntax/structure-analyzer.js` (Calc. 4) | `clauses`, `dependencies` y `constructions` de `analyzeVerseExpert()` |
| `syntax/syntax-tree-builder.js` | `syntaxTree` generado por `greek-syntax.js` / `hebrew-syntax.js` |
| `concordance/root-lemma-explorer.js` (Calc. 5) | `data/lemma_index.json`, `data/hebrew_lemma_index.json.gz`, diccionarios Strong |
| `concordance/frequency-concordance-calc.js` (Calc. 6) | `data/concordance_greek/shard_0..19.json`, `data/concordance_hebrew/shard_0..19.json`, `extensions/engine/linguistic-statistics.js` |
| `comparison/structural-similarity-calc.js` (Calc. 7) | `extensions/engine/pattern-comparison-engine.js` |
| `comparison/construction-context-calc.js` (Calc. 8) | `extensions/engine/grammar-pattern-search.js`, `extensions/engine/context-comparison-engine.js` |
| `comparison/translation-comparator-calc.js` (Calc. 9) | `data/parallel_books/*.json.gz` preservando `TNM1987` #1 y `TNM2019` #2 |
| `pedagogy/calculator-guided-flow.js` | Integra las 9 calculadoras, el árbol, reglas, evidencias y `practice-generator.js` |

## Funcionamiento offline e índices locales

- **Cero llamadas de red externas**, cero claves API, cero IA remota, cero telemetría.
- **No duplica corpus ni índices:** lee directamente los archivos preconstruidos de `data/`.
- Para consultar concordancias de un código Strong, calcula `shard = número % 20` (idéntica convención que `js/data-loader.js`) y decodifica entradas compactas `bookIdx|capítulo|versículo`.
- Si algún índice opcional faltase en el futuro, puede reconstruirse desde los propios libros de `data/` sin alterar esta extensión.
- La persistencia de práctica reutiliza exclusivamente `localStorage` (`bip-ext-learning-progress-v1`).

## Limitaciones reales del corpus

1. **AT hebreo (`data/hebrew_books/*.json.gz`):** ofrece morfología `hgib`, pero **no** árboles sintácticos anotados (equivalente ETCBC/BHSA). Toda relación sintáctica se marca como `INFERENCIA`.
2. **Septuaginta (`data/books/lxx_*.json`):** ofrece morfología CCAT/CATSS, sin corpus sintáctico anotado.
3. **Nuevo Testamento griego:** combina morfología TAGNT/hgib con anotaciones sintácticas de `data/macula_nt/*.json.gz` donde coincida el alineamiento de tokens.
4. **Concordancia por shards:** registra apariciones **por versículo** (una entrada por versículo aunque un código Strong se repita varias veces en el mismo versículo).
