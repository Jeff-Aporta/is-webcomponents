// @contexto INDICE.md · tests/README.md
/**
 * harness.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";

export const BotonVisibleSchema = z.object({
  i: z.number(),
  texto: z.string(),
});
export type BotonVisible = z.infer<typeof BotonVisibleSchema>;

/** Opciones de las esperas del harness: los milisegundos que se esperan (por defecto, los del entorno). */
export const OpcionesEsperaSchema = z.object({
  ms: z.number().optional(),
});
export type OpcionesEspera = z.infer<typeof OpcionesEsperaSchema>;

/**
 * El modelo que Stagehand espera: un generador con `generate`.
 *
 * El contrato de Stagehand es un Zod muy estricto (el generador MiniMax cumple el contrato
 * JSON de act/extract/observe, no la firma exacta), asi que el dato se estrecha con una guarda
 * en vez de forzarse a mano.
 */
export const ModeloStagehandSchema = z.object({
  generate: z.function(),
});
export type ModeloStagehand = z.infer<typeof ModeloStagehandSchema>;

