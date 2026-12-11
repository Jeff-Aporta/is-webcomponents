// @contexto INDICE.md · tests/README.md
/**
 * cuatro-archivos.ts — los tipos del validador de los cuatro archivos.
 *
 * `ZFichaManifest`/`ZFallo` son los esquemas que se parsean en runtime;
 * `Definicion` es la forma del JSON de preview que el validador lee.
 */
import { z } from "zod";

export const ZFichaManifest = z.object({
  tag: z.string(),
  category: z.string(),
  /** Ruta del módulo: vacia en un componente de PLUGIN (sus ficheros estan en su repo). */
  script: z.string(),
  page: z.string(),
});
export type FichaManifest = z.infer<typeof ZFichaManifest>;

export const ZFallo = z.object({ tag: z.string(), archivo: z.string(), mensaje: z.string() });
export type Fallo = z.infer<typeof ZFallo>;

/** Definición del JSON de preview que se contrasta con los cuatro archivos. */
export type Definicion = {
  $schema?: string;
  tag?: string;
  category?: string;
  anatomy?: { scss?: string };
  sections?: Array<{ blocks?: Array<{ kind?: string; controls?: unknown[] }> }>;
};
