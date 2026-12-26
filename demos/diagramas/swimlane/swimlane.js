// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-swimlane-diagram']);
await customElements.whenDefined('iswd-swimlane-diagram');

const el = document.createElement('iswd-swimlane-diagram');
el.payload = {
  swimlane: {
    title: 'Proceso de pedido',
    subtitle: 'carriles cliente · ops · envío',
    lanes: [
      { id: 'cli', name: 'Cliente', hue: 210 },
      { id: 'ops', name: 'Operaciones', hue: 38 },
      { id: 'env', name: 'Envío', hue: 160 },
    ],
    steps: [
      { id: 's1', lane: 'cli', kind: 'start', label: 'inicio' },
      { id: 's2', lane: 'cli', kind: 'process', label: 'hace pedido' },
      { id: 's3', lane: 'ops', kind: 'process', label: 'valida stock' },
      { id: 's4', lane: 'ops', kind: 'decision', label: 'hay stock?' },
      { id: 's5', lane: 'env', kind: 'process', label: 'prepara envío' },
      { id: 's6', lane: 'env', kind: 'end', label: 'entregado' },
    ],
    links: [
      { from: 's1', to: 's2' },
      { from: 's2', to: 's3' },
      { from: 's3', to: 's4' },
      { from: 's4', to: 's5', label: 'sí' },
      { from: 's5', to: 's6' },
      { from: 's4', to: 's2', label: 'no · repetir' },
    ],
  },
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.swimlaneReady = '1';
