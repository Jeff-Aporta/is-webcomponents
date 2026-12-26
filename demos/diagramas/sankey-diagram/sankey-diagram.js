// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-sankey-diagram']);
await customElements.whenDefined('iswd-sankey-diagram');

const el = document.createElement('iswd-sankey-diagram');
el.payload = {
  sankey: {
    title: 'Flujo de energía',
    subtitle: '4 nodos · 3 enlaces · total 100',
    nodes: [
      { id: 'src', label: 'Generación' },
      { id: 'grid', label: 'Red' },
      { id: 'home', label: 'Hogares' },
      { id: 'loss', label: 'Pérdidas' },
    ],
    links: [
      { id: 'l1', from: 'src', to: 'grid', value: 100 },
      { id: 'l2', from: 'grid', to: 'home', value: 70 },
      { id: 'l3', from: 'grid', to: 'loss', value: 30 },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.sankeyReady = '1';
