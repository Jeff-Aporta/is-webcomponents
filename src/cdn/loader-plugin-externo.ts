// @contexto INDICE.md · src/cdn/loader.md
/**
 * loader-plugin-externo — capa 2 del loader: `iswcLoader.cargarPlugin({ usuario, repo, sha, tipo })`.
 *
 * Carga de una app EXTERNA (que no existe en el kit) sus componentes, paletas y herramientas, referenciándola por usuario
 * de GitHub + repo + SHA. Todas las apps siguen la estructura de foundation, así que las rutas son fijas; el consumidor
 * solo cambia el SHA para mover el pin:
 *
 *   manifiesto   https://cdn.jsdelivr.net/gh/<usuario>/<repo>@<sha40>/dist/cdn/plugin.json  (respaldo: raw.githack.com)
 *   componentes  <raíz>/<prefijo sin guion>Loader.min.mjs      (lo importa `loadPlugin`; registra sus tags)
 *   paletas      <raíz>/palettes/<nombre>.json                 (se registran en el `<iswc-palette-selector>` del kit)
 *   herramientas <raíz>/<ruta declarada>                       (módulos ESM; `info.herramientas[nombre]`)
 *
 * La carpeta publicada es `dist/cdn/`; un monorepo la declara con `ruta` (`front-crm/dist/cdn/`).
 *
 * Pasos: valida la petición (Zod, SHA de 40 hex), baja y valida el manifiesto (`iswc-plugin/v1`, mensaje con los campos que
 * fallan) y carga solo lo que pide `tipo` (`componentes` | `paletas` | `herramientas` | `todo`). Caché por SHA: el
 * manifiesto, los componentes, cada paleta y cada herramienta se piden UNA vez por `usuario/repo@sha` y página; repetir
 * la petición devuelve lo ya cargado. Una página usa una sola versión de los componentes por app (regla de `loadPlugin`).
 *
 * Arranque sin cascadas (contrato de rendimiento, src/cdn/loader.md):
 *   - el manifiesto se pide con **cache-first**: sobre un SHA de 40 hex la URL es inmutable (`force-cache`), nunca se
 *     revalida; en origen mutable, `?v=` y revalidación normal;
 *   - el cierre del plugin (`chunks`/`deps` del manifiesto) se **precarga** (`modulepreload`) en paralelo con la
 *     importación de su loader, y se pasa al loader con `configure({ deps })`: `load(tag)` saca entrada y chunks juntos;
 *   - las paletas y las herramientas se piden **en paralelo** (`Promise.all`), no una detrás de otra.
 *
 * Además, la FORMA DECLARATIVA: la página declara el plugin en el HTML (`[data-iswc-plugin]`) y el núcleo lo carga al
 * arrancar, sin una línea de JS (`cargarDeclarativos`). Una entrada rota no tumba la página: queda en `errores`.
 *
 * Sin ciclo con el núcleo: recibe `loadPlugin` y `routeHref` por argumento. Contrato en src/cdn/loader.md.
 */
import { z } from 'zod';
import { fijarPaletteDefecto, PALETTES_KIT, registerPalettes } from '@jeff-aporta/iswc-base/styles/palette-registry.js';
import type { PaletteExterna } from '@jeff-aporta/iswc-base/styles/schemas.ts';
import { ManifiestoExternoSchema, PalettePluginSchema, RequestExternaSchema, type DeclarativeResult, type EntradaCache, type EntradaDeclarativa, type ManifiestoExterno, type PalettePlugin, type RequestExterna, type PluginExternoDeps, type PluginExternoInfo, type PluginInfo } from './schemas.ts';
import { esUrlInmutable } from './build/asset-url.js';

const ROUTE_FIJA = 'dist/cdn/';
const KIT = PALETTES_KIT;
/** Caché por `usuario/repo@sha` (en minúsculas: GitHub no distingue). */
const cache = new Map<string, EntradaCache>();

const withBar = (u: string): string => (u.endsWith('/') ? u : `${u}/`);

/** Resumen legible de los problemas de Zod: `ruta: mensaje; …`. */
function problemas(e: z.ZodError): string {
  return e.issues.map((i) => `${i.path.length ? i.path.join('.') : '(raíz)'}: ${i.message}`).join('; ');
}

function parsear<T extends z.ZodType>(esquema: T, valor: unknown, contexto: string): z.infer<T> {
  const r = esquema.safeParse(valor);
  if (!r.success) throw new TypeError(`${contexto}: ${problemas(r.error)}`);
  return r.data;
}

/** Valida la petición; lanza `TypeError` con el campo que falla. */
export function validateRequest(entrada: unknown): RequestExterna {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new TypeError('cargarPlugin: falta { usuario, repo, sha }');
  const p = parsear(RequestExternaSchema, entrada, 'cargarPlugin');
  return { ...p, sha: p.sha.toLowerCase() };
}

/** Raíces candidatas de `dist/cdn/` (con barra final), en orden de fallback. Con `host` solo esa. */
export function raicesExternas(p: Pick<RequestExterna, 'usuario' | 'repo' | 'sha' | 'host' | 'route'>): string[] {
  if (p.host) return [withBar(p.host)];
  const route = withBar((p.route ?? ROUTE_FIJA).replace(/^\/+/, ''));
  return [
    `https://cdn.jsdelivr.net/gh/${p.usuario}/${p.repo}@${p.sha}/${route}`,
    `https://raw.githack.com/${p.usuario}/${p.repo}/${p.sha}/${route}`,
  ];
}

const defectoFetch = async (url: string): Promise<unknown> => {
  // Un SHA de 40 hex es inmutable (`Cache-Control: immutable`): cache-first, nunca revalidar. Un origen mutable
  // (Pages, localhost) se revalida normal. Misma regla que el loader del kit sobre su pin.
  const r = await fetch(url, { cache: esUrlInmutable(url) ? 'force-cache' : 'default' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

/** URL absoluta de una ruta del manifiesto (relativa a la raíz publicada del plugin). */
const urlOf = (raiz: string, route: string): string => new URL(route, raiz).href;

/**
 * Precarga del cierre del plugin: sus entradas, chunks y herramientas salen en paralelo con la importación de su
 * loader, no después. Sin esto, la cascada es manifiesto → loader → entrada → chunk (cuatro niveles de red); con esto,
 * el chunk ya está en vuelo cuando llega la entrada. Es el contrato de rendimiento (src/cdn/loader.md).
 */
function precargarClose(m: ManifiestoExterno, raiz: string, deps: PluginExternoDeps): void {
  const precargar = deps.precargar;
  if (!precargar) return;
  const routes = new Set<string>(m.chunks ?? []);
  for (const list of Object.values(m.deps ?? {})) for (const r of list) routes.add(r);
  for (const h of m.herramientas ?? []) routes.add(h.route);
  // Las entradas de los tags: el módulo que se importará al pedir el tag (su href lleva el `?v=` del manifiesto).
  for (const t of Object.values(m.tags)) {
    const href = typeof t === 'string' ? t : t.href;
    if (href) routes.add(href);
  }
  for (const r of [...routes].sort()) precargar(urlOf(raiz, r));
}

/** Cierre del plugin en URLs absolutas, para `configure({ deps })`: el loader precarga entrada + chunks de una vez. */
function closeAbsoluto(m: ManifiestoExterno, raiz: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [tag, list] of Object.entries(m.deps ?? {})) out[tag] = list.map((r) => urlOf(raiz, r));
  return out;
}

async function bajarManifiesto(p: RequestExterna, d: PluginExternoDeps): Promise<{ manifiesto: ManifiestoExterno; raiz: string }> {
  const quien = `${p.usuario}/${p.repo}@${p.sha.slice(0, 8)}`;
  const pedir = d.fetchJson ?? defectoFetch;
  const route = withBar((p.route ?? ROUTE_FIJA).replace(/^\/+/, ''));
  let ultimo = '';
  for (const raiz of raicesExternas(p)) {
    let crudo: unknown;
    try {
      crudo = await pedir(`${raiz}plugin.json`);
    } catch (e) {
      ultimo = e instanceof Error ? e.message : String(e);
      continue;
    }
    const manifiesto = parsear(ManifiestoExternoSchema, crudo, `cargarPlugin(${quien}): plugin.json no cumple iswc-plugin/v1`);
    if (manifiesto.repo && manifiesto.repo.toLowerCase() !== `${p.usuario}/${p.repo}`.toLowerCase()) {
      throw new Error(`cargarPlugin(${quien}): plugin.json declara el repo ${manifiesto.repo}, no ${p.usuario}/${p.repo}`);
    }
    return { manifiesto, raiz };
  }
  throw new Error(`cargarPlugin(${quien}): no se pudo bajar ${route}plugin.json (${ultimo || 'sin respuesta'}); comprueba usuario, repo, SHA y que el repo sea público`);
}

/** Paleta cruda → paleta del registro (`value` por defecto = el nombre del manifiesto). */
function normalizePalette(nombre: string, crudo: unknown, grupo: string, quien: string): PaletteExterna {
  const p: PalettePlugin = parsear(PalettePluginSchema, crudo, `cargarPlugin(${quien}): palettes/${nombre}.json no cumple`);
  if (p.value !== undefined && p.value !== nombre) throw new Error(`cargarPlugin(${quien}): palettes/${nombre}.json declara value "${p.value}"; debe coincidir con el nombre del manifiesto`);
  return {
    value: nombre, label: p.label ?? nombre, family: p.family ?? grupo, origin: p.origin ?? '', mood: p.mood ?? '',
    h: p.h, s: p.s, b: p.b,
    ...(p.contrastH !== undefined ? { contrastH: p.contrastH } : {}), ...(p.contrastS ? { contrastS: p.contrastS } : {}),
    ...(p.contrastL ? { contrastL: p.contrastL } : {}), ...(p.tint !== undefined ? { tint: p.tint } : {}),
    ...(p.fontTint !== undefined ? { fontTint: p.fontTint } : {}),
  };
}

function info(p: RequestExterna, e: { manifiesto: ManifiestoExterno; raiz: string }, parte: { componentes: PluginInfo | null | undefined; paletas: string[] | undefined; herramientas: Record<string, unknown> | undefined }): PluginExternoInfo {
  return {
    usuario: p.usuario, repo: p.repo, sha: p.sha, nombre: e.manifiesto.app, version: e.manifiesto.version ?? null, prefijo: e.manifiesto.prefijo, raiz: e.raiz,
    cargado: { componentes: !!parte.componentes, paletas: !!parte.paletas, herramientas: !!parte.herramientas },
    tags: parte.componentes?.tags ?? [], paletas: parte.paletas ?? [], herramientas: parte.herramientas ?? {}, manifiesto: e.manifiesto,
  };
}

/**
 * `cargarPlugin`: lo que llama el núcleo. `deps.loadPlugin` importa el loader de componentes; `fetchJson` e `importar`
 * solo se inyectan en pruebas.
 */
export async function loadPluginExterno(entrada: unknown, deps: PluginExternoDeps): Promise<PluginExternoInfo> {
  const p = validateRequest(entrada);
  const clave = `${p.usuario}/${p.repo}@${p.sha}`.toLowerCase();
  const quien = `${p.usuario}/${p.repo}@${p.sha.slice(0, 8)}`;
  let ent = cache.get(clave);
  if (!ent) {
    ent = { raiz: bajarManifiesto(p, deps) };
    cache.set(clave, ent);
    // Si falla, se puede reintentar.
    ent.raiz.catch(() => { if (cache.get(clave) === ent) cache.delete(clave); });
  }
  const base = await ent.raiz;
  const { manifiesto, raiz } = base;
  const quiere = (t: string): boolean => p.tipo === 'todo' || p.tipo === t;
  const importar = deps.importar ?? ((u: string) => import(/* @vite-ignore */ u));
  const pedir = deps.fetchJson ?? defectoFetch;
  const falla = (campo: 'componentes' | 'paletas' | 'herramientas') => () => { if (ent![campo]) delete ent![campo]; };

  if (quiere('componentes')) {
    if (!ent.componentes) {
      if (!manifiesto.loader && !Object.keys(manifiesto.tags).length) {
        if (p.tipo === 'componentes') throw new Error(`cargarPlugin(${quien}): el plugin no publica componentes (plugin.json sin loader ni tags)`);
        ent.componentes = Promise.resolve(null);
      } else {
        ent.componentes = (async () => {
          // El cierre se precarga y se pasa al loader ANTES de importar el loader de la app: los chunks salen en
          // paralelo con él (sin cascada) y `load(tag)` los precarga junto a la entrada, de una vez.
          precargarClose(manifiesto, raiz, deps);
          const cierre = closeAbsoluto(manifiesto, raiz);
          if (deps.configure && Object.keys(cierre).length) deps.configure({ deps: cierre });
          return await deps.loadPlugin({ app: manifiesto.app, repo: `${p.usuario}/${p.repo}`, sha: p.sha, prefijo: manifiesto.prefijo, ...(p.host ? { host: p.host } : {}) });
        })();
        ent.componentes.catch(falla('componentes'));
      }
    }
  }
  if (quiere('paletas') && !ent.paletas) {
    const list = manifiesto.paletas ?? [];
    if (!list.length && p.tipo === 'paletas') throw new Error(`cargarPlugin(${quien}): el plugin no publica paletas (plugin.json sin "paletas")`);
    ent.paletas = (async () => {
      const grupo = manifiesto.titulo ?? manifiesto.app;
      // Las paletas se piden EN PARALELO (una cascada de N fetch secuenciales es N niveles de red).
      const crudos = await Promise.all(list.map(async (d) => {
        const url = urlOf(raiz, d.route);
        deps.precargar?.(url, 'fetch');
        try { return { d, crudo: await pedir(url) }; } catch (e) { throw new Error(`cargarPlugin(${quien}): no se pudo bajar ${d.route}: ${e instanceof Error ? e.message : String(e)}`); }
      }));
      const cargadas: PaletteExterna[] = crudos.map(({ d, crudo }) => normalizePalette(d.nombre, crudo, grupo, quien));
      return registerPalettes(`${p.usuario}/${p.repo}`.toLowerCase(), cargadas, KIT);
    })();
    ent.paletas.catch(falla('paletas'));
  }
  if (quiere('herramientas') && !ent.herramientas) {
    const list = manifiesto.herramientas ?? [];
    if (!list.length && p.tipo === 'herramientas') throw new Error(`cargarPlugin(${quien}): el plugin no publica herramientas (plugin.json sin "herramientas")`);
    ent.herramientas = (async () => {
      const modulos = await Promise.all(list.map(async (d) => {
        const url = urlOf(raiz, d.route);
        try { return { d, mod: await importar(url) }; } catch (e) { throw new Error(`cargarPlugin(${quien}): no se pudo importar la herramienta ${d.nombre} (${d.route}): ${e instanceof Error ? e.message : String(e)}`); }
      }));
      const out: Record<string, unknown> = {};
      for (const { d, mod } of modulos) out[d.nombre] = mod;
      return out;
    })();
    ent.herramientas.catch(falla('herramientas'));
  }
  const [componentes, paletas, herramientas] = await Promise.all([ent.componentes, ent.paletas, ent.herramientas]);
  if (componentes && p.tags?.length) {
    const faltan = p.tags.filter((t) => !componentes.tags.includes(t));
    if (faltan.length) throw new Error(`cargarPlugin(${quien}): el plugin no trae ${faltan.join(', ')}`);
    await deps.loadPlugin({ app: manifiesto.app, repo: `${p.usuario}/${p.repo}`, sha: p.sha, prefijo: manifiesto.prefijo, tags: p.tags, ...(p.host ? { host: p.host } : {}) });
  }
  if (p.paletteDefecto !== undefined) {
    if (!paletas?.includes(p.paletteDefecto) && !KIT.has(p.paletteDefecto)) throw new Error(`cargarPlugin(${quien}): paletaDefecto ${p.paletteDefecto} no es del kit ni de este plugin`);
    fijarPaletteDefecto(p.paletteDefecto);
  }
  return info(p, base, { componentes, paletas, herramientas });
}

/** Solo pruebas: olvida la caché por SHA. */
export function reiniciarExternos(): void {
  cache.clear();
}

/* ── Forma declarativa (el HTML declara el plugin; el loader lo carga al arrancar) ───────────────────── */

/** Selector de la forma declarativa: `<script type="application/json" data-iswc-plugin>`. */
export const SELECTOR_DECLARATIVO = '[data-iswc-plugin]';

/**
 * Lee las entradas declarativas del DOM. El bloque puede ser un objeto o una lista de objetos (varias apps).
 * Un `<script>` trae el JSON en su texto; cualquier otro elemento, en el valor del atributo `data-iswc-plugin`.
 * Un bloque ilegible no se descarta: sale con su error.
 */
export function readDeclarative(raiz?: ParentNode): EntradaDeclarativa[] {
  const base = raiz ?? (typeof document !== 'undefined' ? document : null);
  if (!base) return [];
  const salida: EntradaDeclarativa[] = [];
  for (const el of base.querySelectorAll<HTMLElement>(SELECTOR_DECLARATIVO)) {
    const text = el.tagName === 'SCRIPT' ? (el.textContent ?? '') : (el.getAttribute('data-iswc-plugin') ?? '');
    if (!text.trim()) continue;
    let crudo: unknown;
    try {
      crudo = JSON.parse(text);
    } catch (e) {
      const porque = e instanceof Error ? e.message : String(e);
      salida.push({ entrada: null, error: new Error(`cargarPlugin declarativo: ${SELECTOR_DECLARATIVO} no es JSON válido (${porque})`) });
      continue;
    }
    if (Array.isArray(crudo)) for (const uno of crudo) salida.push({ entrada: uno });
    else salida.push({ entrada: crudo });
  }
  return salida;
}

/**
 * Carga los plugins declarados en el HTML. Una entrada que falla (SHA malo, repo caído) NO tumba la página: queda en
 * `errores` con su mensaje y las demás siguen. Reutiliza la caché por SHA de `cargarPluginExterno`.
 */
export async function loadDeclarative(deps: PluginExternoDeps, raiz?: ParentNode): Promise<DeclarativeResult> {
  const cargados: PluginExternoInfo[] = [];
  const errores: { entrada: unknown; error: Error }[] = [];
  for (const { entrada, error } of readDeclarative(raiz)) {
    if (error) {
      errores.push({ entrada, error });
      continue;
    }
    try {
      cargados.push(await loadPluginExterno(entrada, deps));
    } catch (e) {
      errores.push({ entrada, error: e instanceof Error ? e : new Error(String(e)) });
    }
  }
  return { cargados, errores };
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `validateRequest` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const validarPeticion = validateRequest;

/**
 * @deprecated Renombrado a `loadPluginExterno` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarPluginExterno = loadPluginExterno;

/**
 * @deprecated Renombrado a `readDeclarative` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const leerDeclarativos = readDeclarative;

/**
 * @deprecated Renombrado a `loadDeclarative` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarDeclarativos = loadDeclarative;
