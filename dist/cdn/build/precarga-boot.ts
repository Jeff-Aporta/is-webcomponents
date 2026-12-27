// @contexto INDICE.md · src/cdn/build/README.md
/**
 * precarga-boot.ts — la precarga de cada página vive en `<salida>/boot.js`, no en su HTML.
 *
 * `construirApp` calcula el cierre de módulos de cada página. Escrito en el HTML eran decenas de `<link>`; aquí son
 * datos al final de `boot.js`, que es síncrono y va en la cabecera: al ejecutarse mira qué página es y pone sus `<link>`
 * antes de que el navegador llegue al cargador.
 *
 * Los módulos se precargan cuando el import map ya está procesado, vaya `boot.js` antes o después: precargado sin mapa,
 * un `import 'zod'` falla, el navegador recuerda ese fallo y la página se queda en blanco (con la caché caliente, siempre).
 *
 * Cada dirección se escribe UNA vez en una tabla y cada página lleva sus posiciones: las páginas de una app comparten
 * casi todo su cierre, y repetirlo hacía crecer con el número de páginas un script que bloquea el pintado.
 *
 *   guionPrecarga(paginas)    el texto que se añade a `boot.js`.
 *   leerPrecarga(boot)        lo contrario: los datos que lleva un `boot.js` publicado (lo usa el guardián del contrato).
 *   urlDePrecarga(ref, base)  la URL de una referencia (`~ruta` = relativa a la carpeta de `boot.js`).
 */
import { ZPrecargaTabla, type PrecargaPagina, type PrecargaPaginas, type PrecargaTabla } from './precarga-boot.schemas.ts';

export const BOOT = 'boot.js';
const INICIO = '/*iswc:precarga*/';
const FIN = '/*iswc:precarga:fin*/';

/** `~ruta` es relativa a la carpeta de `boot.js`; lo demás va tal cual. */
export function urlDePrecarga(ref: string, base: string): string {
  return ref.startsWith('~') ? `${base}${ref.slice(1)}` : ref;
}

/**
 * Lo que corre en el navegador. Sin dependencias ni sintaxis nueva: se inserta como texto en un script clásico.
 * El mapa cuenta cuando ya tiene algo detrás: recién insertado aún no está procesado.
 */
const EJECUTOR = `function(tabla,raiz){
var guion=document.currentScript;if(!guion||!guion.src)return;
var base=new URL(raiz,guion.src).pathname,ruta=location.pathname;
ruta=ruta.indexOf(base)===0?ruta.slice(base.length):ruta;
if(!ruta||ruta.slice(-1)==='/')ruta+='index.html';
var g=tabla.paginas,p=g[ruta]||g[ruta+'.html']||g[ruta+'/index.html'];if(!p)return;
var lote;
function pon(n,atributos){
var ref=tabla.refs[n];
var l=document.createElement('link');
for(var k in atributos)l.setAttribute(k,atributos[k]);
l.href=ref.charAt(0)==='~'?new URL(ref.slice(1),guion.src).href:ref;
lote.appendChild(l);
}
function poner(rellenar){lote=document.createDocumentFragment();rellenar();document.head.appendChild(lote);}
function modulos(){poner(function(){p[0].forEach(function(r){pon(r,{rel:'modulepreload'})})});}
function hayMapa(){var m=document.querySelector('script[type="importmap"]');return !!(m&&m.nextSibling);}
poner(function(){
p[1].forEach(function(r){pon(r,{rel:'preload',as:'fetch',crossorigin:''})});
p[2].forEach(function(r){pon(r,{rel:'stylesheet'})});
});
if(hayMapa())return modulos();
var vigia=new MutationObserver(function(){if(hayMapa()){vigia.disconnect();modulos();}});
vigia.observe(document.head,{childList:true});
}`.replaceAll('\n', '');

/** Las páginas con cada dirección escrita una sola vez. */
function enTabla(paginas: PrecargaPaginas): PrecargaTabla {
  const lugar = new Map<string, number>();
  const pos = (refs: string[]): number[] => [...new Set(refs)].map((ref) => {
    if (!lugar.has(ref)) lugar.set(ref, lugar.size);
    return lugar.get(ref)!;
  });
  const indices = Object.fromEntries(Object.entries(paginas).map(([ruta, p]) => [ruta, [pos(p.modulos), pos(p.datos), pos(p.hojas)] as [number[], number[], number[]]]));
  return { refs: [...lugar.keys()], paginas: indices };
}

/** El texto que se añade a `boot.js`. `raiz` es la ruta de la carpeta de `boot.js` a la raíz de la app (`../../`). */
export function guionPrecarga(paginas: PrecargaPaginas, raiz: string): string {
  // `<` escapado: el texto puede acabar dentro de un <script>.
  const datos = JSON.stringify(enTabla(paginas)).replaceAll('<', '\\u003c');
  return `\n;(${EJECUTOR})(${INICIO}${datos}${FIN},${JSON.stringify(raiz)});\n`;
}

/** Los datos de precarga de un `boot.js` publicado; `{}` si no lleva. */
export function leerPrecarga(boot: string): PrecargaPaginas {
  const ini = boot.lastIndexOf(INICIO);
  const fin = boot.indexOf(FIN, ini);
  if (ini < 0 || fin < 0) return {};
  const { refs, paginas } = ZPrecargaTabla.parse(JSON.parse(boot.slice(ini + INICIO.length, fin)));
  const de = (pos: number[]): string[] => pos.map((n) => refs[n]!);
  return Object.fromEntries(Object.entries(paginas).map(([ruta, [modulos, datos, hojas]]): [string, PrecargaPagina] => [ruta, { modulos: de(modulos), datos: de(datos), hojas: de(hojas) }]));
}
