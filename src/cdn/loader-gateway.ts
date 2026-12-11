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
import type { Catalogo, CatalogoPlugin, CatalogoRuta, CatalogoVista } from './build/catalogo.schemas.js';
import type { GatewayApi, GatewayCtx, OpcionesCarga, OpcionesCatalogo, Resolucion } from './schemas/gateway.schemas.js';
import type { PluginOpts } from './schemas/plugin.schemas.js';

const esObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((t) => typeof t === 'string') : []);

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
export function leerCatalogo(json: unknown): Catalogo {
  const fuente = esObj(json) ? json : {};
  const plugins: CatalogoPlugin[] = [];
  for (const p of Array.isArray(fuente.plugins) ? fuente.plugins : []) {
    if (!esObj(p)) continue;
    const app = texto(p.app);
    const repo = texto(p.repo);
    const sha = texto(p.sha);
    if (!app || !repo || !sha) continue;
    const tags: Record<string, string> = {};
    for (const [tag, url] of esObj(p.tags) ? Object.entries(p.tags) : []) tags[tag] = texto(url);
    const vistas: Record<string, CatalogoVista> = {};
    for (const [nombre, v] of esObj(p.vistas) ? Object.entries(p.vistas) : []) {
      if (!esObj(v)) continue;
      vistas[nombre] = {
        plugin: app,
        url: texto(v.url),
        tags: lista(v.tags),
        layout: texto(v.layout) || undefined,
        titulo: texto(v.titulo) || undefined,
      };
    }
    const layouts: Record<string, { plugin: string; url?: string; tags: string[]; titulo?: string }> = {};
    for (const [nombre, l] of esObj(p.layouts) ? Object.entries(p.layouts) : []) {
      if (!esObj(l)) continue;
      layouts[nombre] = { plugin: app, url: texto(l.url) || undefined, tags: lista(l.tags), titulo: texto(l.titulo) || undefined };
    }
    plugins.push({
      app,
      titulo: texto(p.titulo) || undefined,
      version: texto(p.version) || undefined,
      repo,
      sha,
      prefijo: texto(p.prefijo),
      ruta: texto(p.ruta),
      cdn: texto(p.cdn),
      manifiesto: texto(p.manifiesto),
      tags,
      vistas,
      layouts,
      docs: Array.isArray(p.docs) ? lista(p.docs) : undefined,
    });
  }
  const tags: Catalogo['tags'] = {};
  for (const [tag, t] of esObj(fuente.tags) ? Object.entries(fuente.tags) : []) {
    if (!esObj(t)) continue;
    tags[tag] = { plugin: texto(t.plugin), url: texto(t.url), css: lista(t.css) };
  }
  const vistas: Catalogo['vistas'] = {};
  for (const [clave, v] of esObj(fuente.vistas) ? Object.entries(fuente.vistas) : []) {
    if (!esObj(v)) continue;
    vistas[clave] = {
      plugin: texto(v.plugin),
      url: texto(v.url),
      tags: lista(v.tags),
      layout: texto(v.layout) || undefined,
      titulo: texto(v.titulo) || undefined,
    };
  }
  const layouts: Catalogo['layouts'] = {};
  for (const [clave, l] of esObj(fuente.layouts) ? Object.entries(fuente.layouts) : []) {
    if (!esObj(l)) continue;
    layouts[clave] = { plugin: texto(l.plugin), url: texto(l.url) || undefined, tags: lista(l.tags), titulo: texto(l.titulo) || undefined };
  }
  const rutas: Catalogo['rutas'] = {};
  for (const [ruta, r] of esObj(fuente.rutas) ? Object.entries(fuente.rutas) : []) {
    if (!esObj(r)) continue;
    rutas[ruta] = { plugin: texto(r.plugin), vista: texto(r.vista), tags: lista(r.tags) };
  }
  const kit = esObj(fuente.kit) ? fuente.kit : {};
  return {
    schema: 'iswc-catalogo/v1',
    kit: { repo: texto(kit.repo), sha: texto(kit.sha), cdn: texto(kit.cdn) },
    generado: texto(fuente.generado),
    plugins,
    tags,
    vistas,
    layouts,
    rutas,
  };
}

/** La URL del catálogo: la del consumidor o, por defecto, la raíz del kit. */
export function urlCatalogo(ctx: GatewayCtx, opts: OpcionesCatalogo = {}): string | null {
  if (opts.url) return opts.url;
  const raiz = ctx.raizPrimaria?.() ?? ctx.cdnRoot;
  if (!raiz) return null;
  return ctx.assetHref ? ctx.assetHref(raiz, 'catalogo.json') : `${raiz.replace(/\/?$/, '/')}catalogo.json`;
}

/** El catálogo del ecosistema (se pide una vez por página y se memoriza). */
export function cargarCatalogo(ctx: GatewayCtx, opts: OpcionesCatalogo = {}): Promise<Catalogo> {
  catalogo ??= (async () => {
    const href = urlCatalogo(ctx, opts);
    if (!href) return leerCatalogo({});
    const r = await fetch(href, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`gateway: no se pudo leer el catálogo (${r.status}) en ${href}`);
    return leerCatalogo(await r.json());
  })().catch((e: unknown) => {
    catalogo = null;
    throw e;
  });
  return catalogo;
}

/** Normaliza una ruta: con barra inicial y sin barra final. */
export const normalizarRuta = (ruta: string): string => `/${String(ruta ?? '').replace(/^\/+/, '').replace(/\/+$/, '')}`;

/** La entrada del catálogo que sirve una ruta (o `null` si nadie la sirve). */
export function entradaDeRuta(cat: Catalogo, ruta: string): CatalogoRuta | null {
  return cat.rutas[normalizarRuta(ruta)] ?? null;
}

/** El plugin de una entrada de ruta (o `null`). */
export function pluginDeEntrada(cat: Catalogo, entrada: CatalogoRuta | null): CatalogoPlugin | null {
  if (!entrada) return null;
  return cat.plugins.find((p) => p.app === entrada.plugin) ?? null;
}

/**
 * Resuelve una ruta: qué app la sirve, qué vista abre y qué tags necesita (sin cargar nada).
 * `null` si la ruta no la sirve nadie.
 */
export function resolver(cat: Catalogo, ruta: string): Resolucion | null {
  const entrada = entradaDeRuta(cat, ruta);
  const plugin = pluginDeEntrada(cat, entrada);
  if (!entrada || !plugin) return null;
  const detalle = cat.vistas[`${entrada.plugin}/${entrada.vista}`] ?? {
    plugin: entrada.plugin,
    url: '',
    tags: entrada.tags,
  };
  const tags = [...new Set([...(detalle.tags ?? []), ...(entrada.tags ?? [])])];
  return { ruta: normalizarRuta(ruta), app: entrada.plugin, vista: entrada.vista, plugin, detalle, tags };
}

/** El mapa de rutas del ecosistema: qué app sirve qué ruta. */
export function rutas(cat: Catalogo): { ruta: string; app: string; vista: string }[] {
  return Object.entries(cat.rutas)
    .map(([ruta, r]) => ({ ruta, app: r.plugin, vista: r.vista }))
    .sort((a, b) => a.ruta.localeCompare(b.ruta));
}

/** El plugin del catálogo que trae un tag (o `null`). */
export function pluginDeTag(cat: Catalogo, tag: string): CatalogoPlugin | null {
  const t = String(tag ?? '').trim().toLowerCase();
  if (!t) return null;
  return cat.plugins.find((p) => p.tags[t]) ?? null;
}

/**
 * Carga una ruta: registra el plugin que la sirve (con su repo, su SHA y su prefijo) y carga los tags de la vista.
 * `hosts` sustituye la raíz de CDN de un plugin (pruebas y desarrollo en local).
 */
export async function cargarVista(
  cat: Catalogo,
  api: GatewayApi,
  ctx: GatewayCtx,
  ruta: string,
  opts: OpcionesCarga = {},
): Promise<Resolucion> {
  const resolucion = resolver(cat, ruta);
  if (!resolucion) throw new Error(`gateway: nadie sirve la ruta ${normalizarRuta(ruta)}`);
  const { plugin } = resolucion;
  const host = opts.hosts?.[plugin.app];
  const pedido: PluginOpts = {
    app: plugin.app,
    repo: plugin.repo,
    sha: plugin.sha,
    prefijo: plugin.prefijo,
    ...(plugin.ruta ? { ruta: plugin.ruta } : {}),
    ...(host ? { host } : {}),
  };
  await api.loadPlugin(pedido);
  if (resolucion.tags.length) await api.load(...resolucion.tags);
  return resolucion;
}
