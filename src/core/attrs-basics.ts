// @contexto INDICE.md · src/core/README.md
/**
 * attrs-basics.ts — los ayudantes de atributos y props que el NÚCLEO usa siempre.
 *
 * Viven aparte de `attrs.ts` a propósito: `attrs.ts` se lleva la lista de colores CSS y las rampas de tono
 * (3,7 KB), y un componente que solo necesita esto (como `iswc-icon`) arrastraba el módulo entero en su
 * cierre. Aquí están los mínimos: los nombres de los atributos de estilo y el atributo de texto.
 *
 * `attrs.ts` los reexporta: la API pública del kit no cambia.
 */
import type { StyleAttrMap } from './schemas.ts';

/**
 * Nombres de atributo del mapa, para concatenarlos a `observedAttributes`.
 */
export function styleAttrNames(map: StyleAttrMap): string[] {
  return Object.keys(map || {});
}

/**
 * Atributo de texto: `null`, `undefined` y `''` QUITAN el atributo.
 *
 * Es la semántica correcta cuando "vacío" y "ausente" significan lo mismo
 * para el componente (`label`, `placeholder`, `icon`, `href`…): así el CSS
 * puede usar `:not([label])` sin tener que contemplar `label=""`.
 *
 *   set label(v) { setStringAttr(this, 'label', v); }
 *
 * @param {Element} el
 * @param {string} attr
 * @param {*} value
 */
export function setStringAttr(el: Element, attr: string, value: unknown) {
  if (value == null || value === '') el.removeAttribute(attr);
  else el.setAttribute(attr, String(value));
}

/** Igualdad superficial; arrays y objetos se comparan por contenido para que un refresco idéntico no repinte. */
export function igualesPorContenido(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}
