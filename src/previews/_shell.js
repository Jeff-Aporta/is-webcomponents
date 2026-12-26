// @contexto INDICE.md · src/previews/README.md
import { iswcLoader as L } from '../../dist/cdn/core/loader.min.mjs';
import { GALLERY_CHROME_TAGS } from '../../src/cdn/collect-iswc-tags.js';
L.configure({ preferSelf: true, mirrors: ['jsdelivr', 'pages'] });
await L.loadPageStyles([
  'iswc-palettes-default',
  '../styles/presentation.css',
  '../components/layout/preview-component.css',
]);
await L.load(...GALLERY_CHROME_TAGS);
// El observador del kit: cualquier tag iswc-* que aparezca despues se carga solo.
await L.observar();
// Módulos ES con extensión `.js` (fuente servida por serve.mjs): `module:` fuerza el tipo (D2: `.js` = clásico).
await L.loadPageModules([
  'module:../../agents/scripts/highlight-pre.js',
  'module:../../agents/scripts/demo-code.js',
  'module:../../agents/scripts/docs-chrome.js',
  'module:../../agents/scripts/cdn-panel.js',
  'module:../../agents/scripts/view-sources.js',
  'module:../../agents/scripts/demo-file-meta.js',
  'module:../../agents/scripts/preview-chrome.js',
]);
