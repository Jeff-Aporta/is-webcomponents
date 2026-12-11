// @contexto INDICE.md · tests/README.md
/**
 * cargar.ts — los tipos de la definición JSON de preview (`iswc-preview/v1`)
 * que el motor carga desde disco.
 *
 * Es la fuente única: el motor la carga, los validadores la leen y el
 * reporter la cuenta. Cada bloque declara su `kind` y los campos que usan
 * los validadores; el resto del JSON no se valida aquí.
 */
import { z } from "zod";

/** Control declarado por un bloque (playground de la preview). */
export const ControlPreviewSchema = z.object({
  prop: z.string().optional(),
  label: z.string().optional(),
});
export type ControlPreview = z.infer<typeof ControlPreviewSchema>;

/** Bloque de una sección del JSON de preview (`demo`, `code`, `table`, `html`…). */
export const BloquePreviewSchema = z.object({
  kind: z.string().optional(),
  html: z.union([z.string(), z.array(z.string())]).optional(),
  code: z.union([z.string(), z.array(z.string())]).optional(),
  columns: z.array(z.unknown()).optional(),
  rows: z.array(z.unknown()).optional(),
  controls: z.array(ControlPreviewSchema).optional(),
});
export type BloquePreview = z.infer<typeof BloquePreviewSchema>;

/** Sección del JSON de preview: una lista de bloques. */
export const SeccionPreviewSchema = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
  blocks: z.array(BloquePreviewSchema).optional(),
});
export type SeccionPreview = z.infer<typeof SeccionPreviewSchema>;

/** Definición completa del JSON de preview (lo que usan motor y validadores). */
export const DefinicionPreviewSchema = z.object({
  tag: z.string(),
  sections: z.array(SeccionPreviewSchema).optional(),
});
export type DefinicionPreview = z.infer<typeof DefinicionPreviewSchema>;
