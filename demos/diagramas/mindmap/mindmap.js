// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-mindmap']);
await customElements.whenDefined('iswd-mindmap');

const el = document.createElement('iswd-mindmap');
el.payload = {
  mindmap: {
    title: 'Plan de lanzamiento',
    subtitle: '1 raíz · 3 ramas · 6 hojas',
    layout: 'radial',
    nodes: [
      { id: 'root', label: 'Lanzamiento', kind: 'root' },
      { id: 'mkt', label: 'Marketing', kind: 'branch', parent: 'root' },
      { id: 'prod', label: 'Producto', kind: 'branch', parent: 'root' },
      { id: 'ops', label: 'Operaciones', kind: 'branch', parent: 'root' },
      { id: 'mkt-1', label: 'Blog post', kind: 'leaf', parent: 'mkt' },
      { id: 'mkt-2', label: 'Redes', kind: 'leaf', parent: 'mkt' },
      { id: 'prod-1', label: 'Beta cerrada', kind: 'leaf', parent: 'prod' },
      { id: 'prod-2', label: 'Pricing', kind: 'leaf', parent: 'prod' },
      { id: 'ops-1', label: 'Infraestructura', kind: 'leaf', parent: 'ops' },
      { id: 'ops-2', label: 'Soporte', kind: 'leaf', parent: 'ops' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.mindmapReady = '1';
