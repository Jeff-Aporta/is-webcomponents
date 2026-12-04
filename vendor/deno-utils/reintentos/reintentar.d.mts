// Tipos del módulo compartido `deno-utils` (`reintentos/reintentar.mjs`, pin en `vendor/deno-utils/vendor.json`).
// NO es una copia del módulo: solo declara su API para que el typecheck estricto del kit no necesite `any`.
// El módulo es JS sin tipos; estas firmas son su contrato (ver `reintentos/reintentar.mjs` en el repo público).

/** Una respuesta HTTP (o algo con `headers`) de la que se lee el `Retry-After`. */
export interface RespuestaConRetryAfter {
  headers?: { get?: (nombre: string) => string | null } | null;
}

/** Opciones de `reintentar`. */
export interface OpcionesReintentar {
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
export interface OpcionesEsperarHasta {
  /** Cuántas rondas (por defecto 30). */
  intentos?: number;
  /** Espera entre rondas, en ms (por defecto 1000). */
  espera?: number;
  /** La espera (para las pruebas). */
  esperaFn?: (ms: number) => void | Promise<void>;
}

/** El `Retry-After` de una respuesta (segundos o fecha HTTP), en milisegundos; `null` si no lo trae. */
export declare function retryAfterMs(respuesta: RespuestaConRetryAfter | null | undefined): number | null;

/** Ejecuta `accion` hasta que funcione o se acaben los intentos; el último error se propaga. */
export declare function reintentar<T>(accion: (intento: number) => T | Promise<T>, opciones?: OpcionesReintentar): Promise<T>;

/** Espera a que `condicion()` sea cierta; devuelve lo que la condición dio o `null`. */
export declare function esperarHasta<T>(condicion: (intento: number) => T | Promise<T>, opciones?: OpcionesEsperarHasta): Promise<T | null>;
