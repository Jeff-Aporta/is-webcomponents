// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-component-diagram']);
await customElements.whenDefined('iswd-component-diagram');

const el = document.createElement('iswd-component-diagram');
el.payload = {
  componentDiagram: {
    title: 'Servicio de autenticación',
    subtitle: '3 componentes · 2 interfaces · 2 aristas',
    // Sin package: layout plano en columnas (más espacio para aristas).
    components: [
      { id: 'api', name: 'AuthAPI', stereotype: 'component', x: 80, y: 60, w: 180, h: 70 },
      { id: 'svc', name: 'AuthService', stereotype: 'component', x: 320, y: 200, w: 180, h: 70 },
      { id: 'db', name: 'UserDB', stereotype: 'component', x: 580, y: 60, w: 120, h: 70 },
    ],
    interfaces: [
      { id: 'if1', component: 'svc', side: 'top', offset: 90, kind: 'provided', name: 'ILogin' },
      { id: 'if2', component: 'svc', side: 'top', offset: 90, kind: 'required', name: 'IStore' },
    ],
    edges: [
      // api depende de svc (diagonal)
      { id: 'e1', from: 'api', to: 'svc', kind: 'dependency' },
      // svc depende de db (diagonal)
      { id: 'e2', from: 'svc', to: 'db', kind: 'dependency' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.componentDiagramReady = '1';
