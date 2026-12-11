// @contexto INDICE.md · src/components/preview/README.md
/**
 * playground.schemas.ts — tipos de `<iswc-playground>`.
 */
import { z } from "zod";

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta scripts/sondas/eventos.ts. */
export type PlaygroundEventos = { 'iswc-controls-change': { def: unknown; valor: unknown } };

/** Un control del panel (los knobs que se pintan para ajustar el demo). */
export const SpecItemSchema = z.object({
  control: z.string(),
  prop: z.string(),
  label: z.string(),
  group: z.string().optional(),
  disclosure: z.boolean().optional(),
  options: z.array(z.unknown()).optional(),
  default: z.unknown().optional(),
  value: z.unknown().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  placeholder: z.string().optional(),
});
export type SpecItem = z.infer<typeof SpecItemSchema>;

/** El `<iswc-code>` del panel: expone `value` y `formatConfig` para formatear. */
export const CodeElSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
  formatConfig: z.unknown(),
  format: z.function({ input: [z.unknown().optional()], output: z.string() }),
}));
export type CodeEl = z.infer<typeof CodeElSchema>;

/** El panel donde se pintan los controles: lleva la lista de `spec`. */
export const PanelControlesSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  spec: z.array(SpecItemSchema),
}));
export type PanelControles = z.infer<typeof PanelControlesSchema>;
