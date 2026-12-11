// @contexto INDICE.md · agents/skills/README.md
/**
 * kit-tags.schemas.ts — el registro de tags de la app y los tipos que se derivan de él.
 *
 * Vive aquí (no en `kit-tags.ts`) porque los tipos del registro dependen de sus
 * valores: si el registro se moviera, el tipo se movería con él.
 */

/** Prefijo de los tags de la app (lo sustituye `create-iswc-app`). */
export const PREFIJO = '__PREFIJO__';

/** Componentes transversales de la app. */
export const APP_TAGS = ['__PREFIJO__-app'] as const;

/** Componentes de cada vista. */
export const VIEW_TAGS = {
  hola: ['__PREFIJO__-hola-mundo', '__PREFIJO__-hola'],
} as const satisfies Record<string, readonly `__PREFIJO__-${string}`[]>;

/** Un tag propio de la app (transversal o de alguna vista). */
export type AppTag = (typeof APP_TAGS)[number] | (typeof VIEW_TAGS)[keyof typeof VIEW_TAGS][number];

/** El nombre de una vista. */
export type Vista = keyof typeof VIEW_TAGS;
