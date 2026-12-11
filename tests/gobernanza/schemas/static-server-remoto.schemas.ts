// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * static-server-remoto.schemas.ts — los tipos de `static-server-remoto.ts` (Zod + `z.infer`).
 */

export type Remoto = { base: (ref: string) => string; pedidos: string[]; cerrar: () => Promise<void> };

export type Caso = { id: string; pedir: string; respuestas: Record<string, number[]>; estado: number; tipo: string | null; texto: string | null; pedidos: number };
