// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * smoke-runtime.schemas.ts — los tipos de `smoke-runtime.ts` (Zod + `z.infer`).
 */

export type Fila = { tag: string; ok: boolean; notas: string[] };

/** La ventana de la pagina de smoke: deja el recorrido en `window.__filas`. */
export type VentanaSmoke = Window & {
  __filas?: Fila[];
};
