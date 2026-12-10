// @contexto INDICE.md · src/core/README.md
/**
 * Contratos de `cargar-controllers.ts` (W54: los tipos viven en *.schemas.ts).
 *
 * Lo que sirve el API es el endpoint `GET {api}/public-controllers` de DER: un manifiesto (la
 * versión + el núcleo + un módulo ESM por plugin) y los módulos, que llevan el hash de su
 * contenido en el nombre. El kit los carga, los cachea por versión y avisa cuando la versión
 * cambia en caliente.
 */
import { z } from 'zod';

/** Una ruta irregular de un módulo (la que expone `call()`). */
export const ZRutaControllers = z.object({ metodo: z.string(), path: z.string(), publica: z.boolean() });
/** Una op de un módulo: si quedó como método (`emitido`) y qué le faltó para poder emitirse. */
export const ZOpControllers = z.object({ nombre: z.string(), path: z.string(), emitido: z.boolean(), falta: z.array(z.string()).optional() });
/** Un módulo ESM que sirve el API: su nombre y su URL con el hash del contenido. */
export const ZModuloControllers = z.object({
  nombre: z.string().min(1),
  url: z.string().min(1),
  tipos: z.string().optional(),
  etag: z.string().optional(),
  bytes: z.number().optional(),
  entidades: z.array(z.string()).optional(),
  rutas: z.array(ZRutaControllers).optional(),
  ops: z.array(ZOpControllers).optional(),
});
/** El núcleo que sirve el API: el lado cliente de DER + zod (una sola copia, un solo `registry`). */
export const ZNucleoControllers = z.object({
  url: z.string().min(1),
  etag: z.string().optional(),
  bytes: z.number().optional(),
  der: z.string().optional(),
  zod: z.string().optional(),
});
/** El manifiesto de `GET {api}/public-controllers`: la versión del servidor, el núcleo y los módulos. */
export const ZManifiestoControllers = z.looseObject({
  version: z.string().min(1),
  generado: z.string().optional(),
  basePath: z.string().optional(),
  core: ZNucleoControllers,
  modulos: z.array(ZModuloControllers),
});

/** El manifiesto ya validado. */
export type ManifiestoControllers = z.infer<typeof ZManifiestoControllers>;
/** Un módulo del manifiesto, ya validado. */
export type ModuloControllers = z.infer<typeof ZModuloControllers>;

/** Un método de un controller de cliente: lo que devuelve el API (la lista, uno, el resultado de una op). */
export type MetodoControllers = (...args: unknown[]) => Promise<unknown>;

/** Un controller de cliente (uno por entidad): sus métodos (`list`, `get`, `query`, …). */
export interface ClienteEntidadControllers {
  /** El listado de la entidad. */
  list: (...args: unknown[]) => Promise<unknown>;
  /** Una fila por su pk. */
  get: (...args: unknown[]) => Promise<unknown>;
  /** El listado con filtro, paginación y relaciones. */
  query: (...args: unknown[]) => Promise<unknown>;
  /** Los demás métodos del controller (los que el API publica). */
  [clave: string]: unknown;
}

/** El cliente que devuelve `crear()` de un módulo: lo mismo que `createClient` de DER. */
export interface ClienteControllers {
  /** Un controller por entidad (por su nombre en plural). */
  controllers: Record<string, ClienteEntidadControllers>;
  /** Llama a una ruta irregular o a una op. */
  call: (...args: unknown[]) => Promise<unknown>;
  /** Pide al API (ruta y opciones de `fetch`). */
  request: (...args: unknown[]) => Promise<unknown>;
  /** Fija el token de sesión. */
  setToken: (...args: unknown[]) => unknown;
  /** Las cabeceras que manda el cliente (con el token). */
  headers: (...args: unknown[]) => unknown;
  /** Lo que el cliente sabe de sí (estado). */
  state: Record<string, unknown>;
  /** La configuración con la que se creó. */
  cfg: Record<string, unknown>;
  [clave: string]: unknown;
}

/** La forma mínima que se valida de un cliente (lo que se usa para no creerse nada). */
const ZClienteBase = z.looseObject({ controllers: z.record(z.string(), z.unknown()) });

/** El cliente de un módulo, validado: si no tiene `controllers`, no es un cliente. */
export const ZClienteControllers = z.custom<ClienteControllers>((v) => ZClienteBase.safeParse(v).success, {
  message: 'el módulo no devolvió un cliente de controllers',
});

/** La función `crear(config)` que exporta cada módulo. */
export type CrearModuloControllers = (config: unknown) => unknown;

/** Un módulo ESM ya importado: su `crear` validado. */
export const ZModuloESM = z.object({
  crear: z.custom<CrearModuloControllers>((v) => typeof v === 'function', { message: 'el módulo no exporta `crear`' }),
});

/** La configuración que se pasa a `crear()` de cada módulo (lo mismo que acepta `createClient`). */
export interface ConfigClienteControllers {
  /** La base del API (la que se cargó el manifiesto). */
  baseUrl?: string;
  /** El token de sesión (lo pone el front: el módulo no lleva sesión). */
  token?: string | null;
  /** Cabeceras extra. */
  headers?: Record<string, string>;
  /** El `fetch` a usar (por defecto el del navegador). */
  fetch?: typeof fetch;
  /** Se llama cuando el API devuelve un token nuevo. */
  onToken?: (token: string) => void;
  /** Se llama cuando una petición falla. */
  onFail?: (error: unknown) => void;
}

/** Un módulo cargado: su nombre, su URL (con el hash) y cómo conectar con él. */
export interface ModuloCargadoControllers {
  /** El nombre del módulo (el del plugin, o `dominio` para las entidades del consumidor). */
  nombre: string;
  /** La URL con el hash del contenido: si la versión cambia, cambia la URL. */
  url: string;
  /** La versión del API con la que se cargó. */
  version: string;
  /** Crea el cliente del módulo (con la config que le pase la app). */
  conectar: (config?: ConfigClienteControllers) => ClienteControllers;
}

/** Lo que se avisa cuando la versión del API cambia en caliente. */
export interface EventoVersionControllers {
  /** La base del API. */
  api: string;
  /** La versión nueva. */
  version: string;
  /** La versión anterior (la que estaba cargada). */
  anterior: string | null;
  /** Los módulos de la versión nueva. */
  modulos: Record<string, ModuloCargadoControllers>;
}

/** Lo que devuelve `cargarControllers`: los módulos cargados y cómo conectar con ellos. */
export interface ControladoresCargados {
  /** La base del API. */
  api: string;
  /** La versión del API que está cargada. */
  version: string;
  /** Los módulos, por nombre. */
  modulos: Record<string, ModuloCargadoControllers>;
  /** Conecta con un módulo (lanza si el módulo no existe). */
  conectar: (nombre: string, config?: ConfigClienteControllers) => ClienteControllers;
  /** Recarga el manifiesto y, si la versión cambió, vuelve a cargar los módulos. */
  recargar: () => Promise<ControladoresCargados>;
  /** Empieza a vigilar la versión (cada `ms` revalida el manifiesto). */
  vigilar: (ms: number) => void;
  /** Deja de vigilar. */
  parar: () => void;
}

/** Las opciones de `cargarControllers`. */
export interface OpcionesCargarControllers {
  /** Los módulos a cargar (por defecto, todos los del manifiesto). */
  modulos?: string[];
  /** La configuración que se pasa a `crear()` de cada módulo. */
  config?: ConfigClienteControllers;
  /** Se llama cuando la versión cambia en caliente (además del evento `iswc:controllers-version`). */
  alCambiarVersion?: (evento: EventoVersionControllers) => void;
  /** Cada cuántos milisegundos se revalida el manifiesto (0 = no se vigila; por defecto, no). */
  revalidarMs?: number;
  /** El `fetch` a usar (por defecto, el del navegador). */
  fetch?: typeof fetch;
}

/** Zod de lo que se guarda en la caché por versión (en memoria y en `sessionStorage`). */
export const ZCacheControllers = z.object({
  version: z.string(),
  modulos: z.record(z.string(), z.object({ nombre: z.string(), url: z.string() })),
});

/** Lo que se guarda en la caché por versión (en memoria y en `sessionStorage`). */
export interface CacheControllers {
  /** La versión del API. */
  version: string;
  /** Los módulos, por nombre (con su URL). */
  modulos: Record<string, { nombre: string; url: string }>;
}
