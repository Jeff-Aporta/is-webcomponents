// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-sankey-diagram']);
await customElements.whenDefined('iswd-sankey-diagram');

const el = document.createElement('iswd-sankey-diagram');
el.payload = {
  sankey: {
    title: 'Flujo de energía',
    subtitle: 'fuente → sector → uso final (kWh)',
    unit: 'kWh',
    links: [
      { from: 'red', to: 'residencial', value: 40 },
      { from: 'red', to: 'industrial', value: 30 },
      { from: 'red', to: 'comercial', value: 30 },
      { from: 'industrial', to: 'planta', value: 18 },
      { from: 'industrial', to: 'maquinaria', value: 12 },
      { from: 'comercial', to: 'oficinas', value: 20 },
      { from: 'comercial', to: 'comercios', value: 10 },
    ],
  },
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.sankeyReady = '1';
