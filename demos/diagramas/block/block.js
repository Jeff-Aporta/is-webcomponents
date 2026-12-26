// @contexto INDICE.md · demos/README.md
// El diagrama NO es del kit: lo publica la LIB `iswc-diagrams` (plugin con su SHA).
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-block-diagram']);
await customElements.whenDefined('iswd-block-diagram');

const el = document.createElement('iswd-block-diagram');
el.payload = {
  title: 'Arquitectura monolítica',
  subtitle: 'Capa de presentación → lógica → persistencia',
  columns: 3,
  blocks: [
    { id: 'web', label: 'Web UI', shape: 'round', group: 'frontend' },
    { id: 'mobile', label: 'Mobile App', shape: 'round', group: 'frontend' },
    { id: 'api', label: 'API Gateway', group: 'backend' },
    { id: 'auth', label: 'Auth Service', group: 'backend' },
    { id: 'cache', label: 'Cache', span: 1, group: 'infra' },
    { id: 'db', label: 'Postgres', shape: 'round', group: 'infra' },
  ],
  edges: [
    { from: 'web', to: 'api' },
    { from: 'mobile', to: 'api' },
    { from: 'api', to: 'auth' },
    { from: 'api', to: 'cache', label: 'cache' },
    { from: 'auth', to: 'db' },
  ],
  groups: [
    { id: 'frontend', name: 'Frontend' },
    { id: 'backend', name: 'Backend' },
    { id: 'infra', name: 'Infra' },
  ],
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.blockReady = '1';
