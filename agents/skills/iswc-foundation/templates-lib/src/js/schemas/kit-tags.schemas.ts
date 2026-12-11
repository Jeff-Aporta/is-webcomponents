// @contexto INDICE.md · agents/skills/README.md
/**
 * kit-tags.schemas.ts — el registro de tags de la LIB y los tipos que se derivan de él.
 *
 * Vive aquí (no en `kit-tags.ts`) porque los tipos del registro dependen de sus
 * valores: si el registro se moviera, el tipo se movería con él.
 */

/** Prefijo de los tags de la LIB (lo sustituye `create-iswc-lib`). */
export const PREFIJO = '__PREFIJO__';

/** Componentes transversales del plugin (los que no son de una vista concreta). */
export const APP_TAGS: readonly string[] = [];

/** Componentes por vista del plugin. */
export const VIEW_TAGS: Record<string, readonly string[]> = {};

/** Un tag propio del plugin. */
export type AppTag = string;

/** El nombre de una vista. */
export type Vista = string;
