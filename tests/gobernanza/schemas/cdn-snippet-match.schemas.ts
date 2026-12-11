// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * cdn-snippet-match.schemas.ts — los tipos de `cdn-snippet-match.test.ts`.
 */

/** La fila del manifest que usa el matching por basename: solo hacen falta el tag y la página. */
export type ItemManifest = { tag: string; page?: string };
