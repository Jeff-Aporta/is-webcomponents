// @vendor 2026-12-26T21:10:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/src/js/arranque.ts
// @contexto INDICE.md · agents/skills/README.md
/**
 * arranque.ts — el arranque de TODAS las páginas de la app: carga los componentes de la página y la revela.
 *
 * La página dice qué vista es en `<html data-vista="…">`:
 *   (sin atributo)  la app entera: el shell y la vista inicial.
 *   `hola`, …       una vista suelta: sus componentes (`VIEW_TAGS`).
 *   `demo`          la galería: carga sus componentes y revela la página ella; aquí solo se observan los que aparezcan.
 *
 * La página se revela (`data-app-ready`) cuando sus componentes están listos, o a los 6 s pase lo que pase.
 */
import { KIT_TAGS, tagsArranque, VIEW_TAGS } from './kit-tags.ts';

type Cargador = { cargarDeclarativos(): Promise<unknown>; load(...tags: string[]): Promise<unknown>; observar(): Promise<unknown> };

const raiz = document.documentElement;
const vista = raiz.dataset.vista;
const listo = () => raiz.setAttribute('data-app-ready', '');
const limite = setTimeout(() => {
  console.warn('[__PREFIJO__] el arranque excedió 6 s; se revela la página');
  listo();
}, 6000);

/** Componentes que pide la página al arrancar. */
function tagsDeLaPagina(): string[] {
  if (vista === 'demo') return [];
  const vistas: Record<string, readonly string[]> = VIEW_TAGS;
  return [...KIT_TAGS, ...(vista ? vistas[vista] ?? [] : tagsArranque())];
}

try {
  const cargador = (globalThis as { iswcLoader?: Cargador }).iswcLoader;
  if (!cargador) throw new Error('falta iswcLoader');
  await cargador.cargarDeclarativos();
  const tags = tagsDeLaPagina();
  if (tags.length) await cargador.load(...tags);
  await cargador.observar();
} catch (e) {
  console.warn('[__PREFIJO__] arranque', e);
} finally {
  if (vista !== 'demo') {
    clearTimeout(limite);
    listo();
  }
}
