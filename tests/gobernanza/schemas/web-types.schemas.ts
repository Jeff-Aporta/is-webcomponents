// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * web-types.schemas.ts — los tipos de `web-types.test.ts`.
 */

/** Una prop (atributo) que declara un tag en el `vscode.html-custom-data.json`. */
export type AtributoVscode = { name: string; description?: string };

/** Un tag del `vscode.html-custom-data.json`: sus props, eventos, slots y partes CSS. */
export type TagVscode = {
  name: string;
  attributes: AtributoVscode[];
  events: { name: string }[];
  slots: { name: string }[];
  cssProperties: { name: string }[];
};

/** El `vscode.html-custom-data.json` que publica el kit. */
export type VscodeCustomData = { tags: TagVscode[] };

/** Un elemento del `web-types.json`: el tag que describe. */
export type ElementoWebTypes = { name: string };

/** El `web-types.json` que publica el kit. */
export type WebTypes = { contributions: { html: { elements: ElementoWebTypes[] } } };
