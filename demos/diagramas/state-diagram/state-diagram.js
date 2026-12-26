// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-state-diagram']);
await customElements.whenDefined('iswd-state-diagram');

const el = document.createElement('iswd-state-diagram');
el.payload = {
  stateDiagram: {
    title: 'Pedido',
    subtitle: '5 estados · 6 transiciones · dirección TB',
    direction: 'TB',
    states: [
      { id: 'init', label: '', kind: 'start' },
      { id: 'pending', label: 'Pendiente' },
      { id: 'paid', label: 'Pagado' },
      { id: 'shipped', label: 'Enviado' },
      { id: 'cancelled', label: 'Cancelado' },
      { id: 'end', label: '', kind: 'end' },
    ],
    transitions: [
      { id: 'e1', from: 'init', to: 'pending' },
      { id: 'e2', from: 'pending', to: 'paid', label: 'pago OK' },
      { id: 'e3', from: 'paid', to: 'shipped', label: 'enviar' },
      { id: 'e4', from: 'shipped', to: 'end' },
      { id: 'e5', from: 'pending', to: 'cancelled', label: 'cancelar' },
      { id: 'e6', from: 'cancelled', to: 'end' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.stateReady = '1';
