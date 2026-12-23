// @contexto INDICE.md · agents/tests/README.md
/**
 * schemas.ts — los tipos y los schemas de `agents/tests/.audit/motor/validators`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';

/**
 * consistency.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const MetaComponentSchema = z.object({
  route: z.string(),
  atributosObservados: z.set(z.string()),
  propsPublicas: z.set(z.string()),
  defineCustomElement: z.boolean(),
  guardIdempotente: z.boolean(),
  slots: z.set(z.string()),
  heredaBase: z.boolean(),
});
export type MetaComponent = z.infer<typeof MetaComponentSchema>;

export const ConsistenciaSchemaOptions = z.object({
  esModule: z.boolean().optional(),
});
export type ConsistenciaOptions = z.infer<typeof ConsistenciaSchemaOptions>;

/**
 * json-content.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ContentSchemaOptions = z.object({
  esModule: z.boolean().optional(),
});
export type ContentOptions = z.infer<typeof ContentSchemaOptions>;

/**
 * runtime.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const RuntimeSchemaOptions = z.object({
  esModule: z.boolean().optional(),
});
export type RuntimeOptions = z.infer<typeof RuntimeSchemaOptions>;
