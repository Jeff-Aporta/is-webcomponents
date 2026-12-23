// @contexto INDICE.md · src/core/README.md
/**
 * request-tag.ts — pedir al loader que deje definido un tag.
 *
 * Vive SU SOLO (no en `iswc-element.ts`) porque este módulo NO toca el DOM: los
 * módulos que solo necesitan «que el loader traiga este tag» (la IA, el sistema
 * de controles, el resaltado de código) se importan en Deno SIN navegador, y
 * `iswc-element.ts` extiende `HTMLElement` al cargarse (`HTMLElement is not
 * defined` en un entorno sin DOM).
 *
 * Pide al loader que deje definido un tag, y lo carga si hace falta (puede ser de un plugin del
 * ecosistema: el registro del kit dice de qué repo sale). Sin loader (o sin red) no hace nada: el
 * elemento queda sin definir y la app puede traerlo en su HTML. Es el camino del núcleo para pedir
 * un componente que ya no vive en el kit (protocolo 17): el núcleo NUNCA importa un plugin.
 */
export function requestTag(tag: string): Promise<boolean> {
  const loader = (globalThis as { iswcLoader?: { ensure?: (tag: string) => Promise<boolean> | undefined } }).iswcLoader;
  if (typeof loader?.ensure !== 'function') return Promise.resolve(false);
  try {
    return loader.ensure(tag) ?? Promise.resolve(false);
  } catch {
    return Promise.resolve(false);
  }
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `requestTag` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const pedirTag = requestTag;
