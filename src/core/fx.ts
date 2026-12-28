// @contexto INDICE.md · src/core/README.md
/**
 * fx — la biblioteca de efectos de movimiento del kit (`iswc-fx-*`), para cualquier app o componente con UNA línea.
 *
 *   <link rel="stylesheet" href="…/core/fx.min.css">     // en la página (is-base ya los trae)
 *   import { useFx } from '…/core/fx.min.mjs';
 *   useFx(this.shadowRoot);                              // dentro de un shadow: los efectos no entran solos
 *
 * Los efectos: pulse, radar, run, breathe, shimmer, flash, pop y skeleton; los tonos: danger, warning, success, info,
 * brand y off. La fuente es `styles/_efectos.scss`, la misma que usa `is-base`. Spec: `src/core/fx.md`.
 *
 * `useFx` adopta UNA hoja compartida (`adoptedStyleSheets`): una sola copia en memoria para todos los componentes.
 */
import css from 'iswc:css';

/** El CSS de la familia de efectos (el mismo de `fx.min.css`). */
export const FX_CSS: string = css;

/** Tono de un efecto: sale de la paleta activa. */
export type FxTono = 'danger' | 'warning' | 'success' | 'info' | 'brand' | 'off';

/** Nombre de efecto de `iswc-fx-<nombre>`. */
export type FxEfecto = 'pulse' | 'radar' | 'run' | 'breathe' | 'shimmer' | 'flash' | 'pop' | 'skeleton';

let hoja: CSSStyleSheet | null | undefined;
let giroRegistrado = false;

/** `run` anima `--giro`: en un shadow no se puede registrar, así que se registra en la página (una vez, sin fallar). */
function registrarGiro(): void {
  if (giroRegistrado) return;
  giroRegistrado = true;
  try {
    CSS.registerProperty({ name: '--giro', syntax: '<angle>', inherits: false, initialValue: '0deg' });
  } catch { /* ya registrada o sin soporte: el borde queda fijo */ }
}

/** La hoja compartida, o `null` si el entorno no tiene hojas construibles. */
export function fxSheet(): CSSStyleSheet | null {
  if (hoja !== undefined) return hoja;
  try {
    const nueva = new CSSStyleSheet();
    nueva.replaceSync(FX_CSS);
    hoja = nueva;
  } catch {
    hoja = null;
  }
  return hoja;
}

/**
 * Aplica los efectos a un shadow root (o a un documento). Idempotente: devuelve `false` si ya estaban o si el
 * entorno no puede aplicarlos; nunca lanza.
 */
export function useFx(root: ShadowRoot | Document): boolean {
  registrarGiro();
  try {
    const compartida = fxSheet();
    if (compartida) {
      if (root.adoptedStyleSheets.includes(compartida)) return false;
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, compartida];
      return true;
    }
    const donde: ParentNode = root;
    if (donde.querySelector('style[data-iswc-fx]')) return false;
    const estilo = document.createElement('style');
    estilo.dataset.iswcFx = '';
    estilo.textContent = FX_CSS;
    (root instanceof Document ? root.head : root).append(estilo);
    return true;
  } catch {
    return false;
  }
}

/** Pone o quita un efecto (con su tono) a un elemento. Quita los demás efectos para que no se pisen. */
export function setFx(el: Element, efecto: FxEfecto | null, tono?: FxTono): void {
  for (const c of [...el.classList]) if (c.startsWith('iswc-fx-')) el.classList.remove(c);
  if (!efecto) return;
  el.classList.add(`iswc-fx-${efecto}`);
  if (tono) el.classList.add(`iswc-fx-${tono}`);
}
