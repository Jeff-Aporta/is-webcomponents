// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-gantt']);
await customElements.whenDefined('iswd-gantt');

const el = document.createElement('iswd-gantt');
el.payload = {
  gantt: {
    title: 'Roadmap Q1',
    subtitle: '5 tareas · 1 milestone · 3 dependencias',
    dateFormat: 'YYYY-MM-DD',
    groups: [
      { id: 'design', name: 'Diseño', hue: 239 },
      { id: 'build', name: 'Construcción', hue: 160 },
    ],
    tasks: [
      { id: 't1', label: 'Wireframes', start: '2025-01-06', duration: '3d', group: 'design' },
      { id: 't2', label: 'Diseño UI', start: '2025-01-09', duration: '5d', after: ['t1'], group: 'design' },
      { id: 't3', label: 'API backend', start: '2025-01-13', duration: '7d', after: ['t2'], group: 'build' },
      { id: 't4', label: 'Frontend', start: '2025-01-20', duration: '6d', after: ['t2'], group: 'build', progress: 30 },
      { id: 't5', label: 'Release', start: '2025-01-28', after: ['t3', 't4'], milestone: true },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.ganttReady = '1';
