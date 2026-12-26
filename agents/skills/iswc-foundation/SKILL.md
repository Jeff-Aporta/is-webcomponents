---
name: iswc-foundation
description: "Estándar de creación y mantenimiento de APPS sobre el kit iswc-base (el «create-react-app» de ISWC, vanilla + web components + Deno). Usar al crear una app nueva (create-iswc-app), al añadir componentes, vistas o demos a una app ISWC, al escribir sus specs y pruebas WHAT, al actualizar pines o vendor del kit, al configurar build, gate de pruebas (Stagehand) o sync a entregable, o al alinear una app existente (ISW…) con el estándar. Todas las apps ISWC deben ser homogéneas: misma estructura, mismas tareas, mismas reglas."
title: iswc-foundation — el estándar de las apps ISWC
tags: [iswc-base, skills]
aliases: [iswc-foundation]
---
<!-- @vendor 2026-10-14T01:16:34.698Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/SKILL.md -->

# iswc-foundation — el estándar de las apps ISWC

Una app ISWC es una app estática (HTML + módulos ES servidos tal cual) hecha con el kit **iswc-base**
(`iswc-*`) y componentes propios `<prefijo>-*`, en **Deno**, sin framework ni bundler en runtime.
Este estándar es el que siguen todas (ISW-TestPatyIA y las nuevas) para que se mantengan,
actualicen y escalen igual, por cualquier agente en cualquier sesión.

<!-- catalogo-ecosistema:inicio -->
## Catálogo del ecosistema: reutilizar por plugin, nunca redefinir

Antes de crear **cualquier** componente, búscalo en el catálogo de TODO el ecosistema:
[references/ecosistema.md](../iswc-base/references/ecosistema.md). Trae el núcleo `iswc-*`, los plugins del kit (ui-kit, data-kit con los
diagramas `iswd-*`, docs-kit) y los componentes de cada app que publica `dist/cdn/plugin.json` (`av-*`, `crm-*`,
`m2-*`, `coco-*`, `cola-*`…). De cada tag da el repo, el prefijo, el SHA fijado, un resumen, la ficha `.md` y el bloque de carga.

1. **Si ya existe, se reutiliza por el sistema de plugins, con su SHA fijado**: el bloque
   `<script type="application/json" data-iswc-plugin>{usuario, repo, sha, tipo}</script>` o `iswcLoader.cargarPlugin(...)`.
   Nunca se copia su código ni se crea un equivalente con otro prefijo (no se crea un `ame-link`, porque ya existe `av-link`).
2. **Si no cubre el caso nuevo, se adapta en SU repo**: se vuelve genérico y transversal, se publica y las demás apps lo
   consumen por plugin.
3. **Crear, cambiar o borrar un componente obliga a actualizar el catálogo.** Lo hace solo el push: `avisar-vps.yml` →
   `dsh-gh-pull` en el VPS → `agents/scripts/vigilante-plugins.ts` del kit sube el pin al HEAD, actualiza el registro
   (`agents/scripts/plugins.json`) y regenera el catálogo. Una app nueva con `plugin.json` entra sola en su primer push.
   A mano, en el kit: `deno task pin-update` y luego `deno task catalogo:ecosistema` (`deno task sync:pins` también lo regenera).
4. El guardián `agents/tests/gobernanza/catalogo-ecosistema.test.ts` del kit falla si un tag publicado falta en el catálogo
   o si este trae un SHA viejo. Esta app publica su `plugin.json`: sus tags tienen que estar en el catálogo.
<!-- catalogo-ecosistema:fin -->

## 1. Crear una app: `create-iswc-app`

Se ejecuta **directo desde la URL** (Deno no necesita descargar ni clonar nada) o desde un checkout
local del kit. Pin = SHA de 40 hex publicado (el mismo que quedará fijo en la app):

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-app.mjs mi-app --prefijo=mia --titulo="Mi App"
# o, con el kit clonado:
# (dentro del kit, para probar plantillas sin publicar: deno run -A agents/skills/iswc-foundation/tools/create-iswc-app.ts ../mi-app --prefijo=mia)
cd mi-app && deno install && deno task build && deno task serve
```

Crea el esqueleto COMPLETO con un hola mundo vivo y el pin fijo: shell `<mia-app>`, vista `hola`
con `<mia-hola>`, registro de tags, base de componentes, Zod, SCSS, build con `?v=<hash>`, galería
de demos (la **compartida**: `<iswc-doc-demo>` + el catálogo de la app, ver [[17-demo-compartida|17]]),
gate de pruebas con Playwright determinista, sync a entregable, specs WHAT sembradas (`specs/` y
`specs/iswc/`), los casos base de prueba (e2e determinista del modal, e2e con `act()` de MiniMax
si hay `dev-token.json`, dominio) y `.gitignore` con `node_modules/` y `dev-token.json`. Las herramientas del kit quedan vendorizadas al **mismo SHA** del
pin. Opciones: `--prefijo`, `--titulo`, `--puerto`, `--sha`, `--repo`. Detalle: [[13-crear-app|references/13-crear-app.md]].

## 2. HOW STRONG obligatorios (no se negocian)

| # | Regla |
| --- | --- |
| 0 | **HTML sin comentarios** (`<!-- -->`, `/* */` en `<style>`, `//` en `<script>`) y con JS/CSS inline mínimo: la lógica va a un componente del kit; las anclas del build son `<template data-iswc>`. Test `html-sin-comentarios` |
| 1 | **Deno** (`deno.json` con `imports` fijados); vanilla + Web Components. Cero React/MUI/JSX/Babel/bundler en runtime |
| 2 | **Kit por CDN pineado**: un único SHA de 40 hex en toda la app. Nunca `@main`, `@latest`, SHA corto, GitHub Pages ni ramas en raw |
| 3 | **Protocolo de pines del kit** (`deno task pin` / `pin --nuevo=<sha40\|ultimo>` / `vendor:ISWC`): vendor = pin |
| 4 | **UI con `iswc-*`** y colores solo con tokens `--iswc-*`; no reinventar lo que el [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-base/catalog|catálogo]] trae |
| 5 | **Componente = 4 archivos hermanos**: `.ts` + `.scss` + `.md` (6 secciones) + `.json` (`iswc-preview/v1`). Lo verifica `tests/vistas/contrato-componentes.test.ts`, que se apoya en `kit-tags.ts`; el kit aplica la misma regla en su auditoría |
| 6 | **Registro único** en `src/js/kit-tags.ts` (`KIT_TAGS`, `APP_TAGS`, `VIEW_TAGS`) → registrador `L.registerApp` |
| 7 | **Vista = `view/<v>/`** con `index.html` aislado, `README.md`, `demo/`, `components/`, `utils/`; un shell por vista |
| 8 | **Zod** para todos los tipos; schemas en `src/js/consts/schemas.ts`; datos externos con `safeParse`, nunca `as` |
| 9 | **SCSS** anidado con `_tokens`/`_mixins`; build → CSS incrustado en el módulo (`import css from 'iswc:css'`); componentes con el molde del kit (`Componente` con `props`, `IswcReactive` con `@prop` si son atributos sueltos, `IswcElement` si es estático; `static tag/css/deps`, `define()`; nunca setters que reflejan a mano); hojas adoptadas (sin flicker) |
| 10 | **Cache busting** `?v=<hash de contenido>`; una sola URL por módulo |
| 11 | **Specs WHAT** (`specs/foundation/NN-*.md`, 7 secciones, IDs `[W-|HW-|HS-]`) y **pruebas de caja negra** (`definirPruebas`, cooldown x1440; `factorCooldown` x3 a las que gastan OpenAI, MiniMax x1 cuando el test inyecta el cliente) |
| 12 | **Gate** `deno task test:all` en verde = hecho; sync a entregable solo con el gate en verde |
| 13 | **Íconos: localStorage → web publicada → API (sin mapa)**: `assets/dl.js` (rutas y `extra`) → `assets/iconify/<set>/<n>.svg` con `deno task icons` (dentro de `build`); `<html data-icons>` = `deno.json` → `iswc.host` + `assets/iconify/` (lo declara el registrador; `initApp({ icons: { host } })`); lo que falta sale de la API con el aviso `[iswc-icon] falta en local: <id>`; ids `set:nombre` literales |
| 14 | **Toda estructura es un componente**: toda pieza de UI, por pequeña que sea (figura, fila de metadatos, pie, paginador, caja vacía, fila de acciones), es un web component: `iswc-*` del catálogo o `<prefijo>-*` propio. Prohibido armar HTML suelto en renders, vistas, `index.html` o visores (`innerHTML`/plantillas con estructura, `createElement('div')` que compone UI); solo cabe el markup interno mínimo dentro del shadow de un componente |
| 15 | **Todo componente tiene demo con playground**: su `.json` `iswc-preview/v1` trae ≥1 bloque `demo` con `controls` y está en la galería de la app (`view/demo/manifest.json`); un `iswc-*` además en la galería del kit (`src/manifest.ts`). Un guardián falla si un tag registrado no tiene demo |
| 16 | **Candidatos a iswc-base**: un componente de app sin dominio (útil a otras apps) se marca en su `.json` con `"reuso": { "candidato": "iswc-base", "motivo": "…", "propuesta": "iswc-…" }` (validado por `ReusoCandidatoSchema`). Se revisan periódicamente y se suben al kit; el kit es el sistema de reuso entre apps |
| 17 | **Tipografía**: la app define su fuente en `:root` (`--iswc-font-sans`), NUNCA dentro de `[data-palette="..."]` (la fuente no es una paleta: al cambiar de paleta el token caía, `font-family` quedaba inválido y la página salía en la serif por defecto del navegador). Pila recomendada: cuerpo `Inter` (UI), títulos `Plus Jakarta Sans`; la cola es el token del kit `var(--iswc-sans)`. Todo `font-family` se escribe `var(--iswc-font-sans, <pila>)`: una serif como resultado es un fallo. La webfont se carga sin bloquear (`preload` + `onload` + `display=swap`), nunca con `rel=stylesheet` plano |
| 18 | **SPA de verdad**: rutas reales sin `#/`, `pushState` + evento propio, `popstate`, enlaces profundos por `404.html` + `sessionStorage`, y una prueba que demuestre que navegar NO recarga (contador en `window`). Las páginas legales y las demos van FUERA del layout (páginas sueltas). Detalle: [[15-spa-y-paginas-sueltas|15]] |
| 19 | **La demo se arma con los componentes COMPARTIDOS del kit**: el shell `<iswc-doc-demo>` + la galería del kit (`montarDemoCompartida` / `montarGaleria`) + el catálogo de la app (`view/demo/manifest.json`). Igual que la del kit (`iswc-base/index.html`): mismos componentes, misma estructura, mismo layout, misma navegación; **solo cambia el catálogo**. Nada de UI propia (nav, layout o playground reimplementados). Lo verifica el guardián `W-DEMO-01..04` (`src/vendor/iswc-base/tools/demo-compartida.ts`). Detalle: [[17-demo-compartida|17]] |
| 20 | **El gate sabe lanzar al agente que lo arregla**: `deno task test:all` (y sus variantes) aceptan `--trigger`. Si sale rojo, se escribe el contexto (`.tmp/trigger-tests.md`) y se llama a `dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>`; si sale verde, se marca el último verde (`.tmp/ultimo-verde.json`). **Paso 0 obligatorio del agente: el triaje de refactor** ([[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/TRIAJE-REFACTOR|TRIAJE-REFACTOR.md]]): más del 40 % de rojos **y** renombres/movidos de módulos públicos o más de 30 archivos de `src/` tocados = refactor masivo → protocolo de borrado. Detalle: [[19-triggers-testall|19]] |
| 21 | **Nada de HTML puro** (autor, 16-dic-2026): en la estructura de un componente, vista o demo no van etiquetas HTML puras (`button`, `a`, `input`, `select`, `textarea`, `label`, `span`, `p`, `h1`-`h6`, `img`, `table`, `ul`, `ol`) si el kit tiene su equivalente: `iswc-button` (también en modo enlace), `iswc-input`, `iswc-select`, `iswc-textarea`, `iswc-heading` y el componente de texto, `iswc-icon`, `iswc-data-grid`… Detector: `dsh-agentes/herramientas/detectar-reglas-iswc.mjs` (gate y publicación): lo NUEVO es rojo, lo existente avisa y su deuda va a `dsh-agentes/docs/DEUDA-HTML-PURO.md`. Solo se exime con `@iswc-ok: <motivo>` |
| 22 | **Nada desde cero**: prohibido fabricar lo que ya existe en el kit base o en sus plugins. Se reusan componentes, structures y layouts; los mixins y tools SCSS (p. ej. `bg2font` con oklch elige el color de fuente según el fondo, nunca `color: white` a mano); y las definiciones y patrones JSON de pruebas. Todo queda inventariado ([[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-base/inventario\|inventario]]) y enlazado a su md. El detector marca el custom element hecho a mano (`extends HTMLElement`, `customElements.define`), la etiqueta que duplica un `iswc-*` (`app-modal`, `x-button`…) y el contraste/luminancia propios |
| 23 | **Prefijo por app**: lo propio de una app lleva su prefijo (administralo-eats usa `admeats-*`; en `.dsh-agentes.json` → `prefijoApp`). Lo genérico se PROPONE para subir al kit (marca `reuso` en su `.json`) y el autor aprueba antes de hacerlo; una app nunca define `iswc-*` |
| 24 | **Pines siempre al día**: todas las apps y los plugins apuntan al SHA más reciente de `main` de cada kit ISWC (`iswc-base`, iswc-ui-kit, iswc-data-kit, iswc-docs-kit). Vigila `dsh-agentes/herramientas/verificar-pines-iswc.mjs` (recorre `projs/` y `transversales/`, lee import maps, `deno.json`, HTML, `PINES.json` y `plugins.json`, compara con `git ls-remote`): un pin atrasado avisa y con más de 24 h atrasado el script central de pruebas pone ROJO. `--actualizar` sube el pin, corre el gate del repo y commitea con trailers |
| 25 | **Dónde se prueba**: en servidores LOCALES. GitHub Pages solo sirve para pruebas de rendimiento y para buscar cuellos de botella (el fichero se llama `perf`/`rendimiento`/`bench`); una prueba que apunta a `*.github.io` es rojo |
| 26 | **Lineamientos de diseño** (autor, 21-dic-2026): la app cumple [[transversales/iswc-full/base/is-webcomponents/agents/specs/diseno\|agents/specs/diseno.md]] y lo enlaza desde su `DISENO.md` (lo trae la plantilla): color solo derivado de la paleta, texto por superficie con `bg2font`, Panda solo en la página, `prefers-reduced-motion` respetado, `ratio` en imágenes, paletas propias como plugin, 375 px y OG. Guardianes: `colores-derivados.mjs` y `movimiento-reducido.mjs` del kit sobre la raíz de la app |

## 3. Mapa de referencias

| Tema | Referencia |
| --- | --- |
| Estructura de carpetas y responsabilidades | [[01-estructura|01-estructura.md]] |
| Deno, tareas y build a `dist/cdn` (hashes, registrador) | [[02-deno-y-build|02-deno-y-build.md]] |
| Registro y carga de componentes (kit-tags, loader, arranque) | [[03-registro-y-carga|03-registro-y-carga.md]] |
| Crear un componente | [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/templates/specs/iswc/nuevo-componente|templates/specs/iswc/nuevo-componente.md]] |
| Demos: playground `.json` y galería | [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/templates/specs/iswc/demo-componente|templates/specs/iswc/demo-componente.md]] |
| Crear una vista | [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/templates/specs/iswc/nueva-vista|templates/specs/iswc/nueva-vista.md]] |
| Estilos SCSS | [[04-estilos|04-estilos.md]] |
| Íconos: `assets/dl.js`, `data-icons` (web publicada), localStorage `iswc:`, aviso «falta en local», API | [[10-iconos|10-iconos.md]] |
| Zod y tipos | [[05-zod-y-tipos|05-zod-y-tipos.md]] |
| Pines y vendor del kit | [[06-pines-y-vendor|06-pines-y-vendor.md]] · [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/templates/specs/iswc/actualizar-pin|actualizar-pin.md]] |
| Pruebas y gate | [[07-pruebas-y-gate|07-pruebas-y-gate.md]] |
| Juez semántico local (capa extra de pruebas, sin IA de pago, nunca en el entregable) | [[12-jueces|12-jueces.md]] |
| Specs y pruebas WHAT | [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/templates/specs/especificar-what|templates/specs/especificar-what.md]] |
| Sync a entregable (mirror) | [[08-sync-entregable|08-sync-entregable.md]] |
| Alinear una app existente al estándar | [[09-alinear-app|09-alinear-app.md]] |
| `create-iswc-app` en detalle | [[13-crear-app|13-crear-app.md]] |
| `create-iswc-lib` en detalle (crear una LIB/plugin) y la tabla app vs lib | [[18-crear-lib|18-crear-lib.md]] |
| Separar componentes del núcleo en un plugin (`migrar-a-plugin`, protocolo 17) | [[17-protocolo-plugins|17-protocolo-plugins.md]] |
| SPA de verdad, páginas sueltas (legal y demos), loader/plugin y retención de datos | [[15-spa-y-paginas-sueltas|15-spa-y-paginas-sueltas.md]] |
| Herramientas de test: qué usar y cuándo (guía única para agentes) | [[14-herramientas-de-test|14-herramientas-de-test.md]] |
| La demo de una app con el armazón compartido del kit (qué importa, qué manifest, `view/demo/`, ejemplo copiable) | [[17-demo-compartida|17-demo-compartida.md]] |
| Patrones de producto de una app real (adjuntos pendientes, cita, hover, presentador, splits, grupos, notificaciones) | [[16-patrones-de-producto|16-patrones-de-producto.md]] |
| Tipografía (fuente, pila, cómo se carga) | [[04-estilos|04-estilos.md]] |
| Triggers del gate (`test:all --trigger`), la plantilla del contexto y el triaje de refactor | [[19-triggers-testall|19-triggers-testall.md]] · [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/TRIAJE-REFACTOR|TRIAJE-REFACTOR.md]] |

## 4. Flujo de trabajo de un agente en una app ISWC

1. `AGENTS.md` de la app → `agents/specs/README.md` → `specs/especificar-what.md`.
2. WHAT primero en la spec del área; después el código; después las pruebas que nombran sus `[W-*]`.
3. Componente / vista / demo / pin: la skill correspondiente de `specs/iswc/`.
4. `deno task test:all` en verde. Nada en rojo al cerrar.

## 5. Mantener el estándar

El estándar vive aquí (`iswc-base/agents/skills/iswc-foundation`). Las plantillas (`templates/`) son la
verdad ejecutable: lo que dicen las referencias, las plantillas lo cumplen y `create-iswc-app` lo
siembra. Al cambiar una regla: plantilla + referencia en el mismo commit, `deno run -A
agents/skills/iswc-foundation/tools/manifest.ts` y regenerar una app de prueba con `deno task test:all` en
verde. Las apps existentes se alinean con [[09-alinear-app|09-alinear-app.md]].

## 6. Contrato de rendimiento

La app y los plugins que carga se arrancan igual: hay UN contrato de arranque y caché, y un guardián que lo hace
cumplir. Contrato canónico (las siete reglas R1..R7 y el ejemplo del manifiesto):
[`src/cdn/loader.md`](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md)
§ «CONTRATO de rendimiento». Aquí no se repite: se enlaza.

| Qué | Cómo lo cumple la app |
| --- | --- |
| `construirApp` | Se llama con TODO: `tags`, `html` (una entrada por página con su `kit` y su `app`), `planos` (el `boot.ts`) y `plugin` si la app se publica como plugin |
| Bloque `iswc:precarga` | Lo escribe el build entre `<template data-iswc="precarga:inicio"></template>` y `<template data-iswc="precarga:fin"></template>`: no se edita a mano. La precarga de cada página está en `boot.js` |
| HTML corto | 40 líneas como mucho por página, sin `<style>` ni scripts en línea: el arranque es `src/js/arranque.ts` y lo propio de la página, su `.scss` hermano |
| `?v=` | No se escribe a mano: lo pone el build (solo en origen mutable) |
| Primer pintado | No depende de JS: el splash o `boot.js` (IIFE) pinta tema y paleta antes; `data-app-ready` marca el final |
| Paleta de marca | Se publica como paleta de plugin: un solo `src/palettes.json` (array; `plugin.paletas` cambia la ruta). La página la pide con `paletas` en su entrada. Llega al `<iswc-palette-selector>` del consumidor y se cachea como el resto |
| Manifiesto (`plugin.json`) | Publica `deps` (el cierre de CADA tag), `chunks` (la lista completa de `_chunks/`) y `hashes` (hash de contenido del registrador, de cada entrada, de cada chunk y de cada paleta) |
| Guardián | `verificarContratoRendimiento` (el del kit) falla si falta un hash, falta la precarga o hay cascada. La app lo corre sobre su `dist/cdn/` |

Detalle: [[02-deno-y-build|references/02-deno-y-build.md]] § «Contrato de rendimiento» ·
[[15-spa-y-paginas-sueltas|references/15-spa-y-paginas-sueltas.md]] § 3.

## 6.1 Guardián de la demo compartida

La demo de la app se arma con los componentes del kit (regla 19). El guardián lo comprueba sobre lo
que la app publica (`src/vendor/iswc-base/tools/demo-compartida.ts`, vendorizado al pin):

```bash
deno run -A src/vendor/iswc-base/tools/demo-compartida.ts   # 0 verde · 1 rojo (W-DEMO-01..04)
```

En la app entra en el gate por `tests/vistas/demo-compartida.test.ts`; en el kit lo prueba
`agents/tests/gobernanza/demo-compartida.test.ts` (que además exige que la plantilla lo pase).
Detalle: [[17-demo-compartida|references/17-demo-compartida.md]].

## Scripts online (Deno, siempre `@main` con `--reload`)

Regla (Jeff, 2026-10-13): los scripts de `tools/` de una skill y los CLI de `vendor-distributions/` (`vendor.ts`,
`pin-update.mjs`, `download-iconify.ts`, `render-lote.ts`) NO se descargan nunca al consumidor: se ejecutan online con
Deno desde `@main` del kit, y lo que se ejecuta es un BUNDLE autocontenido en `dist/cdn/…` (`agents/scripts/build-online.mjs`:
schemas y pin-update inlineados, `zod` como `npm:`; sin imports relativos). `--reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/`
es obligatorio (Deno cachea los módulos remotos para siempre). Nunca una ruta local del checkout ni un SHA en estos
comandos: el pin del proyecto gobierna lo vendorizado, no los scripts.

### `create-iswc-app` (online, desde `@main`)

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-app.mjs <carpeta> [--prefijo=<p>] [--titulo=<t>] [--puerto=<n>] [--sha=<sha40>] [--repo=<o/n>] [--host=<url>]
```

- **Qué hace y cuándo**: crea una app ISWC nueva con el estándar (shell, registro de tags, base de componentes, Zod, SCSS, build, galería, vista `hola`, gate de pruebas, sync, specs WHAT). Al fundar un proyecto front; para alinear uno existente ver 09-alinear-app.
- **Entradas**: argumento `<carpeta>` (se crea); flags de arriba (`--sha` default: el pin publicado del kit, `--repo` default `Jeff-Aporta/is-webcomponents`, `--host` default GitHub Pages del dueño). Lee `templates/manifest.json` y `templates/**` del kit por HTTPS; no lee nada del consumidor.
- **Escribe**: el árbol completo de la app bajo `<carpeta>` (sin `deno install`); deja la app lista para `deno install` + `deno task build`.
- **Salida y errores típicos**: 0 ok · lanza (exit 1) si la carpeta existe y no está vacía, si `--sha` no es un sha40 o si una plantilla no se puede bajar (sin red). Siguiente paso: `deno install && deno task build && deno task test:all`.

### `probar-foundation` (online, desde `@main`)

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/probar-foundation.mjs [--sha=<sha40>] [--repo=<o/n>] [--conservar]
```

- **Qué hace y cuándo**: guardián del estándar: crea una app temporal con create-iswc-app y le corre el gate completo. Se usa en el kit (`deno task test:foundation`) tras cambiar plantillas o referencias; un consumidor no lo necesita.
- **Entradas**: flags; sin `--sha` usa `origin/main` del checkout del kit (necesita git): online conviene pasar `--sha=<sha40 publicado>`. Env `TEST_COOLDOWN=0` dentro de la app temporal.
- **Escribe**: una app en un directorio temporal (se borra salvo `--conservar`).
- **Salida y errores típicos**: 0 verde · 1 si `templates/manifest.json` está desactualizado o el gate de la app falla · lanza si no puede leer `origin/main` sin `--sha`.

### `manifest` (online, desde `@main`)

```bash
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/manifest.mjs [--check]
```

- **Qué hace y cuándo**: regenera `templates/manifest.json` (la lista de plantillas que copia create-iswc-app; por HTTPS no se puede listar una carpeta). SOLO tiene sentido dentro del checkout del kit, tras tocar `templates/`; online solo sirve `--check` contra la copia local.
- **Entradas**: la carpeta `templates/` junto al script (`new URL("../templates/", import.meta.url)`).
- **Escribe**: `templates/manifest.json`.
- **Salida y errores típicos**: 0 ok · 1 con `--check` si está desactualizado (mensaje con el comando para regenerarlo).

<!-- eco:inicio -->
## Los md que cubre esta skill

Que documentos hay que leer cuando el encargo es de este dominio. La lista sale de
`agents/scripts/ecosistema.json` (la misma fuente que el indice): no se escribe a mano.

- **En este repo**: [agents/specs/app-shell/spec.md](../../agents/specs/app-shell/spec.md) · [agents/specs/galeria/spec.md](../../agents/specs/galeria/spec.md) · [agents/specs/galeria/preview-cdn.md](../../agents/specs/galeria/preview-cdn.md) · [agents/specs/documentacion.md](../../agents/specs/documentacion.md) · [agents/specs/diseno.md](../../agents/specs/diseno.md) · [agents/specs/repo/spec.md](../../agents/specs/repo/spec.md) · [agents/specs/typescript/spec.md](../../agents/specs/typescript/spec.md) · [agents/skills/iswc-foundation/references/01-estructura.md](../../agents/skills/iswc-foundation/references/01-estructura.md) · [agents/skills/iswc-foundation/references/02-deno-y-build.md](../../agents/skills/iswc-foundation/references/02-deno-y-build.md) · [agents/skills/iswc-foundation/references/03-registro-y-carga.md](../../agents/skills/iswc-foundation/references/03-registro-y-carga.md) · [agents/skills/iswc-foundation/references/04-estilos.md](../../agents/skills/iswc-foundation/references/04-estilos.md) · [agents/skills/iswc-foundation/references/05-zod-y-tipos.md](../../agents/skills/iswc-foundation/references/05-zod-y-tipos.md) · [agents/skills/iswc-foundation/references/06-pines-y-vendor.md](../../agents/skills/iswc-foundation/references/06-pines-y-vendor.md) · [agents/skills/iswc-foundation/references/07-pruebas-y-gate.md](../../agents/skills/iswc-foundation/references/07-pruebas-y-gate.md) · [agents/skills/iswc-foundation/references/08-sync-entregable.md](../../agents/skills/iswc-foundation/references/08-sync-entregable.md) · [agents/skills/iswc-foundation/references/09-alinear-app.md](../../agents/skills/iswc-foundation/references/09-alinear-app.md) · [agents/skills/iswc-foundation/references/10-iconos.md](../../agents/skills/iswc-foundation/references/10-iconos.md) · [agents/skills/iswc-foundation/references/12-jueces.md](../../agents/skills/iswc-foundation/references/12-jueces.md) · [agents/skills/iswc-foundation/references/13-crear-app.md](../../agents/skills/iswc-foundation/references/13-crear-app.md) · [agents/skills/iswc-foundation/references/14-herramientas-de-test.md](../../agents/skills/iswc-foundation/references/14-herramientas-de-test.md) · [agents/skills/iswc-foundation/references/15-spa-y-paginas-sueltas.md](../../agents/skills/iswc-foundation/references/15-spa-y-paginas-sueltas.md) · [agents/skills/iswc-foundation/references/16-patrones-de-producto.md](../../agents/skills/iswc-foundation/references/16-patrones-de-producto.md) · [agents/skills/iswc-foundation/references/17-demo-compartida.md](../../agents/skills/iswc-foundation/references/17-demo-compartida.md) · [agents/skills/iswc-foundation/references/17-protocolo-plugins.md](../../agents/skills/iswc-foundation/references/17-protocolo-plugins.md) · [agents/skills/iswc-foundation/references/19-triggers-testall.md](../../agents/skills/iswc-foundation/references/19-triggers-testall.md) · [agents/skills/iswc-foundation/TRIAJE-REFACTOR.md](../../agents/skills/iswc-foundation/TRIAJE-REFACTOR.md)
- **En el repo de Muestralo**: [agents/specs/README.md](https://github.com/Jeff-Aporta/muestralo-v2/blob/main/agents/specs/README.md) · [specs/FOUNDATION.md](https://github.com/Jeff-Aporta/muestralo-v2/blob/main/specs/FOUNDATION.md) · [specs/foundation/80-demo-compartida.md](https://github.com/Jeff-Aporta/muestralo-v2/blob/main/specs/foundation/80-demo-compartida.md)
- **En el repo de CRM**: [front-crm/specs/README.md](https://github.com/Jeff-Aporta/crm/blob/main/front-crm/specs/README.md) · [front-crm/specs/FOUNDATION.md](https://github.com/Jeff-Aporta/crm/blob/main/front-crm/specs/FOUNDATION.md) · [front-crm/specs/foundation/10-plataforma.md](https://github.com/Jeff-Aporta/crm/blob/main/front-crm/specs/foundation/10-plataforma.md)
- Cubre la maqueta de una app: estructura, build, registro, tokens, pines, gate, demo compartida y el protocolo de plugins.
<!-- eco:fin -->
