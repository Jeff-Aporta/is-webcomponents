---
title: Lessons — catálogo de errores
tags: [iswc-base, specs]
aliases: [lessons]
---

# Lessons — catálogo de errores

Lecciones pagadas, agrupadas por tema. Cada fila: síntoma → regla/fix → guardián. Era el "diario" del repo (raíz y por categoría); ahora consolidado aquí y en [[constraints|constraints.md]] / [[componentes|componentes.md]] / [[transversales/iswc-full/base/is-webcomponents/agents/specs/cdn|cdn.md]].

## Iconos

| Lección | Regla | Guardián |
|---|---|---|
| SVG de icono servido como `<img>` → icono "congelado" en su color (negro sobre claro) | Inyectar inline (`resolveIconRaw` + innerHTML en shadow) y `#normalizeInlineSvg()` fuerza `fill`/`stroke: currentColor` | `icon-references`, `icon-currentcolor` |
| `currentColor` en SVG que sale del DOM (PNG/data-URI) → negro o invisible | Materializar el color al exportar | — |
| "Normalizar" todo a `viewBox="0 0 24 24"` → familias enteras en blanco (grid ≠ 24) | Conservar el viewBox que sirve la API (`deno task icons`), no heurísticas de coordenadas | `icon-viewbox` |
| Iconos con paleta propia (banderas/logos/emoji) normalizados a `currentColor` → a medio pintar | Detectar paleta **por icono**, respetar el SVG | `icon-currentcolor` |
| `<iconify-icon>` / `api.iconify.design` en runtime → sistema duplicado / 404 | Sistema propio servido con el bundle | `no-iconify` |
| `fetch(..., { cache: 'force-cache' })` → iconos rotos persistidos en cache web | Usar `cache: 'default'`; `rawCache` en memoria | — |
| Hardcodear paths absolutos de iconos en dev → 404 con previews en `previews/<cat>/` | `rootFromBaseURI()` / `<base href>` | — |
| `dist/assets/icons` versionaba mdi + tabler completos y su catálogo (13 635 archivos) solo para el explorador → tarball de jsDelivr en ~43 MB, al borde de los 50 MB (4-nov-2026) | Ninguna colección completa en el repo: solo los usados en `assets/iconify/` (`deno task icons`); el explorador lee familias, nombres, búsqueda y SVG **por lotes** (`/<set>.json?icons=…`, un fetch por página) de la API vía `core/icon-loader`, cacheado en localStorage; sin API, aviso | `assets-copia-unica`, `icon-explorer`, `tamano-publicado` |

## Tema y paleta

| Lección | Regla | Guardián |
|---|---|---|
| `color-scheme: dark` en `:root` → el CDN oscurece apps claras | Solo en `.theme-dark`/`.theme-light`; sin `html,body { background }` en base/palettes | `theme-contract` |
| Default de paleta equivocado → marca incorrecta al pegar el CDN sin `data-palette` | Default `delfin` en CSS/HTML/fallbacks/`DEFAULT_PALETTES[0]` | `palette-and-snippet-contract` |
| Dos grafías de marca conviviendo (la anterior y la vigente) | Unificar a `ISWC` en texto visible | `brand-casing` |
| Shadows con `#fff`/`rgb(0 0 0 / X%)` hardcodeados sin override light | Override `[data-theme="light"]`: blanco a 75–92%, negro a 9–13% | — |
| Halos/orbes con hues oscuros → manchas en light | `opacity` explícito (0.28–0.55) en light | — |
| `[data-theme=dark][data-panda]` agrupado con `[data-theme=light]` → Panda volteaba el tema entero (cards, textos y controles claros en dark); las apps lo compensaban remapeando a `--iswc-paper-*` | Panda solo toca `--iswc-bg-page` y `--iswc-text-page*`; `--iswc-bg`, papeles, controles, brand-text y color-scheme siguen el tema. La vista previa del selector separa `data-page` (tema + Panda) de `data-set` (tema) | `theme-contract` |
| Cada app remapeaba `--iswc-text*`, `--iswc-paper-text*` y `--iswc-control-text` por superficie para ganar contraste con panda (p. ej. `--fra-sup-*` en la tienda Fratelli) (2026-12-20) | El kit lo trae: `@include superficie(<fondo>)` deriva el texto de SU fondo con bg2font; va de serie en el body (con data-theme), en `papel` y en barra/pie del app-shell; `data-iswc-surface=page\|paper\|bar\|custom` para bloques propios | `surface-contrast` |
| `bg2font` con `clamp((umbral - l) * 1000)` daba GRIS cerca del umbral (marca de delfín, L 0.649 → oklch(0.51)) y negro sobre azules o violetas saturados de tono medio (2026-12-20) | `clamp(0, round(calc((umbral + c * 0.5 - l) * 1000), 1), 1)`: el croma sube el corte y `round()` deja solo blanco o negro; espejo JS `bg2fontRgb` | `surface-contrast` (caso delfín) |
| Colores quemados (hex, `rgb()`, `white`/`black`) en el SCSS de componentes y estilos base: no siguen la paleta (2026-12-20) | Todo color es una variación `oklch(from …)`/`hsl(from …)`/`rgb(from …)` de la paleta (marca, contraste, semánticos, neutral): luz, croma, giro de tono y alpha. Solo las semillas `--iswc-color-<semantico>` llevan literal; las máscaras y `@supports` quedan fuera. `colores-derivados.mjs --fix` convierte al mismo color | `colores-derivados` |
| Animaciones sin respuesta a `prefers-reduced-motion` (popups de `floating`, pulso y radar de `fx-*`, sacudida del pin, giro del botón, esqueleto del data-grid) (2026-12-21) | Cada hoja que anima trae su `@media (prefers-reduced-motion: reduce)`: lo decorativo se apaga, un indicador de estado se frena (giro a 2.4 s). Lineamientos canónicos en `agents/specs/diseno.md` | `movimiento-reducido` (kit), `W-MOV-01` y e2e `movimiento-reducido` (iswc-ui-kit) |

## Color × appearance (botones)

| Lección | Regla | Guardián |
|---|---|---|
| `color` y `variant` mezclados / matriz N×M | Dimensiones ortogonales: `color`→`--_tone-*`, `variant`→consume; una regla por color/variant | `button-color-appearance` |
| Fallbacks `--iswc-color-*-600` en `:host` → desajuste invisible con el tema | Fallback `var(--x, #hex)` solo en el sitio de uso | `token-vocabulary` |
| Hex de marca distinto en filled vs outlined (`#228be6` vs `--iswc-brand-text`) | Ambas apariencias por `--_tone-*` de la misma familia | `button-color-appearance` |
| `danger` / `error` casi indistinguibles | `danger: crimson` (destructivo), `error: red` (fallo); mover fallbacks a la vez | — |

## Enums / API / eventos

| Lección | Regla | Guardián |
|---|---|---|
| `variant="ghost"` inventado → se pinta con el default, sin síntoma | Verificar el enum (`VALID_*`/JSDoc) antes de usarlo; no inventar por analogía | `attr-enums` |
| Evento documentado que nadie emite (`iswc-invalid`) → listener que nunca salta | Escuchar el `invalid` nativo y reemitir; no envolver `checkValidity` | `button-events` |
| Preview enseñaba menos de lo que el componente acepta (`5 de 7 colores`) | Lo que falta no da error; mantener preview = fuente | `attr-enums` |
| `hasAttribute` no prueba tipo booleano | Marcar boolean solo con setter toggle o contrato explícito | — |

## CSS en shadow

| Lección | Regla | Guardián |
|---|---|---|
| `&[attr]` dentro de `:host {}` → compila a `:host[attr]`, no matchea el host | `:host([attr])` top-level (solo `&[attr]` correcto dentro de regla HIJA) | `shadow-css-scope` |
| `mi-tag .algo` en hoja adoptada por `mi-tag` → CSS muerto | `:host(mi-tag) .algo` / `::slotted(mi-tag)` | `shadow-css-scope` |
| `otro-tag::part(x)` sobre tag slotted → no cruza al light DOM proyectado | Estilar la clase interna desde el shadow del propio elemento | `shadow-css-scope` |
| `@import '../_shared/x.css'` en CSS de componente → 404 silencioso en dist | Reescribir al nombre publicado (`x.min.css`); `tests/css-imports` | `css-imports` |
| `animation: both` deja matriz identidad → overlay `fixed` desplazado | Usar `backwards`; overlays se auto-corrigen midiendo su origen real | — |
| `will-change: transform` con zoom `scale()` → SVG borroso | No rasterizar a escala 1 | — |

## Escala em

| Lección | Regla | Guardián |
|---|---|---|
| Escala em que no escala (`iswc-fab`: 0.75/1/1.25em salen iguales) | `:host { font-size: inherit }` + control nativo `font: inherit`; tono con `this.color` (no `this.variant`) | `em-scale-font-inherit` |
| `this.variant` usado para el tono semántico tras rename a `color` | `color` = familia; `variant` = apariencia | `em-scale-font-inherit` |

## Persistencia

| Lección | Regla | Guardián |
|---|---|---|
| Keys planas / `sessionStorage` / root `is-components` → fragmentado | Un solo `localStorage['iswc:root'][tag][storage-key]` vía `_shared/prefs.js` (la vieja `iswc-root` se migra en `iswc-storage`); opt-in | `prefs-contract` |
| Sidebar de columnas en template sin cablear | Cero lógica de UI en el shadow sin wire | — |

## Previews y galería

| Lección | Regla | Guardián |
|---|---|---|
| HTML gordo + lógica mezclada por tag (400+ líneas) | JSON `iswc-preview/v1` + `<iswc-preview-component>` + `behaviors/`; solo `_shell.html` | `preview-json-contract`, `preview-controller` |
| Migración HTML→JSON que pierde el body (sin secciones → JSON vacío) | Sin sections → un bloque `html` con el body; verificar tamaños/contenido clave | `preview-json-contract` |
| Utilería sin tab (`IswcUi` en CDN/MD pero no en nav) | `helpers/` público = manifest + JSON + MD | `helpers-homogeneity` |
| `demo-code.js` snippet sin `data-theme`/`data-palette` → al pegarlo no hereda contexto | `withSnippetContext`/`stampContext` sella la raíz | `palette-and-snippet-contract` |
| Bloque «HTML puro equivalente» bajo demos → ruido | No llamar `renderDemoEquiv`; `equivHtml` opcional en JSON, no se pinta | `demo-equiv` |
| Lógica de preview en strings/`eval` → rompe tipado/debug/seguridad | Solo markup/CSS/código en el JSON; listeners en `behaviors/` | — |
| `#toaster`/`#grid` ausentes en el JSON → `TypeError` silencioso al montar | El `mount` crea el host o falla el UX; `IswcComponentPreview.on(null,…)` no-op | `ux-gallery-invariants` |
| F5 al final del docs por `scrollIntoView` de CM | Paths `.min` en `<code>` (no `<iswc-code>`); editor nativo sin scrollIntoView | `gallery-sources-meta` |
| Visor de fuentes "vacío" con texto en el atributo | `dlg.show()` antes de `loadKind`; `refreshEditor` en `iswc-after-show`/`iswc-tab-show`; `paintOne` siempre `el.value=text`; chrome con `iswc-tab-group` | `gallery-sources-meta` |
| Modal de fuentes no full-page (`min(96vw)`/`70vh`) | `width="100vw"` `spacing="0"` + `::part(dialog)` stretch | `gallery-sources-meta` |

## Boot (galería)

| Lección | Regla | Guardián |
|---|---|---|
| FOUC + tags crudos + demos vacíos (boot serial con `await all`) | CSS `<link>`; await solo shell mínimo + `preview-component.min.js`; `setHostPreview` = `delete` + `whenDefined` | `gallery-boot` |
| `cdn-panel` → `src/.../cdn-snippet.js` cuelga el boot | Importar `dist/cdn/feedback/cdn-snippet.min.js` | `gallery-boot` |
| `previewHost.preview` asignado antes del upgrade del CE → own property que tapa el setter | `whenDefined` + `delete host.preview` antes de asignar | `gallery-boot` |
| Reimportar `preview-component` desde `src/` en Pages → 404 lucide/heroicons | Importar desde `dist/cdn/preview/preview-component.min.js`; prefetch solo `mdi`+`tabler` | `cdn-loader`, `icon-prefetch` |

## Loader / CDN

| Lección | Regla | Guardián |
|---|---|---|
| `load('actions')` + luego `load('iswc-button')` → doble fetch | Anti-redundancia: `has`/`skipped`; preferir categoría/tags | `load-plan` |
| `all.min.js` suelto en head → bundle enorme | Sin `all.min.js`/`category.*.min.js`; `load('all')` = jobs por tag | `cdn-folders` |
| Minificado sin rutas MD → LLM sin contexto | Banner `/*! … docs (LLM) */` + copiar `loader.md` al dist | `cdn-loader` |
| Carga categoría sin jobs (`planLoads(['actions'])` = []) | Marcar `coveredTag` después de empujar jobs del lote | `load-plan` |
| jsDelivr cachea 24 h; `@main` puede ser anterior a un componente nuevo | Consumidor: pedir por ruta propia `dist/cdn/<cat>/<comp>.min.js` además de `all.min.js` | — |
| Pin por SHA en jsDelivr → 403 "Package size exceeded" (>50 MB por iconos) | Usar `@main` | — |
| `importOnce` hacía `caches.open` → `match` → `fetch` → `put` y luego `import()` → cada `.min.js` pedido dos veces en frío (105 `fetch` extra en la portada de Avatar) y un salto de red serializado por nivel (2026-11-04) | `importOnce` = dedupe por `jsDone` + `import()`, nada más; la caché HTTP (jsDelivr `immutable, max-age=1y`, `?v=` en orígenes mutables) cubre la revisita. Cache Storage queda solo para hojas (`sheet-cache`) | `cdn-loader` |
| `new URL('core/', '…/dist/cdn')` sin barra final → `…/dist/core/is-base.min.css` 404 en Pages (2026-11-04) | Normalizar con barra antes de componer: `raizYCore` / `conBarra` de `cdn-ref` | `cdn-bases` |
| Nombre de repo que nunca existió (`iswc-root`) en banners, docs y URLs → 404 en `raw.githubusercontent.com`/`github.com` y dos nombres para lo mismo (2026-11-04) | Un nombre: `iswc-base` en todo; el real del repo (`REPO_GITHUB`) solo dentro de URLs; storage legacy se deja y se migra en código | `nomenclatura` |
| Un esbuild por archivo con heurística de «componentes externos» → el core (`IswcElement`, attrs, base-sheets) inlinado en 238 bundles; `button.min.js` 27 KB (2026-11-04) | Build único con `splitting` (`bundleKit`): chunks automáticos en `_chunks/`, `.min.mjs` para módulos y `.js` solo para lo clásico; rutas relativas desde código que puede caer en un chunk se resuelven desde la raíz a un nivel (`../diagrams/…`), nunca como hermano | `cdn-folders` · `deps-json` · `extension-modulos` |
| Loader monolítico (80 KB → 21 KB en F3) que en el arranque abría IndexedDB para `is-base`, pedía `api.github.com` en modo local y descubría el cierre nivel a nivel; además un `define` de objeto (el catálogo, 25 KB) caía en el chunk de runtime que importa TODO el kit (2026-11-04) | Núcleo ≤ 8 KB br + capa 2 por `import()` al primer uso; `deps.json` → `<link rel="modulepreload">` del cierre; `is-base` por `<link>`; chunks sin `?v=` (su nombre ya es hash); catálogo sustituido como texto solo en `loader.ts`; la extensión declara el tipo (`.js` = clásico) | `loader-capas` · `loader-rafagas` · `cdn-loader` |
| Galería en Pages forzaba jsDelivr@`__IS_BUILD_SHA__`; el SHA (`dd1bc805`) se reescribió en GitHub → galería muerta (2026-11-04) | Host de arranque jsDelivr@sha solo si el loader vino de jsDelivr/githack (`esOrigenCdn`); en Pages/local/`file:`/vendor, `self` y espejos de fallback | `cdn-mirrors` |
| `exports` de npm con solo `./core/*` → `*.min.mjs`: el especificador del import map `core/loader.min.mjs` resolvería a `core/loader.min.mjs.min.mjs` (2026-11-04) | Añadir `./<carpeta>/*.min.mjs` (y `.min.css`): con el mismo prefijo, Node prefiere la clave más larga; probar la resolución desde `node_modules` real, no leyendo el JSON | `npm-pack` |
| Bootstrap de consumidor documentado con el registrador de la app (`<p>Loader.min.js`) ANTES del loader → los módulos se ejecutan en orden de documento y el registrador lanza «falta iswcLoader»; y los componentes de la app tipados contra el molde publicado (`core/iswc-element.min.mjs`, JS minificado) no ven los estáticos declarados (2026-11-04, F5a) | Orden fijo: import map → precarga (bloque `iswc:precarga` que escribe el build desde `deps.json` vendorizado) → `<script type="module">` del loader → registrador → arranque; estáticos de la subclase (`tag`, `css`, `observed`, `deps`) sin `override`, métodos con `override`. Referencia viva: plantillas de `agents/skills/iswc-foundation/templates/` | `probar-foundation` (`deno task test:foundation`) |
| Avatar re-pineado al kit nuevo no ganaba `data-app-ready`: el loader bajaba `deps.json` (123 KB) en el primer `load()` aunque el HTML ya precargaba el cierre; varios chunks importaban `../lib/zod.min.mjs?v=…` (sello dentro de un chunk de nombre-hash, `lib/zod` fuera de los cierres y de la precarga); y las hojas por `<link rel=stylesheet>` en `<head>` frenaban los módulos (2026-11-05, F7a) | Grafo partido: índice `deps.json` + `deps/<cat>.json`, y ninguno si la entrada ya está en un `modulepreload` del HTML (`<meta name="iswc-precargado">` con el pin); ningún `?v=` dentro de un `.mjs` y un módulo que otro importa no lleva `?v=` en ninguna parte (fuera del mapa); externos del mismo build (`lib/zod`) dentro del cierre; hojas base `preload as=style` + `onload` | `deps-json` · `loader-rafagas` · `cdn-folders` |
| Codemod de nomenclatura reescribió una regex de código en un consumidor (`/is-webcomponents\/…/`) y no barría `agents/scripts/**/*.mjs`; `pin-update` no veía rutas `*.min.js` armadas en runtime (`new URL('x.min.js', L.selfBase)`) → 404 en el SHA nuevo (2026-11-05, F7a) | El codemod protege literales de regex en código y barre `agents/scripts/**/*.mjs`; `pin-update` lista (sin reescribir) esas rutas runtime con archivo:línea | `nomenclatura` (N7, N8) · `pin-update` (P15, P16) |
| La galería cargaba DOS loaders (`index.html` con `loader.min.mjs?v=…` y `doc-demo-host` con la ruta sin `?v=`): 2× las capas, `asset-hashes.json` y `deps/preview.json`; el sello del HTML venía de un build anterior y `applyHashToHtml` lo conservaba porque la ruta ya no estaba en el mapa (2026-11-05, F7b) | Un `.mjs` que otro módulo importa no lleva `?v=` en ningún sitio, el loader incluido; el sellado de HTML **quita** el `?v=` viejo de esas rutas (`sinSello`) | `asset-hash` (applyHashToHtml) · `carga` (galería) |
| Las pruebas «con navegador» lanzaban el Chrome del usuario sin decirlo: listas `[undefined, 'chrome', 'msedge']` (Playwright no tiene su Chromium descargado en esta máquina, así que caía en `chrome`), `localBrowser.launch()` de Stagehand sin ruta (busca Chrome) y `smoke-runtime` con `chrome.exe --dump-dom` contra una página que importaba fuentes `.js` inexistentes (siempre SKIP) (2026-11-05, F7b) | Siempre Edge: `channel: 'msedge'` en cada `chromium.launch`, `executablePath: rutaEdge()` en Stagehand; `smoke-runtime` reescrito sobre el loader publicado (210 tags montan) | `solo-edge` · `smoke-runtime` |
| Medir «a ojo» con scripts sueltos del scratchpad: cada fase con su variante, sin web vitals ni presupuestos que fallen (2026-11-05, F7b) | `deno task medir` (`agents/scripts/medir-carga.mjs`, Edge, ráfagas con `agents/tests/_shared/rafagas.ts`) y presupuestos en el gate | `carga` (loader, tamaño por tag, lote shell, galería) |
| El merge `d0f27d84c` (wt-paletas) dejó marcas `<<<<<<<<`/`>>>>>>>>` en 6 chunks de `dist/cdn/_chunks` (conflicto de renombre entre hashes): el kit dejó de cargar por CDN con `SyntaxError: Unexpected token '<<'` (2026-12-20) | Tras un merge que toca `dist/`, recompilar o quedarse con el lado cuyos imports existen; borrar los chunks huérfanos | `sin-marcas-conflicto` |

## Diagramas

| Lección | Regla | Guardián |
|---|---|---|
| Motor de capas ve aristas entre grupos → entidades fuera de su cajón, cajones solapados | Un grupo = un sub-diagrama (layoutNodeLink solo con aristas internas) | `er-clusters` |
| "Todos los nodos tienen aristas" → 14 sueltas apiladas en capa 0 (tira vertical 4700px) | Nodos aislados aparte, en rejilla con `ratio` | `er-clusters` |
| `ratio` mal usado → empaquetado a tiras | Escala logarítmica; score `|log(ratio/guía)|` mínimo | `er-clusters` |
| Self-loop delegado al A* → colapsa a 1 celda (línea vertical con banderín) | Trazar a mano 4 esquinas (`M→out→up→back`) | `sequence-self-loop` |
| Leyenda medida sobre el centro del último actor → solapa | `baseW + boxW[n-1]/2 + 16`; grid máx 3 filas | `sequence-legend-grid` |
| `ifaceById` poblado antes de geometría → aristas a `(0,0)` | Rellenar el mapa auxiliar DESPUÉS del map de geometría | `component-diagram-ifaces` |
| Headless/PNG ilegible con geometry checks verdes | La cabecera cuenta para el ancho; etiquetas fuera de la figura entran al lienzo; `iswc-org-chart` (foreignObject) no vale para imagen exportada | `render-legibilidad` |
| `DiagramTheme` no asignable a `TurtleTheme` (index signature) | `theme as unknown as TurtleTheme` en el call-site de `setData` | `theme-cast` |
| `Array<LayoutEdge>` no asignable a `readonly EdgeWithHue[]` | `as unknown as readonly EdgeWithHue[]` en `assignEdgeHues` | `readonly-array-cast` |
| `MindmapNode[]` vs `readonly RawNode[]` (id y parent con tipos diferentes) | `spec.nodes as unknown as readonly RawNode[]` antes de `buildTree` | `raw-node-cast` |
| `FlowLayoutOverrides \| null` pasado a `DiagramOverrides` | `(this.#overrides ?? {}) as DiagramOverrides` en el call-site | `diagram-overrides-null` |
| `TreeNode` local (tree-view) ≠ `TreeNode` imported (tree-layout) | Importar `TreeNode as ImportedTreeNode` desde `_shared/tree-layout.ts` y usar cast | `tree-node-unified` |
| `sidesFor(from, to)` recibía `{x,y,w,h}` pero `pickSides` pide `{layer}` | Cambiar firma de `sidesFor` a `{layer}` (StateLayoutNode.layer ya existe) | `sides-for-layer` |
| El estilo visual se llamaba `insoft` (marca del cliente) y los consumidores lo piden por ese nombre: renombrarlo a `paradigm` (el de Visual Paradigm) los dejaba sin estilo | Nombre canónico `paradigm`; `insoft` queda como **alias deprecado** (resuelve al mismo estilo y avisa por consola) hasta la próxima mayor | `theme-paradigm` (plugin) · `nombre-estilo-diagrama` (kit) |
| Renombrar un estilo sin alias: el DER (y los diagramas de ejemplo) pintaban sin tema, sin error visible | El nombre viejo se mantiene como alias mientras viva un consumidor que lo pida; el aviso va por consola | `theme-paradigm` |
| Sin Edge en la máquina, las 22 pruebas de navegador ponían el gate en rojo por el entorno, no por el código | El runner marca saltadas (con motivo) las pruebas que no arrancan por falta de Edge; con Edge instalado se corren todas | `solo-edge` (canal) · S-T8.1 (spec) |

## Entorno (PowerShell, git, jsDelivr)

| Lección | Regla | Guardián |
|---|---|---|
| PowerShell interpreta `<`/`>` como redirección en `git commit -m` | Escribir mensaje con `git commit -F archivo.txt` | — |
| `&&` no funciona en PowerShell | Usar `;` o `cmd /c "... && ..."` | — |
| `wc -l`/`ls -la`/`rm -rf` no existen | `(git status --short -- path).Count`, `Get-ChildItem`, `Remove-Item -Recurse -Force` | — |
| `git show … > file` en UTF-16 → Node lee basura | `execSync('git show …', { encoding:'utf8' })` u `Out-File -Encoding utf8` | — |
| Mojibake UTF-8 al reescribir `.ts`/`.html` desde PowerShell | Editar desde Node `writeFileSync(p, s, 'utf8')` o herramienta de edición | `deno task test:e2e` (00 nav «Código») |
| Heredoc bash se come el escapado de una regex | Escribir archivos con la herramienta de edición (no `cat > file << 'EOF'`) | — |
| `git add` de miles de SVG "colgado" (~60 s; pasaba con el set completo, retirado el 4-nov-2026) | Esperar; y si ocurre, sospechar: nadie debería versionar una colección completa | `assets-copia-unica` |
| Bundles `bundle:true` colapsan `import.meta.url` | Los bundles (`category.*.min.js`/`all.min.js`) solo re-importan `.min.js` individuales (`bundle:false`) | `cdn-folders` |
| `rm -rf dist/cdn` y recopiar ~317k iconos en cada run → watcher de Live Server en bucle | Preservar `dist/assets/`; copia incremental; excluir rutas del watcher | — |

## Contenido no consolidado

Detalles de **inventario por tag** (tablas de componentes de cada categoría), listas de **dependencias compartidas** (`_shared/`, `../media/icon.js`, etc.) y textos repetidos de "Qué hacer"/"Que no hacer" genéricos no se transcriben aquí: viven en `manifest.ts`, en los `<categoría>/*.md` (que **no se borran**) y en [[componentes|componentes.md]] S-K6–S-K19. Tampoco se duplican los diagramas de "marca tipográfica / vídeo de otro repo" ni las notas operativas de un solo uso (ver reporte de consolidación).

## Accesibilidad (a11y)

| Lección | Regla | Guardián |
|---|---|---|
| `prefers-reduced-motion: reduce` ausente en CSS con transición >100ms (15+ CSS: spinner, progress-bar, skeleton, toast-item, dock, scrollspy, split-panel, heatmap, inline-edit, input, mention, pin-input, color-picker, etc.) → animación causa mareo/vértigo en usuarios sensibles | `@media (prefers-reduced-motion: reduce) { transition: none; animation: none }` o equivalente | `prefers-reduced-motion` |
| Foco no restaurado al cerrar popup (palette-selector, tooltip, popconfirm, confirm-modal, modal-verificacion, dialog, drawer, command-palette) → teclado perdido al volver a la página | Guardar `document.activeElement` al abrir y `.focus()` al cerrar | `popup-focus-restore` |
| Listbox/menu (palette-selector, autocomplete) con `tabIndex=-1` sin `aria-activedescendant` → lector de pantalla no anuncia cambio de selección | Combinar: `tabindex="-1"` en items + gestión de foco por Arrow keys + `aria-activedescendant` en contenedor | `roving-tabindex`, `aria-activedescendant` |
| Modal con `aria-modal="true"` pero sin `aria-labelledby` → modal sin título accesible | Apuntar `aria-labelledby` al título del modal | `aria-labelledby` |

## Seguridad (XSS)

| Lección | Regla | Guardián |
|---|---|---|
| `innerHTML` con interpolación de datos (`${userInput}`) sin escape → XSS | Aplicar `escapeHtml()` (en `_shared/`) a TODO valor dinámico antes de `innerHTML` | `xss-escape` |
| `esc()` escapa `& < > "` pero no backticks ni `'`. Rompe `innerHTML` con template literals que contienen estos caracteres en atributos | Usar `escapeHtml()` que escapa `& < > " ' \`` | `xss-backtick` |
| `allowHtml: true` en toast sin sanitización DOMPurify-like → XSS | Por defecto `allowHtml: false`; si se permite, sanitizar antes | `toast-sanitize` |

## Lifecycle y cleanup

| Lección | Regla | Guardián |
|---|---|---|
| `unmount()` no-op en 11+ previews (image-editor, video-playlist, video, dock, main, md-editor, popover, format, toast, gauge, dropdown) → memory leak de listeners/timers al re-montar | `unmount()` debe limpiar: `removeEventListener`, `clearInterval`/`clearTimeout`, `AbortController.abort()`, `disconnect()` de observers | `unmount-cleanup` |
| `customElements.whenDefined()` ausente en 14/16 previews → race condition: el preview aplica cambios antes de que se haya upgraded el custom element | SIEMPRE `await customElements.whenDefined('is-X')` antes de cualquier manipulación | `whenDefined-in-preview` |
| `document.getElementById('x').style` sin null guard en 8+ previews → `Cannot read properties of null` | `const el = ...; if (!el) return;` | `getElementById-null-guard` |
| `setInterval` en `connectedCallback` no se limpia en `disconnectedCallback` (relative-time, format) → timer zombie | Guardar handle y `clearInterval` en `disconnectedCallback` | `setinterval-cleanup` |
| `prefs.ts` traga `QuotaExceededError` con `try/catch { /* silent */ }` → falla silenciosa de persistencia | Loggear warning + degradar (ej. `sessionStorage` o memoria) | `prefs-quota-error` |

## Determinismo

| Lección | Regla | Guardián |
|---|---|---|
| `Math.random()` para IDs de gradientes SVG (`sparkline.ts`) → IDs cambian entre renders, refs se rompen | Usar `crypto.randomUUID()` o counter determinista | `deterministic-ids` |
| `transition: d` y `transition: r` en SVG (org-chart.css, quadrant-chart.css) → animación costosa en main thread | Considerar `requestAnimationFrame` con `transform` o precomputar paths | `gpu-animation` |
| `document.execCommand` deprecated (md-editor.ts, md-render.ts) → falla en navegadores modernos | Usar API moderna (`clipboard.writeText`, `Selection` API) | `no-exec-command` |
| Gate con el equipo cargado (6-nov-2026, 1 h 9 min): T4/A8/L3 rojos por timeout que pasan solos, P1/V4 «intermitentes», A7/A10/A13 de 6-9 min. Medido: (1) `browser.close()` de Edge tarda 23-80 s con carga (0,7-8 s sin ella; el render ya estaba listo a los ~10 s); (2) el PNG captura con `waitForTimeout(400)` y los pulsos SMIL (`begin=1.5s`) entraban o no según la carga (A8 «mismo PNG»: radares y puntos en el PNG, reproducido sin carga); `waitReady` daba por listo el `<svg>` vacío (PNG sin viewBox) y se extraía el SVG medido con la fuente de respaldo (636 vs 668 px); (3) el layout del flujo cortaba por reloj (`LAYOUT_PRESUPUESTO` 40 s, router de usos 12 s): 10 de 24 rutas reales daban OTRO diagrama con carga; (4) 7 archivos recalculaban las 24 rutas (~127 s CPU c/u) dentro del caso, con su timeout de reloj | Cierre del navegador con plazo (`cerrarNavegador`, 2 s: Edge sale solo al cerrarse el canal); el wrapper del PNG quita SMIL y capas de pulso (radar/puntos) y espera `fonts.ready` + 2 rAF; sintético espera solo la bandera, luego `renderEnCurso()` del host y el `<svg>` con medidas; el flujo re-maqueta también si la HOJA de la webfont no había cargado al medir (`#watchFont`: sin hoja `fonts.check` da `true`) y el export espera las hojas hasta 30 s; A8 compara por píxel con tolerancia de antialias (Edge da Δ ≤ 2 en 22 px con el MISMO SVG); cajas negras de Edge con timeout medido bajo carga (`TIMEOUT_RENDER_NAVEGADOR`); cortes del router por TRABAJO (`maxExpansions`, `expansions` en el resultado), nunca por reloj; rutas reales en `before()` con presupuesto de CPU y caché `.tmp/rutas-reales/` por huella del código. Afines del mismo gate: `vendor: V11` esperaba 10 s de red real (api.github.com/jsDelivr) por un repo que no existe → web falsa 404 por defecto en vendor.test; `icon-viewbox` leía 534 SVG de a uno (2,2 s → >30 s cargado) → en paralelo (0,18 s); `diagram-astar-rules` R10 medía reloj de un cálculo síncrono (60 s cargado para 6-12 s de CPU) → CPU del proceso; vendor V13-V16 (2 `git` por archivo) y server-api-docs UI (Edge real) con timeout medido bajo carga; `cerrarChromium` espera 2 s | `png: A8`, `png-tope: T4`, `render-lote: L3`, `router: D1`, `tests/_shared/rutas-reales.ts` |

## Tipos y API

| Lección | Regla | Guardián |
|---|---|---|
| `WakeLockSentinel` declarado como `null` en wake-lock.ts → rechaza asignaciones | Cambiar tipo a `WakeLockSentinel \| null` | `wakelock-typing` |
| `Event.detail` no existe en `Event` (8+ previews) | Cast a `CustomEvent<{detail: T}>` siempre que uses `e.detail` | `custom-event-detail` |
| `Property 'checked' no existe en HTMLElement` (speed-dial, etc.) | Cast a `HTMLInputElement` cuando el host tiene un input interno | `htmlinputelement-cast` |
| `Node` vs `Element` vs `DocumentFragment` (render.ts) → `getAttribute` no existe en `Node` | Narrow a `Element` o `DocumentFragment` según uso | `node-narrow` |
| `Set<unknown>` no asignable a `Set<string>` (demo-snippet-styles.ts) | `new Set(Array.from(set, String))` con type narrowing | `set-string-narrow` |

## Bug latente (no arreglado aún)

| Archivo | Línea | Síntoma | Fix |
|---|---|---|---|
| `src/components/isp/_shared/tree-view/selection.ts` | 26 | JSDoc dice `keyof typeof SelectionMode`, cuerpo compara contra `SelectionMode.NONE` (string `'none'`) | Alinear JSDoc con cuerpo: comparar contra `SelectionMode` completo o cambiar el tipo de `mode` a `SelectionMode` (no `keyof typeof`) |

## Aplanar y depurar (F9a, 2026-11-05)

| Trampa | Mitigación |
|---|---|
| Fundir un util puro con uno que registra un tag (`import './x.js'` de un componente) hace que sus importadores carguen el DOM: en Deno, `HTMLElement is not defined` | Antes de fundir, mirar los imports de efecto de cada parte; el que registra queda aparte (`tk-inline-md`, `file-estado`) |
| Clases que se extienden al cargar (`class B extends A`) en dos archivos que se importan mutuamente tras la fusión | Orden del mapa = cadena de herencia; no fundir partes que cierren un ciclo (tree-view: adapter, row-adapter) |
| Un import después de código (`export const X…` antes del `import type`) | `aplanar.mjs` saca los imports estén donde estén; comprobar con un listado de nombres top-level antes/después |
| `declare module './x.js'` que reabre un módulo fundido | Pasar a interfaces en el mismo archivo (se fusionan con su clase; mismo estado de export) |
| Basename común (`schemas.ts`, `index.ts`) en una cadena hace que el análisis de código muerto dé el archivo por consumido entero | Nombres por familia (`celdas.schemas.ts`); el guardián `sin-codigo-muerto` se vuelve más preciso tras aplanar |
| Una variable escrita y nunca leída (`x = …`) sale como «sin uso» en lint | `depurar.mjs` no borra declaraciones que aparecen más de una vez en el archivo |

## Conversor `construirApp` (F10, 2026-11-06)

| Trampa | Mitigación |
|---|---|
| Con splitting y CADA fuente como entrada, cada módulo sale en su propio chunk (uno por conjunto de entradas que lo alcanzan): la portada de Avatar pedía 17 módulos más que con el build por archivo y el registrador pesaba 26 KB | Solo las raíces (tags, `app` de las páginas, módulos citados en los HTML) van al build con splitting; el resto sale suelto |
| Los cierres para `configure({ deps })` leídos de `deps.json` en reposo sumaban 38 KB a cada carga medida (el `deps.json` completo, con `v`) | `<prefijo>Loader.deps.json` compacto (5,8 KB en Avatar: lista de chunks + índices) y pedido con la primera interacción, no al cargar |
| Un `.ts` del kit ejecutado por URL (`deno run https://…`) con `import './x.js'` da 404: `sloppy-imports` solo vale para archivos locales | El build publica `dist/cdn/build/*.ts` con `./x.ts`; módulos con `fileURLToPath(import.meta.url)` al cargar lo protegen (`file:` o nada) |
| El código de un componente que acaba en un chunk ve `import.meta.url` del chunk (`_chunks/…`) y pide su `.css` hermana en la carpeta equivocada | El conversor sustituye `import.meta.url` de cada fuente por su URL publicada, resuelta desde la raíz de la salida (marca que se reemplaza tras el build por `../` según la profundidad) |
| Un chunk sellado con `?v=` en el HTML o en el registrador: dos URLs del mismo módulo | Los chunks ya llevan hash en el nombre: fuera del mapa de `?v=` (`esChunk`), igual que los `.mjs` que otro importa por ruta relativa |
| El runner de `deno task test` importa todos los archivos de prueba en un proceso para leer sus listas: un `import * as sass` arriba rompió la carga (`reading 'length'`) | Importar `sass` (y lo pesado) dentro del cuerpo de la prueba, que corre aislada |
| Medir en una máquina con carga: la misma portada dio 1 459 ms (F7b) y 3 011 ms (F10) en frío | Comparar antes/después en pares alternados en la misma sesión (copia del build anterior servida aparte) y reportar mínimo y mediana |

## Molde reactivo (F8, 2026-11-07/08)

| Trampa | Mitigación |
|---|---|
| El navegador congela `observedAttributes` en el `define`: los `@prop` de una clase base que nunca se define (`IswcFormControl`, una base de prueba) no llegaban al getter si solo se miraban los propios. Y en motores sin `Symbol.metadata` los decoradores no tienen dónde guardar sus metadatos | Metadatos por clase heredados por prototipo (`Object.create` del padre) y `observedAttributes` = `observed` ∪ `styleAttrs` ∪ todos los `@prop` de la cadena; `Symbol.metadata ??= Symbol.for('Symbol.metadata')`, el mismo símbolo que usan esbuild y TypeScript (`core/iswc-reactive.ts`) |
| Pintar el primer render por microtarea dejaba el shadow vacío justo después de insertar el elemento: pruebas y consumidores que leían el DOM al momento fallaban | Primer pintado **síncrono** en `connectedCallback` (D2); los siguientes, agrupados por microtarea; `actualizarAhora()` y `await el.actualizacionCompleta` para quien lee tras escribir; `value`/`validity` en el setter |
| Una subclase que sobrescribe `connectedCallback`/`attributeChangedCallback` sin llamar a `super` (`forms/utils/date-field-element`) rompe `@prop`: la propiedad dejó de seguir al atributo sin error | Siempre `super.connectedCallback()`/`super.attributeChangedCallback(…)` (o usar `onConnected`/`onAttributeChanged`); el getter de un `@prop` reflejado lee el atributo, y el molde lee el atributo real aunque la subclase pase `(name, null, null)` |
| Al sacar el chrome de forms a su propio módulo (`IswcFormChrome`, fase E2) los controles dejaron de tener `attributeChangedCallback` en el archivo (lo aporta la base) y las auditorías textuales los marcaron «observedAttributes sin callback»: el archivo ya no era la fuente de la verdad | En los controles de forms el callback se declara en el componente: `super.attributeChangedCallback(…)` (sincroniza los `@prop`) y después el trabajo propio, con el guard del molde (`!this.mounted` o `oldVal === newVal`); el hook `onAttributeChanged` sigue siendo el camino normal en el resto del kit |
| Las páginas de prueba se construían con esbuild respetando `sideEffects` del `package.json`: los `import './x.js'` de efecto (los que registran tags) se descartaban y `a11y-axe` corría sobre una página vacía, en verde | `ignoreAnnotations: true` en `agents/tests/_shared/pagina.ts` (y en `build-lote.mjs`); comprobar que la página pinta algo antes de dar por buena una prueba de navegador |
| `inert` puesto solo en los hermanos del light DOM: un `dialog` dentro del shadow de otro componente dejaba enfocable el resto de la página | La capa modal sube por los ancestros cruzando shadow roots (`getRootNode().host`) hasta `<body>` y pone `inert` a los hermanos de cada nivel; solo quita el que puso (`agents/tests/navegador/core-f8.test.ts`, caso de shadow) |
| `iswc-window` entró a la pila como modal e inertizó la página: varias ventanas conviven y el resto de la app debe seguir usable | Opción `inertizar: false` en `abrirCapaModal`: trampa de Tab y Escape por la pila, sin `inert` |
| Un caso de prueba dependía del estado que dejaba el anterior (`icon-localstorage` P6 necesitaba P4): con el cooldown, que salta casos ya verdes, quedaba rojo al correr solo | Cada caso prepara su estado; barrido de dependencias de orden (1 403 casos corridos sin su caso anterior: 0 rojos). Un caso que solo pasa tras otro es un caso roto |
| El tope de bytes D5 (unión base ≤ 14 500 B br) no cabía con la plantilla dentro de `iswc-reactive`, y `iswc-button` sobre `IswcReactive` pesaba más que antes de F8 | La plantilla salió a `core/plantilla.ts` (se registra como pintor al importarse; quien no usa `render()` no la carga); `iswc-button` quedó en el molde `IswcElement` con `internals` propios y `core/localize` por `import()` solo fuera del español; ranuras reactivas y chrome común a F8b. Topes por cierre en `agents/tests/navegador/carga.test.ts` |

## Trampas operativas de types-strong-2026

| Trampa | Mitigación |
|---|---|
| ~35% de sub-agentes terminan sin commitear | Prompts ultra-focalizados: "NO EXPLORES. TIPA Y COMMITEA." Lista explícita de archivos. Si falla → retry con scope restante |
| Sub-agente no commitea | Capitán commitea manualmente con mensaje específico del archivo |
| Colisión de scope entre sub-agentes | `file-locks.md` con tabla explícita "Archivo → WT que lo lockea" |
| Archivos stray `.audit*`/`.tmp*` colándose con `git add -A` | Revisar `git status` antes de cada add; `git rm --cached` + `Remove-Item` |
| `git worktree add` tarda ~15 min (320,773 archivos) | NO crear worktrees; sub-agentes en WT-ROOT con file partitioning |
| `write` falla en dirs nuevos | Usar `Set-Content` de PowerShell |
| Sub-agents F0.3 proposal writers terminan sin escribir el archivo (35%) | Re-dispatch con prompt estricto "WRITE ONLY" + template inline + verificación `Test-Path` |
| `tsc --noEmit` reporta errores en líneas de multiline messages que rompen el split por `(` | Usar `Select-String -Pattern '^src/.+\(\d+,\d+\): error TS'` con regex anclada |

## Identidad, JSON y estilos (F9b, 2026-11-10)

| Trampa | Mitigación |
|---|---|
| Normalizar la marca en prosa («ISWC») también tocó el prefijo `iswc:` (las llaves de localStorage, el alias del import map, los marcadores de precarga): el prefijo es un identificador público y dejarlo en mayúscula rompe el contrato con las apps | Excluir del patrón de prosa todo identificador (`:` a la derecha included) y arreglar el contrato a mano: el guardián I5 mira prosa, no identificadores |
| Un codemod que parte por `\n` y rejoin con `\n` normaliza los finales de línea: 34 archivos del repo usan CRLF (y alguno CR suelto) y el diff los daba por reescritos enteros | Partir con `/\r\n|\r|\n/` capturing el terminador y devolverlo tal cual al rejoin (`agents/scripts/codemods/cabecera-contexto.mjs`) |
| Importar `sass` (o cualquier paquete npm) arriba en un archivo de pruebas rompe su carga en el proceso del runner (`reading 'length'`) | Importar lo pesado dentro del cuerpo de la prueba, que corre aislada |
| Minificar los JSON de `dist/` dio −26 % de bytes sin comprimir y −1,4 % por el cable: el JSON con espacios comprime muy bien | Medir las dos cosas y decir las dos: el ahorro real es en disco y sin `Content-Encoding` |
| Un bloque de SCSS repetido en 13 diagramas no era idéntico: el texto del estado vacío cambia por diagrama | El mixin recibe el texto como parámetro y el CSS se compara por declaración (`deno task css:equivalente`), no a ojo |
| Reescribir un `.scss` a mano puede cambiar el CSS sin que se note (un orden, un `em`): el build igual publica algo distinto | `agents/scripts/sondas/css-equivalente.mjs` compila cada `.scss` y compara con la foto anterior por bloque; el refactor se acepta solo si da 0 archivos distintos |

## Entorno: PowerShell, git y el repo

| Trampa | Mitigacion |
|---|---|
| `git commit -m "$(cat <<'EOF' ... EOF)"` con `<caracter>` en el mensaje -> "The '<' operator is reserved for future use" | Escribe el mensaje en un archivo temporal y usa `git commit -F archivo.txt` |
| `&&` no es separador en PowerShell -> "token && no es separador" | Usa `;` o `cmd /c "node a.mjs && node b.mjs"` |
| `wc -l` no existe en PowerShell | `(git status --short -- previews/).Count` (PowerShell mide arrays) |
| `ls -la` no existe en PowerShell | `Get-ChildItem . -File | Select-Object Name` |
| `rm -rf` no existe en PowerShell | `Remove-Item -Recurse -Force` |
| CSS warning `Expected identifier but found "stepper("` con `:state(without-line)` dentro de un nesting de Shadow DOM | Clases planas: `.stepper--without-line` o `.stepper.without-line` (sin nesting) |
| `browser_cdp` con metodos complejos -> "Invalid parameters" | Usa `browser_navigate` + `browser_take_screenshot`; para el DOM, `browser_cdp Runtime.evaluate` con expresiones pequenas |
| `git add` con 13k ficheros tarda ~60 s (coleccion de iconos) | Ninguna coleccion completa en el repo (4-nov-2026): `dist/assets/icons/` retirado |
| `scripts/download-icons.ts` bajaba colecciones enteras | Se borro: `deno task icons` baja solo los que se usan; el explorador consulta la API |
| `previews/iswc-scrollspy.html` no existe | `iswc-scrollspy` no tiene preview propio (vive dentro de otros): no lo crees de cero |
| Un `*.selfcheck.mjs` nuevo sin `PASS` al final | El runner parsea `console.log('X self-check: PASS')`: termina asi o el runner no sabe si paso |
| `<base href>` cambia la resolucion de todas las rutas relativas | Los iconos locales requieren `rootFromBaseURI()` (el `pathname`, no el `baseURI`) |
| `git mv` con cambios sin commitear: el fichero aparece como `R` y no como `A+M` | Commitea lo pendiente antes de folderizar |
| jsDelivr cachea 24 h despues del push | Espera 1-5 min o prueba `?v={timestamp}`; un 404 puntual no significa que el push rompio la distribucion |
| Los 308k iconos de Iconify son 723 MB (limite de jsDelivr: 50 MB) | Solo los iconos usados en `assets/iconify/`; `dist/assets/icons/` esta en `.gitignore` |

## Núcleo (`src/core`)

| Lección | Regla | Guardián |
|---|---|---|
| Un módulo de `src/core/` que importa un componente (`import '.../components/feedback/empty-state.js'`) revienta al importarse sin DOM: el componente toca `document` y `customElements` al cargarse (`HTMLElement is not defined`) | El core no importa componentes: `document.createElement(<tag>)` y que el loader lo pida (`iswcLoader.ensure(<tag>)`). Ejemplo: `core/url-corta.ts` pintando `<iswc-empty-state>` | — (regla en `src/core/README.md`) |

## Demos de las apps (armazón compartido, 2026-11-30)

| Lección | Regla | Guardián |
|---|---|---|
| La galería compartida solo recogía tags `iswc-*`: el componente de una app (`iswd-flowchart`) salía **sin definir** en su propia demo | La galería pide el tag del componente (`def.tag`) y **todos** los tags del markup de su demo, sea cual sea su prefijo (`collectCustomTags`) | `demo-compartida` (W-DEMO-01..04) |
| `iswcLoader.load` **lanza** si le pides un tag que no conoce: un solo tag raro tumba la demo entera | Filtrar antes por lo que el loader sabe resolver (catálogo del kit + `registerApp` de la app + plugins) y, si el lote falla, cargar tag a tag | `doc-demo-galeria` (`sabeResolver`, `cargarTags`) |
| El registrador de la app (`<p>Loader.min.mjs`) y la galería son dos módulos: si el registro llega después, el componente no se puede pedir y la demo sale vacía | Esperar a que el loader conozca el tag (con tope de tiempo) antes de montar | `doc-demo-galeria` (`esperarTag`) |
| La plantilla de la app traía su **propia** galería (nav + `<iswc-preview-component>` + grid): UI reinventada que se veía distinta a la del kit | La demo se arma con el kit: `<iswc-doc-demo>` + `montarDemoCompartida` + el catálogo de la app | `demo-compartida` (W-DEMO-01) |
| `import` estático del `.min.mjs` del kit en un módulo de la app → `deno task check` baja el archivo (red) y puede fallar | Pedirlo en runtime por la ruta publicada del loader (`new URL('../', L.selfBase).href`), que ya va al pin correcto | — (regla en `references/17-demo-compartida.md`) |
| El catálogo de una demo con `?v=<hash>` en el `file` lo rechazaba el schema de la app (`endsWith('.json')`) | El schema admite el sufijo de cache-busting (`/\.json(?:\?.*)?$/`) | `demo-compartida` (W-DEMO-04) |

## Fixtures que se pisan y almacenes que no se sustituyen (2026-12-01)

| Lección | Regla | Guardián |
|---|---|---|
| Dos gates (o un gate y su reintento) en paralelo con el **mismo temporal fijo** en `.tmp/`: uno borra el fixture mientras el otro lo lee → `ENOTEMPTY: directory not empty, rm`, `ENOENT`, `Unexpected end of JSON input`, `npm error code ENOENT` al instalar el tarball | Cada prueba crea su temporal: `mkdtempSync(join(RAIZ, '.tmp', '<algo>-'))`, lo borra con `after()` y **deriva** de él toda ruta (URLs incluidas) | `runbooks/gate-verde-iswc-base` (`fixtures-aislados.mjs`) |
| `empaquetar({ raiz, destino })` hace `join(raiz, destino)`: con un destino **absoluto** sale `--pack-destination "/root/…/root/work/…"` y `EACCES` | El destino va **relativo** a la raíz (`relative(RAIZ, …)`) | `runbooks/gate-verde-iswc-base` |
| `globalThis.localStorage = fakeStorage()` **no sustituye** el almacen en Deno ≥ 2.9: `localStorage` es un accesor cuyo setter ignora la asignación → la prueba usa el `localStorage` real (SQLite en `DENO_DIR/location_data`), comparte estado con otros procesos y falla de forma intermitente («900 !== 0», «Cannot read properties of null») | `Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true, writable: true })` | `runbooks/gate-verde-iswc-base` (`almacen-falso.mjs`) |
| `npm pack`/`npm i` escriben en la caché global (`~/.npm/_cacache/tmp`): si tiene ficheros de root → `EACCES … Your cache folder contains root-owned files` | `--cache` propio escribible (`npm_config_cache`) | `runbooks/gate-verde-iswc-base` (`deno-dir.mjs`) |
| El barrido de nomenclatura entraba en `WT/` (un worktree de trabajo, **ignorado** en `.gitignore`): el guardián reprobaba por el código de otro árbol y el rojo salía y desaparecía según quién estuviera trabajando ahí | El barrido salta lo que git ignora (`git check-ignore`): solo se barre lo versionado | `nomenclatura` (N9) |

## Build y staging (`agents/scripts/build*.mjs`)

| Lección | Regla | Guardián |
|---|---|---|
| El staging de SCSS se renegaba entero (`staging -> prev`, `tmp -> staging`): entre los dos `rename` el directorio NO existia y el build caía con «Could not resolve .tmp-scss/src/<hoja>.css» (dos builds del mismo repo: el del gate y el del sync) | El staging se publica hoja a hoja por `rename` atómico (nunca desaparece) y el build compila lo que falte | `staging-build` |
| `localStorage` de Deno es SQLite en el `DENO_DIR`: si la caché del usuario no es escribible (VPS), las pruebas que guardan estado fallan con «attempt to write a readonly database» | El runner deja un `DENO_DIR` escribible antes de lanzar las pruebas (no toca nada si el actual sirve) | `deno-dir` |
| Escribir un fichero con el nombre de la función mal pegado (`functionenario` en vez de `function escenario`) → el fichero no parsea y el fallo se reporta como «SyntaxError» en la línea de la firma | Al escribir TS a mano, comprobar que el fichero carga (`deno run -A --no-check <fichero>`) | — |
| Un módulo de `agents/scripts/` que el runner de pruebas importa resolvía `sass` (npm) al cargarse → con muchas pruebas importadas a la vez la resolución npm se intercala y el import falla: el fichero sale «no carga» | Los paquetes npm se cargan **de forma perezosa** (al usarlos, no al importar el módulo) | `staging-build` |
| Dos gates del mismo repo a la vez: el build del uno rehace `dist/cdn/` mientras el otro lo lee → rojos fantasma («dist/cdn/_chunks/ vacío», «ENOENT: deps/core.json») | Cerrojo del repo (`.tmp/build.lock`): build y gate se esperan | `cerrojo-build` |
| La caché de npm (`~/.npm`) no escribible → `npm pack` falla con «npm error code EACCES» y la prueba del tarball sale en rojo | El runner deja una caché de npm escribible antes de lanzar las pruebas | `npm-cache` |

## Lo versionado no nombra la maquina, y la marca va en mayusculas (2026-12-02)

| Lección | Regla | Guardián |
|---|---|---|
| Un script nuevo que busca los repos hermanos lleva las rutas de la maquina (la del PC y la del VPS) escritas en el codigo → rojo: «nada versionado referencia rutas fuera del proyecto» | Las rutas son **relativas** a una raiz deducida del propio repo (`dirname(dirname(RAIZ))`) o llegan del entorno (`RAIZ_ESTUDIO`); en los md, el marcador `<raiz-local>` | `hermeticidad` (W-HERM-01) |
| En prosa la marca del kit va en MAYUSCULAS: escribirla suelta (sin el guion del prefijo ni la barra del repo) en un `.md` versionado → rojo: «la marca en prosa se escribe ISWC» | `ISWC` en prosa; la forma en minúscula solo dentro de identificadores (`iswc-button`, `--iswc-*`, `iswc-base`, `iswc:css`, `iswc-diagrams` como repo) | `identidad` (I5) |

## Migración a `agents/`: lo que mueve carpetas no reescribe referencias (2026-12-04)

| Lección | Regla | Guardián |
|---|---|---|
| La herramienta de migración reescribe la ruta de un **fichero** (`skills/x/SKILL.md` → `agents/skills/x/SKILL.md`) pero no la de una **carpeta**: `join(kit, 'skills', 'iswc-base', rel)`, `join('skills')` y `fetch(…/skills/iswc-base/…)` se quedan apuntando a una carpeta que ya no existe → el fallo es silencioso (un `catch` que avisa y sigue) | Al mover una carpeta, buscar a mano las rutas de CARPETA (`join(…'skills'…)`, `fetch(…/skills/…)`) y arreglarlas: en el kit son `agents/skills/…`, en el consumidor siguen siendo `skills/…` | `vendor` (V15) |
| La cabecera `@vendor` lleva DOS rutas: `<desde>` = la ruta en el KIT (debe existir) y `<hacia>` = la del CONSUMIDOR (no se mueve). Al reestampar hay que cambiar solo el `<desde>` | `<desde>` → `agents/skills/…`; `<hacia>` → `skills/…` (el consumidor). La fecha NO se toca: si cambia, el consumidor cree que el fichero es más nuevo | `vendor` (V17) |
| Un consumidor con el alta vieja (`desde: skills/x`) no encuentra la skill con pin nuevo (la carpeta del kit ahora es `agents/skills/x`) → no se vendoriza nada, sin error visible | Al listar una skill se prueba la ruta gemela (`skills/` ↔ `agents/skills/`) si la del alta no lista nada | `vendor` (V19) |
| El layout **publicado** no cambia con la migración: el bundle vive en `dist/cdn/`, así que un candidato de runtime que apunte a `../agents/skills/…` da 404 | En `src/`, las rutas de red apuntan al layout publicado (`../skills/…`); `agents/skills/` es la ruta de la FUENTE | — |
| `INDICE.md` es generado y gitignored: si está en disco, el índice maestro lo cuenta como `.md` sin enlazar (huérfano) y, si se enlaza, el enlace da 404 en GitHub | Se borra antes de verificar y de regenerar el índice; lo regenera el build (`deno task indice`) | `indice-md` (I1) |

## Frontera del núcleo: pedidos por tag (protocolo 17, 2026-12-05)

| Lección | Regla | Guardián |
|---|---|---|
| Un guardián puede salir **verde sin haber corrido**: el runner tiene cooldown por prueba, así que la que se acaba de correr se salta y cuenta como `ok` | Mira en el reporte cuáles corrieron y cuáles están en `cooldown` (pasaron en verde hace poco) y dilo así; para lo que acabas de cambiar, toca el archivo de la prueba (su huella deja de valer y corre); el cooldown no se salta ni se suelta jamás | `test-cooldown` |
| Un archivo de pruebas que pone una variable de entorno (p. ej. `COOLDOWN_DIR`) a nivel de módulo **mueve la memoria del gate entero**: el runner importa todos los archivos para armar la lista, así que ese valor se filtra al proceso que corre las pruebas | La memoria temporal se pone **dentro** de la prueba y se restaura al salir; nada de entorno global en el módulo | `salud/cooldown` (C6), `pruebas` (P3) |
| `.git` es **carpeta** en un clon normal (el barrido la salta) pero **fichero** en un worktree o en un submódulo: su contenido es la ruta interna del repo y el barrido de nomenclatura la marca como si fuera fuente | El barrido salta también el fichero `.git` (`saltarArchivo`), no solo la carpeta | `nomenclatura` (N3) |
| Un import de un componente que se va a una LIB se quita y se sustituye por el tag, pero el guardián solo vigila si su lista de dominios lo sabe: sin actualizarlo, la frontera nueva pasa desapercibida | Al mover dominios, añade los dominios nuevos a `DOMINIOS_MOVIDOS` del guardián y mira qué cruces lista | `nucleo-fronteras` |
| El guardián salta los ficheros cuyo primer segmento es un dominio que se va: un dominio que se va **a medias** (como `media/`, que conserva el ícono) deja sus ficheros **sin vigilar** | Cuando un dominio se va a medias, sus cruces se buscan a mano: el guardián no los ve | `nucleo-fronteras` |
| Un tag no da funciones: un cruce que importa una FUNCION del plugin (p. ej. `definePreviewControls()`) no se resuelve con `static deps` | El núcleo pide el tag (`static deps`/`pedirTag`) y la función que necesite se resuelve por el contrato del componente; si no hay contrato, PARA y reporta | `nucleo-fronteras` |

## El núcleo sin interfaz: lo que el kit ya no publica (protocolo 17 aplicado, 2026-12-12)

| Lección | Regla | Guardián |
|---|---|---|
| El artefacto clásico con un regex de literales no-ASCII (el rango de diacríticos escrito tal cual) → «Invalid regular expression: Range out of order in character class» cuando el servidor lo sirve sin `charset` (lo decodifica en latin-1 y el rango se invierte) | El rango se escribe con escapes (`\u0300-\u036f`) y el artefacto clásico se construye con `charset: 'ascii'` (ASCII puro: sirve con cualquier `charset`) | `navegador/classic-artifact` |
| La galería pide el shell `<iswc-doc-demo>` a la CDN de la LIB `iswc-ui-kit`: con el navegador en modo hermético (`soloLocal`) el shell no llega y la galería nunca pone `data-ready="1"` | La medición de la galería deja salir a la red (lo medido: ~550 ms en frío; el tope de 1 500 ms sigue siendo del código) | `navegador/carga` |
| Una prueba que pide lo que el kit ya no publica (el cierre de `iswc-doc-demo` en `deps/<cat>.json`, el asset crítico `preview/doc-demo.min.mjs`, `SHELL_CRITICO` con tags de la LIB) está rota por refactor, no por el código | La prueba afirma el QUÉ que sigue siendo verdad (de quién es el shell, qué tags carga el núcleo) y no la ruta que el kit dejó de servir | `navegador/smoke`, `navegador/stagehand`, `navegador/carga`, `navegador/toc-render` |
| El manifest del núcleo ya no tiene 200+ tags (23 suyos y los de los plugins): un umbral «> 200» deja el guardián en rojo sin que falte nada | El umbral acompaña al reparto (el manifest no está vacío) y el cruce de skills se regenera con `node agents/scripts/sondas/sync-skill-catalog.mjs` | `gobernanza/contrato-cuatro-archivos`, `skill-catalogo`, `skill-manifest-cruce` |

## El panel flotante que se sale de la ventana (2026-12-13)

| Lección | Regla | Guardián |
|---|---|---|
| El motor de posición tenía `flip` y `shift` apagados por defecto y el margen del panel contra el borde era 0: un dropdown pegado a una esquina se veía cortado (o pegadísimo al borde) | `flip` y `shift` van **encendidos por defecto** (se apagan con `false` explícito) y el margen contra el borde es `0.5em` (`MARGEN_VISTA_EM`) | `navegador/posicion-flotante` |
| El motor medía el panel con `offsetHeight` **después** de haberle puesto `max-block-size` en un ciclo anterior: la medida salía recortada y el motor creía que el panel ya cabía (el recorte se quitaba y volvía, en bucle) | Medir el tamaño **natural**: antes de medir se quitan el recorte y las variables que lo pilotan, y se vuelven a poner después | `navegador/posicion-flotante` |
| Un panel más alto que la ventana se salía por abajo (o se recortaba con `overflow: hidden` y el contenido se perdía) | El motor recorta al espacio disponible (`max-block-size`) y el contenido hace **scroll interno** (`.content` en el floating, `.body` en el popover) | `navegador/posicion-flotante` |
| La prueba de navegador no podía fijar el tamaño de la ventana: el caso se comía la medida real (1280 px) y no probaba el móvil | `correrCasosEnVentanas()` (en `agents/tests/_shared/pagina.ts`) corre los mismos casos en varias ventanas y el nombre del caso lleva delante el tamaño | `navegador/posicion-flotante` |

## La consolidación de `schemas/`: lo que se quedó vivo en el `dist/` (2026-12-13)

| Lección | Regla | Guardián |
|---|---|---|
| La copia de `agents/skills/` a `dist/skills/` y `dist/scripts/skills/` usaba `cp` encima: lo que ya no existe en el origen **se queda** (la carpeta `schemas/` de la plantilla, `dev-token.example.json`, los `references/` de `document-component`). El `dist/` versionado publicaba rutas muertas y el repo conservaba carpetas `schemas/` que ya nadie producía | La copia de skills es **una copia**: se borra el destino antes de copiar (`rm` recursivo + `cp`) | `gobernanza/schemas-consolidado` (R1) |
| Fundir las carpetas `schemas/` en un `schemas.ts` deja imports con la ruta vieja (`.../schemas/<x>.schemas.ts`): rompen en runtime y el typecheck no los ve si el fichero ya no existe | Los imports y los tipos JSDoc apuntan a `.../schemas.ts` | `gobernanza/schemas-consolidado` (R2) |
## El pie de la paleta y el modo (2026-12-13)

| Lección | Regla | Guardián |
|---|---|---|
| `<iswc-theme-toggle>` y `<iswc-palette-selector>` sin `scope="root"` escriben en el elemento mas cercano, NO en `<html>`: el pie cambia pero la pagina entera no | El pie va siempre con `scope="root"` (la paleta y el modo escriben en `<html>`) | — |
| Un pie escrito a mano en cada pagina se desincroniza: una se queda sin el y el navegador no avisa | El pie lo pone UNO (`demos/_pie.js`): si la pagina no trae `<footer>`, lo crea con el MISMO markup | — |
| Los controles del kit (interfaz) ya no los publica el nucleo: salen del plugin `iswc-ui-kit` y se piden POR TAG | El SHA vive en el REGISTRO del kit (`agents/scripts/plugins.json` -> `dist/cdn/plugins.json`), no en la demo | — |
| Una demo con color fijo (`#0f1620`, `rgba(255,255,255,.1)`) no reacciona ni a la paleta ni al modo: el hex no es un token | Solo tokens `--iswc-*` y medidas en `em` en las paginas del kit | — |
| El pie se pintaba DESPUES de cargar el loader: si la CDN del plugin tarda o falla, la pagina se queda sin pie (y sin la paleta y el modo) | El pie se pinta ANTES de cargar nada: `_pie.js` importa el loader de forma DINAMICA, dentro del `try`, y solo entonces pide los controles por tag | `navegador/tema` |

## Las tres reglas de formato del autor (2026-12-15)

| Lección | Regla | Guardián |
|---|---|---|
| El detector se saltaba las carpetas con punto inicial: el motor de auditoría (`agents/tests/.audit/`, 25 ficheros versionados) quedaba sin vigilar y tenía 7 violaciones dentro | Las carpetas con punto que tienen código del repo se nombran en `PUNTO_CON_CODIGO` (`agents/scripts/check-formato.mjs`); las que no tienen código se siguen saltando | `gobernanza/formato-codigo` |
| El codemod de tipos quitaba la sangría de la declaración: un tipo dentro de una función subía a nivel de módulo y el guardián W54 salía en rojo (el codemod arreglaba la regla 2 y rompía el W54) | El codemod conserva la sangría: `const sangria = linea.match(/^[ \t]*/)?.[0] ?? ''` | `gobernanza/w54-no-type-in-src` |
| El codemod de tipos se comía el fichero cuando el alcance del tipo no estaba claro (el enmascarado confundía la llave de cierre con el final del tipo) | El alcance se acota a 40 líneas y, al cerrar un tipo objeto, se miran dos líneas por delante: si tras la `}` sigue `\| A \| B`, la expresión NO termina ahí | `gobernanza/formato-codigo` |
| `declare global { interface Window … }` choca con la `Window` de la librería: no se puede convertir en `type` (ni en `type Window = …`) | Lo que cuelga de la ventana pasa a `declare global { var __algo: Tipo \| undefined; }` (el patrón ya usado en `src/components/helpers/utils/ui.preview.ts`) | `gobernanza/formato-codigo` |
| El codemod de la regla 1 exportaba `partirLinea` y `aplicar` (para poder probarlos) y el guardián de código muerto los marcó como exports sin consumidor | Las dos funciones se usan solo dentro del fichero: el `export` se quita (o se declara la excepción con su razón) | `gobernanza/sin-codigo-muerto` |
