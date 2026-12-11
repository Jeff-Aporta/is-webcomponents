// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * home-invariants.schemas.ts — los tipos de `home-invariants.test.ts`.
 */

/** Un bloque de una sección del home: el markup (o el texto) que se pinta. */
export type BloqueHome = { html?: string | string[] };

/** Una sección del home: su id, su título, su clase de layout y sus bloques. */
export type SeccionHome = {
  id: string;
  title?: string;
  className?: string;
  hideTitle?: boolean;
  blocks: BloqueHome[];
};

/** La ficha `src/pages/home.json` que leen los invariantes. */
export type HomeDef = {
  styles?: string | string[];
  prelude?: string | string[];
  sections: SeccionHome[];
  wrapperClass?: string;
  mainClass?: string;
  withoutToc?: boolean;
};
