// @contexto INDICE.md · agents/tests/README.md
import '/src/components/actions/fab.js';

const COLORES = ['brand', 'neutral', 'success', 'warning', 'danger'];

const celda = (etiqueta, attrs, texto = '') => {
  const box = document.createElement('div');
  box.className = 'cell';
  const fab = document.createElement('iswc-fab');
  fab.setAttribute('position', 'inline');
  for (const [k, v] of Object.entries(attrs)) fab.setAttribute(k, v);
  if (texto) fab.textContent = texto;
  const cap = document.createElement('small');
  cap.textContent = etiqueta;
  box.append(fab, cap);
  return box;
};

for (const c of COLORES) {
  colores.append(celda(c, { color: c, icon: 'mdi:plus' }));
  extendidos.append(celda(c, { color: c, icon: 'mdi:plus', extended: '' }, 'Crear'));
}

for (const size of ['0.75em', '1em', '1.25em']) {
  const box = celda(`size ${size}`, { icon: 'mdi:plus' });
  box.querySelector('iswc-fab').style.fontSize = size;
  varios.append(box);
}
varios.append(
  celda('without-shadow', { icon: 'mdi:pencil', 'without-shadow': '' }),
  celda('pulse', { icon: 'mdi:bell', pulse: '' }),
  celda('href', { icon: 'mdi:link', href: '#x' }),
  celda('label attr', { icon: 'mdi:plus', extended: '', label: 'Nuevo' }),
);
