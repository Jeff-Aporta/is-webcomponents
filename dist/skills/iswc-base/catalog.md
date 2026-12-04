# Catálogo iswc-* (inventario completo)

Fuente viva: regenerar con `node scripts/sondas/sync-skill-catalog.mjs`.
Skill general: [SKILL.md](SKILL.md) · Runtime sin tag: [tools/runtime.md](tools/runtime.md).

## Categorías

| Carpeta | Propósito |
| --- | --- |
| `actions` | Acciones, comandos, menús |
| `charts` / `data-viz` | Series, distribuciones, mapas |
| `code` | Editor / visor de código |
| `data` | Grid, stats, transfer, kanban, pivot |
| `feedback` | Toast, tag, skeleton, progress, CDN snippet |
| `forms` | Captura y validación |
| `helpers` | Formato, observers, MD, popover, APIs módulo |
| `isp` | Layout/forms Acme (ISP) |
| `layout` | Regiones, dialog, drawer, demo, dock |
| `media` | Iconos, avatar, video |
| `navigation` | Tabs, tree, stepper, breadcrumb, carousel |
| `overlays` | Command palette, PDF, window |
| `preview` | Shell de galería (no producto) |
| `cdn` / `core` | Loader y base CE (sin tag de producto) |

## Módulos API (sin custom element)

| API / módulo | CDN o ruta | Resumen | Guía |
| --- | --- | --- | --- |
| `iswcLoader` | `core/loader.min.mjs` | Entry CDN: loadCSS*, load/ensure/has, pin, configure, espejos jsDelivr -> githack -> Pages, sheets, registerApp, SHA quemado. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md) |
| `IswcUi / Ui` | `helpers/ui.min.mjs` | html, adoptCss, define, css, el: primitivas de apps dominio. No es CE. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/ui.md) |
| `mdToHtml` | `helpers/md-lite.min.mjs` | Markdown -> HTML sin npm; fences codigo e iswc-* (y los diagramas del plugin `iswd-`). | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/utils/md-lite.md) |
| `resolveIswcFenceTag` | `helpers/md-iswc-fences.min.mjs` | Lang fence iswc-<kind> -> tag del diagrama del plugin (iswd-flowchart, iswd-er-diagram, ...). | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/utils/md-iswc-fences.md) |
| `hydrateMdEmbeds` | `helpers/md-hydrate.min.mjs` | Carga perezosa de los iswc-* que pusieron los renders por defecto del markdown. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/utils/md-hydrate.md) |
| `md-editor-api` | `helpers/md-editor-api.min.mjs` | CRUD/normalizacion para iswc-md-editor (endpoints, fieldMap, token). | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/utils/md-editor-api.md) |
| `IswcResponseCache` | `helpers/response-cache.min.mjs` | SWR IndexedDB: vivo/leer/guardar/invalidar; no bloquea el pintado. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/helpers/utils/response-cache.md) |
| `ai/motores` | `lib/ai/motores.min.mjs` | IA en el navegador sin UI: ejecutar(herramienta, entrada); 13 motores runonweb fuera de los barriles. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md) |
| `ai/descarga` | `lib/ai/descarga.min.mjs` | conDescarga: regla única para bajar un modelo (hasta 20 MB toast; más, modal); pospuesta, medidor. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md) |
| `ai/vector-local` | `lib/ai/vector-local.min.mjs` | vectorLocal, cargarCorpus, ordenarPorSentido: buscar por significado con el modelo multilingüe; null si no está. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md) |
| `ai/orden` | `lib/ai/orden.min.mjs` | ordenarAplanado: exactas primero, luego embeddings y léxico tolerante. Puro. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md) |
| `ai/aplanado` | `lib/ai/aplanado.min.mjs` | Reducción de vectores: aplanar, abrirCorpus, empacar; ajustar (PCA/LDA) en aplanado-ajuste para el build. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md) |
| `url-corta` | `core/url-corta.min.mjs` | initUrlCorta, detectarUrlCorta, resolverUrlCorta: al abrir la app con un enlace corto (#u-<codigo>), pregunta al server de la app y lleva al destino; si no sirve, muestra el estado con <iswc-empty-state>. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/urls-cortas/spec.md) |
| `sync-pins` | `scripts/sync-pins.mjs (repo)` | Tras commit del kit: propaga SHA a kit-pin / ISS / PIN (deno task sync:pins). | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/scripts/sync-pins.mjs) |

## Tags por categoría

### isp

| Doc | Tags |
| --- | --- |
| `isp/accordion-group.md` | `<iswc-accordion-group>` |
| `isp/block-layout.md` | `<iswc-block-layout>` |
| `isp/btn-ref.md` | `<iswc-btn-ref>` |
| `isp/catalogo-gen.md` | `<iswc-catalogo-gen>` |
| `isp/confirm-delete.md` | `<iswc-confirm-delete>` |
| `isp/flex-layout.md` | `<iswc-flex-layout>` |
| `isp/flex-options.md` | `<iswc-flex-options>` |
| `isp/float-card.md` | `<iswc-float-card>` |
| `isp/form.md` | `<iswc-form>` |
| `isp/modal-verificacion.md` | `<iswc-modal-verificacion>` |
| `isp/grid-layout.md` | `<iswc-grid-layout>` |
| `isp/heading.md` | `<iswc-heading>` |
| `isp/loading-overlay.md` | `<iswc-loading-overlay>` |
| `isp/text.md` | `<iswc-text>` |
| `isp/tree-view.md` | `<iswc-tree-view>` |

### actions

| Doc | Tags |
| --- | --- |
| `actions/button.md` | `<iswc-button>` |
| `actions/button-group.md` | `<iswc-button-group>` |
| `actions/copy-button.md` | `<iswc-copy-button>` |
| `actions/share-button.md` | `<iswc-share-button>` |
| `actions/check-icon-button.md` | `<iswc-check-icon-button>` |
| `actions/dropdown.md` | `<iswc-dropdown>` |
| `actions/dropdown-item.md` | `<iswc-dropdown-item>` |
| `actions/opciones.md` | `<iswc-opciones>` |
| `actions/opcion.md` | `<iswc-opcion>` |
| `actions/fab.md` | `<iswc-fab>` |
| `actions/context-menu.md` | `<iswc-context-menu>` |
| `actions/speed-dial.md` | `<iswc-speed-dial>` |
| `actions/speed-dial-action.md` | `<iswc-speed-dial-action>` |

### media

| Doc | Tags |
| --- | --- |
| `media/icon.md` | `<iswc-icon>` |
| `media/icon-explorer.md` | `<iswc-icon-explorer>` |
| [media/avatar.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/avatar.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-avatar>` |
| [media/theme-img.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/theme-img.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-theme-img>` |
| [media/figure.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/figure.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-figure>` |
| [media/video.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/video.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-video>` |
| [media/speech.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/speech.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-speech>` |
| [media/media-recorder.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/media-recorder.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-media-recorder>` |
| [media/video-playlist.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/video-playlist.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-video-playlist>` |
| [media/parallax-collage.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/parallax-collage.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-parallax-collage>` |
| [media/ai-tool.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/ai-tool.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-ai-tool>` |
| [media/person.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/person.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-person>` |
| [media/barcode.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/barcode.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-barcode>` |
| [media/barcode-scanner.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/barcode-scanner.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-barcode-scanner>` |
| [media/image-editor.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/image-editor.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-image-editor>` |
| [media/qrcode.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/media/qrcode.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-qrcode>` |

### feedback

| Doc | Tags |
| --- | --- |
| `feedback/spinner.md` | `<iswc-spinner>` |
| `feedback/badge.md` | `<iswc-badge>` |
| `feedback/tag.md` | `<iswc-tag>` |
| `feedback/skeleton.md` | `<iswc-skeleton>` |
| `feedback/progress-bar.md` | `<iswc-progress-bar>` |
| `feedback/progress-ring.md` | `<iswc-progress-ring>` |
| `feedback/theme-toggle.md` | `<iswc-theme-toggle>` |
| `feedback/prefs-clear.md` | `<iswc-prefs-clear>` |
| `feedback/toast.md` | `<iswc-toast>` |
| `feedback/toast-item.md` | `<iswc-toast-item>` |
| `feedback/tooltip.md` | `<iswc-tooltip>` |
| `feedback/cdn-snippet.md` | `<iswc-cdn-snippet>` |
| `feedback/popconfirm.md` | `<iswc-popconfirm>` |
| `feedback/confirm-modal.md` | `<iswc-confirm-modal>` |
| `feedback/stream-bubble.md` | `<iswc-stream-bubble>` |
| `feedback/status-pill.md` | `<iswc-status-pill>` |
| `feedback/loading.md` | `<iswc-loading>` |
| `feedback/empty-state.md` | `<iswc-empty-state>` |
| `feedback/palette-selector.md` | `<iswc-palette-selector>` |

### layout

| Doc | Tags |
| --- | --- |
| `layout/split-panel.md` | `<iswc-split-panel>` |
| `layout/main.md` | `<iswc-main>` |
| `layout/card.md` | `<iswc-card>` |
| `layout/callout.md` | `<iswc-callout>` |
| `layout/details.md` | `<iswc-details>` |
| `layout/dialog.md` | `<iswc-dialog>` |
| `layout/drawer.md` | `<iswc-drawer>` |
| `layout/login.md` | `<iswc-login>` |
| `layout/login-gate.md` | `<iswc-login-gate>` |
| `layout/login-dropdown.md` | `<iswc-login-dropdown>` |
| `layout/session-menu.md` | `<iswc-session-menu>` |
| `layout/app-shell.md` | `<iswc-app-shell>` |
| `layout/divider.md` | `<iswc-divider>` |
| `layout/scrollspy.md` | `<iswc-scrollspy>` |
| `layout/demo.md` | `<iswc-demo>` |
| `layout/page-header.md` | `<iswc-page-header>` |
| `layout/dock.md` | `<iswc-dock>` |
| `layout/dock-item.md` | `<iswc-dock-item>` |
| `layout/doc-layout.md` | `<iswc-doc-layout>` |
| `layout/md-docs-vault.md` | `<iswc-md-docs-vault>` |
| `layout/server-api-docs.md` | `<iswc-server-api-docs>` |

### helpers

| Doc | Tags |
| --- | --- |
| `helpers/popover.md` | `<iswc-popover>` |
| `helpers/ui.md` | `<iswc-ui>` |
| `helpers/lightbox.md` | `<iswc-lightbox>` |
| `helpers/relative-time.md` | `<iswc-relative-time>` |
| `helpers/format.md` | `<iswc-format>` |
| `helpers/observer.md` | `<iswc-observer>` |
| `helpers/wake-lock.md` | `<iswc-wake-lock>` |
| `helpers/offscreen-canvas.md` | `<iswc-offscreen-canvas>` |
| `helpers/format-date.md` | `<iswc-format-date>` |
| `helpers/format-number.md` | `<iswc-format-number>` |
| `helpers/format-bytes.md` | `<iswc-format-bytes>` |
| `helpers/intersection-observer.md` | `<iswc-intersection-observer>` |
| `helpers/mutation-observer.md` | `<iswc-mutation-observer>` |
| `helpers/resize-observer.md` | `<iswc-resize-observer>` |
| `helpers/md-render.md` | `<iswc-md-render>` |
| `helpers/md-editor.md` | `<iswc-md-editor>` |
| `helpers/floating.md` | `<iswc-floating>` |

### navigation

| Doc | Tags |
| --- | --- |
| `navigation/breadcrumb.md` | `<iswc-breadcrumb>` |
| `navigation/pager.md` | `<iswc-pager>` |
| `navigation/doc-index.md` | `<iswc-doc-index>` |
| `navigation/breadcrumb-item.md` | `<iswc-breadcrumb-item>` |
| `navigation/app-nav.md` | `<iswc-app-nav>` |
| `navigation/tab-group.md` | `<iswc-tab-group>`, `<iswc-tab>`, `<iswc-tab-panel>` |
| `navigation/scroller.md` | `<iswc-scroller>` |
| `navigation/carousel.md` | `<iswc-carousel>` |
| `navigation/carousel-item.md` | `<iswc-carousel-item>` |
| `navigation/tree.md` | `<iswc-tree>` |
| `navigation/tree-item.md` | `<iswc-tree-item>` |
| `navigation/stepper.md` | `<iswc-stepper>` |
| `navigation/stepper-step.md` | `<iswc-stepper-step>` |
| `navigation/pagination.md` | `<iswc-pagination>` |
| `navigation/mega-menu.md` | `<iswc-mega-menu>` |

### forms

| Doc | Tags |
| --- | --- |
| `forms/combobox.md` | `<iswc-combobox>` |
| `forms/option.md` | `<iswc-option>` |
| `forms/checkbox.md` | `<iswc-checkbox>` |
| `forms/switch.md` | `<iswc-switch>` |
| `forms/radio-group.md` | `<iswc-radio-group>` |
| `forms/radio.md` | `<iswc-radio>` |
| `forms/input.md` | `<iswc-input>` |
| `forms/textarea.md` | `<iswc-textarea>` |
| `forms/slider.md` | `<iswc-slider>` |
| `forms/rating.md` | `<iswc-rating>` |
| `forms/select.md` | `<iswc-select>` |
| `forms/color-picker.md` | `<iswc-color-picker>` |
| `forms/file-input.md` | `<iswc-file-input>` |
| `forms/date-picker.md` | `<iswc-date-picker>` |
| `forms/month-calendar.md` | `<iswc-month-calendar>` |
| `forms/year-calendar.md` | `<iswc-year-calendar>` |
| `forms/date-range-picker.md` | `<iswc-date-range-picker>` |
| `forms/time-clock.md` | `<iswc-time-clock>` |
| `forms/digital-clock.md` | `<iswc-digital-clock>` |
| `forms/date-field.md` | `<iswc-date-field>` |
| `forms/time-field.md` | `<iswc-time-field>` |
| `forms/date-time-field.md` | `<iswc-date-time-field>` |
| `forms/date-input.md` | `<iswc-date-input>` |
| `forms/time-input.md` | `<iswc-time-input>` |
| `forms/date-time-input.md` | `<iswc-date-time-input>` |
| `forms/date-range-input.md` | `<iswc-date-range-input>` |
| `forms/pin-input.md` | `<iswc-pin-input>` |
| `forms/tenant-selector.md` | `<iswc-tenant-selector>` |
| `forms/masked-input.md` | `<iswc-masked-input>` |
| `forms/inline-edit.md` | `<iswc-inline-edit>` |
| `forms/mention.md` | `<iswc-mention>` |
| `forms/duration-picker.md` | `<iswc-duration-picker>` |
| `forms/dropzone.md` | `<iswc-dropzone>` |
| `forms/full-calendar.md` | `<iswc-full-calendar>` |
| `forms/signature.md` | `<iswc-signature>` |
| `forms/rte.md` | `<iswc-rte>` |
| `forms/doc-editor.md` | `<iswc-doc-editor>` |

### code

| Doc | Tags |
| --- | --- |
| `code/code.md` | `<iswc-code>` |

### data

| Doc | Tags |
| --- | --- |
| [data/data-grid.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/data-grid.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-data-grid>` |
| [data/stat.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/stat.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-stat>` |
| [data/trace-log.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/trace-log.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-trace-log>` |
| [data/stat-group.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/stat-group.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-stat-group>` |
| [data/meta-list.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/meta-list.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-meta-list>` |
| [data/transfer.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/transfer.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-transfer>` |
| [data/transfer-item.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/transfer-item.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-transfer-item>` |
| [data/kanban.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/kanban.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-kanban>` |
| [data/kanban-column.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/kanban-column.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-kanban-column>` |
| [data/kanban-card.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/kanban-card.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-kanban-card>` |
| [data/pivot-table.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/pivot-table.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-pivot-table>` |
| [data/spreadsheet.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/spreadsheet.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-spreadsheet>` |
| [data/ag-grid.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/ag-grid.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-ag-grid>` |

### data-viz

| Doc | Tags |
| --- | --- |
| [charts/chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-chart>` |
| [charts/bar-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/bar-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-bar-chart>` |
| [charts/line-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/line-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-line-chart>` |
| [charts/pie-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/pie-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-pie-chart>` |
| [charts/doughnut-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/doughnut-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-doughnut-chart>` |
| [charts/radar-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/radar-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-radar-chart>` |
| [charts/polar-area-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/polar-area-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-polar-area-chart>` |
| [charts/scatter-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/scatter-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-scatter-chart>` |
| [charts/bubble-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/bubble-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-bubble-chart>` |
| [charts/sparkline.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/sparkline.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-sparkline>` |
| [charts/waterfall-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/waterfall-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-waterfall-chart>` |
| [charts/funnel-chart.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/funnel-chart.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-funnel-chart>` |
| [charts/treemap.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/charts/treemap.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-treemap>` |
| [data/gauge.md](https://github.com/Jeff-Aporta/iswc-datos/blob/main/src/js/components/iswdt/data/gauge.md) · plugin `Jeff-Aporta/iswc-datos` | `<iswc-gauge>` |
| [data-viz/heatmap.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/data-viz/heatmap.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-heatmap>` |
| [data-viz/maps.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/data-viz/maps.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-maps>` |
| [data-viz/map-marker.md](https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/src/js/components/iswd/data-viz/map-marker.md) · plugin `Jeff-Aporta/iswc-diagrams` | `<iswc-map-marker>` |

### overlays

| Doc | Tags |
| --- | --- |
| `overlays/json-dialog.md` | `<iswc-json-dialog>` |
| `overlays/semantic-search.md` | `<iswc-semantic-search>` |
| `overlays/command-palette.md` | `<iswc-command-palette>` |
| `overlays/window.md` | `<iswc-window>` |
| [overlays/pdf-viewer.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/overlays/pdf-viewer.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-pdf-viewer>` |

### files

| Doc | Tags |
| --- | --- |
| [files/txt-view.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/txt-view.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-txt-view>` |
| [files/txt-edit.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/txt-edit.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-txt-edit>` |
| [files/csv-view.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/csv-view.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-csv-view>` |
| [files/csv-edit.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/csv-edit.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-csv-edit>` |
| [files/docx-view.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/docx-view.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-docx-view>` |
| [files/pptx-view.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/pptx-view.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-pptx-view>` |
| [files/file-view.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/file-view.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-file-view>` |
| [files/file-edit.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/files/file-edit.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-file-edit>` |

### preview

| Doc | Tags |
| --- | --- |
| `layout/preview-component.md` | `<iswc-preview-component>` |
| `layout/doc-demo.md` | `<iswc-doc-demo>` |
| `layout/preview-controls.md` | `<iswc-preview-controls>` |
| `preview/playground.md` | `<iswc-playground>` |
| `preview/slots-pg.md` | `<iswc-slots-pg>` |
| `preview/examples-carousel.md` | `<iswc-examples-carousel>` |
| `preview/demo-section.md` | `<iswc-demo-section>` |

## Plugins del ecosistema

Componentes que ya NO viven en el kit: los publica otra LIB y el kit los carga por el loader.

| Plugin | Repo | Tags |
| --- | --- | --- |
| `iswc-medios` | [Jeff-Aporta/iswc-medios](https://github.com/Jeff-Aporta/iswc-medios) | `iswc-ai-tool`, `iswc-avatar`, `iswc-barcode-scanner`, `iswc-barcode`, `iswc-figure`, `iswc-image-editor`, `iswc-media-recorder`, `iswc-parallax-collage`, `iswc-person`, `iswc-qrcode`, `iswc-speech`, `iswc-theme-img`, `iswc-video-playlist`, `iswc-video`, `iswc-csv-edit`, `iswc-csv-view`, `iswc-docx-view`, `iswc-file-edit`, `iswc-file-view`, `iswc-pptx-view`, `iswc-txt-edit`, `iswc-txt-view`, `iswc-pdf-viewer` |
| `iswc-datos` | [Jeff-Aporta/iswc-datos](https://github.com/Jeff-Aporta/iswc-datos) | `iswc-ag-grid`, `iswc-data-grid`, `iswc-gauge`, `iswc-kanban`, `iswc-meta-list`, `iswc-pivot-table`, `iswc-spreadsheet`, `iswc-stat-group`, `iswc-stat`, `iswc-trace-log`, `iswc-transfer`, `iswc-kanban-card`, `iswc-kanban-column`, `iswc-transfer-item` |
| `diagrams` | [Jeff-Aporta/iswc-diagrams](https://github.com/Jeff-Aporta/iswc-diagrams) ([docs](https://github.com/Jeff-Aporta/iswc-diagrams/tree/main/src/js/components/iswd)) | `iswc-bar-chart`, `iswc-bubble-chart`, `iswc-chart`, `iswc-doughnut-chart`, `iswc-funnel-chart`, `iswc-heatmap`, `iswc-line-chart`, `iswc-map-marker`, `iswc-maps`, `iswc-pie-chart`, `iswc-polar-area-chart`, `iswc-radar-chart`, `iswc-scatter-chart`, `iswc-sparkline`, `iswc-treemap`, `iswc-waterfall-chart`, `iswd-block-diagram`, `iswd-class-diagram`, `iswd-component-diagram`, `iswd-diagram-lightbox`, `iswd-er-diagram`, `iswd-er-editor`, `iswd-flowchart`, `iswd-gantt`, `iswd-journey-map`, `iswd-mindmap`, `iswd-org-chart`, `iswd-quadrant-chart`, `iswd-sankey-diagram`, `iswd-sequence-diagram`, `iswd-state-diagram`, `iswd-swimlane-diagram`, `iswd-timeline`, `iswd-use-case-diagram`, `iswd-venn-diagram` |

