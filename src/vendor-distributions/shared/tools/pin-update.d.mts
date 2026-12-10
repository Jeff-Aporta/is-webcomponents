// @contexto INDICE.md · src/vendor-distributions/README.md
/**
 * pin-update.d.mts — tipos del script de pines (`pin-update.mjs`), que es JavaScript
 * sin tipos: sin esta declaración, `tsc` lo importaría como `any` (TS7016).
 *
 * Declara la API que consumen `vendor.ts`, los codemods y las pruebas del kit.
 */
export interface OpcionesPin {
  root?: string;
  repo?: string;
  alias?: string | string[];
  rama?: string;
  local?: string;
  raices?: string | string[];
  saltar?: string | string[];
  verificar?: string;
  /** No vendorizar las dependencias (`--sin-deps`). */
  'sin-deps'?: boolean;
  /** Igual que `sin-deps`, en camelCase. */
  sinDeps?: boolean;
  /** No escribir los cambios (`--dry-run`). */
  'dry-run'?: boolean;
  dryRun?: boolean;
}

export interface OpcionesResueltas {
  root: string;
  repo: string;
  owner: string;
  nombre: string;
  nombres: string[];
  rama: string;
  verificar: string;
  raices: string[];
  local: string;
  saltar: string[];
  sinDeps: boolean;
  dryRun: boolean;
  [clave: string]: unknown;
}

export interface Publicacion {
  head: string;
  sha: string;
}

export declare const ALIAS_KIT: string;
export declare const VENDOR_KIT: string;
export declare const VENDOR_LEGADO: string;
export declare const ONLINE: RegExp;
export declare const CABECERA_VENDOR: RegExp;
export declare const SHA: RegExp;

export declare function opciones(o?: OpcionesPin): OpcionesResueltas;

/** Texto reescrito a `.min.mjs` y cuántos cambios se hicieron. */
export interface ResultadoMinJs {
  salida: string;
  n: number;
}

export declare function aMinMjs(texto: string, op?: OpcionesResueltas): ResultadoMinJs;
export declare function inventario(op?: OpcionesResueltas): string[];
export declare function rutasRuntimeMinJs(op?: OpcionesResueltas): string[];
export declare function avisoRutasRuntime(avisos: string[]): string;
export declare function publicado(sha: string, op?: OpcionesResueltas): Promise<boolean>;
export declare function mensajeNoPublicado(sha: string, op?: OpcionesResueltas, anteriorF3?: boolean): string;
export declare function avisoVendorLegado(op?: OpcionesResueltas): string;
/**
 * `fetch` inyectable (las pruebas pasan uno falso): recibe la URL y devuelve la
 * respuesta. Es más estrecho que el `fetch` global a propósito: el script solo
 * pide URLs de texto.
 */
export type Traer = (url: string, init?: RequestInit) => Promise<Response>;

/** Resultado de vendorizar las dependencias del kit. */
export interface ResultadoVendorizar {
  estado: 'escrito' | 'sin-carpeta' | 'omitido' | 'error';
  ruta: string;
  motivo: string;
}

export declare function vendorizarDeps(sha: string, op?: OpcionesResueltas, traer?: Traer): Promise<ResultadoVendorizar>;
export declare function ultimoSha(op?: OpcionesResueltas): Promise<string>;
export declare function ultimosShas(op?: OpcionesResueltas, n?: number): Promise<string[]>;
export declare function ultimoPublicado(op?: OpcionesResueltas): Promise<Publicacion>;

/** Resultado de inspeccionar el repo local (`--local`): si se puede leer y qué HEAD tiene. */
export interface VerificacionLocal {
  accesible: boolean;
  motivo: string;
  head: string;
  tieneSha: boolean | null;
}

export declare function verificarLocal(local: string, sha?: string): VerificacionLocal;
export declare function urlAlias(sha: string, op?: OpcionesResueltas): string;
/** Resultado de reescribir los pines: los pines viejos, cuántos cambios y qué ficheros se tocaron. */
export interface ResultadoActualizarPines {
  viejos: string[];
  n: number;
  tocados: string[];
}

export declare function actualizarPines(nuevo: string, op?: OpcionesResueltas, viejos?: string[] | null): ResultadoActualizarPines;

/** Corre el protocolo de pines: 0 ok · 1 refs mutables · 2 uso · 3 nada publicado · 4 sin red. */
export declare function protocolo(nuevoPedido: string, op?: OpcionesResueltas, viejo?: string): Promise<number>;
