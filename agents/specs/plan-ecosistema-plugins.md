---
title: Plan — el ecosistema ISWC como plugins de iswc-base (catálogo aglomerado + gateway)
description: "Auditoría de componentes, layouts y vistas de todo el ecosistema, los grupos de redundancia con su decisión, el diseño del gateway (catálogo aglomerado + enrutado por ruta) y la primera ola: el catálogo publicado y una app piloto registrada como plugin."
tags: [iswc-base, plugins, gateway, catalogo, plan]
aliases: [plan-ecosistema-plugins, ecosystem-plugins]
---

# Plan — el ecosistema ISWC como plugins de `iswc-base`

> Decisión del autor (11-dic-2026): «todos los componentes de los proyectos se consolidan como plugin en
> ISWC base, se enrutan por gateway; auditoría de todos los componentes redundantes: eliminar y dejar solo uno;
> todas las apps ISWC se convierten en plugin en ISWC base para que entre todas se retroalimenten como un
> ecosistema único».
>
> Ampliación (11-dic-2026): «además de los componentes, los layouts y vistas también deben quedar ahí como
> componentes del plugin; todo, absolutamente todo, distribuido como plugin; iswc-base debe tener bien el
> conjunto aglomerado de todas las referencias».

Este documento es un **WHAT**: qué queda, en qué plugin vive y qué se borra. El **HOW** de cada ola son los
encargos encolados (§7).

## 1. La idea, en una frase

`iswc-base` deja de ser «el kit con todos los componentes» y pasa a ser **el núcleo + el enrutador**: publica un
**catálogo aglomerado** con todas las referencias del ecosistema (plugin, repo, pin SHA, tags, layouts, vistas,
rutas y su URL de CDN) y un **gateway** que enruta una ruta al plugin que la sirve y carga sus tags. Toda la UI
del ecosistema (componentes, armazones, vistas y las apps enteras) se distribuye como **plugin**.

## 2. Lo que YA existe (auditado, con evidencia)

| Pieza | Dónde | Qué hace |
|---|---|---|
| Registro de plugins (fuente) | `agents/scripts/quality/plugins.json` | Qué plugin hay, de qué repo, con qué pin SHA y qué tags trae. |
| Registro publicado | `dist/cdn/plugins.json` (lo escribe `agents/scripts/build/build.mjs:507-517`) | Proyección de 5 campos (`app`, `repo`, `sha`, `prefijo`, `tags`). El loader lo pide una vez por página. |
| Enrutado por tag | `src/cdn/loader-plugin.ts:63` (`pluginDeTag`) y `:200` (`cargarPluginDeTag`) | **Sí existe**: pide el registro, encuentra el plugin del tag y lo carga. |
| Enrutador de plugins | `src/cdn/loader.ts:991` (`iswcLoader.loadPlugin`) | Registra los tags de otra app por `repo + SHA + prefijo`. |
| Cargador externo | `src/cdn/loader.ts:1001` (`iswcLoader.cargarPlugin`) | Baja `plugin.json` de una app externa y carga componentes, paletas y herramientas. |
| Forma declarativa | `src/cdn/loader-plugin-externo.ts:253` | El HTML declara el plugin (`[data-iswc-plugin]`) y el núcleo lo carga al arrancar. |
| Manifiesto de plugin | `src/cdn/schemas.ts` (`iswc-plugin/v1`) | `tags`, `deps`, `chunks`, `hashes`, `paletas`, `herramientas` y un `vistas` que **nadie rellenaba**. |
| Vistas/layouts/rutas en el kit | — | **No existen**: `src/cdn/loader-pages.ts` resuelve *módulos*, no vistas. El router vive dentro de cada app (`core/rutas.ts`) y no se publica. |

**Lo que faltaba (y esta ola lo arregla):** (a) un catálogo aglomerado con las URLs ya resueltas y el pin
dentro; (b) un manifiesto que sepa de vistas, layouts y rutas; (c) una capa que resuelva `ruta → app → vista →
tags` y cargue.

## 3. Auditoría: el inventario

### 3.1 LIBs (componentes del kit y de sus plugins)

| Repo | Tags | Nota |
|---|---|---|
| `iswc-base` (núcleo) | 23 | runtime, helpers, `media/icon`, estilos y tokens. |
| `iswc-ui-kit` (`iswu-`) | 147 | interfaz: acciones, formularios, layout, navegación, overlays, ISP. |
| `iswc-data-kit` (`iswdt-`/`iswd-`) | 46 | datos (tablas, KPI, gráficas) y diagramas. |
| `iswc-docs-kit` | 25 | visor de documentación (`docs-*`). **No está en el registro de plugins.** |
| `iswc-ui`, `iswc-medios`, `iswc-datos`, `iswc-views` (clones viejos) | 122 + 23 + 11 + 0 | Ya absorbidos por `iswc-ui-kit`/`iswc-data-kit` (`CONSOLIDACION.md`, 10-dic-2026) y **apartados** el 11-dic-2026 (renombrados a `zz-vacio-*`, privados y archivados). |
| `iswc-diagrams` | 0 | Apartado el 11-dic-2026 (`zz-vacio-iswc-diagrams`): el código vive en `iswc-data-kit`. |

**Total: 397 entradas de componente · 241 tags distintos · 7 repos con código (+2 sin).**

### 3.2 Apps

| App | Componentes propios | Vistas | Prefijo |
|---|---|---|---|
| `crm` (`projs/crm`) | 25 | 11 | `crm-` |
| `cuestralo-crm` (`muestralo-crm`) | 26 | 12 | `crm-` |
| `muestralo-cli` | 25 | 8 | `m2-` |
| `frontend-avatar` | 93 | 15 | `av-` |
| `front-cocontable` | 13 | 7 | `coco-` |
| `iswc-data-kit` (como app de vistas) | 50 | 4 | `iswdt-`/`iswd-` |
| Panel 4399 (`cola-agentes`) | 0 (página suelta, sin `view/`) | — | — |

**Total: 232 componentes propios · 57 vistas.**

### 3.3 Hallazgos que bloquean el plan

1. `iswc-docs-kit` **no está en el registro** y no publica `plugin.json`: sus 25 tags no son enrutables.
2. **22 tags ya publicados no están en `src/manifest.ts`**: los 19 `iswd-*`, `iswdt-panel`, `iswm-estudio-medios` e
   `iswc-time-range-dial`. El gateway no los enruta.
3. `crm` y `cuestralo-crm` son **el mismo repo en dos checkouts** (99 % del `src/` idéntico).
4. `iswc-datos` ⊂ `iswc-data-kit` (mismos 15 tags) y `iswc-ui`/`iswc-medios` ⊂ `iswc-ui-kit`: clones con código divergente.
5. La ficha de `iswc-time-range-dial` tiene la descripción de `iswc-rating` copiada.
6. El «tablero de pedidos» **no está** en `iswc-data-kit`: esa LIB solo tiene rejillas, KPI, gráficas y diagramas.

## 4. Grupos de redundancia y su decisión

Una pieza por función: en cada grupo queda **una** (la más usada y la más completa) y el resto se fusiona como
modo/alias de esa, o se aparta (nunca se borra un repo: se aparta).

### 4.1 LIBs (30 grupos)

| # | Grupo | Piezas | Qué queda | Destino | Acción |
|---|---|---|---|---|---|
| 1 | Repo duplicado | `iswc-ui` (122 tags) | `iswc-ui-kit` | `iswu-` | Apartado el 11-dic-2026 (`zz-vacio-iswc-ui`). |
| 2 | Repo duplicado | `iswc-medios` (23) | `iswc-ui-kit` | `iswu-` | Apartado el 11-dic-2026 (`zz-vacio-iswc-medios`). |
| 3 | Repo duplicado | `iswc-datos` (15) | `iswc-data-kit` | `iswdt-` | Apartado el 11-dic-2026 (`zz-vacio-iswc-datos`). |
| 4 | Repo duplicado | `iswc-diagrams` (19 `iswd-*`) | `iswc-data-kit` | `iswdt-` | Apartado el 11-dic-2026 (`zz-vacio-iswc-diagrams`). |
| 5 | Repo duplicado | `iswc-views` (0) | `iswc-ui-kit` | `iswu-` | Apartado el 11-dic-2026 (`zz-vacio-iswc-views`). |
| 6 | Formateadores | `iswc-format`, `-date`, `-number`, `-bytes`, `iswc-relative-time` | `iswc-format` | núcleo | Los otros 4 pasan a alias con `type` fijo. |
| 7 | Observadores | `iswc-observer`, `iswc-intersection/mutation/resize-observer` | `iswc-observer` | núcleo | Ya son alias: no son piezas. |
| 8 | Botones y acciones | `iswc-button`, `-group`, `-copy`, `-share`, `-check-icon`, `iswc-fab`, `iswc-speed-dial`, `iswc-prefs-clear`, `iswc-confirm-delete` | `iswc-button` | `iswu-` | `fab` y `speed-dial` como variantes; las de una acción, como `iswc-button` con slot. |
| 9 | Modales y confirmaciones | `iswc-dialog`, `iswc-json-dialog`, `iswc-confirm-modal`, `iswc-popconfirm`, `iswc-modal-verificacion`, `iswc-confirm-delete` | `iswc-dialog` | `iswu-` | Un modo de confirmación (aceptar/cancelar, texto, OTP). |
| 10 | Elegir fecha | `iswc-date-picker/-input/-field`, `-range-picker/-input`, `-time-input/-field`, `iswc-month-calendar`, `iswc-year-calendar` | `iswc-date-input` y `iswc-date-range-input` | `iswu-` | El picker y el field quedan internos; los calendarios, internos del picker. |
| 11 | Elegir hora | `iswc-time-clock`, `iswc-digital-clock`, `iswc-time-input/-field`, `iswc-time-range-dial` | `iswc-time-input` | `iswu-` | Clock y digital-clock, un componente con `mode`. |
| 12 | Rejillas y tablas | `iswc-data-grid`, `iswc-ag-grid`, `iswc-pivot-table`, `iswc-spreadsheet`, `iswc-transfer` | `iswc-data-grid` (+ `iswc-ag-grid` como perfil avanzado) | `iswdt-` | `pivot-table` como `mode="pivot"`. |
| 13 | Indicadores y etiquetas | `iswc-stat`, `iswc-stat-group`, `iswc-meta-list`, `iswc-gauge`, `iswc-progress-bar/-ring`, `iswc-status-pill`, `iswc-badge`, `iswc-tag` | `iswc-stat`+`iswc-stat-group`+`iswc-badge`+`iswc-tag` | `iswdt-`/`iswu-` | `progress-bar`/`progress-ring` en uno; `gauge` = anillo con `min`/`max`. |
| 14 | Estados de carga | `iswc-spinner`, `iswc-loading`, `iswc-loading-overlay`, `iswc-skeleton`, `iswc-empty-state` | `iswc-spinner` (+ `iswc-skeleton`) | `iswu-` | `loading` = spinner con `label`; `overlay` = `iswc-loading` con `overlay`. |
| 15 | Visores de ficheros | `iswc-file-view/-edit`, `iswc-txt/csv/docx/pptx-view`, `iswc-pdf-viewer` | `iswc-file-view`/`iswc-file-edit` | `iswm-` | El resto, hojas internas del despachador. |
| 16 | Editores de texto | `iswc-md-editor`, `iswc-doc-editor`, `iswc-rte`, `iswc-code`, `iswc-inline-edit`, `iswc-txt-edit` | `iswc-code` + `iswc-rte` | `iswu-`/`iswm-` | `doc-editor`/`md-editor` en uno con `mode`; `inline-edit`/`txt-edit` parametrizados. |
| 17 | Árboles | `iswc-tree`(+`item`), `iswc-tree-view` | `iswc-tree` | `iswu-` | `iswc-tree-view` es pieza de dominio (ISP): no se fusiona. |
| 18 | Paginación | `iswc-pager`, `iswc-pagination`, `iswc-scroller`, `iswc-carousel` | `iswc-pagination` | `iswu-` | `pager` = `mode="prev-next"`. |
| 19 | Contenedores | `iswc-card`, `iswc-float-card`, `iswc-block-layout`, `iswc-flex-layout`, `iswc-grid-layout`, `iswc-callout`, `iswc-details` | `iswc-card` + `iswc-flex-layout` + `iswc-grid-layout` | `iswu-` | `block-layout` = `display="block"` del flexible. |
| 20 | Acceso y sesión | `iswc-login`, `iswc-login-gate`, `iswc-login-dropdown`, `iswc-session-menu`, `iswc-tenant-selector` | `iswc-login` (+ `login-gate` encima) | `iswu-` | `login-dropdown` y `session-menu`: una pieza, dos modos. |
| 21 | Galería y demo | `iswc-playground`, `iswc-slots-pg`, `iswc-examples-carousel`, `iswc-demo-section`, `iswc-preview-component/-controls`, `iswc-doc-demo`, `iswc-demo` | pareja del núcleo (`playground`) + pareja de `iswc-ui-kit` (`preview-component`/`preview-controls`) | núcleo/`iswu-` | `iswc-doc-demo` e `iswc-demo` en una sola pieza. |
| 22 | Visor de API | `iswc-server-api-docs` (675 ts) vs `iswc-docs-kit` (25 piezas) | `iswc-docs-kit` | `docs-` | Fusionar el visor de API dentro del docs-kit; **registrar el docs-kit como plugin**. |
| 23 | Layout documental | `iswc-doc-layout`, `iswc-doc-index`, `iswc-md-docs-vault` vs `docs-layout`/`docs-nav`/`docs-viewer` | `iswc-docs-kit` | `docs-` | Las del ui-kit se funden o quedan como piezas de galería. |
| 24 | Bloques de código/JSON | `docs-json`, `docs-minidoc-code`, `docs-body` | `docs-json` | `docs-` | Los otros dos se construyen sobre `docs-json`. |
| 25 | Lightbox | `iswc-lightbox` (núcleo) vs `iswd-diagram-lightbox` | `iswc-lightbox` | núcleo | El de diagramas pasa a ser un uso del genérico. |
| 26 | Códigos de barras | `iswc-barcode`, `iswc-qrcode`, `iswc-barcode-scanner` | los tres | `iswu-` | Dudoso: `barcode`/`qrcode` unificables con `format`, pero el algoritmo es distinto. |
| 27 | Vídeo | `iswc-video`, `iswc-video-playlist` | `iswc-video-playlist` | `iswm-` | `iswc-video` queda como el núcleo del player. |
| 28 | Persona | `iswc-avatar`, `iswc-person` | `iswc-avatar` | `iswm-` | `iswc-person` = avatar + texto. |
| 29 | Gráficas | `iswc-chart` + 12 charts + `iswc-heatmap`/`maps`/`gauge` | motor `iswc-chart` | `iswdt-` | **Dudoso**: comparten motor, no código repetido. |
| 30 | Diagramas | 19 `iswd-*` | todos | `iswdt-` | Sin redundancia entre ellos; sí faltan en `src/manifest.ts`. |

### 4.2 Apps (18 grupos)

| # | Grupo | Piezas | Qué queda | Destino | Acción |
|---|---|---|---|---|---|
| 1 | CRM duplicado | `crm` y `cuestralo-crm` (mismo repo, dos checkouts) | un solo checkout | plugin `crm-` | Apartar el clon; la copia viva publica vistas/layouts/rutas. |
| 2 | Shell de app | `crm-app`, `m2-app`, `av-app`, `coco-app`, `iswdt-panel` | `iswc-app-shell` + `iswc-doc-layout` (genéricos) | `iswu-` | Cada app conserva su riel y sus reglas, no otro shell. |
| 3 | Chat | `crm-chat*` (11), `av-chat-*` (19), `m2-chat` | la familia del CRM | plugin `crm-` compartido | Lo que el CRM no tiene (audio, llamadas, tema) se añade o se borra. |
| 4 | Acceso/OTP | `crm-acceso`, `crm-acceso-telefono`, `av-acceso`, `coco-acceso` | `iswc-login` + un único acceso con OTP | `iswu-` + `crm-` | `av-acceso` y `coco-acceso` se reescriben sobre `iswc-login`. |
| 5 | Tabla de datos | `av-tabla`, `av-perfiles-tabla`, `coco-tabla` | `iswc-ag-grid`/`iswc-data-grid` | `iswdt-` | Las tres pasan a configuración por props. |
| 6 | Dashboard/KPIs | `crm-dashboard`, `av-panel`, `av-kpis`, `av-*grafica`, `coco-informes` | `iswc-stat-group` + `iswc-chart` | `iswdt-` | Cada app compone; no reimplementa. |
| 7 | Catálogo | catálogo de `m2` y de `crm` | el de la app que lo publica | plugin de la app | Se declara en el catálogo, no se copia. |
| 8 | Carrito/pedidos/checkout | `m2-carrito`, `m2-checkout`, `m2-vista-*` | el de `m2` | plugin `m2-` | Sin duplicado fuera. |
| 9 | Pagos y cobro | `crm-pagos-wompi`, `crm-pagos-transacciones` | los del CRM | plugin `crm-` | Sin duplicado fuera. |
| 10 | Notificaciones | `crm-notificaciones`, avisos de `av` | `iswc-toast`/`iswc-toast-item` | `iswu-` | Las apps usan el toast del kit. |
| 11 | Errores y salud | `crm-errores`, `crm-salud`, `av-*error*` | `iswc-callout` + `iswc-empty-state` | `iswu-` | Sin componente propio. |
| 12 | Adjuntos/upload | `av-*upload*`, `crm-chat-adjuntos` | `iswc-dropzone` + `iswc-file-input` | `iswu-`/`iswm-` | Las apps los componen. |
| 13 | Perfil/usuario/sesión | `av-*perfil*`, `crm-*contacto*` | `iswc-person` + `iswc-login` | `iswm-`/`iswu-` | Se construyen encima. |
| 14 | Formularios de entidad | 15 formularios de `avatar` | `iswc-form` + `iswc-input` | `iswu-` | Se reescriben como configuración del formulario común. |
| 15 | Migas/pestañas/menú | `crm-*`, `m2-*`, `av-*` | `iswc-breadcrumb`, `iswc-tab-group`, `iswc-app-nav` | `iswu-` | Un juego de navegación en el kit. |
| 16 | Plugins de datos duplicados | `iswc-datos` (15 tags) ⊂ `iswc-data-kit` (50) | `iswc-data-kit` | `iswdt-` | Apartar `iswc-datos`. |
| 17 | Vistas/templates de panel | plantilla del panel 4399, `views/` de `iswc-views` | `iswc-ui-kit` | `iswu-` | La plantilla del panel 4399 se sirve desde el kit. |
| 18 | Piezas **no** redundantes | hoja de cálculo, visor de PDF, cámara, mapa, PSP | cada una | su plugin | Se conservan: no son duplicados. |

## 5. Diseño del gateway

### 5.1 El catálogo aglomerado (`dist/cdn/catalogo.json`)

Contrato `iswc-catalogo/v1` (`src/cdn/build/catalogo.schemas.ts`):

```jsonc
{
  "schema": "iswc-catalogo/v1",
  "kit": { "repo": "...", "sha": "<40 hex>", "cdn": "https://cdn.jsdelivr.net/gh/<repo>@<sha>/dist/cdn/" },
  "generado": "2026-12-11T00:00:00Z",
  "plugins": [{
    "app": "iswc-data-kit", "repo": "Jeff-Aporta/iswc-data-kit", "sha": "<40 hex>", "prefijo": "iswdt-",
    "ruta": "dist/cdn/",
    "cdn": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-data-kit@<sha>/dist/cdn/",   // el pin va DENTRO
    "manifiesto": "…/plugin.json",
    "tags":   { "iswdt-panel": "…/js/components/iswdt/panel/iswdt-panel.min.mjs" },      // tag → URL
    "vistas": { "panel": { "plugin": "iswc-data-kit", "url": "…@<sha>/view/panel/index.html", "tags": ["iswdt-panel"], "layout": "panel" } },
    "layouts":{ "panel": { "plugin": "iswc-data-kit", "tags": ["iswdt-panel"] } },
    "docs": []
  }],
  "tags":    { "iswdt-panel": { "plugin": "iswc-data-kit", "url": "…" } },   // índices inversos
  "vistas":  { "iswc-data-kit/panel": { … } },
  "layouts": { "iswc-data-kit/panel": { … } },
  "rutas":   { "/panel": { "plugin": "iswc-data-kit", "vista": "panel", "tags": ["iswdt-panel"] } }
}
```

- **Fuente única**: el registro (`agents/scripts/quality/plugins.json`). El catálogo lo genera el build del kit
  (`agents/scripts/build/build.mjs`, bloque `catalogo.json`, junto al de `plugins.json`).
- **El kit también es un plugin** del catálogo (`iswc-base`), con sus propios tags y su URL.
- **Una sola petición** contesta: qué plugin trae cada tag, qué rutas existen y dónde se compra cada cosa.
- **Las URLs se resuelven en el build**, no en runtime: el loader deja de recomponer `gh/<repo>@<sha>/` en tres
  sitios (`loader-plugin.ts:93`, `loader-plugin-externo.ts:76`, `loader-plugin.ts:103`).
- `plugins.json` **se conserva** como proyección compatible (el loader viejo y los consumidores siguen igual).

### 5.2 El manifiesto de una app (`plugin.json`)

`construirApp` ahora publica, además de `tags`/`deps`/`chunks`/`hashes`/`paletas`/`herramientas`:

| Campo | Forma | Para qué |
|---|---|---|
| `vistas` | `{ <nombre>: { ruta, tags, layout?, titulo? } }` | Las pantallas de la app. `ruta` es **relativa al repo** (`view/panel/index.html`). |
| `layouts` | `{ <nombre>: { ruta?, tags, titulo? } }` | Los armazones (el shell de la app). |
| `rutas` | `{ "/ruta": "<vista>" }` | Las rutas públicas que abre la app. |
| `datos` | `{ … }` | Informativo: de dónde saca los datos la app. |

Reglas que valida el build de la app: la vista apunta a un fichero que existe; sus tags los publica la app; el
layout que usa está declarado; la ruta apunta a una vista declarada y empieza por `/`.

### 5.3 La API del gateway (capa 2 del loader)

```ts
iswcLoader.gateway.catalogo(opts?)  // Promise<Catalogo>   (una vez por página, cacheado)
iswcLoader.gateway.resolve(ruta)     // Promise<Resolucion | null>   (qué app, qué vista, qué tags)
iswcLoader.gateway.load(ruta, opts?) // Promise<Resolucion>  (registra el plugin y carga los tags)
iswcLoader.gateway.routes()          // Promise<{ruta, app, vista}[]>
```

`load(ruta)` hace: resolver la ruta → `loadPlugin({app, repo, sha, prefijo, ruta, host?})` → `load(...tags)`.
`hosts` (opcional) sustituye la raíz de CDN de un plugin: es lo que permite las pruebas y el desarrollo local.

**El kernel no sabe de sesiones ni de APIs**: enruta y carga. La app sigue siendo dueña de su navegación (el
gateway no sustituye al router de la app: lo alimenta).

### 5.4 Cómo se registra una app como plugin

1. La app declara sus vistas/layouts/rutas en su build (`construirApp({ plugin: { vistas, layouts, rutas } })`).
2. Su `plugin.json` los publica; su `plugin.json` se sube al CDN con el pin.
3. El registro del kit (`agents/scripts/quality/plugins.json`) declara el plugin (repo, SHA, prefijo, tags) y sus vistas.
   `agents/scripts/quality/sincronizar-catalogo.mjs` completa el registro con los módulos que publica el manifiesto.
4. El build del kit publica el catálogo con todo dentro.
5. Una página cualquiera: `await iswcLoader.gateway.load('/panel')` y la vista está.

## 6. Primera ola (hecha en esta corrida, 11-dic-2026)

| Pieza | Fichero | Qué |
|---|---|---|
| Generador del catálogo | `src/cdn/build/catalogo.ts` + `catalogo.schemas.ts` | `construirCatalogo(registro, opts)` → el catálogo aglomerado. |
| Publicación | `agents/scripts/build/build.mjs` (bloque `catalogo.json`) | El kit publica `dist/cdn/catalogo.json`. |
| Sincronizador del registro | `agents/scripts/quality/sincronizar-catalogo.mjs` | Completa el registro con los módulos que publica cada `plugin.json` (`--verificar` para el gate). |
| Gateway | `src/cdn/loader-gateway.ts` + `schemas.ts` | Capa 2: catálogo, resolución por ruta, carga y mapa de rutas. |
| API pública | `src/cdn/loader.ts` (`iswcLoader.gateway`) + `schemas.ts` | La forma del loader incluye el gateway. |
| Manifiesto con vistas | `src/cdn/schemas.ts` + `src/cdn/build/construir-app.ts`/`.schemas.ts` | `vistas` (v1 y v2), `layouts`, `rutas` y `datos`, con validación. |
| App piloto | `agents/scripts/quality/plugins.json` (entrada `iswc-data-kit`) | Registrada con 4 vistas, 1 layout y 4 rutas. |
| Pruebas | `agents/tests/governance/components/catalog.test.ts`, `agents/tests/navegador/gateway-catalogo.test.ts` | El catálogo sale del registro; y en Chromium headless, el gateway enruta `/panel`, carga el plugin y la vista se pinta. |

### 6.1 El inventario del kit cubre lo publicado (12-dic-2026)

| Pieza | Fichero | Qué |
|---|---|---|
| Inventario | `src/manifest.ts` | Los 22 tags que las LIBs del kit publicaban y que faltaban (los 19 `iswd-*`, `iswdt-panel`, `iswm-estudio-medios` e `iswc-time-range-dial`) entran con su categoría y su plugin. |
| Guardián | `agents/tests/governance/components/manifest-plugins.test.ts` | Todo tag que publica una LIB del kit tiene que estar en el inventario, con su categoría y su plugin; y el inventario no atribuye un tag al plugin que no lo trae. |
| Índice | `agents/skills/iswc-base/SKILL.md` + `catalog.md` (+ `agents/scripts/sondas/sync-skill-catalog.mjs`) | Las filas de los tags de cualquier prefijo (`iswd-`, `iswdt-`, `iswm-`) sobreviven a la regeneración del catálogo. |

**Aprendizajes de la primera ola (12-dic-2026, el panel del 4399):**

- El conversor del kit (`construirApp`) comprobaba `vistas.length`: como son `Record`, su `.length` es `undefined` y los
  tres campos (vistas, layouts y rutas) NUNCA se publicaban en el manifiesto: el manifiesto de la app piloto tampoco
  los tenía. Corregido con `Object.keys(...).length` (commit `1052808077`).
- Una vista solo puede pedir los tags que publica la app: los tags del kit (el armazón `iswc-app-shell`) van en
  `layouts`, no en `vistas[n].tags`.
- **Una ruta la sirve UN solo plugin**: el catálogo encola una ruta por plugin y la segunda pisa a la primera. La ruta
  `/panel` era de la app piloto (`iswc-data-kit`); el panel de la cola se enruta en `/cola`.

## 7. Lo que queda encolado (fase 2)

Cada encargo tiene su brief (GOAL/PLAN/ESTÁNDARES) en `briefs/<encargo>.md` de la cola de agentes y su dependencia.
Todos con prioridad 32 (después de lo ya en cola) y con la línea `CARPETA:` (la ruta canónica del VPS: sin ella el
encargo se migra al nodo equivocado).

| Encargo | Qué hace | Depende de |
|---|---|---|
| `ecosistema-plugins-iswc` | El resto del gateway: manifiesto con `datos`, alias `vista:<app>/<id>`, evento `iswc:ruta` y el catálogo siempre al día. | — |
| `docs-kit-plugin` | Registrar `iswc-docs-kit` como plugin (hoy sus 25 tags no los enruta nadie). | `ecosistema-plugins-iswc` |
| `manifest-tags-completos` | ~~Meter en `src/manifest.ts` los 22 tags publicados que faltan~~ **hecho el 12-dic-2026** (§6.1): los 22 están en el inventario, la descripción de `iswc-time-range-dial` ya no es la de `iswc-rating` y el guardián del inventario está en verde. | `ecosistema-plugins-iswc` |
| `consolidar-format` | Grupo 6: los formateadores son uno (`iswc-format` con su `type`). | `ecosistema-plugins-iswc` |
| `consolidar-button` | Grupo 8: `iswc-fab` e `iswc-speed-dial` son variantes de `iswc-button`. | `ecosistema-plugins-iswc` |
| `consolidar-dialog` | Grupo 9: las confirmaciones son un modo de `iswc-dialog`. | `ecosistema-plugins-iswc` |
| `consolidar-date-input` | Grupo 10: elegir fecha tiene una entrada (`iswc-date-input`). | `ecosistema-plugins-iswc` |
| `consolidar-time-input` | Grupo 11: elegir hora tiene una entrada (`iswc-time-input`). | `ecosistema-plugins-iswc` |
| `consolidar-data-grid` | Grupo 12: las tablas son una (`iswc-data-grid` + `iswc-ag-grid`). | `ecosistema-plugins-iswc` |
| `consolidar-progress` | Grupo 13: el progreso es una pieza (barra y anillo). | `ecosistema-plugins-iswc` |
| `consolidar-loading` | Grupo 14: los estados de carga son una pieza. | `ecosistema-plugins-iswc` |
| `consolidar-file-view` | Grupo 15: ver/editar ficheros tiene una puerta. | `ecosistema-plugins-iswc` |
| `consolidar-doc-editor` | Grupo 16: editar documentos tiene un editor con modo. | `ecosistema-plugins-iswc` |
| `consolidar-pagination` | Grupo 18: la paginación es una pieza. | `ecosistema-plugins-iswc` |
| `consolidar-layout` | Grupo 19: los contenedores son dos (flex y rejilla). | `ecosistema-plugins-iswc` |
| `consolidar-login` | Grupo 20: la sesión en la barra es una pieza con dos modos. | `ecosistema-plugins-iswc` |
| `consolidar-demo` | Grupo 21: la demo de una app es una pieza. | `ecosistema-plugins-iswc` |
| `consolidar-lightbox` | Grupo 25: el visor ampliado es `iswc-lightbox`. | `ecosistema-plugins-iswc` |
| `consolidar-video` | Grupo 27: el vídeo es una pieza. | `ecosistema-plugins-iswc` |
| `consolidar-avatar` | Grupo 28: la persona es `iswc-avatar` + texto. | `ecosistema-plugins-iswc` |
| `consolidar-server-api-docs` | Grupo 22: el visor de API tiene un dueño (el docs-kit). | `docs-kit-plugin` |
| `consolidar-doc-layout` | Grupo 23: el layout documental tiene un dueño (el docs-kit). | `docs-kit-plugin` |
| `app-plugin-crm` | El CRM (`projs/crm`) publica vistas, layouts, rutas y datos. | `ecosistema-plugins-iswc` |
| `app-plugin-cuestralo-crm` | El CRM del `muestralo-full` deja de ser un clon. | `ecosistema-plugins-iswc` |
| `app-plugin-muestralo-cli` | La app de catálogo y pedidos (`m2-`) publica sus 8 vistas. | `ecosistema-plugins-iswc` |
| `app-plugin-avatar` | El avatar publica sus 15 vistas y deja de duplicar el kit. | `ecosistema-plugins-iswc` |
| `app-plugin-cocontable` | La contabilidad publica sus 7 vistas y `coco-tabla` desaparece. | `ecosistema-plugins-iswc` |
| `app-plugin-data-kit` | El `iswc-data-kit` publica en su `plugin.json` las vistas que el kit ya registra. | `ecosistema-plugins-iswc` |
| `app-plugin-panel-4399` | **Hecho (12-dic-2026)**: el panel del 4399 es el plugin `cola-agentes` (componente `cola-panel`, vista `view/panel/index.html`, layout con el armazón `iswc-app-shell` del kit y ruta `/cola`). El conversor del kit publicaba el manifiesto SIN vistas, layouts ni rutas (bug del `.length` de un `Record`): arreglado en el kit. | `ecosistema-plugins-iswc` |
| `apartar-clones-iswc` | Apartar (no borrar) `iswc-ui`, `iswc-medios`, `iswc-datos`, `iswc-views`, `iswc-diagrams` y el clon del CRM. **Hecho el 11-dic-2026**. | `ecosistema-plugins-iswc` |

**30 encargos encolados** el 11-dic-2026 con `node gestor.mjs encolar <enc> <carpeta> 32 rw <canonica> <depende>`.

No se pisan los encargos ya en cola (`idioma-*`, `consolidar-schemas`, `depurar-vendor`, `iswc-solo-cdn`,
`estructura-repos`): los nuevos dependen de ellos cuando tocan el mismo fichero, y cada brief avisa de que use
worktree si hay otro agente en esa carpeta.

## 8. Las reglas que no se rompen

1. Consumo **solo por CDN** con **pin SHA de 40 hex**; nada de `vendor` en las apps.
2. Cada componente conserva sus **cuatro ficheros** (`.ts`, `.scss`, `.md`, `.json`) y su demo.
3. **Medidas en `em`**; tokens `--iswc-*`; código en inglés y comentarios en español; una frase por línea.
4. Un repo que caduca **se aparta**, nunca se borra.
5. Un tag lo trae **un solo plugin**: el registro es la fuente y el catálogo lo vigila.
6. El kernel **no conoce** ninguna app: ni sus vistas, ni sus rutas, ni sus APIs.
