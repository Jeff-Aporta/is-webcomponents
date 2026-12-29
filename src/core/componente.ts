// @contexto INDICE.md · src/core/README.md
/**
 * componente.ts — base de los componentes de plugin y de app que reciben `props` y rehacen su contenido al cambiar.
 *
 *   import { define } from '@jeff-aporta/iswc-base/core/iswc-element.min.mjs';
 *   import { Componente, html } from '@jeff-aporta/iswc-base/core/componente.min.mjs';
 *   import css from 'iswc:css';
 *
 *   class MiPanel extends Componente<MiPanelProps> {
 *     static tag = 'app-panel';
 *     static css = css;
 *     static observed = ['titulo'];                      // atributos observados (el molde hace la unión)
 *     static deps = ['iswc-button'];                     // hijos del kit que se piden al loader al conectar
 *     protected override inicial(): MiPanelProps { return { titulo: '' }; }
 *     protected override pintar(root: ShadowRoot, props: MiPanelProps): void { root.append(html`<h2>${props.titulo}</h2>`); }
 *   }
 *   define(MiPanel);
 *
 * Cuál usar: `PropsElement` (core/props-element.ts) valida con un esquema y refleja cada prop como atributo;
 * `Componente` no exige esquema ni crea atributos. Los dos dejan el DOM quieto si las props no cambiaron.
 *
 * Para un elemento suelto, `crearNodo` (core/dom.ts).
 *
 * Avisos por consola, sin romper la pieza: `registrarClaves(tag, esquema)` declara las props de un tag y
 * `instalarVigilanciaAtributos(prefijo)` vigila los atributos de sus tags. Este módulo se comparte entre plugins de
 * la misma página, así que la vigilancia se guarda por prefijo.
 */
import { igualesPorContenido } from './attrs-basics.ts';
import { escapeHtml } from './dom.js';
import { IswcElement } from './iswc-element.js';
import type { EsquemaConClaves } from './schemas.ts';

/* ── Plantillas ─────────────────────────────────────────────── */

const CRUDO = Symbol('html-crudo');
/** HTML de confianza (ya saneado) dentro de `html`. */
export const raw = (valor: unknown) => ({ [CRUDO]: String(valor ?? '') });
const esCrudo = (v: unknown): v is Record<symbol, string> => typeof v === 'object' && v !== null && CRUDO in v;

/**
 * `html` — plantilla etiquetada que devuelve un DocumentFragment.
 *   primitivo → texto escapado · Node/fragmento → se monta tal cual · array → cada elemento
 *   `on<evento>=${fn}` → addEventListener (admite guiones: `oniswc-click`) · `raw(x)` → HTML crudo
 *   `?attr=${bool}` → atributo booleano · null/false/true → nada. El escape por defecto es lo que hace seguro pintar datos de terceros.
 */
export const html = (strings: TemplateStringsArray, ...values: unknown[]): DocumentFragment => {
  const nodos: Node[] = [];
  const handlers: Array<{ evento: string; fn: EventListener }> = [];
  let acc = '';
  for (let i = 0; i < strings.length; i++) {
    acc += strings[i];
    if (i >= values.length) continue;
    const v = values[i];
    // `?attr=${bool}`: atributo booleano (contrato lit). `true` lo escribe vacío; cualquier otro valor lo omite.
    const booleano = acc.match(/\s+\?([\w-]+)=\s*$/);
    if (booleano) {
      acc = acc.slice(0, acc.length - booleano[0].length) + (v === true ? ` ${booleano[1]}` : '');
      continue;
    }
    if (v == null || v === false || v === true) continue;
    const evento = typeof v === 'function' ? acc.match(/\s+on([a-zA-Z][\w-]*)=\s*$/) : null;
    if (evento) {
      acc = `${acc.slice(0, acc.length - evento[0].length)} data-ev-${handlers.length}=""`;
      handlers.push({ evento: evento[1]!.toLowerCase(), fn: v as EventListener });
      continue;
    }
    for (const item of Array.isArray(v) ? v : [v]) {
      if (item == null || item === false || item === true) continue;
      if (item instanceof Node) {
        acc += `<template data-nodo="${nodos.length}"></template>`;
        nodos.push(item);
      } else acc += esCrudo(item) ? item[CRUDO] : escapeHtml(item);
    }
  }
  const t = document.createElement('template');
  t.innerHTML = acc;
  for (const m of [...t.content.querySelectorAll<HTMLElement>('template[data-nodo]')]) {
    m.replaceWith(nodos[Number(m.dataset.nodo)] ?? document.createComment('nodo'));
  }
  // Un atributo por evento: con un solo nombre, el segundo evento del mismo elemento se perdería.
  for (const [i, h] of handlers.entries()) {
    const n = t.content.querySelector(`[data-ev-${i}]`);
    n?.addEventListener(h.evento, h.fn);
    n?.removeAttribute(`data-ev-${i}`);
  }
  return t.content;
};

/* ── Avisos de props y atributos que nadie declara ──────────── */

const CLAVES = new Map<string, ReadonlySet<string>>();

/** Declara las props de un tag: las claves de su `z.object`. Un tag sin registrar no avisa. */
export function registrarClaves(tag: string, esquema: EsquemaConClaves): void {
  CLAVES.set(tag, new Set(Object.keys(esquema.shape)));
}

/** Avisa por consola cada clave de `valor` que el tag no declara. No lanza: la pieza no falla por ello. */
export function revisarProps(tag: string, valor: unknown): void {
  const claves = CLAVES.get(tag);
  if (!claves || !valor || typeof valor !== 'object') return;
  for (const k of Object.keys(valor)) if (!claves.has(k)) console.warn(`[${tag}] prop no identificada: "${k}"`);
}

/** Atributos HTML globales: nunca se avisan como «no identificados». */
const HTML_GLOBAL = new Set([
  'id', 'class', 'style', 'slot', 'part', 'title', 'hidden', 'lang', 'dir', 'role', 'tabindex', 'accesskey',
  'draggable', 'contenteditable', 'spellcheck', 'translate', 'inputmode', 'popover', 'inert', 'autofocus',
  'exportparts', 'is', 'name',
]);

const PREFIJOS = new Set<string>();

function revisarAtributos(nodo: Element): void {
  const tag = nodo.localName;
  if (![...PREFIJOS].some((p) => tag.startsWith(`${p}-`))) return;
  const observados = (customElements.get(tag) as { observedAttributes?: string[] } | undefined)?.observedAttributes ?? [];
  for (const a of nodo.getAttributeNames()) {
    if (HTML_GLOBAL.has(a) || a.startsWith('data-') || a.startsWith('aria-') || observados.includes(a)) continue;
    console.warn(`[${tag}] atributo no identificado: "${a}"`);
  }
}

/**
 * Avisa por consola de los atributos de los tags `<prefijo>-*` que no están en `observedAttributes` ni son
 * `data-*`, `aria-*` o globales. Mira los nodos que se insertan, no sus descendientes. Un solo observador por documento, con los prefijos que se vayan instalando.
 */
export function instalarVigilanciaAtributos(prefijo: string): void {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  const yaVigila = PREFIJOS.size > 0;
  PREFIJOS.add(prefijo);
  if (yaVigila) return;
  new MutationObserver((cambios) => {
    for (const c of cambios) {
      if (c.type === 'attributes' && c.target instanceof Element) revisarAtributos(c.target);
      for (const n of c.addedNodes) if (n instanceof Element) revisarAtributos(n);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true });
}

/* ── Componente con props ───────────────────────────────────── */

/**
 * Molde + `props`. `pintar` rehace el contenido del shadow (las hojas adoptadas sobreviven; el `<style>`/`<link>` de
 * respaldo del molde se conserva) y `parcial` evita el repintado completo cuando devuelve `true` (foco, scroll).
 * Eventos: `this.emit(nombre, detail)` del molde (bubbles + composed), la única forma de emitir.
 */
export class Componente<P extends object = Record<string, never>> extends IswcElement {
  #props: P | null = null;

  /** Props por defecto de la clase. */
  protected inicial(): P {
    return {} as P;
  }

  /** Pinta el contenido completo en `root` (ya vacío). */
  protected pintar(_root: ShadowRoot, _props: P): void {}

  /** Repintado parcial: `true` si ya aplicó el cambio y no hace falta `pintar`. */
  protected parcial(_props: P, _previos: P): boolean {
    return false;
  }

  get props(): P {
    this.#props ??= this.inicial();
    return this.#props;
  }

  set props(v: Partial<P> | null | undefined) {
    revisarProps(this.localName, v);
    const previos = this.props;
    const siguientes = { ...previos, ...(v ?? {}) };
    // Mismo valor → el DOM no se toca: ni parpadea ni pierde el foco.
    const claves = Object.keys(siguientes) as (keyof P)[];
    if (claves.every((k) => igualesPorContenido(previos[k], siguientes[k]))) return;
    this.#props = siguientes;
    if (!this.mounted) return;
    if (this.parcial(this.#props, previos)) return;
    this.#repintar();
  }

  override onConnected(): void {
    this.#rescatarPropsTardias();
    this.#repintar();
  }

  /**
   * Props asignadas ANTES de definir el tag (vistas perezosas) quedan como propiedad propia que sombrea el accesor.
   * Se borran y se mezclan sin repintar (el repintado lo hace `onConnected`).
   */
  #rescatarPropsTardias(): void {
    if (!Object.prototype.hasOwnProperty.call(this, 'props')) return;
    const tardias = (this as { props?: Partial<P> }).props;
    delete (this as { props?: unknown }).props;
    revisarProps(this.localName, tardias);
    this.#props = { ...this.props, ...(tardias ?? {}) };
  }

  #repintar(): void {
    const root = this.shadow;
    if (!root) return;
    for (const n of [...root.childNodes]) {
      if (!(n instanceof HTMLStyleElement) && !(n instanceof HTMLLinkElement)) n.remove();
    }
    this.pintar(root, this.props);
  }
}
