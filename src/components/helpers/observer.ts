// @contexto INDICE.md · src/components/helpers/observer.md
import { emit, IswcElement, define } from '@jeff-aporta/iswc-base/core/iswc-element.js';
import type { ObserverType } from "./schemas/observer.schemas.js";
import css from 'iswc:css';
import type { ObserverEventos } from './schemas/observer.schemas.js';

/**
 * <iswc-observer type="…"> — Web Component genérico para envolver
 * IntersectionObserver / MutationObserver / ResizeObserver.
 *
 * Sustituye a los 3 wrappers individuales que existían antes
 * (iswc-intersection-observer, iswc-mutation-observer, iswc-resize-observer)
 * con un único elemento cuya rama cambia por `type`. Los 3 nombres
 * históricos quedan registrados como alias que resuelven a la misma
 * clase con `type` prefijado en el constructor.
 *
 *   <iswc-observer type="intersection" intersect-class="visible">
 *     <div>…</div>
 *   </iswc-observer>
 *
 *   <iswc-observer type="mutation" attr="class open" child-list>
 *     <div>…</div>
 *   </iswc-observer>
 *
 *   <iswc-observer type="resize">
 *     <div>…</div>
 *   </iswc-observer>
 *
 * Atributos comunes
 *   type      intersection | mutation | resize     (obligatorio en <iswc-observer>)
 *   disabled  boolean — desconecta el observer sin destruir el elemento.
 *
 * Atributos por tipo
 *   intersection  intersect-class  string — clase a togglear en cada hijo
 *                  once             boolean — deja de observar tras la primera
 *                  root             string — selector del root (default viewport)
 *                  root-margin      string — ej. "10px 20px"
 *                  threshold        number 0–1
 *
 *   mutation       attr             string — filtro de atributos
 *                  child-list       boolean (default true)
 *                  character-data   boolean
 *
 *   resize         (sin parámetros extra)
 *
 * Eventos
 *   type="intersection"  iswc-intersect  detail: { entry }
 *   type="mutation"      iswc-mutate     detail: { records }
 *   type="resize"        iswc-resize     detail: { entries }
 *
 * Slots: default — los elementos a observar (en intersection/resize) o el
 *        subárbol a vigilar (en mutation).
 * Parts: ninguno. display:contents en el host.
 */

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = `
  <div class="base" part="base">
    <slot></slot>
  </div>
`;

const OBSERVED = [
  'type', 'disabled', 'label', 'labelledby',
  // intersection
  'intersect-class', 'once', 'root', 'root-margin', 'threshold',
  // mutation
  'attr', 'child-list', 'character-data',
];

class ObserverElement extends IswcElement {
  static override tag = 'iswc-observer';
  declare static events: ObserverEventos;
  static override css = css;
  static override observed = OBSERVED;

  #observer: IntersectionObserver | MutationObserver | ResizeObserver | null = null;
  #mounted = false;
  #slot!: HTMLSlotElement;

  constructor() {
    super();
    const shadow = this.shadowRoot!;
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#slot = shadow.querySelector<HTMLSlotElement>('slot')!;
  }

  override connectedCallback(): void {
    this.#mounted = true;
    this.#slot.addEventListener('slotchange', this.#onSlotChange);
    this.#syncAria();
    this.#setup();
  }

  override disconnectedCallback(): void {
    this.#slot.removeEventListener('slotchange', this.#onSlotChange);
    this.#teardown();
    // Anular referencia al observer: aunque `disconnect()` ya corta el
    // callback, liberar el campo permite al GC reclamar el observer aunque
    // el nodo siga vivo (caso típico: reasignación de un slot vacío).
    this.#observer = null;
  }

  override attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (!this.#mounted || oldVal === newVal) return;
    if (name === 'label' || name === 'labelledby') {
      this.#syncAria();
      return;
    }
    this.#setup();
  }

  // ---- type ----
  get type(): ObserverType {
    const v = this.getAttribute('type');
    return ['intersection', 'mutation', 'resize'].includes(v as string) ? (v as ObserverType) : 'intersection';
  }
  set type(v: ObserverType | null | undefined) {
    if (v == null) this.removeAttribute('type');
    else this.setAttribute('type', v);
  }

  get disabled(): boolean { return this.hasAttribute('disabled'); }
  set disabled(v: boolean) { this.toggleAttribute('disabled', !!v); }

  /**
   * Etiqueta del landmark (proposals g09 — `role=region` + `aria-label`).
   * Solo se aplica `role="region"` cuando hay `label` o `labelledby`
   * (norma ARIA: un `region` sin nombre accesible no aporta landmark y
   * solo contamina el mapa de nodos).
   */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(v: string) {
    if (v == null || v === '') this.removeAttribute('label');
    else this.setAttribute('label', String(v));
  }

  get labelledby(): string {
    return this.getAttribute('labelledby') ?? '';
  }
  set labelledby(v: string) {
    if (v == null || v === '') this.removeAttribute('labelledby');
    else this.setAttribute('labelledby', String(v));
  }

  #syncAria(): void {
    const label = this.label.trim();
    const labelledby = this.labelledby.trim();
    // Predicado ARIA: region requiere nombre accesible.
    if (label || labelledby) {
      this.setAttribute('role', 'region');
      if (label) {
        this.setAttribute('aria-label', label);
      } else {
        // labelledby: preferimos el id para que screen readers resuelvan
        // el texto dinámicamente si cambia.
        this.removeAttribute('aria-label');
      }
      if (labelledby) {
        this.setAttribute('aria-labelledby', labelledby);
      } else {
        this.removeAttribute('aria-labelledby');
      }
    } else {
      this.removeAttribute('role');
      this.removeAttribute('aria-label');
      this.removeAttribute('aria-labelledby');
    }
  }

  // ---- privados ----
  #onSlotChange = (): void => {
    // El observer de mutación vigila el host, no los hijos: reconectarlo en
    // cada slotchange sólo perdería registros pendientes.
    if (this.#mounted && this.type !== 'mutation') this.#setup();
  };

  #teardown(): void {
    this.#observer?.disconnect();
    this.#observer = null;
  }

  /** Root del IO: closest (ancestro) → getRootNode (shadow) → document. */
  #resolveIntersectionRoot(): Element | null {
    const rootSel = (this.getAttribute('root') || '').trim();
    if (!rootSel) return null;
    try {
      const viaClosest = this.closest(rootSel);
      if (viaClosest) return viaClosest;
    } catch {
      /* selector inválido para closest */
    }
    const scope = this.getRootNode();
    if (scope instanceof Document || scope instanceof ShadowRoot) {
      const viaScope = scope.querySelector<HTMLElement>(rootSel);
      if (viaScope) return viaScope;
    }
    return document.querySelector<HTMLElement>(rootSel);
  }

  #setupIntersection(): void {
    const root = this.#resolveIntersectionRoot();
    const margin = this.getAttribute('root-margin') || '0px';
    const threshRaw = this.getAttribute('threshold');
    const threshold = threshRaw != null && threshRaw !== '' ? parseFloat(threshRaw) : 0;
    const once = this.hasAttribute('once');
    const cls = this.getAttribute('intersect-class') || '';

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (cls && entry.target instanceof Element) {
          entry.target.classList.toggle(cls, entry.isIntersecting);
        }
        emit(this, 'iswc-intersect', { entry });
        if (once && entry.isIntersecting) {
          io.unobserve(entry.target);
        }
      }
    }, { root, rootMargin: margin, threshold });

    this.#observer = io;
    for (const child of this.children) io.observe(child);
  }

  #setupMutation(): void {
    const attrRaw = this.getAttribute('attr');
    const attrFilter = attrRaw && attrRaw.trim() ? attrRaw.trim() : null;
    const childList = this.hasAttribute('child-list')
      || (!this.hasAttribute('character-data') && !this.hasAttribute('attr'));
    const charData = this.hasAttribute('character-data');

    const opts: MutationObserverInit = {
      childList,
      characterData: charData,
      subtree: true,
      attributes: this.hasAttribute('attr') && !!attrFilter,
      attributeFilter: attrFilter ? attrFilter.split(/\s+/).filter(Boolean) : undefined,
    };

    const mo = new MutationObserver((records) => {
      emit(this, 'iswc-mutate', { records });
    });

    mo.observe(this, opts);
    this.#observer = mo;
  }

  #setupResize(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      emit(this, 'iswc-resize', { entries });
    });
    for (const child of this.children) ro.observe(child);
    this.#observer = ro;
  }

  #setup(): void {
    this.#teardown();
    if (this.disabled) return;
    switch (this.type) {
      case 'mutation':
        this.#setupMutation();
        break;
      case 'resize':
        this.#setupResize();
        break;
      case 'intersection':
      default:
        this.#setupIntersection();
    }
  }
}

define(ObserverElement, 'IswcObserver');

/**
 * Colore con `type` prefijado al construir. Usada por los wrappers
 * históricos (intersection-observer, mutation-observer, resize-observer).
 * `tag` es el `static tag` con el que el wrapper la registra (`define(clase)`).
 */
export function createObserverElement(defaultType: ObserverType, tag = '') {
  class PrefixedObserver extends ObserverElement {
    static override tag = tag;
    override connectedCallback(): void {
      // El `type` por defecto se escribe al conectar, NO en el constructor: un elemento
      // creado por script no puede traer atributos cuando su constructor termina. Blink los
      // descarta y avisa con un NotSupportedError sin capturado ('The result must not have
      // attributes'). Si el autor puso su `type`, manda el suyo.
      if (!this.hasAttribute('type')) this.setAttribute('type', defaultType);
      super.connectedCallback();
    }
  }
  return PrefixedObserver;
}
