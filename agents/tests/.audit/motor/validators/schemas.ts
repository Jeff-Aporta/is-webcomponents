// @contexto INDICE.md · agents/tests/.audit/motor/validators/README.md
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

export const MetaComponenteSchema = z.object({
  ruta: z.string(),
  atributosObservados: z.set(z.string()),
  propsPublicas: z.set(z.string()),
  defineCustomElement: z.boolean(),
  guardIdempotente: z.boolean(),
  slots: z.set(z.string()),
  heredaBase: z.boolean(),
});
export type MetaComponente = z.infer<typeof MetaComponenteSchema>;

export const OpcionesConsistenciaSchema = z.object({
  esModulo: z.boolean().optional(),
});
export type OpcionesConsistencia = z.infer<typeof OpcionesConsistenciaSchema>;

/**
 * json-contenido.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const OpcionesContenidoSchema = z.object({
  esModulo: z.boolean().optional(),
});
export type OpcionesContenido = z.infer<typeof OpcionesContenidoSchema>;

/**
 * runtime.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const OpcionesRuntimeSchema = z.object({
  esModulo: z.boolean().optional(),
});
export type OpcionesRuntime = z.infer<typeof OpcionesRuntimeSchema>;
