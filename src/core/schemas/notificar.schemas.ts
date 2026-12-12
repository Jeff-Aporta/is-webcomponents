// @contexto INDICE.md · src/core/README.md
/**
 * notificar.schemas.ts — tipos de `core/notificar.ts` (el aviso multi-canal).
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

/** Puente nativo opcional (apps empaquetadas). Devuelve true si mostro el aviso. */
export type NotificarNativo = (titulo: string, o: OpcionesAviso) => boolean | Promise<boolean>;
