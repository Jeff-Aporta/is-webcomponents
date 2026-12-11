// @contexto INDICE.md · tests/exhaustivo/README.md
/**
 * helpers-intersection-observer.schemas.ts — los tipos de `helpers-intersection-observer.test.ts`.
 */
import { z } from 'zod';

/** Una sección del JSON de preview: solo se usan su `id` y su `title`. */
export const SeccionPreviewSchema = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
}).passthrough();
export type SeccionPreview = z.infer<typeof SeccionPreviewSchema>;

/** El JSON de preview que se lee en el test (solo `sections` importa). */
export const PreviewDocSchema = z.object({
  sections: z.array(SeccionPreviewSchema).optional(),
}).passthrough();
export type PreviewDoc = z.infer<typeof PreviewDocSchema>;
