// @contexto INDICE.md · demos/README.md
// Cargar el bundle pre-construido (compatible con cualquier servidor estático).
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-block-diagram']);
await customElements.whenDefined('iswd-block-diagram');

const el = document.createElement('iswd-block-diagram');
el.payload = {
  blockDiagram: {
    title: 'Pipeline de procesamiento',
    subtitle: '3 columnas · 6 bloques · 5 aristas',
    columns: 3,
    blocks: [
      { id: 'src', label: 'Fuente', hue: 210 },
      { id: 'ingest', label: 'Ingesta', hue: 239 },
      { id: 'parse', label: 'Parser', hue: 160, span: 2 },
      { id: 'enrich', label: 'Enriquecer', hue: 38 },
      { id: 'sink', label: 'Destino', hue: 280 },
      { id: 'dlq', label: 'Errores', hue: 199 },
    ],
    edges: [
      { id: 'e1', from: 'src', to: 'ingest' },
      { id: 'e2', from: 'ingest', to: 'parse' },
      { id: 'e3', from: 'parse', to: 'enrich' },
      { id: 'e4', from: 'enrich', to: 'sink', label: 'ok' },
      { id: 'e5', from: 'enrich', to: 'dlq', label: 'fallo', kind: 'dashed' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.blockDiagramReady = '1';
