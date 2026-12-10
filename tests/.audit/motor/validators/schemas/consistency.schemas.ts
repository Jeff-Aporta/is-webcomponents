// @contexto INDICE.md · tests/README.md
/**
 * consistency.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";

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
 * Definición del componente que se valida contra su módulo: el JSON de preview
 * (`iswc-preview/v1`) con el tag y sus secciones.
 */
export const DefSchema = z.object({
  tag: z.string(),
  sections: z.array(z.object({
    id: z.string().optional(),
    title: z.string().optional(),
    blocks: z.array(z.unknown()).optional(),
  })).optional(),
});
export type Def = z.infer<typeof DefSchema>;

