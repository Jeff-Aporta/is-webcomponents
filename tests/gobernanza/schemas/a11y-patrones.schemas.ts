// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * a11y-patrones.schemas.ts — los tipos de `a11y-patrones.ts` (Zod + `z.infer`).
 */

export type Nodo = { tag: string; attrs: Map<string, string>; padre: Nodo | null; hijos: Nodo[] };
