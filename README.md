# Biblia Interlineal Premium Web (PWA 100 % Offline para iPad)

Aplicación web progresiva (PWA) para el estudio del **griego koiné**, **hebreo bíblico**, **Septuaginta (LXX)**, **Nuevo Testamento** (HGIB, NA28, TR y TAGNT), **diccionarios Strong (griego y hebreo)**, **concordancias**, **reglas gramaticales** y **notas locales**.

Todos los cálculos y datos se ejecutan localmente en el dispositivo, sin inteligencia artificial generativa, sin claves API, sin suscripciones y sin conexión permanente a Internet.

## Instalar en iPad (Safari / iPadOS)

1. Abre la aplicación publicada en **Safari** (por ejemplo, `https://fprocel18-code.github.io/Biblia-Interlineal-Premium-Web/`).
2. Espera a que termine la carga inicial con conexión **Wi-Fi**.
3. Pulsa el botón **Compartir** (cuadrado con flecha hacia arriba) en la barra de Safari.
4. Selecciona **Añadir a pantalla de inicio**.
5. Confirma el nombre (**Biblia IP** o el que prefieras) y pulsa **Añadir**.
6. Cierra Safari y abre la aplicación desde el **nuevo icono en tu pantalla de inicio** (se abrirá a pantalla completa, en modo independiente `standalone`).

> **Recomendación:** Usa siempre la app desde el icono de la pantalla de inicio en lugar de una pestaña normal de Safari. En iPadOS esto mejora la estabilidad del almacenamiento local.

## Descargar TODOS los recursos antes de desconectar Internet

1. Con conexión **Wi-Fi**, abre la app desde el icono de tu pantalla de inicio.
2. En la pantalla **Inicio**, baja hasta la sección **DESCARGA Y ALMACENAMIENTO OFFLINE** y tócala para desplegarla.
3. Pulsa **DESCARGAR TODOS LOS RECURSOS**.
   - El sistema descarga por bloques todos los archivos necesarios (~110 MB en total), incluyendo:
     - Interfaz, hojas de estilo, scripts y extensiones (`Estudio Extendido` y `Calculadoras`).
     - Las 4 fuentes tipográficas locales (griego, hebreo, UI y monoespaciada) e iconos.
     - Los 66 libros bíblicos (LXX griega, Hebreo Masorético interlineal, NT HGIB, NT Crítico NA28/TR/TAGNT).
     - Las 14 traducciones paralelas precompiladas (`data/parallel_books/*.json.gz`).
     - Diccionarios Strong griego y hebreo, TBESG, TFLSJ e índices de lemas.
     - Concordancias griega y hebrea y anotaciones sintácticas NT (`MACULA`).
     - Reglas gramaticales y lecciones.
   - Si la descarga se interrumpe (por ejemplo, al cerrar la app o perder señal), puedes pulsar de nuevo **DESCARGAR TODOS LOS RECURSOS** para **reanudarla** desde donde quedó.
4. Al terminar, el sistema verifica la integridad real (SHA-256 / estructura) de cada archivo guardado en **Cache Storage**.
5. Solo cuando **todos** los archivos estén verificados localmente aparecerá el estado:
   **`APLICACIÓN LISTA PARA USO OFFLINE`**.

### Verificar y actualizar sin perder tus notas

- **VERIFICAR ARCHIVOS:** Comprueba uno por uno que todos los archivos del inventario existan realmente en la caché local y estén íntegros. Si iPadOS eliminó algún archivo por falta de espacio, te lo indicará con exactitud para que puedas volver a descargarlo.
- **ACTUALIZAR CONTENIDO:** Con conexión, busca una nueva versión de `data/offline_inventory.json` y del Service Worker (`sw.js`). Descarga únicamente los archivos nuevos o modificados y **no borra** el corpus previo ni tus notas locales si la actualización falla o se interrumpe.

### Protección de datos y límites de iPadOS

- Las **notas locales**, el **tema claro/oscuro** y el **progreso de práctica** se almacenan de forma independiente en el navegador (`localStorage`), separados de las cachés de la aplicación (`bip-shell-*` y `bip-corpus-v1`).
- Los archivos fuente en bruto de las 14 biblias ya están precompilados en `data/parallel_books/*.json.gz` (conservando intactos los originales en el repositorio, pero evitando duplicar ~97 MB en el iPad).
- iPadOS puede liberar almacenamiento si el dispositivo queda con muy poco espacio libre. Conviene exportar una copia de seguridad periódica desde la pestaña **Notas → Exportar**.

## Regenerar inventario offline (desarrollo / GitHub Pages)

Cada vez que se modifique algún archivo HTML, CSS, JS, fuente, imagen o archivo en `data/`, ejecuta:

```bash
npm run generate:offline
```

Esto actualiza automáticamente `data/offline_inventory.json` (con tamaños y hashes SHA-256 reales) y sincroniza la versión y lista de precarga del Service Worker (`sw.js`), manteniendo compatibilidad con subdirectorios de **GitHub Pages** (`./`).

## Pruebas locales

```bash
npm run lint
npm run validate
npm run test:math
npm run test:grammar
node scripts/test-offline-pwa.mjs
```
