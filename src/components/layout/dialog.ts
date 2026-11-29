// @contexto INDICE.md · src/components/layout/dialog.md
import { ModalBase } from './utils/modal-base.js';
import { bloquearScroll } from './utils/scroll-lock.js';
import { define } from '@jeff-aporta/iswc-base/core/iswc-element.js';
import css from 'iswc:css';
import type { DialogEventos } from './schemas/dialog.schemas.js';

/**
 * <iswc-dialog> — Web Component (vanilla, zero dependencies).
 *
 * Modal sobre la página que requiere atención inmediata del usuario. Equivalente
 * accesible a <dialog> nativo + wa-dialog (Web Awesome).
 *
 * Todo el ciclo de vida (focus-trap, Escape, backdrop light-dismiss, restore de
 * foco, `data-dialog="close"`, eventos) vive en `_shared/modal-base.js`. Aquí
 * sólo queda el chrome propio y las animaciones.
 *
 * Atributos
 *   open              boolean — si está abierto (reflected).
 *   label             string  — título en el header (a11y).
 *   without-header    boolean — oculta el header y el botón de cerrar.
 *   light-dismiss     boolean — cierra al hacer click fuera del diálogo.
 *   no-backdrop       boolean — SIN velo: el diálogo se abre sobre la página sin oscurecerla. Es la
 *                     única forma de quitar el backdrop (el resto de modos lo llevan).
 *   backdrop-variant  none | basic | dim | blur — basic (default): oscuro + blur; dim: solo oscuro; blur: solo blur; none: sin velo.
 *                     none  → sin oscuridad ni blur (sigue capturando clics si light-dismiss).
 *                     basic → oscuridad + blur. Otros looks: style/class del consumidor.
 *
 * Slots
 *   (default)        contenido principal (body).
 *   label            header label propio (gana sobre el atributo label).
 *   header-actions   acciones adicionales en el header.
 *   footer           pie, normalmente con botones.
 *
 * Métodos
 *   show() / hide() / toggle()
 *
 * Eventos
 *   iswc-show        detail: {} — antes de abrir.
 *   iswc-after-show  detail: {} — tras la animación de apertura.
 *   iswc-hide        detail: { source } — antes de cerrar (cancelable).
 *                  source = null (Escape) | elemento que disparó el cierre.
 *   iswc-after-hide  detail: {} — tras la animación de cierre.
 *
 * CSS Parts
 *   dialog, header, title, close-button, header-actions, body, footer, backdrop
 *
 * CSS custom properties
 *   --width          ancho preferido (default 500px)
 *   --spacing        padding interno (default var(--iswc-space-l, 1rem))
 *   --show-duration  duración de la animación de apertura
 *   --hide-duration  duración de la animación de cierre
 *   --backdrop-color color del backdrop (override fino; basic ya trae uno)
 *   --backdrop-blur  radio de blur cuando variant=basic (default 8px)
 */

(() => {
  const TEMPLATE = document.createElement('template');
  TEMPLATE.innerHTML = /* html */ `
    <div class="backdrop" part="backdrop"></div>
    <div class="dialog" part="dialog" role="dialog" aria-modal="true" tabindex="-1">
      <header class="header" part="header">
        <h2 class="title" part="title">
          <slot name="label"></slot>
        </h2>
        <div class="header-actions" part="header-actions">
          <slot name="header-actions"></slot>
          <iswc-button
            type="button"
            class="close-btn"
            part="close-button"
            variant="text"
            color="text"
          >
            <iswc-icon icon="mdi:close" aria-hidden="true"></iswc-icon>
          </iswc-button>
        </div>
      </header>
      <div class="body" part="body">
        <slot></slot>
      </div>
      <footer class="footer" part="footer">
        <slot name="footer"></slot>
      </footer>
    </div>
  `;

  /** Valores oficiales del componente. Cualquier otro → se trata como none. */
  const BACKDROP_VARIANTS = new Set(['none', 'basic', 'dim', 'blur']);

  class IswcDialog extends ModalBase {
    static override tag = 'iswc-dialog';
    declare static events: DialogEventos;
    static override css = css;
    static override deps = ['iswc-icon', 'iswc-button'];

    static override observed = [...super.observed, 'backdrop-variant'];

    static override template = TEMPLATE;

    override get modalClass() { return '.dialog'; }
    override get closeAttr() { return 'data-dialog'; }

    /** Este diálogo tiene bloqueado el scroll del documento (para no descontar de más). */
    #bloqueaScroll = false;

    override onConnected(): void {
      this.#bloquearScroll(this.open);
    }

    override onDisconnected(): void {
      this.#bloquearScroll(false);
    }

    /** Un solo bloqueo por diálogo: el documento se libera cuando sale el último. */
    #bloquearScroll(bloquear: boolean): void {
      if (this.#bloqueaScroll === bloquear) return;
      this.#bloqueaScroll = bloquear;
      bloquearScroll(bloquear);
    }


    /** basic | dim | blur | none. Ausente o inválido → basic. */
    get backdropVariant() {
      const v = (this.getAttribute('backdrop-variant') || 'basic').trim().toLowerCase();
      return BACKDROP_VARIANTS.has(v) ? v : 'basic';
    }
    set backdropVariant(v) {
      const next = String(v ?? 'basic').trim().toLowerCase();
      if (!next || next === 'basic') this.removeAttribute('backdrop-variant');
      else this.setAttribute('backdrop-variant', BACKDROP_VARIANTS.has(next) ? next : 'basic');
    }

    /** Serializa attrs públicos (útil en demos / JSON de preview). */
    toJSON() {
      return {
        open: this.open,
        label: this.label,
        withoutHeader: this.withoutHeader,
        lightDismiss: this.lightDismiss,
        backdropVariant: this.backdropVariant,
      };
    }

    /** Aplica un plain object (mismo shape que toJSON / demos JSON). */
    fromJSON(json: Partial<{
      open: boolean;
      label: string;
      withoutHeader: boolean;
      lightDismiss: boolean;
      backdropVariant: 'none' | 'basic' | 'dim' | 'blur';
    }> | null | undefined): this {
      if (!json || typeof json !== 'object') return this;
      if (json.open != null) this.open = !!json.open;
      if (json.label != null) this.label = String(json.label);
      if (json.withoutHeader != null) this.withoutHeader = !!json.withoutHeader;
      if (json.lightDismiss != null) this.lightDismiss = !!json.lightDismiss;
      if (json.backdropVariant != null) this.backdropVariant = json.backdropVariant;
      return this;
    }

    override animateOpen(): Promise<void> {
      this.#bloquearScroll(true);
      const dur = this.#readDur('--iswc-dialog-show-duration', 200);
      this.$modal.animate(
        [
          { opacity: 0, transform: 'translateY(0.5em) scale(0.98)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: dur, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' },
      );
      this.$backdrop.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: dur, easing: 'ease-out', fill: 'forwards' },
      );
      return new Promise((resolve) => setTimeout(resolve, dur));
    }

    override animateClose(): Promise<void> {
      const dur = this.#readDur('--iswc-dialog-hide-duration', 160);
      this.$modal.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(0.5em) scale(0.98)' },
        ],
        { duration: dur, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' },
      );
      this.$backdrop.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: dur, easing: 'ease-in', fill: 'forwards' },
      );
      return new Promise((resolve) => setTimeout(resolve, dur)).then(() => {
        this.#bloquearScroll(false);
      });
    }

    #readDur(propName: string, fallback: number): number {
      const v = parseFloat(getComputedStyle(this).getPropertyValue(propName));
      return Number.isFinite(v) ? v : fallback;
    }
  }

  define(IswcDialog, 'IswcDialog');
})();
