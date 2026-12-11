// @contexto INDICE.md · tests/navegador/README.md
/**
 * loader-rafagas.schemas.ts — los tipos de `loader-rafagas.ts` (Zod + `z.infer`).
 */
import type { Peticion } from '../../_shared/schemas/rafagas.schemas.ts';

export type Medida = { peticiones: Peticion[]; cierre: Set<string>; base: string; idb: number; caches: number; github: number; definidos: boolean[]; errores: string[]; tLoad: number };

/**
 * Las bolsas que el script de la pagina y la prueba se cruzan por `window`:
 * los contadores de `indexedDB.open` y `caches.open`, los tags definidos y el
 * instante de la carga. Las declara el propio test (las inicializa antes de medir).
 */
declare global {
  interface Window {
    __idb: number;
    __caches: number;
    __definidos: boolean[];
    __tLoad: number;
  }
}
