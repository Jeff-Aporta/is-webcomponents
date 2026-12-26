// @contexto INDICE.md · agents/tests/README.md
import '/src/components/actions/check-icon-button.js';
import '/src/components/actions/speed-dial.js';
import '/src/components/feedback/theme-toggle.js';

const CASOS = [
  ['reposo', {}],
  ['checked', { checked: '' }],
  ['disabled', { disabled: '' }],
  ['checked+disabled', { checked: '', disabled: '' }],
  ['variant=plain', { variant: 'plain' }],
  ['sin checked-icon', { 'no-checked': '' }],
];

for (const [etiqueta, attrs] of CASOS) {
  const box = document.createElement('div');
  box.className = 'cell';
  const el = document.createElement('iswc-check-icon-button');
  el.setAttribute('icon', 'mdi:play');
  if (!('no-checked' in attrs)) el.setAttribute('checked-icon', 'mdi:pause');
  for (const [k, v] of Object.entries(attrs)) {
    if (k !== 'no-checked') el.setAttribute(k, v);
  }
  el.setAttribute('label', 'Reproducir');
  const cap = document.createElement('small');
  cap.textContent = etiqueta;
  box.append(el, cap);
  estados.append(box);
}
