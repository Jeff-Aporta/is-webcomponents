// @contexto INDICE.md · demos/README.md
// El diagrama NO es del kit: lo publica la LIB `iswc-diagrams` (plugin con su SHA).
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-venn-diagram']);
await customElements.whenDefined('iswd-venn-diagram');

const el = document.createElement('iswd-venn-diagram');
el.payload = {
  title: 'Back-end vs Front-end',
  subtitle: 'Lenguajes comunes en cada lado',
  sets: [
    { id: 'fe', label: 'Front-end' },
    { id: 'be', label: 'Back-end' },
  ],
  regions: [
    { sets: ['fe'], label: 'JS / TS / HTML' },
    { sets: ['be'], label: 'Go / Java / Rust' },
    { sets: ['fe', 'be'], label: 'TypeScript' },
  ],
};
document.getElementById('host').appendChild(el);

document.documentElement.dataset.vennReady = '1';
