// @contexto INDICE.md · demos/README.md
await import('../../../dist/cdn/helpers/format-number.min.mjs?v=eys0j1');
await customElements.whenDefined('iswc-format-number');

const cases = [
  { value: '1234.5' },
  { value: '1234567.89' },
  { value: '1234567', 'minimum-fraction-digits': '2', 'maximum-fraction-digits': '2' },
  { value: '0.42', type: 'percent' },
  { value: '99.5', type: 'currency', currency: 'USD' },
  { value: '99.5', type: 'currency', currency: 'EUR', locale: 'es-ES' },
  { value: '99.5', type: 'currency', currency: 'COP', locale: 'es-CO' },
  { value: '42', type: 'unit', unit: 'celsius' },
  { value: '7', 'pad-length': '4' },
  { value: '42', 'pad-length': '6', 'pad-start': '0' },
  { value: '1234', locale: 'es-CO' },
  { value: '1234', locale: 'en-US' },
];
const main = document.querySelector('main');
for (const c of cases) {
  const row = document.createElement('div');
  row.className = 'row';
  const label = document.createElement('code');
  const attrs = Object.entries(c).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ');
  label.textContent = `<iswc-format-number ${attrs}>`;
  const el = document.createElement('iswc-format-number');
  for (const [k, v] of Object.entries(c)) el.setAttribute(k, String(v));
  row.append(label, el);
  main.appendChild(row);
}

document.documentElement.dataset.formatNumberReady = '1';
