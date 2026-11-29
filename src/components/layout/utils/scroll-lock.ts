// @contexto INDICE.md · src/components/layout/README.md
/**
 * scroll-lock.ts — el bloqueo de scroll del documento, compartido por los modales del kit.
 *
 * Todo lo que se abre por encima de la página (un dialog, un drawer, una hoja inferior) tiene que
 * dejar de hacer scroll el fondo mientras está abierto. Cada modal cuenta por su cuenta y el scroll
 * vuelve cuando se cierra el ÚLTIMO: por eso el contador es de módulo y no una bandera por
 * instancia (con un dialog y un drawer abiertos a la vez, cada uno suelta el suyo).
 *
 *   bloquearScroll(true)   // al abrir
 *   bloquearScroll(false)  // al cerrar
 *
 * El `overflow` que había antes se guarda y se repone tal cual: una app que ya traía
 * `overflow: auto` (por ejemplo, un contenedor con scroll propio) lo recupera intacto.
 */

/** Cuántos modales tienen bloqueado el scroll ahora mismo. */
let bloqueos = 0;
/** El `overflow` del documento antes del primer bloqueo. */
let overflowPrevio = '';

/** Bloquea (o libera) el scroll del documento. Es un contador: el scroll vuelve al cerrar el último. */
export function bloquearScroll(bloquear: boolean): void {
  if (typeof document === 'undefined') return;
  if (bloquear) {
    if (bloqueos === 0) {
      overflowPrevio = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    bloqueos++;
    return;
  }
  if (bloqueos === 0) return;
  bloqueos--;
  if (bloqueos === 0) document.documentElement.style.overflow = overflowPrevio;
}
