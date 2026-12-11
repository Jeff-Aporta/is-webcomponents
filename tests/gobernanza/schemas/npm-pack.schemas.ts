// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * npm-pack.schemas.ts — los tipos de `npm-pack.ts` (Zod + `z.infer`).
 */

export type Pkg = { name: string; version: string; exports: Record<string, string>; sideEffects: string[]; files: string[] };
