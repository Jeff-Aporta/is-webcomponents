// @contexto INDICE.md · src/cdn/build/README.md
/**
 * catalogo.ts — el CATÁLOGO AGLOMERADO del ecosistema (`iswc-catalogo/v1`).
 *
 * El catálogo es UN solo fichero con TODAS las referencias del ecosistema: qué plugin hay, de qué repo y con
 * qué pin SHA sale, qué tags trae (con su URL de CDN ya resuelta), qué vistas y qué layouts publica y qué
 * rutas enruta. Lo publica el build del kit (`dist/cdn/catalogo.json`) y lo lee el gateway del loader.
 *
 * La fuente es el REGISTRO (`agents/scripts/quality/plugins.json`): el kit no copia nada de cada app a mano.
 *
 * Las URLs se resuelven AQUÍ (con el pin dentro), no en runtime: el loader deja de recomponer
 * `gh/<repo>@<sha>/` en tres sitios distintos.
 */
import type {
  Catalogo,
  CatalogoLayout,
  CatalogoPlugin,
  CatalogoRoute,
  CatalogoTag,
  CatalogoView,
  EntradaRegistry,
  LayoutRegistry,
  CatalogoOptions,
  Registry,
  ViewRegistry,
} from './catalogo.schemas.js';

/** Carpeta publicada por defecto de una app o LIB. */
export const ROUTE_PUBLICADA_POR_DEFECTO = 'dist/cdn/';

/** Base de CDN de los plugins del ecosistema (jsDelivr, con el pin dentro de la URL). */
export const CDN_BASE_POR_DEFECTO = 'https://cdn.jsdelivr.net/gh/';

/** Normaliza una ruta relativa a la carpeta publicada (barras, sin barra inicial). */
export const routeRelativa = (route: string): string => route.replaceAll('\\', '/').replace(/^\/+/, '');

/**
 * La raíz de CDN de un plugin: `https://cdn.jsdelivr.net/gh/<repo>@<sha>/<ruta>/`.
 * El SHA va DENTRO de la URL: es el pin (nunca `main`, nunca un SHA corto).
 */
export const raizPlugin = (repo: string, sha: string, route: string, cdnBase = CDN_BASE_POR_DEFECTO): string => {
  const base = cdnBase.endsWith('/') ? cdnBase : `${cdnBase}/`;
  const rel = routeRelativa(route || ROUTE_PUBLICADA_POR_DEFECTO);
  return `${base}${repo}@${sha}/${rel.endsWith('/') ? rel : `${rel}/`}`;
};

/** La URL de un fichero del repo (no de la carpeta publicada): `https://cdn.jsdelivr.net/gh/<repo>@<sha>/<ruta>`. */
export const urlRepo = (repo: string, sha: string, route: string, cdnBase = CDN_BASE_POR_DEFECTO): string => {
  const base = cdnBase.endsWith('/') ? cdnBase : `${cdnBase}/`;
  return `${base}${repo}@${sha}/${routeRelativa(route)}`;
};

/** Quita el sello `?v=` de una ruta de módulo (el manifiesto lo lleva; la URL del catálogo no). */
export const sinSello = (route: string): string => route.split('?')[0] ?? route;

/**
 * Las vistas del registro admiten TRES formas y salen siempre como un mapa nombre → vista:
 *   - un arreglo de nombres (`["panel", "chat"]`): la app aún no declara sus rutas;
 *   - un mapa nombre → ruta (`{ "panel": "view/panel/index.html" }`);
 *   - un mapa nombre → objeto (`{ "panel": { ruta, tags, layout, titulo } }`).
 * La forma la decide el REGISTRO; aquí se normaliza una sola vez (el script que sincroniza el registro usa
 * estas mismas funciones: no hay dosimplementaciones de la misma regla).
 */
export function viewsDelRegistry(vistas: EntradaRegistry['vistas'] | Record<string, unknown>): Record<string, ViewRegistry> {
  const salida: Record<string, ViewRegistry> = {};
  if (Array.isArray(vistas)) {
    for (const nombre of vistas) if (typeof nombre === 'string' && nombre) salida[nombre] = { tags: [] };
    return salida;
  }
  for (const [nombre, cruda] of Object.entries(vistas ?? {})) {
    if (typeof cruda === 'string') salida[nombre] = { route: cruda, tags: [] };
    else if (Array.isArray(cruda)) salida[nombre] = { tags: cruda.filter((t): t is string => typeof t === 'string') };
    else if (cruda && typeof cruda === 'object') {
      const objeto = cruda as ViewRegistry;
      salida[nombre] = { ...objeto, tags: objeto.tags ?? [] };
    } else salida[nombre] = { tags: [] };
  }
  return salida;
}

/** Los layouts del registro: mapa nombre → layout (misma normalización que las vistas). */
export function layoutsDelRegistry(layouts: EntradaRegistry['layouts'] | Record<string, unknown>): Record<string, LayoutRegistry> {
  const salida: Record<string, LayoutRegistry> = {};
  for (const [nombre, layout] of Object.entries(layouts ?? {})) {
    if (Array.isArray(layout)) salida[nombre] = { tags: layout.filter((t): t is string => typeof t === 'string') };
    else if (layout && typeof layout === 'object') {
      const objeto = layout as LayoutRegistry;
      salida[nombre] = { ...objeto, tags: objeto.tags ?? [] };
    }
  }
  return salida;
}

/** El kit también es un plugin: sus tags salen de su propio CDN. */
const pluginDelKit = (opts: CatalogoOptions): CatalogoPlugin => {
  const tags: Record<string, string> = {};
  for (const [tag, route] of Object.entries(opts.tagsKit)) tags[tag] = `${opts.cdnKit}${routeRelativa(route)}`;
  return {
    app: 'iswc-base',
    titulo: 'Kit ISWC (núcleo y enrutador)',
    repo: opts.repoKit,
    sha: opts.shaKit,
    prefijo: 'iswc-',
    route: 'dist/cdn/',
    cdn: opts.cdnKit,
    manifiesto: `${opts.cdnKit}plugin.json`,
    tags,
    vistas: {},
    layouts: {},
  };
};

/** Un plugin del registro: sus tags con URL, sus vistas, sus layouts y sus rutas. */
const pluginDelRegistro = (entrada: EntradaRegistry, opts: CatalogoOptions): CatalogoPlugin => {
  const route = entrada.route || ROUTE_PUBLICADA_POR_DEFECTO;
  const cdn = raizPlugin(entrada.repo, entrada.sha, route, opts.cdnBase);
  const tags: Record<string, string> = {};
  for (const [tag, modulo] of Object.entries(entrada.modulos ?? {})) {
    tags[tag] = `${cdn}${routeRelativa(modulo)}`;
  }
  const vistas: Record<string, CatalogoView> = {};
  for (const [nombre, vista] of Object.entries(viewsDelRegistry(entrada.vistas))) {
    vistas[nombre] = {
      plugin: entrada.app,
      url: vista.route ? urlRepo(entrada.repo, entrada.sha, vista.route, opts.cdnBase) : '',
      tags: vista.tags ?? [],
      layout: vista.layout,
      titulo: vista.titulo,
    };
  }
  const layouts: Record<string, CatalogoLayout> = {};
  for (const [nombre, layout] of Object.entries(layoutsDelRegistry(entrada.layouts))) {
    layouts[nombre] = {
      plugin: entrada.app,
      url: layout.route ? urlRepo(entrada.repo, entrada.sha, layout.route, opts.cdnBase) : undefined,
      tags: layout.tags ?? [],
      titulo: layout.titulo,
    };
  }
  return {
    app: entrada.app,
    titulo: entrada.titulo,
    version: entrada.version,
    repo: entrada.repo,
    sha: entrada.sha,
    prefijo: entrada.prefijo,
    route,
    cdn,
    manifiesto: `${cdn}plugin.json`,
    tags,
    vistas,
    layouts,
    docs: entrada.docs,
  };
};

/**
 * Construye el catálogo aglomerado a partir del REGISTRO.
 *
 * - El kit entra como plugin (`iswc-base`) con sus propios tags.
 * - Cada plugin del registro entra con su raíz de CDN (con el SHA dentro), sus tags (con URL), sus vistas,
 *   sus layouts y sus rutas.
 * - Los índices (`tags`, `vistas`, `layouts`, `rutas`) son la parte «aglomerada»: una consulta los devuelve
 *   todos desde el mismo fichero.
 */
export function buildCatalogo(registro: Registry, opts: CatalogoOptions): Catalogo {
  const plugins: CatalogoPlugin[] = [pluginDelKit(opts)];
  for (const entrada of registro.plugins ?? []) plugins.push(pluginDelRegistro(entrada, opts));

  const tags: Record<string, CatalogoTag> = {};
  const vistas: Record<string, CatalogoView> = {};
  const layouts: Record<string, CatalogoLayout> = {};
  const routes: Record<string, CatalogoRoute> = {};

  for (const plugin of plugins) {
    for (const [tag, url] of Object.entries(plugin.tags)) {
      tags[tag] = { plugin: plugin.app, url, css: undefined };
    }
    for (const [nombre, vista] of Object.entries(plugin.vistas)) {
      vistas[`${plugin.app}/${nombre}`] = vista;
    }
    for (const [nombre, layout] of Object.entries(plugin.layouts)) {
      layouts[`${plugin.app}/${nombre}`] = layout;
    }
  }

  // Las rutas se declaran en el registro: cada ruta dice qué vista abre (de qué plugin).
  // Una ruta tiene UN dueno: si dos plugins la declaran, gana el primero del registro (el orden manda).
  for (const entrada of registro.plugins ?? []) {
    const plugin = plugins.find((p) => p.app === entrada.app);
    if (!plugin) continue;
    for (const [route, nombreVista] of Object.entries(entrada.routes ?? {})) {
      if (routes[route]) continue;
      const vista = plugin.vistas[nombreVista];
      if (!vista) continue;
      routes[route] = { plugin: entrada.app, vista: nombreVista, tags: vista.tags ?? [] };
    }
  }

  return {
    schema: 'iswc-catalogo/v1',
    kit: { repo: opts.repoKit, sha: opts.shaKit, cdn: opts.cdnKit },
    generado: opts.generado,
    plugins,
    tags,
    vistas,
    layouts,
    routes,
  };
}

/**
 * El plugin del catálogo que trae un tag (o `null` si el tag no es de ningún plugin).
 * Un tag lo trae UN solo plugin: si aparece dos veces, el primero gana (el registro es la fuente).
 */
export const pluginOfTag = (catalogo: Catalogo, tag: string): CatalogoPlugin | null => {
  for (const plugin of catalogo.plugins) {
    if (plugin.tags[tag]) return plugin;
  }
  return null;
};

/**
 * Resuelve una ruta pública a la vista que la sirve (o `null` si nadie la sirve).
 * La ruta se normaliza: sin barra inicial y sin barra final (`/panel` y `panel` son la misma).
 */
export const resolveRoute = (catalogo: Catalogo, route: string): CatalogoRoute | null => {
  const limpia = `/${route.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  return catalogo.routes[limpia] ?? null;
};

/** La vista que sirve una ruta (o `null`). */
export const viewOfRoute = (catalogo: Catalogo, route: string): CatalogoView | null => {
  const resolucion = resolveRoute(catalogo, route);
  if (!resolucion) return null;
  return catalogo.vistas[`${resolucion.plugin}/${resolucion.vista}`] ?? null;
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `ROUTE_PUBLICADA_POR_DEFECTO` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const RUTA_PUBLICADA_POR_DEFECTO = ROUTE_PUBLICADA_POR_DEFECTO;

/**
 * @deprecated Renombrado a `routeRelativa` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const rutaRelativa = routeRelativa;

/**
 * @deprecated Renombrado a `viewsDelRegistry` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const vistasDelRegistro = viewsDelRegistry;

/**
 * @deprecated Renombrado a `layoutsDelRegistry` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const layoutsDelRegistro = layoutsDelRegistry;

/**
 * @deprecated Renombrado a `buildCatalogo` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const construirCatalogo = buildCatalogo;

/**
 * @deprecated Renombrado a `pluginOfTag` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const pluginDeTag = pluginOfTag;

/**
 * @deprecated Renombrado a `resolveRoute` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const resolverRuta = resolveRoute;

/**
 * @deprecated Renombrado a `viewOfRoute` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const vistaDeRuta = viewOfRoute;
