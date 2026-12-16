// @contexto INDICE.md · src/components/preview/README.md
/**
 * slots-pg.schemas.ts — los tipos de `<iswc-slots-pg>`.
 *
 * W54: los tipos top-level viven aquí, no en el módulo (`slots-pg.ts`).
 */

/** Slot info: name → initial HTML (captured at connect time). */
export type SlotInfo = { name: string; initialHtml: string };
