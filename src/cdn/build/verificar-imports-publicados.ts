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

const ALIAS = '@jeff-aporta/iswc-base/';
/** URL del kit en jsDelivr: `<base>/dist/cdn/<ruta>`. */
const URL_CDN = /https:\/\/cdn\.jsdelivr\.net\/gh\/[^/]+\/[^/@]+@[^/]+\/dist\/cdn\/([^"'\s)`]+)/g;
/** Especificador con alias (el que el build reescribe a la URL del pin). */
const IMPORT_ALIAS = /(?:\bfrom\s*|\bimport\s*\(?\s*|\bimport\s*)(["'])(@jeff-aporta\/iswc-base\/[^"'\n]+)\1/g;

export interface RutaRota {
  /** Ruta dentro de `dist/cdn` del kit (la que no existe). */
  ruta: string;
  /** Archivos del consumidor que la piden. */
  usos: string[];
  /** Por qué se considera rota. */
  motivo: string;
}

export interface Informe {
  /** Rutas comprobadas (únicas). */
  rutas: number;
  /** Las que no existen en el dist del kit. */
  rotas: RutaRota[];
  /** Carpeta del consumidor revisada. */
  dist: string;
}

/** Archivos que pueden llevar imports (los `.json` y `.css` no los tienen). */
const CON_IMPORTS = /\.(mjs|js|ts|html)$/;

function recorrer(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) recorrer(p, out);
    else if (CON_IMPORTS.test(e.name)) out.push(p);
  }
  return out;
}

/** Rutas del kit que pide un archivo: URL absoluta del CDN o especificador con alias. */
export function rutasDeUnArchivo(texto: string, baseAlias: string): string[] {
  const rutas = new Set<string>();
  for (const m of texto.matchAll(URL_CDN)) rutas.add(m[1]!);
  for (const m of texto.matchAll(IMPORT_ALIAS)) {
    const resto = m[2]!.slice(ALIAS.length);
    if (baseAlias && !resto.startsWith('http')) rutas.add(resto);
    else if (resto.startsWith('http')) {
      const u = resto.match(/dist\/cdn\/([^"'\s)`]+)/);
      if (u?.[1]) rutas.add(u[1]);
    }
  }
  return [...rutas];
}

/** El alias del kit en el `deno.json` del consumidor (la base del CDN). */
export function aliasEnDenoJson(ruta: string): string {
  if (!existsSync(ruta)) return '';
  try {
    const cfg = JSON.parse(readFileSync(ruta, 'utf8')) as { imports?: Record<string, string> };
    return cfg.imports?.[ALIAS] ?? '';
  } catch {
    return '';
  }
}

/** ¿Existe la ruta en el dist local del kit? */
function existeLocal(kit: string, ruta: string): boolean {
  return existsSync(join(kit, ruta.split('?')[0]!));
}

/** ¿Existe la ruta en el CDN del kit? (HEAD; sin red → `null` = no se puede saber). */
async function existeCdn(base: string, ruta: string): Promise<boolean | null> {
  if (!base) return null;
  const u = `${base.replace(/\/?$/, '/')}${ruta.split('?')[0]!}`;
  try {
    const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(20000) });
    return r.status >= 200 && r.status < 400;
  } catch {
    return null;
  }
}

/** Revisa el dist de un consumidor y devuelve las rutas del kit que no existen en el pin. */
export async function verificar(dist: string, opciones: { kit?: string; kitCdn?: string; baseAlias?: string } = {}): Promise<Informe> {
  const baseAlias = opciones.baseAlias ?? '';
  const usos = new Map<string, Set<string>>();
  for (const f of recorrer(resolve(dist))) {
    const texto = readFileSync(f, 'utf8');
    for (const ruta of rutasDeUnArchivo(texto, baseAlias)) {
      if (!usos.has(ruta)) usos.set(ruta, new Set());
      usos.get(ruta)!.add(relative(resolve(dist), f).replaceAll('\\', '/'));
    }
  }
  const rotas: RutaRota[] = [];
  for (const [ruta, donde] of [...usos.entries()].sort()) {
    let existe: boolean | null = null;
    let motivo = '';
    if (opciones.kit) {
      existe = existeLocal(opciones.kit, ruta);
      motivo = existe ? '' : `no existe en ${opciones.kit}`;
    } else {
      existe = await existeCdn(opciones.kitCdn ?? baseAlias, ruta);
      motivo = existe === null ? 'sin red: no se pudo comprobar' : 'no existe en el CDN del kit';
    }
    if (existe === false) rotas.push({ ruta, usos: [...donde].sort(), motivo });
  }
  return { rutas: usos.size, rotas, dist: resolve(dist) };
}

function arg(nombre: string): string | undefined {
  const a = process.argv.find((x) => x.startsWith(`--${nombre}=`));
  return a?.slice(nombre.length + 3);
}

if ((import.meta as { main?: boolean }).main) {
  const dist = arg('dist') ?? 'dist/cdn';
  const kit = arg('kit');
  const denoJson = arg('deno') ?? 'deno.json';
  const baseAlias = aliasEnDenoJson(resolve(denoJson));
  const kitCdn = arg('kit-cdn') ?? baseAlias;
  if (!existsSync(resolve(dist))) {
    console.error(`verificar-imports-publicados: no existe ${dist} (¿build?): 2`);
    process.exit(2);
  }
  const informe = await verificar(resolve(dist), { kit, kitCdn, baseAlias });
  if (arg('json')) {
    console.log(JSON.stringify(informe, null, 2));
  } else {
    console.log(`rutas del kit en ${informe.dist}: ${informe.rutas} · rotas: ${informe.rotas.length}`);
    for (const r of informe.rotas) console.log(`  ROTA ${r.ruta} (${r.motivo})\n    ${r.usos.join('\n    ')}`);
  }
  process.exit(informe.rotas.length ? 1 : 0);
}

export default verificar;
