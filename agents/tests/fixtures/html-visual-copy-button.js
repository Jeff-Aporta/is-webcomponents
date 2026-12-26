// @contexto INDICE.md · agents/tests/README.md
import '/src/components/actions/copy-button.js';
await customElements.whenDefined('iswc-copy-button');

const CASOS = [
  ['reposo', {}, 'copy'],
  ['disabled', { disabled: '' }, 'copy'],
  ['exito', {}, 'success'],
  ['error', {}, 'error'],
  ['tooltip=none', { tooltip: 'none' }, 'copy'],
];

for (const [etiqueta, attrs, estado] of CASOS) {
  const box = document.createElement('div');
  box.className = 'cell';
  const el = document.createElement('iswc-copy-button');
  el.setAttribute('value', 'texto');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  const cap = document.createElement('small');
  cap.textContent = etiqueta;
  box.append(el, cap);
  estados.append(box);

  await new Promise((r) => setTimeout(r, 0));
  for (const s of ['copy', 'success', 'error']) {
    el.shadowRoot.querySelector(`[data-state="${s}"]`).hidden = s !== estado;
  }
}
