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
  script: z.string(),
  style: z.string().optional(),
  page: z.string().optional(),
  module: z.boolean().optional(),
  /**
   * Marca «Plugin»: el componente vive en OTRO repo (una LIB del ecosistema) y el kit lo carga por el loader.
   * Sus ficheros no están en el kit: la galería lo marca y enlaza a su repo.
   */
  plugin: z.object({ repo: z.string(), url: z.string().optional() }).optional(),
});
export type ComponentManifestItem = z.infer<typeof ComponentManifestItemSchema>;

