// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-er-diagram']);
await customElements.whenDefined('iswd-er-diagram');

// Demo 1: ortogonal con una arista dashed animada
const ortho = document.createElement('iswd-er-diagram');
ortho.setAttribute('animation', 'trace');
ortho.payload = {
  title: 'Orto-gonal con animación CSS embebida',
  direction: 'LR',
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
      { name: 'at', type: 'datetime' },
    ], pos: [680, 80] },
  ],
  relations: [
    { id: 'r1', from: 'user', to: 'session', label: 'opens', fromCard: 'one', toCard: 'one' },
    { id: 'r2', from: 'session', to: 'log', label: 'writes', fromCard: 'one', toCard: 'many', identifying: false, dashStyle: 'dashed' },
  ],
};
document.getElementById('ortho-host').appendChild(ortho);

// Demo 2: mix de rutas (straight + orthogonal-h) y estilos por arista
const mix = document.createElement('iswd-er-diagram');
mix.payload = {
  title: 'Rutas mixtas + estilos por arista',
  direction: 'LR',
  entities: [
    { id: 'api', name: 'API', attributes: [{ name: 'route', type: 'string' }], pos: [100, 200] },
    { id: 'auth', name: 'Auth', attributes: [{ name: 'token', type: 'string' }], pos: [100, 60] },
    { id: 'cache', name: 'Cache', attributes: [{ name: 'key', type: 'string' }], pos: [420, 60] },
    { id: 'db', name: 'DB', attributes: [{ name: 'row_id', type: 'uuid' }], pos: [420, 340] },
  ],
  relations: [
    // Recta directa
    { id: 'r1', from: 'api', to: 'auth', label: 'verify', route: 'straight', style: { stroke: 'var(--iswc-color-info)', strokeWidth: 1.5 } },
    // Ortogonal-h explícito
    { id: 'r2', from: 'auth', to: 'cache', label: 'session', route: 'orthogonal-h' },
    // Ortogonal con dashStyle
    { id: 'r3', from: 'api', to: 'db', label: 'query', fromCard: 'one', toCard: 'many', dashStyle: 'dashed', style: { stroke: 'var(--iswc-color-brand)' } },
  ],
};
document.getElementById('mix-host').appendChild(mix);

document.documentElement.dataset.erStaticReady = '1';
