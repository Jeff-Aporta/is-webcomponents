// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * reactivo.schemas.ts — los tipos de `reactivo.ts` (Zod + `z.infer`).
 */

export type Pendientes = { setters: Record<string, number>; forms: string[]; ariaLabel: Record<string, number> };
