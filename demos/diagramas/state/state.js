// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-state-diagram']);
await customElements.whenDefined('iswd-state-diagram');

const el = document.createElement('iswd-state-diagram');
el.payload = {
  stateDiagram: {
    title: 'Ciclo de pedido',
    subtitle: 'start · choice · self · end',
    direction: 'TB',
    states: [
      { id: 's0', kind: 'start' },
      { id: 's1', kind: 'normal', label: 'recibido' },
      { id: 's2', kind: 'choice', label: 'hay stock?' },
      { id: 's3', kind: 'normal', label: 'procesando' },
      { id: 's4', kind: 'normal', label: 'en espera' },
      { id: 's5', kind: 'normal', label: 'enviado' },
      { id: 's6', kind: 'end' },
    ],
    transitions: [
      { from: 's0', to: 's1' },
      { from: 's1', to: 's2' },
      { from: 's2', to: 's3', label: 'sí' },
      { from: 's2', to: 's4', label: 'no' },
      { from: 's4', to: 's1', label: 'reponer' },
      { from: 's3', to: 's3', label: 'reintento', kind: 'self' },
      { from: 's3', to: 's5' },
      { from: 's5', to: 's6' },
    ],
  },
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.stateReady = '1';
