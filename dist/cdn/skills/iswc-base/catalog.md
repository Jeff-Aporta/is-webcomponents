# Catálogo iswc-* (inventario completo)

Fuente viva: regenerar con `node agents/scripts/sondas/sync-skill-catalog.mjs`.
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
| `cargar-controllers` | `core/cargar-controllers.min.mjs` | cargarControllers(api, opciones): carga los controllers de cliente que sirve el API (GET {api}/public-controllers), los cachea por version y avisa cuando la version cambia en caliente. | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/public-controllers/spec.md) |
| `sync-pins` | `agents/scripts/sync-pins.mjs (repo)` | Tras commit del kit: propaga SHA a kit-pin / ISS / PIN (deno task sync:pins). | [docs](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/scripts/sync-pins.mjs) |

## Tags por categoría

### isp

| Doc | Tags |
| --- | --- |
| [isp/accordion-group.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/accordion-group.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-accordion-group>` |
| [isp/block-layout.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/block-layout.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-block-layout>` |
| [isp/btn-ref.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/btn-ref.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-btn-ref>` |
| [isp/catalogo-gen.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/catalogo-gen.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-catalogo-gen>` |
| [isp/confirm-delete.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/confirm-delete.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-confirm-delete>` |
| [isp/flex-layout.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/flex-layout.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-flex-layout>` |
| [isp/flex-options.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/flex-options.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-flex-options>` |
| [isp/float-card.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/float-card.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-float-card>` |
| [isp/form.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/form.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-form>` |
| [isp/modal-verificacion.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/modal-verificacion.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-modal-verificacion>` |
| [isp/grid-layout.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/grid-layout.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-grid-layout>` |
| [isp/heading.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/heading.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-heading>` |
| [isp/loading-overlay.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/loading-overlay.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-loading-overlay>` |
| [isp/text.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/text.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-text>` |
| [isp/tree-view.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/isp/tree-view.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tree-view>` |

### actions

| Doc | Tags |
| --- | --- |
| [actions/button.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/button.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-button>` |
| [actions/button-group.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/button-group.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-button-group>` |
| [actions/copy-button.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/copy-button.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-copy-button>` |
| [actions/share-button.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/share-button.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-share-button>` |
| [actions/check-icon-button.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/check-icon-button.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-check-icon-button>` |
| [actions/dropdown.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/dropdown.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-dropdown>` |
| [actions/dropdown-item.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/dropdown-item.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-dropdown-item>` |
| [actions/opciones.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/opciones.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-opciones>` |
| [actions/opcion.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/opcion.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-opcion>` |
| [actions/fab.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/fab.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-fab>` |
| [actions/context-menu.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/context-menu.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-context-menu>` |
| [actions/speed-dial.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/speed-dial.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-speed-dial>` |
| [actions/speed-dial-action.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/actions/speed-dial-action.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-speed-dial-action>` |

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
| [feedback/spinner.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/spinner.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-spinner>` |
| [feedback/badge.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/badge.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-badge>` |
| [feedback/tag.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/tag.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tag>` |
| [feedback/skeleton.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/skeleton.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-skeleton>` |
| [feedback/progress-bar.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/progress-bar.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-progress-bar>` |
| [feedback/progress-ring.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/progress-ring.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-progress-ring>` |
| [feedback/theme-toggle.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/theme-toggle.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-theme-toggle>` |
| [feedback/prefs-clear.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/prefs-clear.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-prefs-clear>` |
| [feedback/toast.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/toast.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-toast>` |
| [feedback/toast-item.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/toast-item.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-toast-item>` |
| [feedback/tooltip.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/tooltip.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tooltip>` |
| [feedback/cdn-snippet.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/cdn-snippet.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-cdn-snippet>` |
| [feedback/popconfirm.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/popconfirm.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-popconfirm>` |
| [feedback/confirm-modal.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/confirm-modal.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-confirm-modal>` |
| [feedback/stream-bubble.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/stream-bubble.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-stream-bubble>` |
| [feedback/status-pill.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/status-pill.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-status-pill>` |
| [feedback/loading.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/loading.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-loading>` |
| [feedback/empty-state.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/empty-state.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-empty-state>` |
| [feedback/palette-selector.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/feedback/palette-selector.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-palette-selector>` |

### layout

| Doc | Tags |
| --- | --- |
| [layout/split-panel.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/split-panel.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-split-panel>` |
| [layout/main.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/main.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-main>` |
| [layout/card.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/card.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-card>` |
| [layout/callout.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/callout.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-callout>` |
| [layout/details.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/details.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-details>` |
| [layout/dialog.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/dialog.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-dialog>` |
| [layout/drawer.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/drawer.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-drawer>` |
| [layout/login.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/login.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-login>` |
| [layout/login-gate.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/login-gate.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-login-gate>` |
| [layout/login-dropdown.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/login-dropdown.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-login-dropdown>` |
| [layout/session-menu.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/session-menu.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-session-menu>` |
| [layout/app-shell.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/app-shell.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-app-shell>` |
| [layout/divider.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/divider.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-divider>` |
| [layout/scrollspy.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/scrollspy.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-scrollspy>` |
| [layout/demo.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/demo.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-demo>` |
| [layout/page-header.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/page-header.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-page-header>` |
| [layout/dock.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/dock.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-dock>` |
| [layout/dock-item.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/dock-item.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-dock-item>` |
| [layout/doc-layout.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/doc-layout.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-doc-layout>` |
| [layout/md-docs-vault.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/md-docs-vault.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-md-docs-vault>` |
| [layout/server-api-docs.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/server-api-docs.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-server-api-docs>` |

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
| [navigation/breadcrumb.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/breadcrumb.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-breadcrumb>` |
| [navigation/pager.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/pager.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-pager>` |
| [navigation/doc-index.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/doc-index.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-doc-index>` |
| [navigation/breadcrumb-item.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/breadcrumb-item.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-breadcrumb-item>` |
| [navigation/app-nav.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/app-nav.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-app-nav>` |
| [navigation/tab-group.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/tab-group.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tab-group>` |
| [navigation/tab.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/tab.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tab>` |
| [navigation/tab-panel.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/tab-panel.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tab-panel>` |
| [navigation/scroller.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/scroller.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-scroller>` |
| [navigation/carousel.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/carousel.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-carousel>` |
| [navigation/carousel-item.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/carousel-item.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-carousel-item>` |
| [navigation/tree.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/tree.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tree>` |
| [navigation/tree-item.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/tree-item.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tree-item>` |
| [navigation/stepper.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/stepper.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-stepper>` |
| [navigation/stepper-step.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/stepper-step.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-stepper-step>` |
| [navigation/pagination.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/pagination.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-pagination>` |
| [navigation/mega-menu.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/navigation/mega-menu.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-mega-menu>` |

### forms

| Doc | Tags |
| --- | --- |
| [forms/combobox.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/combobox.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-combobox>` |
| [forms/option.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/option.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-option>` |
| [forms/checkbox.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/checkbox.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-checkbox>` |
| [forms/switch.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/switch.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-switch>` |
| [forms/radio-group.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/radio-group.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-radio-group>` |
| [forms/radio.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/radio.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-radio>` |
| [forms/input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-input>` |
| [forms/textarea.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/textarea.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-textarea>` |
| [forms/slider.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/slider.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-slider>` |
| [forms/rating.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/rating.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-rating>` |
| [forms/select.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/select.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-select>` |
| [forms/color-picker.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/color-picker.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-color-picker>` |
| [forms/file-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/file-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-file-input>` |
| [forms/date-picker.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-picker.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-picker>` |
| [forms/month-calendar.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/month-calendar.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-month-calendar>` |
| [forms/year-calendar.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/year-calendar.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-year-calendar>` |
| [forms/date-range-picker.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-range-picker.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-range-picker>` |
| [forms/time-clock.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/time-clock.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-time-clock>` |
| [forms/digital-clock.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/digital-clock.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-digital-clock>` |
| [forms/date-field.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-field.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-field>` |
| [forms/time-field.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/time-field.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-time-field>` |
| [forms/date-time-field.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-time-field.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-time-field>` |
| [forms/date-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-input>` |
| [forms/time-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/time-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-time-input>` |
| [forms/date-time-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-time-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-time-input>` |
| [forms/date-range-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/date-range-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-date-range-input>` |
| [forms/pin-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/pin-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-pin-input>` |
| [forms/tenant-selector.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/tenant-selector.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-tenant-selector>` |
| [forms/masked-input.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/masked-input.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-masked-input>` |
| [forms/inline-edit.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/inline-edit.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-inline-edit>` |
| [forms/mention.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/mention.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-mention>` |
| [forms/duration-picker.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/duration-picker.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-duration-picker>` |
| [forms/dropzone.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/dropzone.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-dropzone>` |
| [forms/full-calendar.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/full-calendar.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-full-calendar>` |
| [forms/signature.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/signature.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-signature>` |
| [forms/rte.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/rte.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-rte>` |
| [forms/doc-editor.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/forms/doc-editor.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-doc-editor>` |

### code

| Doc | Tags |
| --- | --- |
| [code/code.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/code/code.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-code>` |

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
| [overlays/json-dialog.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/overlays/json-dialog.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-json-dialog>` |
| [overlays/semantic-search.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/overlays/semantic-search.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-semantic-search>` |
| [overlays/command-palette.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/overlays/command-palette.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-command-palette>` |
| [overlays/pdf-viewer.md](https://github.com/Jeff-Aporta/iswc-medios/blob/main/src/js/components/iswm/overlays/pdf-viewer.md) · plugin `Jeff-Aporta/iswc-medios` | `<iswc-pdf-viewer>` |
| [overlays/window.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/overlays/window.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-window>` |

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
| `preview/playground.md` | `<iswc-playground>` |
| `preview/slots-pg.md` | `<iswc-slots-pg>` |
| `preview/examples-carousel.md` | `<iswc-examples-carousel>` |
| `preview/demo-section.md` | `<iswc-demo-section>` |
| [layout/preview-component.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/preview-component.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-preview-component>` |
| [layout/doc-demo.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/doc-demo.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-doc-demo>` |
| [layout/preview-controls.md](https://github.com/Jeff-Aporta/iswc-ui/blob/main/src/js/components/iswu/layout/preview-controls.md) · plugin `Jeff-Aporta/iswc-ui` | `<iswc-preview-controls>` |

## Plugins del ecosistema

Componentes que ya NO viven en el kit: los publica otra LIB y el kit los carga por el loader.

| Plugin | Repo | Tags |
| --- | --- | --- |
| `crm` | [Jeff-Aporta/muestralo-crm](https://github.com/Jeff-Aporta/muestralo-crm) ([docs](https://github.com/Jeff-Aporta/muestralo-crm/tree/main/https://github.com/Jeff-Aporta/muestralo-crm/blob/main/CONTEXTO-AGENTES.md,https://github.com/Jeff-Aporta/muestralo-crm/blob/main/front-crm/AGENTS.md)) | `crm-acceso`, `crm-reportar-error`, `crm-notificaciones`, `crm-app`, `crm-demo`, `crm-chat-modo`, `crm-chat-mensaje`, `crm-chat-borrador`, `crm-chat-compositor`, `crm-chat-contacto`, `crm-chat-observaciones`, `crm-chat-conversacion`, `crm-chat-bandeja`, `crm-chat-adjuntos`, `crm-chat-presentador`, `crm-chat`, `crm-contactos`, `crm-tiquetes`, `crm-empresa`, `crm-pagos-wompi`, `crm-pagos-transacciones`, `crm-dashboard`, `crm-errores`, `crm-salud`, `crm-acceso-telefono`, `crm-legal` |
| `muestralo-cli` | [Jeff-Aporta/muestralo-cli](https://github.com/Jeff-Aporta/muestralo-cli) ([docs](https://github.com/Jeff-Aporta/muestralo-cli/tree/main/https://github.com/Jeff-Aporta/muestralo-cli/blob/main/AGENTS.md,https://github.com/Jeff-Aporta/muestralo-cli/blob/main/specs/FOUNDATION.md)) | `m2-app`, `m2-asistencia`, `m2-boton-whatsapp`, `m2-calificar`, `m2-carrito`, `m2-catalogo`, `m2-chat`, `m2-checkout`, `m2-estado-pedido`, `m2-fuera-servicio`, `m2-hero`, `m2-item-card`, `m2-item-detalle`, `m2-pago`, `m2-perfil`, `m2-recomendados`, `m2-reserva`, `m2-seccion`, `m2-vista-catalogo`, `m2-vista-carrito`, `m2-vista-checkout`, `m2-vista-cobro`, `m2-vista-pago`, `m2-vista-pedido`, `m2-vista-reserva` |
| `iswc-medios` | [Jeff-Aporta/iswc-medios](https://github.com/Jeff-Aporta/iswc-medios) ([docs](https://github.com/Jeff-Aporta/iswc-medios/tree/main/https://github.com/Jeff-Aporta/iswc-medios/blob/main/AGENTS.md,https://github.com/Jeff-Aporta/iswc-medios/blob/main/README.md)) | `iswc-ai-tool`, `iswc-avatar`, `iswc-barcode-scanner`, `iswc-barcode`, `iswc-figure`, `iswc-image-editor`, `iswc-media-recorder`, `iswc-parallax-collage`, `iswc-person`, `iswc-qrcode`, `iswc-speech`, `iswc-theme-img`, `iswc-video-playlist`, `iswc-video`, `iswc-csv-edit`, `iswc-csv-view`, `iswc-docx-view`, `iswc-file-edit`, `iswc-file-view`, `iswc-pptx-view`, `iswc-txt-edit`, `iswc-txt-view`, `iswc-pdf-viewer` |
| `iswc-datos` | [Jeff-Aporta/iswc-datos](https://github.com/Jeff-Aporta/iswc-datos) ([docs](https://github.com/Jeff-Aporta/iswc-datos/tree/main/https://github.com/Jeff-Aporta/iswc-datos/blob/main/AGENTS.md,https://github.com/Jeff-Aporta/iswc-datos/blob/main/README.md)) | `iswc-ag-grid`, `iswc-data-grid`, `iswc-gauge`, `iswc-kanban`, `iswc-meta-list`, `iswc-pivot-table`, `iswc-spreadsheet`, `iswc-stat-group`, `iswc-stat`, `iswc-trace-log`, `iswc-transfer`, `iswc-kanban-card`, `iswc-kanban-column`, `iswc-transfer-item` |
| `diagrams` | [Jeff-Aporta/iswc-diagrams](https://github.com/Jeff-Aporta/iswc-diagrams) ([docs](https://github.com/Jeff-Aporta/iswc-diagrams/tree/main/https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/AGENTS.md,https://github.com/Jeff-Aporta/iswc-diagrams/blob/main/README.md)) | `iswc-bar-chart`, `iswc-bubble-chart`, `iswc-chart`, `iswc-doughnut-chart`, `iswc-funnel-chart`, `iswc-heatmap`, `iswc-line-chart`, `iswc-map-marker`, `iswc-maps`, `iswc-pie-chart`, `iswc-polar-area-chart`, `iswc-radar-chart`, `iswc-scatter-chart`, `iswc-sparkline`, `iswc-treemap`, `iswc-waterfall-chart`, `iswd-flowchart`, `iswd-sequence-diagram`, `iswd-diagram-lightbox`, `iswd-class-diagram`, `iswd-state-diagram`, `iswd-er-diagram`, `iswd-block-diagram`, `iswd-component-diagram`, `iswd-mindmap`, `iswd-gantt`, `iswd-timeline`, `iswd-org-chart`, `iswd-sankey-diagram`, `iswd-quadrant-chart`, `iswd-venn-diagram`, `iswd-use-case-diagram`, `iswd-swimlane-diagram`, `iswd-journey-map`, `iswd-er-editor` |
| `iswc-ui` | [Jeff-Aporta/iswc-ui](https://github.com/Jeff-Aporta/iswc-ui) ([docs](https://github.com/Jeff-Aporta/iswc-ui/tree/main/https://github.com/Jeff-Aporta/iswc-ui/blob/main/AGENTS.md,https://github.com/Jeff-Aporta/iswc-ui/blob/main/README.md)) | `iswc-button-group`, `iswc-button`, `iswc-check-icon-button`, `iswc-context-menu`, `iswc-copy-button`, `iswc-dropdown-item`, `iswc-dropdown`, `iswc-fab`, `iswc-opciones`, `iswc-share-button`, `iswc-speed-dial`, `iswc-code`, `iswc-badge`, `iswc-cdn-snippet`, `iswc-confirm-modal`, `iswc-empty-state`, `iswc-loading`, `iswc-palette-selector`, `iswc-popconfirm`, `iswc-prefs-clear`, `iswc-progress-bar`, `iswc-progress-ring`, `iswc-skeleton`, `iswc-spinner`, `iswc-status-pill`, `iswc-stream-bubble`, `iswc-tag`, `iswc-theme-toggle`, `iswc-toast-item`, `iswc-toast`, `iswc-tooltip`, `iswc-checkbox`, `iswc-color-picker`, `iswc-combobox`, `iswc-date-picker`, `iswc-date-range-picker`, `iswc-digital-clock`, `iswc-doc-editor`, `iswc-dropzone`, `iswc-duration-picker`, `iswc-file-input`, `iswc-full-calendar`, `iswc-inline-edit`, `iswc-input`, `iswc-masked-input`, `iswc-mention`, `iswc-month-calendar`, `iswc-option`, `iswc-pin-input`, `iswc-radio-group`, `iswc-radio`, `iswc-rating`, `iswc-rte`, `iswc-select`, `iswc-signature`, `iswc-slider`, `iswc-switch`, `iswc-tenant-selector`, `iswc-textarea`, `iswc-time-clock`, `iswc-year-calendar`, `iswc-accordion-group`, `iswc-block-layout`, `iswc-btn-ref`, `iswc-catalogo-gen`, `iswc-confirm-delete`, `iswc-flex-layout`, `iswc-flex-options`, `iswc-float-card`, `iswc-form`, `iswc-grid-layout`, `iswc-heading`, `iswc-loading-overlay`, `iswc-modal-verificacion`, `iswc-text`, `iswc-tree-view`, `iswc-app-shell`, `iswc-callout`, `iswc-card`, `iswc-demo`, `iswc-details`, `iswc-dialog`, `iswc-divider`, `iswc-doc-demo`, `iswc-doc-layout`, `iswc-dock`, `iswc-drawer`, `iswc-login-dropdown`, `iswc-login-gate`, `iswc-login`, `iswc-main`, `iswc-md-docs-vault`, `iswc-page-header`, `iswc-preview-component`, `iswc-preview-controls`, `iswc-scrollspy`, `iswc-server-api-docs`, `iswc-session-menu`, `iswc-split-panel`, `iswc-app-nav`, `iswc-breadcrumb-item`, `iswc-breadcrumb`, `iswc-carousel`, `iswc-doc-index`, `iswc-mega-menu`, `iswc-pager`, `iswc-pagination`, `iswc-scroller`, `iswc-stepper`, `iswc-tab-group`, `iswc-tree`, `iswc-command-palette`, `iswc-json-dialog`, `iswc-semantic-search`, `iswc-window`, `iswc-opcion`, `iswc-speed-dial-action`, `iswc-date-field`, `iswc-date-input`, `iswc-date-range-input`, `iswc-date-time-field`, `iswc-date-time-input`, `iswc-time-field`, `iswc-time-input`, `iswc-dock-item`, `iswc-carousel-item`, `iswc-stepper-step`, `iswc-tab-panel`, `iswc-tab`, `iswc-tree-item` |

