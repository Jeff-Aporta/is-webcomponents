// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-swimlane-diagram']);
await customElements.whenDefined('iswd-swimlane-diagram');

const el = document.createElement('iswd-swimlane-diagram');
el.payload = {
  swimlane: {
    title: 'Proceso de onboarding',
    subtitle: '3 carriles · 5 pasos · 5 enlaces',
    direction: 'horizontal',
    lanes: [
      { id: 'cliente', name: 'Cliente' },
      { id: 'soporte', name: 'Soporte' },
      { id: 'sistema', name: 'Sistema' },
    ],
    steps: [
      { id: 's1', label: 'Registro', lane: 'cliente' },
      { id: 's2', label: 'Verificar email', lane: 'soporte' },
      { id: 's3', label: 'Crear cuenta', lane: 'sistema' },
      { id: 's4', label: 'Onboarding tour', lane: 'cliente' },
      { id: 's5', label: 'Notificación', lane: 'sistema' },
    ],
    links: [
      { id: 'l1', from: 's1', to: 's2' },
      { id: 'l2', from: 's2', to: 's3' },
      { id: 'l3', from: 's3', to: 's4' },
      { id: 'l4', from: 's4', to: 's5' },
      { id: 'l5', from: 's1', to: 's5', label: '?' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.swimlaneReady = '1';
