// Tipos del módulo compartido `deno-utils` (`ficheros/atomico.mjs`, pin en `vendor/deno-utils/vendor.json`).
// NO es una copia del módulo: solo declara su API para que el typecheck estricto del kit no necesite `any`.
// El módulo es JS sin tipos; estas firmas son su contrato (ver `ficheros/atomico.mjs` en el repo público).

/** Opciones de `escribirAtomico`. */
export interface OpcionesAtomico {
  /** Codificación de la escritura (por defecto `utf8`). */
  codificacion?: string;
  /** Crear la carpeta del destino si no existe (por defecto true). */
  crearCarpeta?: boolean;
}

/** Escribe un fichero de forma atómica (temporal + renombrar); devuelve la ruta escrita. */
export declare function escribirAtomico(ruta: string, contenido: string | Uint8Array, opciones?: OpcionesAtomico): string;

/** Escribe un JSON de forma atómica (y con salto de línea al final); devuelve la ruta escrita. */
export declare function escribirJsonAtomico(ruta: string, datos: unknown, opciones?: OpcionesAtomico): string;
