// @contexto INDICE.md · src/cdn/build/README.md
/**
 * verificar-imports-publicados.ts — GUARDIÁN de las rutas publicadas del kit.
 *
 * Un plugin (o una app) que consume el kit por alias pide `@jeff-aporta/iswc-base/<ruta>`. Su build
 * reescribe ese alias a la URL del pin (`<cdn><ruta>`): si el kit NO publica esa ruta, el navegador
 * recibe un 404 y el módulo que lo importaba no carga (pasó con `styles/palette-build.js` y
 * `styles/palette-registry.js`, que rompieron `<iswc-palette-selector>`).
 *
 *   deno run -A verificar-imports-publicados.ts --dist=dist/cdn [--kit=<carpeta local>] [--json]
 *
 *   --dist=<carpeta>   dist del consumidor (por defecto `dist/cdn`).
 *   --kit=<carpeta>    dist local del kit contra el que se comprueba (si no, se usa la URL del pin).
 *   --kit-cdn=<url>    base del kit en el CDN (por defecto: la del alias en `deno.json`).
 *   --deno=<fichero>   `deno.json` del consumidor (por defecto `deno.json`): de ahí sale el alias.
 *   --json             salida en JSON (para máquinas).
 *
 * Salida: 0 si toda ruta existe · 1 si hay alguna rota (el informe dice cuáles y en qué archivo) ·
 * 2 si el uso es inválido.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';
import type { Informe, RouteRota } from './verificar-imports-publicados.schemas.ts';

const ALIAS = '@jeff-aporta/iswc-base/';
/** URL del kit en jsDelivr: `<base>/dist/cdn/<ruta>`. */
const URL_CDN = /https:\/\/cdn\.jsdelivr\.net\/gh\/[^/]+\/[^/@]+@[^/]+\/dist\/cdn\/([^"'\s)]+)/g;
/** Especificador con alias (el que el build reescribe a la URL del pin). */
const IMPORT_ALIAS = /(?:\bfrom\s*|\bimport\s*\(?\s*|\bimport\s*)(["'])(@jeff-aporta\/iswc-base\/[^"'\n]+)\1/g;

/** Archivos que pueden llevar imports (los `.json` y `.css` no los tienen). */
const WITH_IMPORTS = /\.(mjs|js|ts|html)$/;

function recorrer(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) recorrer(p, out);
    else if (WITH_IMPORTS.test(e.name)) out.push(p);
  }
  return out;
}

/** Rutas del kit que pide un archivo: URL absoluta del CDN o especificador con alias. */
export function routesOfUnFile(text: string, baseAlias: string): string[] {
  const routes = new Set<string>();
  for (const m of text.matchAll(URL_CDN)) routes.add(m[1]!);
  for (const m of text.matchAll(IMPORT_ALIAS)) {
    const resto = m[2]!.slice(ALIAS.length);
    if (baseAlias && !resto.startsWith('http')) routes.add(resto);
    else if (resto.startsWith('http')) {
      const u = resto.match(/dist\/cdn\/([^"'\s)]+)/);
      if (u?.[1]) routes.add(u[1]);
    }
  }
  return [...routes];
}

/** El alias del kit en el `deno.json` del consumidor (la base del CDN). */
export function aliasInDenoJson(route: string): string {
  if (!existsSync(route)) return '';
  try {
    const cfg = JSON.parse(readFileSync(route, 'utf8')) as { imports?: Record<string, string> };
    return cfg.imports?.[ALIAS] ?? '';
  } catch {
    return '';
  }
}

/** ¿Existe la ruta en el dist local del kit? */
function existeLocal(kit: string, route: string): boolean {
  return existsSync(join(kit, route.split('?')[0]!));
}

/** ¿Existe la ruta en el CDN del kit? (HEAD; sin red → `null` = no se puede saber). */
async function existeCdn(base: string, route: string): Promise<boolean | null> {
  if (!base) return null;
  const u = `${base.replace(/\/?$/, '/')}${route.split('?')[0]!}`;
  try {
    const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(20000) });
    return r.status >= 200 && r.status < 400;
  } catch {
    return null;
  }
}

/** Revisa el dist de un consumidor y devuelve las rutas del kit que no existen en el pin. */
export async function verify(dist: string, options: { kit?: string; kitCdn?: string; baseAlias?: string } = {}): Promise<Informe> {
  const baseAlias = options.baseAlias ?? '';
  const usos = new Map<string, Set<string>>();
  for (const f of recorrer(resolve(dist))) {
    const text = readFileSync(f, 'utf8');
    for (const route of routesOfUnFile(text, baseAlias)) {
      if (!usos.has(route)) usos.set(route, new Set());
      usos.get(route)!.add(relative(resolve(dist), f).replaceAll('\\', '/'));
    }
  }
  const rotas: RouteRota[] = [];
  for (const [route, donde] of [...usos.entries()].sort()) {
    let existe: boolean | null = null;
    let motivo = '';
    if (options.kit) {
      existe = existeLocal(options.kit, route);
      motivo = existe ? '' : `no existe en ${options.kit}`;
    } else {
      existe = await existeCdn(options.kitCdn ?? baseAlias, route);
      motivo = existe === null ? 'sin red: no se pudo comprobar' : 'no existe en el CDN del kit';
    }
    if (existe === false) rotas.push({ route, usos: [...donde].sort(), motivo });
  }
  return { routes: usos.size, rotas, dist: resolve(dist) };
}

/** Un argumento con valor (`--nombre=valor`) o el flag suelto (`--nombre`, que vale ''). */
function arg(nombre: string): string | undefined {
  const prefijo = `--${nombre}=`;
  const a = process.argv.find((x) => x.startsWith(prefijo));
  if (a) return a.slice(prefijo.length);
  return process.argv.includes(`--${nombre}`) ? '' : undefined;
}

if ((import.meta as { main?: boolean }).main) {
  const dist = arg('dist') ?? 'dist/cdn';
  const kit = arg('kit');
  const denoJson = arg('deno') ?? 'deno.json';
  const baseAlias = aliasInDenoJson(resolve(denoJson));
  const kitCdn = arg('kit-cdn') ?? baseAlias;
  if (!existsSync(resolve(dist))) {
    console.error(`verificar-imports-publicados: no existe ${dist} (¿build?): 2`);
    process.exit(2);
  }
  const informe = await verify(resolve(dist), { kit, kitCdn, baseAlias });
  if (arg('json') !== undefined) {
    console.log(JSON.stringify(informe, null, 2));
  } else {
    console.log(`rutas del kit en ${informe.dist}: ${informe.routes} · rotas: ${informe.rotas.length}`);
    for (const r of informe.rotas) console.log(`  ROTA ${r.route} (${r.motivo})\n    ${r.usos.join('\n    ')}`);
  }
  process.exit(informe.rotas.length ? 1 : 0);
}

export default verify;


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `routesOfUnFile` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const rutasDeUnArchivo = routesOfUnFile;

/**
 * @deprecated Renombrado a `aliasInDenoJson` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const aliasEnDenoJson = aliasInDenoJson;

/**
 * @deprecated Renombrado a `verify` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const verificar = verify;
