// @contexto INDICE.md · agents/tests/README.md
/**
 * Enumerador del catálogo de demos.
 *
 * Recorre el manifest y la carpeta src/components/ para producir la lista
 * EXHAUSTIVA de componentes del demo. Cada entrada incluye:
 *   - tag del custom element
 *   - categoría
 *   - título legible
 *   - ruta del JSON de preview (si existe)
 *   - ruta del módulo JS/TS (si existe)
 *
 * El motor depende de este enumerador como single source of truth: si un
 * componente no aparece acá, no se audita. La función detecta tanto los
 * del manifest (single source of verdad para el build) como los del
 * catalog (single source para la galería).
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, basename, dirname } from 'node:path';
import { type EntradaCatalogo, type EnumeradorOptions, type ManifestItemCrudo, type CatalogItemCrudo } from './schemas.ts';

/** Entrada enumerada de un componente del catálogo. */

/** Opciones del enumerador. */

/**
 * @param raiz raíz del proyecto (donde vive src/ y deno.json).
 * @param opciones flags del enumerador.
 * @returns lista estable y ordenada de entradas.
 */
export function enumerarCatalogo(raiz: string, options: EnumeradorOptions = {}): EntradaCatalogo[] {
  const incluirPages = options.incluirPages !== false;
  const entradas: EntradaCatalogo[] = [];
  const seen = new Set<string>();

  // 1. Manifest (single source of verdad del build).
  const manifestPath = join(raiz, 'src', 'manifest.ts');
  if (existsSync(manifestPath)) {
    const items = readManifest(manifestPath, raiz);
    for (const it of items) {
      seen.add(it.tag);
      entradas.push(it);
    }
  }

  // 2. Catalog (single source de la galería: incluye pages y puede diferir).
  const catalogPath = join(raiz, 'src', 'previews', 'catalog.ts');
  if (existsSync(catalogPath)) {
    const items = readCatalog(catalogPath, raiz);
    for (const it of items) {
      if (seen.has(it.tag)) continue;
      seen.add(it.tag);
      entradas.push(it);
    }
  }

  // 3. Páginas sueltas (no siempre en el catalog, ej. phase7).
  for (const tag of ['home', 'theming', 'ecosystem', 'phase7']) {
    if (seen.has(tag)) continue;
    const jsonPath = join(raiz, 'src', 'pages', `${tag}.json`);
    if (!existsSync(jsonPath)) continue;
    entradas.push({
      tag,
      titulo: tag,
      categoria: '',
      routeJsonAbsoluta: jsonPath,
      routeModuleAbsoluta: null,
      routeJsonRelativa: relative(raiz, jsonPath).replaceAll('\\', '/'),
      routeModuleRelativa: null,
      tieneJson: true,
      tieneModule: false,
      esPage: true,
      tieneBehavior: false,
      esModule: false,
    });
    seen.add(tag);
  }

  if (!incluirPages) {
    return entradas.filter((e) => !e.esPage);
  }
  return entradas;
}

// ─────────────────────────────────────────────────────────────────────────────
// Lectura del manifest (TS con objetos literales).
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parseo "lite" del manifest.ts: extrae cada `{ tag: '…', … }` por regex.
 * No usa un parser TS real para evitar dependencias en runtime del motor.
 *
 * Es tolerante a:
 *   - Comentarios de una línea (`//`)
 *   - Comentarios de bloque (`/* ... *\/`)
 *   - Strings con apostrofes escapados
 *   - Orden de campos variable
 *
 * No tolera: spread operators, computed keys, string templates con
 * interpolación. El manifest actual no usa nada de eso.
 */
function readManifest(archivo: string, raiz: string): EntradaCatalogo[] {
  let src: string;
  try {
    src = readFileSync(archivo, 'utf8');
  } catch {
    return [];
  }
  // Quitar comentarios de bloque (multilínea) y de línea.
  src = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

  const items: ManifestItemCrudo[] = [];
  // Captura cada objeto literal: { tag: '...', ... }
  const re = /\{[^{}]*\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const literal = m[0];
    const obj: ManifestItemCrudo = {};
    // Capturar campo: valor (string|boolean).
    const fieldsRe = /(\w+)\s*:\s*(?:'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)"|(true|false))/g;
    let cm: RegExpExecArray | null;
    while ((cm = fieldsRe.exec(literal))) {
      const key = cm[1];
      if (cm[2] !== undefined) obj[key as keyof ManifestItemCrudo] = cm[2] as never;
      else if (cm[3] !== undefined) obj[key as keyof ManifestItemCrudo] = cm[3] as never;
      else if (cm[4] !== undefined) obj[key as keyof ManifestItemCrudo] = (cm[4] === 'true') as never;
    }
    if (obj.tag) items.push(obj);
  }
  return items.map((it) => aEntrada(it, raiz));
}

function aEntrada(it: ManifestItemCrudo, raiz: string): EntradaCatalogo {
  const tag = String(it.tag ?? '').trim();
  const categoria = String(it.category ?? '').trim();
  const titulo = String(it.title ?? tag).trim();
  const scriptRel = it.script ? normalizeRoute(it.script, raiz) : null;
  const pageRel = it.page ? normalizeRoute(it.page, raiz) : null;
  // Para el módulo, preferir la extensión que realmente exista (.ts o .js).
  let scriptReal: string | null = null;
  if (scriptRel) {
    const candidateTs = scriptRel.replace(/\.js$/, '.ts');
    const candidateJs = scriptRel.replace(/\.ts$/, '.js');
    if (existsSync(join(raiz, candidateTs))) scriptReal = candidateTs;
    else if (existsSync(join(raiz, candidateJs))) scriptReal = candidateJs;
    else scriptReal = scriptRel; // no existe; el validador lo reportará
  }
  return {
    tag,
    titulo,
    categoria,
    routeJsonAbsoluta: pageRel ? join(raiz, pageRel) : null,
    routeModuleAbsoluta: scriptReal ? join(raiz, scriptReal) : null,
    routeJsonRelativa: pageRel ? pageRel.replaceAll('\\', '/') : null,
    routeModuleRelativa: scriptReal ? scriptReal.replaceAll('\\', '/') : null,
    tieneJson: pageRel ? existsSync(join(raiz, pageRel)) : false,
    tieneModule: scriptReal ? existsSync(join(raiz, scriptReal)) : false,
    esPage: false,
    tieneBehavior: false,
    esModule: it.module === true,
    origen: it.origin,
  };
}

function normalizeRoute(route: string, raiz: string): string {
  // Las rutas del manifest son relativas a <raiz>/src/previews/<cat>/.
  // Las "page" viven en src/components/<cat>/. Subimos un nivel.
  if (route.startsWith('components/')) {
    return join('src', route).replaceAll('\\', '/');
  }
  return route.replaceAll('\\', '/');
}

function existeTsOJs(abs: string): boolean {
  if (existsSync(abs)) return true;
  const dir = dirname(abs);
  const base = basename(abs).replace(/\.[jt]s$/, '');
  return existsSync(join(dir, `${base}.ts`)) || existsSync(join(dir, `${base}.js`));
}

// ─────────────────────────────────────────────────────────────────────────────
// Lectura del catalog.ts (mapa tag → { json, behavior, category }).
// ─────────────────────────────────────────────────────────────────────────────

function readCatalog(archivo: string, raiz: string): EntradaCatalogo[] {
  let src: string;
  try {
    src = readFileSync(archivo, 'utf8');
  } catch {
    return [];
  }
  src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  // Captura bloques "tag": { json: '…', behavior?: '…', category: '…' }
  const re = /["']([a-z0-9-]+)["']\s*:\s*\{([^{}]*)\}/g;
  const entradas: EntradaCatalogo[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const tag = m[1];
    const body = m[2];
    const obj: CatalogItemCrudo = {};
    const fieldsRe = /['"]?(\w+)['"]?\s*:\s*['"]([^'"]+)['"]/g;
    let cm: RegExpExecArray | null;
    fieldsRe.lastIndex = 0;
    while ((cm = fieldsRe.exec(body))) {
      obj[cm[1] as keyof CatalogItemCrudo] = cm[2] as never;
    }
    // json es relativo a src/previews/ (registry.ts lo resuelve así).
    // `jsonAbs` es la ruta absoluta lista para leer con existsSync.
    const jsonRel = obj.json ? resolveRelativaCatalog(obj.json, raiz) : null;
    const behaviorRel = obj.behavior ? resolveRelativaCatalog(obj.behavior, raiz) : null;
    const jsonAbs = jsonRel && existsSync(jsonRel) ? jsonRel : null;
    entradas.push({
      tag,
      titulo: tag,
      categoria: obj.category ?? '',
      routeJsonAbsoluta: jsonAbs,
      routeModuleAbsoluta: behaviorRel ? join(raiz, behaviorRel) : null,
      routeJsonRelativa: jsonRel ? jsonRel.replaceAll('\\', '/') : null,
      routeModuleRelativa: behaviorRel ? behaviorRel.replaceAll('\\', '/') : null,
      tieneJson: jsonAbs ? true : false,
      tieneModule: behaviorRel ? existeTsOJs(join(raiz, behaviorRel)) : false,
      esPage: tag === 'home' || tag === 'theming' || tag === 'ecosystem' || tag === 'phase7',
      tieneBehavior: Boolean(behaviorRel),
      esModule: false,
    });
  }
  return entradas;
}

/**
 * Las rutas del catalog son tipo "../components/<cat>/<tag>.json" y se
 * resuelven desde src/previews/. Se devuelven como absolutas si la raíz
 * del proyecto viene en el argumento.
 */
function resolveRelativaCatalog(rel: string, raiz: string): string {
  let relPath: string;
  if (rel.startsWith('../')) {
    relPath = join('src', rel.slice(3)).replaceAll('\\', '/');
  } else if (rel.startsWith('./')) {
    relPath = join('src', 'previews', rel.slice(2)).replaceAll('\\', '/');
  } else {
    relPath = join('src', 'previews', rel).replaceAll('\\', '/');
  }
  return join(raiz, relPath).replaceAll('\\', '/');
}

// ─────────────────────────────────────────────────────────────────────────────
// Filtros y utilidades.
// ─────────────────────────────────────────────────────────────────────────────

/** Filtra el catálogo por tag(s), categoría(s) y/o predicado custom. */
export function filterCatalogo(
  entradas: EntradaCatalogo[],
  filtros: { solo?: string[]; categorias?: string[]; limite?: number },
): EntradaCatalogo[] {
  let res = entradas;
  if (filtros.solo?.length) {
    const set = new Set(filtros.solo);
    res = res.filter((e) => set.has(e.tag));
  }
  if (filtros.categorias?.length) {
    const set = new Set(filtros.categorias);
    res = res.filter((e) => set.has(e.categoria));
  }
  if (filtros.limite && filtros.limite > 0) {
    res = res.slice(0, filtros.limite);
  }
  return res;
}

/**
 * Resumen agregado del catálogo (para el reporte). No es información
 * sensible: solo cuentas y agrupación por categoría.
 */
export function resumirCatalogo(entradas: EntradaCatalogo[]): {
  total: number;
  porCategory: Record<string, number>;
  withJson: number;
  withModule: number;
  withBehavior: number;
  paginas: number;
} {
  const porCategory: Record<string, number> = {};
  let withJson = 0;
  let withModule = 0;
  let withBehavior = 0;
  let paginas = 0;
  for (const e of entradas) {
    porCategory[e.categoria] = (porCategory[e.categoria] ?? 0) + 1;
    if (e.tieneJson) withJson++;
    if (e.tieneModule) withModule++;
    if (e.tieneBehavior) withBehavior++;
    if (e.esPage) paginas++;
  }
  return { total: entradas.length, porCategory, withJson, withModule, withBehavior, paginas };
}

/**
 * Walk recursivo de una carpeta (debug / smoke). Útil cuando un componente
 * aparece en disco pero no en el manifest ni en el catalog (huérfano).
 */
export function walkComponents(raiz: string): string[] {
  const out: string[] = [];
  const compRoot = join(raiz, 'src', 'components');
  if (!existsSync(compRoot)) return out;
  const visit = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) {
        if (name === '_shared') continue;
        visit(p);
      } else if (/\.(ts|js)$/.test(name) && !name.endsWith('.d.ts')) {
        out.push(relative(raiz, p).replaceAll('\\', '/'));
      }
    }
  };
  visit(compRoot);
  return out;
}