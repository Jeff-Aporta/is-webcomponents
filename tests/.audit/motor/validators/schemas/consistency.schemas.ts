// @contexto INDICE.md · tests/README.md
/**
 * consistency.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";
import { DefinicionPreviewSchema } from "../../../engine/schemas/cargar.schemas.js";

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
 *
 * Es la misma definición que carga el motor (`engine/schemas/cargar.schemas.ts`):
 * aqui solo se le da el nombre que usa este validador.
 */
export const DefSchema = DefinicionPreviewSchema;
export type Def = z.infer<typeof DefSchema>;

