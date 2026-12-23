// @contexto INDICE.md · src/core/README.md
/**
 * hover-bridge.ts — el puente de hover del popup: la franja invisible que cubre el hueco entre el ancla y
 * el cuerpo del popup, para que el puntero no se pierda al cruzar.
 *
 * Módulo aparte a propósito: solo lo pide quien usa la opción `hover-bridge` (`<iswc-floating>`), con
 * `import()`, y por eso no entra en el cierre de los popups que no la usan.
 */
import type { PuenteCaja, PuenteEntrada } from './hover-bridge.schemas.js';

/**
 * Caja del puente, o `null` si no hay hueco que cubrir (ancla y popup pegados).
 */
export function calculatePuente(e: PuenteEntrada): PuenteCaja | null {
  if (e.distance <= 0) return null;
  const a = e.anchor;
  const side = e.placement.split('-')[0];
  let top: number;
  let left: number;
  let width: number;
  let height: number;
  if (side === 'top') {
    top = a.top - e.distance;
    left = Math.min(a.left, e.popupLeft);
    width = Math.max(a.right, e.popupLeft + e.popupWidth) - left;
    height = e.distance;
  } else if (side === 'bottom') {
    top = a.bottom;
    left = Math.min(a.left, e.popupLeft);
    width = Math.max(a.right, e.popupLeft + e.popupWidth) - left;
    height = e.distance;
  } else if (side === 'left') {
    left = a.left - e.distance;
    top = Math.min(a.top, e.popupTop);
    width = e.distance;
    height = Math.max(a.bottom, e.popupTop + e.popupHeight) - top;
  } else {
    left = a.right;
    top = Math.min(a.top, e.popupTop);
    width = e.distance;
    height = Math.max(a.bottom, e.popupTop + e.popupHeight) - top;
  }
  if (e.strategy === 'fixed') {
    const dx = e.popupLeft - e.left;
    const dy = e.popupTop - e.top;
    top -= dy;
    left -= dx;
  } else {
    top += e.scrollY;
    left += e.scrollX;
  }
  return { top, left, width: Math.max(0, width), height: Math.max(0, height) };
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `calculatePuente` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const calcularPuente = calculatePuente;
