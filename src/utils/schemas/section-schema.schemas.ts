// @contexto INDICE.md · src/utils/README.md
/**
 * section-schema.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";

/** Las 9 secciones estándar, en el orden estricto del estándar del usuario. */
export const SECTION_IDS = [
  "anatomia",
  "atributos",
  "props",
  "states",
  "eventos",
  "slots",
  "parts",
  "apiJs",
  "ejemplos",
] as const;

/** Tipo string-literal de los IDs de sección. */
export type SectionId = (typeof SECTION_IDS)[number];

const SectionIdSchema = z.enum(SECTION_IDS);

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

/**
 * Ficha ya parseada: las secciones presentes (las 9, cada una opcional) y la
 * lista de secciones excluidas. El detalle de cada sección lo valida el
 * `FichaSchema` de la lógica (`src/utils/section-schema.ts`); aquí solo está
 * la FORMA que consume `inspectFicha(...)`.
 */
const FichaSchema = z.object({
  sections: z.record(z.string(), z.unknown()),
  exclude: z.array(SectionIdSchema),
});
export type Ficha = z.infer<typeof FichaSchema>;

