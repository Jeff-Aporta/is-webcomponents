// @contexto INDICE.md · src/styles/README.md
/**
 * paletas-eleccion.ts — la ELECCIÓN del usuario y su persistencia (pieza 2 de 3 de la configuración única de paletas).
 *
 * La elección vive en `iswc:app-cfg` → `palette` (core/app-init). Una paleta que aún no se registró (el plugin carga de
 * forma asíncrona) sigue siendo la elección: no se borra ni se pisa; se aplica en cuanto el plugin la registra
 * (`restaurar`). Solo `guardarEleccion` escribe; el defecto de la app nunca se guarda.
 */
import { guardarAppCfg, leerAppCfg } from '@jeff-aporta/iswc-base/core/app-init.js';
import { existe } from './paletas-catalogo.ts';
import { pintar } from './paletas-aplicar.ts';
import type { EstadoPaletas } from './schemas.ts';

/** Paleta que el usuario guardó (`app-cfg`), conocida o no (`''` si nunca eligió). */
export function eleccionGuardada(): string {
  try { return leerAppCfg().palette ?? ''; } catch { return ''; }
}

/** Deja `value` como elección del usuario. */
export function guardarEleccion(value: string): void {
  guardarAppCfg({ palette: value });
}

/**
 * Tras un alta de paletas: aplica la elección guardada si ya existe en el catálogo (aunque sea de un plugin que llegó
 * tarde) o, sin elección, el defecto de la app. Una elección aún sin registrar queda pendiente: no se toca.
 */
export function restaurar(e: EstadoPaletas): void {
  const guardada = eleccionGuardada();
  if (guardada && existe(guardada)) pintar(guardada);
  else if (!guardada && e.defecto && existe(e.defecto)) pintar(e.defecto);
}
