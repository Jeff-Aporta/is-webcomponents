// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * loader-autoload.schemas.ts — los tipos de `loader-autoload.ts` (Zod + `z.infer`).
 */

export type ElSim = {
  nodeType: number;
  localName: string;
  hijos: ElSim[];
  querySelectorAll(sel: string): ElSim[];
};
