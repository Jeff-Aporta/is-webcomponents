// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-venn-diagram']);
await customElements.whenDefined('iswd-venn-diagram');

const el = document.createElement('iswd-venn-diagram');
el.payload = {
  venn: {
    title: 'Habilidades',
    subtitle: '3 conjuntos · 5 regiones etiquetadas',
    sets: [
      { id: 'frontend', label: 'Frontend' },
      { id: 'backend', label: 'Backend' },
      { id: 'devops', label: 'DevOps' },
    ],
    regions: [
      { id: 'r-fe', sets: ['frontend'], label: 'Solo FE' },
      { id: 'r-be', sets: ['backend'], label: 'Solo BE' },
      { id: 'r-do', sets: ['devops'], label: 'Solo DO' },
      { id: 'r-fe-be', sets: ['frontend', 'backend'], label: 'FullStack' },
      { id: 'r-all', sets: ['frontend', 'backend', 'devops'], label: 'All-rounder' },
    ],
  },
};
document.querySelector('main').appendChild(el);

document.documentElement.dataset.vennReady = '1';
