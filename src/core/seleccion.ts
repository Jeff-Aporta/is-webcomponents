// @contexto INDICE.md · src/core/README.md
/**
 * seleccion — elegir varios es igual en toda lista (mensajes, perfiles, empresas, filas…). Sin DOM propio: escucha
 * los gestos en el host, guarda ids y marca los elementos; cada catálogo pone la presentación y sus acciones extra.
 *
 *   const sel = seleccion(this, { items: '.fila', idDe: (el) => el.dataset.id!, alCambiar: (ids) => barra.count = ids.length });
 *
 * Spec y ficha: `src/core/seleccion.md`.
 */
import { registrarTerminos, resolverLocale, termino } from './localize.js';
import { OpcionesSeleccionSchema } from './seleccion.schemas.ts';
import type { AccionMenuSeleccion, AccionSeleccion, Marcable, OpcionesSeleccion, Seleccion } from './seleccion.schemas.ts';

registrarTerminos('es', { seleccionElegir: 'Seleccionar', seleccionQuitar: 'Quitar de la selección' });

/** Cuánto hay que mantener pulsado y cuánto se puede mover sin que deje de contar. */
export const PULSACION_MS = 450;
export const HOLGURA_PX = 8;

/** Lo que conserva su uso dentro de un elemento: tocarlo no elige. */
const INTERACTIVO = 'button,a[href],input,select,textarea,label,summary,[contenteditable]:not([contenteditable="false"]),'
  + '[role="button"],[role="link"],[role="checkbox"],[role="switch"],[role="menuitem"],[role="slider"],'
  + 'iswc-button,iswc-check-icon-button,iswc-checkbox,iswc-switch,iswc-input,iswc-select,iswc-dropdown';
/** Donde se escribe: ahí el teclado es del campo. */
const EDITABLE = 'input,select,textarea,[contenteditable]:not([contenteditable="false"]),iswc-input,iswc-textarea';
/** Fuera de la lista, tocar esto no suelta: es donde se usa lo elegido. */
const CONSERVA = 'iswc-batch-bar,iswc-context-menu,iswc-dialog,iswc-drawer,dialog,[role="menu"],[role="dialog"],[data-seleccion-conserva]';
const FOCUSEABLE = 'button,a[href],input,select,textarea,summary';

/** Las acciones extra que aplican con `n` elegidos. */
export function accionesPara(acciones: AccionSeleccion[], n: number): AccionSeleccion[] {
  return acciones.filter((a) => n >= (a.minimo ?? 0) && n <= (a.maximo ?? Infinity));
}

/** El id de elementos que no traen uno propio: dura lo que dura el nodo. */
export function idPorNodo(): (el: Element) => string {
  const ids = new WeakMap<Element, string>();
  let siguiente = 0;
  return (el) => {
    const id = ids.get(el) ?? `n${siguiente++}`;
    ids.set(el, id);
    return id;
  };
}

const casa = (n: unknown, selector: string): boolean => !!(n as Element)?.matches?.(selector);

/** Si ese elemento (o lo que lo contiene) es donde se usa lo elegido: una barra de lote, un menú, un diálogo. Ir a él no suelta. */
export const conservaSeleccion = (el: Element): boolean => !!el.closest?.(CONSERVA);

export function seleccion(host: HTMLElement, opciones: OpcionesSeleccion): Seleccion {
  const o = OpcionesSeleccionSchema.parse(opciones);
  const activa = o.modo !== 'ninguno';
  const teclado = o.teclado ?? !o.controlada;
  const elegidos = new Set<string>();
  const control = new AbortController();
  const marcados = new Set<Element>();
  let ancla: string | null = null;
  /** Lo que había antes del tramo de teclado: mayús+flechas lo estira y lo encoge sobre esta base. */
  let base: Set<string> | null = null;
  let pulsacion: { temporizador: ReturnType<typeof setTimeout>; x: number; y: number; soltarEstilo: () => void } | null = null;
  let tragarClic = false;
  let puntero = 'mouse';
  /** Se empezó a sumar con el dedo o con el menú: desde ahí un clic sin teclas suma o quita, aunque la lista elija al clic. */
  let sumando = false;

  const items = (): Element[] => typeof o.items === 'function'
    ? [...o.items()]
    : [...(host.shadowRoot?.querySelectorAll(o.items) ?? []), ...host.querySelectorAll(o.items)];
  const existentes = (): string[] => o.ids?.() ?? items().map(o.idDe);
  const recorrido = (): string[] => o.recorrido?.() ?? existentes();
  const enOrden = (): string[] => existentes().filter((id) => elegidos.has(id));

  /** El elemento de la lista por el que pasa el evento, y si antes pasó por algo interactivo de dentro. */
  function resolver(e: Event): { el: HTMLElement; id: string; dentro: boolean } | null {
    const lista = new Set(items());
    let dentro = false;
    for (const n of e.composedPath()) {
      if (n === host) break;
      if (lista.has(n as Element)) return { el: n as HTMLElement, id: o.idDe(n as Element), dentro };
      if (casa(n, INTERACTIVO)) dentro = true;
    }
    return null;
  }

  function marcar(): void {
    if (o.controlada) return;
    const lista = items();
    for (const el of lista) {
      const id = o.idDe(el);
      const si = elegidos.has(id);
      if (!activa) continue;
      marcados.add(el);
      el.setAttribute('aria-selected', String(si));
      const marcable = el as Marcable;
      if (typeof marcable.estado === 'function') marcable.estado('selected', si);
      else el.toggleAttribute('data-selected', si);
      // Para el teclado cada elemento tiene que poder recibir el foco.
      if (!el.hasAttribute('tabindex') && !casa(el, FOCUSEABLE)) el.setAttribute('tabindex', '0');
    }
  }

  function avisar(ids: string[]): void {
    host.dispatchEvent(new CustomEvent('iswc-seleccion', { bubbles: true, composed: true, detail: { ids } }));
    o.alCambiar?.(ids);
  }

  /** Aplica un cambio sobre lo elegido y avisa solo si cambió. */
  function cambiar(hacer: () => void): void {
    const antes = [...elegidos].sort().join('\n');
    hacer();
    if (!elegidos.size) sumando = false;
    marcar();
    if (antes !== [...elegidos].sort().join('\n')) avisar(enOrden());
  }

  function poner(ids: string[]): void {
    const hay = new Set(existentes());
    for (const id of ids) {
      if (!hay.has(id)) continue;
      if (o.modo === 'uno') elegidos.clear();
      elegidos.add(id);
    }
  }

  const elegir = (id: string | string[]) => { if (activa) cambiar(() => poner([id].flat())); };
  const quitar = (id: string | string[]) => cambiar(() => { for (const i of [id].flat()) elegidos.delete(i); });
  const alternar = (id: string) => (elegidos.has(id) ? quitar(id) : elegir(id));
  const soltar = () => { ancla = null; base = null; cambiar(() => elegidos.clear()); };
  const fijar = (ids: string[]) => {
    elegidos.clear();
    poner(ids);
    if (!elegidos.size) sumando = false;
    marcar();
  };
  const todos = () => { if (o.modo === 'multiple') cambiar(() => poner(existentes())); };

  function actualizar(): void {
    cambiar(() => {
      const hay = new Set(existentes());
      for (const id of [...elegidos]) if (!hay.has(id)) elegidos.delete(id);
      if (ancla !== null && !hay.has(ancla)) ancla = null;
    });
  }

  function tramo(desde: string, hasta: string): string[] {
    const todosIds = recorrido();
    const a = todosIds.indexOf(desde);
    const b = todosIds.indexOf(hasta);
    if (a < 0 || b < 0) return [hasta];
    return todosIds.slice(Math.min(a, b), Math.max(a, b) + 1);
  }

  function cancelarPulsacion(): void {
    if (!pulsacion) return;
    clearTimeout(pulsacion.temporizador);
    pulsacion.soltarEstilo();
    pulsacion = null;
  }

  /** En el dedo, mantener pulsado marcaría el texto y abriría el menú del sistema: se apaga mientras dura el gesto. */
  function sinTextoMarcado(el: HTMLElement): () => void {
    const estilo = el.style;
    if (!estilo) return () => {};
    const antes = [estilo.getPropertyValue('user-select'), estilo.getPropertyValue('-webkit-touch-callout')];
    estilo.setProperty('user-select', 'none');
    estilo.setProperty('-webkit-touch-callout', 'none');
    return () => {
      estilo.setProperty('user-select', antes[0]!);
      estilo.setProperty('-webkit-touch-callout', antes[1]!);
    };
  }

  function consumir(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
  }

  const oir = (blanco: EventTarget, tipo: string, hacer: (e: never) => void, captura = true) =>
    blanco.addEventListener(tipo, hacer as EventListener, { capture: captura, signal: control.signal });

  oir(host, 'pointerdown', (e: PointerEvent) => {
    cancelarPulsacion();
    tragarClic = false;
    puntero = e.pointerType || 'mouse';
    if (!activa || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const item = resolver(e);
    if (!item || item.dentro) return;
    const soltarEstilo = puntero === 'mouse' ? () => {} : sinTextoMarcado(item.el);
    pulsacion = {
      x: e.clientX,
      y: e.clientY,
      soltarEstilo,
      temporizador: setTimeout(() => {
        tragarClic = true;
        ancla = item.id;
        base = null;
        sumando = true;
        elegir(item.id);
        (globalThis.navigator as Navigator | undefined)?.vibrate?.(15);
      }, PULSACION_MS),
    };
  });
  oir(host, 'pointermove', (e: PointerEvent) => {
    if (pulsacion && Math.hypot(e.clientX - pulsacion.x, e.clientY - pulsacion.y) > HOLGURA_PX) cancelarPulsacion();
  });
  for (const tipo of ['pointerup', 'pointercancel', 'dragstart', 'scroll']) oir(host, tipo, cancelarPulsacion);
  oir(host, 'pointerleave', cancelarPulsacion, false);

  // Mayús+clic marcaría texto de la lista.
  oir(host, 'mousedown', (e: MouseEvent) => { if (activa && e.shiftKey && resolver(e)) e.preventDefault(); });

  oir(host, 'click', (e: MouseEvent) => {
    if (tragarClic) {
      tragarClic = false;
      consumir(e);
      return;
    }
    if (!activa) return;
    const item = resolver(e);
    const mod = e.ctrlKey || e.metaKey;
    if (!item) {
      // El fondo de la lista suelta; sus botones, barras y menús no.
      if (!o.controlada && !mod && !e.shiftKey && !e.composedPath().some((n) => casa(n, INTERACTIVO) || casa(n, CONSERVA))) soltar();
      return;
    }
    if (item.dentro) return;
    base = null;
    // Donde el clic no abre nada, sus avisos (`…-click`) salen igual: no se le quita el clic a la lista.
    const reservar = () => { if (o.clic === 'abre' || sumando) consumir(e); };
    if (e.shiftKey && o.modo === 'multiple') {
      reservar();
      const desde = ancla ?? item.id;
      ancla = desde;
      elegir(tramo(desde, item.id));
      return;
    }
    ancla = item.id;
    if (mod || e.shiftKey || sumando || (o.clic === 'abre' && elegidos.size)) {
      reservar();
      alternar(item.id);
    } else if (o.clic === 'elige') cambiar(() => { elegidos.clear(); poner([item.id]); });
  });

  oir(host, 'contextmenu', (e: MouseEvent) => {
    if (!activa) return;
    // El dedo mantenido dispara además el menú del sistema: ahí manda la pulsación larga.
    if (puntero === 'touch' && (pulsacion || tragarClic)) {
      consumir(e);
      return;
    }
    cancelarPulsacion();
    const item = resolver(e);
    if (!o.menu || !item || item.dentro || e.shiftKey || String(globalThis.getSelection?.() ?? '')) return;
    consumir(e);
    const marcado = elegidos.has(item.id);
    const ids = marcado ? enOrden() : [item.id];
    const locale = resolverLocale(host);
    const primera: AccionMenuSeleccion = marcado
      ? { id: 'quitar', titulo: termino(locale, 'seleccionQuitar'), icono: 'mdi:checkbox-blank-off-outline' }
      : { id: 'seleccionar', titulo: termino(locale, 'seleccionElegir'), icono: 'mdi:checkbox-marked-outline' };
    // Con la tecla de menú no hay puntero: el menú sale junto al elemento.
    const caja = e.clientX || e.clientY ? null : item.el.getBoundingClientRect?.();
    o.menu({
      id: item.id,
      ids,
      x: caja ? caja.left : e.clientX,
      y: caja ? caja.bottom : e.clientY,
      acciones: [primera, ...accionesPara(o.acciones, ids.length).map(({ id, titulo, icono }) => ({ id, titulo, icono }))],
      ejecutar: (accion) => {
        if (accion === 'seleccionar') {
          ancla = item.id;
          sumando = true;
          elegir(item.id);
        } else if (accion === 'quitar') quitar(item.id);
        else host.dispatchEvent(new CustomEvent('iswc-seleccion-accion', { bubbles: true, composed: true, detail: { accion, ids } }));
      },
    });
  });

  function escapar(e: KeyboardEvent): void {
    if (!elegidos.size) return;
    consumir(e);
    soltar();
  }

  oir(host, 'keydown', (e: KeyboardEvent) => {
    if (!activa || !teclado || casa(e.composedPath()[0], EDITABLE)) return;
    if (e.key === 'Escape') return o.controlada ? undefined : escapar(e);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === o.teclaTodos.toLowerCase()) {
      if (o.modo !== 'multiple') return;
      consumir(e);
      todos();
      return;
    }
    const item = resolver(e);
    if (!item || item.dentro) return;
    if (e.key === ' ') {
      consumir(e);
      ancla = item.id;
      base = null;
      alternar(item.id);
      return;
    }
    const paso = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!paso || !e.shiftKey || o.modo !== 'multiple') return;
    consumir(e);
    const todosIds = recorrido();
    const destino = todosIds[todosIds.indexOf(item.id) + paso];
    if (destino === undefined) return;
    if (!base) {
      ancla = item.id;
      base = new Set(elegidos);
    }
    const desde = ancla ?? item.id;
    const antes = base;
    cambiar(() => {
      elegidos.clear();
      for (const id of [...antes, ...tramo(desde, destino)]) elegidos.add(id);
    });
    (items().find((el) => o.idDe(el) === destino) as HTMLElement | undefined)?.focus?.();
  });

  const pagina = globalThis.document as Document | undefined;
  if (pagina && !o.controlada) {
    oir(pagina, 'click', (e: MouseEvent) => {
      if (!elegidos.size || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const camino = e.composedPath();
      if (camino.includes(host)) return;
      // Un diálogo que CONTIENE la lista no cuenta: solo lo que está fuera de ella.
      const ancestros = new Set<unknown>();
      for (let n: unknown = host; n; n = (n as Node).parentNode ?? (n as ShadowRoot).host) ancestros.add(n);
      if (!camino.some((n) => !ancestros.has(n) && casa(n, CONSERVA))) soltar();
    });
    // Tras elegir con el dedo el foco queda en la página: Escape también tiene que soltar desde ahí.
    oir(pagina, 'keydown', (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const camino = e.composedPath();
      if (camino.includes(host)) return;
      if (camino[0] === pagina.body || camino[0] === pagina.documentElement || camino.some((n) => casa(n, 'iswc-batch-bar'))) escapar(e);
    }, false);
  }

  let observador: MutationObserver | null = null;
  if (!o.controlada && typeof MutationObserver !== 'undefined') {
    observador = new MutationObserver(actualizar);
    observador.observe(host, { childList: true, subtree: true });
    if (host.shadowRoot) observador.observe(host.shadowRoot, { childList: true, subtree: true });
  }

  // Solo en los roles que lo admiten; una lista suelta (`role="list"`) no.
  const admite = /^(listbox|grid|tree|treegrid|tablist)$/.test(host.getAttribute?.('role') ?? 'listbox');
  if (o.modo === 'multiple' && !o.controlada && admite) host.setAttribute('aria-multiselectable', 'true');
  marcar();

  return {
    get elegidos() { return enOrden(); },
    elegir,
    quitar,
    alternar,
    todos,
    soltar,
    actualizar,
    fijar,
    desconectar() {
      cancelarPulsacion();
      control.abort();
      observador?.disconnect();
      elegidos.clear();
      for (const el of marcados) {
        el.removeAttribute('aria-selected');
        const marcable = el as Marcable;
        if (typeof marcable.estado === 'function') marcable.estado('selected', false);
        else el.removeAttribute('data-selected');
      }
      if (!o.controlada) host.removeAttribute('aria-multiselectable');
    },
  };
}
