// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-use-case-diagram']);
await customElements.whenDefined('iswd-use-case-diagram');

const el = document.createElement('iswd-use-case-diagram');
el.payload = {
  useCase: {
    title: 'Sistema de pedidos',
    subtitle: '2 actores · 3 casos · include',
    system: 'Pedidos API',
    actors: [
      { id: 'cli', label: 'Cliente', side: 'left', hue: 210 },
      { id: 'admin', label: 'Admin', side: 'right', hue: 38 },
    ],
    cases: [
      { id: 'create', label: 'Crear pedido' },
      { id: 'validate', label: 'Validar stock' },
      { id: 'cancel', label: 'Cancelar pedido' },
    ],
    links: [
      { from: 'cli', to: 'create', kind: 'association' },
      { from: 'cli', to: 'cancel', kind: 'association' },
      { from: 'admin', to: 'cancel', kind: 'association' },
      { from: 'create', to: 'validate', kind: 'include' },
    ],
  },
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.useCaseReady = '1';
