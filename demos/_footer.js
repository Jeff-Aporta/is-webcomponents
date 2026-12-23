// @contexto INDICE.md · demos/README.md
/**
 * _footer.js — el pie COMUN de las paginas del kit: la paleta y el modo.
 *
 * El MARCADO es UNO en todas las paginas (las demos, la documentacion y la galeria):
 * un `<footer class="iswc-pie">` con los controles del kit (`<iswc-palette-selector>` y
 * `<iswc-theme-toggle>`), nada propio. Aqui solo se CARGAN esos dos componentes por su tag
 * (los trae el loader, que los enruta al plugin que los publica).
 *
 * Con `scope="root"` la paleta y el modo se escriben en `<html>`: cambia la pagina entera.
 *
 * El MARCADO se pinta ANTES de cargar nada: el loader va por red y puede tardar o fallar,
 * y el pie (con sus controles) tiene que estar en la pagina desde el primer momento.
 */

const TAGS = ['iswc-palette-selector', 'iswc-theme-toggle'];

/** Marca el pie: el mismo markup en todas las paginas. */
function pie() {
  let footerEl = document.querySelector('footer.iswc-pie') ?? document.querySelector('footer');
  if (!footerEl) {
    // La pagina no trae pie: se crea con el MISMO markup que el resto.
    footerEl = document.createElement('footer');
    document.body.appendChild(footerEl);
  }
  footerEl.classList.add('iswc-pie');
  footerEl.setAttribute('data-iswc-pie', '');
  footerEl.setAttribute('aria-label', 'Paleta y modo de la pagina');
  if (footerEl.querySelector('.iswc-pie__controls')) return footerEl;
  const nota = document.createElement('p');
  nota.className = 'iswc-pie__note';
  nota.textContent = (footerEl.textContent ?? '').trim();
  footerEl.textContent = '';
  const controles = document.createElement('div');
  controles.className = 'iswc-pie__controls';
  const paleta = document.createElement('iswc-palette-selector');
  paleta.setAttribute('scope', 'root');
  paleta.setAttribute('aria-label', 'Elegir paleta');
  const modo = document.createElement('iswc-theme-toggle');
  modo.setAttribute('scope', 'root');
  controles.append(paleta, modo);
  footerEl.append(nota, controles);
  return footerEl;
}

pie();

// Los controles del plugin son el chrome de la pagina: se cargan sin el aviso de origen.
// La importacion es dinamica: el pie ya esta pintado aunque el loader no llegue.
try {
  const { loadUI } = await import('./_plugin.js');
  await loadUI(TAGS, { aviso: false });
} catch (e) {
  // Sin red (o sin plugin disponible) el pie se queda sin controles: la pagina sigue siendo usable.
  console.warn('pie: no se pudieron cargar los controles del pie:', e);
}
