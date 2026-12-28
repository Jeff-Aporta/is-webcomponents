// @contexto INDICE.md · src/core/README.md
/**
 * forma — la memoria de FORMA de una vista: cuántas filas, mesas o cajas tenía la última vez, para reservar ese hueco con
 * esqueletos (`iswc-fx-skeleton`) y que nada salte al cargar. Guarda UN entero de 0 a 200 y nunca datos (ni nombres, ni
 * montos, ni estados). Va aparte de `iswc-storage` para no engordar la base de componentes.
 *
 *   rememberShape('app:emp:mesas', 12)   // iswc:shape:app:emp:mesas = 12
 *   shapeOf('app:emp:mesas', 6)          // 12, o 6 si no hay nada, hay basura o el storage está bloqueado
 *
 * Cuelga de `iswc:`: `clearIswcStorage()` (el botón `<iswc-prefs-clear>`) la borra sin nada más.
 */
import { readIswc, writeIswc } from './iswc-storage.ts';

/** Tope de la memoria de forma. */
export const SHAPE_MAX = 200;
/** Prefijo bajo `iswc:`: la llave completa es `iswc:shape:<app>:<empresa>:<vista>`. */
const SHAPE_PREFIX = 'shape:';

const esForma = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= SHAPE_MAX;

/** Guarda la forma de una vista. `false` si el entero no encaja, falta la clave o no hay storage. */
export function rememberShape(clave: string, n: number): boolean {
  if (!clave || !esForma(n)) return false;
  return writeIswc(SHAPE_PREFIX + clave, String(n));
}

/** La forma guardada, o `porDefecto` si no hay, no encaja (basura, fuera de 0..200) o el storage está bloqueado. */
export function shapeOf(clave: string, porDefecto: number): number {
  const crudo = clave ? readIswc(SHAPE_PREFIX + clave) : null;
  if (crudo === null || !/^\d{1,3}$/.test(crudo)) return porDefecto;
  const n = Number(crudo);
  return esForma(n) ? n : porDefecto;
}
