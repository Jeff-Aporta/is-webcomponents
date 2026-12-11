// @contexto INDICE.md · src/components/helpers/README.md
/**
 * relative-time.schemas.ts — los tipos de `relative-time.ts` (Zod + `z.infer`).
 */

/** Los formatos que admite `dateFormat`. */
export const VALID_FORMAT = ['long', 'short', 'narrow'] as const;

/** Los modos que admite `dateNumeric`. */
export const VALID_NUMERIC = ['always', 'auto'] as const;

/** El formato de la fecha («long», «short», «narrow»). */
export type FormatStyle = (typeof VALID_FORMAT)[number];

/** El modo numérico («always», «auto»). */
export type NumericStyle = (typeof VALID_NUMERIC)[number];
