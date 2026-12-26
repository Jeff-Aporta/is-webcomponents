// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-flowchart']);
await customElements.whenDefined('iswd-flowchart');

const el = document.createElement('iswd-flowchart');
el.setAttribute('animation', 'flow');
el.payload = {
  flowchart: {
    title: 'Onboarding de usuario',
    subtitle: '4 nodos · 4 aristas · dirección LR',
    direction: 'LR',
    nodes: [
      { id: 'start', label: 'Inicio', shape: 'stadium' },
      { id: 'verify', label: '¿Email válido?', shape: 'diamond' },
      { id: 'create', label: 'Crear cuenta', shape: 'rect' },
      { id: 'done', label: 'Listo', shape: 'stadium' },
    ],
    edges: [
      { id: 'e1', from: 'start', to: 'verify' },
      { id: 'e2', from: 'verify', to: 'create', label: 'sí' },
      { id: 'e3', from: 'create', to: 'done' },
      { id: 'e4', from: 'verify', to: 'done', label: 'no', kind: 'dashed' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.flowchartReady = '1';
