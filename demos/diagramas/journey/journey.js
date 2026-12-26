// @contexto INDICE.md · demos/README.md
// El diagrama NO es del kit: lo publica la LIB `iswc-diagrams` (plugin con su SHA).
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-journey-map']);
await customElements.whenDefined('iswd-journey-map');

const el = document.createElement('iswd-journey-map');
el.payload = {
  title: 'Onboarding de nuevo cliente',
  subtitle: 'Satisfacción por paso (1–5)',
  scale: { min: 1, max: 5 },
  phases: [
    { id: 'discover', name: 'Descubrir' },
    { id: 'signup', name: 'Registro' },
    { id: 'first-use', name: 'Primer uso' },
  ],
  steps: [
    { id: 's1', phase: 'discover', label: 'Buscar solución', score: 4, actor: 'Visitante' },
    { id: 's2', phase: 'discover', label: 'Comparar opciones', score: 3, actor: 'Visitante' },
    { id: 's3', phase: 'signup', label: 'Crear cuenta', score: 4, actor: 'Visitante → Cliente' },
    { id: 's4', phase: 'signup', label: 'Verificar email', score: 2, actor: 'Cliente' },
    { id: 's5', phase: 'first-use', label: 'Tutorial', score: 5, actor: 'Cliente' },
    { id: 's6', phase: 'first-use', label: 'Crear primer proyecto', score: 5, actor: 'Cliente' },
  ],
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.journeyReady = '1';
