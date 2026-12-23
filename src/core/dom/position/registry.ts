// @contexto INDICE.md · src/core/README.md
/**
 * registry.ts — los enganches de las opciones del popup que `computePosition` no trae de serie.
 *
 * `auto-size` y la flecha viven en módulos aparte (`position/auto-size.ts`, `position/flecha.ts`): se piden
 * con `import()` solo cuando se piden y, al importarse, se registran aquí. `core/position.ts` usa lo que haya
 * registrado; si el módulo todavía no ha llegado, esa llamada va sin la opción (y la pide para la siguiente).
 *
 * Este módulo es diminuto a propósito: lo que se carga con el popup es el módulo de la opción, no esto.
 */
import type { CalculateAutoSize, CalculateArrow } from './registry.schemas.js';

let autoSize: CalculateAutoSize | null = null;
let flecha: CalculateArrow | null = null;

/** Lo llama `core/position/auto-size.ts` al importarse. */
export function registerAutoSize(fn: CalculateAutoSize): void {
  autoSize = fn;
}

/** Lo llama `core/position/flecha.ts` al importarse. */
export function registerArrow(fn: CalculateArrow): void {
  flecha = fn;
}

/** La implementación de `auto-size` ya cargada, o `null` si su módulo todavía no ha llegado. */
export function autoSizeRegistrado(): CalculateAutoSize | null {
  return autoSize;
}

/** La implementación de la flecha ya cargada, o `null` si su módulo todavía no ha llegado. */
export function arrowRegistrada(): CalculateArrow | null {
  return flecha;
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `registerAutoSize` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const registrarAutoSize = registerAutoSize;

/**
 * @deprecated Renombrado a `registerArrow` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const registrarFlecha = registerArrow;

/**
 * @deprecated Renombrado a `arrowRegistrada` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const flechaRegistrada = arrowRegistrada;
