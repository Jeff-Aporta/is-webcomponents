// @contexto INDICE.md · src/previews/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/previews`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';

/**
 * registry.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const CatalogEntrySchema = z.object({
  json: z.string(),
  behavior: z.string().optional(),
  category: z.string(),
});
export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
