// @contexto INDICE.md · agents/skills/iswc-foundation/templates/scripts/gate/e2e/README.md
/**
 * servidor.schemas.ts — los tipos de `servidor.ts` (Zod + `z.infer`).
 */

export type Servidor = { base: string; apagar: () => Promise<void> };
