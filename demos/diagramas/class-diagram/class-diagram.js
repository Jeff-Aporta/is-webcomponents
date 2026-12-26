// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-class-diagram']);
await customElements.whenDefined('iswd-class-diagram');

const el = document.createElement('iswd-class-diagram');
el.payload = {
  classDiagram: {
    title: 'Modelo de dominio',
    subtitle: 'Herencia + composición + asociación',
    direction: 'TB',
    classes: [
      {
        id: 'animal', name: 'Animal',
        attributes: [{ name: 'nombre', type: 'string' }],
        methods: [{ name: 'respirar', signature: '()' }],
      },
      {
        id: 'perro', name: 'Perro',
        attributes: [{ name: 'raza', type: 'string' }],
        methods: [{ name: 'ladrar', signature: '()' }],
      },
      {
        id: 'cola', name: 'Cola',
        attributes: [{ name: 'largo', type: 'number' }],
      },
    ],
    relations: [
      { id: 'r1', from: 'perro', to: 'animal', kind: 'inheritance' },
      { id: 'r2', from: 'perro', to: 'cola', kind: 'composition', toCard: 'one' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.classDiagramReady = '1';
