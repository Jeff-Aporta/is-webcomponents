// @contexto INDICE.md · tests/_shared/README.md
/**
 * dom.ts — las guardas que estrechan los dobles de las pruebas a los tipos del DOM.
 *
 * El repo no trae DOM en Deno: las pruebas construyen objetos a mano (un `document` falso, un
 * arbol de nodos, un elemento sin sombra). Cuando una API del kit pide un `HTMLElement`, un
 * `Node` o un `ParentNode` de verdad, el dato se estrecha con una guarda, nunca forzando el
 * tipo a ciegas: el estandar prohibe doblecasts y los unknown.
 *
 * Son guardas de forma, no de contenido: comprueban que el doble tiene lo que la API usa.
 */

/** El doble tiene lo que una API necesita para tratarlo como elemento. */
export function esElemento(v: unknown): v is HTMLElement {
  return typeof v === 'object' && v !== null && 'setAttribute' in v && typeof v.setAttribute === 'function';
}

/** El doble, ya visto como elemento (las APIs del kit piden `HTMLElement`). */
export function comoElemento(v: unknown): HTMLElement {
  if (!esElemento(v)) throw new Error('el doble de elemento no tiene setAttribute');
  return v;
}

/** El doble tiene lo que una API necesita para tratarlo como nodo del arbol. */
export function esNodo(v: unknown): v is Node {
  return typeof v === 'object' && v !== null && 'nodeType' in v && typeof v.nodeType === 'number';
}

/** El doble, ya visto como nodo (las APIs del kit piden `Node`). */
export function comoNodo(v: unknown): Node {
  if (!esNodo(v)) throw new Error('el doble de nodo no tiene nodeType');
  return v;
}

/** El doble tiene lo que una API necesita para tratarlo como raiz consultable. */
export function esRaiz(v: unknown): v is ParentNode {
  return typeof v === 'object' && v !== null && 'querySelectorAll' in v && typeof v.querySelectorAll === 'function';
}

/** El doble, ya visto como raiz (las capas del loader piden `ParentNode`). */
export function comoRaiz(v: unknown): ParentNode {
  if (!esRaiz(v)) throw new Error('el doble de raiz no tiene querySelectorAll');
  return v;
}
