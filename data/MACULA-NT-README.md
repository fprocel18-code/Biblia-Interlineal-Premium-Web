# MACULA — Nuevo Testamento griego (Nestle 1904)

Este paquete contiene la conversión de los 27 archivos XML `Nestle1904/lowfat` de MACULA a JSON por libro. Conserva las palabras griegas, referencias, identificadores, lemas, números Strong, morfología, atributos sintácticos y árboles `wg` segmentados por versículo.

Se excluyeron deliberadamente los campos de glosa/traducción (`gloss`, `English`, `Chinese` y equivalentes) para no duplicar los recursos léxicos en español de la aplicación. Los códigos de dominio semántico y Louw–Nida (`domain`, `ln`) se conservan como identificadores de origen, no como definiciones traducidas.

## Estructura

`data/macula/greek/nestle1904/{book}.json` — un archivo por libro. `manifest.json` contiene el inventario y los conteos.

## Licencia y atribución

MACULA Greek Linguistic Datasets © Biblica, Inc. y colaboradores, licencia CC BY 4.0. Atribución requerida: **“MACULA Greek Linguistic Datasets, available at https://github.com/Clear-Bible/macula-greek/”**. Esta atribución no implica respaldo de los titulares. Revise también los avisos/licencias de las fuentes incorporadas que se describen en el `LICENSE.md` original de MACULA.

Fuente original: https://github.com/Clear-Bible/macula-greek/
