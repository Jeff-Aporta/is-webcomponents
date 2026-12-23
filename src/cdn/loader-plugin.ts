// @contexto INDICE.md · src/cdn/loader.md
/**
 * loader-plugin — capa 2 del loader: el ENRUTADOR de plugins (`iswcLoader.loadPlugin`).
 *
 * Cada app es dueña de SU loader (`dist/cdn/<prefijo>Loader.min.mjs`, generado con el mismo sistema de optimizaciones del
 * kit: chunks, .min.mjs, hashes, `?v=`, espejos). `loadPlugin` solo enruta: dado repo + SHA + prefijo, importa ESE loader en
 * el SHA pedido y le delega el registro de sus tags. El kit no conoce rutas, manifiestos ni archivos de la app, y las
 * versiones de la app no dependen del kit. Pasos:
 *
 *   1. valida la petición (`app`, `repo`, `sha` de 40 hex, `prefijo` con guion final, distinto de `iswc-`);
 *   2. importa `<prefijo sin guion>Loader.min.mjs` desde `gh/<repo>@<sha>/dist/cdn/` (jsDelivr → githack, o `host` en
 *      desarrollo); el loader de la app se registra solo (`iswcLoader.registerApp`) con sus propias rutas;
 *   3. lee de `getAppComponents()` los tags que quedaron con el prefijo y guarda el prefijo para el autoloader
 *      (`observar()` pide los tags `<prefijo>*` al verlos);
 *   4. si hay `tags`, los carga de inmediato.
 *
 * Sin ciclo con el núcleo: recibe el loader (`api`), el contexto (`ctx`) y la lista viva de plugins por argumento.
 * Una página usa UNA versión por app: repetir la misma petición devuelve la misma promesa; otro SHA para la misma app
 * (o un prefijo ya tomado por otra) falla con un mensaje claro.
 */
import type { PluginActive, PluginCtx, PluginImport, PluginInfo, PluginLoaderApi, PluginOpts, PluginRegistry } from './schemas.ts';
import { esUrlInmutable } from './build/asset-url.js';

const ROUTE_DEFECTO = 'dist/cdn/';

const activos = new Map<string, PluginActive>();

/** El REGISTRO de plugins del ecosistema, una vez por página (`plugins.json` en la raíz del CDN del kit). */
let registro: Promise<PluginRegistry[]> | null = null;

const SHA40 = /^[0-9a-f]{40}$/;

/**
 * Lee el registro del kit (`{ plugins: [...] }`): solo se queda lo que cumple el contrato (app, repo, SHA de 40 hex,
 * prefijo y al menos un tag). Una entrada rota no tumba la página: se descarta.
 */
export function readRegistry(json: unknown): PluginRegistry[] {
  const crudo = Array.isArray(json)
    ? json
    : Array.isArray((json as { plugins?: unknown } | null)?.plugins)
    ? (json as { plugins: unknown[] }).plugins
    : [];
  const out: PluginRegistry[] = [];
  for (const item of crudo) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    const app = String(p.app ?? '');
    const repo = String(p.repo ?? '');
    const sha = String(p.sha ?? '').toLowerCase();
    const prefijo = String(p.prefijo ?? '');
    const tags = Array.isArray(p.tags) ? [...new Set(p.tags.filter((t): t is string => typeof t === 'string' && !!t))] : [];
    if (!/^[a-z][a-z0-9-]*$/.test(app)) continue;
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) continue;
    if (!SHA40.test(sha)) continue;
    if (!/^[a-z][a-z0-9]*-$/.test(prefijo)) continue;
    if (!tags.length) continue;
    out.push({ app, repo, sha, prefijo, tags });
  }
  return out;
}

/** El plugin del registro que trae un tag (o `null` si el tag no es de ningún plugin). */
export function pluginOfTag(registro: readonly PluginRegistry[], tag: string): PluginRegistry | null {
  const t = String(tag ?? '').trim().toLowerCase();
  if (!t) return null;
  return registro.find((p) => p.tags.includes(t)) ?? null;
}

const withBar = (u: string): string => (u.endsWith('/') ? u : `${u}/`);
const esObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Valida y normaliza la petición; lanza `TypeError` con el campo que falla. */
export function validateOpts(entrada: unknown): PluginOpts {
  if (!esObj(entrada)) throw new TypeError('loadPlugin: falta { app, repo, sha, prefijo }');
  const { app, repo, sha, prefijo, tags, registra, route, host } = entrada;
  if (typeof app !== 'string' || !/^[a-z][a-z0-9-]*$/.test(app)) throw new TypeError(`loadPlugin: app inválida (${String(app)}): minúsculas, dígitos y guiones`);
  if (typeof repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new TypeError(`loadPlugin(${app}): repo debe ser dueño/repo`);
  if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/i.test(sha)) throw new TypeError(`loadPlugin(${app}): sha debe ser un commit de 40 hex (nunca main, rama ni SHA corto)`);
  if (typeof prefijo !== 'string' || !/^[a-z][a-z0-9]*-$/.test(prefijo)) throw new TypeError(`loadPlugin(${app}): prefijo con guion final (crm-, iswd-)`);
  if (prefijo === 'iswc-') throw new TypeError(`loadPlugin(${app}): iswc- es del kit; el plugin necesita su propio prefijo`);
  if (registra !== undefined && (!Array.isArray(registra) || !registra.length || registra.some((t) => typeof t !== 'string' || !t))) {
    throw new TypeError(`loadPlugin(${app}): registra debe ser una lista de tags no vacíos (los tags que registra el plugin)`);
  }
  if (tags !== undefined && (!Array.isArray(tags) || tags.some((t) => typeof t !== 'string' || (!t.startsWith(prefijo) && !(registra ?? []).includes(t))))) {
    throw new TypeError(`loadPlugin(${app}): tags debe ser una lista de tags que empiecen por ${prefijo} (o los declarados en registra)`);
  }
  if (route !== undefined && typeof route !== 'string') throw new TypeError(`loadPlugin(${app}): ruta debe ser texto`);
  if (host !== undefined && (typeof host !== 'string' || !/^https?:\/\//i.test(host))) throw new TypeError(`loadPlugin(${app}): host debe ser una URL http(s)`);
  return { app, repo, sha: sha.toLowerCase(), prefijo, ...(tags ? { tags: [...tags] as string[] } : {}), ...(registra ? { registra: [...registra] as string[] } : {}), ...(route ? { route } : {}), ...(host ? { host } : {}) };
}

/** Raíces candidatas (con barra final), en orden de fallback. Con `host` solo esa. */
export function raicesOf(o: PluginOpts): string[] {
  const route = (o.route ?? ROUTE_DEFECTO).replace(/^\/+/, '');
  if (o.host) return [withBar(o.host)];
  return [
    `https://cdn.jsdelivr.net/gh/${o.repo}@${o.sha}/${withBar(route)}`,
    `https://raw.githack.com/${o.repo}/${o.sha}/${withBar(route)}`,
  ];
}

/** Entrada de import map del plugin: `@<app>/` → su raíz publicada. */
export function aliasOf(o: Pick<PluginOpts, 'app' | 'repo' | 'sha' | 'route'>): Record<string, string> {
  return { [`@${o.app}/`]: raicesOf({ ...o, prefijo: 'x-' })[0]! };
}


/** Nombre estable del loader de una app: `iswd-` → `iswdLoader.min.mjs`. */
export function loaderOf(prefijo: string): string {
  return `${prefijo.slice(0, -1)}Loader.min.mjs`;
}

/** Importa el loader de la app (una raíz tras otra); devuelve la raíz que respondió. */
async function importarLoader(ctx: PluginCtx, o: PluginOpts, importar: PluginImport): Promise<string> {
  let ultimo: unknown = null;
  for (const raiz of raicesOf(o)) {
    try {
      await importar(o.host ? ctx.routeHref(new URL(loaderOf(o.prefijo), raiz).href) : new URL(loaderOf(o.prefijo), raiz).href);
      return raiz;
    } catch (e) {
      ultimo = e;
    }
  }
  throw new Error(`loadPlugin(${o.app}): no se pudo importar ${loaderOf(o.prefijo)} de ${o.repo}@${o.sha.slice(0, 8)}: ${ultimo instanceof Error ? ultimo.message : String(ultimo)}`);
}

/**
 * `loadPlugin`: lo que llama el núcleo. `plugins` es la lista viva del núcleo (la usa `getPlugins()` y el autoloader).
 * `importar` solo se inyecta en pruebas.
 */
export function loadExternalPlugin(api: PluginLoaderApi, ctx: PluginCtx, plugins: PluginInfo[], entrada: unknown, importar: PluginImport = (u) => import(/* @vite-ignore */ u)): Promise<PluginInfo> {
  const o = validateOpts(entrada);
  const previo = activos.get(o.app);
  if (previo) {
    const p = previo.opts;
    if (p.repo !== o.repo || p.sha !== o.sha || p.prefijo !== o.prefijo) {
      return Promise.reject(new Error(`loadPlugin(${o.app}): ya está cargado ${p.repo}@${p.sha.slice(0, 8)} (${p.prefijo}); una página usa una sola versión por app, se pidió ${o.repo}@${o.sha.slice(0, 8)} (${o.prefijo})`));
    }
    return previo.promesa.then((info) => requestTags(api, o, info));
  }
  const ajeno = [...activos.values()].find((a) => a.opts.prefijo === o.prefijo);
  if (ajeno) return Promise.reject(new Error(`loadPlugin(${o.app}): el prefijo ${o.prefijo} ya es de la app ${ajeno.opts.app}`));
  const promesa = (async (): Promise<PluginInfo> => {
    const raiz = await importarLoader(ctx, o, importar);
    const registrados = api.getAppComponents();
    // Los tags del plugin: los que empiezan por su prefijo y los que declara (`registra`: los del ecosistema, `iswc-*`).
    const porPrefijo = Object.keys(registrados).filter((t) => t.startsWith(o.prefijo));
    const declarados = (o.registra ?? []).filter((t) => t in registrados);
    const sinRegister = (o.registra ?? []).filter((t) => !(t in registrados));
    if (sinRegister.length) throw new Error(`loadPlugin(${o.app}): ${loaderOf(o.prefijo)} no registró ${sinRegister.join(', ')} (los declara el registro del kit)`);
    const tags = [...new Set([...porPrefijo, ...declarados])].sort();
    if (!tags.length) throw new Error(`loadPlugin(${o.app}): ${loaderOf(o.prefijo)} no registró ningún tag ${o.prefijo}*`);
    const info: PluginInfo = { app: o.app, repo: o.repo, sha: o.sha, prefijo: o.prefijo, raiz, tags, alias: { [`@${o.app}/`]: raiz } };
    plugins.push(info);
    return info;
  })();
  activos.set(o.app, { opts: o, promesa });
  // Si falla, la app queda libre para reintentar.
  promesa.catch(() => activos.delete(o.app));
  return promesa.then((info) => requestTags(api, o, info));
}

async function requestTags(api: PluginLoaderApi, o: PluginOpts, info: PluginInfo): Promise<PluginInfo> {
  const faltan = (o.tags ?? []).filter((t) => !info.tags.includes(t));
  if (faltan.length) throw new Error(`loadPlugin(${o.app}): el plugin no trae ${faltan.join(', ')}`);
  if (o.tags?.length) await api.load(...o.tags);
  return info;
}

/** Solo pruebas: olvida los plugins activos (y el registro del kit). */
export function reiniciarPlugins(plugins?: PluginInfo[]): void {
  activos.clear();
  registro = null;
  if (plugins) plugins.length = 0;
}

// ── El REGISTRO del kit: qué plugin trae cada tag ─────────────────────────────────────────────

/**
 * El registro del kit (`plugins.json` en la raíz de su CDN): qué plugin trae cada tag (repo, SHA y prefijo).
 * Se pide UNA vez por página y solo cuando al loader le piden un tag que no está en su catálogo: el núcleo no
 * conoce ningún plugin, pero el registro sí dice de qué repo y SHA sale cada tag.
 */
async function registryDelKit(ctx: PluginCtx): Promise<PluginRegistry[]> {
  registro ??= (async () => {
    const raiz = ctx.raizPrimaria?.() ?? ctx.cdnRoot;
    if (!raiz) return [] as PluginRegistry[];
    const href = ctx.assetHref ? ctx.assetHref(raiz, 'plugins.json') : `${raiz.replace(/\/?$/, '/')}plugins.json`;
    const r = await fetch(href, { cache: esUrlInmutable(href) ? 'force-cache' : 'no-cache' });
    if (!r.ok) return [] as PluginRegistry[];
    return readRegistry(await r.json());
  })().catch(() => [] as PluginRegistry[]);
  return registro;
}

/**
 * Carga el plugin del ecosistema que trae un tag (lo dice el registro del kit) y lo deja registrado: a partir de
 * ahí, `load(tag)`/`ensure(tag)` lo tratan como cualquier otro. `null` si el tag no es de ningún plugin del registro.
 */
export function loadPluginOfTag(ctx: PluginCtx, api: PluginLoaderApi, plugins: PluginInfo[], tag: string, importar?: PluginImport): Promise<PluginInfo | null> {
  return registryDelKit(ctx).then(async (reg) => {
    const p = pluginOfTag(reg, tag);
    if (!p) return null;
    return await loadExternalPlugin(api, ctx, plugins, { app: p.app, repo: p.repo, sha: p.sha, prefijo: p.prefijo, registra: p.tags }, importar);
  });
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `readRegistry` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const leerRegistro = readRegistry;

/**
 * @deprecated Renombrado a `pluginOfTag` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const pluginDeTag = pluginOfTag;

/**
 * @deprecated Renombrado a `validateOpts` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const validarOpts = validateOpts;

/**
 * @deprecated Renombrado a `raicesOf` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const raicesDe = raicesOf;

/**
 * @deprecated Renombrado a `aliasOf` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const aliasDe = aliasOf;

/**
 * @deprecated Renombrado a `loaderOf` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const loaderDe = loaderOf;

/**
 * @deprecated Renombrado a `loadExternalPlugin` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarPlugin = loadExternalPlugin;

/**
 * @deprecated Renombrado a `loadPluginOfTag` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarPluginDeTag = loadPluginOfTag;
