// @contexto INDICE.md · src/cdn/build/README.md
/**
 * precarga-boot.ts — la precarga de cada página vive en `<salida>/boot.js`, no en su HTML.
 *
 * `construirApp` calcula el cierre de módulos de cada página. Escrito en el HTML eran decenas de `<link>`; aquí son
 * datos al final de `boot.js`, que es síncrono y va en la cabecera: al ejecutarse mira qué página es y pone sus `<link>`
 * antes de que el navegador llegue al cargador.
 *
 *   guionPrecarga(paginas)    el texto que se añade a `boot.js`.
 *   leerPrecarga(boot)        lo contrario: los datos que lleva un `boot.js` publicado (lo usa el guardián del contrato).
 *   urlDePrecarga(ref, base)  la URL de una referencia (`~ruta` = relativa a la carpeta de `boot.js`).
 */
import { ZPrecargaPaginas, type PrecargaPaginas } from './precarga-boot.schemas.ts';

export const BOOT = 'boot.js';
const INICIO = '/*iswc:precarga*/';
const FIN = '/*iswc:precarga:fin*/';

/** `~ruta` es relativa a la carpeta de `boot.js`; lo demás va tal cual. */
export function urlDePrecarga(ref: string, base: string): string {
  return ref.startsWith('~') ? `${base}${ref.slice(1)}` : ref;
}

/** Lo que corre en el navegador. Sin dependencias ni sintaxis nueva: se inserta como texto en un script clásico. */
const EJECUTOR = `function(paginas,raiz){
var guion=document.currentScript;if(!guion||!guion.src)return;
var base=new URL(raiz,guion.src).pathname,ruta=location.pathname;
ruta=ruta.indexOf(base)===0?ruta.slice(base.length):ruta;
if(!ruta||ruta.slice(-1)==='/')ruta+='index.html';
var p=paginas[ruta]||paginas[ruta+'.html']||paginas[ruta+'/index.html'];if(!p)return;
var lote=document.createDocumentFragment();
function pon(ref,atributos){
var l=document.createElement('link');
for(var k in atributos)l.setAttribute(k,atributos[k]);
l.href=ref.charAt(0)==='~'?new URL(ref.slice(1),guion.src).href:ref;
lote.appendChild(l);
}
p.modulos.forEach(function(r){pon(r,{rel:'modulepreload'})});
p.datos.forEach(function(r){pon(r,{rel:'preload',as:'fetch',crossorigin:''})});
p.hojas.forEach(function(r){pon(r,{rel:'stylesheet'})});
document.head.appendChild(lote);
}`.replaceAll('\n', '');

/** El texto que se añade a `boot.js`. `raiz` es la ruta de la carpeta de `boot.js` a la raíz de la app (`../../`). */
export function guionPrecarga(paginas: PrecargaPaginas, raiz: string): string {
  // `<` escapado: el texto puede acabar dentro de un <script>.
  const datos = JSON.stringify(paginas).replaceAll('<', '\\u003c');
  return `\n;(${EJECUTOR})(${INICIO}${datos}${FIN},${JSON.stringify(raiz)});\n`;
}

/** Los datos de precarga de un `boot.js` publicado; `{}` si no lleva. */
export function leerPrecarga(boot: string): PrecargaPaginas {
  const ini = boot.lastIndexOf(INICIO);
  const fin = boot.indexOf(FIN, ini);
  if (ini < 0 || fin < 0) return {};
  return ZPrecargaPaginas.parse(JSON.parse(boot.slice(ini + INICIO.length, fin)));
}
