// @contexto INDICE.md · src/cdn/build/README.md
/**
 * plugin-lib.ts — lo común del build de los kits que son plugins (iswc-ui-kit, iswc-data-kit), después de `construirApp`.
 * Cada función recibe la raíz del repo y se puede repetir: la segunda vez no cambia nada.
 *
 *   sellarManifiesto(raiz)        `?v=` con el hash del contenido en cada `file` de `view/demo/manifest.json`.
 *   zodPorUrlAbsoluta(raiz)       `zod` por la URL del kit en los `.mjs` de `dist/cdn`.
 *   baseDeIconos(raiz, prefijo)   el registrador busca los íconos en `src/assets/iconify/`, y su hash se vuelve a sellar.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashPorRuta } from './hash.ts';
import type { ManifiestoDemo, MapaImports, Sellos } from './plugin-lib.schemas.ts';

const ALIAS_KIT = '@jeff-aporta/iswc-base/';

/** Los archivos de una carpeta (con sus subcarpetas) cuyo nombre cumple `patron`; vacío si la carpeta no existe. */
function archivosDe(dir: string, patron: RegExp): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    return e.isDirectory() ? archivosDe(ruta, patron) : patron.test(e.name) ? [ruta] : [];
  });
}

/** Reescribe un archivo solo si cambia; dice si cambió. */
function reescribir(ruta: string, cambio: (texto: string) => string): boolean {
  const antes = readFileSync(ruta, 'utf8');
  const despues = cambio(antes);
  if (despues === antes) return false;
  writeFileSync(ruta, despues);
  return true;
}

/** Cada `file` de `view/demo/manifest.json` lleva el hash de su contenido: un JSON de vista cambiado no sale de la caché. */
export function sellarManifiesto(raiz: string): void {
  const ruta = join(raiz, 'view/demo/manifest.json');
  if (!existsSync(ruta)) return;
  const lista = JSON.parse(readFileSync(ruta, 'utf8')) as ManifiestoDemo;
  for (const item of lista) {
    const limpio = item.file.replace(/\?v=.*$/, '');
    const destino = join(raiz, 'view/demo', limpio);
    if (!existsSync(destino)) continue;
    item.file = `${limpio}?v=${createHash('sha1').update(readFileSync(destino)).digest('hex').slice(0, 8)}`;
  }
  writeFileSync(ruta, `${JSON.stringify(lista, null, 2)}\n`);
}

/**
 * `zod` por URL absoluta en los módulos publicados: quien carga el plugin puede no tener `zod` en su import map.
 * Es el MISMO archivo del kit que nombra `deno.json`, así que hay una sola instancia.
 */
export function zodPorUrlAbsoluta(raiz: string): void {
  const kit = (JSON.parse(readFileSync(join(raiz, 'deno.json'), 'utf8')) as MapaImports).imports?.[ALIAS_KIT];
  if (!kit) throw new Error(`build: deno.json no mapea ${ALIAS_KIT}`);
  const url = `${kit}lib/zod.min.mjs`;
  const n = archivosDe(join(raiz, 'dist/cdn'), /\.mjs$/)
    .filter((modulo) => reescribir(modulo, (texto) => texto.replace(/(\bfrom|\bimport)(["'])zod\2/g, `$1$2${url}$2`))).length;
  if (n) console.log(`[build] zod por URL absoluta en ${n} modulos (${url})`);
}

/**
 * La base de los íconos: el conversor la escribe como `assets/iconify/`, pero en estos kits viven en `src/assets/`.
 * Se corrige en el registrador publicado y su hash nuevo va a `asset-hashes.json`, a `plugin.json` y al `?v=` de las páginas.
 */
export function baseDeIconos(raiz: string, prefijo: string): void {
  const nombre = `${prefijo}Loader.min.mjs`;
  const publicado = join(raiz, 'dist/cdn');
  const archivo = join(publicado, nombre);
  if (!existsSync(archivo)) return;
  // Sin tocar las que ya apuntan a `src/`: repetir el paso no duplica el prefijo.
  if (!reescribir(archivo, (texto) => texto.replace(/(?<!src\/)assets\/iconify\//g, 'src/assets/iconify/'))) return;
  const hash = hashPorRuta(nombre, readFileSync(archivo, 'utf8'));
  const mapa = join(publicado, 'asset-hashes.json');
  if (existsSync(mapa)) {
    const datos = JSON.parse(readFileSync(mapa, 'utf8')) as Sellos;
    if (datos.files) datos.files[nombre] = hash;
    writeFileSync(mapa, JSON.stringify(datos));
  }
  const plugin = join(publicado, 'plugin.json');
  if (existsSync(plugin)) {
    const datos = JSON.parse(readFileSync(plugin, 'utf8')) as Sellos;
    if (datos.hashes) datos.hashes[nombre] = hash;
    writeFileSync(plugin, `${JSON.stringify(datos)}\n`);
  }
  const sello = new RegExp(`(${nombre.replace(/\./g, '\\.')}\\?v=)[0-9a-z]+`, 'g');
  for (const pagina of archivosDe(join(raiz, 'view'), /\.(html|js)$/)) reescribir(pagina, (texto) => texto.replace(sello, `$1${hash}`));
  console.log('[build] la base de los iconos apunta a src/assets/iconify/');
}
