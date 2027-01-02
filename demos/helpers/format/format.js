// @contexto INDICE.md · demos/README.md
await import('../../../dist/cdn/helpers/format.min.mjs?v=farcwx');
await customElements.whenDefined('iswc-format');

const main = document.querySelector('main');

function addSection(title, cases) {
  const sec = document.createElement('section');
  const h2 = document.createElement('h2');
  h2.textContent = title;
  sec.appendChild(h2);
  for (const c of cases) {
    const row = document.createElement('div');
    row.className = 'row';
    const label = document.createElement('code');
    const attrs = Object.entries(c).map(([k, v]) => `${k}=${typeof v === 'string' ? JSON.stringify(v) : ''}`).join(' ');
    label.textContent = `<iswc-format ${attrs}>`;
    const el = document.createElement('iswc-format');
    for (const [k, v] of Object.entries(c)) {
      if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
    row.append(label, el);
    sec.appendChild(row);
  }
  main.appendChild(sec);
}

addSection('DATE', [
  { type: 'date', value: '2026-08-15' },
  { type: 'date', value: '2026-08-15', pattern: 'yyyy-mm-dd' },
  { type: 'date', value: '2026-08-15', pattern: 'dd/mm/yyyy' },
  { type: 'date', value: '2026-08-15', pattern: 'd-mmm-yyyy' },
  { type: 'date', value: '2026-08-15', pattern: 'dddd, mmmm d, yyyy' },
  { type: 'date', value: '2026-08-15', pattern: 'h:mm am/pm' },
]);

addSection('NUMBER', [
  { type: 'number', value: '1234.5' },
  { type: 'number', value: '1234.5', pattern: '#,##0.00' },
  { type: 'number', value: '1234.5', pattern: '0.00' },
  { type: 'number', value: '0.42', format: 'percent' },
  { type: 'number', value: '99.5', format: 'currency', currency: 'USD' },
  { type: 'number', value: '99.5', format: 'currency', currency: 'EUR' },
  { type: 'number', value: '99.5', pattern: 'accounting' },
  { type: 'number', value: '0.5', pattern: '# ?/?' },
]);

addSection('BYTES', [
  { type: 'bytes', value: '0' },
  { type: 'bytes', value: '1024' },
  { type: 'bytes', value: '1048576' },
  { type: 'bytes', value: '1048576', display: 'long' },
  { type: 'bytes', value: '200000', autofit: true },
]);

addSection('RELATIVE', [
  { type: 'relative', date: '2026-08-15', sync: true }, // futuro
  { type: 'relative', date: '2026-08-14' },             // ayer
  { type: 'relative', date: '2026-08-12', format: 'short' },
  { type: 'relative', date: '2026-08-15', format: 'narrow' },
]);

addSection('TEXT', [
  { type: 'text', value: 'hola mundo' },
  { type: 'text', value: 'hola mundo', case: 'upper' },
  { type: 'text', value: 'HOLA MUNDO', case: 'lower' },
  { type: 'text', value: 'hola mundo', case: 'title' },
  { type: 'text', value: 'este texto se trunca a diez', truncate: '10' },
  { type: 'text', value: '42', 'pad-length': '6', 'pad-start': '0' },
]);

document.documentElement.dataset.formatReady = '1';
