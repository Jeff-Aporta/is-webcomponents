// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-use-case-diagram']);
await customElements.whenDefined('iswd-use-case-diagram');

const el = document.createElement('iswd-use-case-diagram');
el.payload = {
  useCase: {
    title: 'Sistema de ventas',
    subtitle: '2 actores · 3 casos de uso · 5 enlaces',
    system: 'TiendaOnline',
    actors: [
      { id: 'cli', label: 'Cliente' },
      { id: 'adm', label: 'Admin' },
    ],
    cases: [
      { id: 'c1', label: 'Comprar' },
      { id: 'c2', label: 'Pagar' },
      { id: 'c3', label: 'Gestionar catálogo' },
    ],
    links: [
      { id: 'l1', from: 'cli', to: 'c1' },
      { id: 'l2', from: 'cli', to: 'c2' },
      { id: 'l3', from: 'adm', to: 'c3' },
      { id: 'l4', from: 'c1', to: 'c2', kind: 'include' },
      { id: 'l5', from: 'c1', to: 'c3', kind: 'extend' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.ucReady = '1';
