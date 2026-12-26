// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-timeline']);
await customElements.whenDefined('iswd-timeline');

const el = document.createElement('iswd-timeline');
el.payload = {
  timeline: {
    title: 'Historia del proyecto',
    subtitle: '5 eventos · 2 grupos · 2024..2025',
    dateFormat: 'YYYY-MM-DD',
    groups: [
      { id: 'producto', name: 'Producto' },
      { id: 'equipo', name: 'Equipo' },
    ],
    events: [
      { id: 'e1', label: 'MVP', date: '2024-02-15', group: 'producto' },
      { id: 'e2', label: 'Primeros clientes', date: '2024-06-01', group: 'producto' },
      { id: 'e3', label: 'Contratar CTO', date: '2024-08-10', group: 'equipo' },
      { id: 'e4', label: 'Lanzamiento v2', date: '2024-12-01', group: 'producto' },
      { id: 'e5', label: 'Seed 2M€', date: '2025-03-20', group: 'equipo' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.timelineReady = '1';
