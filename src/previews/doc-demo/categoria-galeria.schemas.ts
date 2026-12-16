// @contexto INDICE.md · src/previews/README.md
/**
 * categoria-galeria.schemas.ts — los tipos de `categoria-galeria.ts`.
 *
 * W54: los tipos top-level viven aquí, no en el módulo (`categoria-galeria.ts`).
 */

/** Una ficha de la galería: su tag y su categoría. */
export type FichaGaleria = { tag: string; category?: string };
