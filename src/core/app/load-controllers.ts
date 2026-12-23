// @contexto INDICE.md · src/core/README.md
/// <reference lib="dom" />
/**
 * cargarControllers — carga los controllers de cliente que sirve el API (el endpoint
 * `GET {api}/public-controllers` de DER), sin vendorizar nada.
 *
 *   const { modulos, conectar } = await cargarControllers('https://api.miapp.com/api');
 *   const catalogo = conectar('catalogo', { token });
 *   const items = await catalogo.controllers['items'].list();
 *
 * Qué hace, en orden:
 *
 * 1. **Lee el manifiesto**: `GET {api}/public-controllers` (con `if-none-match` de la versión que
 *    ya tiene, para que el servidor conteste 304 si no cambió nada).
 * 2. **Importa los módulos por versión**: cada módulo lleva el hash de su contenido en el
 *    nombre (`catalogo.5d25f84e….js`), así que la URL ES la versión: un módulo cacheado nunca se
 *    mezcla con rutas nuevas. El núcleo (`core.<hash>.js`) se importa primero: es UNA sola copia
 *    y un solo `registry`.
 * 3. **Cachea por versión**: en memoria (misma página) y en `sessionStorage` (misma pestaña,
 *    recarga incluida), con la llave `iswc:controllers:<api>`.
 * 4. **Avisa si la versión cambia en caliente**: al recargar (o al vigilar), si la versión del API
 *    cambió, se vuelven a cargar los módulos y se avisa con el evento `iswc:controllers-version`
 *    (en `window`) y con la opción `alCambiarVersion`.
 *
 * El token de sesión NO lo lleva el módulo: lo pone la app (`conectar(nombre, { token })`).
 */
import { readIswc, writeIswc } from '../data/iswc-storage.js';
import { ZCacheControllers, ZClienteControllers, ZManifiestoControllers, ZModuleESM, type CacheControllers, type ClienteControllers, type ConfigClienteControllers, type ControllersLoaded, type VersionControllersEvent, type ModuleCargadoControllers, type LoadControllersOptions } from '../base/schemas.ts';

/** El evento que se dispara en `window` cuando la versión del API cambia. */
export const VERSION_CONTROLLERS_EVENT = 'iswc:controllers-version';

/** La caché en memoria: por API, la versión y los módulos ya importados. */
const cacheMemoria = new Map<string, CacheControllers>();
/** Los módulos ya importados (por URL): la URL lleva el hash, así que la versión ES la clave. */
const modulesImportados = new Map<string, ModuleCargadoControllers>();

/** La base del API sin `/` final. */
function normalizeApi(api: string): string {
  return api.replace(/\/+$/, '');
}

/** La URL de un archivo del manifiesto (los `url` son relativos a la base del API). */
function urlFile(api: string, url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `${api}/${url.replace(/^\/+/, '')}`;
}

/** La llave de la caché en `sessionStorage`. */
function llaveCache(api: string): string {
  return `controllers:${api}`;
}

/** Lo que hay guardado en `sessionStorage` para ese API (o `null`). */
function cacheGuardada(api: string): CacheControllers | null {
  const text = readIswc(llaveCache(api), 'session');
  if (!text) return null;
  try {
    const dato = ZCacheControllers.safeParse(JSON.parse(text));
    return dato.success ? dato.data : null;
  } catch {
    return null;
  }
}

/** Guarda la versión en `sessionStorage` (la memoria dura lo que la pestaña). */
function saveCache(api: string, cache: CacheControllers): void {
  cacheMemoria.set(api, cache);
  writeIswc(llaveCache(api), JSON.stringify(cache), 'session');
}

/** Avisa del cambio de versión: el evento en `window` y la opción de la app. */
function avisar(evento: VersionControllersEvent, options: LoadControllersOptions): void {
  if (typeof globalThis.dispatchEvent === 'function' && typeof globalThis.CustomEvent === 'function') {
    globalThis.dispatchEvent(new CustomEvent(VERSION_CONTROLLERS_EVENT, { detail: evento }));
  }
  options.alCambiarVersion?.(evento);
}

/** Importa el núcleo del API (el lado cliente de DER): es UNA sola copia y un solo `registry`. */
async function importNucleo(url: string): Promise<void> {
  await import(url);
}

/** Importa un módulo ESM del API (la URL lleva el hash: es la versión). */
async function importModule(url: string): Promise<ModuleCargadoControllers> {
  const ya = modulesImportados.get(url);
  if (ya) return ya;
  const bruto = await import(url);
  const plano: Record<string, unknown> = Object.fromEntries(Object.entries(bruto));
  const { create } = ZModuleESM.parse(plano);
  const modulo: ModuleCargadoControllers = {
    nombre: url,
    url,
    version: '',
    conectar: (config?: ConfigClienteControllers): ClienteControllers => {
      const cliente = ZClienteControllers.parse(create(config ?? {}));
      return cliente;
    },
  };
  modulesImportados.set(url, modulo);
  return modulo;
}

/** Los módulos del manifiesto, importados (el núcleo primero: es una sola copia). */
async function loadModules(
  api: string,
  manifiesto: { core: { url: string }; modulos: { nombre: string; url: string }[] },
  nombres: string[] | undefined,
  version: string,
): Promise<Record<string, ModuleCargadoControllers>> {
  await importNucleo(urlFile(api, manifiesto.core.url));
  const out: Record<string, ModuleCargadoControllers> = {};
  for (const mod of manifiesto.modulos) {
    if (nombres && !nombres.includes(mod.nombre)) continue;
    const cargado = await importModule(urlFile(api, mod.url));
    out[mod.nombre] = { ...cargado, nombre: mod.nombre, version };
  }
  return out;
}

/** Lo que devuelve `cargarControllers`. */
export async function loadControllers(
  api: string,
  options: LoadControllersOptions = {},
): Promise<ControllersLoaded> {
  const base = normalizeApi(api);
  if (!base) throw new Error('cargarControllers: falta la base del API');
  const hacerFetch = options.fetch ?? globalThis.fetch;
  let timer: ReturnType<typeof setInterval> | null = null;

  /** Carga (o recarga) los módulos y avisa si la versión cambió. */
  const load = async (forzar: boolean): Promise<ControllersLoaded> => {
    const guardada = cacheMemoria.get(base) ?? cacheGuardada(base);
    const cabeceras: Record<string, string> = {};
    if (!forzar && guardada) cabeceras['if-none-match'] = guardada.version;
    const respuesta = await hacerFetch(`${base}/public-controllers`, { headers: cabeceras });
    const inMemoria = cacheMemoria.get(base);
    if (respuesta.status === 304 && inMemoria) {
      return montado(inMemoria);
    }
    if (!respuesta.ok) throw new Error(`cargarControllers: el API respondió ${respuesta.status}`);
    const crudo: unknown = await respuesta.json();
    const manifiesto = ZManifiestoControllers.parse(crudo);
    const igual = guardada?.version === manifiesto.version;
    if (igual && inMemoria) {
      const modulos: Record<string, ModuleCargadoControllers> = {};
      for (const [nombre, dato] of Object.entries(inMemoria.modulos)) {
        const cargado = modulesImportados.get(dato.url);
        if (cargado) modulos[nombre] = { ...cargado, nombre, version: manifiesto.version };
      }
      const cache: CacheControllers = {
        version: manifiesto.version,
        modulos: Object.fromEntries(Object.entries(modulos).map(([k, v]) => [k, { nombre: v.nombre, url: v.url }])),
      };
      return montado(cache, modulos);
    }
    const modulos = await loadModules(base, manifiesto, options.modulos, manifiesto.version);
    const cache: CacheControllers = {
      version: manifiesto.version,
      modulos: Object.fromEntries(Object.entries(modulos).map(([nombre, m]) => [nombre, { nombre, url: m.url }])),
    };
    saveCache(base, cache);
    if (guardada && guardada.version !== manifiesto.version) {
      avisar({ api: base, version: manifiesto.version, previous: guardada.version, modulos }, options);
    }
    return montado(cache, modulos);
  };

  /** El objeto que se devuelve: los módulos de la caché y sus atajos. */
  function montado(cache: CacheControllers, cargados?: Record<string, ModuleCargadoControllers>): ControllersLoaded {
    const modulos: Record<string, ModuleCargadoControllers> = cargados ?? {};
    if (!cargados) {
      for (const [nombre, dato] of Object.entries(cache.modulos)) {
        const cargado = modulesImportados.get(dato.url);
        if (cargado) modulos[nombre] = { ...cargado, nombre, version: cache.version };
      }
    }
    const control: ControllersLoaded = {
      api: base,
      version: cache.version,
      modulos,
      conectar: (nombre: string, config?: ConfigClienteControllers): ClienteControllers => {
        const modulo = modulos[nombre];
        if (!modulo) throw new Error(`cargarControllers: el API no publica el módulo «${nombre}»`);
        return modulo.conectar({ baseUrl: base, ...options.config, ...config });
      },
      recargar: () => load(true),
      vigilar: (ms: number) => {
        if (timer !== null) clearInterval(timer);
        timer = setInterval(() => {
          load(false).catch(() => undefined);
        }, Math.max(1000, ms));
      },
      parar: () => {
        if (timer !== null) clearInterval(timer);
        timer = null;
      },
    };
    return control;
  }

  const control = await load(false);
  if (options.revalidarMs && options.revalidarMs > 0) control.vigilar(options.revalidarMs);
  return control;
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `VERSION_CONTROLLERS_EVENT` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const EVENTO_VERSION_CONTROLLERS = VERSION_CONTROLLERS_EVENT;

/**
 * @deprecated Renombrado a `loadControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cargarControllers = loadControllers;
