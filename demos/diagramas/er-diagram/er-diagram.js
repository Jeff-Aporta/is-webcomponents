// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-er-diagram']);
await customElements.whenDefined('iswd-er-diagram');

const el = document.createElement('iswd-er-diagram');
el.setAttribute('animation', 'trace');
el.payload = {
  entities: [
    { id: 'user', name: 'Usuario', attributes: [
      { name: 'id', key: 'PK', type: 'uuid' },
      { name: 'email', type: 'string' },
    ], pos: [80, 80] },
    { id: 'session', name: 'Sesión', attributes: [
      { name: 'id', key: 'PK', type: 'uuid' },
      { name: 'expires_at', type: 'datetime' },
    ], pos: [380, 80] },
    { id: 'log', name: 'AuditLog', attributes: [
      { name: 'id', key: 'PK', type: 'uuid' },
      { name: 'event', type: 'string' },
    ], pos: [680, 80] },
  ],
  relations: [
    { id: 'r1', from: 'user', to: 'session', label: 'opens', fromCard: 'one', toCard: 'one' },
    { id: 'r2', from: 'session', to: 'log', label: 'writes', fromCard: 'one', toCard: 'many', dashStyle: 'dashed' },
  ],
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.erDiagramReady = '1';
