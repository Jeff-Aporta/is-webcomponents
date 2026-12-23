// @vendor 2026-10-14T01:16:34.698Z Jeff-Aporta/is-webcomponents@main src/vendor-distributions/shared/tools/demo-compartida.ts
// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/17-demo-compartida.md
/**
 * demo-compartida.ts — guardián del armado COMPARTIDO de la demo de una app.
 *
 *   deno run -A src/vendor/iswc-base/tools/demo-compartida.ts [raiz]
 *
 * Toda app ISWC forma su demo con los componentes compartidos de iswc-base (el shell `<iswc-doc-demo>`,
 * la galería del kit, el playground `iswc-preview/v1`). Esta herramienta mira lo OBSERVABLE de la
 * demo de la app y falla si no está armada así, o si su catálogo no cubre sus componentes:
 *
 *   W-DEMO-01  la demo se monta con el armazón del kit (shell `<iswc-doc-demo>` + galería compartida
 *               del kit), no con una galería propia que reimplemente el layout y la navegación.
 *   W-DEMO-02  el catálogo de la demo (`view/demo/manifest.json`) existe y es `[{ tag, file }]`.
 *   W-DEMO-03  todo componente REGISTRADO de la app está en ese catálogo.
 *   W-DEMO-04  cada entrada del catálogo apunta a una definición `iswc-preview/v1` de ese tag, con
 *               al menos un bloque `demo` (el playground del componente).
 *
 * Perfil: shared. Vendor: `dist/cdn/vendor-distributions/shared/tools/demo-compartida.ts` → `tools/` del
 * consumidor (`tools/vendor.ts`; en las apps del estándar, `scripts/vendor/vendor-iswc-tools.mjs`).
 * Solo `node:*`: corre igual en Deno y en Node.
 * Skill: agents/skills/iswc-foundation/references/17-demo-compartida.md
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';
import type { VerifyDemoOptions, VerifyDemoResult } from '../schemas.ts';

/** Qué espera este guardián (el QUE). Las ids son del spec de demos del kit. */
export const REQUISITOS = [
  'W-DEMO-01 la demo se monta con el armazón compartido del kit',
  'W-DEMO-02 el catálogo de la demo es [{ tag, file }]',
  'W-DEMO-03 todo componente registrado está en el catálogo',
  'W-DEMO-04 cada entrada apunta a una definición iswc-preview/v1 con su demo',
] as const;

const HTML_POR_DEFECTO = 'view/demo/index.html';
const MANIFEST_POR_DEFECTO = 'view/demo/manifest.json';
const REGISTRY_POR_DEFECTO = 'src/js/kit-tags.ts';

/** Módulos del kit que arman la demo compartida. */
const MODULES_COMPARTIDOS = ['doc-demo-galeria', 'demo-compartida'];

function leer(route: string): string | null {
  try {
    return readFileSync(route, 'utf8');
  } catch {
    return null;
  }
}

/** Tags del registro de la app (`APP_TAGS` + `VIEW_TAGS`). Importa el módulo; si no puede, lo deduce del registrador. */
export async function tagsRegistrados(raiz: string, routeRegistry: string): Promise<{ tags: string[]; como: string }> {
  const absoluta = resolve(raiz, routeRegistry);
  try {
    const mod = await import(pathToFileURL(absoluta).href) as {
      APP_TAGS?: readonly string[];
      VIEW_TAGS?: Record<string, readonly string[]>;
    };
    const app = Array.isArray(mod?.APP_TAGS) ? [...mod.APP_TAGS] : [];
    const vistas = mod?.VIEW_TAGS && typeof mod.VIEW_TAGS === 'object' ? Object.values(mod.VIEW_TAGS).flat() : [];
    const tags = [...app, ...vistas].map((t) => String(t)).filter(Boolean);
    if (tags.length) return { tags, como: 'kit-tags' };
  } catch {
    /* sin import (módulo con dependencias que no resuelven): se deduce del registrador construido */
  }
  // Respaldo: el registrador que escribe el build (`<prefijo>Loader.min.mjs` → `registerApp({…})`).
  const distCdn = join(raiz, 'dist', 'cdn');
  if (existsSync(distCdn)) {
    for (const nombre of readdirSync(distCdn)) {
      if (!/Loader\.min\.mjs$/.test(nombre)) continue;
      const text = leer(join(distCdn, nombre));
      const bloque = text?.match(/registerApp\(\s*\{([\s\S]*?)\}\s*,/)?.[1] ?? text?.match(/registerApp\(\s*\{([\s\S]*?)\}\s*\)/)?.[1];
      if (!bloque) continue;
      const tags = [...bloque.matchAll(/"([a-z][a-z0-9]*-[a-z0-9-]+)"/gi)].map((m) => m[1]!);
      if (tags.length) return { tags, como: nombre };
    }
  }
  return { tags: [], como: 'desconocido' };
}

/** Lee el catálogo de la demo y devuelve sus entradas (o el error). */
function readCatalogo(route: string): { entradas: Array<{ tag: string; file: string }>; error?: string } {
  if (!existsSync(route)) return { entradas: [], error: `no existe ${route}` };
  let datos: unknown;
  try {
    datos = JSON.parse(readFileSync(route, 'utf8'));
  } catch (err) {
    return { entradas: [], error: `no se puede leer ${route}: ${err instanceof Error ? err.message : String(err)}` };
  }
  if (!Array.isArray(datos)) return { entradas: [], error: `${route} no es una lista` };
  const entradas: Array<{ tag: string; file: string }> = [];
  const errores: string[] = [];
  for (const item of datos) {
    const tag = typeof (item as { tag?: unknown })?.tag === 'string' ? String((item as { tag: string }).tag) : '';
    const file = typeof (item as { file?: unknown })?.file === 'string' ? String((item as { file: string }).file) : '';
    if (!tag || !file) {
      errores.push(`entrada sin tag o file: ${JSON.stringify(item)}`);
      continue;
    }
    entradas.push({ tag, file });
  }
  return { entradas, error: errores.length ? errores.join('; ') : undefined };
}

/** ¿Es una página de redirección (compatibilidad de enlaces viejos)? Entonces no es la demo. */
function esRedireccion(html: string): boolean {
  return /location\.(replace|assign)\s*\(/.test(html) || /http-equiv=["']?refresh/i.test(html);
}

/** Módulos de galería propios de la app (`view/demo/components/*galeria*.ts|mjs`). */
function galeriasLocales(raiz: string): Array<{ rel: string; text: string }> {
  const carpeta = join(raiz, 'view', 'demo', 'components');
  if (!existsSync(carpeta)) return [];
  const salida: Array<{ rel: string; text: string }> = [];
  for (const nombre of readdirSync(carpeta)) {
    if (!/galeria/i.test(nombre)) continue;
    if (!/\.(ts|mjs|js)$/.test(nombre)) continue;
    const text = leer(join(carpeta, nombre));
    if (text === null) continue;
    salida.push({ rel: `view/demo/components/${nombre}`, text });
  }
  return salida;
}

/**
 * Verifica la demo de una app. Devuelve las fallas (rojo) y los avisos (informativos); nunca lanza
 * por un archivo que falte: un archivo que falta ES una falla, con su mensaje.
 */
export async function verifyDemoCompartida(options: VerifyDemoOptions): Promise<VerifyDemoResult> {
  const raiz = resolve(options.raiz);
  const rutaManifest = resolve(raiz, options.manifest ?? MANIFEST_POR_DEFECTO);
  const fallas: string[] = [];
  const notices: string[] = [];

  // W-DEMO-01 · el armazón es el del kit.
  const candidatos = options.html
    ? [resolve(raiz, options.html)]
    : [resolve(raiz, HTML_POR_DEFECTO), resolve(raiz, 'index.html')];
  let demoHtml: string | null = null;
  let demoRel = '';
  for (const route of candidatos) {
    const text = leer(route);
    if (text === null) continue;
    if (esRedireccion(text)) continue; // Compatibility shim: the real demo is another page.
    demoHtml = text;
    demoRel = route.slice(raiz.length + 1).replace(/\\/g, '/');
    break;
  }
  if (demoHtml === null) {
    fallas.push(
      `W-DEMO-01: no se encuentra la página de la demo (${options.html ?? HTML_POR_DEFECTO} o index.html)`,
    );
  } else {
    if (!/<iswc-doc-demo[\s>]/.test(demoHtml)) {
      fallas.push(`W-DEMO-01: ${demoRel} no usa el shell compartido <iswc-doc-demo> (la del kit la usa)`);
    }
    const htmlUsaCompartido = MODULES_COMPARTIDOS.some((m) => demoHtml!.includes(m));
    const locales = galeriasLocales(raiz);
    const puente = locales.filter((l) => MODULES_COMPARTIDOS.some((m) => l.text.includes(m)));
    const propias = locales.filter((l) => !MODULES_COMPARTIDOS.some((m) => l.text.includes(m)));
    if (!htmlUsaCompartido && !puente.length) {
      fallas.push(
        `W-DEMO-01: ${demoRel} no usa la galería compartida del kit (` +
        `${MODULES_COMPARTIDOS.join(' o ')}): la demo de una app se arma con los componentes de iswc-base`,
      );
    }
    for (const l of propias) {
      fallas.push(
        `W-DEMO-01: ${l.rel} es una galería propia (no usa ${MODULES_COMPARTIDOS.join(' o ')}): nada de UI reinventada`,
      );
    }
  }

  // W-DEMO-02 · el catálogo.
  const { entradas, error } = readCatalogo(rutaManifest);
  if (error) fallas.push(`W-DEMO-02: ${error}`);
  if (!entradas.length && !error) fallas.push(`W-DEMO-02: ${options.manifest ?? MANIFEST_POR_DEFECTO} está vacío`);

  // W-DEMO-03 · todo componente registrado está en el catálogo.
  const inCatalogo = new Set(entradas.map((e) => e.tag));
  const registro = await tagsRegistrados(raiz, options.registro ?? REGISTRY_POR_DEFECTO);
  const faltantes = registro.tags.filter((t) => !inCatalogo.has(t));
  if (faltantes.length) {
    fallas.push(`W-DEMO-03: componentes registrados sin demo en el catálogo: ${faltantes.join(', ')}`);
  } else if (!registro.tags.length) {
    notices.push(`W-DEMO-03: no se pudo leer el registro de tags (${registro.como}): el catálogo no se pudo cotejar`);
  }

  // W-DEMO-04 · cada entrada apunta a su definición, con su demo.
  for (const entrada of entradas) {
    const rutaDef = resolve(dirname(rutaManifest), entrada.file.split('?')[0]!);
    const text = leer(rutaDef);
    if (text === null) {
      fallas.push(`W-DEMO-04: ${entrada.tag}: no existe su definición (${entrada.file})`);
      continue;
    }
    let def: { $schema?: string; tag?: string; sections?: { blocks?: { kind?: string }[] }[] };
    try {
      def = JSON.parse(text) as typeof def;
    } catch (err) {
      fallas.push(`W-DEMO-04: ${entrada.tag}: su definición no es JSON (${err instanceof Error ? err.message : String(err)})`);
      continue;
    }
    if (def.$schema !== 'iswc-preview/v1') fallas.push(`W-DEMO-04: ${entrada.tag}: su definición no es iswc-preview/v1`);
    if (def.tag !== entrada.tag) fallas.push(`W-DEMO-04: ${entrada.tag}: su definición declara el tag ${def.tag ?? '(ninguno)'}`);
    const bloques = (def.sections ?? []).flatMap((s) => s.blocks ?? []);
    if (!bloques.some((b) => b.kind === 'demo')) {
      fallas.push(`W-DEMO-04: ${entrada.tag}: su definición no tiene ningún bloque demo (el playground del componente)`);
    } else if (!bloques.some((b) => b.kind === 'demo' && 'controls' in b)) {
      notices.push(`W-DEMO-04: ${entrada.tag}: su demo no trae controles (playground sin knobs)`);
    }
  }

  return { ok: fallas.length === 0, fallas, notices, faltantes };
}

/** Texto del reporte (para consola o para un archivo del reporte). */
export function resumirVerificacion(r: VerifyDemoResult): string {
  const lineas: string[] = [];
  for (const f of r.fallas) lineas.push(`  ROJO  ${f}`);
  for (const a of r.notices) lineas.push(`  AVISO ${a}`);
  lineas.push(r.ok ? 'demo compartida: VERDE' : `demo compartida: ROJO (${r.fallas.length} falla(s))`);
  return lineas.join('\n');
}

/** CLI: `deno run -A <este fichero> [raiz]`. */
async function main(): Promise<void> {
  const raiz = process.argv[2] ? resolve(process.argv[2]) : process.cwd();
  const r = await verifyDemoCompartida({ raiz });
  console.log(resumirVerificacion(r));
  process.exit(r.ok ? 0 : 1);
}

// Sin top-level await (el perfil `shared/` compila también sin `deno.ns`).
if (/demo-compartida\.(ts|mjs|js)$/.test(process.argv[1] ?? '')) {
  main().catch((err: unknown) => {
    console.error('demo-compartida:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
