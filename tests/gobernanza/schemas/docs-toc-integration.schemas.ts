// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * docs-toc-integration.schemas.ts — los tipos de `docs-toc-integration.test.ts`.
 */
import { z } from 'zod';

/** Una entrada canónica del TOC (la que declara el render del kit). */
export type StandardEntry = { label: string; ids: string[]; titles: string[] };

/** Una sección del JSON de preview (`iswc-preview/v1`): solo se usa su `id` y su `title`. */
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
