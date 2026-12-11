// @contexto INDICE.md · tests/navegador/README.md
/**
 * medir-carga.schemas.ts — los tipos de lo que devuelve `scripts/medir-carga.mjs`.
 *
 * El script es JavaScript sin tipos, asi que su `resumen` llega al TypeScript sin forma. Estos son los campos
 * que la prueba de carga mira (la galeria local en frio); el fichero de prueba los estrecha con una guarda.
 */

/** El resumen de una tanda en frio de la galeria local. */
export type ResumenGaleria = { n: number; ready: number; readys: (number | null)[]; peticiones: number; kbTransferidos: number; rafagas: number; duplicadas: number };
