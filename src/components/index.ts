// @contexto INDICE.md · src/components/README.md
/**
 * Barril cdn-first. Para cada componente intenta primero `dist/cdn/<name>.min.mjs`
 * (bundle minificado publicado) y si no existe cae al path de fuente en `components/`.
 *
 * Esto permite que `index.html` siga mostrando:
 *   - componentes publicados en `dist/cdn/` (rápido, minificado),
 *   - o dev source cuando aún no están en la build.
 *
 * Los componentes son idempotentes (`if (!customElements.get(tag)) ...`), por
 * lo que cargar dos paths no rompe: gana el primero que defina.
 */

const [cdnBase, devBase] = (() => {
  // components/index.js está en components/. El bundle vive en ../dist/cdn.
  // El dev source está en el propio components/<...>.
  const here = new URL('.', import.meta.url);
  return [
    new URL('../dist/cdn/', here).href,
    new URL('./', here).href,
  ];
})();

/** Catálogo: tag → devPath (sin .js). El path CDN es <name>.min.mjs con mismo nombre. */
const CATALOG = {
  // Los dominios de interfaz (actions, code, feedback, forms, isp, layout, navigation, overlays) ya NO viven en el
  // kit: los publica la LIB `iswc-ui-kit` (protocolo 17). El kit los carga por el loader (el registro `plugins.json`
  // dice de que repo y SHA salen), no por este barril.
  // media
  'iswc-icon':              'media/icon',
  // helpers
  'iswc-popover':           'helpers/popover',
  'iswc-relative-time':     'helpers/relative-time',
  'iswc-format-date':       'helpers/format-date',
  'iswc-format-number':     'helpers/format-number',
  'iswc-format-bytes':      'helpers/format-bytes',
  'iswc-format':            'helpers/format',
  'iswc-intersection-observer': 'helpers/intersection-observer',
  'iswc-mutation-observer': 'helpers/mutation-observer',
  'iswc-resize-observer':   'helpers/resize-observer',
  'iswc-observer':          'helpers/observer',
  // data
  'iswc-data-grid':         'data/data-grid',
  'iswc-gauge':             'data/gauge',
  'iswc-stat':              'data/stat',
  'iswc-transfer':          'data/transfer',
  'iswc-kanban':            'data/kanban',
  'iswc-pivot-table':       'data/pivot-table',
  'iswc-spreadsheet':       'data/spreadsheet',
  'iswc-ag-grid':           'data/ag-grid',
  // Las graficas (charts/ y data-viz/) viven en la LIB iswc-data-kit (protocolo 17): el kit las carga
  // por el loader (el registro `plugins.json` dice de que repo y SHA salen), no por este barril.
  'iswc-lightbox':          'helpers/lightbox',
};

async function load(tag: string, devPath: string) {
  if (customElements.get(tag)) return;
  // 1) CDN minificado: dist/cdn/<categoria>/<name>.min.mjs (folderizado)
  const [folder] = devPath.split('/');
  const name = devPath.split('/').pop();
  const cdn = `${cdnBase}${folder}/${name}.min.mjs`;
  const dev = `${devBase}${devPath}.js`;
  try {
    await import(/* @vite-ignore */ cdn);
  } catch {
    await import(/* @vite-ignore */ dev);
  }
}

await Promise.all(Object.entries(CATALOG).map(([tag, p]) => load(tag, p)));
