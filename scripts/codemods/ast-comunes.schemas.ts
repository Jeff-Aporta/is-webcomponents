// @contexto INDICE.md · scripts/README.md
/**
 * ast-comunes.schemas.ts — contratos compartidos por los codemods que reescriben
 * ficheros de TypeScript (`ast-comunes.ts`). Los tipos salen de `z.infer<>`.
 */
import { z } from "zod";

/**
 * Una edición del texto: el tramo que se sustituye (`pos`–`fin`) y por qué texto.
 * Las ediciones se aplican en orden de posición y no se solapan.
 */
export const EdicionSchema = z.object({
  /** Posición (índice de carácter) donde empieza el tramo a sustituir. */
  pos: z.number(),
  /** Posición (índice de carácter) donde termina el tramo a sustituir. */
  fin: z.number(),
  /** Texto que sustituye al tramo. */
  texto: z.string(),
});
export type Edicion = z.infer<typeof EdicionSchema>;
