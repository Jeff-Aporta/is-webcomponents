// @contexto INDICE.md · src/vendor-distributions/README.md
/**
 * pin-update.schemas.mts — los tipos del script de pines (`pin-update.mjs`).
 *
 * Viven aquí (y no en `pin-update.d.mts`) por la convencion del repo: los tipos
 * estan en un `*.schemas.*` y la logica los importa. El `.d.mts` reexporta estos
 * para que `tsc` los asocie al modulo `.mjs` (sin el, el import seria `any`).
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

/** Resultado de inspeccionar el repo local (`--local`): si se puede leer y que HEAD tiene. */
export interface VerificacionLocal {
  accesible: boolean;
  motivo: string;
  head: string;
  tieneSha: boolean | null;
}

/** Texto reescrito a `.min.mjs` y cuantos cambios se hicieron. */
export interface ResultadoMinJs {
  salida: string;
  n: number;
}

/**
 * `fetch` inyectable (las pruebas pasan uno falso): recibe la URL y devuelve la
 * respuesta. Es mas estrecho que el `fetch` global a proposito: el script solo
 * pide URLs de texto.
 */
export type Traer = (url: string, init?: RequestInit) => Promise<Response>;

/** Resultado de vendorizar las dependencias del kit. */
export interface ResultadoVendorizar {
  estado: 'escrito' | 'sin-carpeta' | 'omitido' | 'error';
  ruta: string;
  motivo: string;
}

/** Resultado de reescribir los pines: los pines viejos, cuantos cambios y que ficheros se tocaron. */
export interface ResultadoActualizarPines {
  viejos: string[];
  n: number;
  tocados: string[];
}
