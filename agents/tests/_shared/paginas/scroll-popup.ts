// @contexto INDICE.md · agents/tests/README.md
// scroll-popup.ts — casos en página del BLOQUEO DE SCROLL de los popups (core/position.ts), los corre
// agents/tests/navegador/scroll-popup.test.ts en Edge headless; cada caso devuelve `true` o el motivo del fallo.
//
// El bloqueo de scroll del popup (la rueda, el dedo y las teclas) es OPTATIVO (`lockScroll`, por defecto NO,
// como manda la spec de componentes) y el `overflow: hidden` del documento (`scrollLock`) es un CONTADOR: con
// dos popups bloqueados a la vez, el primero en abrirse lo soltaba y el segundo lo dejaba puesto para siempre
// (la página sin scroll, sin nadie que lo bloquee). Y un popup que muere con su componente suelta el bloqueo.
import { createPopupDismiss } from '@jeff-aporta/iswc-base/core/position.js';

const espera = () => new Promise((r) => setTimeout(r, 0));
const fallo = (msg: string, ...vals: unknown[]) => `${msg} ${vals.map((v) => JSON.stringify(v)).join(' ')}`;

/** Una rueda cancelable: si alguien la cancela, la página NO se desplaza. */
const rueda = (): WheelEvent => new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true, composed: true });

/** `true` si la rueda llega al documento sin cancelar (la página puede desplazarse). */
function ruedaLibre(): boolean {
  const e = rueda();
  document.body.dispatchEvent(e);
  return !e.defaultPrevented;
}

/** Un elemento con un popup: el `<div>` que hace de ancla. */
function ancla(): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText = 'height:2em;background:#888';
  document.body.append(el);
  return el;
}

(globalThis as Record<string, unknown>).__casos = {
  async 'popup: por defecto NO bloquea la rueda de la pagina'() {
    const el = ancla();
    const popup = createPopupDismiss(el, {});
    popup.attach();
    await espera();
    if (!ruedaLibre()) return fallo('el popup abierto cancelo la rueda (lockScroll deberia ser false)');
    popup.detach();
    el.remove();
    return true;
  },

  async 'popup: al cerrarlo, la pagina sigue haciendo scroll'() {
    const el = ancla();
    const popup = createPopupDismiss(el, { lockScroll: true });
    popup.attach();
    await espera();
    if (ruedaLibre()) return 'con lockScroll el popup abierto debe bloquear la rueda';
    popup.detach();
    await espera();
    if (!ruedaLibre()) return fallo('tras cerrar, la rueda sigue cancelada (el bloqueo no se solto)');
    if (document.documentElement.style.overflow !== '') return fallo('el overflow del documento quedo puesto', document.documentElement.style.overflow);
    el.remove();
    return true;
  },

  async 'popup: dos popups bloqueados a la vez: el scroll vuelve al cerrar el ULTIMO'() {
    const a = ancla();
    const b = ancla();
    const pa = createPopupDismiss(a, { scrollLock: true });
    const pb = createPopupDismiss(b, { scrollLock: true });
    pa.attach();
    pb.attach();
    await espera();
    if (document.documentElement.style.overflow !== 'hidden') return fallo('el documento no quedo bloqueado', document.documentElement.style.overflow);
    pa.detach();
    await espera();
    if (document.documentElement.style.overflow !== 'hidden') return 'el segundo popup sigue bloqueado: cerrarlo no puede soltarlo';
    pb.detach();
    await espera();
    if (document.documentElement.style.overflow !== '') return fallo('el overflow del documento quedo puesto', document.documentElement.style.overflow);
    a.remove();
    b.remove();
    return true;
  },

  async 'popup: un popup que muere con su componente suelta el bloqueo'() {
    const el = ancla();
    const popup = createPopupDismiss(el, { lockScroll: true });
    popup.attach();
    await espera();
    if (ruedaLibre()) return 'con lockScroll el popup abierto debe bloquear la rueda';
    // El componente desaparece con el popup abierto (lo quita su padre).
    el.remove();
    await espera();
    if (!ruedaLibre()) return fallo('el popup muerto dejo la pagina sin scroll', 'wheel cancelada');
    popup.detach();
    if (document.documentElement.style.overflow !== '') return fallo('el overflow del documento quedo puesto', document.documentElement.style.overflow);
    return true;
  },
};
