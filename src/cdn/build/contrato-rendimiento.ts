// @contexto INDICE.md · src/cdn/build/README.md
/**
 * contrato-rendimiento.ts — el GUARDIÁN del CONTRATO de rendimiento de una app o un plugin publicado
 * (el contrato vive en `src/cdn/loader.md` §«CONTRATO de rendimiento»).
 *
 * Una app que se sirve con `construirApp` y un plugin que otra app carga con `iswcLoader.cargarPlugin` tienen que
 * cumplir LO MISMO: precarga cerrada (sin cascadas), hash de contenido (caché invalidable) y URLs inmutables por SHA.
 * Este módulo mira lo PUBLICADO (`dist/cdn/`) y los HTML de la app y devuelve los incumplimientos. Vacío = cumple.
 *
 * Lo usa:
 *   - el guardián del kit (`agents/tests/governance/quality/performance-contract.test.ts`), contra una app de fixture;
 *   - cualquier app: `deno task test` con una prueba que llame a `verificarContratoRendimiento` sobre su `dist/cdn/`.
 *
 * Reglas (códigos estables; el mensaje dice qué y dónde):
 *   salida                la carpeta publicada no existe.
 *   salida-registrador    falta `<prefijo>Loader.min.mjs` (o su `deps.json`).
 *   salida-chunks         hay `_chunks/` pero falta `<prefijo>Loader.deps.json`.
 *   manifiesto            falta `plugin.json` o no cumple `iswc-plugin/v1`.
 *   manifiesto-hashes     el manifiesto no trae el hash de contenido de lo que publica (sin hash, la caché no invalida).
 *   manifiesto-precarga   el manifiesto no declara el cierre (`deps`) de todos sus tags ni sus chunks.
 *   manifiesto-rutas      el manifiesto apunta a algo que no está publicado.
 *   html-marcas           el HTML no tiene el bloque `iswc:precarga` (lo escribe `construirApp`).
 *   html-precarga         el bloque no precarga el cierre del kit ni el de la app.
 *   html-sello            en origen mutable, una referencia a lo publicado va sin `?v=` (o con un hash que no es el suyo).
 *   html-cascada          un módulo de la app se carga por `<script>` sin `modulepreload` previo (un nivel de red de más).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import type { Incumplimiento, ContratoOptions } from './contrato-rendimiento.schemas.js';

const BRAND_INICIO = '<!-- iswc:precarga:inicio -->';
const BRAND_FIN = '<!-- iswc:precarga:fin -->';
const ASSET_HASHES = 'asset-hashes.json';

const barras = (p: string): string => p.replaceAll('\\', '/');

/** Lee un JSON sin reventar: si está roto, devuelve `null` (el guardián lo cuenta como incumplimiento). */
function readJson(route: string): unknown {
  try {
    return JSON.parse(readFileSync(route, 'utf8'));
  } catch {
    return null;
  }
}

/** HTML de la app: `index.html` y los de `view/**` que llevan las marcas. */
function htmlsOfLaApp(raiz: string): string[] {
  const out: string[] = [];
  const index = join(raiz, 'index.html');
  if (existsSync(index)) out.push(index);
  const pila = [join(raiz, 'view')];
  while (pila.length) {
    const dir = pila.pop()!;
    if (!existsSync(dir)) continue;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) pila.push(p);
      else if (e.name.endsWith('.html')) out.push(p);
    }
  }
  return out.filter((f) => readFileSync(f, 'utf8').includes(BRAND_INICIO));
}

/** Ruta de una URL del HTML, sin query ni fragmento. */
const sinQuery = (u: string): string => u.split(/[?#]/)[0]!;

/** ¿La URL lleva el sello `?v=`? Devuelve el valor (o `null`). */
function valueSello(url: string): string | null {
  const i = url.indexOf('?');
  if (i < 0) return null;
  return new URLSearchParams(url.slice(i + 1)).get('v');
}

/** ¿Es una URL relativa al documento (no esquema, ni `//`, ni `#`, ni absoluta)? */
const esRelativa = (u: string): boolean => !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(u);

/** Atributos `href`/`src` y `import(...)`/`from '...'` de un HTML. */
const URLS_HTML = [/(\s(?:href|src)\s*=\s*["'])([^"']+)(["'])/gi, /(\bimport\s*\(\s*["'])([^"']+)(["'])/g];

/** ¿La ruta resuelta cae dentro de la carpeta publicada? */
function dentroOf(abs: string, salida: string): boolean {
  const rel = relative(salida, abs);
  return !!rel && !rel.startsWith('..') && !isAbsolute(rel);
}

/**
 * Verifica el contrato de rendimiento de lo publicado. Devuelve la lista de incumplimientos (vacía = cumple).
 */
export async function verifyContratoRendimiento(opts: ContratoOptions): Promise<Incumplimiento[]> {
  const raiz = resolve(opts.raiz);
  const salida = resolve(raiz, opts.salida ?? join('dist', 'cdn'));
  const fallos: Incumplimiento[] = [];
  const anota = (regla: string, mensaje: string) => fallos.push({ regla, mensaje });

  if (!existsSync(salida)) {
    anota('salida', `no existe ${barras(relative(raiz, salida))}: la app no está construida (deno task build)`);
    return fallos;
  }

  // ── Salida: registrador y grafo ────────────────────────────────────────────────────────────────────────────────
  const prefijo = opts.prefijo ?? null;
  const registrador = prefijo ? `${prefijo}Loader.min.mjs` : null;
  const depsRegistry = prefijo ? `${prefijo}Loader.deps.json` : null;
  if (registrador && !existsSync(join(salida, registrador))) {
    anota('salida-registrador', `falta ${registrador} en ${barras(relative(raiz, salida))}: lo escribe construirApp (plugin: { … })`);
  }
  if (!existsSync(join(salida, 'deps.json'))) {
    anota('salida-registrador', 'falta deps.json en la salida: el loader no puede precargar el cierre de los tags');
  }
  const folderChunks = join(salida, '_chunks');
  const hayChunks = existsSync(folderChunks) && readdirSync(folderChunks).some((n) => n.endsWith('.mjs'));
  if (hayChunks && depsRegistry && !existsSync(join(salida, depsRegistry))) {
    anota('salida-chunks', `hay _chunks/ pero falta ${depsRegistry}: el loader no podrá precargar el cierre de un tag`);
  }

  // ── Manifiesto del plugin ─────────────────────────────────────────────────────────────────────────────────────────
  const manifiesto = readJson(join(salida, 'plugin.json')) as Record<string, unknown> | null;
  if (opts.plugin) {
    if (!manifiesto) {
      anota('manifiesto', 'falta plugin.json en la salida: la app no se puede cargar con iswcLoader.cargarPlugin');
    } else {
      if (manifiesto.schema !== 'iswc-plugin/v1') {
        anota('manifiesto', `plugin.json declara schema "${String(manifiesto.schema)}"; debe ser "iswc-plugin/v1"`);
      }
      if (prefijo && manifiesto.prefijo !== `${prefijo}-`) {
        anota('manifiesto', `plugin.json declara prefijo "${String(manifiesto.prefijo)}"; debe ser "${prefijo}-"`);
      }
      if (registrador && manifiesto.loader !== registrador) {
        anota('manifiesto', `plugin.json declara loader "${String(manifiesto.loader)}"; debe ser "${registrador}"`);
      }
      const tags = (manifiesto.tags ?? {}) as Record<string, unknown>;
      const deps = (manifiesto.deps ?? {}) as Record<string, string[]>;
      const hashes = (manifiesto.hashes ?? {}) as Record<string, string>;
      const chunks = (manifiesto.chunks ?? []) as string[];

      // M2 — hash de contenido: sin hash la caché del consumidor no se invalida nunca.
      const sinHash: string[] = [];
      if (!Object.keys(hashes).length) sinHash.push('(ninguno)');
      if (registrador && !hashes[registrador]) sinHash.push(registrador);
      for (const t of Object.keys(tags)) {
        const route = sinQuery(hrefOfTag(tags[t]));
        if (route && !hashes[route]) sinHash.push(route);
      }
      for (const p of (manifiesto.paletas ?? []) as { nombre: string; route: string }[]) {
        if (!hashes[p.route]) sinHash.push(p.route);
      }
      if (sinHash.length) {
        anota('manifiesto-hashes', `plugin.json no trae el hash de contenido de: ${sinHash.join(', ')}. Sin hash no hay caché invalidable (el ?v= no se puede poner)`);
      }

      // M3 — precarga declarada: el cierre de cada tag y la lista de chunks (una ráfaga, no una cascada).
      const sinClose: string[] = [];
      for (const t of Object.keys(tags)) if (!(t in deps)) sinClose.push(t);
      if (sinClose.length) {
        anota('manifiesto-precarga', `plugin.json no declara el cierre (deps) de: ${sinClose.join(', ')}. Quien lo carga los descubriría tag a tag (cascada)`);
      }
      if (hayChunks && !chunks.length) {
        anota('manifiesto-precarga', 'plugin.json no declara la lista de chunks: quien lo carga los pide uno a uno (cascada)');
      }

      // M4 — todo lo declarado existe en la salida.
      const routes = new Set<string>();
      for (const t of Object.keys(tags)) {
        const href = hrefOfTag(tags[t]);
        if (href) routes.add(sinQuery(href));
      }
      for (const list of Object.values(deps)) for (const r of list) routes.add(r);
      for (const c of chunks) routes.add(c);
      for (const p of (manifiesto.paletas ?? []) as { route: string }[]) routes.add(p.route);
      for (const h of (manifiesto.herramientas ?? []) as { route: string }[]) routes.add(h.route);
      const inexistentes = [...routes].filter((r) => r && !existsSync(join(salida, r))).sort();
      if (inexistentes.length) {
        anota('manifiesto-rutas', `plugin.json apunta a lo que no está publicado: ${inexistentes.join(', ')}`);
      }
    }
  }

  // ── HTML: precarga, sello y cascadas ─────────────────────────────────────────────────────────────────────────────
  const mapaHashes = (readJson(join(salida, ASSET_HASHES)) as { files?: Record<string, string> } | null)?.files ?? {};
  const paginas = (opts.html ?? htmlsOfLaApp(raiz).map((f) => barras(relative(raiz, f))));
  for (const pagina of paginas) {
    const archivo = join(raiz, pagina);
    if (!existsSync(archivo)) {
      anota('html-marcas', `${pagina}: no existe`);
      continue;
    }
    const text = readFileSync(archivo, 'utf8');
    const ini = text.indexOf(BRAND_INICIO);
    const fin = text.indexOf(BRAND_FIN);
    if (ini < 0 || fin < ini) {
      anota('html-marcas', `${pagina}: no tiene el bloque ${BRAND_INICIO} … ${BRAND_FIN} (lo escribe construirApp)`);
      continue;
    }
    const bloque = text.slice(ini + BRAND_INICIO.length, fin);
    const baseHref = text.match(/<base\s[^>]*href\s*=\s*["']([^"']*)["']/i)?.[1];
    // Mismo criterio que `construirApp`: una base absoluta (o con esquema) es la raíz de la app.
    const base = baseHref === undefined
      ? dirname(archivo)
      : baseHref.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(baseHref)
      ? raiz
      : resolve(dirname(archivo), baseHref);

    // H1 — el bloque precarga el cierre del kit y el de la app.
    const preloads = [...bloque.matchAll(/<link\s[^>]*rel=["']modulepreload["'][^>]*href=["']([^"']+)["']/gi)].map((m) => m[1]!);
    const delKit = preloads.some((h) => /core\/loader\.min\.mjs(\?|$)/.test(h));
    const deLaApp = preloads.some((h) => {
      if (!esRelativa(h)) return false;
      return dentroOf(resolve(base, sinQuery(h)), salida);
    });
    // Si la app no tiene cierre propio (ni tags ni chunks), no hay nada que precargar.
    const hayCierrePropio = Object.keys(tagsOfLaApp(manifiesto)).length > 0 || hayChunks;
    if (!delKit) {
      anota('html-precarga', `${pagina}: el bloque no precarga el loader del kit (core/loader.min.mjs): el arranque pide el kit por red`);
    }
    if (hayCierrePropio && !deLaApp) {
      anota('html-precarga', `${pagina}: el bloque no precarga el cierre de la app (modulepreload a sus módulos): cascada al arrancar`);
    }

    // H2 — cascada: un módulo de la app cargado por <script> sin modulepreload previo.
    const scripts = [...text.matchAll(/<script\s[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/gi)].map((m) => m[1]!);
    const precargadas = new Set(
      [...text.matchAll(/<link\s[^>]*rel=["']modulepreload["'][^>]*href=["']([^"']+)["']/gi)].map((m) => m[1]!)
        .filter((h) => esRelativa(h))
        .map((h) => barras(resolve(base, sinQuery(h)))),
    );
    for (const src of scripts) {
      if (!esRelativa(src)) continue;
      const abs = resolve(base, sinQuery(src));
      if (!dentroOf(abs, salida)) continue;
      if (registrador && barras(abs).endsWith(`/${registrador}`)) continue; // el registrador es la entrada: no se precarga a sí mismo
      if (!precargadas.has(barras(abs))) {
        anota('html-cascada', `${pagina}: ${barras(relative(raiz, abs))} se carga por <script> sin <link rel="modulepreload"> previo: un nivel de red de más`);
      }
    }

    // H3 — sello: en origen mutable, cada referencia a lo publicado lleva su ?v= (y los chunks, no).
    if (opts.mutable) {
      const vistos = new Set<string>();
      for (const m of text.matchAll(URLS_HTML[0]!)) vistos.add(m[2]!);
      for (const m of text.matchAll(URLS_HTML[1]!)) vistos.add(m[2]!);
      for (const url of vistos) {
        if (!esRelativa(url)) continue;
        const abs = resolve(base, sinQuery(url));
        if (!dentroOf(abs, salida)) continue;
        const rel = barras(relative(salida, abs));
        const sello = valueSello(url);
        if (rel.startsWith('_chunks/')) {
          if (sello) anota('html-sello', `${pagina}: ${rel} lleva ?v= (los chunks llevan el hash en el nombre: una URL para todos)`);
          continue;
        }
        const hash = mapaHashes[rel];
        if (!hash) continue; // módulo compartido por otro `.mjs`: una sola URL, sin sello
        if (!sello) {
          anota('html-sello', `${pagina}: ${rel} va sin ?v= y su hash es ${hash}: la caché del navegador lo sirve viejo (origen mutable)`);
        } else if (sello !== hash) {
          anota('html-sello', `${pagina}: ${rel} lleva ?v=${sello} y su hash es ${hash}: el sello no corresponde al contenido`);
        }
      }
    }
  }

  return fallos;
}

/** Tags del manifiesto (o `{}`): solo para decidir si hay cierre propio que precargar. */
function tagsOfLaApp(manifiesto: Record<string, unknown> | null): Record<string, unknown> {
  return (manifiesto?.tags ?? {}) as Record<string, unknown>;
}

/** El `href` de un tag del manifiesto: texto, o el `href` de la forma con hoja. */
function hrefOfTag(valor: unknown): string {
  if (typeof valor === 'string') return valor;
  if (valor && typeof valor === 'object' && 'href' in valor) {
    const href = (valor as { href?: unknown }).href;
    if (typeof href === 'string') return href;
  }
  return '';
}

/** Texto para el fallo: una línea por incumplimiento (`regla: mensaje`). */
export function resumenContrato(fallos: Incumplimiento[]): string {
  if (!fallos.length) return 'contrato de rendimiento: cumple';
  return `contrato de rendimiento: ${fallos.length} incumplimiento(s)\n${fallos.map((f) => `  · [${f.regla}] ${f.mensaje}`).join('\n')}`;
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `verifyContratoRendimiento` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const verificarContratoRendimiento = verifyContratoRendimiento;
