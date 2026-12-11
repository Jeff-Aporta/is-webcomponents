// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * cdn-loader.schemas.ts — los tipos de `cdn-loader.ts` (Zod + `z.infer`).
 */

  export type Nodo = { tagName: string; src?: string; type?: string; dataset: Record<string, string>; onload?: () => void; setAttribute: (k: string, v: string) => void; remove: () => void };
