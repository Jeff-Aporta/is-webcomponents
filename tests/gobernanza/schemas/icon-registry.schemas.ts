// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * icon-registry.schemas.ts — los tipos de `icon-registry.ts` (Zod + `z.infer`).
 */

export type Ruta = (url: string) => Response | Promise<Response>;
