# Biblia Interlineal Premium — edición web

Esta carpeta es una primera conversión funcional de la aplicación Android a HTML/CSS/JavaScript estático. Conserva los archivos JSON del corpus original y permite publicar en GitHub Pages.

## Publicar en GitHub Pages
1. Descomprime el ZIP de esta edición web.
2. Copia el contenido de esta carpeta (index.html, css/, js/, data/, assets/, manifest.webmanifest y sw.js) a la raíz del repositorio `Biblia-Interlineal-Premium` o a una carpeta `docs/`.
3. En GitHub abre **Settings → Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/ (root)` (o `/docs` si lo copiaste ahí), y guarda.
6. Espera a que termine la publicación. La URL será `https://fprocel18-code.github.io/Biblia-Interlineal-Premium/` si se publica desde la raíz.

## Funciones incluidas en esta primera versión
- Lector interlineal para los 66 libros, navegación por capítulo y palabra.
- Inspector de palabra con forma griega, transliteración, lema, morfología y Strong cuando existe.
- Búsqueda en el índice de 13.042 lemas.
- Diccionario Strong griego.
- Biblioteca de 40 reglas de gramática y curso de 6 módulos.
- Notas locales en el navegador.
- Tema claro/oscuro y estructura PWA básica.

## Limitaciones que requieren una segunda etapa
- Sincronización de notas con Firebase/Google requiere configurar credenciales y reglas web seguras.
- El facsímil manuscrito y su visor interactivo requieren adaptar el flujo Android de selección de imagen.
- La búsqueda actual consulta el índice de lemas; no reconstruye todavía toda la concordancia contextual en cada versículo.
- Los analizadores Kotlin (sintaxis, parser CCAT, morfología) requieren portarse a JavaScript; esta primera entrega muestra los campos ya incluidos en los datos.
- Los archivos de datos son los incluidos en el ZIP Android original; no se ha inventado ni sustituido el corpus.

## Ejecución local y modo offline (iPad / PWA)
Por las restricciones del navegador sobre `fetch` desde `file://`, ejecuta mediante un servidor estático (por ejemplo `npm start`, GitHub Pages o `python -m http.server`).

Para instalarla en **iPad (Safari)** y descargar **todos los recursos offline** antes de activar el modo avión, consulta [README.md](./README.md).

Al actualizar archivos del proyecto, regenera el inventario offline y el Service Worker con:
```bash
npm run generate:offline
```
