// @contexto INDICE.md · demos/README.md
const SHA = new URLSearchParams(location.search).get('sha');
if (!/^[0-9a-f]{40}$/.test(SHA ?? '')) throw new Error('Falta ?sha=<40 hex>: el SHA del kit va fijado en la URL');
const BASE = `https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@${SHA}/dist/cdn/core/`;

const hoja = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${BASE}fx.min.css` });
document.head.append(hoja);
const { rememberShape, shapeOf } = await import(`${BASE}forma.min.mjs`);
const { setFx } = await import(`${BASE}fx.min.mjs`);

const CLAVE = 'ejemplo:demo:mesas';
const lista = document.querySelector('#mesas');
const estado = document.querySelector('#estado');
const caja = (clase, texto) => Object.assign(document.createElement('li'), { className: clase, textContent: texto });

lista.replaceChildren(...Array.from({ length: shapeOf(CLAVE, 4) }, () => {
  const esqueleto = caja('iswc-fx-skeleton', 'Mesa 00 · libre');
  esqueleto.setAttribute('aria-hidden', 'true');
  return esqueleto;
}));

await new Promise((listo) => setTimeout(listo, 800));
const mesas = Array.from({ length: 6 }, (_, i) => `Mesa ${i + 1}`);
lista.replaceChildren(...mesas.map((m) => caja('iswc-fx-pop', m)));
setFx(lista.firstElementChild, 'radar', 'info');
lista.removeAttribute('aria-busy');
estado.textContent = `${mesas.length} mesas`;
rememberShape(CLAVE, mesas.length);
document.documentElement.dataset.listo = '';
