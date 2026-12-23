// @contexto INDICE.md · src/components/helpers/floating.md
import { emit, IswcElement, define } from '@jeff-aporta/iswc-base/core/base/iswc-element.js';
import { withStyleAttrs } from '@jeff-aporta/iswc-base/core/dom/attrs.js';

import { computePosition, PLACEMENTS, isVirtualElement } from '@jeff-aporta/iswc-base/core/dom/position.js';
import type { AnchorLike, ComputePositionResult } from '@jeff-aporta/iswc-base/core/base/schemas.ts';
import type { FloatingEvents } from './schemas.ts';
import type { PuenteCaja, PuenteEntrada } from '@jeff-aporta/iswc-base/core/dom/position/hover-bridge.schemas.js';
import css from 'iswc:css';

/**
 * <iswc-floating> — building block interno de posicionamiento anclado.
 *
 * No es API pública: úsalo solo desde `<iswc-popover>` / `<iswc-tooltip>`.
 * Para UI de producto usa siempre `<iswc-popover>`.
 *
 * Slots: anchor | default (contenido)
 * Atributos: active, placement, distance, skidding, strategy, flip, shift,
 *        arrow, arrow-placement, arrow-padding, auto-size, boundary,
 *        hover-bridge, flip-fallback-placements, flip-fallback-strategy,
 *        flip-padding, shift-padding, auto-size-padding, anchor (id externo)
 *
 * Propiedades: anchor (Element | string | VirtualElement)
 * Métodos: reposition()
 * Eventos: iswc-reposition  { placement, x, y }
 *         iswc-hover-bridge { hovering }
 * CSS parts: ::part(popup) ::part(arrow) ::part(hover-bridge) ::part(anchor)
 */

(() => {
  /** Convierte em a px con la fuente del elemento (fallback 16px). */
  const emPx = (el: Element, em: number): number => {
    const fs = parseFloat(getComputedStyle(el).fontSize);
    return em * (Number.isFinite(fs) && fs > 0 ? fs : 16);
  };

  /** Lee una medida de un atributo: número (px) o texto con unidad (`0.5em`). */
  const parseMedida = (valor: string | null, el: Element): number => {
    const txt = (valor ?? '').trim();
    if (!txt) return 0;
    if (txt.endsWith('em')) return emPx(el, parseFloat(txt) || 0);
    const n = Number(txt);
    return Number.isFinite(n) ? n : 0;
  };

  /** Lee `--iswc-floating-arrow-size` en px. `parseFloat('0.375rem')` devolvía 0.375 y rompía la flecha. */
  const arrowSizePx = (el: Element): number => {
    const raw = getComputedStyle(el).getPropertyValue('--iswc-floating-arrow-size').trim();
    if (!raw) return 8;
    const n = parseFloat(raw);
    if (!Number.isFinite(n) || n <= 0) return 8;
    if (raw.endsWith('rem')) {
      return n * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    }
    if (raw.endsWith('em')) {
      return n * (parseFloat(getComputedStyle(el).fontSize) || 16);
    }
    return n;
  };

  const TEMPLATE = document.createElement('template');
  TEMPLATE.innerHTML = /* html */ `
    <div class="base" part="base">
      <slot name="anchor" class="anchor-slot" part="anchor"></slot>
      <div class="popup" part="popup" hidden>
        <div class="content" part="content"><slot></slot></div>
        <div class="arrow" part="arrow" hidden></div>
      </div>
      <div class="hover-bridge" part="hover-bridge" hidden></div>
    </div>
  `;

  const OBSERVED = [
    'active', 'placement', 'distance', 'skidding', 'strategy',
    'flip', 'shift', 'arrow', 'arrow-placement', 'arrow-padding',
    'auto-size', 'boundary', 'hover-bridge',
    'flip-fallback-placements', 'flip-fallback-strategy',
    'flip-padding', 'shift-padding', 'auto-size-padding', 'margin-em', 'fit', 'anchor',
    'modal', 'label', 'labelledby',
  ];

  class IswcFloating extends withStyleAttrs(IswcElement) {
    static override tag = 'iswc-floating';
    declare static events: FloatingEvents;
    static override css = css;

    static override observed = [...OBSERVED, 'arrow-size', 'show-duration', 'hide-duration'];

    #popup!: HTMLElement;
    #arrow!: HTMLElement;
    #bridge!: HTMLElement;
    #anchorSlot!: HTMLElement;
    #anchorEl: Element | null = null;
    #anchorRef: AnchorLike | null = null;
    #mounted = false;
    #ro: ResizeObserver | null = null;
    /** Observador del Tamaño del panel (su contenido puede llegar tarde). */
    #roPanel: ResizeObserver | null = null;
    /** Ultimo tamaño medido del panel (para no recolocarlo si no cambio de verdad). */
    #lastAncho = 0;
    #lastAlto = 0;
    #raf = 0;
    #measuring = false;
    #bridgeBound = false;
    #lastActive: HTMLElement | null = null;
    /** Módulos de opciones ya cargados (flecha, auto-size, puente de hover). */
    #options = new Set<string>();
    /** Cargas en curso de los módulos de opciones (clave → promesa). */
    #cargasOptions = new Map<string, Promise<void>>();
    /** Colocación del puente de hover (viene del módulo aparte `position/hover-bridge.ts`). */
    #calculatePuente: ((entrada: PuenteEntrada) => PuenteCaja | null) | null = null;

    constructor() {
      super();
      const shadow = this.shadowRoot!;
      shadow.appendChild(TEMPLATE.content.cloneNode(true));
      this.#popup = shadow.querySelector<HTMLElement>('.popup')!;
      this.#arrow = shadow.querySelector<HTMLElement>('.arrow')!;
      this.#bridge = shadow.querySelector<HTMLElement>('.hover-bridge')!;
      this.#anchorSlot = shadow.querySelector<HTMLElement>('.anchor-slot')!;
      this.#anchorSlot.addEventListener('slotchange', () => this.#resolveAnchor());
    }

    override connectedCallback(): void {

      super.connectedCallback();
      this.#mounted = true;
      this.#resolveAnchor();
      this.#syncActive();
      // Las opciones del popup (flecha, auto-size y puente de hover) se piden al conectar: si se pidieran al
      // abrir, el popup tardaría lo que tarden en llegar.
      void this.#requestOptions();
      // Listeners de teclado globales: solo cuando es modal — propuesta g09.
      // Capturamos fase para que Escape cierre ANTES de que el evento llegue
      // al árbol del popup (que podría tener otros handlers).
      if (this.modal) {
        document.addEventListener('keydown', this.#onModalKeydown, true);
      }
    }

    override disconnectedCallback(): void {
      this.#mounted = false;
      this.#teardown();
      document.removeEventListener('keydown', this.#onModalKeydown, true);
      this.#releaseTrap();
    }

    override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {

      super.attributeChangedCallback(name, oldValue, newValue);
      if (!this.#mounted) return;
      if (name === 'active') this.#syncActive();
      else if (name === 'anchor') this.#resolveAnchor();
      else if (name === 'modal' || name === 'label' || name === 'labelledby') {
        // Atributos ARIA: no requieren reposition, solo reaplicar sync.
        this.#syncModalAria();
      }
      else if (this.active) this.reposition();
    }

    get active() { return this.hasAttribute('active'); }
    set active(v) { this.toggleAttribute('active', !!v); }

    get placement(): string {
      const v = this.getAttribute('placement') || 'top';
      return PLACEMENTS.includes(v as never) ? v : 'top';
    }
    set placement(v: string) { this.setAttribute('placement', v); }

    get distance() { return Number(this.getAttribute('distance')) || 0; }
    set distance(v) { this.setAttribute('distance', String(v)); }

    get skidding() { return Number(this.getAttribute('skidding')) || 0; }
    set skidding(v) { this.setAttribute('skidding', String(v)); }

    get strategy() {
      const v = this.getAttribute('strategy');
      return v === 'fixed' ? 'fixed' : 'absolute';
    }
    set strategy(v) { this.setAttribute('strategy', v === 'fixed' ? 'fixed' : 'absolute'); }

    /**
     * Voltear el panel cuando no cabe (filosofía 13-dic-2026): ENCENDIDO por defecto.
     * Se apaga con `flip="false"` (no por ausencia del atributo).
     */
    get flip(): boolean {
      const v = this.getAttribute('flip');
      return v === null ? true : v !== 'false';
    }
    set flip(v: boolean) {
      this.setAttribute('flip', v ? '' : 'false');
    }

    /** Desplazar el panel en x/y para que quede entero en el viewport: ENCENDIDO por defecto. */
    get shift(): boolean {
      const v = this.getAttribute('shift');
      return v === null ? true : v !== 'false';
    }
    set shift(v: boolean) {
      this.setAttribute('shift', v ? '' : 'false');
    }

    get arrow() { return this.hasAttribute('arrow'); }
    set arrow(v) { this.toggleAttribute('arrow', !!v); }

    get arrowPlacement() { return this.getAttribute('arrow-placement') || 'anchor'; }
    set arrowPlacement(v) { this.setAttribute('arrow-placement', v); }

    get arrowPadding() { return Number(this.getAttribute('arrow-padding')) || 10; }
    set arrowPadding(v) { this.setAttribute('arrow-padding', String(v)); }

    get autoSize(): '' | 'horizontal' | 'vertical' | 'both' {
      const v = this.getAttribute('auto-size');
      return ['horizontal', 'vertical', 'both'].includes(v ?? '') ? (v as 'horizontal' | 'vertical' | 'both') : '';
    }
    set autoSize(v: '' | 'horizontal' | 'vertical' | 'both') {
      if (!v) this.removeAttribute('auto-size');
      else this.setAttribute('auto-size', v);
    }

    get boundary() {
      return this.getAttribute('boundary') === 'scroll' ? 'scroll' : 'viewport';
    }
    set boundary(v) { this.setAttribute('boundary', v === 'scroll' ? 'scroll' : 'viewport'); }

    get hoverBridge() { return this.hasAttribute('hover-bridge'); }
    set hoverBridge(v) { this.toggleAttribute('hover-bridge', !!v); }

    /**
     * Modo modal (proposal g09 floating — `role=dialog` cuando modal).
     * Activa: `role="dialog"`, `aria-modal="true"`, focus trap con Tab cycling,
     * cierre con Escape, y restaura foco al disparador al desactivar.
     */
    get modal(): boolean { return this.hasAttribute('modal'); }
    set modal(v: boolean) { this.toggleAttribute('modal', !!v); }

    /** Etiqueta accesible del dialog (proposal g09 floating). */
    get label(): string {
      return this.getAttribute('label') ?? '';
    }
    set label(v: string) {
      if (v == null || v === '') this.removeAttribute('label');
      else this.setAttribute('label', String(v));
    }

    /** Referencia a un `<label>` externo (proposal g09 floating). */
    get labelledby(): string {
      return this.getAttribute('labelledby') ?? '';
    }
    set labelledby(v: string) {
      if (v == null || v === '') this.removeAttribute('labelledby');
      else this.setAttribute('labelledby', String(v));
    }

    get flipFallbackPlacements() { return this.getAttribute('flip-fallback-placements') || ''; }
    set flipFallbackPlacements(v: string) { this.setAttribute('flip-fallback-placements', v || ''); }

    get flipFallbackStrategy() {
      return this.getAttribute('flip-fallback-strategy') === 'initial' ? 'initial' : 'best-fit';
    }
    set flipFallbackStrategy(v) {
      this.setAttribute('flip-fallback-strategy', v === 'initial' ? 'initial' : 'best-fit');
    }

    /** Margen contra el borde de la ventana (px o `0.5em`). */
    get flipPadding(): number { return parseMedida(this.getAttribute('flip-padding'), this); }
    set flipPadding(v) { this.setAttribute('flip-padding', String(v)); }

    /** Margen del desplazamiento en x/y (px o `0.5em`). */
    get shiftPadding(): number { return parseMedida(this.getAttribute('shift-padding'), this); }
    set shiftPadding(v) { this.setAttribute('shift-padding', String(v)); }

    /** Margen del auto-size (px o `0.5em`). */
    get autoSizePadding(): number { return parseMedida(this.getAttribute('auto-size-padding'), this); }
    set autoSizePadding(v) { this.setAttribute('auto-size-padding', String(v)); }

    /**
     * Margen por defecto entre el panel y el borde de la ventana, en em (0.5em por defecto).
     * Con `margin-em="0"` el panel puede pegarse al borde.
     */
    get marginEm(): number {
      const v = this.getAttribute('margin-em');
      const n = v === null ? 0.5 : Number(v);
      return Number.isFinite(n) ? n : 0.5;
    }
    set marginEm(v: number) {
      this.setAttribute('margin-em', String(v));
    }

    /** Recortar el panel al espacio disponible (con scroll interno) cuando no cabe entero. */
    get fit(): boolean {
      const v = this.getAttribute('fit');
      return v === null ? true : v !== 'false';
    }
    set fit(v: boolean) {
      this.setAttribute('fit', v ? '' : 'false');
    }

    get anchor(): AnchorLike | Element | null {
      if (this.#anchorRef) return this.#anchorRef;
      return this.#anchorEl;
    }
    set anchor(v: AnchorLike | Element | string | null | undefined) {
      if (v == null) this.#anchorRef = null;
      else if (typeof v === 'string') {
        this.#anchorRef = null;
        this.setAttribute('anchor', v);
      } else {
        this.#anchorRef = v;
        if (v instanceof Element || isVirtualElement(v)) this.removeAttribute('anchor');
      }
      this.#resolveAnchor();
      if (this.active) this.reposition();
    }

    reposition(): void {
      if (!this.active || !this.#mounted || this.#measuring) return;
      const anchor = this.#getAnchorTarget();
      if (!anchor) return;

      // Las opciones del popup van en módulos aparte: si aún no han llegado, se piden y se vuelve a colocar
      // cuando llegan, para que el popup nunca se pinte con la opción a medias.
      if (this.#faltanOptions()) {
        void this.#requestOptions().then(() => { this.reposition(); });
        return;
      }

      const arrowSize = arrowSizePx(this);
      this.#measuring = true;
      let result: ComputePositionResult | null;
      try {
        result = computePosition({
          anchor,
          popupEl: this.#popup,
          placement: this.placement,
          distance: this.distance,
          skidding: this.skidding,
          flip: this.flip,
          flipFallbackPlacements: this.flipFallbackPlacements,
          flipFallbackStrategy: this.flipFallbackStrategy,
          flipPadding: this.flipPadding || this.#marginPx(),
          shift: this.shift,
          shiftPadding: this.shiftPadding || this.#marginPx(),
          autoSize: this.autoSize,
          autoSizePadding: this.autoSizePadding,
          fit: this.fit,
          boundary: this.boundary,
          strategy: this.strategy,
          arrow: this.arrow,
          arrowSize,
          arrowPadding: this.arrowPadding,
          arrowPlacement: this.arrowPlacement,
        });
      } finally {
        this.#measuring = false;
      }
      if (!result) return;

      const nextTop = `${result.top}px`;
      const nextLeft = `${result.left}px`;
      const sameBox =
        this.#popup.style.position === result.strategy
        && this.#popup.style.top === nextTop
        && this.#popup.style.left === nextLeft
        && this.#popup.dataset.currentPlacement === result.placement;

      this.#popup.style.position = result.strategy;
      this.#popup.style.top = nextTop;
      this.#popup.style.left = nextLeft;
      this.#popup.dataset.currentPlacement = result.placement;
      this.dataset.currentPlacement = result.placement;

      if (result.availableWidth != null) {
        this.style.setProperty('--auto-size-available-width', `${result.availableWidth}px`);
      } else {
        this.style.removeProperty('--auto-size-available-width');
      }
      if (result.availableHeight != null) {
        this.style.setProperty('--auto-size-available-height', `${result.availableHeight}px`);
      } else {
        this.style.removeProperty('--auto-size-available-height');
      }

      if (this.arrow && result.arrow) {
        this.#arrow.hidden = false;
        // Limpiar lados previos (si no, quedan top+bottom a la vez al cambiar placement).
        this.#arrow.style.top = '';
        this.#arrow.style.left = '';
        this.#arrow.style.right = '';
        this.#arrow.style.bottom = '';
        Object.assign(this.#arrow.style, {
          top: result.arrow.top,
          left: result.arrow.left,
          right: result.arrow.right,
          bottom: result.arrow.bottom,
        });
      } else {
        this.#arrow.hidden = true;
      }

      this.#updateBridge(result);
      this.#bindBridgeEvents();

      if (!sameBox) {
        emit(this, 'iswc-reposition', { placement: result.placement, x: result.left, y: result.top });
      }
    }

    /** El margen del panel contra el borde de la ventana, en px (el atributo `margin-em` está en em). */
    #marginPx(): number {
      return emPx(this, this.marginEm);
    }

    #getAnchorTarget() {
      if (this.#anchorRef) return this.#anchorRef;
      return this.#anchorEl;
    }

    #resolveAnchor(): void {
      if (this.#anchorRef && (this.#anchorRef instanceof Element || isVirtualElement(this.#anchorRef))) {
        this.#anchorEl = this.#anchorRef instanceof Element ? this.#anchorRef : null;
        if (this.active) this.#setupListeners();
        return;
      }

      const attr = this.getAttribute('anchor');
      if (attr) {
        const root = this.getRootNode() as Document | ShadowRoot | null;
        const el = root?.getElementById?.(attr) || document.getElementById(attr);
        this.#anchorEl = el;
      } else {
        const assigned = (this.#anchorSlot as HTMLSlotElement).assignedElements({ flatten: true });
        this.#anchorEl = assigned[0] || null;
      }
      if (this.active) this.#setupListeners();
    }

    #syncActive(): void {
      if (this.active) {
        this.#popup.hidden = false;
        // El tamaño medido se reinicia al abrir: el panel va a medir otra vez.
        this.#lastAncho = 0;
        this.#lastAlto = 0;
        this.#setupListeners();
        // Recordar el foco activo antes de tomar el control del foco. Se
        // restaura en la rama `else` (modal) — proposal g09 floating.
        if (this.modal) {
          const ae = document.activeElement;
          if (ae instanceof HTMLElement && ae !== document.body) {
            this.#lastActive = ae;
          }
          this.#syncModalAria();
          this.#installTrap();
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => this.reposition());
        });
      } else {
        this.#popup.hidden = true;
        this.#bridge.hidden = true;
        this.#teardown();
        this.#releaseTrap();
      }
    }

    /**
     * Sincroniza los atributos ARIA del dialog cuando el componente está
     * activo en modo modal. Aplica `role="dialog"`, `aria-modal="true"`,
     * `aria-label`/`aria-labelledby`. Sin modal activo no se aplica nada
     * (proposal g09: solo `dialog` cuando modal).
     */
    #syncModalAria(): void {
      if (!this.modal || !this.active) {
        this.#popup.removeAttribute('role');
        this.#popup.removeAttribute('aria-modal');
        this.#popup.removeAttribute('aria-label');
        this.#popup.removeAttribute('aria-labelledby');
        return;
      }
      this.#popup.setAttribute('role', 'dialog');
      this.#popup.setAttribute('aria-modal', 'true');
      const label = this.label.trim();
      const labelledby = this.labelledby.trim();
      if (label) {
        this.#popup.setAttribute('aria-label', label);
        this.#popup.removeAttribute('aria-labelledby');
      } else if (labelledby) {
        this.#popup.setAttribute('aria-labelledby', labelledby);
        this.#popup.removeAttribute('aria-label');
      } else {
        this.#popup.removeAttribute('aria-label');
        this.#popup.removeAttribute('aria-labelledby');
      }
    }

    /**
     * Captura global de teclas en modo modal (proposal g09 floating).
     * - Tab: cicla dentro del popup.
     * - Escape: cierra el floating (emitiendo iswc-close-cancel y desactivando).
     */
    #onModalKeydown = (ev: KeyboardEvent): void => {
      if (!this.modal || !this.active) return;
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        ev.preventDefault();
        this.active = false;
        return;
      }
      if (ev.key === 'Tab') {
        this.#cycleFocus(ev);
      }
    };

    /**
     * Cicla el foco entre los elementos focuseables del popup. Implementa el
     * focus trap estándar: Tab en el último → primero, Shift+Tab en el
     * primero → último.
     */
    #cycleFocus(ev: KeyboardEvent): void {
      const focusables = this.#focuseables();
      if (focusables.length === 0) {
        // Sin focuseables internos: dejamos el foco en el popup mismo.
        ev.preventDefault();
        this.#popup.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const ae = document.activeElement as HTMLElement | null;
      // Considerar focuseable si está en el host (slotted) o en el shadow.
      const slot = this.#popup.querySelector<HTMLSlotElement>('slot');
      const assigned = slot ? slot.assignedElements({ flatten: true }) : [];
      const inHost = !!ae && Array.from(this.children).indexOf(ae) !== -1;
      const inSlot = !!ae && assigned.some((a) => a.contains(ae) || a === ae);
      const inPopup = !!ae && (this.#popup.contains(ae) || inHost || inSlot);
      if (ev.shiftKey) {
        if (!inPopup || ae === first) {
          ev.preventDefault();
          last.focus();
        }
      } else {
        if (!inPopup || ae === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    }

    /** Elementos focuseables dentro del popup (excluyendo `hidden` y `[disabled]`). */
    #focuseables(): HTMLElement[] {
      const sel = [
        'a[href]', 'area[href]', 'button:not([disabled])',
        'input:not([disabled]):not([type="hidden"])',
        'select:not([disabled])', 'textarea:not([disabled])',
        'iframe', 'object', 'embed',
        '[tabindex]:not([tabindex="-1"])',
        '[contenteditable="true"]',
      ].join(',');
      const out: HTMLElement[] = [];
      const accept = (el: HTMLElement): void => {
        // No filtramos por tamaño: el popup puede tener 0×0 antes del primer
        // reposition, pero los focuseables deben seguir siendo ciclables.
        if (el.hasAttribute('disabled')) return;
        if (el.getAttribute('aria-hidden') === 'true') return;
        if (out.indexOf(el) === -1) out.push(el);
      };
      const visit = (root: ParentNode): void => {
        for (const el of Array.from(root.querySelectorAll<HTMLElement>(sel))) {
          accept(el);
        }
        for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
          if ((el as unknown as { shadowRoot?: ShadowRoot | null }).shadowRoot) {
            visit((el as unknown as { shadowRoot: ShadowRoot }).shadowRoot);
          }
        }
      };
      // 1) Focuseables dentro del shadow del popup (incluye descendientes
      //    nativos en shadow si los hay).
      visit(this.#popup);
      // 2) Focuseables en los elementos asignados al slot por defecto del
      //    popup (los consumidores suelen pasar el contenido via light DOM).
      const slot = this.#popup.querySelector<HTMLSlotElement>('slot');
      if (slot) {
        const assigned = slot.assignedElements({ flatten: true });
        for (const a of assigned) {
          if (a instanceof HTMLElement) {
            for (const el of Array.from(a.querySelectorAll<HTMLElement>(sel))) {
              accept(el);
            }
            if ((a as unknown as { shadowRoot?: ShadowRoot | null }).shadowRoot) {
              visit((a as unknown as { shadowRoot: ShadowRoot }).shadowRoot);
            }
          }
        }
      }
      return out;
    }

    #installTrap(): void {
      if (!this.modal) return;
      // Tras pintar el popup, mover foco al primer focuseable (o al popup).
      requestAnimationFrame(() => {
        const focusables = this.#focuseables();
        const target = focusables[0] ?? this.#popup;
        // Asegurar que el target es focuseable: si es el popup y no tiene
        // tabindex, le aplicamos uno para que focus() no sea no-op.
        if (target === this.#popup && !target.hasAttribute('tabindex')) {
          target.setAttribute('tabindex', '-1');
        }
        if (target && typeof target.focus === 'function') {
          try { target.focus(); } catch { /* nodo detachado */ }
        }
      });
    }

    #releaseTrap(): void {
      // Restaurar foco al elemento que lo tenía antes de abrir (proposal g09).
      if (this.#lastActive && document.contains(this.#lastActive)) {
        try { this.#lastActive.focus(); } catch { /* nodo detachado */ }
      }
      this.#lastActive = null;
      // Quitar ARIA del popup al salir del modo modal/activo.
      this.#syncModalAria();
    }

    #setupListeners(): void {
      this.#teardown(false);
      const onScroll = (): void => this.#schedule();
      const onResize = (): void => this.#schedule();
      window.addEventListener('scroll', onScroll, true);
      window.addEventListener('resize', onResize);
      this.#onScroll = onScroll;
      this.#onResize = onResize;

      // Solo ancla: observar el popup causa loop RO â†” reposition (flicker)
      if (typeof ResizeObserver !== 'undefined') {
        this.#ro = new ResizeObserver(() => {
          if (!this.#measuring) this.#schedule();
        });
        const a = this.#getAnchorTarget();
        if (a instanceof Element) this.#ro.observe(a);
      }

      // El TAMAÑO del panel se observa aparte: su contenido puede llegar TARDE (un calendario que se
      // monta perezoso) y, sin recolocarlo, el panel se queda con la medida vieja y se sale de la
      // ventana. Solo se recoloca cuando el tamaño cambia de verdad (el motor puede recortar el panel
      // y eso tambien cambia su tamaño: se ignora ese cambio, que el motor ya sabe).
      if (typeof ResizeObserver !== 'undefined') {
        this.#roPanel = new ResizeObserver((entradas) => {
          const entrada = entradas[entradas.length - 1];
          if (!entrada || entrada.target !== this.#popup) return;
          const ancho = entrada.contentRect.width;
          const alto = entrada.contentRect.height;
          if (Math.abs(ancho - this.#lastAncho) < 1 && Math.abs(alto - this.#lastAlto) < 1) return;
          this.#lastAncho = ancho;
          this.#lastAlto = alto;
          if (!this.#measuring) this.#schedule();
        });
        this.#roPanel.observe(this.#popup);
      }
    }

    #onScroll: (() => void) | null = null;
    #onResize: (() => void) | null = null;

    #teardown(hide = true): void {
      if (this.#onScroll) window.removeEventListener('scroll', this.#onScroll, true);
      if (this.#onResize) window.removeEventListener('resize', this.#onResize);
      this.#onScroll = null;
      this.#onResize = null;
      this.#ro?.disconnect();
      this.#ro = null;
      this.#roPanel?.disconnect();
      this.#roPanel = null;
      cancelAnimationFrame(this.#raf);
      if (hide) {
        this.#popup.hidden = true;
        this.#bridge.hidden = true;
      }
    }

    #schedule() {
      cancelAnimationFrame(this.#raf);
      this.#raf = requestAnimationFrame(() => this.reposition());
    }

    #bindBridgeEvents() {
      if (this.#bridgeBound) return;
      this.#bridgeBound = true;
      this.#bridge.addEventListener('pointerenter', () => {
        emit(this, 'iswc-hover-bridge', { hovering: true });
      });
      this.#bridge.addEventListener('pointerleave', () => {
        emit(this, 'iswc-hover-bridge', { hovering: false });
      });
    }

    #updateBridge(result: ComputePositionResult): void {
      if (!this.hoverBridge || !result.anchor || !this.#calculatePuente) {
        this.#bridge.hidden = true;
        return;
      }
      // El bridge cubre la franja entre el ancla y el cuerpo del popup. Si la
      // flecha está activa, esa franja incluye la mitad exterior del rombo.
      const arrowSize = arrowSizePx(this);
      const dist = this.distance + (this.arrow ? arrowSize : 0);
      // La colocación la calcula el módulo aparte `core/position/hover-bridge.ts`.
      const caja = this.#calculatePuente({
        placement: result.placement,
        anchor: result.anchor,
        popupLeft: result.viewportLeft ?? result.left,
        popupTop: result.viewportTop ?? result.top,
        popupWidth: result.popupSize.width,
        popupHeight: result.popupSize.height,
        left: result.left,
        top: result.top,
        distance: dist,
        strategy: result.strategy,
        scrollX: window.scrollX,
        scrollY: window.scrollY,
      });
      if (!caja) {
        this.#bridge.hidden = true;
        return;
      }

      this.#bridge.hidden = false;
      this.#bridge.style.position = result.strategy;
      Object.assign(this.#bridge.style, {
        top: `${caja.top}px`,
        left: `${caja.left}px`,
        width: `${caja.width}px`,
        height: `${caja.height}px`,
      });
    }

    /**
     * Pide el módulo de una opción del popup (si falta) y devuelve la promesa de la carga. El módulo se
     * registra solo al importarse; si la carga falla, la opción se queda fuera y el popup se coloca igual.
     */
    #loadOption<T>(clave: string, carga: Promise<T>, listo: (modulo: T) => void): Promise<void> {
      if (this.#options.has(clave)) return Promise.resolve();
      const inCurso = this.#cargasOptions.get(clave);
      if (inCurso) return inCurso;
      const p = carga
        .then((modulo) => { listo(modulo); this.#options.add(clave); })
        .catch(() => { this.#options.add(clave); });
      this.#cargasOptions.set(clave, p);
      return p;
    }

    /**
     * Las opciones del popup viven en módulos aparte del core (`core/position/*.ts`): se piden con `import()`
     * solo cuando la opción está activa. El popup no se coloca hasta que llegan, para que nunca se pinte con
     * la opción a medias.
     */
    #requestOptions(): Promise<void> {
      const pending: Promise<void>[] = [];
      if (this.arrow && !this.#options.has('flecha')) {
        pending.push(this.#loadOption('flecha', import('@jeff-aporta/iswc-base/core/dom/position/arrow.js'), () => {}));
      }
      if (this.autoSize && !this.#options.has('auto-size')) {
        pending.push(this.#loadOption('auto-size', import('@jeff-aporta/iswc-base/core/dom/position/auto-size.js'), () => {}));
      }
      if (this.hoverBridge && !this.#options.has('puente')) {
        pending.push(this.#loadOption('puente', import('@jeff-aporta/iswc-base/core/dom/position/hover-bridge.js'), (modulo) => {
          this.#calculatePuente = modulo.calculatePuente;
        }));
      }
      return Promise.all(pending).then(() => {});
    }

    /** ¿Falta algún módulo de opciones por llegar? */
    #faltanOptions(): boolean {
      if (this.arrow && !this.#options.has('flecha')) return true;
      if (this.autoSize && !this.#options.has('auto-size')) return true;
      if (this.hoverBridge && !this.#options.has('puente')) return true;
      return false;
    }
  }

  define(IswcFloating, 'IswcFloating');
})();
