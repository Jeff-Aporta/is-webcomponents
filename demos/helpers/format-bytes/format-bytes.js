// @contexto INDICE.md · demos/README.md
await import('../../../dist/cdn/helpers/format-bytes.min.mjs?v=pawmoo');
await customElements.whenDefined('iswc-format-bytes');

const cases = [
  { value: '0', display: 'short' },
  { value: '512', display: 'short' },
  { value: '1024', display: 'short' },
  { value: '1536', display: 'short' },
  { value: '1048576', display: 'short' },
  { value: '1073741824', display: 'short' },
  { value: '1048576', unit: 'megabyte', display: 'short' },
  { value: '1048576', display: 'long' },
  { value: '1048576', display: 'long', autofit: true },
  { value: '200000', display: 'short', autofit: true },
  { value: '1500000', display: 'short', autofit: true },
  { value: '-2048', display: 'short' },
  { value: '4096', display: 'short', locale: 'es-CO' },
  { value: '4096', display: 'short', locale: 'en-US' },
];
const main = document.querySelector('main');
for (const c of cases) {
  const row = document.createElement('div');
  row.className = 'row';
  const label = document.createElement('code');
  const attrs = Object.entries(c).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ');
  label.textContent = `<iswc-format-bytes ${attrs}>`;
  const el = document.createElement('iswc-format-bytes');
  for (const [k, v] of Object.entries(c)) el.setAttribute(k, String(v));
  row.append(label, el);
  main.appendChild(row);
}

document.documentElement.dataset.formatBytesReady = '1';
