// @contexto INDICE.md · src/components/helpers/popover.md
import { emit, IswcElement, define } from '@jeff-aporta/iswc-base/core/base/iswc-element.js';
import { withStyleAttrs } from '@jeff-aporta/iswc-base/core/dom/attrs.js';

import './floating.js';
import type { FloatingElement, PopoverEvents } from './schemas.ts';
import css from 'iswc:css';

/**
 * <iswc-popover> — panel flotante con contenido interactivo, anclado vía `for`.
 *
 * Es el wrapper de alto nivel sobre `<iswc-floating>` (el building block de
 * posicionamiento). Popover añade: anchor declarativo por id, ciclo de
 * vida (mostrar / ocultar), accesibilidad del ancla (aria-haspopup +
 * aria-expanded), `data-popover="close"` en hijos para cerrar y la marca
 * de "panel activo global" para que sólo haya un popover visible a la vez.
 *
 * API publica: solo `<iswc-popover>`. El tag `iswc-popup` ya no existe ni como alias.
 *
 * Atributos: for, open, placement, distance, skidding, without-arrow,
 *        strategy, flip, shift, arrow, auto-size, boundary,
 *        flip-fallback-placements, flip-fallback-strategy,
 *        flip-padding, shift-padding, auto-size-padding
 * Propiedades: anchor (Element | string | VirtualElement)
 * Métodos: show(), hide(), reposition()
 * Eventos: iswc-show, iswc-after-show, iswc-hide, iswc-after-hide (cancelables),
 *         iswc-reposition { placement, x, y }, iswc-hover-bridge { hovering }
 * CSS parts: ::part(body) ::part(dialog) ::part(popup) ::part(arrow)
 *        ::part(hover-bridge) ::part(anchor)
 * Propiedades CSS: --iswc-popover-max-width --iswc-popover-arrow-size --iswc-popover-show-duration --iswc-popover-hide-duration
 *        --auto-size-available-width --auto-size-available-height
 * Custom states: :state(open)
 * data-popover="close" en hijos cierra el popover.
 */

// ── Subset del contrato público de <iswc-floating> que este wrapper consume ──

(() => {
  let openPopover: IswcPopover | null = null;

  const TEMPLATE = document.createElement('template');
  TEMPLATE.innerHTML = /* html */ `
    <iswc-floating
      part="popup"
      class="popup"
      exportparts="popup:popup__popup, arrow:popup__arrow, hover-bridge:popup__hover-bridge"
      strategy="fixed"
      flip
      shift
      arrow
      placement="top"
      distance="8"
    >
      <div part="dialog" class="dialog" role="dialog" aria-modal="false" hidden>
        <div part="body" class="body"><slot></slot></div>
      </div>
    </iswc-floating>
  `;

  // Atributos que se delegan literalmente al `<iswc-floating>` interno. Cualquiera
  // que el building block entienda y que `iswc-popover` no reinterpretó.
  const POPUP_DELEGATED: readonly string[] = [
    'placement', 'distance', 'skidding', 'without-arrow', 'strategy',
    'flip', 'shift', 'auto-size', 'boundary',
    'flip-fallback-placements', 'flip-fallback-strategy',
    'flip-padding', 'shift-padding', 'auto-size-padding',
    'margin-em', 'fit',
  ];

  const OBSERVED: readonly string[] = ['for', 'open', ...POPUP_DELEGATED];

  class IswcPopover extends withStyleAttrs(IswcElement) {
    static override tag = 'iswc-popover';
    declare static events: PopoverEvents;
    static override css = css;
    static override observed = [...OBSERVED, 'max-width', 'arrow-size', 'show-duration', 'hide-duration'];

    // `internals` existe en cualquier HTMLElement con `attachInternals`
    // declarado en el prototipo del custom element. El kit no usa
    // `attachInternals` directamente aquí, pero `ElementInternals` lo expone
    // a través de `HTMLElement.internals`.
    declare internals: ElementInternals | undefined;

    #popup!: FloatingElement;
    #dialog!: HTMLElement;
    #anchor: HTMLElement | null = null;
    #mounted = false;

    constructor() {
      super();
      const shadow = this.shadowRoot!;
      shadow.appendChild(TEMPLATE.content.cloneNode(true));
      this.#popup = shadow.querySelector<HTMLElement>('iswc-floating') as FloatingElement;
      this.#dialog = shadow.querySelector<HTMLElement>('.dialog')!;

      this.#dialog.addEventListener('click', (e: Event) => {
        const target = e.target;
        if (!(target instanceof Element)) return;
        const closer = target.closest('[data-popover="close"]');
        if (closer) this.hide();
      });
    }

    override connectedCallback(): void {
      super.connectedCallback();
      this.#mounted = true;
      this.#syncPopup();
      this.#bindAnchor();
      if (this.open) this.#doShow(true);
    }

    override disconnectedCallback(): void {
      this.#mounted = false;
      this.#unbindAnchor();
      if (openPopover === this) openPopover = null;
      document.removeEventListener('pointerdown', this.#onDocPointer, true);
      document.removeEventListener('keydown', this.#onDocKey, true);
    }

    override attributeChangedCallback(name: string, _oldVal: string | null, _newVal: string | null): void {
      super.attributeChangedCallback(name, _oldVal, _newVal);
      if (!this.#mounted) return;
      if (name === 'for') this.#bindAnchor();
      else if (name === 'open') {
        if (this.open) {
          this.#doShow();
        } else {
          this.#doHide();
        }
      } else this.#syncPopup();
    }

    // ── API pública ───────────────────────────────────────────────────────
    get open(): boolean { return this.hasAttribute('open'); }
    set open(v) { this.toggleAttribute('open', !!v); }

    get for(): string { return this.getAttribute('for') || ''; }
    set for(v) { v ? this.setAttribute('for', v) : this.removeAttribute('for'); }

    get anchor(): unknown { return this.#popup.anchor; }
    set anchor(v) { this.#popup.anchor = v; }

    show(): void { this.open = true; }
    hide(): void { this.open = false; }
    reposition(): void { this.#popup.reposition(); }

    // ── Delegados al popup interno ───────────────────────────────────────
    get placement(): string { return this.#popup.placement; }
    set placement(v) { this.#popup.placement = v; }

    get distance(): number { return this.#popup.distance; }
    set distance(v) { this.#popup.distance = v; }

    get skidding(): number { return this.#popup.skidding; }
    set skidding(v) { this.#popup.skidding = v; }

    get withoutArrow(): boolean { return !this.#popup.arrow; }
    set withoutArrow(v) { this.#popup.arrow = !v; }

    get strategy(): string { return this.#popup.strategy; }
    set strategy(v) { this.#popup.strategy = v; }

    get flip(): boolean { return this.#popup.flip; }
    set flip(v) { this.#popup.flip = v; }

    get shift(): boolean { return this.#popup.shift; }
    set shift(v) { this.#popup.shift = v; }

    get arrow(): boolean { return this.#popup.arrow; }
    set arrow(v) { this.#popup.arrow = v; }

    get autoSize(): string | boolean { return this.#popup.autoSize; }
    set autoSize(v) { this.#popup.autoSize = v; }

    get boundary(): string { return this.#popup.boundary; }
    set boundary(v) { this.#popup.boundary = v; }

    get flipFallbackPlacements(): string { return this.#popup.flipFallbackPlacements; }
    set flipFallbackPlacements(v) { this.#popup.flipFallbackPlacements = v; }

    get flipFallbackStrategy(): string { return this.#popup.flipFallbackStrategy; }
    set flipFallbackStrategy(v) { this.#popup.flipFallbackStrategy = v; }

    get flipPadding(): number { return this.#popup.flipPadding; }
    set flipPadding(v) { this.#popup.flipPadding = v; }

    get shiftPadding(): number { return this.#popup.shiftPadding; }
    set shiftPadding(v) { this.#popup.shiftPadding = v; }

    get autoSizePadding(): number { return this.#popup.autoSizePadding; }
    set autoSizePadding(v) { this.#popup.autoSizePadding = v; }

    get hoverBridge(): boolean { return this.#popup.hoverBridge; }
    set hoverBridge(v) { this.#popup.hoverBridge = v; }

    // ── Privados ──────────────────────────────────────────────────────────
    #syncPopup(): void {
      this.#popup.placement = this.getAttribute('placement') || 'top';
      this.#popup.distance = this.hasAttribute('distance')
        ? (Number(this.getAttribute('distance')) || 0)
        : 8;
      this.#popup.skidding = Number(this.getAttribute('skidding')) || 0;
      this.#popup.arrow = !this.hasAttribute('without-arrow');
      this.#popup.strategy = this.getAttribute('strategy') || 'fixed';
      // FILOSOFIA (13-dic-2026): el panel se voltea y se desplaza para quedar COMPLETO en la ventana.
      // Encendido por defecto; se apaga con flip="false" / shift="false".
      this.#popup.flip = this.getAttribute('flip') !== 'false';
      this.#popup.shift = this.getAttribute('shift') !== 'false';
      this.#popup.boundary = this.getAttribute('boundary') === 'scroll' ? 'scroll' : 'viewport';
      const auto = this.getAttribute('auto-size');
      if (auto) {
        this.#popup.autoSize = auto;
      } else {
        this.#popup.removeAttribute('auto-size');
      }
      const fallbacks = this.getAttribute('flip-fallback-placements');
      if (fallbacks) {
        this.#popup.flipFallbackPlacements = fallbacks;
      } else {
        this.#popup.removeAttribute('flip-fallback-placements');
      }
      const fbStrategy = this.getAttribute('flip-fallback-strategy');
      if (fbStrategy) {
        this.#popup.flipFallbackStrategy = fbStrategy;
      } else {
        this.#popup.removeAttribute('flip-fallback-strategy');
      }
      // Subset mutable de FloatingElement — sólo las props con setter público
      // que delegamos por nombre.
      type MutableProp = 'flipPadding' | 'shiftPadding' | 'autoSizePadding';
      const tuple: ReadonlyArray<readonly [string, MutableProp]> = [
        ['flip-padding', 'flipPadding'],
        ['shift-padding', 'shiftPadding'],
        ['auto-size-padding', 'autoSizePadding'],
      ];
      for (const [attr, prop] of tuple) {
        const v = this.getAttribute(attr);
        if (v != null) {
          (this.#popup[prop] as string | number) = v;
        } else {
          this.#popup.removeAttribute(attr);
        }
      }
      // Margen contra el borde de la ventana (em) y recorte al espacio disponible.
      for (const attr of ['margin-em', 'fit'] as const) {
        const v = this.getAttribute(attr);
        if (v != null) this.#popup.setAttribute(attr, v);
        else this.#popup.removeAttribute(attr);
      }
    }

    #bindAnchor(): void {
      this.#unbindAnchor();
      if (!this.for) return;
      const root = this.getRootNode();
      const el = (root instanceof Document || root instanceof ShadowRoot)
        ? root.getElementById(this.for)
        : document.getElementById(this.for);
      if (!el) {
        console.warn(`[iswc-popover] El ancla #${this.for} debe existir en el DOM antes de conectar.`);
        return;
      }
      this.#anchor = el;
      this.#popup.anchor = el;
      el.addEventListener('click', this.#onAnchorClick);
      el.setAttribute('aria-haspopup', 'dialog');
      el.setAttribute('aria-expanded', String(this.open));
      // El dialogo se nombra con su ancla (es su disparador).
      this.#nombrarDialogo(el);
    }

    #unbindAnchor(): void {
      if (!this.#anchor) return;
      this.#anchor.removeEventListener('click', this.#onAnchorClick);
      this.#anchor = null;
      this.#dialog.removeAttribute('aria-label');
    }

    /** Nombre accesible del dialogo: el de su ancla (aria-label, title o texto). */
    #nombrarDialogo(ancla: HTMLElement): void {
      const nombre = ancla.getAttribute('aria-label') || ancla.getAttribute('title') ||
        (ancla.textContent || '').trim();
      if (nombre) {
        this.#dialog.setAttribute('aria-label', nombre);
      } else {
        this.#dialog.removeAttribute('aria-label');
      }
    }

    #onAnchorClick = (e: PointerEvent): void => {
      e.preventDefault();
      this.open = !this.open;
    };

    #onDocPointer = (e: PointerEvent): void => {
      if (!this.open) return;
      const path = e.composedPath();
      if (path.includes(this) || (this.#anchor && path.includes(this.#anchor))) return;
      this.hide();
    };

    #onDocKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && this.open) this.hide();
    };

    #setOpenState(on: boolean): void {
      try {
        if (on) {
          this.internals?.states?.add?.('open');
        } else {
          this.internals?.states?.delete?.('open');
        }
      } catch { /* noop */ }
      if (this.#anchor) this.#anchor.setAttribute('aria-expanded', String(on));
    }

    #doShow(silent?: boolean): void {
      if (!silent) {
        const ev = new CustomEvent('iswc-show', { bubbles: true, composed: true, cancelable: true });
        if (!this.dispatchEvent(ev)) {
          this.removeAttribute('open');
          return;
        }
      }
      if (openPopover && openPopover !== this) openPopover.hide();
      openPopover = this;

      this.#popup.active = true;
      this.#dialog.hidden = false;
      this.#setOpenState(true);
      this.#popup.reposition();

      const autofocus = this.querySelector<HTMLElement>('[autofocus]');
      autofocus?.focus?.();

      document.addEventListener('pointerdown', this.#onDocPointer, true);
      document.addEventListener('keydown', this.#onDocKey, true);
      emit(this, 'iswc-after-show');
    }

    #doHide(silent?: boolean): void {
      if (!silent) {
        const ev = new CustomEvent('iswc-hide', { bubbles: true, composed: true, cancelable: true });
        if (!this.dispatchEvent(ev)) {
          this.setAttribute('open', '');
          return;
        }
      }
      this.#popup.active = false;
      this.#dialog.hidden = true;
      this.#setOpenState(false);
      if (openPopover === this) openPopover = null;
      document.removeEventListener('pointerdown', this.#onDocPointer, true);
      document.removeEventListener('keydown', this.#onDocKey, true);
      this.#anchor?.focus?.();
      emit(this, 'iswc-after-hide');
    }
  }

  define(IswcPopover, 'IswcPopover');

})();
