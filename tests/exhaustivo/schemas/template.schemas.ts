// @contexto INDICE.md · tests/exhaustivo/README.md
/**
 * template.schemas.ts — Zod schemas para los tipos de `template.test.ts`
 * (el JSON de preview `iswc-preview/v1` que el test valida).
 */
import { z } from "zod";

const BloquePreviewSchema = z.object({
  kind: z.string().optional(),
  target: z.string().optional(),
  controls: z.array(z.object({
    prop: z.string().optional(),
  })).optional(),
});

const SeccionPreviewSchema = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
  blocks: z.array(BloquePreviewSchema).optional(),
});

export const PreviewJsonSchema = z.object({
  $schema: z.string().optional(),
  tag: z.string(),
  title: z.string().optional(),
  sections: z.array(SeccionPreviewSchema).optional(),
});
export type PreviewJson = z.infer<typeof PreviewJsonSchema>;
