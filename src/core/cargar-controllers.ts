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
import { readIswc, writeIswc } from './iswc-storage.js';
import { ZCacheControllers, ZClienteControllers, ZManifiestoControllers, ZModuloESM } from './schemas/cargar-controllers.schemas.js';
import type {
  CacheControllers,
  ClienteControllers,
  ConfigClienteControllers,
  ControladoresCargados,
  EventoVersionControllers,
  ModuloCargadoControllers,
  OpcionesCargarControllers,
} from './schemas/cargar-controllers.schemas.js';

/** El evento que se dispara en `window` cuando la versión del API cambia. */
export const EVENTO_VERSION_CONTROLLERS = 'iswc:controllers-version';

/** La caché en memoria: por API, la versión y los módulos ya importados. */
const cacheMemoria = new Map<string, CacheControllers>();
/** Los módulos ya importados (por URL): la URL lleva el hash, así que la versión ES la clave. */
const modulosImportados = new Map<string, ModuloCargadoControllers>();

/** La base del API sin `/` final. */
function normalizarApi(api: string): string {
  return api.replace(/\/+$/, '');
}

/** La URL de un archivo del manifiesto (los `url` son relativos a la base del API). */
function urlArchivo(api: string, url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `${api}/${url.replace(/^\/+/, '')}`;
}

/** La llave de la caché en `sessionStorage`. */
function llaveCache(api: string): string {
  return `controllers:${api}`;
}

/** Lo que hay guardado en `sessionStorage` para ese API (o `null`). */
function cacheGuardada(api: string): CacheControllers | null {
  const texto = readIswc(llaveCache(api), 'session');
  if (!texto) return null;
  try {
    const dato = ZCacheControllers.safeParse(JSON.parse(texto));
    return dato.success ? dato.data : null;
  } catch {
    return null;
  }
}

/** Guarda la versión en `sessionStorage` (la memoria dura lo que la pestaña). */
function guardarCache(api: string, cache: CacheControllers): void {
  cacheMemoria.set(api, cache);
  writeIswc(llaveCache(api), JSON.stringify(cache), 'session');
}

/** Avisa del cambio de versión: el evento en `window` y la opción de la app. */
function avisar(evento: EventoVersionControllers, opciones: OpcionesCargarControllers): void {
  if (typeof globalThis.dispatchEvent === 'function' && typeof globalThis.CustomEvent === 'function') {
    globalThis.dispatchEvent(new CustomEvent(EVENTO_VERSION_CONTROLLERS, { detail: evento }));
  }
  opciones.alCambiarVersion?.(evento);
}

/** Importa el núcleo del API (el lado cliente de DER): es UNA sola copia y un solo `registry`. */
async function importarNucleo(url: string): Promise<void> {
  await import(url);
}

/** Importa un módulo ESM del API (la URL lleva el hash: es la versión). */
async function importarModulo(url: string): Promise<ModuloCargadoControllers> {
  const ya = modulosImportados.get(url);
  if (ya) return ya;
  const bruto = await import(url);
  const plano: Record<string, unknown> = Object.fromEntries(Object.entries(bruto));
  const { crear } = ZModuloESM.parse(plano);
  const modulo: ModuloCargadoControllers = {
    nombre: url,
    url,
    version: '',
    conectar: (config?: ConfigClienteControllers): ClienteControllers => {
      const cliente = ZClienteControllers.parse(crear(config ?? {}));
      return cliente;
    },
  };
  modulosImportados.set(url, modulo);
  return modulo;
}

/** Los módulos del manifiesto, importados (el núcleo primero: es una sola copia). */
async function cargarModulos(
  api: string,
  manifiesto: { core: { url: string }; modulos: { nombre: string; url: string }[] },
  nombres: string[] | undefined,
  version: string,
): Promise<Record<string, ModuloCargadoControllers>> {
  await importarNucleo(urlArchivo(api, manifiesto.core.url));
  const out: Record<string, ModuloCargadoControllers> = {};
  for (const mod of manifiesto.modulos) {
    if (nombres && !nombres.includes(mod.nombre)) continue;
    const cargado = await importarModulo(urlArchivo(api, mod.url));
    out[mod.nombre] = { ...cargado, nombre: mod.nombre, version };
  }
  return out;
}

/** Lo que devuelve `cargarControllers`. */
export async function cargarControllers(
  api: string,
  opciones: OpcionesCargarControllers = {},
): Promise<ControladoresCargados> {
  const base = normalizarApi(api);
  if (!base) throw new Error('cargarControllers: falta la base del API');
  const hacerFetch = opciones.fetch ?? globalThis.fetch;
  let timer: ReturnType<typeof setInterval> | null = null;

  /** Carga (o recarga) los módulos y avisa si la versión cambió. */
  const cargar = async (forzar: boolean): Promise<ControladoresCargados> => {
    const guardada = cacheMemoria.get(base) ?? cacheGuardada(base);
    const cabeceras: Record<string, string> = {};
    if (!forzar && guardada) cabeceras['if-none-match'] = guardada.version;
    const respuesta = await hacerFetch(`${base}/public-controllers`, { headers: cabeceras });
    const enMemoria = cacheMemoria.get(base);
    if (respuesta.status === 304 && enMemoria) {
      return montado(enMemoria);
    }
    if (!respuesta.ok) throw new Error(`cargarControllers: el API respondió ${respuesta.status}`);
    const crudo: unknown = await respuesta.json();
    const manifiesto = ZManifiestoControllers.parse(crudo);
    const igual = guardada?.version === manifiesto.version;
    if (igual && enMemoria) {
      const modulos: Record<string, ModuloCargadoControllers> = {};
      for (const [nombre, dato] of Object.entries(enMemoria.modulos)) {
        const cargado = modulosImportados.get(dato.url);
        if (cargado) modulos[nombre] = { ...cargado, nombre, version: manifiesto.version };
      }
      const cache: CacheControllers = {
        version: manifiesto.version,
        modulos: Object.fromEntries(Object.entries(modulos).map(([k, v]) => [k, { nombre: v.nombre, url: v.url }])),
      };
      return montado(cache, modulos);
    }
    const modulos = await cargarModulos(base, manifiesto, opciones.modulos, manifiesto.version);
    const cache: CacheControllers = {
      version: manifiesto.version,
      modulos: Object.fromEntries(Object.entries(modulos).map(([nombre, m]) => [nombre, { nombre, url: m.url }])),
    };
    guardarCache(base, cache);
    if (guardada && guardada.version !== manifiesto.version) {
      avisar({ api: base, version: manifiesto.version, anterior: guardada.version, modulos }, opciones);
    }
    return montado(cache, modulos);
  };

  /** El objeto que se devuelve: los módulos de la caché y sus atajos. */
  function montado(cache: CacheControllers, cargados?: Record<string, ModuloCargadoControllers>): ControladoresCargados {
    const modulos: Record<string, ModuloCargadoControllers> = cargados ?? {};
    if (!cargados) {
      for (const [nombre, dato] of Object.entries(cache.modulos)) {
        const cargado = modulosImportados.get(dato.url);
        if (cargado) modulos[nombre] = { ...cargado, nombre, version: cache.version };
      }
    }
    const control: ControladoresCargados = {
      api: base,
      version: cache.version,
      modulos,
      conectar: (nombre: string, config?: ConfigClienteControllers): ClienteControllers => {
        const modulo = modulos[nombre];
        if (!modulo) throw new Error(`cargarControllers: el API no publica el módulo «${nombre}»`);
        return modulo.conectar({ baseUrl: base, ...opciones.config, ...config });
      },
      recargar: () => cargar(true),
      vigilar: (ms: number) => {
        if (timer !== null) clearInterval(timer);
        timer = setInterval(() => {
          cargar(false).catch(() => undefined);
        }, Math.max(1000, ms));
      },
      parar: () => {
        if (timer !== null) clearInterval(timer);
        timer = null;
      },
    };
    return control;
  }

  const control = await cargar(false);
  if (opciones.revalidarMs && opciones.revalidarMs > 0) control.vigilar(opciones.revalidarMs);
  return control;
}
