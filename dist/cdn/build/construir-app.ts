// @contexto INDICE.md · src/cdn/build/README.md
/**
 * construir-app.ts — el conversor TS → `.mjs` de las apps del kit (F10; ADR «conversor construirApp, 2026-11-05»).
 * Una app Deno lo ejecuta desde el pin, la MISMA herramienta en todos los proyectos:
 *
 *   deno run -A https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha>/dist/cdn/build/construir-app.ts --config=build.json [--watch]
 *   import { construirApp } from '<misma URL>';   await construirApp({ raiz, prefijo: 'av', … });
 *
 *   construirApp(opts)            UN build de esbuild con splitting de `src/js/**` y `view/**` → `<salida>/` y lo que lo rodea.
 *   vigilarApp(opts, antes?)      reconstruye al cambiar `src/` o `view/` (`antes`: p. ej. compilar el SCSS).
 *   rutaPublicada(raiz, fuente)   `src/js/x.ts` → `js/x.min.mjs`, `view/v/x.ts` → `view/v/x.min.mjs`.
 *
 * Pasos de `construirApp` (contrato en agents/specs/cdn.md §Conversor construirApp):
 *   1. Entradas: cada `.ts` de `entradas` (sin `.d.ts`/`.test.ts`, ni `agents/tests/`, `stagehand/`, carpetas con punto) se
 *      publica como `.min.mjs`. Raíces = fuentes de `tags`, `app` de cada página y módulos que los HTML citan: van al
 *      build con splitting; el resto sale suelto y autónomo (tests, barriles). Los `planos` aparte en IIFE
 *      (`boot.ts` → `<salida>/boot.js`, clásico: tema antes del primer pintado).
 *   2. esbuild `splitting`, `format: 'esm'`, `minify`, `.min.mjs` y `_chunks/[name]-[hash].mjs` propios de la app. El alias
 *      `@jeff-aporta/iswc-base/<ruta>` queda externo y se reescribe a `<cdn><ruta>` (la URL del pin, la misma que usa el
 *      loader: una instancia por módulo). `zod` y `externos` los resuelve el import map. `iswc:css` incrusta la hoja del
 *      staging (`css-virtual.ts`). `import.meta.url` de cada fuente vale lo que valdría publicada sola (su ruta en
 *      `<salida>`), aunque su código acabe en un chunk: así `new URL('./x.css', import.meta.url)` sigue funcionando.
 *   3. Hojas: cada `.css` del staging (espejo de la raíz, `.tmp-scss/`) → `<salida>/<ruta sin src/>.css`, minificada.
 *   4. Lote opcional del armazón (`lote-kit.ts`), desde el pin publicado.
 *   5. Sellado `?v=` solo en origen mutable (`stamp-hashes.ts`, `sellarMjs: false`: ningún `.mjs` lleva `?v=` dentro).
 *   6. `deps.json` de la app (`graph.ts`: cierre por tag) y registrador `<prefijo>Loader.min.mjs`
 *      (`registerApp({ tag: { href, type: 'module' } })`, `deps` compactos en `<prefijo>Loader.deps.json` que pide con la
 *      primera interacción y pasa con `configure({ deps })`, y `<html data-icons>` desde `deno.json` → `iswc.host`).
 *   7. HTML: entre `<template data-iswc="precarga:inicio"></template>` y `<template data-iswc="precarga:fin"></template>`, import map (alias y `zod` del pin),
 *      loader y registrador (y `boot.js`, si la página no lo trae). El `modulepreload` del cierre del kit y del de la app
 *      y las hojas base van en `<salida>/boot.js`, que los pone según la página (`precarga-boot.ts`). Fuera del bloque
 *      solo pone o quita el `?v=` de las referencias a `<salida>`, también dentro de los guiones propios de la página
 *      (`./index.js` a su lado): si uno pidiera otro `?v=` que el HTML, el módulo se cargaría dos veces. Idempotente.
 *   8. Publicación ATÓMICA: el build se compila en una carpeta aparte del mismo disco (`<salida>/../.tmp-construir-app`),
 *      y al final se copia a `<salida>`: primero los ficheros nuevos, después los HTML y al final se quitan los chunks de
 *      hace dos generaciones. `<salida>` NO se borra: una página abierta durante la compilación sigue pidiendo sus
 *      ficheros (cero 404) y, si el build falla, `<salida>` queda como estaba.
 * Sigue siendo de cada app: sus entradas y vistas, el SCSS (`build:scss`), sus íconos, su despliegue y sus tests.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, watch, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { execSync } from 'node:child_process';
import process from 'node:process';
import { build, stop, transform, type Metafile, type Plugin } from 'esbuild';
import type { ConstruirAppOpts, InformeBuild, PaginaApp } from './construir-app.schemas.ts';
import type { DepsJson } from './graph.schemas.ts';
import { ALIAS_KIT } from './alias.ts';
import { cssVirtual } from './css-virtual.ts';
import { CARPETA_CHUNKS, EXT_MODULO } from './bundle-kit.ts';
import { cierreDe, conVersiones, depsJson, unirDeps } from './graph.ts';
import { ASSET_HASHES_NAME, esChunk, hashFile, hashesJson, mjsReferenciadosEn, sinSelloUrl, stampDirectory } from './stamp-hashes.ts';
import { esUrlInmutable, withAssetHash } from './asset-url.ts';
import { hashBase } from './hash.ts';
import { construirLoteKit } from './lote-kit.ts';
import { BOOT, guionPrecarga } from './precarga-boot.ts';
import type { PrecargaPaginas } from './precarga-boot.schemas.ts';

const REPO_KIT = 'Jeff-Aporta/is-webcomponents';
const MARCA_INICIO = '<template data-iswc="precarga:inicio"></template>';
const MARCA_FIN = '<template data-iswc="precarga:fin"></template>';
/** Marca de la raíz de `<salida>` relativa a cada archivo publicado; se sustituye tras el build (paso 2). */
const RAIZ_APP = '@@iswc-raiz-app@@';
const CARPETAS_FUERA = new Set(['tests', 'stagehand', 'node_modules', 'vendor']);
/** Recursos de `url()` en las hojas de la app: quedan relativos (no se empaquetan). */
const RECURSOS_CSS = ['*.otf', '*.woff', '*.woff2', '*.ttf', '*.svg', '*.png', '*.jpg', '*.jpeg', '*.webp', '*.gif', '*.avif'];
/** Fuente que se incrusta su hoja con `import css from 'iswc:css'` (no necesita la `.css` hermana por red). */
const USA_ISWC_CSS = /from\s*['"]iswc:css['"]/;

const barras = (p: string) => p.replaceAll('\\', '/');

function listar(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e): string[] => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name.startsWith('.') || CARPETAS_FUERA.has(e.name) ? [] : listar(p, ext);
    return e.name.endsWith(ext) && !e.name.endsWith('.d.ts') && !e.name.endsWith('.test.ts') ? [p] : [];
  });
}

/** Ruta publicada (relativa a `<salida>`) de una fuente: sin `src/` delante y con `.min.mjs`. */
export function rutaPublicada(raiz: string, fuente: string): string {
  return barras(relative(raiz, resolve(raiz, fuente))).replace(/^src\//, '').replace(/\.(?:ts|js|mjs)$/, `.min${EXT_MODULO}`);
}

/** `../` hasta la raíz de `<salida>` desde un archivo publicado (`./` en la raíz). */
const subirA = (rel: string) => '../'.repeat(rel.split('/').length - 1) || './';

/** SHA del pin desde `src/js/iswc.ts` (la URL del loader). */
function pinDeLaApp(raiz: string): string | null {
  const iswc = join(raiz, 'src', 'js', 'iswc.ts');
  return existsSync(iswc) ? readFileSync(iswc, 'utf8').match(/@([0-9a-f]{40})\//)?.[1] ?? null : null;
}

function leerDenoJson(raiz: string): { iswc?: { host?: unknown } } {
  const f = join(raiz, 'deno.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
}

function git(raiz: string, args: string): string {
  try {
    return execSync(`git ${args}`, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || 'unknown';
  } catch {
    return 'unknown';
  }
}

/** `@jeff-aporta/iswc-base/<ruta>` → `<cdn><ruta>`, externo (la app lo escribe con la ruta publicada, `core/x.min.mjs`). */
function aliasAlPin(cdn: string): Plugin {
  return {
    name: 'alias-al-pin',
    setup(b) {
      b.onResolve({ filter: /^@jeff-aporta\/iswc-base\// }, (a) => ({ path: cdn + a.path.slice(ALIAS_KIT.length), external: true }));
    },
  };
}

/**
 * Alias de OTRO plugin (`@jeff-aporta/iswc-ui-kit/`) → su base en el CDN: sus módulos quedan EXTERNOS
 * (el navegador los pide por URL, una sola instancia en la página) en vez de fallar al empaquetar.
 */
function aliasExterno(aliases: Record<string, string>): Plugin {
  const entradas = Object.entries(aliases ?? {});
  return {
    name: 'alias-externo',
    setup(b) {
      for (const [prefijo, base] of entradas) {
        const filtro = new RegExp(`^${prefijo.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`);
        const raiz = base.endsWith('/') ? base : `${base}/`;
        b.onResolve({ filter: filtro }, (a) => ({ path: raiz + a.path.slice(prefijo.length), external: true }));
      }
    },
  };
}

/** `import.meta.url` de cada fuente de la app → su URL publicada, resuelta desde la raíz de `<salida>` (paso 2). */
function metaUrlPublicada(raiz: string): Plugin {
  return {
    name: 'meta-url-publicada',
    setup(b) {
      b.onLoad({ filter: /\.(?:ts|js|mjs)$/ }, (a) => {
        if (a.namespace !== 'file' || /[\\/]node_modules[\\/]/.test(a.path) || relative(raiz, a.path).startsWith('..')) return undefined;
        const texto = readFileSync(a.path, 'utf8');
        if (!/\bimport\.meta\.url\b/.test(texto)) return undefined;
        const url = `new URL(${JSON.stringify(rutaPublicada(raiz, a.path))},new URL(${JSON.stringify(RAIZ_APP)},import.meta.url)).href`;
        return { contents: texto.replace(/\bimport\.meta\.url\b/g, url), loader: a.path.endsWith('.ts') ? 'ts' : 'js' };
      });
    },
  };
}

/** Grafo del kit al pin: el vendorizado (`deps.json` unido) o el publicado (índice + `deps/<cat>.json`). */
async function depsDelKit(raiz: string, cdn: string, pin: string, ruta: string): Promise<DepsJson> {
  const local = join(raiz, ruta);
  if (existsSync(local)) return JSON.parse(readFileSync(local, 'utf8'));
  const bajar = async (rel: string) => {
    const r = await fetch(cdn + rel, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`construirApp: ${cdn}${rel} → ${r.status} (¿pin anterior a F7? vendoriza deps.json)`);
    return r.json();
  };
  const indice = await bajar('deps.json');
  if (!indice?.categorias) return indice;
  const partes: Record<string, DepsJson> = {};
  for (const cat of [...new Set([...Object.values(indice.categorias as Record<string, string>), 'core'])].sort()) partes[cat] = await bajar(`deps/${cat}.json`);
  return unirDeps(partes, pin);
}

/**
 * Tags que el kit NO trae pero que un plugin del registro (`plugins.json` del pin) publica: el loader los
 * enruta en runtime (`L.load('<tag>')`), así que no hay cierre del kit que precargar. Sin registro legible: vacío.
 */
async function tagsDePlugins(cdn: string): Promise<Set<string>> {
  try {
    const r = await fetch(`${cdn}plugins.json`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) return new Set();
    const j = await r.json() as { plugins?: { tags?: string[] }[] };
    return new Set((j.plugins ?? []).flatMap((p) => p.tags ?? []));
  } catch {
    return new Set();
  }
}

/** Snippet del registrador: `<html data-icons>` = `deno.json` → `iswc.host` + `assets/iconify/` (o el propio servidor). */
function iconos(host: unknown): string[] {
  if (typeof host !== 'string' || !/^https?:\/\//.test(host)) return [];
  const base = new URL('assets/iconify/', host.endsWith('/') ? host : `${host}/`).href;
  return [`{const h=document.documentElement,p=${JSON.stringify(base)};if(!h.dataset.icons)h.dataset.icons=location.origin===new URL(p).origin?p:new URL("../../assets/iconify/",raiz).href;}`];
}

/** Páginas por defecto: `index.html` y los `view/**\/*.html` que llevan las marcas. */
function paginasPorDefecto(raiz: string): PaginaApp[] {
  const todas = [join(raiz, 'index.html'), ...listar(join(raiz, 'view'), '.html')].filter((f) => existsSync(f));
  return todas.filter((f) => readFileSync(f, 'utf8').includes(MARCA_INICIO)).map((f) => ({ archivo: barras(relative(raiz, f)) }));
}

/** `href`/`src`, `import('…')` y `from '…'` de un HTML. */
const URLS_HTML = [/(\s(?:href|src)\s*=\s*["'])([^"']+)(["'])/gi, /(\bimport\s*\(\s*["'])([^"']+)(["'])/g, /(\bfrom\s*["'])([^"']+)(["'])/g];

function reescribirUrlsHtml(texto: string, fn: (url: string) => string): string {
  return URLS_HTML.reduce((t, re) => t.replace(re, (_w, a: string, u: string, b: string) => `${a}${fn(u)}${b}`), texto);
}

/** Ni esquema (`https:`, `data:`), ni `//`, ni `#`, ni ruta absoluta: una URL relativa al documento (o a su `<base>`). */
const esRelativa = (u: string) => !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(u);

/** URLs relativas del HTML fuera del bloque de precarga. */
function urlsDelHtml(texto: string): string[] {
  const ini = texto.indexOf(MARCA_INICIO);
  const fin = texto.indexOf(MARCA_FIN);
  const fuera = ini < 0 || fin < ini ? texto : texto.slice(0, ini) + texto.slice(fin + MARCA_FIN.length);
  const out: string[] = [];
  reescribirUrlsHtml(fuera, (u) => {
    if (esRelativa(u)) out.push(u);
    return u;
  });
  return out;
}

/** Carpeta contra la que resuelve un HTML sus URLs relativas: la de `<base href>` (una base absoluta = la raíz de la app). */
function baseDelHtml(raiz: string, archivo: string, html: string): string {
  const base = html.match(/<base\s[^>]*href\s*=\s*["']([^"']*)["']/i)?.[1];
  if (base === undefined) return dirname(archivo);
  if (base.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(base)) return raiz;
  return resolve(dirname(archivo), base);
}

/**
 * Copia el contenido de `origen` en `destino` (archivos y carpetas). NO borra lo que ya está en `destino`: lo que
 * este build no vuelve, se queda (una página abierta durante la compilación sigue pidiendo sus ficheros).
 */
function publicar(origen: string, destino: string): void {
  mkdirSync(destino, { recursive: true });
  for (const name of readdirSync(origen)) {
    const de = join(origen, name);
    const a = join(destino, name);
    if (statSync(de).isDirectory()) publicar(de, a);
    else {
      mkdirSync(dirname(a), { recursive: true });
      // Copia + renombrado: quien lee durante la publicación ve el fichero viejo o el nuevo, nunca a medias.
      const temporal = `${a}.tmp-publicar`;
      copyFileSync(de, temporal);
      renameSync(temporal, a);
    }
  }
}

/**
 * Se van los chunks que este build NO publicó y que son de hace DOS generaciones: los del build anterior se quedan
 * (una página abierta durante la compilación los pide) y los más viejos, no. `umbral` es el inicio del build anterior.
 */
function purgarChunks(final: string, nuevos: Set<string>, umbral: number): string[] {
  if (!umbral) return [];
  const folder = join(final, CARPETA_CHUNKS);
  if (!existsSync(folder)) return [];
  const fuera: string[] = [];
  for (const name of readdirSync(folder)) {
    const rel = `${CARPETA_CHUNKS}/${name}`;
    if (nuevos.has(rel)) continue;
    const file = join(folder, name);
    if (!statSync(file).isFile()) continue;
    if (statSync(file).mtimeMs >= umbral) continue;
    rmSync(file, { force: true });
    fuera.push(rel);
  }
  return fuera.sort();
}

/** Cuándo empezó el build anterior (0 si no hay sello): el umbral para purgar los chunks de hace dos generaciones. */
function startOfPreviousBuild(final: string): number {
  const sello = join(final, 'build-stamp.json');
  if (!existsSync(sello)) return 0;
  try {
    const j = JSON.parse(readFileSync(sello, 'utf8')) as { inicio?: unknown };
    return typeof j.inicio === 'number' ? j.inicio : 0;
  } catch {
    return 0;
  }
}

/** Escribe un fichero sin que nadie lo lea a medias: se escribe aparte y se renombra encima. */
function escribirAtomicamente(file: string, texto: string): void {
  const temporal = `${file}.tmp-publicar`;
  writeFileSync(temporal, texto);
  renameSync(temporal, file);
}

/**
 * Construye la app. Ver la cabecera: entradas → bundle → hojas → lote → `?v=` → deps y registrador → HTML → publicación.
 *
 * El build compila en `WORK` (una carpeta aparte del MISMO disco) y solo al final se publica en `PUBLICADO`:
 * primero los ficheros nuevos, después los HTML y al final los chunks de hace dos generaciones. Así una página
 * abierta durante la compilación no recibe ningún 404 y, si el build falla, `dist/` queda como estaba.
 */
export async function construirApp(opts: ConstruirAppOpts): Promise<InformeBuild> {
  const raiz = resolve(opts.raiz);
  const PUBLICADO = join(raiz, opts.salida ?? join('dist', 'cdn'));
  const WORK = join(dirname(PUBLICADO), '.tmp-construir-app');
  rmSync(WORK, { recursive: true, force: true });
  try {
    return await construirEn(opts, raiz, PUBLICADO, WORK);
  } finally {
    rmSync(WORK, { recursive: true, force: true });
  }
}

/** El build en la carpeta de trabajo `WORK`: al final se publica en `PUBLICADO` (nada de `PUBLICADO` hasta entonces). */
async function construirEn(opts: ConstruirAppOpts, raiz: string, PUBLICADO: string, WORK: string): Promise<InformeBuild> {
  const OUT = WORK;
  const staging = join(raiz, opts.staging ?? '.tmp-scss');
  const pin = opts.pin ?? pinDeLaApp(raiz);
  if (!pin) throw new Error('construirApp: falta `pin` (ni src/js/iswc.ts declara un SHA de 40 hex)');
  const cdn = opts.cdn ?? `https://cdn.jsdelivr.net/gh/${opts.repo ?? REPO_KIT}@${pin}/dist/cdn/`;
  if (!cdn.endsWith('/')) throw new Error(`construirApp: \`cdn\` debe terminar en «/» (${cdn})`);
  const deno = leerDenoJson(raiz);
  const mutable = opts.origenMutable ?? !esUrlInmutable(String(deno.iswc?.host ?? ''));
  const externos = [...new Set(['zod', ...(opts.externos ?? [])])];
  const define = opts.define ?? {};
  /** Cuándo empezó ESTE build: el sello (`build-stamp.json`) lo guarda y el siguiente lo usa de umbral. */
  const inicioBuild = Date.now();
  /** Cuándo empezó el build ANTERIOR (0 si no hay): los chunks más viejos que eso son de hace dos generaciones. */
  const inicioPrevio = startOfPreviousBuild(PUBLICADO);

  // 1. Entradas. Raíces (las que carga el navegador): las fuentes de `tags`, las `app` de cada página y los módulos que
  // los HTML citan fuera del bloque. Solo ellas entran al build con splitting: si cada archivo fuese entrada, cada
  // módulo saldría en su propio chunk (un chunk por conjunto de entradas que lo alcanzan) y la página pediría más
  // archivos que el build por archivo. El resto de fuentes se publica suelto y autónomo (tests, hosts, barriles).
  const planos = new Set((opts.planos ?? []).map((p) => resolve(raiz, p)));
  const fuentes = (opts.entradas ?? ['src/js', 'view']).flatMap((d) => listar(join(raiz, d), '.ts')).filter((f) => !planos.has(f)).sort();
  const fuentePorSalida = new Map(fuentes.map((f) => [rutaPublicada(raiz, f), f]));
  const paginas = (opts.html ?? paginasPorDefecto(raiz)).map((p) => (typeof p === 'string' ? { archivo: p } : p));
  const raices = new Set<string>();
  const tags = opts.tags ?? {};
  for (const f of Object.values(tags)) raices.add(resolve(raiz, f));
  for (const p of paginas) {
    for (const item of p.app ?? []) if (!tags[item]) raices.add(resolve(raiz, item));
    const archivo = join(raiz, p.archivo);
    if (!existsSync(archivo)) continue;
    const texto = readFileSync(archivo, 'utf8');
    const baseDir = baseDelHtml(raiz, archivo, texto);
    for (const u of urlsDelHtml(texto)) {
      const rel = barras(relative(PUBLICADO, resolve(baseDir, u.split(/[?#]/)[0]!)));
      const f = fuentePorSalida.get(rel);
      if (f) raices.add(f);
    }
  }
  const conRaices = raices.size > 0;
  const aEntrada = (f: string) => ({ in: f, out: rutaPublicada(raiz, f).replace(/\.mjs$/, '') });
  const entradas = fuentes.filter((f) => !conRaices || raices.has(f)).map(aEntrada);
  const sueltas = conRaices ? fuentes.filter((f) => !raices.has(f)).map(aEntrada) : [];

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  // 2. Un build con splitting (raíces) y, aparte, las fuentes sueltas, cada una autónoma
  const comun = {
    outdir: OUT,
    absWorkingDir: raiz,
    bundle: true,
    format: 'esm' as const,
    target: 'es2022',
    minify: true,
    write: false as const,
    legalComments: 'none' as const,
    outExtension: { '.js': EXT_MODULO },
    define,
    external: externos,
    logLevel: 'warning' as const,
    plugins: [aliasAlPin(cdn), aliasExterno(opts.aliases ?? {}), cssVirtual({ staging, fuentes: raiz }), metaUrlPublicada(raiz)],
  };
  const r = await build({ ...comun, entryPoints: entradas, splitting: true, metafile: true, chunkNames: `${CARPETA_CHUNKS}/[name]-[hash]` });
  const metafile: Metafile = r.metafile;
  const salidasSueltas = sueltas.length ? (await build({ ...comun, entryPoints: sueltas })).outputFiles : [];
  const archivos: string[] = [];
  let bytes = 0;
  const marca = new RegExp(`(["'\`])${RAIZ_APP}\\1`, 'g');
  for (const f of [...r.outputFiles, ...salidasSueltas]) {
    const rel = barras(relative(OUT, f.path));
    mkdirSync(dirname(f.path), { recursive: true });
    if (/\.m?js$/.test(rel)) {
      const texto = f.text.replace(marca, JSON.stringify(subirA(rel)));
      writeFileSync(f.path, texto);
      bytes += texto.length;
    } else writeFileSync(f.path, f.contents);
    archivos.push(rel);
  }
  for (const p of planos) {
    const salida = join(OUT, p.split(/[\\/]/).pop()!.replace(/\.ts$/, '.js'));
    const rp = await build({ entryPoints: [p], absWorkingDir: raiz, bundle: true, format: 'iife', target: 'es2019', minify: true, write: false, legalComments: 'none', define, external: externos });
    writeFileSync(salida, rp.outputFiles[0]!.text);
    bytes += rp.outputFiles[0]!.text.length;
    archivos.push(barras(relative(OUT, salida)));
  }

  // 3. Hojas del staging
  for (const css of listar(staging, '.css')) {
    const rel = barras(relative(staging, css)).replace(/^src\//, '');
    const rc = await build({ entryPoints: [css], bundle: true, minify: true, write: false, logLevel: 'error', external: RECURSOS_CSS });
    mkdirSync(dirname(join(OUT, rel)), { recursive: true });
    writeFileSync(join(OUT, rel), rc.outputFiles[0]!.text);
    archivos.push(rel);
  }

  // 4. Lote del armazón
  const necesitaDepsKit = !!opts.lote || (opts.html ?? []).some((p) => typeof p !== 'string' && p.kit?.length) || !opts.html;
  const depsKit = necesitaDepsKit ? await depsDelKit(raiz, cdn, pin, opts.depsKit ?? join('src', 'vendor', 'iswc-base', 'deps.json')) : { sha: pin, tags: {}, core: {} };
  const loteRel = opts.lote ? (opts.lote.archivo ?? 'kit-lote.min.mjs') : null;
  const enLote = new Set<string>();
  if (opts.lote && loteRel) {
    const l = await construirLoteKit({ cdn, deps: depsKit, tags: opts.lote.tags, salida: join(OUT, loteRel), cache: join(raiz, '.tmp', 'kit-lote', pin) });
    for (const t of l.tags) enLote.add(t);
    archivos.push(loteRel);
    console.log(`[construirApp] ${loteRel}: ${l.tags.length} tags del kit · ${l.modulos} módulos · ${l.bytes} B`);
  }

  // 5. ?v= solo en origen mutable; un `.mjs` que otro importa por ruta relativa no lo lleva (una URL para todos).
  const hashes: Record<string, string> = mutable ? await stampDirectory(OUT, undefined, { sellarMjs: false }) : {};
  const compartidos = mutable ? await mjsReferenciadosEn(OUT) : new Set<string>();
  // Los chunks ya llevan el hash en el nombre: su URL es una sola, sin `?v=`.
  for (const rel of Object.keys(hashes)) if (compartidos.has(rel) || esChunk(rel)) delete hashes[rel];
  const conV = (rel: string) => (hashes[rel] ? withAssetHash(rel, hashes[rel]!) : rel);

  // 6. deps.json de la app y registrador
  const pubTag: Record<string, string> = {};
  for (const [tag, fuente] of Object.entries(tags)) {
    const pub = rutaPublicada(raiz, fuente);
    if (!fuentePorSalida.has(pub)) throw new Error(`construirApp: ${tag} → ${fuente} no es una entrada del build`);
    pubTag[tag] = pub;
  }
  const deps = conVersiones(depsJson({ metafile, outdir: OUT, cwd: raiz, sha: pin, tags: pubTag, core: {} }), hashes, compartidos);
  writeFileSync(join(OUT, 'deps.json'), `${JSON.stringify(deps)}\n`);
  const rutas: string[] = [];
  const indice = new Map<string, number>();
  const i = (rel: string) => {
    if (!indice.has(rel)) indice.set(rel, rutas.push(conV(rel)) - 1);
    return indice.get(rel)!;
  };
  const pares = Object.keys(pubTag).sort().map((t) => `${JSON.stringify(t)}:{href:u(${i(pubTag[t]!)}),type:"module"}`);
  if (loteRel) for (const t of [...enLote].sort()) pares.push(`${JSON.stringify(t)}:{href:u(${i(loteRel)}),type:"module"}`);
  const registrador = `${opts.prefijo}Loader.min${EXT_MODULO}`;
  // Los cierres (`deps`) no viajan en el registrador, que está en la ruta crítica de cada página, ni se piden al cargar:
  // solo sirven para precargar de una vez lo que se pida DESPUÉS (cada página ya precarga su arranque desde el HTML).
  // Van compactos en `<prefijo>Loader.deps.json` (chunks del cierre de cada tag; la entrada es el `href` registrado) y
  // el registrador los pide con la primera interacción (`pointerover`, `keydown`, `touchstart`), antes de navegar, y
  // se los pasa al loader con `configure({ deps })`.
  const depsRegistro = `${opts.prefijo}Loader.deps.json`;
  const chunks: string[] = [];
  const indiceChunk = new Map<string, number>();
  const compacto: Record<string, number[]> = {};
  for (const t of Object.keys(pubTag).sort()) {
    const propios = deps.tags[t]!.filter((m) => esChunk(m));
    if (!propios.length) continue;
    compacto[t] = propios.map((m) => {
      if (!indiceChunk.has(m)) indiceChunk.set(m, chunks.push(m.slice(CARPETA_CHUNKS.length + 1, -EXT_MODULO.length)) - 1);
      return indiceChunk.get(m)!;
    });
  }
  writeFileSync(join(OUT, depsRegistro), `${JSON.stringify({ c: chunks, t: compacto })}\n`);
  const hrefDeps = mutable ? withAssetHash(depsRegistro, await hashFile(join(OUT, depsRegistro), depsRegistro)) : depsRegistro;
  const fuenteRegistrador = [
    'const L=globalThis.iswcLoader;',
    `if(!L)throw new Error("${opts.prefijo}Loader: falta iswcLoader (carga antes el loader del kit)");`,
    `const raiz=new URL("./",import.meta.url),c=${JSON.stringify(rutas)},u=i=>new URL(c[i],raiz).href;`,
    `L.registerApp({${pares.join(',')}},{installSheets:false});`,
    Object.keys(compacto).length
      ? `{let p=0;const d=()=>{if(p++)return;fetch(new URL(${JSON.stringify(hrefDeps)},raiz)).then(r=>r.ok?r.json():null).then(j=>{if(!j)return;const o={};for(const[t,a]of Object.entries(j.t))o[t]=a.map(i=>new URL("${CARPETA_CHUNKS}/"+j.c[i]+"${EXT_MODULO}",raiz).href);L.configure({deps:o})}).catch(()=>{})};if(typeof addEventListener==="function")for(const e of["pointerover","keydown","touchstart"])addEventListener(e,d,{once:true,passive:true});}`
      : '',
    ...iconos(deno.iswc?.host),
  ].join('');
  writeFileSync(join(OUT, registrador), (await transform(fuenteRegistrador, { minify: true, format: 'esm', target: 'es2022' })).code);
  archivos.push(registrador, 'deps.json', depsRegistro);
  if (opts.plugin) {
    // Contrato `iswc-plugin/v1` (src/cdn/loader.md §Plugins): lo que `iswcLoader.loadPlugin` lee de OTRA app. Rutas relativas
    // al manifiesto, con el mismo `?v=` del registrador; el cierre de chunks va tal cual (los chunks no llevan `?v=`).
    const pluginTags: Record<string, string> = {};
    const pluginDeps: Record<string, string[]> = {};
    const chunksPlugin = new Set<string>();
    // Tags que la app publica y NO empiezan por su prefijo (los del ecosistema: `iswc-*`, que el kit no renombra).
    // Los declara la app (`plugin.registra`): sin esta lista, un tag ajeno al prefijo es un error del build.
    const declarados = new Set(opts.plugin.registra ?? []);
    for (const t of Object.keys(pubTag).sort()) {
      if (!t.startsWith(`${opts.prefijo}-`) && !declarados.has(t)) throw new Error(`construirApp: plugin ${opts.plugin.app}: el tag ${t} no empieza por ${opts.prefijo}- (ni está en «registra»)`);
      pluginTags[t] = conV(pubTag[t]!);
      const chunksDe = deps.tags[t]!.filter((m) => esChunk(m));
      // El cierre se declara SIEMPRE (vacío si el tag no tiene chunks): quien carga el plugin sabe de antemano qué
      // precargar, sin descubrirlo tag a tag (cascada).
      pluginDeps[t] = chunksDe;
      for (const c of chunksDe) chunksPlugin.add(c);
    }
    // Paletas: UN archivo, `palettes.json` junto a `plugin.json` (ruta fija que infiere `iswcLoader.cargarPlugin`, sin
    // declararlo en el manifiesto). Fuente: `src/palettes.json` (array). Vacío o ausente = el plugin no publica paletas.
    const plug = opts.plugin;
    const fuentePaletas = join(raiz, plug.paletas ?? join('src', 'palettes.json'));
    const paletas: string[] = [];
    if (existsSync(fuentePaletas) && statSync(fuentePaletas).isFile()) {
      const lista: unknown = JSON.parse(readFileSync(fuentePaletas, 'utf8'));
      if (!Array.isArray(lista)) throw new Error(`construirApp: plugin ${plug.app}: ${relative(raiz, fuentePaletas)} debe ser un array de paletas`);
      for (const p of lista as { value?: unknown }[]) {
        if (typeof p?.value !== 'string' || !/^[a-z][a-z0-9-]*$/.test(p.value)) throw new Error(`construirApp: plugin ${plug.app}: cada paleta lleva value en minúsculas, dígitos y guiones (${JSON.stringify(p?.value)})`);
      }
      if (lista.length) {
        writeFileSync(join(OUT, 'palettes.json'), `${JSON.stringify(lista)}\n`);
        paletas.push('palettes.json');
      }
    }
    const herramientas = (plug.herramientas ?? []).map((h) => {
      if (!existsSync(join(OUT, h.ruta))) throw new Error(`construirApp: plugin ${plug.app}: la herramienta ${h.nombre} apunta a ${h.ruta}, que no existe en ${relative(raiz, OUT)}`);
      return h;
    });
    // Vistas, layouts y rutas: lo que hace que una app sea un plugin COMPLETO (el gateway enruta por ruta).
    const vistas: Record<string, { titulo?: string; ruta: string; tags: string[]; layout?: string }> = {};
    const layouts: Record<string, { titulo?: string; ruta?: string; tags: string[] }> = {};
    const rutas: Record<string, string> = {};
    for (const [nombre, layout] of Object.entries(opts.plugin.layouts ?? {})) {
      if (layout.ruta && !existsSync(join(raiz, layout.ruta))) {
        throw new Error(`construirApp: plugin ${opts.plugin.app}: el layout ${nombre} apunta a ${layout.ruta}, que no existe`);
      }
      layouts[nombre] = { ...(layout.titulo ? { titulo: layout.titulo } : {}), ...(layout.ruta ? { ruta: layout.ruta } : {}), tags: layout.tags };
    }
    for (const [nombre, vista] of Object.entries(opts.plugin.vistas ?? {})) {
      if (!existsSync(join(raiz, vista.ruta))) {
        throw new Error(`construirApp: plugin ${opts.plugin.app}: la vista ${nombre} apunta a ${vista.ruta}, que no existe`);
      }
      for (const tag of vista.tags) {
        if (!(tag in pubTag)) throw new Error(`construirApp: plugin ${opts.plugin.app}: la vista ${nombre} pide el tag ${tag}, que la app no publica`);
      }
      if (vista.layout && !(vista.layout in layouts)) {
        throw new Error(`construirApp: plugin ${opts.plugin.app}: la vista ${nombre} usa el layout ${vista.layout}, que no está declarado`);
      }
      vistas[nombre] = {
        ...(vista.titulo ? { titulo: vista.titulo } : {}),
        ruta: vista.ruta,
        tags: vista.tags,
        ...(vista.layout ? { layout: vista.layout } : {}),
      };
    }
    for (const [ruta, nombreVista] of Object.entries(opts.plugin.rutas ?? {})) {
      if (!ruta.startsWith('/')) throw new Error(`construirApp: plugin ${opts.plugin.app}: la ruta ${ruta} empieza por barra (/${ruta})`);
      if (!(nombreVista in vistas)) throw new Error(`construirApp: plugin ${opts.plugin.app}: la ruta ${ruta} apunta a la vista ${nombreVista}, que no está declarada`);
      rutas[ruta] = nombreVista;
    }
    // Hash de contenido de lo que el plugin publica (registrador, entradas, chunks y paletas): el manifiesto lleva su
    // hash para que quien lo carga pueda sellar `?v=` y comprobar que el plugin trae hash (contrato de rendimiento).
    const rutasConHash = [...new Set([registrador, ...Object.values(pubTag), ...[...chunksPlugin].sort(), ...paletas])].sort();
    const pluginHashes: Record<string, string> = {};
    for (const rel of rutasConHash) pluginHashes[rel] = await hashFile(join(OUT, rel), rel);
    // Carpeta de íconos que publica el plugin: SOLO si de verdad la publica (con su índice `icons.json` al lado).
    // El núcleo la usa para pedir los íconos sin 404; sin esta declaración no pide nada a esa carpeta.
    const iconsFolder = 'src/assets/iconify/';
    const publishesIcons = existsSync(join(raiz, iconsFolder, 'icons.json'));
    const manifiesto = {
      schema: 'iswc-plugin/v1', app: opts.plugin.app, repo: opts.plugin.repo, prefijo: `${opts.prefijo}-`,
      ...(opts.plugin.titulo ? { titulo: opts.plugin.titulo } : {}), ...(opts.plugin.version ? { version: opts.plugin.version } : {}),
      loader: registrador, kit: { repo: opts.repo ?? REPO_KIT, sha: pin },
      tags: pluginTags, deps: pluginDeps,
      ...(declarados.size ? { registra: [...declarados].sort() } : {}),
      ...(chunksPlugin.size ? { chunks: [...chunksPlugin].sort() } : {}),
      hashes: pluginHashes,
      ...(publishesIcons ? { iconos: iconsFolder } : {}),
      ...(herramientas.length ? { herramientas } : {}),
      ...(Object.keys(vistas).length ? { vistas } : {}), ...(Object.keys(layouts).length ? { layouts } : {}), ...(Object.keys(rutas).length ? { rutas } : {}),
      ...(opts.plugin.datos ? { datos: opts.plugin.datos } : {}),
    };
    for (const p of paletas) archivos.push(p);
    writeFileSync(join(OUT, 'plugin.json'), `${JSON.stringify(manifiesto)}
`);
    archivos.push('plugin.json');
  }
  if (mutable) {
    hashes[registrador] = await hashFile(join(OUT, registrador), registrador);
    writeFileSync(join(OUT, ASSET_HASHES_NAME), hashesJson(hashes));
    archivos.push(ASSET_HASHES_NAME);
  }
  writeFileSync(join(OUT, 'build-stamp.json'), JSON.stringify({
    build: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), lastbuild: Date.now(), inicio: inicioBuild, gitCommit: git(raiz, 'rev-parse HEAD'), gitBranch: git(raiz, 'rev-parse --abbrev-ref HEAD'), kit: pin,
  }));
  archivos.push('build-stamp.json');

  // 7. HTML
  const salidas = new Map(Object.entries(metafile.outputs).map(([p, o]) => [barras(relative(OUT, resolve(raiz, p))), o]));
  const cierre = (rel: string) => cierreDe(metafile, rel, raiz, OUT);
  const tocados: string[] = [];
  const htmlPendiente: { archivo: string; texto: string }[] = [];
  const precargaPaginas: PrecargaPaginas = {};
  const escribirHtml: (() => void)[] = [];
  for (const pagina of paginas) {
    const archivo = join(raiz, pagina.archivo);
    const texto = readFileSync(archivo, 'utf8');
    const ini = texto.indexOf(MARCA_INICIO);
    const fin = texto.indexOf(MARCA_FIN);
    if (ini < 0 || fin < ini) throw new Error(`construirApp: ${pagina.archivo} no tiene las marcas ${MARCA_INICIO} … ${MARCA_FIN}`);
    const fuera = texto.slice(0, ini) + texto.slice(fin);
    if (/<script[^>]*type\s*=\s*["']importmap["']/i.test(fuera)) throw new Error(`construirApp: ${pagina.archivo} trae un import map fuera del bloque (lo escribe el conversor)`);
    const baseDir = baseDelHtml(raiz, archivo, texto);
    const url = (rel: string) => {
      const r2 = barras(relative(baseDir, join(PUBLICADO, rel)));
      return r2.startsWith('.') ? r2 : `./${r2}`;
    };
    // Cierre de la app (entradas + chunks) y lo del kit que esos módulos importan por alias.
    const app = new Set<string>();
    for (const item of pagina.app ?? []) {
      const pub = pubTag[item] ?? (existsSync(join(raiz, item)) ? rutaPublicada(raiz, item) : null);
      if (!pub || !salidas.has(pub)) throw new Error(`construirApp: ${pagina.archivo}: «${item}» no es un tag ni una entrada de la app`);
      for (const m of cierre(pub)) app.add(m);
    }
    const kit = new Set<string>(depsKit.core['loader'] ?? ['core/loader.min.mjs']);
    for (const tag of pagina.kit ?? []) {
      if (enLote.has(tag)) continue;
      const c = depsKit.tags[tag];
      if (!c && (await tagsDePlugins(cdn)).has(tag)) continue; // lo trae un plugin: lo enruta el loader
      if (!c) throw new Error(`construirApp: ${pagina.archivo}: ${tag} no está en el deps.json del pin`);
      for (const m of c) kit.add(m);
    }
    for (const m of app) {
      for (const imp of salidas.get(m)?.imports ?? []) {
        if (!imp.external || imp.kind !== 'import-statement' || !imp.path.startsWith(cdn)) continue;
        const rel = imp.path.slice(cdn.length);
        const core = rel.match(/^core\/(.+)\.min\.mjs$/)?.[1];
        for (const k of (core && depsKit.core[core]) || [rel]) kit.add(k);
      }
    }
    const hojas = [...app].filter((m) => {
      const f = fuentePorSalida.get(m);
      return f && existsSync(join(OUT, m.replace(/\.min\.mjs$/, '.css'))) && !USA_ISWC_CSS.test(readFileSync(f, 'utf8'));
    });
    const zod = `${cdn}lib/zod.min.mjs`;
    const mapa = { imports: { [ALIAS_KIT]: cdn, zod, ...(opts.aliases ?? {}), ...(opts.importMap ?? {}) } };
    // La precarga va en `boot.js`; en la página quedan el import map, el cargador y el registrador.
    precargaPaginas[barras(relative(raiz, archivo))] = {
      modulos: [
        ...[...kit].sort().map((m) => `${cdn}${m}`),
        ...(kit.has('lib/zod.min.mjs') ? [] : [zod]),
        ...(opts.precargas ?? []),
        ...(loteRel ? [`~${conV(loteRel)}`] : []),
        ...[...app].sort().map((m) => `~${conV(m)}`),
      ],
      datos: hojas.sort().map((m) => `~${m.replace(/\.min\.mjs$/, '.css')}`),
      hojas: [`${cdn}is-base.min.css`, `${cdn}palettes.min.css`],
    };
    const fueraDelBloque = texto.slice(0, ini) + texto.slice(fin);
    const yaTraeBoot = urlsDelHtml(fueraDelBloque).some((u) => resolve(baseDir, u.split(/[?#]/)[0]!) === join(PUBLICADO, BOOT));
    const lineas = () => [
      `<script type="importmap">${JSON.stringify(mapa)}</script>`,
      ...(/^[0-9a-f]{40}$/.test(pin) ? [`<meta name="iswc-precargado" content="${pin}">`] : []),
      ...(yaTraeBoot ? [] : [`<script src="${url(conV(BOOT))}"></script>`]),
      `<script type="module" src="${cdn}core/loader.min.mjs"></script>`,
      `<script type="module" src="${url(conV(registrador))}"></script>`,
    ];
    const sangria = texto.slice(texto.lastIndexOf('\n', ini) + 1, ini).match(/^[ \t]*/)?.[0] ?? '';
    // Fuera del bloque: `?v=` en las referencias a <salida> (o se quita si no toca).
    const sellar = (u: string) => {
      if (!esRelativa(u)) return u;
      const rel = barras(relative(PUBLICADO, resolve(baseDir, u.split(/[?#]/)[0]!)));
      if (rel.startsWith('..') || isAbsolute(rel)) return u;
      const newFile = join(OUT, rel);
      if (!existsSync(newFile) || !statSync(newFile).isFile()) return u;
      const limpio = sinSelloUrl(u);
      return hashes[rel] ? withAssetHash(limpio, hashes[rel]!) : limpio;
    };
    // Los `./guion.js` y `./hoja.css` de la página: por dentro llevan los mismos sellos que el HTML, y el suyo sale de su texto.
    const sellarPropio = (u: string) => {
      const limpio = sinSelloUrl(u);
      const ext = limpio.match(/^\.\/[^/?#]+\.(js|css)$/)?.[1];
      const propio = resolve(baseDir, limpio);
      if (!ext || !existsSync(propio)) return sellar(u);
      const antes = readFileSync(propio, 'utf8');
      const ahora = ext === 'js' ? reescribirUrlsHtml(antes, sellar) : antes;
      const rel = barras(relative(raiz, propio));
      if (ahora !== antes && !htmlPendiente.some((h) => h.archivo === rel)) htmlPendiente.push({ archivo: rel, texto: ahora });
      return mutable ? withAssetHash(limpio, hashBase(ahora)) : limpio;
    };
    // Al final: el sello de `boot.js` depende de la precarga de TODAS las páginas.
    escribirHtml.push(() => {
      const bloque = [MARCA_INICIO, ...lineas(), MARCA_FIN].join(`\n${sangria}`);
      const nuevo = reescribirUrlsHtml(texto.slice(0, ini), sellarPropio) + bloque + reescribirUrlsHtml(texto.slice(fin + MARCA_FIN.length), sellarPropio);
      if (nuevo === texto) return;
      htmlPendiente.push({ archivo: pagina.archivo, texto: nuevo });
      tocados.push(pagina.archivo);
    });
  }
  if (paginas.length) {
    const boot = join(OUT, BOOT);
    const propio = existsSync(boot) ? readFileSync(boot, 'utf8') : '';
    const guion = guionPrecarga(precargaPaginas, `${barras(relative(PUBLICADO, raiz))}/`);
    writeFileSync(boot, `${propio.trimEnd()}${guion}`);
    bytes += guion.length;
    if (!archivos.includes(BOOT)) archivos.push(BOOT);
    if (mutable) {
      hashes[BOOT] = await hashFile(boot, BOOT);
      writeFileSync(join(OUT, ASSET_HASHES_NAME), hashesJson(hashes));
    }
  }
  for (const escribir of escribirHtml) escribir();

  // 8. Publicación: primero los ficheros nuevos, después los HTML y al final los chunks de hace dos generaciones.
  //    `<salida>` NO se borra: lo que no vuelve en este build se queda (una página abierta durante la compilación
  //    sigue pidiendo sus ficheros). Solo se van los chunks que ya no pide nadie y son de hace dos generaciones.
  publicar(WORK, PUBLICADO);
  for (const h of htmlPendiente) escribirAtomicamente(join(raiz, h.archivo), h.texto);
  const chunksAntiguos = purgarChunks(PUBLICADO, new Set(archivos.filter((a) => a.startsWith(`${CARPETA_CHUNKS}/`))), inicioPrevio);

  const informe: InformeBuild = {
    entradas: entradas.length + sueltas.length + planos.size,
    chunks: archivos.filter((a) => a.startsWith(`${CARPETA_CHUNKS}/`)).length,
    bytes,
    archivos: archivos.sort(),
    html: tocados,
    chunksAntiguos,
    tags: [...Object.keys(pubTag), ...enLote].sort(),
    tagsSinMd: Object.entries(tags).filter(([, f]) => !existsSync(join(raiz, f).replace(/\.ts$/, '.md'))).map(([t]) => t).sort(),
    origenMutable: mutable,
  };
  console.log(`[construirApp] ${informe.entradas} entradas + ${informe.chunks} chunks · ${Math.round(bytes / 1024)} KB · ${registrador} · ${informe.tags.length} tags · ${tocados.length} HTML reescritos · ?v= ${mutable ? 'sí' : 'no'} · kit @${pin.slice(0, 12)}`);
  return informe;
}

/** Reconstruye al cambiar `src/` o `view/` (salvo vendor). `antes` corre antes de cada reconstrucción (p. ej. el SCSS). */
export async function vigilarApp(opts: ConstruirAppOpts, antes?: () => unknown): Promise<void> {
  const raiz = resolve(opts.raiz);
  let t: ReturnType<typeof setTimeout> | undefined;
  let corriendo = false;
  const rehacer = async () => {
    if (corriendo) return;
    corriendo = true;
    try {
      await antes?.();
      await construirApp(opts);
    } catch (e) {
      console.error('[watch]', e instanceof Error ? e.message : e);
    } finally {
      corriendo = false;
    }
  };
  for (const dir of ['src', 'view'].map((d) => join(raiz, d)).filter((d) => existsSync(d))) {
    watch(dir, { recursive: true }, (_e, f) => {
      if (!f || !/\.(?:ts|scss|json|md|html)$/.test(String(f)) || /vendor/.test(String(f))) return;
      clearTimeout(t);
      t = setTimeout(rehacer, 80);
    });
  }
  console.log('[watch] esperando cambios en src/ y view/…');
  await new Promise(() => {});
}

// CLI: `deno run -A <url>/construir-app.ts --config=build.json [--watch]` (raiz = carpeta del build.json salvo `raiz`).
if ((import.meta as { main?: boolean }).main) {
  const arg = process.argv.find((a) => a.startsWith('--config='))?.slice('--config='.length) ?? 'build.json';
  const config = resolve(arg);
  const opts = JSON.parse(readFileSync(config, 'utf8')) as ConstruirAppOpts;
  opts.raiz = resolve(dirname(config), opts.raiz ?? '.');
  await construirApp(opts);
  if (process.argv.includes('--watch')) await vigilarApp(opts);
  else await stop();
}
