// @contexto INDICE.md · src/cdn/build/README.md
/**
 * bundle-kit.ts — build único del kit con `splitting` (plan D5, fase F3).
 *
 *   entradasKit(raiz, manifest)   entradas publicadas: componentes y módulos de `src/components` + `src/core` + loader + lib.
 *   catalogoLoader(manifest, e)   `__IS_LOADER_CATALOG__` desde el manifest y las rutas previstas (antes del build).
 *   bundleKit(opts)               UN `esbuild.build`: `<cat>/<tag>.min.mjs`, `core/<x>.min.mjs`, `lib/<x>.min.mjs`,
 *                                 `core/loader.min.mjs` y los chunks compartidos en `_chunks/chunk-<hash>.mjs`.
 *   zodExterno() / aiExterno()    plugins: `zod` y `src/ai` quedan fuera del grafo (se cargan una vez y en diferido).
 *
 * Todas las salidas viven a un nivel de `dist/cdn/` (`actions/`, `core/`, `lib/`, `_chunks/`), así un externo relativo
 * (`../lib/zod.min.mjs`) vale igual desde una entrada que desde un chunk. Sin lista de «componentes externos»: lo que
 * comparten dos entradas sale como chunk y el core (`IswcElement`, `attrs`, `base-sheets`…) existe UNA vez.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { build, type Plugin } from 'esbuild';
import type { BundleKitOptions, BundleKitResult, CatalogoLoader, EntradaKit, ItemManifestKit } from './bundle-kit.schemas.js';
import { aliasKit } from './alias.js';
import { publicadoCore } from './publicado-core.js';
import { cssVirtual } from './css-virtual.js';
import { loaderDefines } from './bundle-min.js';

/** Extensión de los módulos ES publicados (D2): `.mjs` = módulo, `.js` = clásico. */
export const EXT_MODULE = '.mjs';

/** Carpeta de los chunks compartidos dentro de `dist/cdn`. */
export const FOLDER_CHUNKS = '_chunks';

/** Módulos de capa 2 del loader (`src/cdn/loader-<x>.ts` → `core/loader-<x>.min.mjs`), plan D7 / F4. */
export const LAYERS_LOADER = ['sheets', 'store', 'mirrors', 'pages', 'ref', 'hashes', 'autoload', 'plugin', 'plugin-externo', 'gateway'];

/**
 * Módulos que el kit publica para que los CONSUMIDORES los importen por alias: la fuente (`src/…`)
 * y la ruta pública (`<carpeta>/<nombre>.min`). Un plugin que importa `@jeff-aporta/iswc-base/<ruta>`
 * necesita que esa ruta exista en `dist/cdn/` del pin; si no, el CDN responde 404.
 */
export const MODULES_CONSUMIDOR: [string, string][] = [
  ['src/styles/palette-build.ts', 'styles/palette-build.min'],
  ['src/styles/palette-registry.ts', 'styles/palette-registry.min'],
  ['src/previews/_kit/render.ts', 'previews/_kit/render.min'],
  ['src/previews/_kit/anatomia.ts', 'previews/_kit/anatomia.min'],
  ['src/cdn/collect-iswc-tags.ts', 'cdn/collect-iswc-tags.min'],
];

const barras = (p: string) => p.replaceAll('\\', '/');

/** Fuente de `src/components` que se publica: ni índices, ni schemas, ni previews, ni los compañeros de doc-demo. */
function esPublicable(nombre: string): boolean {
  if (!/\.(ts|js)$/.test(nombre) || nombre.endsWith('.d.ts')) return false;
  if (/^index\.(ts|js)$/.test(nombre) || nombre.endsWith('.schemas.ts')) return false;
  if (nombre.includes('.selfcheck.') || nombre.includes('.preview.')) return false;
  // El armazón de las demos se publica en `preview/` (una sola vez): no en la carpeta del componente.
  return !/^(demo-compartida|doc-demo-(boot|host|galeria|estado))\.(ts|js)$/.test(nombre);
}

async function recorrer(dir: string, out: string[] = []): Promise<string[]> {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await recorrer(p, out);
    else if (esPublicable(e.name)) out.push(p);
  }
  return out;
}

/** Los `.ts` del core (todos, incluidos los `*.schemas.ts`): el core se publica entero. */
async function recorrerTs(dir: string, out: string[] = []): Promise<string[]> {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await recorrerTs(p, out);
    else if (e.name.endsWith('.ts')) out.push(p);
  }
  return out;
}

const tagCorto = (tag: string) => tag.replace(/^iswc-/, '');

/**
 * Entradas del build. Los módulos de `src/components` conservan su ruta pública de siempre (`<carpeta>/<nombre>.min`):
 * varios utils se consumen por URL (`diagrams/theme`, `helpers/md-lite`…). La carpeta es la
 * categoría del manifest; los que no son tags usan su carpeta de primer nivel.
 */
export async function entradasKit(raiz: string, manifest: ItemManifestKit[]): Promise<EntradaKit[]> {
  const compRoot = join(raiz, 'src', 'components');
  const categoria = new Map(manifest.map((m) => [tagCorto(m.tag), m.category]));
  const entradas: EntradaKit[] = [];
  for (const f of (await recorrer(compRoot)).sort()) {
    const nombre = basename(f).replace(/\.(ts|js)$/, '');
    const carpeta = categoria.get(nombre) ?? relative(compRoot, f).split(/[\\/]/)[0];
    entradas.push({ in: f, out: `${carpeta}/${nombre}.min` });
  }
  // El core se organization por dominios (`base/`, `dom/`, `format/`, `data/`, `app/`) y sus ficheros se
  // renombran a ingles, pero la RUTA PUBLICADA no cambia: es la que consumen 24 repos por CDN y por pin.
  // `publicadoCore` (cdn/build/publicado-core.ts) es el mapa: fuente `base/template.ts` -> `core/plantilla.min.mjs`.
  const coreRoot = join(raiz, 'src', 'core');
  for (const f of (await recorrerTs(coreRoot)).sort()) {
    const rel = relative(coreRoot, f).replaceAll('\\', '/');
    const publicado = publicadoCore(rel);
    if (publicado.includes('.selfcheck.')) continue;
    // Los `*.schemas.ts` son contratos (W54), no módulos: no son entradas del bundle. El `schemas.ts` del
    // nucleo si se publica (lo consumen los plugins).
    if (publicado.endsWith('.schemas.ts') && publicado !== 'schemas.ts') continue;
    entradas.push({ in: f, out: `core/${publicado.replace(/\.ts$/, '')}.min` });
  }
  // Módulos que los CONSUMIDORES (plugins y apps) piden por alias y necesitan una ruta PUBLICADA
  // (`@jeff-aporta/iswc-base/<ruta>`): sin esta entrada, ese import apunta a una ruta que el kit no
  // publica y el CDN responde 404 (pasó con `styles/palette-build.js` y `styles/palette-registry.js`,
  // que rompía `<iswc-palette-selector>`). Se publican como el resto del kit (`<ruta>.min.mjs`).
  for (const [rel, out] of MODULES_CONSUMIDOR) entradas.push({ in: join(raiz, rel), out });
  entradas.push({ in: join(raiz, 'src', 'cdn', 'loader.ts'), out: 'core/loader.min' });
  // Capa 2 del loader (F4): entradas propias para que su nombre sea estable (`core/loader-<x>.min.mjs`) y el núcleo
  // las pida con `import()` solo al primer uso.
  for (const layer of LAYERS_LOADER) {
    entradas.push({ in: join(raiz, 'src', 'cdn', `loader-${layer}.ts`), out: `core/loader-${layer}.min` });
  }
  for (const lib of ['obj', 'ref-obj', 'zod']) {
    entradas.push({ in: join(raiz, 'src', 'vendor-distributions', 'shared', 'lib', `${lib}.ts`), out: `lib/${lib}.min` });
  }
  return entradas;
}

/** Catálogo del loader: cada tag del manifest con archivo propio (`<cat>/<file>.min.mjs` entre las entradas). */
export function catalogoLoader(manifest: ItemManifestKit[], entradas: EntradaKit[]): CatalogoLoader {
  const salidas = new Set(entradas.map((e) => e.out));
  const catalogo: CatalogoLoader = {
    aliases: { charts: 'data-viz', 'data-viz': 'data-viz', dataviz: 'data-viz' },
    categories: {},
    tags: {},
  };
  for (const m of manifest) {
    const file = tagCorto(m.tag);
    if (!salidas.has(`${m.category}/${file}.min`)) continue;
    (catalogo.categories[m.category] ??= []).push(file);
    catalogo.tags[m.tag] = { category: m.category, file };
    catalogo.tags[file] = { category: m.category, file };
  }
  return catalogo;
}

/** `zod` → `../lib/zod.min.mjs` (externo), salvo para el propio `lib/zod.ts` que lo empaqueta. */
export function zodExterno(route = `../lib/zod.min${EXT_MODULE}`): Plugin {
  return {
    name: 'zod-externo',
    setup(b) {
      b.onResolve({ filter: /^zod$/ }, (args) => (/[\\/]lib[\\/]zod\.ts$/.test(args.importer) ? null : { path: route, external: true }));
    },
  };
}

/** Un módulo de `src/ai` (no sus schemas ni `motores/`) queda externo: `<desde><nombre>.min.mjs`. */
export function aiExterno(aiRoot: string, desde = '../lib/ai/'): Plugin {
  const raizAi = barras(aiRoot);
  return {
    name: 'ai-externo',
    setup(b) {
      b.onResolve({ filter: /\.(ts|js)$/ }, (args) => {
        if (args.kind === 'entry-point') return null;
        const abs = resolve(args.resolveDir, args.path);
        if (barras(dirname(abs)) !== raizAi) return null;
        return { path: `${desde}${basename(abs).replace(/\.(ts|js)$/, '')}.min${EXT_MODULE}`, external: true };
      });
    },
  };
}

/**
 * Catálogo compacto: `aliases` + `categories` (el loader reconstruye `tags` como `iswc-<file>` y `<file>`). Solo si esa
 * reconstrucción da exactamente los mismos `tags`; si no, va el catálogo entero.
 */
export function catalogoCompacto(c: CatalogoLoader): Partial<CatalogoLoader> {
  const derivados: CatalogoLoader['tags'] = {};
  for (const [category, files] of Object.entries(c.categories)) {
    for (const file of files) {
      derivados[`iswc-${file}`] = { category, file };
      derivados[file] = { category, file };
    }
  }
  const claves = Object.keys(c.tags);
  const iguales = claves.length === Object.keys(derivados).length
    && claves.every((k) => derivados[k]?.category === c.tags[k].category && derivados[k]?.file === c.tags[k].file);
  return iguales ? { aliases: c.aliases, categories: c.categories } : c;
}

/**
 * `__IS_LOADER_CATALOG__` y `__IS_ASSET_HASHES__` se sustituyen SOLO en `src/cdn/loader.ts`, como texto. Un `define`
 * con objeto lo inyecta esbuild como variable compartida y, con splitting, cae en el chunk de runtime que importa
 * TODO el kit (F3: 25 KB de catálogo en el cierre de cada componente).
 */
export function catalogoInLoader(catalogo: Partial<CatalogoLoader>, hashes: Record<string, string> = {}): Plugin {
  return {
    name: 'catalogo-en-loader',
    setup(b) {
      b.onLoad({ filter: /[\\/]src[\\/]cdn[\\/]loader\.ts$/ }, async (args) => {
        const fuente = await readFile(args.path, 'utf8');
        const contents = fuente
          .replace(/(?<!declare const )\b__IS_LOADER_CATALOG__\b/g, `(${JSON.stringify(catalogo)})`)
          .replace(/(?<!declare const )\b__IS_ASSET_HASHES__\b/g, `(${JSON.stringify(hashes)})`);
        return { contents, loader: 'ts' };
      });
    },
  };
}

/**
 * La ruta a `lib/zod.min.mjs` es RELATIVA al archivo publicado, así que cambia con su profundidad
 * (`core/x.min.mjs` → `../lib/zod.min.mjs`; `previews/_kit/x.min.mjs` → `../../lib/zod.min.mjs`).
 * El guardian de imports rotos (X7) falla si la ruta no resuelve: aquí se corrige al publicar.
 */
const ROUTE_ZOD_RELATIVA = '../lib/zod.min.mjs';
export function routeZodPublicada(rel: string): string {
  const route = barras(relative(dirname(rel), 'lib/zod.min.mjs'));
  return route.startsWith('.') ? route : `./${route}`;
}

/** Un solo `esbuild.build` con todas las entradas. Escribe en `outdir` (con el banner de cada archivo) y devuelve el metafile. */
export async function bundleKit(opts: BundleKitOptions): Promise<BundleKitResult> {
  const catalogo = catalogoCompacto(opts.catalogo ?? { aliases: {}, categories: {}, tags: {} });
  const plugins: Plugin[] = [aliasKit(), catalogoInLoader(catalogo), cssVirtual(opts.staging ? { staging: opts.staging } : {}), zodExterno()];
  if (opts.aiRoot) plugins.push(aiExterno(opts.aiRoot));
  plugins.push(...(opts.plugins ?? []));
  const r = await build({
    entryPoints: opts.entradas,
    outdir: opts.outdir,
    bundle: true,
    splitting: true,
    minify: true,
    metafile: true,
    write: false,
    format: 'esm',
    target: opts.target ?? 'es2020',
    legalComments: 'none',
    chunkNames: `${FOLDER_CHUNKS}/[name]-[hash]`,
    outExtension: { '.js': EXT_MODULE },
    // Solo el SHA (una cadena se inlina donde se usa); catálogo y hashes van por `catalogoEnLoader`.
    define: { __IS_BUILD_SHA__: loaderDefines({}, {}, opts.sha ?? 'main').__IS_BUILD_SHA__! },
    logLevel: 'warning',
    plugins,
  });
  const archivos: string[] = [];
  for (const f of r.outputFiles) {
    const rel = barras(relative(opts.outdir, f.path));
    const banner = opts.banner?.(rel) ?? null;
    await mkdir(dirname(f.path), { recursive: true });
    if (typeof f.text === 'string' && f.text.includes(ROUTE_ZOD_RELATIVA)) {
      const route = routeZodPublicada(rel);
      await writeFile(f.path, `${banner ? `${banner}\n` : ''}${f.text.split(ROUTE_ZOD_RELATIVA).join(route)}`);
    } else {
      await writeFile(f.path, banner ? `${banner}\n${f.text}` : f.contents);
    }
    archivos.push(rel);
  }
  return { metafile: r.metafile, archivos: archivos.sort() };
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `EXT_MODULE` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const EXT_MODULO = EXT_MODULE;

/**
 * @deprecated Renombrado a `FOLDER_CHUNKS` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const CARPETA_CHUNKS = FOLDER_CHUNKS;

/**
 * @deprecated Renombrado a `LAYERS_LOADER` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const CAPAS_LOADER = LAYERS_LOADER;

/**
 * @deprecated Renombrado a `MODULES_CONSUMIDOR` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const MODULOS_CONSUMIDOR = MODULES_CONSUMIDOR;

/**
 * @deprecated Renombrado a `catalogoInLoader` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const catalogoEnLoader = catalogoInLoader;

/**
 * @deprecated Renombrado a `routeZodPublicada` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const rutaZodPublicada = routeZodPublicada;
