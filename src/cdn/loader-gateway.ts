// @contexto INDICE.md · src/cdn/loader.md
/**
 * loader-gateway.ts — el GATEWAY de plugins (capa 2): el catálogo aglomerado y el enrutado por ruta.
 *
 * El kit publica `dist/cdn/catalogo.json`: todo el ecosistema en un fichero (plugin, repo, SHA, raíz de CDN con el
 * pin dentro, tags con su URL, vistas, layouts y rutas). El gateway lo lee UNA vez por página y contesta:
 *
 *   - `resolve(ruta)`: qué app sirve esta ruta, qué vista abre y qué tags necesita.
 *   - `load(ruta)`: lo mismo, y además carga el plugin y sus tags (el plugin registra sus propios tags y el
 *     núcleo carga los del kit).
 *   - `routes()`: el mapa de rutas del ecosistema (para el menú de una app o para pintar el mapa del ecosistema).
 *
 * El kernel NO sabe de sesiones ni de APIs: enruta y carga. La app sigue siendo dueña de su navegación.
 */
import type { Catalogo, CatalogoPlugin, CatalogoRoute, CatalogoView } from './build/catalogo.schemas.js';
import type { GatewayApi, GatewayCtx, CargaOptions, CatalogoOptions, Resolucion, PluginOpts } from './schemas.ts';

const esObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((t) => typeof t === 'string') : []);

/** El contexto que el núcleo le pasa a la capa 2 (misma forma que `PluginCtx`). */

/** El catálogo, memorizado (una vez por página). */
let catalogo: Promise<Catalogo> | null = null;

/** Solo pruebas: olvida el catálogo memorizado. */
export function reiniciarCatalogo(): void {
  catalogo = null;
}

/**
 * Normaliza el JSON del catálogo: se queda con lo que el contrato promises y descarta lo que no.
 * El loader no lleva Zod en el núcleo (pesa): la validación es a mano y blanda (un catálogo roto no tumba la página).
 */
export function readCatalogo(json: unknown): Catalogo {
  const fuente = esObj(json) ? json : {};
  const plugins: CatalogoPlugin[] = [];
  for (const p of Array.isArray(fuente.plugins) ? fuente.plugins : []) {
    if (!esObj(p)) continue;
    const app = text(p.app);
    const repo = text(p.repo);
    const sha = text(p.sha);
    if (!app || !repo || !sha) continue;
    const tags: Record<string, string> = {};
    for (const [tag, url] of esObj(p.tags) ? Object.entries(p.tags) : []) tags[tag] = text(url);
    const vistas: Record<string, CatalogoView> = {};
    for (const [nombre, v] of esObj(p.vistas) ? Object.entries(p.vistas) : []) {
      if (!esObj(v)) continue;
      vistas[nombre] = {
        plugin: app,
        url: text(v.url),
        tags: list(v.tags),
        layout: text(v.layout) || undefined,
        titulo: text(v.titulo) || undefined,
      };
    }
    const layouts: Record<string, { plugin: string; url?: string; tags: string[]; titulo?: string }> = {};
    for (const [nombre, l] of esObj(p.layouts) ? Object.entries(p.layouts) : []) {
      if (!esObj(l)) continue;
      layouts[nombre] = { plugin: app, url: text(l.url) || undefined, tags: list(l.tags), titulo: text(l.titulo) || undefined };
    }
    plugins.push({
      app,
      titulo: text(p.titulo) || undefined,
      version: text(p.version) || undefined,
      repo,
      sha,
      prefijo: text(p.prefijo),
      route: text(p.route),
      cdn: text(p.cdn),
      manifiesto: text(p.manifiesto),
      tags,
      vistas,
      layouts,
      docs: Array.isArray(p.docs) ? list(p.docs) : undefined,
    });
  }
  const tags: Catalogo['tags'] = {};
  for (const [tag, t] of esObj(fuente.tags) ? Object.entries(fuente.tags) : []) {
    if (!esObj(t)) continue;
    tags[tag] = { plugin: text(t.plugin), url: text(t.url), css: list(t.css) };
  }
  const vistas: Catalogo['vistas'] = {};
  for (const [clave, v] of esObj(fuente.vistas) ? Object.entries(fuente.vistas) : []) {
    if (!esObj(v)) continue;
    vistas[clave] = {
      plugin: text(v.plugin),
      url: text(v.url),
      tags: list(v.tags),
      layout: text(v.layout) || undefined,
      titulo: text(v.titulo) || undefined,
    };
  }
  const layouts: Catalogo['layouts'] = {};
  for (const [clave, l] of esObj(fuente.layouts) ? Object.entries(fuente.layouts) : []) {
    if (!esObj(l)) continue;
    layouts[clave] = { plugin: text(l.plugin), url: text(l.url) || undefined, tags: list(l.tags), titulo: text(l.titulo) || undefined };
  }
  const routes: Catalogo['routes'] = {};
  for (const [route, r] of esObj(fuente.routes) ? Object.entries(fuente.routes) : []) {
    if (!esObj(r)) continue;
    routes[route] = { plugin: text(r.plugin), vista: text(r.vista), tags: list(r.tags) };
  }
  const kit = esObj(fuente.kit) ? fuente.kit : {};
  return {
    schema: 'iswc-catalogo/v1',
    kit: { repo: text(kit.repo), sha: text(kit.sha), cdn: text(kit.cdn) },
    generado: text(fuente.generado),
    plugins,
    tags,
    vistas,
    layouts,
    routes,
  };
}

/** La URL del catálogo: la del consumidor o, por defecto, la raíz del kit. */
export function urlCatalogo(ctx: GatewayCtx, opts: CatalogoOptions = {}): string | null {
  if (opts.url) return opts.url;
  const raiz = ctx.raizPrimaria?.() ?? ctx.cdnRoot;
  if (!raiz) return null;
  return ctx.assetHref ? ctx.assetHref(raiz, 'catalogo.json') : `${raiz.replace(/\/?$/, '/')}catalogo.json`;
}

/** El catálogo del ecosistema (se pide una vez por página y se memoriza). */
export function loadCatalogo(ctx: GatewayCtx, opts: CatalogoOptions = {}): Promise<Catalogo> {
  catalogo ??= (async () => {
    const href = urlCatalogo(ctx, opts);
    if (!href) return readCatalogo({});
    const r = await fetch(href, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`gateway: no se pudo leer el catálogo (${r.status}) en ${href}`);
    return readCatalogo(await r.json());
  })().catch((e: unknown) => {
    catalogo = null;
    throw e;
  });
  return catalogo;
}

/** Normaliza una ruta: con barra inicial y sin barra final. */
export const normalizeRoute = (route: string): string => `/${String(route ?? '').replace(/^\/+/, '').replace(/\/+$/, '')}`;

/** La entrada del catálogo que sirve una ruta (o `null` si nadie la sirve). */
export function entradaOfRoute(cat: Catalogo, route: string): CatalogoRoute | null {
  return cat.routes[normalizeRoute(route)] ?? null;
}

/** El plugin de una entrada de ruta (o `null`). */
export function pluginOfEntrada(cat: Catalogo, entrada: CatalogoRoute | null): CatalogoPlugin | null {
  if (!entrada) return null;
  return cat.plugins.find((p) => p.app === entrada.plugin) ?? null;
}

/**
 * Resuelve una ruta: qué app la sirve, qué vista abre y qué tags necesita (sin cargar nada).
 * `null` si la ruta no la sirve nadie.
 */
export function resolve(cat: Catalogo, route: string): Resolucion | null {
  const entrada = entradaOfRoute(cat, route);
  const plugin = pluginOfEntrada(cat, entrada);
  if (!entrada || !plugin) return null;
  const detalle = cat.vistas[`${entrada.plugin}/${entrada.vista}`] ?? {
    plugin: entrada.plugin,
    url: '',
    tags: entrada.tags,
  };
  const tags = [...new Set([...(detalle.tags ?? []), ...(entrada.tags ?? [])])];
  return { route: normalizeRoute(route), app: entrada.plugin, vista: entrada.vista, plugin, detalle, tags };
}

/** El mapa de rutas del ecosistema: qué app sirve qué ruta. */
export function routes(cat: Catalogo): { route: string; app: string; vista: string }[] {
  return Object.entries(cat.routes)
    .map(([route, r]) => ({ route, app: r.plugin, vista: r.vista }))
    .sort((a, b) => a.route.localeCompare(b.route));
}

/** El plugin del catálogo que trae un tag (o `null`). */
export function pluginOfTag(cat: Catalogo, tag: string): CatalogoPlugin | null {
  const t = String(tag ?? '').trim().toLowerCase();
  if (!t) return null;
  return cat.plugins.find((p) => p.tags[t]) ?? null;
}

/**
 * Carga una ruta: registra el plugin que la sirve (con su repo, su SHA y su prefijo) y carga los tags de la vista.
 * `hosts` sustituye la raíz de CDN de un plugin (pruebas y desarrollo en local).
 */
export async function loadView(
  cat: Catalogo,
  api: GatewayApi,
  ctx: GatewayCtx,
  route: string,
  opts: CargaOptions = {},
): Promise<Resolucion> {
  const resolucion = resolve(cat, route);
  if (!resolucion) throw new Error(`gateway: nadie sirve la ruta ${normalizeRoute(route)}`);
  const { plugin } = resolucion;
  const host = opts.hosts?.[plugin.app];
  const pedido: PluginOpts = {
    app: plugin.app,
    repo: plugin.repo,
    sha: plugin.sha,
    prefijo: plugin.prefijo,
    ...(plugin.route ? { route: plugin.route } : {}),
    ...(host ? { host } : {}),
  };
  await api.loadPlugin(pedido);
  if (resolucion.tags.length) await api.load(...resolucion.tags);
  return resolucion;
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `readCatalogo` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const leerCatalogo = readCatalogo;

/**
 * @deprecated Renombrado a `loadCatalogo` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarCatalogo = loadCatalogo;

/**
 * @deprecated Renombrado a `normalizeRoute` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const normalizarRuta = normalizeRoute;

/**
 * @deprecated Renombrado a `entradaOfRoute` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const entradaDeRuta = entradaOfRoute;

/**
 * @deprecated Renombrado a `pluginOfEntrada` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const pluginDeEntrada = pluginOfEntrada;

/**
 * @deprecated Renombrado a `resolve` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const resolver = resolve;

/**
 * @deprecated Renombrado a `routes` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const rutas = routes;

/**
 * @deprecated Renombrado a `pluginOfTag` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const pluginDeTag = pluginOfTag;

/**
 * @deprecated Renombrado a `loadView` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarVista = loadView;
