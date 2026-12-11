// @contexto INDICE.md · src/core/README.md
/**
 * notificar.schemas.ts — contratos de `notificar()` (los tipos viven aquí: W54).
 *
 *   TonoAviso      — el tono del aviso (mismo vocabulario que `iswc-toast`).
 *   OpcionesAviso  — qué se dice y cómo se comporta el aviso.
 *   NotificarNativo — el puente opcional de las apps empaquetadas.
 */

/** Tono del aviso (mismo vocabulario que iswc-toast). */
export type TonoAviso = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Opciones del aviso. */
export type OpcionesAviso = {
  body?: string;
  tag?: string;
  tono?: TonoAviso;
  icon?: string;
  soloOculta?: boolean;
  duracion?: number;
  alClic?: () => void;
};

/** Puente nativo opcional (apps empaquetadas). Devuelve true si mostró el aviso. */
export type NotificarNativo = (titulo: string, o: OpcionesAviso) => boolean | Promise<boolean>;
