// @contexto INDICE.md · agents/skills/iswc-foundation/templates/view/demo/components/README.md
/**
 * __PREFIJO__-galeria.schemas.ts — los tipos de `__PREFIJO__-galeria.ts` (Zod + `z.infer`).
 */

export type ModuloDemo = {
  montarDemoCompartida(opts: { manifest: URL; categorias?: Record<string, string> }): Promise<void>;
};
