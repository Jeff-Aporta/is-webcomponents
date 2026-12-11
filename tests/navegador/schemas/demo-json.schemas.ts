// @contexto INDICE.md · tests/navegador/README.md
/**
 * demo-json.schemas.ts — los tipos del JSON de las demos (el de `src/components` y el de `dist/previews`).
 *
 * Los guardians W22, W25, W29 y W42 parsean esos JSON y miran sus secciones, sus bloques y sus controles. Estos
 * son los contratos que miran; los ficheros de prueba los importan con `import type`.
 */

/** Una demo: su tag y sus secciones. */
export type DemoJson = { tag?: string; sections?: DemoSeccion[] };

/** Una seccion de la demo: su id y sus bloques. */
export type DemoSeccion = { id?: string; title?: string; blocks?: DemoBloque[] };

/** Un bloque de la seccion: el playground (sus controles o su target) y sus textos. */
export type DemoBloque = { controls?: DemoControl[]; target?: string; title?: string; lede?: string; html?: string; code?: string; equivNote?: string; equivHtml?: string; id?: string };

/** Un control del panel: su tipo, la prop que toca y sus opciones. */
export type DemoControl = { control?: string; prop?: string; options?: DemoOpcion[] };

/** Una opcion de un `select`: el valor suelto o el objeto con `value` e `icon`. */
export type DemoOpcion = string | { value?: string; icon?: string };

/** Un campo de texto hallado en el JSON (lo que W42 prohibe que vuelva a aparecer). */
export type CampoTexto = { field: string; value: string };
