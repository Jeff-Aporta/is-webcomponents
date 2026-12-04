---
title: AGENTS.md — Cerebro de agentes para ISWC
tags: [iswc-base, raiz]
aliases: [AGENTS, agents]
---

# AGENTS.md — Cerebro de agentes para ISWC

> **Norma única:** [ESTANDAR — ecosistema VPS](https://github.com/Jeff-Aporta/dev-vps/blob/main/ESTANDAR.md). Gana sobre este archivo si hay conflicto.
>
> **Lee este archivo ANTES de tocar nada.** Resume lo que ya descubrimos a base
> de errores. Si haces algo que esta en "Errores a NO repetir" y lo rompes de
> nuevo, te vas a ganar un commit revertido.
>
> **Despues:** [[transversales/iswc-base/INDICE|INDICE.md]] es el mapa de todos los documentos del kit
> (generado). Cada fuente lleva en su cabecera las dos rutas que hay que leer
> antes de editarla: `// @contexto INDICE.md · <md del dominio>`.

## 1. Que es este repo

Galeria de Web Components vanilla de ISWC (`iswc-*`), sin frameworks, con Shadow
DOM, empaquetada con esbuild y servida por CDN jsDelivr.

- Demo: <https://jeff-aporta.github.io/is-webcomponents/>
- Repo: `Jeff-Aporta/is-webcomponents`; el nombre del kit es `iswc-base` en prosa, rutas y carpetas.
- Las fuentes viven en `src/`; los contratos, en `agents/specs/`; el diario, en `agents/specs/lessons.md`.

### 1.1 El ecosistema (LIB y APP)

Este repo es una **LIB** (`iswc-base`). Alrededor hay mas LIBs y hay APPs, con folderizacion distinta:

| Tipo | Proyectos | Distribucion |
|---|---|---|
| LIB | `iswc-base` (este), `iswc-diagrams` y los repos de dominio que salgan de aqui | **loader plugin** (`iswcLoader.loadPlugin`) |
| APP | `crm`, `muestralo` | **loader plugin** (las apps base tambien) |

- El mapa de TODO (componentes con su `.md` y la skill que los cubre, libs, apps y sus demos) esta en
  `INDICE.md`; su fuente unica es `scripts/ecosistema.json`.
- Se reusa al maximo: un componente que ya se distribuye en otra lib o app **no** se reimplementa.
- Las demos son las estandarizadas (`iswc-doc-demo` + `montarGaleria` con el manifiesto de la app).
- Las reglas: `agents/specs/ecosistema/spec.md`.

## 2. Mapa de documentos (lee el que corresponda a lo que tocas)

| Documento | Que responde |
|---|---|
| [[constitution|agents/specs/constitution.md]] | Los invariantes: lo que no se negocia |
| [[constraints|agents/specs/constraints.md]] | Lo prohibido, con su guardian |
| [[lessons|agents/specs/lessons.md]] | El diario: que paso, que se rompio y con que fix |
| [[transversales/iswc-base/agents/specs/repo/spec|agents/specs/repo/spec.md]] | Estructura, comandos, convenciones y bases compartidas |
| [[testing|agents/specs/testing.md]] | Que hace verde el gate y como se escribe un guardian |
| [[iconos|agents/specs/iconos.md]] | Como se resuelven los iconos |
| [[componentes|agents/specs/componentes.md]] | La forma de un `iswc-*` |
| [[transversales/iswc-base/agents/specs/cdn|agents/specs/cdn.md]] | Como se publica por CDN |
| [[transversales/iswc-base/agents/specs/ecosistema/spec|agents/specs/ecosistema/spec.md]] | El ecosistema: LIBs y APPs, loader plugin, demos y que md cubre cada skill |
| [[transversales/iswc-base/agents/specs/README|agents/specs/README.md]] | El indice de specs |
| [[transversales/iswc-base/agents/skills/iswc-base/SKILL|agents/skills/iswc-base/SKILL.md]] | La skill principal: consumo del kit |
| [[transversales/iswc-base/agents/skills/build-component/SKILL|agents/skills/build-component/SKILL.md]] | Construir y documentar un componente |
| [[transversales/iswc-base/agents/skills/iswc-foundation/SKILL|agents/skills/iswc-foundation/SKILL.md]] | El estandar de las apps |
| [[transversales/iswc-base/agents/runbooks/README|agents/runbooks/README.md]] | Encargos repetibles ya resueltos (el gate en verde) |

## 3. Las reglas que no se rompen

### 3.1 Donde vive cada cosa

- Fuente en `src/`. En la raiz **no** se recrean `components/`, `styles/`, `previews/` ni `skills/`.
- `src/manifest.ts` es el inventario de tags: un tag nuevo entra ahi y en `src/previews/`.
- Un componente son 4 archivos: `.ts`, `.scss`, `.md` y `.json` (`iswc-preview/v1`).
- `dist/cdn/` se genera: no se edita a mano.
- Un dominio nuevo de docs va en `agents/specs/<dominio>/spec.md` y entra en el mapa de `agents/specs/README.md`.

### 3.2 Estilo

- Tokens `--iswc-*`; nunca `--pg-*` (legacy) ni hex literales.
- `data-theme="light|dark"` + `data-palette="..."`; `palettes.scss` se genera.
- SCSS: usa los mixins del kit (`@use 'kit' as *;`) antes de escribir CSS a mano; el guardian `scss-simple` lo vigila.
- Em, no px ni rem, en `src/components/**`.
- Iconos: `<iswc-icon icon="mdi:home">`; nunca `<iconify-icon>` en light DOM.
- Tipografia y tamano: `size="sm|md|lg"`; `pgSize` es deuda.

### 3.3 Comportamiento

- Un componente es reactivo: `@prop`/`@state`/`@watch` + `render()`; textos por `t()`; eventos tipados.
- Bases: `IswcFormControl` (form-control), `ModalBase` (modal), `IswcReactive` (el resto). Ver `agents/specs/repo/spec.md` R5.
- Nada de HTML suelto fuera de un shadow.
- Sin `any` nuevo ni `@ts-ignore`: el typecheck no puede subir del baseline (`deno.json`).

### 3.4 Antes de cerrar

- `deno task build` -> `deno task bundle` -> `deno task test:all` (typecheck + test + audit) en verde.
- `deno task test -- --solo=<id>` para filtrar; el cooldown es obligatorio (no se salta con `--sin-cooldown`).
- Un cambio de comportamiento entra con su spec y su guardian (`agents/specs/testing.md` S-T3).
- Un cambio de SCSS se mide: `deno task css:equivalente` (0 archivos distintos).
- `deno task indice` regenera `INDICE.md`; las cabeceras `@contexto` van al dia.
- `deno task skills:ecosistema` escribe en cada `SKILL.md` los md que cubre; `deno task verificar:ecosistema` comprueba que el mapa (`scripts/ecosistema.json`) sigue siendo cierto.

### 3.5 Git y shell

- Conventional commits en espanol, un tema por commit.
- **Nunca** `git add -A` ni `git add .`: adds por rutas (`git -c core.safecrlf=false add <rutas>`).
- `dist/` se commitea en un commit aparte del codigo.
- En PowerShell: `&&` no existe, `wc -l` no existe y `<`/`>` rompen los mensajes de commit (usa `git commit -F archivo.txt`).
- No edites texto con `Get-Content`/`Set-Content` (corrompe UTF-8): usa las herramientas de fichero o un script de Node/Deno.
- No hagas push sin que lo pida el owner, y nunca desde una carpeta de trabajo que no sea el repo.

## 4. Errores a NO repetir

La bitacora completa esta en [[lessons|agents/specs/lessons.md]]. Los que mas caro salen:

| Error | Fix |
|---|---|
| Un preview que apunta a un `.ts` crudo (404 silencioso, pagina en blanco) | El build compila el TS: no apuntes a fuentes sin compilar |
| `git add -A` con 13k ficheros de iconos | Ninguna coleccion completa en el repo |
| `<base href>` rompiendo los iconos locales | `rootFromBaseURI()` (el `pathname`, no el `baseURI`) |
| Un `git commit -m` con `<` en el mensaje | `git commit -F archivo.txt` |
| Un `.scss` reescrito a mano con distinto CSS | `deno task css:equivalente` antes de darlo por bueno |

## 5. Checklist de entrega

- [ ] Spec y guardian si el cambio es de comportamiento.
- [ ] `deno task build` + `deno task bundle` + `deno task test:all` en verde (cooldown respetado).
- [ ] `deno task css:equivalente` si tocaste SCSS.
- [ ] Cabeceras `@contexto` al dia y `INDICE.md` regenerado.
- [ ] Informes y commits en espanol, sin CJK.
- [ ] Commit con el tema del cambio y `dist/` en su propio commit.

## 6. Índice maestro

Este bloque lo genera `herramientas/migrar-agents.mjs` (patrón `agents/`): son **TODOS** los `.md` del repo, cada uno con
su enlace y una línea de para qué sirve. Cero huérfanos (lo vigila `migrar-agents.mjs --verificar-indice`).

<!-- INICIO ÍNDICE GENERADO POR migrar-agents.mjs -->
## Runbooks

- [README](agents/runbooks/README.md) — runbooks — tareas aprendidas de este repo
- [crear-lib-iswc](agents/runbooks/crear-lib-iswc.md) — Runbook para crear una LIB (plugin) ISWC con create-iswc-lib, moverle dominios del núcleo con migrar-a-plugin y calibrar con comparar-estructura. A prueba de Nemotron: pasos numerados, un comando por acción, verificación y qué hacer si falla.
- [gate-verde-build-staging](agents/runbooks/gate-verde-build-staging.md) — Dejar el gate de iswc-base en verde cuando el build se cae con «Could not resolve .tmp-scss/src/<hoja>.css» (el staging de SCSS a medias), cuando «build-scss: FAIL» aparece sin motivo, o cuando las pruebas salen en rojo con «attempt to write a readonly database» (el DENO_DIR no es escribible).
- [gate-verde-fixtures-aislados](agents/runbooks/gate-verde-fixtures-aislados.md) — Dejar el gate de iswc-base (o de una app ISWC) en verde cuando las pruebas de fixture se pisan entre sí (ENOTEMPTY, ENOENT, Unexpected end of JSON input), cuando el localStorage falso no sustituye el real en Deno (fallos intermitentes de lectura) o cuando npm pack falla con EACCES en la caché.
- [gate-verde-iswc-base](agents/runbooks/gate-verde-iswc-base.md) — Dejar el gate de iswc-base en verde cuando W54 marca type/interface top-level en src/, cuando la plantilla del kit no arma la demo compartida (W-DEMO-01/02), cuando W-HERM-01 encuentra una ruta local en lo versionado y cuando el cooldown esconde un rojo.
- [gate-verde-tras-avance-del-autor](agents/runbooks/gate-verde-tras-avance-del-autor.md) — Dejar el gate de iswc-base (o de una app ISWC) en verde cuando el repo AVANZÓ mientras la sesión estaba abierta (el autor commiteó), cuando el reporte de rojos que te pasaron está obsoleto, cuando un md nuevo rompe la hermeticidad por nombrar carpetas locales o cuando no está indexado, o cuando un repo hermano (plugin) hay que entregar por parche.
- [indices-ecosistema-iswc](agents/runbooks/indices-ecosistema-iswc.md) — Runbook para poner al dia los indices de un repo ISWC (INDICE.md, el bloque «Los md que cubre» de cada SKILL.md y el indice de agents/skills/README.md): componentes con su md y su skill, libs y apps con sus md y demos, todo desde una sola fuente (scripts/ecosistema.json). A prueba de Nemotron: pasos numerados, un comando por accion, verificacion y que hacer si falla.
- [modulo-compartido-deno-utils](agents/runbooks/modulo-compartido-deno-utils.md) — Usar el MODULO COMPARTIDO del repo publico Jeff-Aporta/deno-utils en vez de una copia propia (el reintento con espera creciente y Retry-After, la escritura atomica): vendorizar el modulo con su PIN por SHA, cambiar el codigo para que lo use, borrar la copia y dejar el pin registrado. Usar cuando el repo tenga una copia de algo que ya vive en deno-utils, cuando haya que subir el pin, o cuando el typecheck estricto no resuelva el modulo.
- [preparar-nucleo-para-plugins](agents/runbooks/preparar-nucleo-para-plugins.md) — Preparar iswc-base para repartirse en plugins (protocolo 17): que el núcleo deje de importar los dominios que se van, que los pida por tag (static deps) y que el loader sepa de qué plugin sale cada tag (registro del kit).

## Especificaciones

- [README](agents/specs/README.md) — Specs ISWC (SDD)
- [adr](agents/specs/adr.md) — ADR — decisiones cerradas
- [spec](agents/specs/app-shell/spec.md) — Spec — Armazón de aplicación (app-shell)
- [cdn](agents/specs/cdn.md) — Spec — CDN y build
- [README](agents/specs/commons/auditoria/README.md) — Auditoría recíproca — sistema feedback
- [plantilla-feedback](agents/specs/commons/auditoria/plantilla-feedback.md) — Feedback — corrida <runid> (<proyecto>)
- [componentes](agents/specs/componentes.md) — Spec — Componentes is-
- [constitution](agents/specs/constitution.md) — Constitution — ISWC
- [constraints](agents/specs/constraints.md) — Constraints — ISWC
- [spec](agents/specs/diagramas/spec.md) — Spec — diagramas
- [documentacion](agents/specs/documentacion.md) — Spec — Documentación para agentes
- [spec](agents/specs/ecosistema/spec.md) — Spec — el ecosistema ISWC
- [flujo-sdd](agents/specs/flujo-sdd.md) — Flujo SDD — ISWC
- [e2e](agents/specs/galeria/e2e.md) — E2E de la galería (Stagehand + MiniMax) — spec consolidada
- [preview-cdn](agents/specs/galeria/preview-cdn.md) — Preview por CDN — contrato de consumo externo (apps ISWC)
- [spec](agents/specs/galeria/spec.md) — Spec — Galería y previews
- [checkpoint-actual](agents/specs/health/wip-history/checkpoint-actual.md) — Checkpoint actual — types-strong-2026
- [checkpoint-tanda01](agents/specs/health/wip-history/checkpoint-tanda01.md) — Checkpoint Tanda 1 — In-progress surgical
- [checkpoint-tanda02](agents/specs/health/wip-history/checkpoint-tanda02.md) — Checkpoint Tanda 2 — diagrams/spec/
- [checkpoint-tanda03](agents/specs/health/wip-history/checkpoint-tanda03.md) — Checkpoint Tanda 3 — diagrams/impl/ + lightbox
- [checkpoint-tanda04](agents/specs/health/wip-history/checkpoint-tanda04.md) — Checkpoint Tanda 4 — data-grid family
- [checkpoint-tanda05](agents/specs/health/wip-history/checkpoint-tanda05.md) — Checkpoint Tanda 5 — tree-view + helpers
- [checkpoint-tanda06](agents/specs/health/wip-history/checkpoint-tanda06.md) — Checkpoint Tanda 6 — layout + catalog + code
- [checkpoint-tanda07](agents/specs/health/wip-history/checkpoint-tanda07.md) — Checkpoint Tanda 7 — forms
- [checkpoint-tanda08](agents/specs/health/wip-history/checkpoint-tanda08.md) — Checkpoint Tanda 8 — navigation + media
- [checkpoint-tanda09](agents/specs/health/wip-history/checkpoint-tanda09.md) — Checkpoint Tanda 9 — pages + utils + shared
- [checkpoint-tanda10](agents/specs/health/wip-history/checkpoint-tanda10.md) — Checkpoint Tanda 10 — Sweep final + cierre residual
- [continuacion-types-strong-2026](agents/specs/health/wip-history/continuacion-types-strong-2026.md) — 🔄 HANDOFF — Continuación de types-strong-2026 + Lab de testing
- [editors-handoff-summary](agents/specs/health/wip-history/editors-handoff-summary.md) — iswc-editors handoff — Resumen ejecutivo
- [file-locks-editors](agents/specs/health/wip-history/file-locks-editors.md) — File locks — iswc-editors
- [file-locks](agents/specs/health/wip-history/file-locks.md) — File locks — types-strong-2026
- [plan-activo](agents/specs/health/wip-history/plan-activo.md) — Plan activo — types-strong-2026
- [tour-deploy-spec](agents/specs/health/wip-history/tour-deploy-spec.md) — tour-deploy — Spec del tour pre-push + post-push
- [spec](agents/specs/herramientas/spec.md) — Spec — herramientas online y pines
- [iconos](agents/specs/iconos.md) — Spec — Iconos
- [iswc-refactor-f6](agents/specs/iswc-refactor-f6.md) — Reporte F6 — Refactor ISWC iswc-base (2026-09-08)
- [iswc-refactor-plan](agents/specs/iswc-refactor-plan.md) — Plan de refactor ISWC — iswc-base (2026-09-08)
- [lessons](agents/specs/lessons.md) — Lessons — catálogo de errores
- [paridad-webawesome](agents/specs/paridad-webawesome.md) — Paridad con Web Awesome — F8 «nada que envidiarle» (2026-11-06)
- [spec.template](agents/specs/plantillas/spec.template.md) — Copiar a `agents/specs/<dominio>/spec.md`. Plantilla canónica de este repo.
- [tasks.template](agents/specs/plantillas/tasks.template.md) — Vive en `docs/superpowers/plans/AAAA-MM-DD-<tema>.md` mientras la feature está abierta.
- [spec](agents/specs/repo/spec.md) — Spec — El repo y cómo se trabaja en él
- [testing](agents/specs/testing.md) — Spec — Testing y gate
- [spec](agents/specs/typescript/spec.md) — Spec — TypeScript
- [tasks](agents/specs/typescript/tasks.md) — Tareas — TypeScript
- [spec](agents/specs/urls-cortas/spec.md) — Spec — Enlaces cortos (#u-<código>)

## Skills

- [README](agents/skills/README.md) — skills — las skills del kit
- [SKILL](agents/skills/build-component/SKILL.md) — Cómo construir un componente nuevo del kit iswc-* desde cero: anatomía obligatoria de su .md, molde reactivo (IswcReactive / IswcFormControl con @prop, @state, @watch y render() con html), textos por t(), eventos tipados, CSS custom states con this.estado(), CSS parts y slots semánticos, overlays por la pila de capas, uso exclusivo de tokens --iswc-*, accesibilidad (aria + teclado + foco), tests y los cuatro archivos obligatorios: .ts, .scss, .md y .json iswc-preview/v1. Usar cuando se vaya a crear un iswc-* nuevo, refactorizar uno existente para que cumpla el contrato, o revisar un PR que añade/renombra un componente del kit.
- [accessibility](agents/skills/build-component/references/accessibility.md) — Accesibilidad
- [anatomy-section](agents/skills/build-component/references/anatomy-section.md) — <iswc-foo>
- [code-blocks](agents/skills/build-component/references/code-blocks.md) — Bloques de código en las fichas ISWC
- [css-tokens](agents/skills/build-component/references/css-tokens.md) — CSS tokens
- [custom-states](agents/skills/build-component/references/custom-states.md) — Custom states en las fichas ISWC
- [lifecycle](agents/skills/build-component/references/lifecycle.md) — Lifecycle
- [parts-slots](agents/skills/build-component/references/parts-slots.md) — Parts & Slots
- [props-events](agents/skills/build-component/references/props-events.md) — Props & Events
- [states](agents/skills/build-component/references/states.md) — States
- [visual-style](agents/skills/build-component/references/visual-style.md) — Estilo visual y consistencia en las fichas ISWC
- [SKILL](agents/skills/document-component/SKILL.md) — Alias. Esta skill se absorbió en `build-component` (sección «11. Documentar el componente»): no se mantiene aquí. Usar `build-component` para construir y documentar un componente del kit.
- [SKILL](agents/skills/is-cdn-install/SKILL.md) — Instala y consume el kit ISWC solo por CDN (jsDelivr / GitHub Pages), sin npm ni npx. Cubre bootstrap (is-base + palettes + .min.js), espejos, pin por SHA, boot con fallback, y lectura de docs vía iswc-cdn-snippet. Usar cuando el usuario pida instalar is-*, enlaces CDN, loader.min.mjs, L.load, mirrors, o copiar el panel Consumo por CDN.
- [reference](agents/skills/is-cdn-install/reference.md) — is-cdn-install — referencia de espejos
- [PROMPT](agents/skills/iswc-base/PROMPT.md) — ISWC (Instrucciones para LLM)
- [SKILL](agents/skills/iswc-base/SKILL.md) — Obliga a reusar el kit iswc-* (Jeff-Aporta/is-webcomponents) al fundar o extender apps de web components sin framework. Usar cuando hay CDN loader.min.mjs / is-base / palettes, tags iswc-button iswc-dialog iswc-data-grid iswc-chart iswc-icon, APIs IswcUi / md-hydrate / response-cache, apps tipo frontend-webcomponents / tk-*, migraciones desde React/MUI/Svelte, o cuando se pueda reinventar UI del catálogo.
- [catalog](agents/skills/iswc-base/catalog.md) — Fuente viva: regenerar con `node scripts/sondas/sync-skill-catalog.mjs`.
- [inventario](agents/skills/iswc-base/inventario.md) — Inventario de componentes ISWC
- [reference](agents/skills/iswc-base/reference.md) — Intención → componente is-
- [build](agents/skills/iswc-base/tools/build.md) — /iswc-base:build
- [local](agents/skills/iswc-base/tools/local.md) — /iswc-base:local
- [migrate](agents/skills/iswc-base/tools/migrate.md) — /iswc-base:migrate
- [runtime](agents/skills/iswc-base/tools/runtime.md) — /iswc-base:runtime — APIs sin custom element
- [SKILL](agents/skills/iswc-crm-foundation/SKILL.md) — Como ADAPTAR el CRM (api-crm + front-crm sobre DER) a cada TIPO DE EMPRESA (tenant): catalogo de tipos de tiquete, campos, flujos, textos, paleta, modulos visibles y seed. Usar al montar el CRM en una empresa nueva (restaurante, hotel, clinica, tienda), al cambiar lo particular de una empresa ya montada, al dar soporte particular (\"esta empresa no usa tal cosa\", \"necesita estos estados\") y al decidir si un cambio vive en la capa de la empresa o sube al nucleo del producto. No es la skill del estandar de apps (esa es iswc-foundation) ni la del catalogo de componentes del kit (esa es iswc-base).
- [01-modelo-tenant](agents/skills/iswc-crm-foundation/references/01-modelo-tenant.md) — 01 — El modelo de empresa (tenant)
- [02-catalogo-y-flujos](agents/skills/iswc-crm-foundation/references/02-catalogo-y-flujos.md) — 02 — Catalogo de tipos de tiquete, campos y flujos
- [03-ui-textos-paleta-modulos](agents/skills/iswc-crm-foundation/references/03-ui-textos-paleta-modulos.md) — 03 — Textos, paleta, marca y modulos visibles
- [04-verticales](agents/skills/iswc-crm-foundation/references/04-verticales.md) — 04 — Un ejemplo completo por vertical
- [05-consumo-como-plugin](agents/skills/iswc-crm-foundation/references/05-consumo-como-plugin.md) — 05 — Consumir el CRM como plugin del kit
- [06-onboarding-checklist](agents/skills/iswc-crm-foundation/references/06-onboarding-checklist.md) — 06 — Lista de verificacion de un onboarding
- [SKILL](agents/skills/iswc-diagramas-enriquecidos/SKILL.md) — Convenciones para dibujar diagramas enriquecidos con el kit ISWC (rutas ilustradas de endpoints: flujo con carriles + clases + tablas del DER + componentes; y sus vistas restringidas de secuencia, DER y componentes). Usar al crear o modificar el editable JSON de un diagrama de un proyecto (ISS, ISW…), al agregar una ruta/EP a la documentación, al conectar un paso con una tabla, una clase o un sistema externo, o al revisar que un diagrama siga las convenciones homogéneas.
- [SKILL](agents/skills/iswc-foundation/SKILL.md) — Estándar de creación y mantenimiento de APPS sobre el kit iswc-base (el «create-react-app» de ISWC, vanilla + web components + Deno). Usar al crear una app nueva (create-iswc-app), al añadir componentes, vistas o demos a una app ISWC, al escribir sus specs y pruebas WHAT, al actualizar pines o vendor del kit, al configurar build, gate de pruebas (Stagehand) o sync a entregable, o al alinear una app existente (ISW…) con el estándar. Todas las apps ISWC deben ser homogéneas: misma estructura, mismas tareas, mismas reglas.
- [TRIAJE-REFACTOR](agents/skills/iswc-foundation/TRIAJE-REFACTOR.md) — Triaje de refactor — el paso 0 del agente que arregla tests rojos
- [01-estructura](agents/skills/iswc-foundation/references/01-estructura.md) — 01 — Estructura de una app ISWC
- [02-deno-y-build](agents/skills/iswc-foundation/references/02-deno-y-build.md) — 02 — Deno, tareas y build
- [03-registro-y-carga](agents/skills/iswc-foundation/references/03-registro-y-carga.md) — 03 — Registro y carga de componentes
- [04-estilos](agents/skills/iswc-foundation/references/04-estilos.md) — 04 — Estilos SCSS
- [05-zod-y-tipos](agents/skills/iswc-foundation/references/05-zod-y-tipos.md) — 05 — Zod y tipos
- [06-pines-y-vendor](agents/skills/iswc-foundation/references/06-pines-y-vendor.md) — 06 — Pines y vendor del kit
- [07-pruebas-y-gate](agents/skills/iswc-foundation/references/07-pruebas-y-gate.md) — 07 — Pruebas, Stagehand y gate
- [08-sync-entregable](agents/skills/iswc-foundation/references/08-sync-entregable.md) — 08 — Sync a entregable (mirror → entregable)
- [09-alinear-app](agents/skills/iswc-foundation/references/09-alinear-app.md) — 09 — Alinear una app existente al estándar
- [10-iconos](agents/skills/iswc-foundation/references/10-iconos.md) — "10 — Íconos: localStorage, web publicada o API (sin mapa)"
- [11-stagehand](agents/skills/iswc-foundation/references/11-stagehand.md) — "11 — Stagehand compartido: proveedores LLM, generador con fallback y destino por protocolo"
- [12-jueces](agents/skills/iswc-foundation/references/12-jueces.md) — "Jueces de calidad: JEV y LLM (estándar entre apps)"
- [13-crear-app](agents/skills/iswc-foundation/references/13-crear-app.md) — 13 — create-iswc-app en detalle
- [14-herramientas-de-test](agents/skills/iswc-foundation/references/14-herramientas-de-test.md) — "14 — Herramientas de test: qué usar y cuándo (guía para agentes)"
- [15-spa-y-paginas-sueltas](agents/skills/iswc-foundation/references/15-spa-y-paginas-sueltas.md) — SPA, páginas sueltas, loader/plugin y deberes transversales de una app SaaS
- [16-patrones-de-producto](agents/skills/iswc-foundation/references/16-patrones-de-producto.md) — 16 — Patrones de producto (lo que el CRM enseño al kit)
- [17-demo-compartida](agents/skills/iswc-foundation/references/17-demo-compartida.md) — "17 — La demo de una app: el armazón compartido de iswc-base"
- [17-protocolo-plugins](agents/skills/iswc-foundation/references/17-protocolo-plugins.md) — Protocolo paso a paso para sacar un grupo de componentes de iswc-base a su propio repo-plugin (lib ISWC) y volver a consumirlo por el loader. Escrito para agentes de razonamiento bajo (Nemotron): sin decisiones de diseño, solo pasos y verificaciones.
- [18-crear-lib](agents/skills/iswc-foundation/references/18-crear-lib.md) — Cómo crear una LIB (plugin) ISWC con create-iswc-lib, cómo mover dominios del núcleo a esa LIB con migrar-a-plugin y cómo calibrar con comparar-estructura. Tabla app vs lib. Escrito para agentes que ejecutan comandos y verifican.
- [19-triggers-testall](agents/skills/iswc-foundation/references/19-triggers-testall.md) — 19 — Triggers del gate: `test:all --trigger` y el triaje de refactor
- [README](agents/skills/iswc-foundation/references/README.md) — Referencias de iswc-foundation
- [AGENTS](agents/skills/iswc-foundation/templates-lib/AGENTS.md) — Punto de entrada para cualquier agente. LIB (plugin) de web components sobre el kit **iswc-base**, creada con
- [CLAUDE](agents/skills/iswc-foundation/templates-lib/CLAUDE.md) — Contrato completo en `AGENTS.md`. Estándar común de las LIBs ISWC:
- [README](agents/skills/iswc-foundation/templates-lib/README.md) — Librería (plugin) de Web Components sobre el kit **iswc-base**, creada con `create-iswc-lib`
- [README](agents/skills/iswc-foundation/templates-lib/labs/README.md) — Los labs son experimentos que no forman parte del kit: miden, comprueban o enseñan algo puntual.
- [30-galeria-y-estilos](agents/skills/iswc-foundation/templates-lib/specs/foundation/30-galeria-y-estilos.md) — Alcance: la galería (la SPA de la demo) y los estilos propios de la LIB. Fuera: el comportamiento de cada
- [AGENTS](agents/skills/iswc-foundation/templates/AGENTS.md) — Punto de entrada para cualquier agente. App de web components sobre el kit **iswc-base**, creada con
- [CLAUDE](agents/skills/iswc-foundation/templates/CLAUDE.md) — Contrato completo en `AGENTS.md`. Estándar común de las apps ISWC:
- [README](agents/skills/iswc-foundation/templates/README.md) — App de web components (vanilla, sin framework) sobre el kit
- [FOUNDATION](agents/skills/iswc-foundation/templates/specs/FOUNDATION.md) — Prompt guía para lanzar agentes HOW «ciegos» que reconstruyan `src/` y `view/` SOLO a partir de
- [README](agents/skills/iswc-foundation/templates/specs/README.md) — Normativo**: `FOUNDATION.md`, `W2H.md` y `foundation/`.
- [W2H](agents/skills/iswc-foundation/templates/specs/W2H.md) — Pasos que sigue el agente que cambia __TITULO__ para dejar `specs/foundation/` al día, con foco en
- [especificar-what](agents/skills/iswc-foundation/templates/specs/especificar-what.md) — Cómo se escriben specs y pruebas en una app ISWC (estándar común). Úsala antes de escribir o cambiar una spec, una prueba o un comportamiento observable.
- [10-plataforma](agents/skills/iswc-foundation/templates/specs/foundation/10-plataforma.md) — Alcance: qué es __TITULO__, cómo arranca la página, las tareas de Deno, el build a `dist/cdn/` y los
- [20-componentes-y-vistas](agents/skills/iswc-foundation/templates/specs/foundation/20-componentes-y-vistas.md) — Alcance: cómo se define un componente `__PREFIJO__-*`, cómo se registra, cómo se define una vista
- [70-pruebas-gate-y-sync](agents/skills/iswc-foundation/templates/specs/foundation/70-pruebas-gate-y-sync.md) — Alcance: el sistema común de pruebas del kit, la batería `test:all` y el sync al entregable.
- [README](agents/skills/iswc-foundation/templates/specs/foundation/README.md) — Desde estas specs se reconstruye la app (`../FOUNDATION.md`); se mantienen con
- [_BRIEF](agents/skills/iswc-foundation/templates/specs/foundation/_BRIEF.md) — Objetivo: specs AUTOSUFICIENTES. Si `src/` y `view/` se borran, agentes HOW «ciegos» deben poder
- [README](agents/skills/iswc-foundation/templates/specs/iswc/README.md) — Copias sembradas por `create-iswc-app` desde el kit (`iswc-base/agents/skills/iswc-foundation`). Son el
- [actualizar-pin](agents/skills/iswc-foundation/templates/specs/iswc/actualizar-pin.md) — Subir el kit iswc-base a otro SHA en una app ISWC (pin congelado + vendor + gate). Úsala para alinear la app con la última versión del kit, periódicamente.
- [demo-componente](agents/skills/iswc-foundation/templates/specs/iswc/demo-componente.md) — Escribir el playground .json (iswc-preview/v1) y registrar un componente en la galería de la app. Úsala al crear un componente o al cambiar su API pública.
- [nueva-vista](agents/skills/iswc-foundation/templates/specs/iswc/nueva-vista.md) — Crear una vista view/<v>/ en una app ISWC (shell, página aislada, demo, utils y registro). Úsala cuando nace un dominio nuevo de la app.
- [nuevo-componente](agents/skills/iswc-foundation/templates/specs/iswc/nuevo-componente.md) — Crear un componente __PREFIJO__-* en una app iswc. Úsala cada vez que nace una pieza visible nueva o se migra una existente al estándar.
- [__PREFIJO__-app](agents/skills/iswc-foundation/templates/src/js/components/__PREFIJO__/__PREFIJO__-app.md) — Shell de __TITULO__. Úsalo una sola vez, en index.html; monta la barra y el shell de la vista activa.
- [README](agents/skills/iswc-foundation/templates/view/hola/README.md) — Vista autocontenida del estándar iswc-foundation. Reemplázala por la primera vista real de
- [__PREFIJO__-hola-mundo](agents/skills/iswc-foundation/templates/view/hola/components/__PREFIJO__-hola-mundo.md) — Título «Hola mundo». Referencia mínima de un componente del estándar iswc-foundation; úsalo como molde.
- [__PREFIJO__-hola](agents/skills/iswc-foundation/templates/view/hola/components/__PREFIJO__-hola.md) — Pantalla de bienvenida de __TITULO__ (shell de la vista `hola`). Úsala como referencia de un shell de vista hecho con piezas del kit, con un modal.
- [SKILL](agents/skills/iswc-migrar-plugin/SKILL.md) — Separar un grupo de componentes de iswc-base a su propio repo-plugin y volver a consumirlo por el loader, siguiendo el protocolo 17 al pie de la letra. Usar en cualquier encargo que diga «plugin», «separar», «mover componentes a», «iswc-datos» o «iswc-medios». Pasos fijos, sin decisiones de diseño.
- [SKILL](agents/skills/iswc-server-api-docs/SKILL.md) — Alias. Esta skill se absorbió en `iswc-server` (sección «La página de la API»): no se mantiene aquí. Usar `iswc-server` para el perfil `server` y su página `GET /api/docs`.
- [SKILL](agents/skills/iswc-server/SKILL.md) — Estándar transversal para proyectos SERVER que consumen el kit (ISS): vendor y pines, pruebas con cooldown, jueces, sync al entregable, Zod y la guía de herramientas de test. Nada de componentes, estilos, íconos ni build de front. Usar al alinear o mantener una API/backend que trae piezas del kit por vendor (perfil `server`).

## Herramientas y scripts

- [README](agents/scripts/README.md) — Las herramientas de los agentes del kit: escaneos, verificadores y pins, con --ayuda, salida JSON y códigos 0/1/2.

## Subproyectos

- [AUDIT-UI-UX-DATA-CHARTS-DIAGRAMS](.audit/AUDIT-UI-UX-DATA-CHARTS-DIAGRAMS.md) — Componentes auditados: 10 data + 13 charts + 16 diagrams = **39** elementos.
- [INDEX-archive](.audit/INDEX-archive.md) — Mapa de toda la documentación del repositorio. Punto de entrada único para agentes y humanos que quieren entender cómo funciona el kit.
- [README](.audit/README.md) — Las herramientas que revisan el repo y escriben el informe: que cada componente tenga su ficha,
- [anti-pattern-internal-vars](.audit/anti-pattern-internal-vars.md) — - **Phase:** I1 (zod migration, audit only)
- [auditoria-exhaustiva](.audit/auditoria-exhaustiva.md) — Fecha**: 2026-09-09
- [auditoria-final](.audit/auditoria-final.md) — - **Motor**: v1.0.0
- [css-parts-audit-iswc](.audit/css-parts-audit-iswc.md) — - **Generated:** 2026-10-03
- [demo-audit-charts](.audit/demo-audit-charts.md) — Audit de los demos en `demos/charts/<componente>/<componente>.html` y `demos/charts/<utility>/<utility>.html`, más el índice `demos/charts/index.html`. La categ
- [demo-audit-data-viz](.audit/demo-audit-data-viz.md) — Audit de los demos en `demos/data-viz/<Componente>/<componente>.html`. La categoría `data-viz` agrupa:
- [demo-audit-data](.audit/demo-audit-data.md) — Audit de los demos en `demos/data/<componente>/<componente>.html`. La categoría `data` agrupa:
- [demo-audit-diagrams](.audit/demo-audit-diagrams.md) — Audit de los demos en `demos/diagramas/<componente>/<componente>.html` (la carpeta física se llama `diagramas`, en español; la categoría lógica en el manifest e
- [demo-audit-files](.audit/demo-audit-files.md) — Nota (protocolo 17):** el dominio `files/` ya no vive en el kit: lo publica la LIB `iswc-medios`
- [demo-audit-helpers](.audit/demo-audit-helpers.md) — Audit de los demos en `demos/helpers/<componente>/<componente>.html`. La categoría `helpers` agrupa:
- [demo-audit-isp](.audit/demo-audit-isp.md) — Audit de los demos en `demos/isp/<componente>/<componente>.html` y `demos/isp/index.html`. La categoría `isp` (ISWC Studio Pattern) agrupa:
- [demo-audit-layout](.audit/demo-audit-layout.md) — Audit de los demos en `demos/layout/<componente>/<componente>.html`. La categoría `layout` agrupa:
- [demo-audit-media](.audit/demo-audit-media.md) — Nota (protocolo 17):** la categoría `media` ya NO vive entera en el kit: sus componentes (menos el
- [demo-audit-navigation](.audit/demo-audit-navigation.md) — Audit de los demos en `demos/navigation/<componente>/<componente>.html`. La categoría `navigation` agrupa:
- [demo-audit-overlays](.audit/demo-audit-overlays.md) — Nota (protocolo 17):** el visor de PDF (`overlays/pdf-viewer`) ya no vive en el kit: lo publica la LIB
- [demo-audit-preview](.audit/demo-audit-preview.md) — Audit de los demos de la categoría `preview`. Esta categoría tiene **un único componente**: `iswc-playground` (en `src/components/preview/playground.{ts,md,json
- [last](.audit/last.md) — - **Motor**: v1.0.0
- [media-test-proposals](.audit/media-test-proposals.md) — Proyecto:** `<repo>`
- [phase-l-token-sections](.audit/phase-l-token-sections.md) — Scope:** All `.html` files under `Personal\apps\iswc-base\demos\` (168 files).
- [plan-er-editor-archify-alignment](.audit/plan-er-editor-archify-alignment.md) — Documento vivo del laboratorio de diagramas editables en `iswc-base`.
- [g17](.audit/prompts-deep/g17.md) — Proyecto**: <repo>
- [g26](.audit/prompts-deep/g26.md) — Proyecto**: <repo>
- [g39](.audit/prompts-deep/g39.md) — Proyecto**: <repo>
- [g40](.audit/prompts-deep/g40.md) — Proyecto**: <repo>
- [g41](.audit/prompts-deep/g41.md) — Proyecto**: <repo>
- [g42](.audit/prompts-deep/g42.md) — Proyecto**: <repo>
- [g43](.audit/prompts-deep/g43.md) — Proyecto**: <repo>
- [g44](.audit/prompts-deep/g44.md) — Proyecto**: <repo>
- [g54](.audit/prompts-deep/g54.md) — Proyecto**: <repo>
- [g56](.audit/prompts-deep/g56.md) — Proyecto**: <repo>
- [g64](.audit/prompts-deep/g64.md) — Proyecto**: <repo>
- [g9](.audit/prompts-deep/g9.md) — Proyecto**: <repo>
- [demo-g01](.audit/prompts/demo-g01.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g02](.audit/prompts/demo-g02.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g03](.audit/prompts/demo-g03.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g04](.audit/prompts/demo-g04.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g05](.audit/prompts/demo-g05.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g06](.audit/prompts/demo-g06.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g07](.audit/prompts/demo-g07.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g08](.audit/prompts/demo-g08.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g09](.audit/prompts/demo-g09.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g10](.audit/prompts/demo-g10.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g11](.audit/prompts/demo-g11.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g12](.audit/prompts/demo-g12.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g13](.audit/prompts/demo-g13.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g14](.audit/prompts/demo-g14.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g15](.audit/prompts/demo-g15.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [g13](.audit/prompts/g13.md) — Proyecto**: .
- [g14](.audit/prompts/g14.md) — Proyecto**: .
- [g16](.audit/prompts/g16.md) — Proyecto**: .
- [g18](.audit/prompts/g18.md) — Proyecto**: .
- [g19](.audit/prompts/g19.md) — Proyecto**: .
- [g21](.audit/prompts/g21.md) — Proyecto**: .
- [g22](.audit/prompts/g22.md) — Proyecto**: .
- [g29](.audit/prompts/g29.md) — Proyecto**: .
- [g31](.audit/prompts/g31.md) — Proyecto**: .
- [g34](.audit/prompts/g34.md) — Proyecto**: .
- [g35](.audit/prompts/g35.md) — Proyecto**: .
- [g36](.audit/prompts/g36.md) — Proyecto**: .
- [g37](.audit/prompts/g37.md) — Proyecto**: .
- [g38](.audit/prompts/g38.md) — Proyecto**: .
- [g39](.audit/prompts/g39.md) — Proyecto**: .
- [g43](.audit/prompts/g43.md) — Proyecto**: .
- [g48](.audit/prompts/g48.md) — Proyecto**: .
- [g5](.audit/prompts/g5.md) — Proyecto**: .
- [g50](.audit/prompts/g50.md) — Proyecto**: .
- [g56](.audit/prompts/g56.md) — Proyecto**: .
- [g61](.audit/prompts/g61.md) — Proyecto**: .
- [g67](.audit/prompts/g67.md) — Proyecto**: .
- [g8](.audit/prompts/g8.md) — Proyecto**: .
- [g17](.audit/proposals-deep/g17.md) — - **Testables del grupo** (44 items): `cdn-ref.ts`, `code-highlight.ts`, `diagram-arrow.ts`, `diagram-edit.ts`, `prompt-md.ts`, `tk-icon-inline.ts`, `button.css
- [g26](.audit/proposals-deep/g26.md) — - **Testables del grupo** (34 items):
- [g39](.audit/proposals-deep/g39.md) — - **Testables del grupo** (52 items):
- [g40](.audit/proposals-deep/g40.md) — - **Testables del grupo** (33 items):
- [g41](.audit/proposals-deep/g41.md) — - **Testables del grupo** (56 items): ver `LISTA` completa abajo en la sección *Discrepancias de nomenclatura*.
- [g42](.audit/proposals-deep/g42.md) — - **Testables del grupo** (30 items):
- [g43](.audit/proposals-deep/g43.md) — - **Testables del grupo** (25 items):
- [g44](.audit/proposals-deep/g44.md) — - **Testables del grupo** (25 items):
- [g54](.audit/proposals-deep/g54.md) — Proyecto**: `<repo>`
- [g56](.audit/proposals-deep/g56.md) — - **Testables del grupo** (20 items):
- [g64](.audit/proposals-deep/g64.md) — - **Testables del grupo** (40 items):
- [g9](.audit/proposals-deep/g9.md) — - **Testables del grupo** (20 items):
- [demo-g01](.audit/proposals/demo-g01.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g02](.audit/proposals/demo-g02.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g03](.audit/proposals/demo-g03.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g04](.audit/proposals/demo-g04.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g05](.audit/proposals/demo-g05.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g06](.audit/proposals/demo-g06.md) — Categoría: **diagrams** · 4 demos · ≥12 propuestas por demo · foco: zoom, pan, select, drag, export, animation, large graph.
- [demo-g07](.audit/proposals/demo-g07.md) — - Cobertura básica de render y valor numérico.
- [demo-g08](.audit/proposals/demo-g08.md) — Generado por capitán-led fallback (scripts/captain-proposals.mjs) tras sub-agente fallido.
- [demo-g09](.audit/proposals/demo-g09.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g10](.audit/proposals/demo-g10.md) — Librería **iswc-base** (Web Components vanilla TypeScript + Shadow DOM). Categoría `isp` agrupa primitives de layout, controles base y overlays. Foco del grupo:
- [demo-g11](.audit/proposals/demo-g11.md) — Generado por capitán-led fallback (scripts/captain-proposals.mjs) tras sub-agente fallido.
- [demo-g12](.audit/proposals/demo-g12.md) — Categoría: **media**. Enfoque: carga de archivos, estados de error, scrubbing, controles de autoplay, captions/subtítulos, Fullscreen API, teclado, browser stor
- [demo-g13](.audit/proposals/demo-g13.md) — - Cobertura básica previa limitada a render del markup, presencia de la etiqueta del componente y un click genérico sobre el trigger para verificar que el panel
- [demo-g14](.audit/proposals/demo-g14.md) — iswc-base** — librería de Web Components vanilla TypeScript con Shadow DOM, tokens `--is-*`, y un kit de 67 demos servidos desde GitHub Pages. Stack: Playwright
- [demo-g15](.audit/proposals/demo-g15.md) — Grupo:** pages-gallery
- [sections-audit-iswc](.audit/sections-audit-iswc.md) — Generado por `.audit/audit-sections.mjs`. Cada fila es un `.md`
- [states-audit-iswc](.audit/states-audit-iswc.md) — Fecha:** 2026 (sesión de auditoría).
- [tests-to-implement-F0.4](.audit/tests-to-implement-F0.4.md) — Proyecto**: .
- [tests-to-implement-captain-2026](.audit/tests-to-implement-captain-2026.md) — Proyecto**: .
- [tests-to-implement](.audit/tests-to-implement.md) — Proyecto**: .
- [zod-migration-audit](.audit/zod-migration-audit.md) — Fecha:** 2026 (sesión de auditoría).
- [README](assets/README.md) — assets — los recursos que se descargan
- [README](demos/README.md) — demos — las demos
- [010-Que-es](docs/010-General/010-Que-es.md) — Qué es el kit iswc-base, las tareas de Deno que lo construyen y lo prueban, y qué reglas mandan.
- [README](docs/README.md) — El índice de la documentación del kit: qué hay en cada sección de docs/ y para qué sirve cada documento.
- [README](labs/README.md) — labs — las pruebas de campo
- [NOTES](labs/icon-cdn-bench/NOTES.md) — Mide cuánto tarda en llegar un **lote** de íconos SVG desde cada raíz candidata, con varias peticiones
- [2026-10-09-19-02-c24-semilla-repetida](labs/icon-cdn-bench/resultados/2026-10-09-19-02-c24-semilla-repetida.md) — Jeff-Aporta/is-webcomponents@eab3227d6a0666bcb2c1f053901c14effb02ca13 · set `mdi` · 24 en vuelo · Deno 2.9.0
- [2026-10-09-19-08-16-c6](labs/icon-cdn-bench/resultados/2026-10-09-19-08-16-c6.md) — Jeff-Aporta/is-webcomponents@eab3227d6a0666bcb2c1f053901c14effb02ca13 · set `mdi` · 6 en vuelo · Deno 2.9.0
- [2026-10-09-19-08-23-c6](labs/icon-cdn-bench/resultados/2026-10-09-19-08-23-c6.md) — Jeff-Aporta/is-webcomponents@eab3227d6a0666bcb2c1f053901c14effb02ca13 · set `mdi` · 6 en vuelo · Deno 2.9.0
- [NOTES](labs/iss-ayudascpia-clases/NOTES.md) — Inicio:** 2026-10-07
- [NOTES](labs/iss-ayudascpia-componentes/NOTES.md) — Inicio:** 2026-10-05
- [NOTES](labs/iss-ayudascpia-der/NOTES.md) — Inicio:** 2026-10-06
- [NOTES](labs/iss-ayudascpia-flujos/NOTES.md) — Inicio:** 2026-10-09
- [NOTES](labs/iss-ayudascpia-secuencias/NOTES.md) — Inicio:** 2026-10-07
- [NOTES](labs/rieles-curvos/NOTES.md) — Matriz de estilos de riel sobre diagramas reales del ISS (flujo con carriles, secuencia, clases,
- [README](scripts/README.md) — scripts — las herramientas del repo
- [README](src/README.md) — src — el codigo del kit
- [README](src/ai/README.md) — src/ai — las herramientas de IA del kit
- [ai](src/ai/ai.md) — Utilidades del kit para correr modelos con `runonweb@0.1.0` sin servidor. No dependen de ninguna UI: cualquier componente las usa directo, y `<iswc-ai-tool>` es
- [README](src/app/README.md) — src/app — la galeria
- [README](src/cdn/README.md) — src/cdn — el loader
- [README](src/cdn/build/README.md) — Lo que usa el build para convertir el repo en lo que se publica: el conversor de apps, el
- [loader](src/cdn/loader.md) — Entry CDN liviano del kit. Carga solo lo pedido, con pin, mirrors y anti-redundancia.
- [README](src/components/README.md) — src/components — los componentes del kit
- [README](src/components/actions/README.md) — Botones y acciones: lo que el usuario pulsa para que pase algo.
- [button-group](src/components/actions/button-group.md) — tag: iswc-button-group
- [button](src/components/actions/button.md) — tag: iswc-button
- [check-icon-button](src/components/actions/check-icon-button.md) — tag: iswc-check-icon-button
- [context-menu](src/components/actions/context-menu.md) — tag: iswc-context-menu
- [copy-button](src/components/actions/copy-button.md) — tag: iswc-copy-button
- [dropdown-item](src/components/actions/dropdown-item.md) — tag: iswc-dropdown-item
- [dropdown](src/components/actions/dropdown.md) — tag: iswc-dropdown
- [fab](src/components/actions/fab.md) — tag: iswc-fab
- [opcion](src/components/actions/opcion.md) — tag: iswc-opcion
- [opciones](src/components/actions/opciones.md) — tag: iswc-opciones
- [share-button](src/components/actions/share-button.md) — tag: iswc-share-button
- [speed-dial-action](src/components/actions/speed-dial-action.md) — tag: iswc-speed-dial-action
- [speed-dial](src/components/actions/speed-dial.md) — tag: iswc-speed-dial
- [README](src/components/code/README.md) — Codigo: resaltado de sintaxis y vista de un archivo de codigo.
- [code](src/components/code/code.md) — tag: iswc-code
- [README](src/components/feedback/README.md) — Respuesta: avisos, estados vacios, progreso y confirmaciones.
- [badge](src/components/feedback/badge.md) — tag: iswc-badge
- [cdn-snippet](src/components/feedback/cdn-snippet.md) — tag: iswc-cdn-snippet
- [confirm-modal](src/components/feedback/confirm-modal.md) — tag: iswc-confirm-modal
- [empty-state](src/components/feedback/empty-state.md) — tag: iswc-empty-state
- [loading](src/components/feedback/loading.md) — tag: iswc-loading
- [palette-selector](src/components/feedback/palette-selector.md) — tag: iswc-palette-selector
- [popconfirm](src/components/feedback/popconfirm.md) — tag: iswc-popconfirm
- [prefs-clear](src/components/feedback/prefs-clear.md) — tag: iswc-prefs-clear
- [progress-bar](src/components/feedback/progress-bar.md) — tag: iswc-progress-bar
- [progress-ring](src/components/feedback/progress-ring.md) — tag: iswc-progress-ring
- [skeleton](src/components/feedback/skeleton.md) — tag: iswc-skeleton
- [spinner](src/components/feedback/spinner.md) — tag: iswc-spinner
- [status-pill](src/components/feedback/status-pill.md) — tag: iswc-status-pill
- [stream-bubble](src/components/feedback/stream-bubble.md) — tag: iswc-stream-bubble
- [tag](src/components/feedback/tag.md) — tag: iswc-tag
- [theme-toggle](src/components/feedback/theme-toggle.md) — tag: iswc-theme-toggle
- [toast-item](src/components/feedback/toast-item.md) — tag: iswc-toast-item
- [toast](src/components/feedback/toast.md) — tag: iswc-toast
- [tooltip](src/components/feedback/tooltip.md) — tag: iswc-tooltip
- [README](src/components/forms/README.md) — Formularios: campos, selectores, fechas, mascaras y subida de archivos.
- [checkbox](src/components/forms/checkbox.md) — tag: iswc-checkbox
- [color-picker](src/components/forms/color-picker.md) — tag: iswc-color-picker
- [combobox](src/components/forms/combobox.md) — tag: iswc-combobox
- [date-field](src/components/forms/date-field.md) — tag: iswc-date-field
- [date-input](src/components/forms/date-input.md) — tag: iswc-date-input
- [date-picker](src/components/forms/date-picker.md) — tag: iswc-date-picker
- [date-range-input](src/components/forms/date-range-input.md) — tag: iswc-date-range-input
- [date-range-picker](src/components/forms/date-range-picker.md) — tag: iswc-date-range-picker
- [date-time-field](src/components/forms/date-time-field.md) — tag: iswc-date-time-field
- [date-time-input](src/components/forms/date-time-input.md) — tag: iswc-date-time-input
- [digital-clock](src/components/forms/digital-clock.md) — tag: iswc-digital-clock
- [doc-editor](src/components/forms/doc-editor.md) — tag: iswc-doc-editor
- [dropzone](src/components/forms/dropzone.md) — tag: iswc-dropzone
- [duration-picker](src/components/forms/duration-picker.md) — tag: iswc-duration-picker
- [file-input](src/components/forms/file-input.md) — tag: iswc-file-input
- [full-calendar](src/components/forms/full-calendar.md) — tag: iswc-full-calendar
- [inline-edit](src/components/forms/inline-edit.md) — tag: iswc-inline-edit
- [input](src/components/forms/input.md) — tag: iswc-input
- [masked-input](src/components/forms/masked-input.md) — tag: iswc-masked-input
- [mention](src/components/forms/mention.md) — tag: iswc-mention
- [month-calendar](src/components/forms/month-calendar.md) — tag: iswc-month-calendar
- [option](src/components/forms/option.md) — tag: iswc-option
- [pin-input](src/components/forms/pin-input.md) — tag: iswc-pin-input
- [radio-group](src/components/forms/radio-group.md) — tag: iswc-radio-group
- [radio](src/components/forms/radio.md) — tag: iswc-radio
- [rating](src/components/forms/rating.md) — tag: iswc-rating
- [rte](src/components/forms/rte.md) — tag: iswc-rte
- [select](src/components/forms/select.md) — tag: iswc-select
- [signature](src/components/forms/signature.md) — tag: iswc-signature
- [slider](src/components/forms/slider.md) — tag: iswc-slider
- [switch](src/components/forms/switch.md) — tag: iswc-switch
- [tenant-selector](src/components/forms/tenant-selector.md) — tag: iswc-tenant-selector
- [textarea](src/components/forms/textarea.md) — tag: iswc-textarea
- [time-clock](src/components/forms/time-clock.md) — tag: iswc-time-clock
- [time-field](src/components/forms/time-field.md) — tag: iswc-time-field
- [time-input](src/components/forms/time-input.md) — tag: iswc-time-input
- [year-calendar](src/components/forms/year-calendar.md) — tag: iswc-year-calendar
- [README](src/components/helpers/README.md) — Ayudantes: formato, observadores y utilidades sin interfaz propia.
- [floating](src/components/helpers/floating.md) — tag: iswc-floating
- [format-bytes](src/components/helpers/format-bytes.md) — tag: iswc-format-bytes
- [format-date](src/components/helpers/format-date.md) — tag: iswc-format-date
- [format-number](src/components/helpers/format-number.md) — tag: iswc-format-number
- [format](src/components/helpers/format.md) — tag: iswc-format
- [intersection-observer](src/components/helpers/intersection-observer.md) — tag: iswc-intersection-observer
- [lightbox](src/components/helpers/lightbox.md) — tag: iswc-lightbox
- [md-editor](src/components/helpers/md-editor.md) — tag: iswc-md-editor
- [md-render](src/components/helpers/md-render.md) — tag: iswc-md-render
- [mutation-observer](src/components/helpers/mutation-observer.md) — tag: iswc-mutation-observer
- [observer](src/components/helpers/observer.md) — tag: iswc-observer
- [offscreen-canvas](src/components/helpers/offscreen-canvas.md) — tag: iswc-offscreen-canvas
- [popover](src/components/helpers/popover.md) — tag: iswc-popover
- [relative-time](src/components/helpers/relative-time.md) — tag: iswc-relative-time
- [resize-observer](src/components/helpers/resize-observer.md) — tag: iswc-resize-observer
- [ui](src/components/helpers/ui.md) — tag: iswc-ui
- [md-editor-api](src/components/helpers/utils/md-editor-api.md) — tag: â€”
- [md-hydrate](src/components/helpers/utils/md-hydrate.md) — tag: —
- [md-iswc-fences](src/components/helpers/utils/md-iswc-fences.md) — tag: â€”
- [md-lite](src/components/helpers/utils/md-lite.md) — tag: â€”
- [response-cache](src/components/helpers/utils/response-cache.md) — tag: iswc-response-cache
- [wake-lock](src/components/helpers/wake-lock.md) — tag: iswc-wake-lock
- [README](src/components/isp/README.md) — ISP: los componentes de la aplicacion interna que los proyectos consumen.
- [accordion-group](src/components/isp/accordion-group.md) — tag: iswc-accordion-group
- [block-layout](src/components/isp/block-layout.md) — tag: iswc-block-layout
- [btn-ref](src/components/isp/btn-ref.md) — tag: iswc-btn-ref
- [catalogo-gen](src/components/isp/catalogo-gen.md) — tag: iswc-catalogo-gen
- [confirm-delete](src/components/isp/confirm-delete.md) — tag: iswc-confirm-delete
- [flex-layout](src/components/isp/flex-layout.md) — tag: iswc-flex-layout
- [flex-options](src/components/isp/flex-options.md) — tag: iswc-flex-options
- [float-card](src/components/isp/float-card.md) — tag: iswc-float-card
- [form](src/components/isp/form.md) — tag: iswc-form
- [grid-layout](src/components/isp/grid-layout.md) — tag: iswc-grid-layout
- [heading](src/components/isp/heading.md) — tag: iswc-heading
- [loading-overlay](src/components/isp/loading-overlay.md) — tag: iswc-loading-overlay
- [modal-verificacion](src/components/isp/modal-verificacion.md) — tag: iswc-modal-verificacion
- [text](src/components/isp/text.md) — tag: iswc-text
- [tree-view](src/components/isp/tree-view.md) — tag: iswc-tree-view
- [tree-view-roles](src/components/isp/utils/tree-view-roles.md) — tag: iswc-tree-view
- [README](src/components/layout/README.md) — Diseno: dialogos, drawers, tarjetas, app-shell y.Documentacion.
- [app-shell](src/components/layout/app-shell.md) — tag: iswc-app-shell
- [callout](src/components/layout/callout.md) — tag: iswc-callout
- [card](src/components/layout/card.md) — tag: iswc-card
- [demo](src/components/layout/demo.md) — tag: iswc-demo
- [details](src/components/layout/details.md) — tag: iswc-details
- [dialog](src/components/layout/dialog.md) — tag: iswc-dialog
- [divider](src/components/layout/divider.md) — tag: iswc-divider
- [doc-demo](src/components/layout/doc-demo.md) — tag: iswc-doc-demo
- [doc-layout](src/components/layout/doc-layout.md) — tag: iswc-doc-layout
- [dock-item](src/components/layout/dock-item.md) — tag: iswc-dock-item
- [dock](src/components/layout/dock.md) — tag: iswc-dock
- [drawer](src/components/layout/drawer.md) — tag: iswc-drawer
- [login-dropdown](src/components/layout/login-dropdown.md) — tag: iswc-login-dropdown
- [login-gate](src/components/layout/login-gate.md) — tag: iswc-login-gate
- [login](src/components/layout/login.md) — tag: iswc-login
- [main](src/components/layout/main.md) — tag: iswc-main
- [md-docs-vault](src/components/layout/md-docs-vault.md) — tag: iswc-md-docs-vault
- [page-header](src/components/layout/page-header.md) — tag: iswc-page-header
- [preview-component](src/components/layout/preview-component.md) — tag: iswc-preview-component
- [preview-controls](src/components/layout/preview-controls.md) — tag: iswc-preview-controls
- [scrollspy](src/components/layout/scrollspy.md) — tag: iswc-scrollspy
- [server-api-docs](src/components/layout/server-api-docs.md) — tag: iswc-server-api-docs
- [session-menu](src/components/layout/session-menu.md) — tag: iswc-session-menu
- [split-panel](src/components/layout/split-panel.md) — tag: iswc-split-panel
- [server-api-docs-md](src/components/layout/utils/server-api-docs-md.md) — tag: iswc-server-api-docs-md
- [README](src/components/media/README.md) — Multimedia: iconos, imagenes, video, audio y codigos.
- [icon-explorer](src/components/media/icon-explorer.md) — tag: iswc-icon-explorer
- [icon](src/components/media/icon.md) — tag: iswc-icon
- [README](src/components/navigation/README.md) — Navegacion: menus, migas, pestañas, paginacion y arboles.
- [app-nav](src/components/navigation/app-nav.md) — tag: iswc-app-nav
- [breadcrumb-item](src/components/navigation/breadcrumb-item.md) — tag: iswc-breadcrumb-item
- [breadcrumb](src/components/navigation/breadcrumb.md) — tag: iswc-breadcrumb
- [carousel-item](src/components/navigation/carousel-item.md) — tag: iswc-carousel-item
- [carousel](src/components/navigation/carousel.md) — tag: iswc-carousel
- [doc-index](src/components/navigation/doc-index.md) — tag: iswc-doc-index
- [mega-menu](src/components/navigation/mega-menu.md) — tag: iswc-mega-menu
- [pager](src/components/navigation/pager.md) — tag: iswc-pager
- [pagination](src/components/navigation/pagination.md) — tag: iswc-pagination
- [scroller](src/components/navigation/scroller.md) — tag: iswc-scroller
- [stepper-step](src/components/navigation/stepper-step.md) — tag: iswc-stepper-step
- [stepper](src/components/navigation/stepper.md) — tag: iswc-stepper
- [tab-group](src/components/navigation/tab-group.md) — tag: iswc-tab-group
- [tab-panel](src/components/navigation/tab-panel.md) — tag: iswc-tab-panel
- [tab](src/components/navigation/tab.md) — tag: iswc-tab
- [tree-item](src/components/navigation/tree-item.md) — tag: iswc-tree-item
- [tree](src/components/navigation/tree.md) — tag: iswc-tree
- [README](src/components/overlays/README.md) — Superposiciones: ventanas, paleta de comandos, visor JSON y busqueda.
- [command-palette](src/components/overlays/command-palette.md) — tag: iswc-command-palette
- [json-dialog](src/components/overlays/json-dialog.md) — tag: iswc-json-dialog
- [semantic-search](src/components/overlays/semantic-search.md) — tag: iswc-semantic-search
- [window](src/components/overlays/window.md) — tag: iswc-window
- [README](src/components/preview/README.md) — Galeria: los componentes que la propia galeria usa para mostrar los demas.
- [demo-section](src/components/preview/demo-section.md) — tag: iswc-demo-section
- [examples-carousel](src/components/preview/examples-carousel.md) — tag: iswc-examples-carousel
- [playground](src/components/preview/playground.md) — tag: iswc-playground
- [slots-pg](src/components/preview/slots-pg.md) — tag: iswc-slots-pg
- [README](src/core/README.md) — src/core — el nucleo del kit
- [README](src/pages/README.md) — src/pages — las paginas de la galeria
- [README](src/previews/README.md) — src/previews — las fichas de la galeria
- [README](src/styles/README.md) — src/styles — los tokens y los estilos compartidos
- [README](src/utils/README.md) — src/utils — ayudas de la galeria
- [README](src/utils/system/README.md) — src/utils/system — definiciones de sistema (toons, dev-only)
- [README](src/vendor-distributions/README.md) — vendor-distributions/ — todo lo que un consumidor trae del kit por vendor, separado por perfil
- [README](src/vendor-distributions/server/README.md) — server/ — perfil server (APIs Deno)
- [obj](src/vendor-distributions/shared/lib/obj.md) — Biblioteca común de ISWC (sin dependencias de DOM), en dos objetos separados:
- [README](tests/.audit/motor/README.md) — Plugin auditor disciplinado, especializado en testear y probar las
- [README](tests/README.md) — Pruebas del kit
- [README](tests/_shared/README.md) — tests/shared — los ayudantes de las pruebas
- [README](tests/auditoria/README.md) — tests/auditoria — la auditoria del repo
- [README](tests/componentes/README.md) — tests/componentes — los componentes, uno a uno
- [README](tests/core/README.md) — README
- [README](tests/e2e/README.md) — tests/e2e — el recorrido completo
- [README](tests/exhaustivo/README.md) — Todos los tests exhaustivos de una categoría
- [README](tests/fixtures/README.md) — tests/fixtures — los datos de ejemplo
- [README](tests/fixtures/ayudas-ejemplo/README.md) — Fixture Kit (mínimo, versionado)
- [README](tests/gobernanza/README.md) — tests/gobernanza — las reglas del repo
- [README](tests/navegador/README.md) — tests/navegador — lo que pasa en el navegador
- [README](tests/server/README.md) — tests/server — el servidor y el componente de API

## Documentación

- [README](README.md) — ISWC

## Excepciones

- `scripts/` no se mueve: scripts/ es el build y el deploy del producto: lo invocan las tareas de deno.json (build, bundle, test:all, indice, ecosistema) y sus rutas son contrato con el pipeline y con dist/cdn/. No se mueve.

<!-- FIN ÍNDICE GENERADO POR migrar-agents.mjs -->

