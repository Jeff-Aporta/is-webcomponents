// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-journey-map']);
await customElements.whenDefined('iswd-journey-map');

const el = document.createElement('iswd-journey-map');
el.payload = {
  journey: {
    title: 'Compra online',
    subtitle: '5 pasos · 3 fases · escala 1..5',
    scale: { min: 1, max: 5 },
    phases: [
      { id: 'awareness', name: 'Descubrir' },
      { id: 'purchase', name: 'Comprar' },
      { id: 'support', name: 'Soporte' },
    ],
    steps: [
      { id: 's1', phase: 'awareness', label: 'Ver anuncio', actor: 'Visitante', score: 4 },
      { id: 's2', phase: 'awareness', label: 'Buscar reviews', actor: 'Visitante', score: 3 },
      { id: 's3', phase: 'purchase', label: 'Checkout', actor: 'Cliente', score: 2 },
      { id: 's4', phase: 'support', label: 'Pedir ayuda', actor: 'Cliente', score: 1 },
      { id: 's5', phase: 'support', label: 'Reembolso', actor: 'Cliente', score: 4 },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.journeyMapReady = '1';
