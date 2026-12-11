// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * no-reexports.schemas.ts — los tipos de `no-reexports.ts` (Zod + `z.infer`).
 */

export type Hallazgo = { regla: 'X1' | 'X2' | 'X3'; linea: number; texto: string };
