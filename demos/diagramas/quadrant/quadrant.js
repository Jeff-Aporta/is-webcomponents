// @contexto INDICE.md · demos/README.md
// El diagrama NO es del kit: lo publica la LIB `iswc-diagrams` (plugin con su SHA).
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-quadrant-chart']);
await customElements.whenDefined('iswd-quadrant-chart');

const el = document.createElement('iswd-quadrant-chart');
el.payload = {
  title: 'Priorización del roadmap',
  xAxis: { left: 'Bajo esfuerzo', right: 'Alto esfuerzo' },
  yAxis: { bottom: 'Bajo impacto', top: 'Alto impacto' },
  quadrants: {
    topRight: 'Quick wins',
    topLeft: 'Inversiones estratégicas',
    bottomRight: 'Relleno',
    bottomLeft: 'Reconsiderar',
  },
  groups: [
    { id: 'g1', name: 'Equipo A' },
    { id: 'g2', name: 'Equipo B' },
  ],
  points: [
    { label: 'Auth v2', x: 0.85, y: 0.90, group: 'g1' },
    { label: 'Refactor billing', x: 0.30, y: 0.80, group: 'g1' },
    { label: 'Nuevo dashboard', x: 0.75, y: 0.30, group: 'g2' },
    { label: 'Limpieza logs', x: 0.20, y: 0.20, group: 'g2' },
    { label: 'Integración CRM', x: 0.65, y: 0.65, group: 'g1' },
    { label: 'A11y audit', x: 0.45, y: 0.55, group: 'g2' },
  ],
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.quadrantReady = '1';
