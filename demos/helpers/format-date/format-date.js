// @contexto INDICE.md · demos/README.md
await import('../../../dist/cdn/helpers/format-date.min.mjs?v=m3d6yl');
await customElements.whenDefined('iswc-format-date');

const cases = [
  { date: '2026-08-15' },
  { date: '2026-08-15', weekday: 'long' },
  { date: '2026-08-15', weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' },
  { date: '2026-08-15T14:30:00', hour: '2-digit', minute: '2-digit', 'hour-format': '24' },
  { date: '2026-08-15T14:30:00', hour: '2-digit', minute: '2-digit', 'hour-format': '12' },
  { date: '2026-08-15T14:30:00', hour: 'numeric', minute: '2-digit', second: '2-digit' },
  { date: '2026-08-15', era: 'short', year: 'numeric' },
  { date: '2026-08-15', locale: 'es-CO' },
  { date: '2026-08-15', locale: 'en-US' },
  { date: '1752864000000' },     // timestamp
  { date: 'no-válida' },         // fecha inválida → vacío
];
const main = document.querySelector('main');
for (const c of cases) {
  const row = document.createElement('div');
  row.className = 'row';
  const label = document.createElement('code');
  const attrs = Object.entries(c).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' ');
  label.textContent = `<iswc-format-date ${attrs}>`;
  const el = document.createElement('iswc-format-date');
  for (const [k, v] of Object.entries(c)) el.setAttribute(k, String(v));
  row.append(label, el);
  main.appendChild(row);
}

document.documentElement.dataset.formatDateReady = '1';
