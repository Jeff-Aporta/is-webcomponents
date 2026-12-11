// @contexto INDICE.md · tests/core/README.md
/**
 * url-corta.schemas.ts — los tipos de `url-corta.ts` (Zod + `z.infer`).
 */

export interface ElementoFalso {
  tag: string;
  atributos: Record<string, string>;
  setAttribute(nombre: string, valor: string): void;
}

export interface Entorno {
  /** Las URLs pedidas al server, en orden. */
  pedidas: string[];
  /** Las URLs a las que se navegó. */
  navegadas: string[];
  /** Las URLs con las que se quitó el fragmento de la barra. */
  reemplazadas: string[];
  /** Los elementos pintados (el estado). */
  pintados: ElementoFalso[];
  /** Dispara el cambio de fragmento. */
  cambiaFragmento(hash: string): void;
  /** Cambia el fragmento actual (como si el usuario pegara otro enlace). */
  pegaFragmento(hash: string): void;
  /** Restaura los globales. */
  restaura(): void;
}

export type Respuesta = { status: number; cuerpo: unknown };
