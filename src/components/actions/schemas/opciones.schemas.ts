// @contexto INDICE.md · src/components/actions/README.md
/**
 * opciones.schemas.ts — tipos de `<iswc-opciones>`.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta scripts/sondas/eventos.ts. */
export type OpcionesEventos = { 'iswc-elegir': { value: string }; 'iswc-abrir': { modo: string }; 'iswc-cerrar': { modo: string } };
