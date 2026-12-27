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
import type { OpcionesVerificarDemo, ResultadoVerificarDemo } from '../schemas.ts';

/** Qué espera este guardián (el QUE). Las ids son del spec de demos del kit. */
export const REQUISITOS = [
  'W-DEMO-01 la demo se monta con el armazón compartido del kit',
  'W-DEMO-02 el catálogo de la demo es [{ tag, file }]',
  'W-DEMO-03 todo componente registrado está en el catálogo',
  'W-DEMO-04 cada entrada apunta a una definición iswc-preview/v1 con su demo',
] as const;

const HTML_POR_DEFECTO = 'view/demo/index.html';
const MANIFEST_POR_DEFECTO = 'view/demo/manifest.json';
const REGISTRO_POR_DEFECTO = 'src/js/kit-tags.ts';

/** Módulos del kit que arman la demo compartida. */
const MODULOS_COMPARTIDOS = ['doc-demo-galeria', 'demo-compartida'];

function leer(ruta: string): string | null {
  try {
    return readFileSync(ruta, 'utf8');
  } catch {
    return null;
  }
}

/** La página con sus guiones de al lado (`./index.js`): el arranque de la demo puede vivir ahí y no en el HTML. */
function leerPagina(ruta: string): string | null {
  const html = leer(ruta);
  if (html === null) return null;
  const guiones = [...html.matchAll(/<script[^>]*\ssrc="\.\/([^"/?#]+\.js)(?:\?[^"]*)?"/g)].map((m) => leer(resolve(dirname(ruta), m[1]!)) ?? '');
  return [html, ...guiones].join('\n');
}

/** Tags del registro de la app (`APP_TAGS` + `VIEW_TAGS`). Importa el módulo; si no puede, lo deduce del registrador. */
export async function tagsRegistrados(raiz: string, rutaRegistro: string): Promise<{ tags: string[]; como: string }> {
  const absoluta = resolve(raiz, rutaRegistro);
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
      const texto = leer(join(distCdn, nombre));
      const bloque = texto?.match(/registerApp\(\s*\{([\s\S]*?)\}\s*,/)?.[1] ?? texto?.match(/registerApp\(\s*\{([\s\S]*?)\}\s*\)/)?.[1];
      if (!bloque) continue;
      const tags = [...bloque.matchAll(/"([a-z][a-z0-9]*-[a-z0-9-]+)"/gi)].map((m) => m[1]!);
      if (tags.length) return { tags, como: nombre };
    }
  }
  return { tags: [], como: 'desconocido' };
}

/** Lee el catálogo de la demo y devuelve sus entradas (o el error). */
function leerCatalogo(ruta: string): { entradas: Array<{ tag: string; file: string }>; error?: string } {
  if (!existsSync(ruta)) return { entradas: [], error: `no existe ${ruta}` };
  let datos: unknown;
  try {
    datos = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch (err) {
    return { entradas: [], error: `no se puede leer ${ruta}: ${err instanceof Error ? err.message : String(err)}` };
  }
  if (!Array.isArray(datos)) return { entradas: [], error: `${ruta} no es una lista` };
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
function galeriasLocales(raiz: string): Array<{ rel: string; texto: string }> {
  const carpeta = join(raiz, 'view', 'demo', 'components');
  if (!existsSync(carpeta)) return [];
  const salida: Array<{ rel: string; texto: string }> = [];
  for (const nombre of readdirSync(carpeta)) {
    if (!/galeria/i.test(nombre)) continue;
    if (!/\.(ts|mjs|js)$/.test(nombre)) continue;
    const texto = leer(join(carpeta, nombre));
    if (texto === null) continue;
    salida.push({ rel: `view/demo/components/${nombre}`, texto });
  }
  return salida;
}

/**
 * Verifica la demo de una app. Devuelve las fallas (rojo) y los avisos (informativos); nunca lanza
 * por un archivo que falte: un archivo que falta ES una falla, con su mensaje.
 */
export async function verificarDemoCompartida(opciones: OpcionesVerificarDemo): Promise<ResultadoVerificarDemo> {
  const raiz = resolve(opciones.raiz);
  const rutaManifest = resolve(raiz, opciones.manifest ?? MANIFEST_POR_DEFECTO);
  const fallas: string[] = [];
  const avisos: string[] = [];

  // W-DEMO-01 · el armazón es el del kit.
  const candidatos = opciones.html
    ? [resolve(raiz, opciones.html)]
    : [resolve(raiz, HTML_POR_DEFECTO), resolve(raiz, 'index.html')];
  let demoHtml: string | null = null;
  let demoRel = '';
  for (const ruta of candidatos) {
    const texto = leerPagina(ruta);
    if (texto === null) continue;
    if (esRedireccion(texto)) continue; // Compatibility shim: the real demo is another page.
    demoHtml = texto;
    demoRel = ruta.slice(raiz.length + 1).replace(/\\/g, '/');
    break;
  }
  if (demoHtml === null) {
    fallas.push(
      `W-DEMO-01: no se encuentra la página de la demo (${opciones.html ?? HTML_POR_DEFECTO} o index.html)`,
    );
  } else {
    if (!/<iswc-doc-demo[\s>]/.test(demoHtml)) {
      fallas.push(`W-DEMO-01: ${demoRel} no usa el shell compartido <iswc-doc-demo> (la del kit la usa)`);
    }
    const htmlUsaCompartido = MODULOS_COMPARTIDOS.some((m) => demoHtml!.includes(m));
    const locales = galeriasLocales(raiz);
    const puente = locales.filter((l) => MODULOS_COMPARTIDOS.some((m) => l.texto.includes(m)));
    const propias = locales.filter((l) => !MODULOS_COMPARTIDOS.some((m) => l.texto.includes(m)));
    if (!htmlUsaCompartido && !puente.length) {
      fallas.push(
        `W-DEMO-01: ${demoRel} no usa la galería compartida del kit (` +
        `${MODULOS_COMPARTIDOS.join(' o ')}): la demo de una app se arma con los componentes de iswc-base`,
      );
    }
    for (const l of propias) {
      fallas.push(
        `W-DEMO-01: ${l.rel} es una galería propia (no usa ${MODULOS_COMPARTIDOS.join(' o ')}): nada de UI reinventada`,
      );
    }
  }

  // W-DEMO-02 · el catálogo.
  const { entradas, error } = leerCatalogo(rutaManifest);
  if (error) fallas.push(`W-DEMO-02: ${error}`);
  if (!entradas.length && !error) fallas.push(`W-DEMO-02: ${opciones.manifest ?? MANIFEST_POR_DEFECTO} está vacío`);

  // W-DEMO-03 · todo componente registrado está en el catálogo.
  const enCatalogo = new Set(entradas.map((e) => e.tag));
  const registro = await tagsRegistrados(raiz, opciones.registro ?? REGISTRO_POR_DEFECTO);
  const faltantes = registro.tags.filter((t) => !enCatalogo.has(t));
  if (faltantes.length) {
    fallas.push(`W-DEMO-03: componentes registrados sin demo en el catálogo: ${faltantes.join(', ')}`);
  } else if (!registro.tags.length) {
    avisos.push(`W-DEMO-03: no se pudo leer el registro de tags (${registro.como}): el catálogo no se pudo cotejar`);
  }

  // W-DEMO-04 · cada entrada apunta a su definición, con su demo.
  for (const entrada of entradas) {
    const rutaDef = resolve(dirname(rutaManifest), entrada.file.split('?')[0]!);
    const texto = leer(rutaDef);
    if (texto === null) {
      fallas.push(`W-DEMO-04: ${entrada.tag}: no existe su definición (${entrada.file})`);
      continue;
    }
    let def: { $schema?: string; tag?: string; sections?: { blocks?: { kind?: string }[] }[] };
    try {
      def = JSON.parse(texto) as typeof def;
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
      avisos.push(`W-DEMO-04: ${entrada.tag}: su demo no trae controles (playground sin knobs)`);
    }
  }

  return { ok: fallas.length === 0, fallas, avisos, faltantes };
}

/** Texto del reporte (para consola o para un archivo del reporte). */
export function resumirVerificacion(r: ResultadoVerificarDemo): string {
  const lineas: string[] = [];
  for (const f of r.fallas) lineas.push(`  ROJO  ${f}`);
  for (const a of r.avisos) lineas.push(`  AVISO ${a}`);
  lineas.push(r.ok ? 'demo compartida: VERDE' : `demo compartida: ROJO (${r.fallas.length} falla(s))`);
  return lineas.join('\n');
}

/** CLI: `deno run -A <este fichero> [raiz]`. */
async function main(): Promise<void> {
  const raiz = process.argv[2] ? resolve(process.argv[2]) : process.cwd();
  const r = await verificarDemoCompartida({ raiz });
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
