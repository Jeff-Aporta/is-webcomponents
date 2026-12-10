// @contexto INDICE.md · scripts/README.md
/**
 * ux-audit.schemas.ts — contratos de la sonda UX (`ux-audit.ts`). Los tipos salen de `z.infer<>`;
 * la lógica los importa con `import type`.
 */
import { z } from "zod";

/** Una fila del informe: un componente (tag) y lo que la sonda vio en él. */
export const FilaUxSchema = z.object({
  /** Tag del componente auditado (`iswc-button`…). */
  tag: z.string(),
  /** `false` si el componente dio algún problema (issues, errores de consola o de página). */
  ok: z.boolean(),
  /** Demos (`iswc-demo`) montados en la vista. */
  demos: z.number(),
  /** Secciones (`.section`) montadas en la vista. */
  sections: z.number(),
  /** Interacciones simuladas (clics, hovers) que salieron bien. */
  interactions: z.number(),
  /** Errores de consola que NO son ruido conocido. */
  consoleErrors: z.array(z.string()),
  /** Errores de página (`pageerror`) que NO son ruido conocido. */
  pageErrors: z.array(z.string()),
  /** Incidencias detectadas por la sonda (texto corto). */
  issues: z.array(z.string()),
  /** Nombre del pantallazo tomado (o `null` si no se pudo). */
  shot: z.string().nullable(),
});
export type FilaUx = z.infer<typeof FilaUxSchema>;

/** El informe completo que se escribe en `report.json`. */
export const ResumenUxSchema = z.object({
  generatedAt: z.string(),
  base: z.string(),
  total: z.number(),
  passed: z.number(),
  failed: z.number(),
  failedTags: z.array(z.string()),
  results: z.array(FilaUxSchema),
});
export type ResumenUx = z.infer<typeof ResumenUxSchema>;

/** Mensaje de consola que Playwright entrega en el evento `console`. */
export const MensajeConsolaSchema = z.custom<{ type(): string; text(): string }>();
export type MensajeConsola = z.infer<typeof MensajeConsolaSchema>;

/** `<iswc-preview-component>`: la sonda solo mira si tiene `preview` y si trae las secciones. */
export const PreviewHostSchema = z.custom<Element & { preview?: Record<string, unknown> }>();
export type PreviewHost = z.infer<typeof PreviewHostSchema>;

/** Frame legacy (`#previewFrame`, `iframe`): la sonda mira si está oculto. */
export const PreviewFrameSchema = z.custom<Element & { hidden?: boolean }>();
export type PreviewFrame = z.infer<typeof PreviewFrameSchema>;
