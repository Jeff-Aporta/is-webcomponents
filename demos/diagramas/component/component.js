// @contexto INDICE.md · demos/README.md
// El diagrama NO es del kit: lo publica la LIB `iswc-diagrams` (plugin con su SHA).
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-component-diagram']);
await customElements.whenDefined('iswd-component-diagram');

const el = document.createElement('iswd-component-diagram');
el.payload = {
  title: 'Arquitectura Azure',
  packages: [
    { id: 'azure', name: 'Azure', x: 320, y: 30, w: 460, h: 380 },
  ],
  components: [
    { id: 'cliente', name: 'Cliente Web', package: 'azure', stereotype: 'component', x: 360, y: 70, w: 180, h: 56 },
    { id: 'api', name: 'API', package: 'azure', stereotype: 'component', x: 360, y: 160, w: 180, h: 56, provides: ['IBilling', 'IAuth'], requires: ['IData'] },
    { id: 'billing', name: 'Billing Service', package: 'azure', stereotype: 'component', x: 360, y: 260, w: 180, h: 56, provides: ['IBilling'] },
    { id: 'auth', name: 'Auth Service', package: 'azure', stereotype: 'component', x: 580, y: 160, w: 160, h: 56, provides: ['IAuth'] },
    { id: 'db', name: 'Azure SQL', package: 'azure', stereotype: 'component', x: 360, y: 350, w: 180, h: 56, provides: ['IData'] },
  ],
  edges: [
    { from: 'cliente', to: 'api', kind: 'dependency' },
    { from: 'billing', to: 'api' },
    { from: 'auth', to: 'api' },
  ],
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.componentReady = '1';
