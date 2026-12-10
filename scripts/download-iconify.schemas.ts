// @contexto INDICE.md · scripts/README.md
/**
 * download-iconify.schemas.ts — contratos de `download-iconify.ts` (la herramienta de iconos
 * Iconify del kit). Los tipos salen de `z.infer<>`; la lógica los importa con `import type`.
 */
import { z } from "zod";

/** Estado final de un icono en el barrido. */
export const EstadoIconoSchema = z.enum(["skipped", "existed", "downloaded", "failed"]);
export type EstadoIcono = z.infer<typeof EstadoIconoSchema>;

/** Opciones de la descarga de un SVG suelto (`verbose` manda, no `quiet`). */
export const OpcionesDescargaSchema = z.object({
  verbose: z.boolean().optional(),
});
export type OpcionesDescarga = z.infer<typeof OpcionesDescargaSchema>;

/** Resultado de intentar descargar un icono. */
export const ResultadoDescargaSchema = z.object({
  ok: z.boolean(),
  skipped: z.boolean().optional(),
  existed: z.boolean().optional(),
  source: z.string().optional(),
});
export type ResultadoDescarga = z.infer<typeof ResultadoDescargaSchema>;

/** Una fila del resumen: el icono y su estado. */
export const ResultadoIconoSchema = z.object({
  icon: z.string(),
  status: EstadoIconoSchema,
});
export type ResultadoIcono = z.infer<typeof ResultadoIconoSchema>;

/** Opciones públicas de `downloadIconifyIcons`. */
export const OpcionesIconifySchema = z.object({
  projectRoot: z.string(),
  outputDir: z.string(),
  scanDirs: z.array(z.string()).optional(),
  skipDirNames: z.union([z.string(), z.array(z.string())]).optional(),
  verbose: z.boolean().optional(),
});
export type OpcionesIconify = z.infer<typeof OpcionesIconifySchema>;

/** Argumentos de línea de comandos ya interpretados. */
export const ArgsIconifySchema = z.object({
  projectRoot: z.string().nullable(),
  outputDir: z.string().nullable(),
  scanDirs: z.array(z.string()).nullable(),
  verbose: z.boolean(),
});
export type ArgsIconify = z.infer<typeof ArgsIconifySchema>;
