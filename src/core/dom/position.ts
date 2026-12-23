// @contexto INDICE.md · src/core/README.md
/**
 * Motor de posicionamiento anclado (flip / shift).
 * Sin dependencias — usa getBoundingClientRect + flip/shift.
 *
 * Las opciones del popup que se piden aparte (`auto-size` y la flecha) NO viven aquí: cada una está en
 * su módulo (`position/auto-size.ts`, `position/flecha.ts`) y se carga con `import()` solo cuando se
 * pide. Al importarse se registran en `position/registro.ts` y este motor usa lo registrado; si el módulo
 * todavía no ha llegado, la llamada va sin esa opción (y la pide para la siguiente).
 */
import type { Placement, AnchorLike, Rect, Size, Coords, Boundary, ComputePositionOpts, ComputePositionResult, PopupDismissOptions, Layer, LayerModalOptions } from '../base/schemas.ts';
import { autoSizeRegistrado, arrowRegistrada } from './position/registry.js';
import type { CalculateAutoSize, CalculateArrow } from './position/registry.schemas.js';

export const PLACEMENTS: Placement[] = [
  'top', 'top-start', 'top-end',
  'bottom', 'bottom-start', 'bottom-end',
  'left', 'left-start', 'left-end',
  'right', 'right-start', 'right-end',
];

/** Valores admitidos por los componentes: `auto` abre hacia el centro de la pantalla. */
export const PLACEMENTS_AUTO: (Placement | 'auto')[] = [...PLACEMENTS, 'auto'];

/**
 * FILOSOFÍA DEL MOTOR (13-dic-2026, pedido del autor): un panel flotante que se sale del viewport se
 * DESPLAZA o VOLTEA para quedar COMPLETO dentro de la ventana; nunca se queda cortado.
 *
 * Por eso `flip` y `shift` están ENCENDIDOS por defecto (se apagan con `false` explícito) y por eso el
 * panel deja un margen contra el borde de la ventana (no 0: un panel pegado al borde se lee como cortado).
 * El margen lo calcula el componente en em (`margin-em`) y lo pasa en px.
 */
export const MARGIN_VIEW_PX = 8;

const OPPOSITE: Record<'top' | 'bottom' | 'left' | 'right', 'top' | 'bottom' | 'left' | 'right'> = {
  top: 'bottom', bottom: 'top', left: 'right', right: 'left',
};

/**
 * Dirección de apertura: el vector que va del centro del ancla al centro de la pantalla. Abajo a la derecha abre
 * arriba hacia la izquierda (`top-end`); arriba a la izquierda, abajo hacia la derecha (`bottom-start`).
 */
export function placementHaciaCentro(ancla: { top: number; left: number; width: number; height: number }): Placement {
  const lado = ancla.top + ancla.height / 2 > window.innerHeight / 2 ? 'top' : 'bottom';
  const alineado = ancla.left + ancla.width / 2 > window.innerWidth / 2 ? 'end' : 'start';
  return `${lado}-${alineado}`;
}

/** Elemento (real o virtual) del que se puede medir un rectángulo. */

/** Rectángulo medido, normalizado a campos numéricos. */

/** Tamaño popup (w x h). */

/** Coordenadas resultantes de `computeCoords`. */

/** Borde efectivo (rect de viewport / contenedor scroll) en píxeles. */

function sideOf(p: string): string {
  return p.split('-')[0]!;
}

function alignOf(p: string): string {
  const parts = p.split('-');
  return parts[1] || 'center';
}

function getRect(el: AnchorLike | null | undefined): Rect | null {
  if (!el) return null;
  if (typeof el.getBoundingClientRect === 'function') {
    const r = el.getBoundingClientRect();
    return {
      top: r.top, left: r.left, bottom: r.bottom, right: r.right,
      width: r.width, height: r.height, x: r.x ?? r.left, y: r.y ?? r.top,
    };
  }
  return null;
}

/** Ancestros en el flat tree (cruza shadow hosts). */
function* flatAncestors(el: Node): Generator<Element, void, unknown> {
  let node: Node | null = el;
  while (node) {
    let parent: Element | null = node.parentElement;
    if (!parent) {
      const root = node.getRootNode?.();
      if (root instanceof ShadowRoot && root.host) {
        yield root.host;
        node = root.host;
        continue;
      }
      break;
    }
    yield parent;
    node = parent;
  }
}

/** Dialog modal o popover abierto: se pinta en el top layer. */
function isTopLayer(node: Element): boolean {
  try {
    return node.matches(':modal, :popover-open');
  } catch {
    return node.localName === 'dialog' && node.hasAttribute('open');
  }
}

/**
 * Contenedor que atrapa `position: fixed` (transform / filter / etc.).
 * Si hay uno, top/left CSS deben restarse de su getBoundingClientRect.
 */
function fixedContainingBlockRect(el: HTMLElement): Rect | null {
  // El propio popup puede ser el elemento del top layer (un popover), no solo
  // vivir dentro de uno (un dialog modal).
  if (isTopLayer(el)) return null;
  for (const node of flatAncestors(el)) {
    if (!(node instanceof Element) || node === document.documentElement || node === document.body) {
      continue;
    }
    // Un dialog modal / popover corta la cadena: el top layer no hereda el
    // containing block de sus ancestros, así que un transform más arriba no
    // atrapa al popup y `fixed` se resuelve contra el viewport.
    if (isTopLayer(node)) return null;
    const s = getComputedStyle(node);
    const traps =
      (s.transform && s.transform !== 'none')
      || (s.perspective && s.perspective !== 'none')
      || (s.filter && s.filter !== 'none')
      || (s.backdropFilter && s.backdropFilter !== 'none')
      || (s.contain && /(paint|layout|strict|content)/.test(s.contain))
      || /\b(transform|perspective|filter)\b/.test(s.willChange || '');
    if (traps) return getRect(node);
  }
  return null;
}

/**
 * Mide el popup sin flicker (no oculta si ya está visible).
 *
 * Mide el tamaño NATURAL: si el panel ya está recortado por un ciclo anterior (max-block-size aplicado),
 * esa medida daría un tamaño recortado y el motor no sabría que tiene que encogerse. Por eso se quitan
 * los recortes (y las variables que los pilotan) antes de medir y se vuelven a poner después.
 */
function measurePopupSize(popupEl: HTMLElement): Size {
  // Se mide el tamaño NATURAL: si el panel ya está recortado por un ciclo anterior, esa medida daría
  // un tamaño recortado y el motor no sabría que tiene que dejar de recortar. Por eso se quitan SOLO
  // los recortes (las variables que los pilotan y los `max-*` en línea) antes de medir y se vuelven a
  // poner después. El resto del estilo en línea se respeta: el ancho que el consumidor fija a mano
  // es el ancho real del panel y el motor tiene que colocar con él.
  const recortes = [
    '--iswc-floating-max-block-size',
    '--iswc-floating-max-inline-size',
    'max-block-size',
    'max-inline-size',
    'max-height',
    'max-width',
  ];
  const valuesPrevios = new Map<string, string>();
  for (const propiedad of recortes) valuesPrevios.set(propiedad, popupEl.style.getPropertyValue(propiedad));
  for (const propiedad of recortes) popupEl.style.removeProperty(propiedad);

  let size: Size;
  if (!popupEl.hasAttribute('hidden')) {
    size = { width: popupEl.offsetWidth, height: popupEl.offsetHeight };
  } else {
    // Para medir un panel oculto hay que sacarlo de la pantalla: se quita el `hidden` y se lo deja
    // fuera de vista. Esos cuatro estilos en línea se guardan y se devuelven tal cual: si se
    // dejaran puestos, el panel se abriria invisible (el `visibility: hidden` se quedaria).
    const escondida = {
      visibility: popupEl.style.getPropertyValue('visibility'),
      position: popupEl.style.getPropertyValue('position'),
      top: popupEl.style.getPropertyValue('top'),
      left: popupEl.style.getPropertyValue('left'),
    };
    popupEl.removeAttribute('hidden');
    popupEl.style.visibility = 'hidden';
    popupEl.style.position = 'fixed';
    popupEl.style.top = '0';
    popupEl.style.left = '0';
    size = { width: popupEl.offsetWidth, height: popupEl.offsetHeight };
    popupEl.setAttribute('hidden', '');
    popupEl.style.setProperty('visibility', escondida.visibility);
    popupEl.style.setProperty('position', escondida.position);
    popupEl.style.setProperty('top', escondida.top);
    popupEl.style.setProperty('left', escondida.left);
  }

  for (const [propiedad, valor] of valuesPrevios) popupEl.style.setProperty(propiedad, valor);
  return size;
}

function viewportBoundary(padding: number = 0): Boundary {
  return {
    top: padding,
    left: padding,
    right: window.innerWidth - padding,
    bottom: window.innerHeight - padding,
    width: window.innerWidth - padding * 2,
    height: window.innerHeight - padding * 2,
    x: padding,
    y: padding,
  };
}

function scrollParentBoundary(el: HTMLElement, padding: number = 0): Boundary {
  for (const node of flatAncestors(el)) {
    if (!(node instanceof Element) || node === document.body) continue;
    const s = getComputedStyle(node);
    const ox = s.overflowX;
    const oy = s.overflowY;
    // `hidden` también recorta (p. ej. demos de stage); sin él shift/flip
    // ignoran el contenedor visual y usan el viewport.
    if (/(auto|scroll|overlay|hidden)/.test(ox) || /(auto|scroll|overlay|hidden)/.test(oy)) {
      const r = node.getBoundingClientRect();
      return {
        top: r.top + padding,
        left: r.left + padding,
        right: r.right - padding,
        bottom: r.bottom - padding,
        width: r.width - padding * 2,
        height: r.height - padding * 2,
        x: r.left + padding,
        y: r.top + padding,
      };
    }
  }
  return viewportBoundary(padding);
}

function computeCoords(anchor: Rect, popup: Size, placement: string, distance: number, skidding: number): Coords {
  const side = sideOf(placement);
  const align = alignOf(placement);
  let top = 0;
  let left = 0;

  if (side === 'top') {
    top = anchor.top - popup.height - distance;
    left = align === 'start' ? anchor.left + skidding
      : align === 'end' ? anchor.right - popup.width + skidding
      : anchor.left + (anchor.width - popup.width) / 2 + skidding;
  } else if (side === 'bottom') {
    top = anchor.bottom + distance;
    left = align === 'start' ? anchor.left + skidding
      : align === 'end' ? anchor.right - popup.width + skidding
      : anchor.left + (anchor.width - popup.width) / 2 + skidding;
  } else if (side === 'left') {
    left = anchor.left - popup.width - distance;
    top = align === 'start' ? anchor.top + skidding
      : align === 'end' ? anchor.bottom - popup.height + skidding
      : anchor.top + (anchor.height - popup.height) / 2 + skidding;
  } else {
    left = anchor.right + distance;
    top = align === 'start' ? anchor.top + skidding
      : align === 'end' ? anchor.bottom - popup.height + skidding
      : anchor.top + (anchor.height - popup.height) / 2 + skidding;
  }

  return { top, left, placement };
}

/**
 * El espacio que hay para el panel en el lado pedido: por un lado, el hueco entre el ancla y el borde
 * del limite; por el otro, el limite entero (el panel se puede desplazar a lo largo de el).
 */
function espacioIn(anchor: Rect, placement: string, boundary: Boundary): { block: number; inline: number } {
  const lado = sideOf(placement);
  const block = lado === 'top' ? anchor.top - boundary.top : lado === 'bottom' ? boundary.bottom - anchor.bottom : boundary.height;
  const inline = lado === 'left' ? anchor.left - boundary.left : lado === 'right' ? boundary.right - anchor.right : boundary.width;
  return { block, inline };
}

function overflowAmount(coords: Coords, size: Size, boundary: Boundary): number {
  const right = coords.left + size.width;
  const bottom = coords.top + size.height;
  return Math.max(0, boundary.left - coords.left)
    + Math.max(0, right - boundary.right)
    + Math.max(0, boundary.top - coords.top)
    + Math.max(0, bottom - boundary.bottom);
}

function applyShift(coords: Coords, size: Size, boundary: Boundary, enabled: boolean): Coords {
  if (!enabled) return coords;
  let { top, left } = coords;
  if (left < boundary.left) left = boundary.left;
  if (left + size.width > boundary.right) left = boundary.right - size.width;
  if (top < boundary.top) top = boundary.top;
  if (top + size.height > boundary.bottom) top = boundary.bottom - size.height;
  return { ...coords, top, left };
}

/** Módulo de la opción `auto-size` (se pide la primera vez que hace falta). */
let loadingAutoSize: Promise<unknown> | null = null;

/** Módulo de la flecha del popup (idem). */
let loadingArrow: Promise<unknown> | null = null;

/**
 * Posiciona un popup anclado a un elemento, con flip/shift/arrow opcionales.
 *
 * `auto-size` y la flecha se calculan en módulos aparte (`position/auto-size.ts`, `position/flecha.ts`) que
 * se cargan con `import()` solo cuando se piden: si su módulo aún no ha llegado, esta llamada sale sin esa
 * opción y la pide para la siguiente.
 */
export function computePosition(opts: ComputePositionOpts): ComputePositionResult | null {
  const {
    anchor: anchorRef,
    popupEl,
    placement: pedido = 'top',
    distance = 0,
    skidding = 0,
    // FILOSOFÍA (13-dic-2026): el panel se voltea y se desplaza para quedar COMPLETO dentro de la ventana.
    // Se apaga con `false` explícito, no por ausencia.
    flip = true,
    flipFallbackPlacements = '',
    flipFallbackStrategy = 'best-fit',
    flipPadding = 0,
    shift = true,
    shiftPadding = 0,
    autoSize = '',
    autoSizePadding = 0,
    fit = true,
    boundary = 'viewport',
    strategy = 'absolute',
    arrow = false,
    arrowSize = 8,
    arrowPadding = 10,
    arrowPlacement = 'anchor',
  } = opts;

  const anchor = getRect(anchorRef);
  if (!anchor || !popupEl) return null;

  const preferred = pedido === 'auto' ? placementHaciaCentro(anchor) : pedido;
  const natural = measurePopupSize(popupEl);

  // El margen del panel contra el borde de la ventana: el que pida el consumidor (px) o, si no, el
  // margen por defecto. Nunca 0: un panel pegado al borde se lee como cortado.
  const pad = Math.max(flipPadding, shiftPadding, autoSizePadding) || MARGIN_VIEW_PX;
  const bound = boundary === 'scroll'
    ? scrollParentBoundary(popupEl, pad)
    : viewportBoundary(pad);

  // Si la flecha está activa, su mitad exterior ocupa `arrowSize` por encima
  // del borde del popup. Lo añadimos a la `distance` para que la separación
  // entre el cuerpo del popup y el ancla siga siendo la pedida por el usuario.
  const effectiveDistance = arrow ? distance + arrowSize : distance;

  const candidates: string[] = [preferred];
  if (flip) {
    const fallbacks = String(flipFallbackPlacements || '')
      .trim()
      .split(/\s+/)
      .filter((p): p is Placement => PLACEMENTS.includes(p as Placement) && p !== preferred);
    if (fallbacks.length) candidates.push(...fallbacks);
    else {
      const opp = `${OPPOSITE[sideOf(preferred) as 'top' | 'bottom' | 'left' | 'right']}${preferred.includes('-') ? `-${alignOf(preferred)}` : ''}`;
      if (PLACEMENTS.includes(opp as Placement)) candidates.push(opp);
      for (const p of PLACEMENTS) {
        if (!candidates.includes(p)) candidates.push(p);
      }
    }
  }

  // ELECCIÓN DEL LADO (filosofía del autor): primero el lado donde el panel cabe ENTERO; si no cabe
  // en ninguno, el lado con más hueco, y el panel se recorta a ese hueco (su contenido hace scroll
  // interno). El recorte va al espacio DISPONIBLE del lado elegido, no al de la ventana entera: un
  // panel pegado al borde de abajo tiene menos hueco debajo que la ventana completa.
  // La clave ordena los lados: 1) el que cabe ENTERO gana; 2) si ninguno, el que menos se sale;
  // 3) a igualdad, el que más hueco tiene; 4) a igualdad, el primero (el lado pedido).
  let mejor: { coords: Coords; size: Size; overflow: number; clave: number; lado: string } | null = null;
  for (const p of candidates) {
    const e = espacioIn(anchor, p, bound);
    // Un lado sin hueco no sirve: el panel no cabe ni de ancho ni de alto ahi.
    if (e.block <= 0 || e.inline <= 0) continue;
    const coords = computeCoords(anchor, natural, p, effectiveDistance, skidding);
    const recortado: Size = { width: Math.min(natural.width, e.inline), height: Math.min(natural.height, e.block) };
    const overflow = overflowAmount(coords, recortado, bound);
    const clave = (recortado.width < natural.width || recortado.height < natural.height ? 1e9 : 0) + overflow * 1e4 - e.block;
    if (!mejor || clave < mejor.clave) mejor = { coords, size: recortado, overflow, clave, lado: p };
  }
  let best: Coords;
  let size: Size;
  let bestOverflow: number;
  if (!mejor) {
    // Ningun lado tiene hueco (el ancla ocupa la ventana entera): se coloca donde se pidio, sin recorte.
    best = { ...computeCoords(anchor, natural, preferred, effectiveDistance, skidding), placement: preferred };
    size = natural;
    bestOverflow = overflowAmount(best, size, bound);
  } else {
    best = { ...mejor.coords, placement: mejor.lado };
    size = mejor.size;
    bestOverflow = mejor.overflow;
  }

  // Encaje al límite: si el panel es más grande que el espacio disponible se recorta a la medida
  // disponible y su contenido hace scroll interno (las variables las lee el scroller de dentro).
  if (fit) {
    const ancho = Math.min(size.width, bound.width);
    const alto = Math.min(size.height, bound.height);
    popupEl.style.setProperty('--iswc-floating-max-inline-size', ancho < natural.width ? `${ancho}px` : '');
    popupEl.style.setProperty('--iswc-floating-max-block-size', alto < natural.height ? `${alto}px` : '');
    size = { width: ancho, height: alto };
  }

  // El lado elegido manda: el panel se recorta al hueco de ese lado y se desplaza para que quepa.
  if (flip && bestOverflow > 0 && flipFallbackStrategy === 'initial') {
    best = { ...computeCoords(anchor, size, preferred, effectiveDistance, skidding), placement: preferred };
  }

  best = applyShift(best, size, bound, shift);

  // La opción `auto-size` vive en su módulo: si no ha llegado todavía, se pide y esta llamada sale sin ella.
  const calculateAutoSize: CalculateAutoSize | null = autoSizeRegistrado();
  if (autoSize && !calculateAutoSize) loadingAutoSize ??= import('./position/auto-size.js').catch(() => null);
  const avail = calculateAutoSize ? calculateAutoSize(best, size, bound, autoSize) : { width: null, height: null };

  const viewportTop = best.top;
  const viewportLeft = best.left;
  let top = best.top;
  let left = best.left;

  if (strategy === 'fixed') {
    const cb = fixedContainingBlockRect(popupEl);
    if (cb) {
      top = best.top - cb.top;
      left = best.left - cb.left;
    }
  } else {
    const offsetParent: Element = popupEl.offsetParent || document.documentElement;
    const parentRect = offsetParent.getBoundingClientRect();
    const parentStyle = getComputedStyle(offsetParent);
    const bl = parseFloat(parentStyle.borderLeftWidth) || 0;
    const bt = parseFloat(parentStyle.borderTopWidth) || 0;
    if (offsetParent === document.body || offsetParent === document.documentElement) {
      top = best.top + window.scrollY;
      left = best.left + window.scrollX;
    } else {
      top = best.top - parentRect.top - bt + (offsetParent.scrollTop || 0);
      left = best.left - parentRect.left - bl + (offsetParent.scrollLeft || 0);
    }
  }

  // La flecha vive en su módulo: si no ha llegado todavía, se pide y esta llamada sale sin ella.
  const calculateArrow: CalculateArrow | null = arrowRegistrada();
  if (arrow && !calculateArrow) loadingArrow ??= import('./position/arrow.js').catch(() => null);
  const arrowPos = arrow && calculateArrow
    ? calculateArrow(best.placement, anchor, best, size, arrowSize, arrowPadding, arrowPlacement)
    : null;

  return {
    top,
    left,
    viewportTop,
    viewportLeft,
    placement: best.placement,
    strategy,
    availableWidth: avail.width,
    availableHeight: avail.height,
    arrow: arrowPos,
    anchor,
    popupSize: size,
  };
}

export function isVirtualElement(v: unknown): boolean {
  return !!v && typeof (v as { getBoundingClientRect?: unknown }).getBoundingClientRect === 'function' && !(v instanceof Element);
}

// ── popup-dismiss ──
/**
 * popup-dismiss.js — el "mientras está abierto" de un popup.
 *
 * Todo panel flotante del kit (iswc-dropdown, iswc-context-menu, y cualquiera que
 * venga) necesita exactamente lo mismo mientras está abierto:
 *
 *   · Escape lo cierra.
 *   · Un pointerdown fuera lo cierra.
 *   · Al hacer scroll o redimensionar, o se recoloca o se cierra.
 *   · Y al cerrar hay que quitar TODOS esos listeners, incluidos los que se
 *     pusieron en `document` y `window`, que sobreviven al elemento.
 *
 * Eso último es lo que hace que valga la pena tenerlo en un sitio: cada
 * componente lo escribía con su propio par `#setupListeners/#teardown`, y
 * basta olvidar un `capture: true` en el remove para dejar un listener global
 * colgado del documento cada vez que se abre el panel.
 *
 * Este módulo NO decide dónde se coloca el panel ni cómo se abre: el anclaje
 * de iswc-dropdown (a un trigger) y el de iswc-context-menu (a las coordenadas
 * del click derecho) son distintos a propósito, y forzarlos al mismo molde
 * complicaría los dos. Aquí solo vive el ciclo de escucha.
 *
 * Uso:
 *
 *   #dismiss = createPopupDismiss(this, {
 *     onEscape:     () => this.close(),
 *     onOutside:    () => this.close(),
 *     onReposition: () => this.#reposition(),   // ya viene con rAF
 *   });
 *
 *   abrir()  { …;  this.#dismiss.attach(); }
 *   cerrar() { …;  this.#dismiss.detach(); }
 */

/**
 * Opciones del ciclo de cierre compartido por iswc-dropdown, iswc-context-menu,
 * iswc-palette-selector y cualquier popup que necesite el patrón "abrir →
 * escuchar Escape/fuera/scroll → cerrar y limpiar".
 */

/**
 * @param host  El componente dueño del popup. Se usa para saber qué es
 *              "dentro" (vía `composedPath`, que sí atraviesa el Shadow DOM:
 *              con `e.target` a secas un click en el panel parecería venir
 *              de fuera).
 * @returns `{ attach, detach, get attached() }`
 */
export function createPopupDismiss(host: HTMLElement, options: PopupDismissOptions = {}) {
  const {
    onEscape,
    onKeydown,
    onOutside,
    onReposition,
    onScroll,
    scrollLock = false,
    lockScroll = false,
  } = options;
  let enganchado = false;
  let raf = 0;
  let overflowPrevio: string | null = null;

  const alPulsar = (e: KeyboardEvent) => {
    // Con capas apiladas (un select dentro de un dialog) Escape cierra solo la de arriba.
    if (e.key === 'Escape' && esLayerSuperior(host)) onEscape?.();
    onKeydown?.(e);
  };

  const alApuntar = (e: PointerEvent) => {
    // composedPath ve el interior del shadow: sin esto, un pointerdown en el
    // propio panel se leería como "fuera" y lo cerraría al instante.
    if (e.composedPath().includes(host)) return;
    onOutside?.();
  };

  /**
   * BLOQUEO DE SCROLL (10-dic-2026): mientras el popup está abierto nada FUERA de él se desplaza (rueda, dedo,
   * teclas de desplazamiento). Vale aunque el scroll viva en secciones y no en <html>. Dentro del popup sí, pero
   * sin encadenar: si su lista llega al tope, la página de detrás tampoco se mueve.
   *
   * **Por defecto NO se bloquea** (`lockScroll: false`, como manda la spec de componentes: «no bloquear scroll por
   * defecto»): los popups que son un `<dialog showModal()>` ya bloquean la página por sí solos (capa superior del
   * navegador) y los que no (un panel `position: fixed`) se reposicionan al hacer scroll. El que lo quiera lo pide
   * con `lockScroll: true`.
   */
  const puedeDesplazar = (camino: EventTarget[], dy: number): boolean => {
    for (const n of camino) {
      if (n === host) return false;
      if (!(n instanceof Element)) continue;
      const st = getComputedStyle(n);
      if (!/(auto|scroll)/.test(st.overflowY) || n.scrollHeight <= n.clientHeight) continue;
      if (dy < 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1) return true;
    }
    return false;
  };
  let tocY = 0;
  const alTocar = (e: TouchEvent) => { tocY = e.touches[0]?.clientY ?? 0; };
  /** Suelta el popup (lo llama `detach` y el propio bloqueo cuando el dueño desaparece). */
  function soltar(): void {
    if (!enganchado) return;
    enganchado = false;
    desapilar(host);

    document.removeEventListener('keydown', alPulsar, true);
    document.removeEventListener('pointerdown', alApuntar, true);
    if (onScroll) window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('scroll', alMove, true);
    window.removeEventListener('resize', alMove);
    document.removeEventListener('wheel', alRodar, true);
    document.removeEventListener('touchstart', alTocar, true);
    document.removeEventListener('touchmove', alRodar, true);
    document.removeEventListener('keydown', alKeyScroll, true);
    cancelAnimationFrame(raf);

    if (overflowPrevio !== null) {
      document.documentElement.style.overflow = overflowPrevio;
      overflowPrevio = null;
    }
  }

  const alRodar = (e: Event) => {
    // El dueño desapareció con el popup abierto: suelta el bloqueo (si no, la página se queda sin scroll).
    if (!host.isConnected) { soltar(); return; }
    const camino = e.composedPath();
    if (!camino.includes(host)) { e.preventDefault(); return; }
    const dy = e instanceof WheelEvent ? e.deltaY : tocY - ((e as TouchEvent).touches[0]?.clientY ?? tocY);
    if (!puedeDesplazar(camino, dy)) e.preventDefault();
  };
  const TECLAS_SCROLL = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ']);
  const alKeyScroll = (e: KeyboardEvent) => {
    if (TECLAS_SCROLL.has(e.key) && !e.composedPath().includes(host)) e.preventDefault();
  };

  const alMove = () => {
    if (!onReposition) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => onReposition());
  };

  return {
    get attached() { return enganchado; },

    attach() {
      if (enganchado) return;
      enganchado = true;
      apilar({ host, modal: false, cerrar: null, contenedor: null, previo: null, inertes: [], liberados: [] });

      if (onEscape || onKeydown) document.addEventListener('keydown', alPulsar, true);
      if (onOutside) document.addEventListener('pointerdown', alApuntar, true);

      if (lockScroll) {
        document.addEventListener('wheel', alRodar, { capture: true, passive: false });
        document.addEventListener('touchstart', alTocar, { capture: true, passive: true });
        document.addEventListener('touchmove', alRodar, { capture: true, passive: false });
        document.addEventListener('keydown', alKeyScroll, true);
      }
      if (scrollLock) {
        overflowPrevio = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
      } else {
        // capture: el scroll de un contenedor interno no burbujea hasta
        // window; en fase de captura sí se ve.
        if (onScroll) window.addEventListener('scroll', onScroll, true);
        if (onReposition) {
          window.addEventListener('scroll', alMove, true);
          window.addEventListener('resize', alMove, { passive: true });
        }
      }
    },

    detach() {
      soltar();
    },
  };
}

// ── capas ──
/**
 * Pila única de capas del documento (F8, paridad con el `dismissible-stack` de Web Awesome).
 *
 * Flotantes (`createPopupDismiss`) y modales (`abrirCapaModal`) se apilan en orden de apertura: Escape y el clic fuera
 * son SOLO de la capa de arriba, así que un `select` abierto dentro de un `dialog` se cierra primero. Un modal además:
 *
 *   · pone `inert` en los hermanos de cada ancestro del host hasta `<body>` (y lo quita al cerrar solo donde lo puso;
 *     si el host estaba dentro de algo inertizado por un modal anterior, lo libera mientras esté abierto);
 *   · atrapa Tab dentro del contenedor, también a través de los shadow roots de los `iswc-*` que tenga dentro;
 *   · enfoca `inicial`, el primer `[autofocus]` o el primer enfocable, y al cerrar devuelve el foco a quien lo tenía.
 *
 * Lo que tiene `[popover]` (toasts, paneles en la capa superior) no se inertiza.
 */
const Layers: Layer[] = [];

const ENFOCABLE = 'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),iframe,[contenteditable=""],[contenteditable="true"],[tabindex]:not([tabindex="-1"])';
const NUNCA_INERTE = 'script,style,link,template,[popover]';

/** `true` si `host` es la capa de arriba (o si no hay capas). */
export function esLayerSuperior(host: HTMLElement): boolean {
  const tope = Layers[Layers.length - 1];
  return !tope || tope.host === host;
}

function apilar(layer: Layer): void {
  desapilar(layer.host, false);
  Layers.push(layer);
  if (layer.modal && Layers.filter((c) => c.modal).length === 1) document.addEventListener('keydown', alKeyboardModal, true);
}

function desapilar(host: HTMLElement, restaurar = true): Layer | null {
  const k = Layers.findIndex((c) => c.host === host);
  if (k < 0) return null;
  const [layer] = Layers.splice(k, 1);
  if (!Layers.some((c) => c.modal)) document.removeEventListener('keydown', alKeyboardModal, true);
  if (restaurar && layer?.modal) {
    for (const el of layer.inertes) el.removeAttribute('inert');
    for (const el of layer.liberados) el.setAttribute('inert', '');
  }
  return layer ?? null;
}

/** Elemento con el foco, atravesando shadow roots. */
function enfocado(): Element | null {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}

/** Enfocables visibles dentro de `raiz`, en orden de documento, entrando en los shadow roots abiertos. */
function enfocables(raiz: ParentNode, out: HTMLElement[] = []): HTMLElement[] {
  for (const el of raiz.querySelectorAll<HTMLElement>('*')) {
    if (el.closest('[inert]')) continue;
    if (el.matches(ENFOCABLE) && el.getClientRects().length > 0) out.push(el);
    if (el.shadowRoot) enfocables(el.shadowRoot, out);
  }
  return out;
}

/** Enfocables del host: los de su shadow y después los proyectados desde el light DOM. */
function enfocablesOf(host: HTMLElement): HTMLElement[] {
  return host.shadowRoot ? [...enfocables(host.shadowRoot), ...enfocables(host)] : enfocables(host);
}

function alKeyboardModal(e: KeyboardEvent): void {
  const tope = Layers[Layers.length - 1];
  if (!tope?.modal) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    tope.cerrar?.('escape');
    return;
  }
  if (e.key !== 'Tab') return;
  const list = enfocablesOf(tope.host);
  const actual = enfocado();
  const i = list.findIndex((el) => el === actual || el.shadowRoot?.contains(actual));
  const fin = list.length - 1;
  if (fin < 0 || (e.shiftKey ? i <= 0 : i === -1 || i === fin)) {
    e.preventDefault();
    (list[e.shiftKey ? fin : 0] ?? tope.contenedor ?? tope.host).focus?.();
  }
}

/** Abre `host` como capa modal: `inert` alrededor, trampa de Tab, Escape y foco inicial. Idempotente. */
export function openLayerModal(host: HTMLElement, options: LayerModalOptions): void {
  if (Layers.some((c) => c.host === host && c.modal)) return;
  const inertes: Element[] = [];
  const liberados: Element[] = [];
  const previo = enfocado();
  // Sube hasta <body> cruzando los shadow roots (un dialog dentro de otro componente también aísla la página).
  for (let n: Element | null = options.inertizar === false ? null : host; n && n !== document.body && n !== document.documentElement; ) {
    if (n.hasAttribute('inert')) {
      n.removeAttribute('inert');
      liberados.push(n);
    }
    const padre = n.parentNode as Element | ShadowRoot | null;
    for (const hermano of padre?.children ?? []) {
      if (hermano === n || hermano.hasAttribute('inert') || hermano.matches(NUNCA_INERTE)) continue;
      hermano.setAttribute('inert', '');
      inertes.push(hermano);
    }
    n = n.parentElement ?? (padre instanceof ShadowRoot ? padre.host : null);
  }
  const contenedor = options.contenedor ?? null;
  apilar({ host, modal: true, cerrar: options.cerrar, contenedor, previo, inertes, liberados });
  const destino = options.inicial ?? host.querySelector<HTMLElement>('[autofocus]') ?? enfocablesOf(host)[0] ?? contenedor ?? host;
  destino.focus?.({ preventScroll: true });
}

/** Cierra la capa modal de `host`: quita el `inert` que puso y devuelve el foco. */
export function closeLayerModal(host: HTMLElement): void {
  const layer = desapilar(host);
  const previo = layer?.previo as HTMLElement | null | undefined;
  if (previo?.isConnected) previo.focus?.({ preventScroll: true });
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `MARGIN_VIEW_PX` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const MARGEN_VISTA_PX = MARGIN_VIEW_PX;

/**
 * @deprecated Renombrado a `esLayerSuperior` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const esCapaSuperior = esLayerSuperior;

/**
 * @deprecated Renombrado a `openLayerModal` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const abrirCapaModal = openLayerModal;

/**
 * @deprecated Renombrado a `closeLayerModal` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const cerrarCapaModal = closeLayerModal;
