// @contexto INDICE.md · tests/README.md
/**
 * auditor.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";
import { EntradaCatalogoSchema } from "./catalog.schemas.js";
import { HallazgoSchema, OpcionesRunnerSchema, ReporteComponenteSchema } from "./types.schemas.js";
import { SesionStagehandSchema } from "../../engine/schemas/stagehand.schemas.js";

export const EstadoMotorSchema = z.object({
  raiz: z.string(),
  opciones: OpcionesRunnerSchema,
  entradas: z.array(EntradaCatalogoSchema),
  componentes: z.array(ReporteComponenteSchema),
  inicio: z.number(),
  erroresMotor: z.array(HallazgoSchema),
  sesion: SesionStagehandSchema.nullable().optional(),
});
export type EstadoMotor = z.infer<typeof EstadoMotorSchema>;

