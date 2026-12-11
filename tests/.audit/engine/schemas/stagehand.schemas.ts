// @contexto INDICE.md · tests/README.md
/**
 * stagehand.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";
import type { Page } from "playwright";
import { HallazgoSchema } from "../../motor/schemas/types.schemas.js";

export const ReportePaginaSchema = z.object({
  tag: z.string(),
  titulo: z.string(),
  url: z.string(),
  duracionMs: z.number(),
  erroresConsola: z.array(z.string()),
  warningsConsola: z.array(z.string()),
  tagsEncontrados: z.array(z.string()),
  demosRenderizados: z.number(),
  demosEsperados: z.number(),
  controlesEsperados: z.number(),
  controlesConectados: z.number(),
  hallazgos: z.array(HallazgoSchema),
});
export type ReportePagina = z.infer<typeof ReportePaginaSchema>;

export const SesionStagehandSchema = z.object({
  baseUrl: z.string(),
  cerrar: z.function({ input: [], output: z.promise(z.void()) }),
  inspeccionarTag: z.function({ input: [z.string(), z.string()], output: z.promise(ReportePaginaSchema) }),
  inspeccionarSinBrowser: z.function({ input: [z.string(), z.string()], output: z.promise(ReportePaginaSchema) }).optional(),
});
export type SesionStagehand = z.infer<typeof SesionStagehandSchema>;

/**
 * Instancia de Stagehand que usa el motor: lo minimo que se toca
 * (`init`, `close`, la pagina y el contexto que la crea).
 */
export type InstanciaStagehand = {
  init: () => Promise<void>;
  close: () => Promise<void>;
  page: Page;
  context: { newPage: () => Promise<Page> };
};

/** Constructor de Stagehand (se carga en lazy desde `node_modules`). */
export type ConstructorStagehand = new (opciones: Record<string, unknown>) => InstanciaStagehand;
