// @contexto INDICE.md · src/previews/README.md
/**
 * categoria-galeria.ts — el grupo de una ficha en la barra de la galería.
 *
 * La galería agrupa las fichas por su `category`. Una app que quiere sus propios grupos (por módulo de
 * negocio, por ejemplo) pasa `categoriasPorTag` y manda el grupo de cada tag; si no lo manda, manda la
 * `category` de la ficha.
 *
 *   const grupo = categoriaDe({ tag: 'iswc-cart', category: 'cart' }, { 'iswc-cart': 'ventas' }); // 'ventas'
 */
import type { FichaGaleria } from './categoria-galeria.schemas.ts';
/** El grupo de una ficha: el que manda la app (`categoriasPorTag`) o, si no, el de la ficha. */
export function categoriaDe(ficha: FichaGaleria, categoriasPorTag: Record<string, string> = {}): string {
  return categoriasPorTag[ficha.tag] ?? ficha.category ?? '';
}
