// @contexto INDICE.md · demos/README.md
const { cargarDiagramas } = await import('../_plugin.js');
await cargarDiagramas(['iswd-er-diagram', 'iswd-er-editor']);
const { cargarUI } = await import('../../_plugin.js');
await cargarUI(['iswc-theme-toggle']);

const initial = {
  entities: [
    { id: 'user', name: 'Usuario', attributes: [
      { name: 'id', key: 'PK', type: 'uuid' },
      { name: 'email', key: 'UK', type: 'string' },
      { name: 'created_at', type: 'datetime' },
    ], pos: [120, 80] },
    { id: 'order', name: 'Pedido', attributes: [
      { name: 'id', key: 'PK', type: 'uuid' },
      { name: 'total', type: 'decimal' },
      { name: 'user_id', key: 'FK', type: 'uuid' },
    ], pos: [440, 80] },
    { id: 'product', name: 'Producto', attributes: [
      { name: 'id', key: 'PK', type: 'uuid' },
      { name: 'sku', key: 'UK', type: 'string' },
      { name: 'price', type: 'decimal' },
    ], pos: [120, 320] },
  ],
  relations: [
    { id: 'r1', from: 'user', to: 'order', label: 'places', fromCard: 'one', toCard: 'many', identifying: true },
    { id: 'r2', from: 'order', to: 'product', label: 'contains', fromCard: 'many', toCard: 'many', identifying: false, dashStyle: 'dashed' },
  ],
};

await customElements.whenDefined('iswd-er-editor');

const editor = document.createElement('iswd-er-editor');
editor.setAttribute('animation', 'trace');
editor.payload = initial;

editor.addEventListener('iswc-state-change', (e) => {
  console.log('[er-editor] state changed', e.detail);
});

document.querySelector('main').appendChild(editor);
document.documentElement.dataset.erEditorReady = '1';
