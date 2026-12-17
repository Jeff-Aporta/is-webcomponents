// @contexto INDICE.md · src/README.md
// Tipos del MÓDULO COMPARTIDO `deno-utils` (repo público `Jeff-Aporta/deno-utils`), que el kit consume
// POR CDN con pin por SHA (ver `src/vendor-distributions/shared/deno-utils.ts`).
//
// NO es una copia del módulo: solo declara su API para que el typecheck estricto (tsc) no necesite `any`.
// El módulo es JS sin tipos; estas firmas son su contrato (ver `ficheros/atomico.mjs` y
// `reintentos/reintentar.mjs` en el repo público). El SHA del pin va en la URL del specifier.

declare module "https://cdn.jsdelivr.net/gh/Jeff-Aporta/deno-utils@d1f8990f204f9f07b6c705803dfac17bf5dbc17c/ficheros/atomico.mjs" {
  /** Opciones de `escribirAtomico`. */
  interface OpcionesAtomico {
    /** Codificación de la escritura (por defecto `utf8`). */
    codificacion?: string;
    /** Crear la carpeta del destino si no existe (por defecto true). */
    crearCarpeta?: boolean;
  }

  /** Escribe un fichero de forma atómica (temporal + renombrar); devuelve la ruta escrita. */
  export function escribirAtomico(ruta: string, contenido: string | Uint8Array, opciones?: OpcionesAtomico): string;

  /** Escribe un JSON de forma atómica (y con salto de línea al final); devuelve la ruta escrita. */
  export function escribirJsonAtomico(ruta: string, datos: unknown, opciones?: OpcionesAtomico): string;
}

declare module "https://cdn.jsdelivr.net/gh/Jeff-Aporta/deno-utils@d1f8990f204f9f07b6c705803dfac17bf5dbc17c/reintentos/reintentar.mjs" {
  /** Una respuesta HTTP (o algo con `headers`) de la que se lee el `Retry-After`. */
  interface RespuestaConRetryAfter {
    headers?: { get?: (nombre: string) => string | null } | null;
  }

  /** Opciones de `reintentar`. */
  interface OpcionesReintentar {
    /** Cuántos intentos en total (por defecto 3). */
    intentos?: number;
    /** Espera antes del segundo intento, en ms (por defecto 500). */
    esperaInicial?: number;
    /** Cuánto crece la espera cada vez (por defecto 2). */
    factor?: number;
    /** Tope de la espera, en ms (por defecto 30000). */
    esperaMaxima?: number;
    /** Fracción de la espera que se aleja al azar (0 = sin azar; por defecto 0.2). */
    azar?: number;
    /** Si la respuesta trae `Retry-After`, ese tiempo es el que manda (por defecto true). */
    respetarRetryAfter?: boolean;
    /** La espera (para las pruebas). */
    espera?: (ms: number) => void | Promise<void>;
    /** Aviso por intento fallido (intento, error). */
    onError?: (intento: number, error: unknown) => void;
  }

  /** Opciones de `esperarHasta`. */
  interface OpcionesEsperarHasta {
    /** Cuántas rondas (por defecto 30). */
    intentos?: number;
    /** Espera entre rondas, en ms (por defecto 1000). */
    espera?: number;
    /** La espera (para las pruebas). */
    esperaFn?: (ms: number) => void | Promise<void>;
  }

  /** El `Retry-After` de una respuesta (segundos o fecha HTTP), en milisegundos; `null` si no lo trae. */
  export function retryAfterMs(respuesta: RespuestaConRetryAfter | null | undefined): number | null;

  /** Ejecuta `accion` hasta que funcione o se acaben los intentos; el último error se propaga. */
  export function reintentar<T>(accion: (intento: number) => T | Promise<T>, opciones?: OpcionesReintentar): Promise<T>;

  /** Espera a que `condicion()` sea cierta; devuelve lo que la condición dio o `null`. */
  export function esperarHasta<T>(condicion: (intento: number) => T | Promise<T>, opciones?: OpcionesEsperarHasta): Promise<T | null>;
}
