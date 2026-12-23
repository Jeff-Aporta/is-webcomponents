// @contexto INDICE.md · src/cdn/build/README.md
/**
 * graph.ts — el grafo del build único, sacado del metafile de esbuild (plan D5/D9, fase F3).
 *
 *   cierreDe(metafile, salida, cwd, outdir)   módulos que trae `salida` (ella incluida): solo `import` estáticos, sin externos.
 *   depsJson(opts)                            `dist/cdn/deps.json`: tag → cierre ordenado; lo usa el loader (F4) para precargar.
 *   exportsJson(opts)                         `dist/cdn/exports.json`: el `exports` del `package.json` de F6.
 *   partirDeps(deps, cat) / unirDeps(p, sha)  F7: índice `deps.json` + `deps/<cat>.json`, y de vuelta al grafo entero.
 *
 * Las rutas son relativas a `dist/cdn/` con barras (`actions/button.min.mjs`, `_chunks/chunk-ABC123.mjs`). Los
 * `import()` dinámicos no entran al cierre: se piden al usarse.
 */
import { posix, relative, resolve } from 'node:path';
import type { Metafile } from 'esbuild';
import type { DepsJson, DepsPartido, ExportsJson, GraphOptions } from './graph.schemas.js';

const barras = (p: string) => p.replaceAll('\\', '/');

/**
 * Cierre de `salida` (ruta relativa a `outdir`), ordenado. Un externo relativo que es OTRA salida del mismo build
 * (`../lib/zod.min.mjs`, F7) entra al cierre: el `modulepreload` lo cubre. Los externos fuera del build (`lib/ai/`)
 * no entran.
 */
export function closeOf(metafile: Metafile, salida: string, cwd: string, outdir: string): string[] {
  const clave = (p: string) => barras(relative(outdir, resolve(cwd, p)));
  const salidas = new Map(Object.entries(metafile.outputs).map(([p, o]) => [clave(p), o]));
  const visto = new Set<string>();
  const pending = [salida];
  while (pending.length) {
    const actual = pending.pop()!;
    if (visto.has(actual) || !salidas.has(actual)) continue;
    visto.add(actual);
    for (const i of salidas.get(actual)!.imports) {
      if (i.kind !== 'import-statement') continue;
      if (!i.external) pending.push(clave(i.path));
      else if (i.path.startsWith('.')) pending.push(posix.normalize(posix.join(posix.dirname(actual), i.path)));
    }
  }
  return [...visto].sort();
}

/** `deps.json`: cierre por tag y por módulo del core. */
export function depsJson(opts: GraphOptions): DepsJson {
  const cierre = (salida: string) => closeOf(opts.metafile, salida, opts.cwd, opts.outdir);
  const tags: Record<string, string[]> = {};
  for (const tag of Object.keys(opts.tags).sort()) tags[tag] = cierre(opts.tags[tag]);
  const core: Record<string, string[]> = {};
  for (const nombre of Object.keys(opts.core).sort()) core[nombre] = cierre(opts.core[nombre]);
  return { sha: opts.sha, tags, core };
}

/**
 * `deps.json` con `v`: el `?v=` (de `asset-hashes`) de cada ENTRADA que aparece en algún cierre. Los chunks no van:
 * su nombre ya es un hash y no se sellan. El loader lo usa en orígenes mutables (Pages/local) para pedir la entrada
 * con su `?v=` sin bajar asset-hashes.json; sobre un pin SHA lo ignora.
 */
export function withVersiones(deps: DepsJson, hashes: Record<string, string>, compartidos: Set<string> = new Set()): DepsJson {
  const v: Record<string, string> = {};
  for (const cierre of [...Object.values(deps.tags), ...Object.values(deps.core)]) {
    for (const route of cierre) if (!route.startsWith('_chunks/') && !compartidos.has(route) && hashes[route]) v[route] = hashes[route];
  }
  return { ...deps, v: Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) };
}

/**
 * `deps.json` partido (F7, tarea 0.1): un índice mínimo `deps.json` (`sha` + tag → categoría) y un `deps/<cat>.json`
 * por categoría con el cierre de sus tags y el `v` de las rutas de esos cierres; el del core va en `deps/core.json`.
 * El loader pide solo el de la categoría del tag (y nada si el HTML ya precargó el cierre). `sha` = SHA base del build
 * (HEAD al construir, el commit anterior al que lo publica): informativo, nunca se compara con el pin.
 */
export function splitDeps(deps: DepsJson, categoryOf: (tag: string) => string): DepsPartido {
  const categorias: Record<string, string> = {};
  const partes: Record<string, DepsJson> = {};
  const v = deps.v ?? {};
  const withV = (cierres: string[][]) => {
    const out: Record<string, string> = {};
    for (const route of cierres.flat().sort()) if (v[route]) out[route] = v[route];
    return out;
  };
  for (const tag of Object.keys(deps.tags)) {
    const cat = categoryOf(tag);
    categorias[tag] = cat;
    (partes[cat] ??= { sha: deps.sha, tags: {}, core: {} }).tags[tag] = deps.tags[tag];
  }
  for (const parte of Object.values(partes)) parte.v = withV(Object.values(parte.tags));
  partes.core = { sha: deps.sha, tags: {}, core: deps.core, v: withV(Object.values(deps.core)) };
  return { indice: { sha: deps.sha, categorias }, partes };
}

/** Une las partes en el `deps.json` completo de siempre (vendor de los consumidores, tests). */
export function joinDeps(partes: Record<string, DepsJson>, sha: string): DepsJson {
  const out: DepsJson = { sha, tags: {}, core: {}, v: {} };
  for (const parte of Object.values(partes)) {
    Object.assign(out.tags, parte.tags);
    Object.assign(out.core, parte.core);
    Object.assign(out.v!, parte.v ?? {});
  }
  return out;
}

/** `exports.json`: `./loader`, `./core/<x>`, `./<cat>/<tag>` y comodines por carpeta. */
export function exportsJson(opts: GraphOptions): ExportsJson {
  const out: ExportsJson = { './loader': './dist/cdn/core/loader.min.mjs' };
  const folders = new Set<string>();
  const publish = (route: string) => {
    out[`./${route.replace(/\.min\.mjs$/, '')}`] = `./dist/cdn/${route}`;
    folders.add(route.split('/')[0]);
  };
  for (const route of Object.values(opts.core).sort()) publish(route);
  for (const route of [...new Set(Object.values(opts.tags))].sort()) publish(route);
  for (const carpeta of [...folders, 'lib'].sort()) out[`./${carpeta}/*`] = `./dist/cdn/${carpeta}/*.min.mjs`;
  return out;
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `closeOf` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cierreDe = closeOf;

/**
 * @deprecated Renombrado a `withVersiones` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const conVersiones = withVersiones;

/**
 * @deprecated Renombrado a `splitDeps` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const partirDeps = splitDeps;

/**
 * @deprecated Renombrado a `joinDeps` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const unirDeps = joinDeps;
