---
title: ADR — decisiones cerradas
tags: [iswc-base, specs]
aliases: [adr]
---

# ADR — decisiones cerradas

Debates que no deben reabrirse cada sesión. Formato breve:

```markdown
## ADR-NNN — Título (AAAA-MM-DD)

**Contexto:** …
**Decisión:** …
**Consecuencias:** …
```

Si el debate solo afecta un dominio, puede vivir como sección fija en `specs/<dominio>/spec.md` en lugar de aquí.


## ADR-001 — Migrar toda la fuente TS a Zod (2026-10-03)

**Contexto:** El kit tenía ~976 declaraciones `interface`/`type` en 657 archivos `.ts`. Las definiciones viven duplicadas entre `.ts` (tipos) y `.json` (validación runtime), con drift silencioso cuando alguien añade un campo al TS y olvida la validación. La librería `@browserbasehq/stagehand` ya arrastraba `zod@^4.4.3` como dependencia transitiva, así que el coste marginal de adoptarlo era bajo.

**Decisión:** Migración total: `interface X` → `XSchema = z.object({...})` + `export type X = z.infer<typeof XSchema>`. Estrategia híbrida: `zod/mini` (~3 KB) inline para shapes puros; `zod` full externalizado solo para los 14 specs de diagramas que requieren `.refine`/`.transform`/`.discriminatedUnion`. Naming `XSchema` para el schema, `X = z.infer<typeof XSchema>` para preservar nombres públicos. Plan de ejecución: `.superpowers/sdd/2026-10-03-zod-migration/plan.md` (10 fases, progresivo por dominio).

**Consecuencias:** Bundle CDN por componente sigue en 1-5 KB actual para `zod/mini`; los 14 specs full de diagramas sumarán ~14 KB gzipped al bundle de diagramas. Elimina drift TS ↔ runtime; mejora inferencia con `z.infer`. El guardián `tests/zod-types-sync.test.ts` detecta declaraciones TS sin schema Zod homólogo. Plan archivado en `.superpowers/sdd/2026-10-03-zod-migration/`.

## ADR-002 — `data-viz` como legacy alias de `charts/` (2026-10-03)

**Contexto:** El manifest usa `data-viz` como categoría para varios componentes de charts (heatmap, maps y la mayoría de los charts clásicos). la politica de categorias de `AGENTS.md` declaraba "No existe `data-viz`; los charts viven en `charts/`", pero el código y el manifest contradecían esa regla. Auditoría Phase D (#14) y reportes previos (`docs/auditoria-final.md`) insistían en `data-viz` como categoría válida.

**Decisión:** `data-viz` queda en el manifest como **legacy alias** de `charts/`. Sólo conserva dos entradas: `iswc-heatmap` y `iswc-maps`/`iswc-map-marker` (por motivos históricos de folder). Las features nuevas van a `charts/` sin excepción. `AGENTS.md` (estructura y categorias) declara la politica en un solo lugar; hoy vive en [[transversales/iswc-full/base/is-webcomponents/agents/specs/repo/spec|repo/spec.md]] R4.1.

**Consecuencias:** No se borra la categoría para no romper links profundos ni manifests externos que ya apuntan a `data-viz`. El guardián (futuro `tests/category-aliases.test.ts`) puede advertir cuando una feature nueva intenta usar `data-viz`. Documentos de planes viejos que mencionan `data-viz` como válida (`docs/auditoria-final.md`, `docs/superpowers/plans/2026-10-03-zod-migration.md` antes de moverlo) ahora se archivan en `.audit/` o se actualizan para referenciar la política vigente.

## ADR nomenclatura iswc-base, 2026-11-04

**Contexto:** El kit tenía tres nombres: `is-webcomponents` (el repo real en GitHub), `iswc-root` (un rename que nunca se hizo: 920 menciones, banners del build y docs con URLs `raw.githubusercontent.com/Jeff-Aporta/iswc-root/…` que daban 404) e `iswc-base` (la carpeta en disco y el alias `@jeff-aporta/iswc-base/`).

**Decisión:** El nombre canónico es **`iswc-base`** en todas las referencias internas y de documentación (prosa, rutas, carpetas como `agents/skills/iswc-base/`, títulos, nombres). El repo de GitHub conserva `is-webcomponents` por ahora: solo aparece dentro de URLs (GitHub/jsDelivr/githack/raw/Pages) y en `REPO_GITHUB` (`src/core/app/cdn-ref.ts`), que el build, `sync-pins` y `pin-update` repiten. `iswc-root` desaparece salvo como nombre histórico (este ADR, `lessons.md`), en las listas de alias y en las llaves de storage en producción (`iswc-root`, `is-webcomponents`), que no se renombran: se migran en `iswc-storage`/`prefs`.

**Consecuencias:** `pin-update` `ALIAS` reconoce los tres nombres y reescribe los pines al de `--repo` (default el real); el loader (`shaFromImportUrl`) y `repoDeUrl` aceptan cualquiera. Cuando el repo se renombre a `iswc-base` (coordinado con las apps, para no romper enlaces pineados) basta cambiar `REPO_GITHUB` y sus copias. Codemod `agents/scripts/codemods/nomenclatura-iswc-base.mjs` (idempotente) y guardián `agents/tests/governance/structure/naming.test.ts`.

## ADR conversor construirApp, 2026-11-05

**Contexto:** cada app Deno del kit (Avatar, erp-sqlite-front, las que nacen de `create-iswc-app`) tenía su propio `src/utils/build.ts`: 160–273 líneas, 116 idénticas en los tres, copias de versiones distintas de la plantilla. Cada mejora del build (splitting, `.min.mjs`, `deps.json`, precarga, `?v=` solo en origen mutable, lote del armazón) había que copiarla a mano en N apps, y las apps seguían con el build por archivo (`.js` sin bundle, el código común repetido por URL).

**Decisión:** el kit publica el conversor `construirApp` en `dist/cdn/build/construir-app.ts` (fuente `src/cdn/build/`, reutiliza `alias`, `css-virtual`, `bundle-kit`, `graph`, `stamp-hashes`, `asset-url`, `hash` y el nuevo `lote-kit`) y las apps lo **ejecutan por URL pineada al SHA** del kit, como `pin-update` y `download-iconify`: no se vendoriza (la propuesta §13.3 recomendaba vendor; el usuario eligió CDN por SHA para que el kit y todos los derivados construyan con la misma herramienta). El `build.ts` de una app queda en ~15–35 líneas de configuración (`tags`, `planos`, páginas con su `kit`/`app`, `lote`, `importMap`). Solo las raíces (tags, arranque de cada página, módulos citados en los HTML) entran al build con splitting; el resto sale suelto y autónomo. El bloque `<!-- iswc:precarga -->` de cada HTML (import map, `modulepreload`, hojas base, loader y registrador) lo escribe el conversor. El registrador no lleva los cierres: van compactos en `<prefijo>Loader.deps.json` y se piden con la primera interacción (`configure({ deps })`).

**Consecuencias:** las apps publican `.min.mjs` + `_chunks/` (sus tests importan `dist/cdn/<ruta>.min.mjs`; el registrador es `<prefijo>Loader.min.mjs`); `src/vendor/iswc-base/build/` desaparece de las apps y `vendor-iswc-tools.mjs` ya no copia build. `dist/cdn/build/*.ts` se publica con imports relativos `.ts` (Deno no aplica `sloppy-imports` a remotos) y `alias.ts`/`css-virtual.ts` no calculan su carpeta si corren por https. Una app no puede construir contra un SHA que no tenga `construir-app.ts` publicado: re-pinear primero. Avatar (portada, HTTP/2 local, Edge headless, 5 pares alternados, mínimo · mediana): `data-app-ready` en frío 1 386 · 1 731 → 1 299 · 1 634 ms, en caliente 605 · 630 → 341 · 434 ms; peticiones 210 → 195 (caliente 171 → 158); JS 107 → 93; KB transferidos 1 709 → 1 709; HTML 17,4 → 16,6 KB; heap 14,7 → 11,1 MB; 0 duplicados (tabla en `agents/specs/cdn.md` §Conversor). Guardián `agents/tests/governance/cdn/construir-app.test.ts`.

## ADR aplanado de core, 2026-11-05

**Contexto:** `src/core` tenía 43 módulos (17 de menos de 100 líneas) y cada uno era una entrada pública `core/<x>.min.mjs`. Los componentes importaban 4–6 de ellos para lo mismo (molde, atributos, DOM); los utils de `diagrams`, `isp` y `data` se ramificaban hasta 6 niveles y los nombres se pisaban en `dist/cdn/<cat>/` (los utils se aplanan ahí). Antes de fusionar se depuró el código muerto (F9a: 442 imports en desuso, 1 331 exports despublicados, 251 símbolos y 52 archivos borrados; guardián `gobernanza/sin-codigo-muerto`).

**Decisión:** Aplanar, no ramificar. `src/core` queda en 24 archivos por dominio: `iswc-element` (+ `element`, `base-sheets`), `attrs` (+ `reflect`, `intent`, `tone`, `button-shape`, `media-shape`), `dom` (+ `dom-utils`, `misc-utils`, `theme-scope`), `position` (+ `popup-dismiss`), `color` (+ `tk-hue`, `tk-color`), `tk-text` (+ `tk-icon-inline`, `tk-rich-text`), `code` (+ `code-text`, `code-diff`, `code-langs`, `highlight-code`), `prefs` (+ `scroll-memory`), `app-init` (+ `app-cfg`), y siguen `props-element`, `element-base`, `tk-inline-md` (registra `<iswc-icon>`: no viaja con `tk-text`), `svg-chart-engine`, `path-turtle`, `diagram-grid`, `tree-layout`, `icon-loader`, `code-highlight`, `iswc-storage`, `cdn-ref`, `form-associated`, `form-control-mixin`, `resolve-locale` (los tres últimos los absorbe F8) e `iswc-css-vacio`. `json-html` pasa a `isp/utils/isp-json.ts` y `spa-state` a `layout/utils/spa-state.ts`. Los utils de cada categoría van en un nivel con prefijo de familia (`diagram-*`, `tree-view-*`, `ag-grid/<familia>-*`, `spreadsheet/{fn,macro,ui}-*`); schemas 1:1 con su `.ts`. Todo con `agents/scripts/codemods/aplanar.mjs` y un mapa versionado por lote (`agents/scripts/codemods/aplanar-<fase>.json`). Una fusión que haga cargar a un importador código o efectos que no usa (un tag registrado, un ciclo de clases) se descarta y queda anotada en su mapa.

**Consecuencias (breaking):** desaparecen las rutas públicas `core/<x>.min.mjs` de los módulos fundidos (`element`, `base-sheets`, `reflect`, `intent`, `tone`, `button-shape`, `media-shape`, `dom-utils`, `misc-utils`, `theme-scope`, `popup-dismiss`, `tk-hue`, `tk-color`, `tk-icon-inline`, `tk-rich-text`, `code-text`, `code-diff`, `code-langs`, `highlight-code`, `scroll-memory`, `app-cfg`, `json-html`, `spa-state`) y las de los utils renombrados. No hay alias de compatibilidad (sin reexports ni barriles): un pin por SHA anterior sigue funcionando; quien re-pinee e importe un módulo suelto cambia la ruta (tabla en `agents/specs/cdn.md` §Aplanado de core). Se conservan `core/loader`, `core/app-init`, `is-base`, `palettes`, `core/iswc-element`, `core/props-element`, `core/attrs`, `core/iswc-storage` y `core/cdn-ref`. Cierres medidos (archivos · bytes): `button` 11 · 36 093 → 7 · 36 237, `input` 16 · 62 465 → 11 · 63 062, `flowchart` 53 · 671 965 → 38 · 685 415, shell de Avatar 68 · 367 228 → 58 · 370 449; chunks 344 → 313.

## ADR índice de md y cabeceras de contexto (F9b), 2026-11-10

**Contexto:** el repo tenía 1 900 fuentes y más de 300 md repartidos por carpetas, sin un mapa: un agente queickers tenía que saber de memoria dónde estaba la ficha de un componente o las reglas de un dominio. Además, la marca del kit («ISWC») estaba escrita de seis maneras y los JSON publicados iban con sangría (2,4 MB de fichas que el navegador pagaba en cada petición).

**Decisión:** tres cosas, cada una con su generador y su guardián:
- **`INDICE.md` generado** (`agents/scripts/quality/index-md.mjs`, `deno task indice`, regenerado por el build): recorre los md versionados, los agrupa por dominio en un orden fijo y escribe una fila por documento (título, ruta enlazada y URL raw). Es idempotente. La jerarquía para un agente es `AGENTS.md` (~150 líneas) → `INDICE.md` → `agents/specs/constitution.md` → skill principal → md del dominio.
- **Cabecera `@contexto`** (`agents/scripts/codemods/context-header.mjs`): cada fuente del kit lleva `// @contexto INDICE.md · <md del dominio>`, detrás del shebang, del `@vendor` y del `@doc`. Las 1 474 fuentes del kit la llevan; el alcance excluye `demos/` y `dist/`.
- **Md de dominio**: 13 README nuevos (los dominios que no tenían uno) y 16 README de categoría de componentes, con la lista de componentes **generada** desde el manifest entre las marcas `<!-- generado:componentes -->`.
- **JSON minificados**: lo que se publica va minificado (`src/cdn/build/json.ts`), lo que se edita queda legible. La URL de un md es `raw.githubusercontent.com`, nunca `blob/main`.

**Consecuencias:** la URL de un md cambia de forma (`blob/main` → raw), pero el contenido no: 283 enlaces actualizados. El índice es un archivo generado: no se edita a mano (el build lo pisa) y su guardián comprueba que ningún md quede fuera, que ningún enlace esté roto y que regenerarlo no cambie nada. La cabecera es un comentario: no pesa en el bundle, pero obliga al codemod a respetar los finales de línea del archivo (34 archivos usan CRLF).

## ADR molde reactivo propio (F8), 2026-11-07

**Contexto:** el molde `IswcElement` daba shadow, hojas adoptadas y upgrade de propiedades, pero cada componente reflejaba sus atributos a mano (469 setters en 77 archivos), repintaba todo en cada cambio (`#update()` imperativo), repetía la validez de formulario sobre cinco helpers sueltos (`core/form-associated`, 21 usuarios; `core/form-control-mixin` sin usuarios), escribía textos fijos en español (78 archivos) y cada overlay tenía su propia trampa de foco y su Escape. Se quería **paridad con Web Awesome** (`@property`/`@state`/`@watch`, `render()` reactivo, control form-associated con `user-invalid`, `LocalizeController`, pila de descartables, eventos tipados) **sin Lit ni Web Awesome como dependencia**, con cero dependencias de runtime y la API pública de los componentes intacta. Diseño, prototipos y cifras en [[paridad-webawesome|paridad-webawesome.md]] (HOW-0…HOW-13).

**Decisión:** core propio sobre el molde, decisiones D1–D8 de HOW-11/HOW-12:
- **D1** `render()` con **`html` etiquetado** (diff por parte: hijo, atributo, `?bool`, `.prop`, `@evento`; `repetir()` con clave; `svg`) en lugar de `template` + `vincular()`: es la única variante con listas y estructura condicional; +730 B br en el core. Vive en `core/plantilla.ts`, que se registra como pintor al importarse (quien no pinta con `render()` no la carga).
- **D2** repintado **agrupado por microtarea** (1 000 escrituras en un tick = 1 pintado), con **primer pintado síncrono** en `connectedCallback`; `actualizarAhora()`/`actualizacionCompleta`; `value`/`validity` se actualizan en el setter.
- **D3** diccionarios que no son `es` en `src/core/i18n/<lang>.ts`, pedidos con `import()` al resolverse; el `es` base va incrustado en `core/localize.ts` y cada componente registra sus términos propios junto a su código (`registrarTerminos('es', …)`).
- **D4** se borra `core/element-base` (0 usuarios).
- **D5** tope «unión base de componentes ≤ 14 500 B br» en `agents/tests/navegador/carga.test.ts`; por criterio del dueño, además, los cierres de `iswc-button` e `iswc-input` no pesan más que antes de F8 (topes 9 108 y 14 971 B br).
- **D6** `axe-core` solo como dependencia de desarrollo (`tests/navegador/a11y-axe.test.ts`), más el guardián estático `agents/tests/governance/components/a11y-patterns.test.ts`.
- **D7** `lang`/`dir` se heredan también de los ancestros (cruzando shadows), a diferencia de Web Awesome.
- **D8** los P2 (ranuras reactivas, `reemitir`, opciones de popup, `animar`, anunciador, autoloader por `MutationObserver`, `html-custom-data`/`web-types`) van a F8b.

Piezas: `IswcReactive` (`@prop`/`@state`/`@watch` sobre `Symbol.metadata`, `estado()`, `t()`), `IswcFormControl` (absorbe `form-associated` y `form-control-mixin`), `localize` (absorbe `resolve-locale`), sección «capas» de `core/position.ts` (`abrirCapaModal`/`cerrarCapaModal`, `createPopupDismiss` apilado), eventos tipados de cero bytes (`export type XEventos` + `declare static events`, sonda `agents/scripts/sondas/events.ts`). La forma canónica de un componente queda en [[componentes|componentes.md]] S-K2.

**Consecuencias:** medido tras build (7-nov-2026): unión base 14 366 B br (antes 10 044; tope 14 500), cierre de `iswc-button` 8 790 (antes 9 108), de `iswc-input` 13 181 (antes 14 971); `src/core` sigue en 24 `.ts`. Para cumplir el tope, la plantilla salió de `iswc-reactive` a `core/plantilla.ts`, `iswc-button` quedó en el molde `IswcElement` con sus `internals` y pide `core/localize` por `import()` solo fuera del español, y las ranuras reactivas y el chrome común de `IswcFormControl` pasaron a F8b. **Breaking al re-pinear:** `core/element-base`, `core/form-associated`, `core/form-control-mixin` y `core/resolve-locale` ya no existen, ni los decoradores `@attrBool`/`@attrStr`/`@attrEnum`/`@attrNum` de `core/attrs` (tabla de reemplazos en [[transversales/iswc-full/base/is-webcomponents/agents/specs/cdn|cdn.md]] §Molde reactivo); un pin por SHA anterior sigue igual. Cambios de comportamiento admitidos con la API pública igual: `aria-invalid` solo tras interactuar, `aria-required` nuevo, `setCustomValidity` persiste hasta limpiarlo, Escape cierra solo la capa de arriba. Setters a mano 469 → 338 con el codemod `agents/scripts/codemods/reactivo.mjs`; el resto migra por lotes con trinquetes que solo bajan. Guardianes: `agents/tests/governance/components/reactive.test.ts`, `agents/tests/governance/structure/events.test.ts`, `agents/tests/governance/components/a11y-patterns.test.ts`, `agents/tests/governance/components/iswc-element-template.test.ts`, `agents/tests/navegador/core-f8.test.ts`, `tests/navegador/textos-f8.test.ts`, `tests/navegador/overlays-f8.test.ts`, `tests/navegador/a11y-axe.test.ts`, `agents/tests/navegador/carga.test.ts`.
