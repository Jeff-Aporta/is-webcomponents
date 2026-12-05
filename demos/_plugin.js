// @contexto INDICE.md · demos/README.md
/**
 * _plugin.js — los componentes de INTERFAZ ya no son del kit: los dominios de interfaz (actions, code, feedback,
 * forms, isp, layout, navigation y overlays) los publica la LIB `iswc-ui` y se cargan como PLUGIN con
 * `iswcLoader.loadPlugin`, fijados por SHA (el SHA vive aquí, en un solo sitio; `deno task shas` dice cuál es el
 * último). Cada demo muestra de dónde sale el componente: repo, SHA y enlace.
 *
 * La LIB publica sus componentes con el nombre del kit (`iswc-*`): por eso declara `registra` (los tags que
 * registra) y su prefijo propio es `iswu-`, el de su loader (`iswuLoader.min.mjs`).
 */
import { iswcLoader as L } from '../dist/cdn/core/loader.min.mjs';

export const PLUGIN = {
  app: 'iswc-ui',
  repo: 'Jeff-Aporta/iswc-ui',
  sha: '3cb5bad2170fe84c9894d54ed01cf3b3c3d25736',
  prefijo: 'iswu-',
  // Los tags que registra la LIB (los `iswc-*` que ya no viven en el kit): el enrutador los necesita para saber
  // de qué plugin sale cada uno.
  registra: [
    'iswc-button-group', 'iswc-button', 'iswc-check-icon-button', 'iswc-context-menu', 'iswc-copy-button',
    'iswc-dropdown-item', 'iswc-dropdown', 'iswc-fab', 'iswc-opcion', 'iswc-opciones',
    'iswc-share-button', 'iswc-speed-dial-action', 'iswc-speed-dial', 'iswc-code', 'iswc-badge',
    'iswc-cdn-snippet', 'iswc-confirm-modal', 'iswc-empty-state', 'iswc-loading', 'iswc-palette-selector',
    'iswc-popconfirm', 'iswc-prefs-clear', 'iswc-progress-bar', 'iswc-progress-ring', 'iswc-skeleton',
    'iswc-spinner', 'iswc-status-pill', 'iswc-stream-bubble', 'iswc-tag', 'iswc-theme-toggle',
    'iswc-toast-item', 'iswc-toast', 'iswc-tooltip', 'iswc-checkbox', 'iswc-color-picker',
    'iswc-combobox', 'iswc-date-field', 'iswc-date-input', 'iswc-date-picker', 'iswc-date-range-input',
    'iswc-date-range-picker', 'iswc-date-time-field', 'iswc-date-time-input', 'iswc-digital-clock', 'iswc-doc-editor',
    'iswc-dropzone', 'iswc-duration-picker', 'iswc-file-input', 'iswc-full-calendar', 'iswc-inline-edit',
    'iswc-input', 'iswc-masked-input', 'iswc-mention', 'iswc-month-calendar', 'iswc-option',
    'iswc-pin-input', 'iswc-radio-group', 'iswc-radio', 'iswc-rating', 'iswc-rte',
    'iswc-select', 'iswc-signature', 'iswc-slider', 'iswc-switch', 'iswc-tenant-selector',
    'iswc-textarea', 'iswc-time-clock', 'iswc-time-field', 'iswc-time-input', 'iswc-year-calendar',
    'iswc-accordion-group', 'iswc-block-layout', 'iswc-btn-ref', 'iswc-catalogo-gen', 'iswc-confirm-delete',
    'iswc-flex-layout', 'iswc-flex-options', 'iswc-float-card', 'iswc-form', 'iswc-grid-layout',
    'iswc-heading', 'iswc-loading-overlay', 'iswc-modal-verificacion', 'iswc-text', 'iswc-tree-view',
    'iswc-app-shell', 'iswc-callout', 'iswc-card', 'iswc-demo', 'iswc-details',
    'iswc-dialog', 'iswc-divider', 'iswc-doc-demo', 'iswc-doc-layout', 'iswc-dock-item',
    'iswc-dock', 'iswc-drawer', 'iswc-login-dropdown', 'iswc-login-gate', 'iswc-login',
    'iswc-main', 'iswc-md-docs-vault', 'iswc-page-header', 'iswc-preview-component', 'iswc-preview-controls',
    'iswc-scrollspy', 'iswc-server-api-docs', 'iswc-session-menu', 'iswc-split-panel', 'iswc-app-nav',
    'iswc-breadcrumb-item', 'iswc-breadcrumb', 'iswc-carousel-item', 'iswc-carousel', 'iswc-doc-index',
    'iswc-mega-menu', 'iswc-pager', 'iswc-pagination', 'iswc-scroller', 'iswc-stepper-step',
    'iswc-stepper', 'iswc-tab-group', 'iswc-tab-panel', 'iswc-tab', 'iswc-tree-item',
    'iswc-tree', 'iswc-command-palette', 'iswc-json-dialog', 'iswc-semantic-search', 'iswc-window',
  ],
};

/** Carga el plugin con los tags del demo y pinta el aviso de origen. Devuelve la info de `loadPlugin`. */
export async function cargarUI(tags) {
  // El aviso se pinta con `<iswc-callout>`, que tambien es de la LIB: se pide con el resto.
  const pedidos = [...new Set([...tags, 'iswc-callout'])];
  const info = await L.loadPlugin({ ...PLUGIN, tags: pedidos });
  const aviso = document.createElement('iswc-callout');
  aviso.setAttribute('color', 'info');
  aviso.setAttribute('data-plugin-origen', '');
  aviso.style.margin = '0.5em';
  const repoUrl = `https://github.com/${PLUGIN.repo}`;
  aviso.innerHTML = `<strong>Plugin</strong> · ${pedidos.map((t) => `<code>&lt;${t}&gt;</code>`).join(' ')} no son del kit: vienen del repo `
    + `<a href="${repoUrl}" target="_blank" rel="noopener">${PLUGIN.repo}</a> en el commit `
    + `<a href="${repoUrl}/tree/${PLUGIN.sha}" target="_blank" rel="noopener"><code>${PLUGIN.sha.slice(0, 8)}</code></a> `
    + `(prefijo <code>${PLUGIN.prefijo}</code>, <code>loadPlugin</code>). `
    + `<a href="https://jeff-aporta.github.io/iswc-ui/view/demo/" target="_blank" rel="noopener">Galería del plugin</a>.`;
  const cuerpo = document.body;
  cuerpo.insertBefore(aviso, cuerpo.firstChild);
  return info;
}
