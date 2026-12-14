// @contexto INDICE.md · src/utils/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/utils`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

// La ficha tiene UNA implementación: el schema real vive en `section-schema.ts` (este mismo módulo).
// Antes aquí había un `z.unknown()` de relleno y el tipo `Ficha` salía `unknown`: `inspectFicha` no tipaba.
import { z } from 'zod';
import { FichaSchema } from './section-schema.ts';

/**
 * section-schema.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const SectionIdSchema = z.unknown() /* TODO: cannot convert */;

const FichaWarningSchema = z.object({
  level: z.literal("warn"),
  section: SectionIdSchema,
  message: z.string(),
});

const FichaInspectionSchema = z.object({
  missing: z.array(FichaWarningSchema),
  spuriousExclude: z.array(FichaWarningSchema),
  unknownExclude: z.array(FichaWarningSchema),
});
export type FichaInspection = z.infer<typeof FichaInspectionSchema>;

/** La ficha validada: el schema real vive en `section-schema.ts` (este mismo módulo). */
export type Ficha = z.infer<typeof FichaSchema>;

/**
 * source-paths.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ManifestEntrySchema = z.object({
  script: z.string().optional(),
  style: z.string().optional(),
  tag: z.string().optional(),
  category: z.string().optional(),
});
export type ManifestEntry = z.infer<typeof ManifestEntrySchema>;

const SourceFileSchema = z.object({
  kind: z.union([z.literal('js'), z.literal('css'), z.literal('md')]),
  label: z.string(),
  repoPath: z.string(),
  fileName: z.string(),
});
export type SourceFile = z.infer<typeof SourceFileSchema>;

const FetchedSourceSchema = z.object({
  text: z.string(),
  url: z.string(),
  source: z.union([z.literal('local'), z.literal('raw')]),
});
export type FetchedSource = z.infer<typeof FetchedSourceSchema>;
