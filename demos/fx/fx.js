// @contexto INDICE.md · demos/README.md
import { useFx, setFx } from '../../dist/cdn/core/fx.min.mjs';
import { rememberShape, shapeOf } from '../../dist/cdn/core/iswc-storage.min.mjs';

const EFECTOS = ['pulse', 'radar', 'run', 'breathe', 'shimmer', 'flash', 'pop', 'skeleton'];
const TONOS = ['danger', 'warning', 'success', 'info', 'brand'];
const caja = (clases, texto) => Object.assign(document.createElement('div'), { className: `caja ${clases}`, textContent: texto });

document.querySelector('#efectos').append(...EFECTOS.map((e) => caja(`iswc-fx-${e} iswc-fx-info`, e)));
document.querySelector('#tonos').append(...TONOS.map((t) => caja(`iswc-fx-radar iswc-fx-${t}`, t)));

document.querySelector('#sombra').append(...EFECTOS.map((e) => {
  const host = document.createElement('div');
  const raiz = host.attachShadow({ mode: 'open' });
  raiz.innerHTML = '<style>.caja{display:grid;place-items:center;min-height:4em;padding:.5em;border-radius:.5em;background:var(--iswc-bg);border:.0625em solid var(--iswc-border);font-size:.8125em}</style><div></div>';
  useFx(raiz);
  const dentro = raiz.lastElementChild;
  dentro.className = 'caja';
  dentro.textContent = `${e} (shadow)`;
  setFx(dentro, e, 'brand');
  dentro.classList.add('caja');
  return host;
}));

const CLAVE = 'demo:fx:filas';
const forma = document.querySelector('#forma');
forma.innerHTML = '<div class="fila"><label>Filas <input id="n" type="number" min="0" max="200"></label><button id="guardar">Recordar forma</button></div><div class="esqueletos" id="lista"></div>';
const entrada = forma.querySelector('#n');
const pintar = () => forma.querySelector('#lista').replaceChildren(...Array.from({ length: shapeOf(CLAVE, 3) }, () => caja('iswc-fx-skeleton', 'cargando')));
entrada.value = shapeOf(CLAVE, 3);
forma.querySelector('#guardar').addEventListener('click', () => { rememberShape(CLAVE, Number(entrada.value)); pintar(); });
pintar();
