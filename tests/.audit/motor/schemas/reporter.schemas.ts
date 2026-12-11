// @contexto INDICE.md · tests/README.md
/**
 * reporter.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";
import { HallazgoSchema, SeveridadSchema } from "./types.schemas.js";

export const ReporteJsonComponenteSchema = z.object({
  tag: z.string(),
  titulo: z.string(),
  categoria: z.string(),
  estado: z.union([z.literal('ok'), z.literal('warning'), z.literal('fail')]),
  rutaJson: z.string(),
  rutaModulo: z.string().optional(),
  conteo: z.record(SeveridadSchema, z.number()),
  hallazgos: z.array(HallazgoSchema),
  metricas: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});
export type ReporteJsonComponente = z.infer<typeof ReporteJsonComponenteSchema>;

export const ReporteJsonSchema = z.object({
  schema: z.literal('iswc-audit/v1'),
  corridaId: z.string(),
  inicio: z.string(),
  fin: z.string(),
  duracionMs: z.number(),
  conteo: z.record(SeveridadSchema, z.number()),
  total: z.number(),
  estado: z.object({
  ok: z.number(),
  warning: z.number(),
  fail: z.number(),
}),
  componentes: z.array(ReporteJsonComponenteSchema),
  erroresMotor: z.array(HallazgoSchema),
});
export type ReporteJson = z.infer<typeof ReporteJsonSchema>;
