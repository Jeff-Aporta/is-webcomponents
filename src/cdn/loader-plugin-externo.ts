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
 *   paletas      <raíz>/palettes.json                          (un solo archivo; se registran en el `<iswc-palette-selector>`)
 *   herramientas <raíz>/<ruta declarada>                       (módulos ESM; `info.herramientas[nombre]`)
 *
 * La carpeta publicada es `dist/cdn/`; un monorepo la declara con `ruta` (`front-crm/dist/cdn/`).
 *
 * O por DIRECCIÓN DE API (`{ api: '/api/cdn/' }`, en lugar de usuario + repo + SHA): los mismos archivos bajo esa
 * dirección. Su contenido cambia, así que se revalida por ETag (`no-cache`), nunca `force-cache`.
 *
 * Pasos: valida la petición (Zod, SHA de 40 hex), baja y valida el manifiesto (`iswc-plugin/v1`, mensaje con los campos que
 * fallan) y carga solo lo que pide `tipo` (`componentes` | `herramientas` | `todo` (las paletas las pide la clave `paletas`)). Caché por SHA: el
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
import { fijarPaletaDefecto, PALETAS_KIT, registrarPaletas } from '@jeff-aporta/iswc-base/styles/palette-registry.js';
import type { PaletaExterna } from '@jeff-aporta/iswc-base/styles/schemas.ts';
import { ArchivoPaletasSchema, ManifiestoExternoSchema, PeticionApiSchema, PeticionExternaSchema, type ArchivoPaletas, type DeclarativosResultado, type EntradaCache, type EntradaDeclarativa, type ManifiestoExterno, type PeticionExterna, type PluginExternoDeps, type PluginExternoInfo, type PluginInfo } from './schemas.ts';
import { esUrlInmutable } from './build/asset-url.js';

const RUTA_FIJA = 'dist/cdn/';
/** Las paletas de un plugin: UN archivo, siempre en la misma ruta (junto a `plugin.json`), como los componentes. */
export const ARCHIVO_PALETAS = 'palettes.json';
const KIT = PALETAS_KIT;
/** Caché por `usuario/repo@sha` (en minúsculas: GitHub no distingue). */
const cache = new Map<string, EntradaCache>();

const conBarra = (u: string): string => (u.endsWith('/') ? u : `${u}/`);

/** Resumen legible de los problemas de Zod: `ruta: mensaje; …`. */
function problemas(e: z.ZodError): string {
  return e.issues.map((i) => `${i.path.length ? i.path.join('.') : '(raíz)'}: ${i.message}`).join('; ');
}

function parsear<T extends z.ZodType>(esquema: T, valor: unknown, contexto: string): z.infer<T> {
  const r = esquema.safeParse(valor);
  if (!r.success) throw new TypeError(`${contexto}: ${problemas(r.error)}`);
  return r.data;
}

/** Lo que no convive con `api`: fija otro origen. */
const EXCLUYE_API = ['usuario', 'repo', 'sha', 'host', 'ruta'] as const;

/**
 * Dirección absoluta del API, con barra final. Relativa: la de la página. Absoluta: solo `https`, o `http` en localhost
 * (los componentes son código: no se importan por un canal que cualquiera en la red puede cambiar).
 */
export function direccionDeApi(api: string): string {
  const absoluta = /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(api.trim());
  let u: URL;
  try { u = new URL(api, globalThis.document?.baseURI ?? globalThis.location?.href); } catch { throw new TypeError(`cargarPlugin: api: dirección inválida (${api})`); }
  const local = u.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
  if (absoluta && u.protocol !== 'https:' && !local) throw new TypeError(`cargarPlugin: api: solo https (o http en localhost), no ${api}`);
  return conBarra(u.origin + u.pathname);
}

/** Valida la petición; lanza `TypeError` con el campo que falla. */
export function validarPeticion(entrada: unknown): PeticionExterna {
  if (entrada && typeof entrada === 'object' && 'api' in entrada) {
    const sobran = EXCLUYE_API.filter((k) => k in entrada);
    if (sobran.length) throw new TypeError(`cargarPlugin: api no se mezcla con ${sobran.join(', ')}`);
    const p = parsear(PeticionApiSchema, entrada, 'cargarPlugin');
    const api = direccionDeApi(p.api);
    return { ...p, api, usuario: '', repo: api, host: api, sha: '' };
  }
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new TypeError('cargarPlugin: falta { usuario, repo, sha } o { api }');
  const p = parsear(PeticionExternaSchema, entrada, 'cargarPlugin');
  return { ...p, sha: p.sha.toLowerCase() };
}

/** Raíces candidatas de `dist/cdn/` (con barra final), en orden de fallback. Con `host` solo esa. */
export function raicesExternas(p: Pick<PeticionExterna, 'usuario' | 'repo' | 'sha' | 'host' | 'ruta'>): string[] {
  if (p.host) return [conBarra(p.host)];
  const ruta = conBarra((p.ruta ?? RUTA_FIJA).replace(/^\/+/, ''));
  return [
    `https://cdn.jsdelivr.net/gh/${p.usuario}/${p.repo}@${p.sha}/${ruta}`,
    `https://raw.githack.com/${p.usuario}/${p.repo}/${p.sha}/${ruta}`,
  ];
}

/** `usuario/repo` del plugin; con `api`, su dirección. */
const repoDe = (p: PeticionExterna): string => p.api ?? `${p.usuario}/${p.repo}`;
/** Cómo se nombra el plugin en los mensajes. */
const quienEs = (p: PeticionExterna): string => p.api ?? `${repoDe(p)}@${p.sha.slice(0, 8)}`;

const defectoFetch = async (url: string): Promise<unknown> => {
  // Un SHA de 40 hex es inmutable (`Cache-Control: immutable`): cache-first, nunca revalidar. Un origen mutable
  // (un API, Pages, localhost) se revalida siempre con su ETag: sin cambios cuesta un 304.
  const r = await fetch(url, { cache: esUrlInmutable(url) ? 'force-cache' : 'no-cache' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

/** URL absoluta de una ruta del manifiesto (relativa a la raíz publicada del plugin). */
const urlDe = (raiz: string, ruta: string): string => new URL(ruta, raiz).href;

/**
 * Precarga del cierre del plugin: las entradas y los chunks de los tags que pide el consumidor salen en paralelo con la
 * importación de su loader, no después. Sin esto, la cascada es manifiesto → loader → entrada → chunk (cuatro niveles
 * de red); con esto, el chunk ya está en vuelo cuando llega la entrada. Es el contrato de rendimiento
 * (src/cdn/loader.md).
 *
 * SOLO se precarga lo pedido: precargar las entradas de TODOS los tags del manifiesto (181 en el ui-kit) es lo que
 * convierte una página en 300+ peticiones. Los chunks de un tag son los que ese tag importa, así que viajan con su
 * entrada; los tags que nadie pide no se traen (su loader los carga cuando se piden).
 */
function precargarCierre(m: ManifiestoExterno, raiz: string, deps: PluginExternoDeps, tags?: readonly string[]): void {
  const precargar = deps.precargar;
  if (!precargar) return;
  const rutas = new Set<string>();
  for (const tag of tags ?? []) {
    const entrada = m.tags[tag];
    const href = typeof entrada === 'string' ? entrada : entrada?.href;
    if (href) rutas.add(href);
    for (const r of m.deps?.[tag] ?? []) rutas.add(r);
  }
  for (const h of m.herramientas ?? []) rutas.add(h.ruta);
  for (const r of [...rutas].sort()) precargar(urlDe(raiz, r));
}

/** Cierre del plugin en URLs absolutas, para `configure({ deps })`: el loader precarga entrada + chunks de una vez. */
function cierreAbsoluto(m: ManifiestoExterno, raiz: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [tag, lista] of Object.entries(m.deps ?? {})) out[tag] = lista.map((r) => urlDe(raiz, r));
  return out;
}

async function bajarManifiesto(p: PeticionExterna, d: PluginExternoDeps): Promise<{ manifiesto: ManifiestoExterno; raiz: string }> {
  const quien = quienEs(p);
  const pedir = d.fetchJson ?? defectoFetch;
  const ruta = conBarra((p.ruta ?? RUTA_FIJA).replace(/^\/+/, ''));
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
    if (!p.api && manifiesto.repo && manifiesto.repo.toLowerCase() !== `${p.usuario}/${p.repo}`.toLowerCase()) {
      throw new Error(`cargarPlugin(${quien}): plugin.json declara el repo ${manifiesto.repo}, no ${p.usuario}/${p.repo}`);
    }
    return { manifiesto, raiz };
  }
  if (p.api) throw new Error(`cargarPlugin(${quien}): no se pudo bajar plugin.json (${ultimo || 'sin respuesta'}); comprueba que el API responde`);
  throw new Error(`cargarPlugin(${quien}): no se pudo bajar ${ruta}plugin.json (${ultimo || 'sin respuesta'}); comprueba usuario, repo, SHA y que el repo sea público`);
}

/** Paleta del archivo → paleta del registro (el grupo por defecto es el título de la app). */
function normalizarPaleta(p: ArchivoPaletas[number], grupo: string): PaletaExterna {
  return {
    value: p.value, label: p.label ?? p.value, family: p.family ?? grupo, origin: p.origin ?? '', mood: p.mood ?? '',
    h: p.h, s: p.s, b: p.b,
    ...(p.contrastH !== undefined ? { contrastH: p.contrastH } : {}), ...(p.contrastS ? { contrastS: p.contrastS } : {}),
    ...(p.contrastL ? { contrastL: p.contrastL } : {}), ...(p.tint !== undefined ? { tint: p.tint } : {}),
    ...(p.fontTint !== undefined ? { fontTint: p.fontTint } : {}), ...(p.brightness ? { brightness: p.brightness } : {}),
    ...(p.init ? { init: p.init } : {}), ...(p.variante ? { variante: p.variante } : {}),
  };
}

function info(p: PeticionExterna, e: { manifiesto: ManifiestoExterno; raiz: string }, parte: { componentes: PluginInfo | null | undefined; paletas: string[] | undefined; herramientas: Record<string, unknown> | undefined }): PluginExternoInfo {
  return {
    ...(p.api ? { api: p.api } : {}), usuario: p.usuario, repo: p.repo, sha: p.sha, nombre: e.manifiesto.app, version: e.manifiesto.version ?? null, prefijo: e.manifiesto.prefijo, raiz: e.raiz,
    cargado: { componentes: !!parte.componentes, paletas: !!parte.paletas, herramientas: !!parte.herramientas },
    tags: parte.componentes?.tags ?? [], paletas: parte.paletas ?? [], herramientas: parte.herramientas ?? {}, manifiesto: e.manifiesto,
  };
}

/**
 * `cargarPlugin`: lo que llama el núcleo. `deps.loadPlugin` importa el loader de componentes; `fetchJson` e `importar`
 * solo se inyectan en pruebas.
 */
export async function cargarPluginExterno(entrada: unknown, deps: PluginExternoDeps): Promise<PluginExternoInfo> {
  const p = validarPeticion(entrada);
  const clave = `${repoDe(p)}@${p.sha}`.toLowerCase();
  const quien = quienEs(p);
  let ent = cache.get(clave);
  if (!ent) {
    ent = { raiz: bajarManifiesto(p, deps) };
    cache.set(clave, ent);
    // Si falla, se puede reintentar.
    ent.raiz.catch(() => { if (cache.get(clave) === ent) cache.delete(clave); });
  }
  const base = await ent.raiz;
  const { manifiesto, raiz } = base;
  // `tags: []` = entrada de solo paletas (ni componentes ni herramientas); sin `tipo` se carga todo lo que la entrada pida.
  const soloPaletas = Array.isArray(p.tags) && p.tags.length === 0;
  const quiere = (t: string): boolean => !soloPaletas && (p.tipo === 'todo' || p.tipo === t);
  const importar = deps.importar ?? ((u: string) => import(/* @vite-ignore */ u));
  const pedir = deps.fetchJson ?? defectoFetch;
  const falla = (campo: 'componentes' | 'archivoPaletas' | 'herramientas') => () => { if (ent![campo]) delete ent![campo]; };
  // ¿El plugin quedó REGISTRADO (sus tags en el mapa de la app)? El núcleo espera este aviso para saber que la
  // DECLARACIÓN de la página manda sobre el registro del kit.
  let registrado = false;

  if (quiere('componentes')) {
    if (!ent.componentes) {
      if (!manifiesto.loader && !Object.keys(manifiesto.tags).length) {
        if (p.tipo === 'componentes') throw new Error(`cargarPlugin(${quien}): el plugin no publica componentes (plugin.json sin loader ni tags)`);
        ent.componentes = Promise.resolve(null);
      } else {
        ent.componentes = (async () => {
          // El cierre se precarga y se pasa al loader ANTES de importar el loader de la app: los chunks salen en
          // paralelo con él (sin cascada) y `load(tag)` los precarga junto a la entrada, de una vez.
          precargarCierre(manifiesto, raiz, deps, p.tags);
          const cierre = cierreAbsoluto(manifiesto, raiz);
          if (deps.configure && Object.keys(cierre).length) deps.configure({ deps: cierre });
          // `registra`: los tags del ecosistema (`iswc-*`) que publica el plugin. Sin ellos el núcleo no sabe que
          // un plugin con prefijo propio (iswu-) también trae tags `iswc-*`, y avisa de que "no registró ningún tag".
          const registra = manifiesto.registra?.length ? { registra: manifiesto.registra } : {};
          // La carpeta de íconos la DECLARA el manifiesto: sin ella el plugin no publica iconos y el núcleo no
          // pide nada a esa carpeta (cero 404). Un API solo sirve `dist/cdn/`, y esa carpeta queda fuera.
          const iconos = manifiesto.iconos && !p.api ? { iconos: manifiesto.iconos } : {};
          const pluginInfo = await deps.loadPlugin({ app: manifiesto.app, repo: repoDe(p), sha: p.sha, prefijo: manifiesto.prefijo, ...registra, ...iconos, ...(p.host ? { host: p.host } : {}) });
          // El plugin queda REGISTRADO (sus tags ya están en el mapa de la app): se lo avisa al núcleo, que espera
          // aquí para que la DECLARACIÓN de la página mande sobre el registro del kit.
          deps.registro?.(clave, true);
          registrado = true;
          return pluginInfo;
        })();
        ent.componentes.catch(falla('componentes'));
      }
    }
  }
  // Paletas: UN archivo de ruta fija (`palettes.json` junto a `plugin.json`), bajado una vez por SHA. Por defecto lo
  // mínimo: `paletas` omitido o `[]` = ninguna (ni se baja el archivo); `["*"]` = todas (modo dev); `[...]` = solo esas.
  let paletasPedidas: Promise<string[]> | undefined;
  const pedidas = p.paletas ?? [];
  const todasPedidas = pedidas.includes('*');
  if (p.tipo === 'todo' && pedidas.length) {
    if (!ent.archivoPaletas) {
      const url = urlDe(raiz, ARCHIVO_PALETAS);
      deps.precargar?.(url, 'fetch');
      ent.archivoPaletas = (async () => {
        let crudo: unknown;
        try { crudo = await pedir(url); } catch (e) {
          const motivo = e instanceof Error ? e.message : String(e);
          if (/\b404\b/.test(motivo)) return null;
          throw new Error(`cargarPlugin(${quien}): no se pudo bajar ${ARCHIVO_PALETAS}: ${motivo}`);
        }
        return parsear(ArchivoPaletasSchema, crudo, `cargarPlugin(${quien}): ${ARCHIVO_PALETAS} no cumple`);
      })();
      ent.archivoPaletas.catch(falla('archivoPaletas'));
    }
    const archivo = ent.archivoPaletas;
    paletasPedidas = (async () => {
      const todas = await archivo;
      if (!todas) throw new Error(`cargarPlugin(${quien}): el plugin no publica paletas (sin ${ARCHIVO_PALETAS})`);
      const faltan = todasPedidas ? [] : pedidas.filter((n) => !todas.some((t) => t.value === n));
      if (faltan.length) throw new Error(`cargarPlugin(${quien}): el plugin no publica la paleta ${faltan.join(', ')} (no está en ${ARCHIVO_PALETAS})`);
      const lista = todasPedidas ? todas : todas.filter((t) => pedidas.includes(t.value));
      if (!lista.length) return [];
      // Contra colisiones entre apps: cada paleta lleva el prefijo del plugin; las del kit solo se republican tal cual.
      const ajenas = lista.filter((t) => !t.value.startsWith(manifiesto.prefijo) && !KIT.has(t.value)).map((t) => t.value);
      if (ajenas.length) throw new Error(`cargarPlugin(${quien}): la paleta ${ajenas.join(', ')} debe empezar por ${manifiesto.prefijo} (el prefijo del plugin)`);
      // Una paleta solo declara semillas: la capa que las convierte en colores es la hoja del kit (`palettes.min.css`).
      deps.hojaPaletas?.();
      const grupo = manifiesto.titulo ?? manifiesto.app;
      return registrarPaletas(repoDe(p).toLowerCase(), lista.map((t) => normalizarPaleta(t, grupo)), KIT);
    })();
  }
  if (quiere('herramientas') && !ent.herramientas) {
    const lista = manifiesto.herramientas ?? [];
    if (!lista.length && p.tipo === 'herramientas') throw new Error(`cargarPlugin(${quien}): el plugin no publica herramientas (plugin.json sin "herramientas")`);
    ent.herramientas = (async () => {
      const modulos = await Promise.all(lista.map(async (d) => {
        const url = urlDe(raiz, d.ruta);
        try { return { d, mod: await importar(url) }; } catch (e) { throw new Error(`cargarPlugin(${quien}): no se pudo importar la herramienta ${d.nombre} (${d.ruta}): ${e instanceof Error ? e.message : String(e)}`); }
      }));
      const out: Record<string, unknown> = {};
      for (const { d, mod } of modulos) out[d.nombre] = mod;
      return out;
    })();
    ent.herramientas.catch(falla('herramientas'));
  }
  const [componentes, paletas, herramientas] = await Promise.all([ent.componentes, paletasPedidas, ent.herramientas]);
  if (componentes && p.tags?.length) {
    // Un tag está en el plugin si su loader lo registró o si el manifiesto lo declara.
    const faltan = p.tags.filter((t) => !componentes.tags.includes(t) && !(t in (manifiesto.tags ?? {})));
    if (faltan.length) throw new Error(`cargarPlugin(${quien}): el plugin no trae ${faltan.join(', ')}`);
    const registra = manifiesto.registra?.length ? { registra: manifiesto.registra } : {};
    const iconos = manifiesto.iconos && !p.api ? { iconos: manifiesto.iconos } : {};
    await deps.loadPlugin({ app: manifiesto.app, repo: repoDe(p), sha: p.sha, prefijo: manifiesto.prefijo, tags: p.tags, ...registra, ...iconos, ...(p.host ? { host: p.host } : {}) });
  }
  if (p.paletaDefecto !== undefined) {
    if (!paletas?.includes(p.paletaDefecto) && !KIT.has(p.paletaDefecto)) throw new Error(`cargarPlugin(${quien}): paletaDefecto ${p.paletaDefecto} no es del kit ni de este plugin`);
    fijarPaletaDefecto(p.paletaDefecto);
  }
  // La entrada termina: si el plugin NO registró componentes (solo paletas o herramientas, o un manifiesto sin
  // loader), la entrada se da por cerrada para que la espera del núcleo no se cuelgue.
  if (!registrado) deps.registro?.(clave, false);
  return info(p, base, { componentes, paletas, herramientas });
}

/**
 * Clave `usuario/repo@sha` (o `<api>@`) de una entrada CRUDA (sin validar): la misma que usa la caché. Es lenient a
 * propósito (una entrada con otro campo malo sigue teniendo usuario/repo/sha: el núcleo la espera igual). Vacía si no
 * dice de dónde sale el plugin: nadie la espera.
 */
export function claveDeEntrada(entrada: unknown): string {
  if (!entrada || typeof entrada !== 'object') return '';
  const e = entrada as { api?: string; usuario?: string; repo?: string; sha?: string };
  if (typeof e.api === 'string') {
    try { return `${direccionDeApi(e.api)}@`.toLowerCase(); } catch { return ''; }
  }
  return e.usuario && e.repo && e.sha ? `${e.usuario}/${e.repo}@${e.sha}`.toLowerCase() : '';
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
export function leerDeclarativos(raiz?: ParentNode): EntradaDeclarativa[] {
  const base = raiz ?? (typeof document !== 'undefined' ? document : null);
  if (!base) return [];
  const salida: EntradaDeclarativa[] = [];
  for (const el of base.querySelectorAll<HTMLElement>(SELECTOR_DECLARATIVO)) {
    const texto = el.tagName === 'SCRIPT' ? (el.textContent ?? '') : (el.getAttribute('data-iswc-plugin') ?? '');
    if (!texto.trim()) continue;
    let crudo: unknown;
    try {
      crudo = JSON.parse(texto);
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
export async function cargarDeclarativos(deps: PluginExternoDeps, raiz?: ParentNode): Promise<DeclarativosResultado> {
  const cargados: PluginExternoInfo[] = [];
  const errores: { entrada: unknown; error: Error }[] = [];
  // Las entradas van EN PARALELO: el REGISTRO de una no puede depender de los COMPONENTES de otra (si una entrada
  // espera un tag de la siguiente y esta espera a aquella, se deadlockean). El orden del resultado es el de la
  // declaración (`Promise.all` conserva el orden).
  type Salida = { cargada: PluginExternoInfo } | { fallo: { entrada: unknown; error: Error } };
  const salidas = await Promise.all(leerDeclarativos(raiz).map(async ({ entrada, error }): Promise<Salida> => {
    if (error) return { fallo: { entrada, error } };
    try {
      return { cargada: await cargarPluginExterno(entrada, deps) };
    } catch (e) {
      // La entrada falló: su plugin no llegó a registrarse → el núcleo no espera por él.
      deps.registro?.(claveDeEntrada(entrada), false);
      return { fallo: { entrada, error: e instanceof Error ? e : new Error(String(e)) } };
    }
  }));
  for (const s of salidas) {
    if ('cargada' in s) cargados.push(s.cargada);
    else errores.push(s.fallo);
  }
  return { cargados, errores };
}
