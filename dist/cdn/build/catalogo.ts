// @contexto INDICE.md · src/cdn/build/README.md
/**
 * catalogo.ts — el CATÁLOGO AGLOMERADO del ecosistema (`iswc-catalogo/v1`).
 *
 * El catálogo es UN solo fichero con TODAS las referencias del ecosistema: qué plugin hay, de qué repo y con
 * qué pin SHA sale, qué tags trae (con su URL de CDN ya resuelta), qué vistas y qué layouts publica y qué
 * rutas enruta. Lo publica el build del kit (`dist/cdn/catalogo.json`) y lo lee el gateway del loader.
 *
 * La fuente es el REGISTRO (`agents/scripts/plugins.json`): el kit no copia nada de cada app a mano.
 *
 * Las URLs se resuelven AQUÍ (con el pin dentro), no en runtime: el loader deja de recomponer
 * `gh/<repo>@<sha>/` en tres sitios distintos.
 */
import type {
  Catalogo,
  CatalogoLayout,
  CatalogoPlugin,
  CatalogoRuta,
  CatalogoTag,
  CatalogoVista,
  EntradaRegistro,
  LayoutRegistro,
  OpcionesCatalogo,
  Registro,
  VistaRegistro,
} from './catalogo.schemas.ts';

/** Carpeta publicada por defecto de una app o LIB. */
export const RUTA_PUBLICADA_POR_DEFECTO = 'dist/cdn/';

/** Base de CDN de los plugins del ecosistema (jsDelivr, con el pin dentro de la URL). */
export const CDN_BASE_POR_DEFECTO = 'https://cdn.jsdelivr.net/gh/';

/** Normaliza una ruta relativa a la carpeta publicada (barras, sin barra inicial). */
export const rutaRelativa = (ruta: string): string => ruta.replaceAll('\\', '/').replace(/^\/+/, '');

/**
 * La raíz de CDN de un plugin: `https://cdn.jsdelivr.net/gh/<repo>@<sha>/<ruta>/`.
 * El SHA va DENTRO de la URL: es el pin (nunca `main`, nunca un SHA corto).
 */
export const raizPlugin = (repo: string, sha: string, ruta: string, cdnBase = CDN_BASE_POR_DEFECTO): string => {
  const base = cdnBase.endsWith('/') ? cdnBase : `${cdnBase}/`;
  const rel = rutaRelativa(ruta || RUTA_PUBLICADA_POR_DEFECTO);
  return `${base}${repo}@${sha}/${rel.endsWith('/') ? rel : `${rel}/`}`;
};

/** La URL de un fichero del repo (no de la carpeta publicada): `https://cdn.jsdelivr.net/gh/<repo>@<sha>/<ruta>`. */
export const urlRepo = (repo: string, sha: string, ruta: string, cdnBase = CDN_BASE_POR_DEFECTO): string => {
  const base = cdnBase.endsWith('/') ? cdnBase : `${cdnBase}/`;
  return `${base}${repo}@${sha}/${rutaRelativa(ruta)}`;
};

/** Quita el sello `?v=` de una ruta de módulo (el manifiesto lo lleva; la URL del catálogo no). */
export const sinSello = (ruta: string): string => ruta.split('?')[0] ?? ruta;

/**
 * Las vistas del registro admiten TRES formas y salen siempre como un mapa nombre → vista:
 *   - un arreglo de nombres (`["panel", "chat"]`): la app aún no declara sus rutas;
 *   - un mapa nombre → ruta (`{ "panel": "view/panel/index.html" }`);
 *   - un mapa nombre → objeto (`{ "panel": { ruta, tags, layout, titulo } }`).
 * La forma la decide el REGISTRO; aquí se normaliza una sola vez (el script que sincroniza el registro usa
 * estas mismas funciones: no hay dosimplementaciones de la misma regla).
 */
export function vistasDelRegistro(vistas: EntradaRegistro['vistas'] | Record<string, unknown>): Record<string, VistaRegistro> {
  const salida: Record<string, VistaRegistro> = {};
  if (Array.isArray(vistas)) {
    for (const nombre of vistas) if (typeof nombre === 'string' && nombre) salida[nombre] = { tags: [] };
    return salida;
  }
  for (const [nombre, cruda] of Object.entries(vistas ?? {})) {
    if (typeof cruda === 'string') salida[nombre] = { ruta: cruda, tags: [] };
    else if (Array.isArray(cruda)) salida[nombre] = { tags: cruda.filter((t): t is string => typeof t === 'string') };
    else if (cruda && typeof cruda === 'object') {
      const objeto = cruda as VistaRegistro;
      salida[nombre] = { ...objeto, tags: objeto.tags ?? [] };
    } else salida[nombre] = { tags: [] };
  }
  return salida;
}

/** Los layouts del registro: mapa nombre → layout (misma normalización que las vistas). */
export function layoutsDelRegistro(layouts: EntradaRegistro['layouts'] | Record<string, unknown>): Record<string, LayoutRegistro> {
  const salida: Record<string, LayoutRegistro> = {};
  for (const [nombre, layout] of Object.entries(layouts ?? {})) {
    if (Array.isArray(layout)) salida[nombre] = { tags: layout.filter((t): t is string => typeof t === 'string') };
    else if (layout && typeof layout === 'object') {
      const objeto = layout as LayoutRegistro;
      salida[nombre] = { ...objeto, tags: objeto.tags ?? [] };
    }
  }
  return salida;
}

/** El kit también es un plugin: sus tags salen de su propio CDN. */
const pluginDelKit = (opts: OpcionesCatalogo): CatalogoPlugin => {
  const tags: Record<string, string> = {};
  for (const [tag, ruta] of Object.entries(opts.tagsKit)) tags[tag] = `${opts.cdnKit}${rutaRelativa(ruta)}`;
  return {
    app: 'iswc-base',
    titulo: 'Kit ISWC (núcleo y enrutador)',
    repo: opts.repoKit,
    sha: opts.shaKit,
    prefijo: 'iswc-',
    ruta: 'dist/cdn/',
    cdn: opts.cdnKit,
    manifiesto: `${opts.cdnKit}plugin.json`,
    tags,
    vistas: {},
    layouts: {},
  };
};

/** Un plugin del registro: sus tags con URL, sus vistas, sus layouts y sus rutas. */
const pluginDelRegistro = (entrada: EntradaRegistro, opts: OpcionesCatalogo): CatalogoPlugin => {
  const ruta = entrada.ruta || RUTA_PUBLICADA_POR_DEFECTO;
  const cdn = raizPlugin(entrada.repo, entrada.sha, ruta, opts.cdnBase);
  const tags: Record<string, string> = {};
  for (const [tag, modulo] of Object.entries(entrada.modulos ?? {})) {
    tags[tag] = `${cdn}${rutaRelativa(modulo)}`;
  }
  const vistas: Record<string, CatalogoVista> = {};
  for (const [nombre, vista] of Object.entries(vistasDelRegistro(entrada.vistas))) {
    vistas[nombre] = {
      plugin: entrada.app,
      url: vista.ruta ? urlRepo(entrada.repo, entrada.sha, vista.ruta, opts.cdnBase) : '',
      tags: vista.tags ?? [],
      layout: vista.layout,
      titulo: vista.titulo,
    };
  }
  const layouts: Record<string, CatalogoLayout> = {};
  for (const [nombre, layout] of Object.entries(layoutsDelRegistro(entrada.layouts))) {
    layouts[nombre] = {
      plugin: entrada.app,
      url: layout.ruta ? urlRepo(entrada.repo, entrada.sha, layout.ruta, opts.cdnBase) : undefined,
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
    ruta,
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
export function construirCatalogo(registro: Registro, opts: OpcionesCatalogo): Catalogo {
  const plugins: CatalogoPlugin[] = [pluginDelKit(opts)];
  for (const entrada of registro.plugins ?? []) plugins.push(pluginDelRegistro(entrada, opts));

  const tags: Record<string, CatalogoTag> = {};
  const vistas: Record<string, CatalogoVista> = {};
  const layouts: Record<string, CatalogoLayout> = {};
  const rutas: Record<string, CatalogoRuta> = {};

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
    for (const [ruta, nombreVista] of Object.entries(entrada.rutas ?? {})) {
      if (rutas[ruta]) continue;
      const vista = plugin.vistas[nombreVista];
      if (!vista) continue;
      rutas[ruta] = { plugin: entrada.app, vista: nombreVista, tags: vista.tags ?? [] };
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
    rutas,
  };
}

/**
 * El plugin del catálogo que trae un tag (o `null` si el tag no es de ningún plugin).
 * Un tag lo trae UN solo plugin: si aparece dos veces, el primero gana (el registro es la fuente).
 */
export const pluginDeTag = (catalogo: Catalogo, tag: string): CatalogoPlugin | null => {
  for (const plugin of catalogo.plugins) {
    if (plugin.tags[tag]) return plugin;
  }
  return null;
};

/**
 * Resuelve una ruta pública a la vista que la sirve (o `null` si nadie la sirve).
 * La ruta se normaliza: sin barra inicial y sin barra final (`/panel` y `panel` son la misma).
 */
export const resolverRuta = (catalogo: Catalogo, ruta: string): CatalogoRuta | null => {
  const limpia = `/${ruta.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  return catalogo.rutas[limpia] ?? null;
};

/** La vista que sirve una ruta (o `null`). */
export const vistaDeRuta = (catalogo: Catalogo, ruta: string): CatalogoVista | null => {
  const resolucion = resolverRuta(catalogo, ruta);
  if (!resolucion) return null;
  return catalogo.vistas[`${resolucion.plugin}/${resolucion.vista}`] ?? null;
};
