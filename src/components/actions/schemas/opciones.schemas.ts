// @contexto INDICE.md · src/components/actions/README.md
/**
 * opciones.schemas.ts — tipos de `<iswc-opciones>`.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta scripts/sondas/eventos.ts. */
export type OpcionesEventos = { 'iswc-elegir': { value: string }; 'iswc-abrir': { modo: string }; 'iswc-cerrar': { modo: string } };

/** Modos de presentación del panel. */
export type ModoOpciones = 'auto' | 'dropdown' | 'modal' | 'drawer';

/** Una opción del panel. */
export type OpcionOpciones = {
  value: string;
  label?: string;
  icon?: string;
  tono?: string;
  disabled?: boolean;
  selected?: boolean;
};

/** Opciones de la confirmación (`confirmar`). */
export type OpcionesConfirmar = {
  titulo?: string;
  mensaje?: string;
  aceptar?: string;
  cancelar?: string;
  tono?: string;
  modo?: ModoOpciones;
};
