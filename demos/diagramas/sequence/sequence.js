// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-sequence-diagram']);
await customElements.whenDefined('iswd-sequence-diagram');

const el = document.createElement('iswd-sequence-diagram');
el.payload = {
  sequence: {
    title: 'Demo secuencia',
    subtitle: '3 actores · 1 self-loop',
    actors: [
      { id: 'U', label: '{{iconify: {icon: "mdi:account", hue: 239}}} Usuario', kind: 'actor' },
      { id: 'A', label: '{{iconify: {icon: "mdi:robot-outline", hue: 199}}} Paty', kind: 'participant' },
      { id: 'D', label: '{{iconify: {icon: "mdi:database", hue: 210}}} BD', kind: 'participant' },
    ],
    messages: [
      { id: 'm1', from: 'U', to: 'A', label: 'saluda', log: 'usuario saluda', step: 1 },
      { id: 'm2', from: 'A', to: 'A', label: 'log turno', kind: 'self', log: 'autopersistencia', step: 2 },
      { id: 'm3', from: 'A', to: 'D', label: 'query SELECT', log: 'consulta BD', step: 3 },
      { id: 'm4', from: 'D', to: 'A', label: 'filas[]', kind: 'async', log: 'resultados', step: 4 },
      { id: 'm5', from: 'A', to: 'U', label: 'responde', log: 'respuesta al usuario', step: 5 },
    ],
  },
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.sequenceReady = '1';
