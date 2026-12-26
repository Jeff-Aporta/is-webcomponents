// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-org-chart']);
await customElements.whenDefined('iswd-org-chart');

const el = document.createElement('iswd-org-chart');
el.setAttribute('node-width', '180');
el.setAttribute('node-height', '74');
el.payload = [
  { id: 'ceo', title: 'CEO', name: 'Carolina Méndez', parent: null },
  { id: 'cto', title: 'CTO', name: 'Pedro Castaño', parent: 'ceo' },
  { id: 'cfo', title: 'CFO', name: 'María Solano', parent: 'ceo' },
  { id: 'be', title: 'Backend Lead', name: 'Diego Ruiz', parent: 'cto' },
  { id: 'fe', title: 'Frontend Lead', name: 'Lucía Pérez', parent: 'cto' },
  { id: 'acc', title: 'Contable', name: 'José Vega', parent: 'cfo' },
  { id: 'dev1', title: 'Backend Dev', name: 'Andrés Gil', parent: 'be' },
  { id: 'dev2', title: 'Frontend Dev', name: 'Sara Loma', parent: 'fe' },
];
document.querySelector('main').appendChild(el);

document.documentElement.dataset.orgChartReady = '1';
