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
import type { EstadoIconos } from '@jeff-aporta/iswc-base/core/schemas.ts';
import type { PluginActivo, PluginCtx, PluginImportar, PluginInfo, PluginLoaderApi, PluginOpts, PluginRegistro } from './schemas.ts';
import { esUrlInmutable } from './build/asset-url.js';

const RUTA_DEFECTO = 'dist/cdn/';

const activos = new Map<string, PluginActivo>();

/** El REGISTRO de plugins del ecosistema, una vez por página (`plugins.json` en la raíz del CDN del kit). */
let registro: Promise<PluginRegistro[]> | null = null;

const SHA40 = /^[0-9a-f]{40}$/;
/** Carpeta de iconos declarada por el plugin: relativa a la raíz del repo, sin `..` ni barra inicial. */
const ICONS_FOLDER_RE = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*\/?$/i;

/**
 * Lee el registro del kit (`{ plugins: [...] }`): solo se queda lo que cumple el contrato (app, repo, SHA de 40 hex,
 * prefijo y al menos un tag). Una entrada rota no tumba la página: se descarta.
 */
export function leerRegistro(json: unknown): PluginRegistro[] {
  const crudo = Array.isArray(json)
    ? json
    : Array.isArray((json as { plugins?: unknown } | null)?.plugins)
    ? (json as { plugins: unknown[] }).plugins
    : [];
  const out: PluginRegistro[] = [];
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
export function pluginDeTag(registro: readonly PluginRegistro[], tag: string): PluginRegistro | null {
  const t = String(tag ?? '').trim().toLowerCase();
  if (!t) return null;
  return registro.find((p) => p.tags.includes(t)) ?? null;
}

const conBarra = (u: string): string => (u.endsWith('/') ? u : `${u}/`);
const esObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Valida y normaliza la petición; lanza `TypeError` con el campo que falla. */
export function validarOpts(entrada: unknown): PluginOpts {
  if (!esObj(entrada)) throw new TypeError('loadPlugin: falta { app, repo, sha, prefijo }');
  const { app, repo, sha, prefijo, tags, registra, ruta, host, iconos } = entrada;
  if (typeof app !== 'string' || !/^[a-z][a-z0-9-]*$/.test(app)) throw new TypeError(`loadPlugin: app inválida (${String(app)}): minúsculas, dígitos y guiones`);
  // Servido por el API de la app (capa `loader-plugin-externo`): la dirección hace de repo y no hay SHA.
  const porApi = !!host && repo === host && sha === '';
  if (typeof repo !== 'string' || (!porApi && !/^[\w.-]+\/[\w.-]+$/.test(repo))) throw new TypeError(`loadPlugin(${app}): repo debe ser dueño/repo`);
  if (typeof sha !== 'string' || (!porApi && !/^[0-9a-f]{40}$/i.test(sha))) throw new TypeError(`loadPlugin(${app}): sha debe ser un commit de 40 hex (nunca main, rama ni SHA corto)`);
  if (typeof prefijo !== 'string' || !/^[a-z][a-z0-9]*-$/.test(prefijo)) throw new TypeError(`loadPlugin(${app}): prefijo con guion final (crm-, iswd-)`);
  if (prefijo === 'iswc-') throw new TypeError(`loadPlugin(${app}): iswc- es del kit; el plugin necesita su propio prefijo`);
  if (registra !== undefined && (!Array.isArray(registra) || !registra.length || registra.some((t) => typeof t !== 'string' || !t))) {
    throw new TypeError(`loadPlugin(${app}): registra debe ser una lista de tags no vacíos (los tags que registra el plugin)`);
  }
  if (tags !== undefined && (!Array.isArray(tags) || tags.some((t) => typeof t !== 'string' || (!t.startsWith(prefijo) && !(registra ?? []).includes(t))))) {
    throw new TypeError(`loadPlugin(${app}): tags debe ser una lista de tags que empiecen por ${prefijo} (o los declarados en registra)`);
  }
  if (ruta !== undefined && typeof ruta !== 'string') throw new TypeError(`loadPlugin(${app}): ruta debe ser texto`);
  if (host !== undefined && (typeof host !== 'string' || !/^https?:\/\//i.test(host))) throw new TypeError(`loadPlugin(${app}): host debe ser una URL http(s)`);
  if (iconos !== undefined && (typeof iconos !== 'string' || !ICONS_FOLDER_RE.test(iconos))) throw new TypeError(`loadPlugin(${app}): iconos debe ser una carpeta relativa a la raíz del repo (p. ej. src/assets/iconify/)`);
  return { app, repo, sha: sha.toLowerCase(), prefijo, ...(tags ? { tags: [...tags] as string[] } : {}), ...(registra ? { registra: [...registra] as string[] } : {}), ...(ruta ? { ruta } : {}), ...(host ? { host } : {}), ...(iconos ? { iconos } : {}) };
}

/** Raíces candidatas (con barra final), en orden de fallback. Con `host` solo esa. */
export function raicesDe(o: PluginOpts): string[] {
  const ruta = (o.ruta ?? RUTA_DEFECTO).replace(/^\/+/, '');
  if (o.host) return [conBarra(o.host)];
  return [
    `https://cdn.jsdelivr.net/gh/${o.repo}@${o.sha}/${conBarra(ruta)}`,
    `https://raw.githack.com/${o.repo}/${o.sha}/${conBarra(ruta)}`,
  ];
}

/** Entrada de import map del plugin: `@<app>/` → su raíz publicada. */
export function aliasDe(o: Pick<PluginOpts, 'app' | 'repo' | 'sha' | 'ruta'>): Record<string, string> {
  return { [`@${o.app}/`]: raicesDe({ ...o, prefijo: 'x-' })[0]! };
}


/** Nombre estable del loader de una app: `iswd-` → `iswdLoader.min.mjs`. */
export function loaderDe(prefijo: string): string {
  return `${prefijo.slice(0, -1)}Loader.min.mjs`;
}

/** Importa el loader de la app (una raíz tras otra); devuelve la raíz que respondió. */
async function importarLoader(ctx: PluginCtx, o: PluginOpts, importar: PluginImportar): Promise<string> {
  let ultimo: unknown = null;
  for (const raiz of raicesDe(o)) {
    try {
      await importar(o.host ? ctx.routeHref(new URL(loaderDe(o.prefijo), raiz).href) : new URL(loaderDe(o.prefijo), raiz).href);
      return raiz;
    } catch (e) {
      ultimo = e;
    }
  }
  throw new Error(`loadPlugin(${o.app}): no se pudo importar ${loaderDe(o.prefijo)} de ${o.repo}@${o.sha.slice(0, 8)}: ${ultimo instanceof Error ? ultimo.message : String(ultimo)}`);
}

/**
 * Publica la base de iconos del plugin: la DECLARADA por su manifiesto (`iconos`, relativa a la raíz del repo,
 * p. ej. `src/assets/iconify/`). Sin declaración el plugin NO publica iconos y el núcleo no pide nada a esa
 * carpeta: ni el índice ni un SVG (cero 404). Con declaración, el índice `<base>icons.json` se lee una vez y solo
 * se piden los íconos que lista.
 */
export function publicarBaseDeIconos(raiz: string, carpeta: string | undefined, leer: (base: string) => Promise<string[] | null> = leerIndiceDeIconos): void {
  if (!carpeta) return;
  const g = globalThis as { iswcIconBases?: string[]; __iswcIcons?: EstadoIconos };
  const lista = g.iswcIconBases ??= [];
  try {
    const base = new URL(`../../${carpeta}`, raiz).href;
    if (!lista.includes(base)) lista.push(base);
    ((g.__iswcIcons ??= { svg: new Map(), enVuelo: new Map(), avisados: new Set() } as EstadoIconos).indices ??= {})[base] ??= leer(base);
  } catch { /* raíz rara: se ignora */ }
}

/** Lector por defecto del índice `<base>icons.json` (solo en un navegador; fuera de él no hay consola que ensuciar). Nunca lanza. */
function leerIndiceDeIconos(base: string): Promise<string[] | null> {
  if (typeof document === 'undefined' || typeof fetch !== 'function') return Promise.resolve(null);
  return fetch(`${base}icons.json`).then((r) => (r.ok ? r.json() : null)).then((j: unknown) => (Array.isArray(j) ? j as string[] : null)).catch(() => null);
}

/**
 * `loadPlugin`: lo que llama el núcleo. `plugins` es la lista viva del núcleo (la usa `getPlugins()` y el autoloader).
 * `importar` solo se inyecta en pruebas.
 */
export function cargarPlugin(api: PluginLoaderApi, ctx: PluginCtx, plugins: PluginInfo[], entrada: unknown, importar: PluginImportar = (u) => import(/* @vite-ignore */ u), leerIndice: (base: string) => Promise<string[] | null> = leerIndiceDeIconos): Promise<PluginInfo> {
  const o = validarOpts(entrada);
  const previo = activos.get(o.app);
  if (previo) {
    const p = previo.opts;
    if (p.repo !== o.repo || p.sha !== o.sha || p.prefijo !== o.prefijo) {
      return Promise.reject(new Error(`loadPlugin(${o.app}): ya está cargado ${p.repo}@${p.sha.slice(0, 8)} (${p.prefijo}); una página usa una sola versión por app, se pidió ${o.repo}@${o.sha.slice(0, 8)} (${o.prefijo})`));
    }
    return previo.promesa.then((info) => pedirTags(api, o, info));
  }
  const ajeno = [...activos.values()].find((a) => a.opts.prefijo === o.prefijo);
  if (ajeno) return Promise.reject(new Error(`loadPlugin(${o.app}): el prefijo ${o.prefijo} ya es de la app ${ajeno.opts.app}`));
  const promesa = (async (): Promise<PluginInfo> => {
    // Lo que había en el registro ANTES de importar el loader: lo que registre ahora es del plugin.
    const antes = api.getAppComponents();
    const raiz = await importarLoader(ctx, o, importar);
    const registrados = api.getAppComponents();
    // Los tags del plugin: los que empiezan por su prefijo, los que declara (`registra`: los del ecosistema, `iswc-*`)
    // y los que su loader acaba de registrar (un plugin puede publicar tags `iswc-*` con prefijo propio: `iswu-`).
    const porPrefijo = Object.keys(registrados).filter((t) => t.startsWith(o.prefijo));
    const declarados = (o.registra ?? []).filter((t) => t in registrados);
    const nuevos = Object.keys(registrados).filter((t) => !(t in antes));
    const sinRegistrar = (o.registra ?? []).filter((t) => !(t in registrados));
    if (sinRegistrar.length) throw new Error(`loadPlugin(${o.app}): ${loaderDe(o.prefijo)} no registró ${sinRegistrar.join(', ')} (los declara el registro del kit)`);
    const tags = [...new Set([...porPrefijo, ...declarados, ...nuevos])].sort();
    if (!tags.length) throw new Error(`loadPlugin(${o.app}): ${loaderDe(o.prefijo)} no registró ningún tag ${o.prefijo}*`);
    const info: PluginInfo = { app: o.app, repo: o.repo, sha: o.sha, prefijo: o.prefijo, raiz, tags, alias: { [`@${o.app}/`]: raiz } };
    plugins.push(info);
    publicarBaseDeIconos(raiz, o.iconos, leerIndice);
    return info;
  })();
  activos.set(o.app, { opts: o, promesa });
  // Si falla, la app queda libre para reintentar.
  promesa.catch(() => activos.delete(o.app));
  return promesa.then((info) => pedirTags(api, o, info));
}

async function pedirTags(api: PluginLoaderApi, o: PluginOpts, info: PluginInfo): Promise<PluginInfo> {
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
async function registroDelKit(ctx: PluginCtx): Promise<PluginRegistro[]> {
  registro ??= (async () => {
    const raiz = ctx.raizPrimaria?.() ?? ctx.cdnRoot;
    if (!raiz) return [] as PluginRegistro[];
    const href = ctx.assetHref ? ctx.assetHref(raiz, 'plugins.json') : `${raiz.replace(/\/?$/, '/')}plugins.json`;
    const r = await fetch(href, { cache: esUrlInmutable(href) ? 'force-cache' : 'no-cache' });
    if (!r.ok) return [] as PluginRegistro[];
    return leerRegistro(await r.json());
  })().catch(() => [] as PluginRegistro[]);
  return registro;
}

/**
 * Carga el plugin del ecosistema que trae un tag (lo dice el registro del kit) y lo deja registrado: a partir de
 * ahí, `load(tag)`/`ensure(tag)` lo tratan como cualquier otro. `null` si el tag no es de ningún plugin del registro.
 */
export function cargarPluginDeTag(ctx: PluginCtx, api: PluginLoaderApi, plugins: PluginInfo[], tag: string, importar?: PluginImportar): Promise<PluginInfo | null> {
  return registroDelKit(ctx).then(async (reg) => {
    const p = pluginDeTag(reg, tag);
    if (!p) return null;
    return await cargarPlugin(api, ctx, plugins, { app: p.app, repo: p.repo, sha: p.sha, prefijo: p.prefijo, registra: p.tags }, importar);
  });
}
