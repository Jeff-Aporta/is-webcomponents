// @contexto INDICE.md · src/README.md
/**
 * manifest.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";

const ComponentManifestItemSchema = z.object({
  tag: z.string(),
  title: z.string(),
  category: z.string(),
  origin: z.string().optional(),
  /** Módulo del componente (relativo a `src/`). OBLIGATORIO salvo en un componente de un plugin. */
  script: z.string().optional(),
  style: z.string().optional(),
  page: z.string().optional(),
  module: z.boolean().optional(),
  /**
   * Marca «Plugin»: el componente vive en OTRO repo (una LIB del ecosistema) y el kit lo carga por el loader.
   * Sus ficheros NO están en el kit (por eso no lleva `script`): la galería lo marca y lleva a su repo.
   */
  plugin: z.object({ repo: z.string(), url: z.string().optional() }).optional(),
}).superRefine((m, ctx) => {
  // Un componente sin `script` tiene que ser de un plugin: si no, el catálogo miente.
  if (!m.script && !m.plugin) ctx.addIssue({ code: 'custom', path: ['script'], message: 'falta script (o la marca plugin)' });
  if (m.plugin && m.script) ctx.addIssue({ code: 'custom', path: ['script'], message: 'un componente de plugin no lleva script: sus ficheros estan en su repo' });
});
export type ComponentManifestItem = z.infer<typeof ComponentManifestItemSchema>;

