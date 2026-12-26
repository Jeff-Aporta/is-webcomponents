// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-quadrant-chart']);
await customElements.whenDefined('iswd-quadrant-chart');

const el = document.createElement('iswd-quadrant-chart');
el.payload = {
  quadrant: {
    title: 'Análisis de iniciativas',
    subtitle: '5 puntos · 3 grupos · 4 cuadrantes',
    xAxis: { left: 'Bajo esfuerzo', right: 'Alto esfuerzo' },
    yAxis: { bottom: 'Bajo impacto', top: 'Alto impacto' },
    quadrants: {
      topRight: 'Quick wins',
      bottomRight: 'Proyectos',
      bottomLeft: 'Relleno',
      topLeft: 'Thankless',
    },
    groups: [
      { id: 'tech', name: 'Tech' },
      { id: 'ops', name: 'Operaciones' },
      { id: 'biz', name: 'Negocio' },
    ],
    points: [
      { id: 'p1', label: 'Migración DB', x: 0.3, y: 0.8, group: 'tech' },
      { id: 'p2', label: 'Onboarding', x: 0.2, y: 0.7, group: 'ops' },
      { id: 'p3', label: 'Reporting', x: 0.8, y: 0.3, group: 'biz' },
      { id: 'p4', label: 'Auditoría', x: 0.6, y: 0.6, group: 'ops' },
      { id: 'p5', label: 'Nuevo pricing', x: 0.7, y: 0.9, group: 'biz' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.quadrantReady = '1';
