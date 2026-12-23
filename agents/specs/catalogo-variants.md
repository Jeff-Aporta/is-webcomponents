# Catálogo común de variants (auditoría 10-dic-2026)

## Qué

Todo componente con **superficie propia** (fondo o borde que el consumidor ubica en su diseño) acepta
`variant` con el **mismo catálogo**. Las variantes son solo CSS y el tono sale del color del componente
(`color` / `accent`; brand si no tiene):

| variant | aspecto |
| --- | --- |
| `plain` | transparente, sin marco; el color solo en detalles |
| `outlined` | transparente con borde |
| `soft` | teñido suave del tono, sin borde |
| `filled` | superficie sólida (neutra) o relleno del tono si el componente tiene color |
| `filled-outlined` | teñido + borde del tono |
| `accent` | superficie + barra del tono (el lado de la barra sin redondeo) |

Los controles de formulario tienen su propio catálogo, más corto: `outlined` (default) · `filled` ·
`underlined` · `plain`. Los botones mantienen el suyo: `filled` · `outlined` · `soft` · `soft-filled` ·
`ghost` · `plain` · `text` · `glyph` · `row`.

## Auditoría: 154 componentes

### Ya cumplen

iswc-card, iswc-callout, iswc-details, iswc-kanban (+ column), iswc-stat, iswc-transfer.

### Cumplen a medias (completar el catálogo)

| componente | tiene | falta |
| --- | --- | --- |
| iswc-data-grid | plain (default), outlined, filled | soft, filled-outlined, accent |
| iswc-badge | accent, filled, outlined | plain, soft, filled-outlined |
| iswc-tag | accent, filled, outlined, filled-outlined (default) | plain, soft |
| iswc-input / textarea / select / combobox | outlined, filled, underlined | plain |

### Implementar el catálogo de superficies

| prioridad | componentes | default propuesto |
| --- | --- | --- |
| 1 · datos | iswc-ag-grid, iswc-pivot-table, iswc-spreadsheet, iswc-trace-log, iswc-meta-list, iswc-stat-group (lo propaga a sus stat) | plain (tablas), filled (stat-group) |
| 1 · feedback | iswc-toast-item, iswc-status-pill, iswc-stream-bubble, iswc-empty-state | accent (toast), soft (pill), filled (bubble), outlined (empty-state) |
| 2 · gráficas | iswc-chart y sus tipos, iswc-treemap, iswc-heatmap, iswc-gauge, iswc-sparkline, iswc-maps | plain (gráfica sin caja); filled/outlined la enmarcan |
| 2 · contenido | iswc-code, iswc-cdn-snippet, iswc-figure, iswc-float-card, iswc-kanban-card, iswc-file-view, iswc-csv-view, iswc-dropzone | filled (code/snippet), outlined (resto) |
| 3 · navegación | iswc-stepper, iswc-carousel, iswc-tab-group, iswc-pagination | plain |

### Implementar el catálogo de controles (`outlined` · `filled` · `underlined` · `plain`)

iswc-date-input / time-input / datetime-input / date-range-input (picker-element), iswc-color-picker,
iswc-pin-input, iswc-masked-input, iswc-inline-edit, iswc-mention, iswc-file-input, iswc-rte,
iswc-doc-editor, iswc-duration-picker.

### Heredar el catálogo de botones

iswc-button-group (lo propaga a sus botones), iswc-speed-dial, iswc-fab, iswc-copy-button,
iswc-share-button, iswc-check-icon-button. Todos aceptan los mismos `variant` y `color` que iswc-button.

### No llevan variants (y por qué)

- **Capas y paneles flotantes** (iswc-dropdown, iswc-context-menu, iswc-popconfirm,
  iswc-command-palette, iswc-tooltip, los paneles de date/time picker, iswc-confirm-modal,
  iswc-dialog, iswc-drawer): su superficie es la capa del tema. Se ajustan con tokens. El diálogo ya
  tiene `backdrop-variant` (none/blur/dim), que es otro eje.
- **Estructura de app** (iswc-app-shell, iswc-doc-layout, iswc-dock, iswc-app-nav, iswc-main,
  iswc-split-panel, iswc-page-header, layouts): son el lienzo y no una pieza sobre él.
- **Controles atómicos** (checkbox, radio, switch, slider, rating, time-range-dial): se ajustan con
  `color` y el tamaño por `font-size`.
- **Indicadores** (spinner, progress-bar, progress-ring, skeleton, loading): `color` basta.
- **Medios** (video, avatar, qrcode, barcode, image-editor, pdf-viewer): se enmarcan con iswc-card.

### Nombres fuera del catálogo (renombrar)

| componente | hoy | cambio |
| --- | --- | --- |
| iswc-dropdown | `variant="basic"` | `variant="plain"` |
| iswc-heading | gradient, pattern, glow, outlined, shadow, highlight | son efectos, no superficies: pasar a `effect`; conservar `variant` como alias un ciclo |
| iswc-mega-menu, iswc-video-playlist | `variant="text"` | `plain` |

## Guardián

Guardián: [`agents/tests/governance/components/catalog-variants.test.ts`](../tests/gobernanza/catalog-variants.test.ts) (V1 los componentes que el spec da por buenos existen en el manifest del núcleo o en el registro de plugins; V2 el spec declara el catálogo común y a su guardián). Lo que exige cada componente (que acepte de verdad el catálogo) lo verifica el guardián de la LIB que lo trae.
