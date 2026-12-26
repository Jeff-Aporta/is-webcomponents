// @contexto INDICE.md · demos/README.md
// Cargamos la luz base y el diagrama de secuencia para tener payload.
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-diagram-lightbox','iswd-sequence-diagram']);

await customElements.whenDefined('iswd-diagram-lightbox');

const samplePayload = {
  sequence: {
    title: 'Login de usuario',
    actors: [
      { id: 'u', label: 'Usuario' },
      { id: 'a', label: 'AuthAPI' },
      { id: 'db', label: 'DB' },
    ],
    messages: [
      { from: 'u', to: 'a', label: 'login()' },
      { from: 'a', to: 'db', label: 'buscar()' },
      { from: 'db', to: 'a', label: 'rows' },
      { from: 'a', to: 'u', label: 'session' },
    ],
  },
};

// Crear el lightbox UNA vez, attached al body para que esté fuera del flujo.
const lb = document.createElement('iswd-diagram-lightbox');
lb.setAttribute('kind', 'sequence');
lb.payload = samplePayload;
lb.open = false; // empieza cerrado
document.body.appendChild(lb);

// Botones para abrir/cerrar manualmente — útil para el test.
const open = document.getElementById('btn-open');
const close = document.getElementById('btn-close');
open.addEventListener('click', () => { lb.payload = samplePayload; lb.open = true; });
close.addEventListener('click', () => { lb.open = false; });

// Marcar ready cuando el lightbox ya está conectado.
document.documentElement.dataset.diagramLightboxReady = '1';
