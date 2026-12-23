# Motor Gramatical, Morfológico, Sintáctico y de Evaluación de Traducciones

Documentación técnica de la arquitectura integrada en **Biblia Interlineal Premium Web** (100 % offline, determinista, sin APIs externas ni sesgo doctrinal).

## 1. Arquitectura y módulos (`js/grammar-engine/`)

| Módulo | Responsabilidad | Fuentes reutilizadas |
| --- | --- | --- |
| `evidence.js` | **Motor G**: Trazabilidad y evidencia en 4 niveles (`DATO_DIRECTO`, `ANALISIS_FUNDAMENTADO`, `POSIBILIDAD`, `NO_DETERMINADO`). | Estándar interno de transparencia |
| `alignment-morph.js` | **Motores A y B**: Alineación palabra por palabra (`exact`, `probable`, `unconfirmed`) y análisis morfológico pedagógico griego y hebreo. | `js/macula-repo.js`, `js/syntax-analyzer.js`, `js/hebrew-morph.js`, `stepbible_tegmc.json` |
| `pedagogy.js` | **Sistema H**: Explicaciones de dos niveles (sencilla y técnica), activación automática de las 54 reglas y guía progresiva de 7 desplegables por palabra. | `data/greek_grammar_rules.json`, `TERMINOLOGY_ENTRIES` |
| `constructions-syntax.js` | **Motores C, D y E**: Grafo sintáctico interactivo (cláusulas y bloques clicables), detectores de construcciones griegas y hebreas (9 dimensiones académicas) y análisis semántico contextual vs. diccionario. | Árboles MACULA (`wg`), `js/strongs-repo.js`, Louw-Nida y SDBH |
| `translation-evaluator.js` | **Motor F**: Evaluación neutral de traducciones alternativas clasificadas en grados `A`, `B`, `C` y `D`. Incluye fichas curadas para pasajes clásicos y evaluadores dinámicos para dativos sin preposición y predicados anartros preverbales. | MACULA, morfología y bibliografía gramatical estándar |
| `index.js` | Fachada unificada (`analyzeVerseComplete`, `analyzeWordComplete`) con caché LRU ligero en memoria (máx. 40 versículos) para dispositivos Android modestos. | Todos los módulos anteriores |

## 2. Cobertura real auditada del corpus

- **MACULA Hebreo (WLC)**: 39/39 libros, 23,213 versículos, 475,911 palabras. ID/lema/morfología: 100.00 %, Strong y presencia en árbol sintáctico: 99.64 %, rol directo a nivel de palabra: 23.10 %, marco argumental (`frame`): 14.54 %. `dupIds: 0`, `brokenTreeRefs: 0`.
- **MACULA Griego (Nestle 1904)**: 27/27 libros, 7,943 versículos, 137,779 palabras. ID/lema/morfología/Strong/árbol sintáctico: 100.00 %, dominio y Louw-Nida: 92.39 %, rol directo a nivel de palabra: 33.95 %, `frame`: 18.50 %, `referent`: 10.50 %. `dupIds: 0`, `brokenTreeRefs: 0`.
- **Diccionarios Strong**: 5,624 entradas griegas, 8,680 hebreas.
- **STEPBible TEGMC**: 1,135 códigos morfológicos.
- **Biblioteca Gramatical (`data/greek_grammar_rules.json`)**: 54/54 reglas con explicación académica, explicación sencilla (`dummiesExplanation`), ejemplos concretos, referencias bíblicas y nota de rigor. (Corrección documentada: `caso_dativo`, «absorbio» → «absorbió»).
- **Respaldo compacto SBLGNT**: 27 archivos intactos en `data/macula_nt/`.

## 3. Sistema de alineación (3 estados)

1. **`exact` (Correspondencia exacta)**: coincidencia normalizada de forma o lema sin ajuste de versificación y sobre edición completa (`WLC` o `Nestle1904`).
2. **`probable` (Correspondencia probable)**: coincidencia parcial (prefijos/clíticos), por Strong o mediante ajuste de versificación masorética (ej. Salmos 45:6 ES ↔ 45:7 MT, Isaías 9:6 ES ↔ 9:5 MT, Miqueas 5:2 ES ↔ 5:1 MT).
3. **`unconfirmed` (Correspondencia no confirmada)**: ausencia de token MACULA (ej. modo LXX griega) o discrepancia real entre ediciones textuales.

## 4. Criterios de evidencia y neutralidad

- **Color verde (franja contextual superior)**: indica *exclusivamente* disponibilidad de análisis estructural en el versículo. Nunca valida una interpretación doctrinal.
- **Grados de evaluación de traducción (`translation-evaluator.js`)**:
  - `A`: Traducción gramaticalmente posible.
  - `B`: Traducción gramaticalmente favorecida.
  - `C`: Traducción contextual y semánticamente mejor respaldada.
  - `D`: Incompatible con los datos o requiere supuestos adicionales.

## 5. Limitaciones conocidas

- La Septuaginta griega (LXX) no cuenta con árboles sintácticos MACULA equivalentes a WLC; el análisis sintáctico del AT se activa en modo **Hebreo (WLC)**.
- Algunos versículos presentan diferencias de conteo de tokens entre el interlineal y MACULA por segmentación de prefijos, clíticos o variantes textuales (mostradas explícitamente en la tarjeta de integridad).
- Los códigos `domain` y `ln` (Louw-Nida) cubren el 92.39 % del NT griego; no existen en el corpus WLC hebreo (el cual provee `sdbh`, `lexdomain` y `coredomain` en entradas léxicas).
- Los detectores dinámicos de construcciones no sustituyen el análisis semántico del discurso completo (p. ej. distinción fina entre genitivo subjetivo/objetivo o dativo instrumental/locativo).

## 6. Cómo añadir nuevas reglas o explicaciones

1. **Nueva regla en la Biblioteca**: añade un objeto al arreglo de `data/greek_grammar_rules.json` con `id`, `title`, `category`, `simpleSummary`, `detailedExplanation`, `dummiesExplanation`, `rigorNote`, `concreteExamples` y `bibleRefs`.
2. **Explicación de rasgo morfológico**: agrega una entrada en `FEATURE_PEDAGOGY` dentro de `js/grammar-engine/pedagogy.js` con `simple`, `technical`, `whyItMatters`, `commonMistake` y `relatedRuleIds`.
3. **Evaluación de traducción curada**: agrega la clave `<bookId>:<capítulo>:<versículo>` en `CURATED_EVALUATIONS` dentro de `js/grammar-engine/translation-evaluator.js` respetando los cuatro grados `A/B/C/D` y la neutralidad doctrinal.
4. **Actualizar caché offline**: ejecuta `npm run generate:offline && npm run lint && npm run test:offline && npm run test:app && node scripts/test-grammar-engine.mjs`.
