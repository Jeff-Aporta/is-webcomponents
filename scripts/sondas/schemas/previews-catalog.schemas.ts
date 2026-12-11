// @contexto INDICE.md · scripts/sondas/README.md
/**
 * previews-catalog.schemas.ts — los tipos de `previews-catalog.ts` (Zod + `z.infer`).
 */

export interface Entrada {
  json: string;
  behavior?: string;
  category: string;
}
