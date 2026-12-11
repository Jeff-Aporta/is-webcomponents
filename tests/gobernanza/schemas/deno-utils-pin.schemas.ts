// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * deno-utils-pin.schemas.ts — los tipos de `deno-utils-pin.ts` (Zod + `z.infer`).
 */

export type Pin = { repo?: string; sha?: string; modulos?: string[]; ficheros?: string[] };
