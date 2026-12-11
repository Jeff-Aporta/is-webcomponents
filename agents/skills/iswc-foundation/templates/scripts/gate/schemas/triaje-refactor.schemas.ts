// @contexto INDICE.md · agents/skills/iswc-foundation/templates/scripts/gate/README.md
/**
 * triaje-refactor.schemas.ts — los tipos de `triaje-refactor.ts` (Zod + `z.infer`).
 */

export interface MedidaTriaje {
  /** Pruebas que corrieron en total (la corrida completa, no solo las rojas). */
  totalPruebas: number;
  /** Cuántas salieron rojas. */
  pruebasRojas: number;
  /** Si hubo renombres o movidos de módulos públicos. */
  renombresOMovidosModulosPublicos: boolean;
  /** Cuántos archivos de `src/` se tocaron desde el último verde. */
  archivosSrcTocados: number;
}
