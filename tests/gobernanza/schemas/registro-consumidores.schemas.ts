// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * registro-consumidores.schemas.ts — los tipos de `registro-consumidores.ts` (Zod + `z.infer`).
 */

export type Plugin = { app: string; repo: string; rama: string; prefijo: string; sha?: string; tags?: string[]; privado?: boolean };

export type Consumidor = { repo: string; archivo: string; pinea: string; comando: string };

export type Registro = { kit: { repo: string; rama: string }; plugins: Plugin[]; consumidores: Consumidor[] };
