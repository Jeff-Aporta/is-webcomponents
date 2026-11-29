// @contexto INDICE.md · src/components/actions/opciones.md
import { IswcElement, define } from '@jeff-aporta/iswc-base/core/iswc-element.js';
import { IswcReactive, prop, state } from '@jeff-aporta/iswc-base/core/iswc-reactive.js';
import { registrarTerminos } from '@jeff-aporta/iswc-base/core/localize.js';
import { html, repetir } from '@jeff-aporta/iswc-base/core/plantilla.js';
import {
  PLACEMENTS_AUTO,
  abrirCapaModal,
  cerrarCapaModal,
  computePosition,
  createPopupDismiss,
} from '@jeff-aporta/iswc-base/core/position.js';
import { bloquearScroll } from '@jeff-aporta/iswc-base/components/layout/utils/scroll-lock.js';
import type { Placement } from '@jeff-aporta/iswc-base/core/schemas/position.schemas.js';
import css from 'iswc:css';
import type { OpcionesEventos } from './schemas/opciones.schemas.js';

registrarTerminos('es', { opciones: 'Opciones', confirmar: 'Confirmar' });

/**
 * <iswc-opciones> — Web Component (vanilla, zero dependencies).
 *
 * Presenta una lista de opciones o una confirmación (sí/no) y elige la SUPERFICIE según el
 * ancho de la pantalla: en móvil y en pantallas estrechas, una hoja inferior (drawer desde
 * ABAJO, con asa y opciones táctiles grandes); en tablet y escritorio, un desplegable
 * ANCLADO al disparador (popover que se reubica si no cabe) o un modal centrado, según lo
 * que se pida.
 *
 *   <iswc-button id="acciones">Acciones</iswc-button>
 *   <iswc-opciones for="acciones" label="Acciones del documento">
 *     <iswc-opcion value="editar" icon="mdi:pencil">Editar</iswc-opcion>
 *     <iswc-opcion value="borrar" icon="mdi:delete" tono="peligro">Borrar</iswc-opcion>
 *   </iswc-opciones>
 *
 * Atributos
 *   open              boolean — si esta abierto (reflected).
 *   modo              auto | dropdown | modal | drawer (defecto 'auto').
 *                     auto     → estrecho: drawer; ancho: dropdown si hay disparador, modal si no.
 *                     dropdown → desplegable anclado al disparador (reubicado si no cabe).
 *                     modal    → modal centrado.
 *                     drawer   → hoja inferior (drawer desde abajo, con asa).
 *                     Una CONFIRMACION nunca se presenta como dropdown: cae a modal.
 *   for               string  — id del disparador externo (abre y cierra al pulsarlo).
 *   label             string  — nombre accesible del panel (defecto: «Opciones»).
 *   titulo            string  — titulo de la confirmacion.
 *   mensaje           string  — texto de la confirmacion.
 *   aceptar           string  — texto del boton de aceptar (defecto: «Aceptar»).
 *   cancelar          string  — texto del boton de cancelar (defecto: «Cancelar»).
 *   tono              string  — tono del boton de aceptar: neutro | marca | exito | aviso |
 *                     peligro | info (y sus alias en ingles). Defecto: neutro.
 *   value             string  — valor de la opcion elegida.
 *   placement         top | bottom | start | end | … (defecto 'bottom-start'): donde se abre el dropdown.
 *   no-backdrop       boolean — SIN velo (solo en modal y drawer).
 *
 * Propiedades
 *   opciones          OpcionOpciones[] — las opciones por propiedad (tienen prioridad sobre las
 *                     declarativas). `opciones = [{ value, label, icon, tono, disabled }]`.
 *
 * Slots
 *   trigger           el disparador (si va dentro del componente). Alternativa a `for`.
 *   (default)         los `<iswc-opcion>` declarativos (no se proyectan: son declaraciones).
 *
 * Eventos
 *   iswc-elegir       detail: { value } — al elegir una opcion («aceptar»/«cancelar» en una
 *                     confirmacion).
 *   iswc-abrir        detail: { modo } — al abrirse el panel.
 *   iswc-cerrar       detail: { modo } — al cerrarse el panel.
 *
 * Metodos
 *   show() / hide() / toggle()
 *   IswcOpciones.confirmar({ titulo, mensaje, aceptar, cancelar, tono }) → Promise<boolean>
 *   confirmar({ titulo, mensaje, aceptar, cancelar, tono }) → Promise<boolean> (función suelta)
 *
 * CSS Parts: trigger-wrap, backdrop, panel, handle, header, title, message, list, option,
 *            icon, label, actions, accept, cancel
 */

/** Los modos de presentación del panel. */
const MODOS = ['auto', 'dropdown', 'modal', 'drawer'] as const;

/** `< 48rem`: por debajo de este ancho el panel es una hoja inferior. */
const MEDIO_ANGOSTO = '(max-width: 47.99rem)';

/** Tonos admitidos: los del kit en español y sus alias en inglés. */
const TONOS = new Set([
  'neutro', 'marca', 'exito', 'aviso', 'peligro', 'info',
  'neutral', 'brand', 'success', 'warning', 'danger',
]);

/** El tono canónico (el que entiende `iswc-button` y los tokens del kit). */
const TONO_CANONICO: Record<string, string> = {
  neutro: 'neutral',
  marca: 'brand',
  exito: 'success',
  aviso: 'warning',
  peligro: 'danger',
  info: 'info',
  neutral: 'neutral',
  brand: 'brand',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
};

/** Modos de presentación del panel. */
export type ModoOpciones = (typeof MODOS)[number];

/** Una opción del panel. */
export type OpcionOpciones = {
  value: string;
  label?: string;
  icon?: string;
  tono?: string;
  disabled?: boolean;
  selected?: boolean;
};

/** Opciones de la confirmación (`confirmar`). */
export type OpcionesConfirmar = {
  titulo?: string;
  mensaje?: string;
  aceptar?: string;
  cancelar?: string;
  tono?: string;
  modo?: ModoOpciones;
};

/**
 * El botón de una opción: es un `<button role="menuitem">` de verdad (teclado nativo).
 *
 * En el desplegable los items no son paradas de Tab (menú de ARIA: se recorren con las flechas);
 * en el modal y la hoja inferior sí lo son, porque el Tab tiene que poder recorrerlos.
 */
const plantillaOpcion = (o: OpcionOpciones, tabindex: string) => html`<button
  part="option"
  class="opcion"
  role="menuitem"
  type="button"
  tabindex=${tabindex}
  data-opcion=""
  data-value=${o.value}
  data-tono=${o.tono ?? ''}
  aria-current=${o.selected ? 'true' : null}
  ?disabled=${!!o.disabled}
>
  <iswc-icon class="icon" part="icon" icon=${o.icon || null} ?hidden=${!o.icon} aria-hidden="true"></iswc-icon>
  <span class="label" part="label">${o.label ?? o.value}</span>
</button>`;

class IswcOpciones extends IswcReactive {
  static override tag = 'iswc-opciones';
  declare static events: OpcionesEventos;
  static override css = css;
  static override deps = ['iswc-icon', 'iswc-button'];

  @prop({ type: 'bool' }) accessor open = false;
  @prop({ enum: MODOS }) accessor modo: ModoOpciones = 'auto';
  @prop({ attr: 'for' }) accessor trigger = '';
  @prop() accessor label = '';
  @prop() accessor titulo = '';
  @prop() accessor mensaje = '';
  @prop() accessor aceptar = '';
  @prop() accessor cancelar = '';
  @prop() accessor tono = '';
  @prop() accessor value = '';
  @prop({ enum: PLACEMENTS_AUTO }) accessor placement: Placement | 'auto' = 'bottom-start';
  @prop({ type: 'bool' }) accessor noBackdrop = false;
  @prop({ type: 'json', attr: false }) accessor opciones: OpcionOpciones[] = [];

  /** La superficie que se está usando ahora mismo (la decide el modo y el ancho). */
  @state() accessor modoEfectivo: ModoOpciones = 'dropdown';

  #medio: MediaQueryList;
  #abierto = false;
  #bloqueaScroll = false;
  #triggerEl: HTMLElement | null = null;
  #observador: MutationObserver | null = null;
  #uidCache: string | null = null;
  #panel: HTMLElement | null = null;
  #lista: HTMLElement | null = null;
  #acciones: HTMLElement | null = null;
  #backdrop: HTMLElement | null = null;

  constructor() {
    super();
    // La media query se toma en el constructor: si el ancho cambia con el panel abierto, se
    // recalcula la superficie (el desplegable pasa a hoja inferior y al revés).
    this.#medio = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(MEDIO_ANGOSTO)
      : { matches: false, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList;
  }

  /* Ciclo de vida */

  override onConnected(): void {
    // Los escuchas viven en el host (no en el shadow): el clic y el teclado llegan de los dos lados.
    this.addEventListener('click', this.#alClic);
    this.addEventListener('keydown', this.#alTecla);
    this.#medio.addEventListener('change', this.#alCambiarAncho);
    // Las opciones declarativas son live: si cambian sus atributos o su texto, se repinta.
    if (typeof MutationObserver !== 'undefined') {
      this.#observador = new MutationObserver((registros) => {
        // Solo interesan las opciones: los atributos del propio host (value, data-modo…) no repintan.
        const cambia = registros.some((r) => {
          if (r.type === 'childList') return true;
          const nodo = r.target as Element;
          return nodo !== this && nodo.localName === 'iswc-opcion';
        });
        if (cambia) this.solicitarRender();
      });
      this.#observador.observe(this, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['value', 'icon', 'tono', 'disabled', 'selected'],
      });
    }
    this.#vincularDisparador();
    if (this.open) this.#abrir();
  }

  override onDisconnected(): void {
    this.#medio.removeEventListener('change', this.#alCambiarAncho);
    this.#observador?.disconnect();
    this.#observador = null;
    this.#desvincularDisparador();
    this.#soltarCapa();
    this.#bloquearScroll(false);
  }

  override onAttributeChanged(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === 'open') {
      if (newVal !== null) this.#abrir();
      else this.#cerrar();
      return;
    }
    if (name === 'for') {
      this.#desvincularDisparador();
      this.#vincularDisparador();
      return;
    }
    if (name === 'placement') {
      this.#reposicionar();
      return;
    }
    if (name === 'modo' && this.#abierto) {
      // Cambiar el modo en caliente: se recalcula la superficie y se vuelve a pintar.
      this.#cerrar(false);
      this.#abrir();
    }
  }

  override actualizado(): void {
    const raiz = this.shadowRoot;
    if (!raiz) return;
    const panel = raiz.querySelector<HTMLElement>('.panel');
    if (panel !== this.#panel) {
      this.#panel = panel;
      if (panel && !panel.id) panel.id = `${this.#idBase()}-panel`;
    }
    this.#lista = raiz.querySelector<HTMLElement>('.lista');
    this.#acciones = raiz.querySelector<HTMLElement>('.acciones');
    this.#backdrop = raiz.querySelector<HTMLElement>('.backdrop');
    this.dataset.modo = this.modoEfectivo;
    this.estado('open', this.#abierto);
    this.#syncAriaDisparador();
  }

  /* API */

  show(): void {
    this.open = true;
  }

  hide(): void {
    this.open = false;
  }

  toggle(): void {
    this.open = !this.open;
  }

  /** Confirmación adaptable: devuelve `true` si se acepta y `false` si se cancela o se descarta. */
  static confirmar(opciones: OpcionesConfirmar = {}): Promise<boolean> {
    return confirmar(opciones);
  }

  /* Vista */

  override render() {
    const modo = this.modoEfectivo;
    const esModal = modo === 'modal' || modo === 'drawer';
    const opciones = this.#opcionesNormalizadas();
    const esConfirmacion = opciones.length === 0;
    const nombre = this.#nombreAccesible(esConfirmacion);
    const lista = esConfirmacion
      ? null
      : repetir(opciones, (o) => o.value, (o) => plantillaOpcion(o, esModal ? '0' : '-1'));
    return html`
      <span class="trigger-wrap" part="trigger-wrap" ?hidden=${esModal}><slot name="trigger"></slot></span>
      <div class="backdrop" part="backdrop" aria-hidden="true" ?hidden=${!esModal || this.noBackdrop}></div>
      <div
        class=${`panel ${modo}`}
        part="panel"
        role=${esModal ? (esConfirmacion ? 'alertdialog' : 'dialog') : null}
        aria-modal=${esModal ? 'true' : null}
        aria-label=${esModal ? nombre : null}
        tabindex="-1"
      >
        <div class="handle" part="handle" aria-hidden="true" ?hidden=${modo !== 'drawer'}></div>
        <div class="cabecera" part="header" ?hidden=${!this.titulo && !this.mensaje}>
          <h2 class="titulo" part="title">${this.titulo}</h2>
          <p class="mensaje" part="message">${this.mensaje}</p>
        </div>
        <div class="lista" part="list" role="menu" aria-label=${nombre} ?hidden=${esConfirmacion}>${lista}</div>
        <div class="acciones" part="actions" ?hidden=${!esConfirmacion}>
          <iswc-button class="cancelar" part="cancel" variant="text" color="text" @click=${this.#cancelar}>${this.cancelar || this.t('cancelar')}</iswc-button>
          <iswc-button class="aceptar" part="accept" variant="filled" color=${this.#tonoBoton()} @click=${this.#aceptar}>${this.aceptar || this.t('aceptar')}</iswc-button>
        </div>
      </div>
    `;
  }

  /* Opciones */

  /** Las opciones por propiedad mandan sobre las declarativas (son la intención más reciente). */
  #opcionesNormalizadas(): OpcionOpciones[] {
    const porPropiedad = Array.isArray(this.opciones) ? this.opciones : [];
    if (porPropiedad.length > 0) {
      return porPropiedad.map((o) => ({
        value: String(o?.value ?? ''),
        label: o?.label ? String(o.label) : undefined,
        icon: o?.icon ? String(o.icon) : undefined,
        tono: o?.tono ? String(o.tono) : undefined,
        disabled: !!o?.disabled,
        selected: !!o?.selected,
      }));
    }
    const salida: OpcionOpciones[] = [];
    for (const nodo of this.querySelectorAll(':scope > iswc-opcion')) {
      const el = nodo as IswcOpcion;
      salida.push({
        value: el.value,
        label: el.label,
        icon: el.icon,
        tono: el.tono,
        disabled: el.disabled,
        selected: el.selected,
      });
    }
    return salida;
  }

  /* Superficie */

  /** La superficie que toca: la pide el atributo `modo` y la acota el ancho de la pantalla. */
  #calcularModo(): ModoOpciones {
    const esConfirmacion = this.#opcionesNormalizadas().length === 0;
    let modo: ModoOpciones = this.modo;
    if (modo === 'auto') {
      if (this.#medio.matches) modo = 'drawer';
      else modo = this.#triggerEl ? 'dropdown' : 'modal';
    }
    // Una confirmación necesita un diálogo: nunca se presenta como desplegable.
    if (modo === 'dropdown' && esConfirmacion) modo = 'modal';
    return modo;
  }

  #alCambiarAncho = (): void => {
    if (!this.#abierto) return;
    const antes = this.modoEfectivo;
    const ahora = this.#calcularModo();
    if (antes === ahora) return;
    this.#cerrar(false);
    this.#abrir();
  };

  /* Apertura y cierre */

  #abrir(): void {
    if (this.#abierto || !this.isConnected) return;
    this.modoEfectivo = this.#calcularModo();
    this.#abierto = true;
    if (!this.hasAttribute('open')) this.setAttribute('open', '');
    this.dataset.state = 'opening';
    // El pintado es asíncrono (microtarea): se fuerza para poder medir y colocar el panel.
    this.actualizarAhora();
    this.dataset.state = 'open';
    this.#prepararSuperficie();
    this.emit('iswc-abrir', { modo: this.modoEfectivo });
  }

  #cerrar(avisar = true): void {
    if (!this.#abierto) return;
    this.#abierto = false;
    this.dataset.state = 'closing';
    if (this.hasAttribute('open')) this.removeAttribute('open');
    this.#soltarCapa();
    this.actualizarAhora();
    delete this.dataset.state;
    if (avisar) this.emit('iswc-cerrar', { modo: this.modoEfectivo });
  }

  /** Deja la superficie lista: velo, foco, capa modal y scroll bloqueado. */
  #prepararSuperficie(): void {
    const modo = this.modoEfectivo;
    if (modo === 'dropdown') {
      this.#dismiss.attach();
      document.addEventListener('pointerdown', this.#alPulsarFuera, true);
      this.#reposicionar();
      requestAnimationFrame(() => this.#reposicionar());
      this.#enfocarPrimera();
      return;
    }
    this.#bloquearScroll(true);
    abrirCapaModal(this, {
      cerrar: () => this.#cerrar(),
      inicial: this.#focoInicial(),
      contenedor: this.#panel,
    });
  }

  /** Cierra lo que abrió la superficie: la capa modal, el velo, el scroll y el foco. */
  #soltarCapa(): void {
    this.#dismiss.detach();
    document.removeEventListener('pointerdown', this.#alPulsarFuera, true);
    if (this.modoEfectivo !== 'dropdown') {
      cerrarCapaModal(this);
      this.#bloquearScroll(false);
    } else {
      this.#triggerEl?.focus({ preventScroll: true });
    }
  }

  #bloquearScroll(bloquear: boolean): void {
    if (this.#bloqueaScroll === bloquear) return;
    this.#bloqueaScroll = bloquear;
    bloquearScroll(bloquear);
  }

  /* Disparador */

  #vincularDisparador(): void {
    this.#desvincularDisparador();
    const el = this.#disparadorDelSlot() ?? this.#disparadorPorId();
    if (!el) return;
    this.#triggerEl = el;
    el.addEventListener('click', this.#alClicDisparador);
    this.#syncAriaDisparador();
  }

  #desvincularDisparador(): void {
    this.#triggerEl?.removeEventListener('click', this.#alClicDisparador);
    this.#triggerEl = null;
  }

  #disparadorDelSlot(): HTMLElement | null {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const els = slot?.assignedElements({ flatten: true }) ?? [];
    return (els[0] as HTMLElement | undefined) ?? null;
  }

  #disparadorPorId(): HTMLElement | null {
    const id = this.trigger;
    if (!id) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    const encontrado = root?.getElementById?.(id) ?? document.getElementById(id);
    return encontrado instanceof HTMLElement ? encontrado : null;
  }

  #alClicDisparador = (): void => {
    this.toggle();
  };

  #syncAriaDisparador(): void {
    const el = this.#triggerEl;
    if (!el) return;
    el.setAttribute('aria-haspopup', this.modoEfectivo === 'dropdown' ? 'menu' : 'dialog');
    el.setAttribute('aria-expanded', String(this.#abierto));
    const id = this.#panel?.id;
    if (id) el.setAttribute('aria-controls', id);
  }

  /* Clic y teclado */

  #alClic = (e: Event): void => {
    if (!this.#abierto) return;
    // El camino compuesto es el único que ve lo que hay DENTRO del shadow (el boton del panel).
    const ruta = e.composedPath();
    // El velo (modal y drawer) descarta: el clic fuera cierra.
    if (this.#backdrop && ruta.includes(this.#backdrop)) {
      this.#cerrar();
      return;
    }
    const opcion = ruta.find((n): n is HTMLElement =>
      n instanceof HTMLElement && n.hasAttribute('data-opcion')
    );
    if (opcion && this.#panel && ruta.includes(this.#panel)) {
      this.#elegir(opcion.getAttribute('data-value') ?? '');
    }
  };

  #alPulsarFuera = (e: PointerEvent): void => {
    const ruta = e.composedPath();
    if (ruta.includes(this)) return;
    if (this.#triggerEl && ruta.includes(this.#triggerEl)) return;
    this.#cerrar();
  };

  #alTecla = (e: KeyboardEvent): void => {
    if (!this.#abierto) return;
    const panel = this.#panel;
    if (!panel || !e.composedPath().includes(panel)) return;
    const opciones = this.#opcionesActivas();
    if (opciones.length === 0) return;
    const actual = opciones.findIndex((b) => b === this.#enfocado());
    const destino = ({
      ArrowDown: (actual + 1 + opciones.length) % opciones.length,
      ArrowUp: (actual - 1 + opciones.length) % opciones.length,
      Home: 0,
      End: opciones.length - 1,
    } as Record<string, number>)[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    opciones[destino]?.focus({ preventScroll: true });
  };

  /** El elemento con el foco, atravesando shadow roots. */
  #enfocado(): Element | null {
    let a: Element | null = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  #opcionesActivas(): HTMLElement[] {
    const lista = this.#lista;
    if (!lista) return [];
    return [...lista.querySelectorAll<HTMLButtonElement>('button[data-opcion]')].filter((b) => !b.disabled);
  }

  #focoInicial(): HTMLElement | null {
    if (this.#opcionesActivas().length > 0) return this.#opcionesActivas()[0] ?? null;
    // En una confirmación el foco va a la opción menos destructiva (WAI-APG, alertdialog).
    return this.#acciones?.querySelector<HTMLElement>('.cancelar') ?? this.#panel;
  }

  #enfocarPrimera(): void {
    const primera = this.#opcionesActivas()[0];
    if (primera) primera.focus({ preventScroll: true });
    else this.#acciones?.querySelector<HTMLElement>('.cancelar')?.focus({ preventScroll: true });
  }

  /* Elección */

  #elegir(valor: string): void {
    this.value = valor;
    this.emit('iswc-elegir', { value: valor });
    this.#cerrar();
  }

  #aceptar = (): void => {
    this.#elegir('aceptar');
  };

  #cancelar = (): void => {
    this.#elegir('cancelar');
  };

  /* Colocación (solo el desplegable) */

  #reposicionar(): void {
    if (this.modoEfectivo !== 'dropdown') return;
    const ancla = this.#triggerEl;
    const panel = this.#panel;
    if (!ancla || !panel) return;
    const r = computePosition({
      anchor: ancla,
      popupEl: panel,
      placement: this.placement,
      flip: true,
      shift: true,
      strategy: 'fixed',
      boundary: 'viewport',
    });
    if (!r) return;
    panel.style.position = 'fixed';
    panel.style.top = `${r.top}px`;
    panel.style.left = `${r.left}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.dataset.currentPlacement = r.placement;
  }

  /* Nombres */

  /** El nombre accesible del panel: el `label`, el título o el nombre por defecto del tipo. */
  #nombreAccesible(esConfirmacion: boolean): string {
    if (this.label) return this.label;
    if (this.titulo) return this.titulo;
    return esConfirmacion ? this.t('confirmar') : this.t('opciones');
  }

  #tonoBoton(): string {
    const bruto = (this.tono || '').trim().toLowerCase();
    if (!bruto || !TONOS.has(bruto)) return 'neutral';
    return TONO_CANONICO[bruto] ?? 'neutral';
  }

  #idBase(): string {
    if (!this.id) this.id = `iswc-opciones-${this.#uid()}`;
    return this.id;
  }

  #uid(): string {
    if (this.#uidCache) return this.#uidCache;
    try {
      this.#uidCache = crypto.randomUUID();
    } catch {
      // Navegadores sin randomUUID (o sin crypto): un id aleatorio sirve igual.
      this.#uidCache = Math.random().toString(36).slice(2, 10);
    }
    return this.#uidCache;
  }

  /** Ciclo de escucha del desplegable: Escape y reposicionado (el clic fuera es propio). */
  #dismiss = createPopupDismiss(this, {
    onEscape: () => this.#cerrar(),
    onReposition: () => this.#reposicionar(),
  });
}

/**
 * <iswc-opcion> — la declaración de una opción de `<iswc-opciones>`.
 *
 * No se proyecta (el panel pinta sus propios botones): es una DECLARACIÓN. Sus atributos son
 * `value`, `icon`, `tono`, `disabled` y `selected`; su texto es la etiqueta.
 */
class IswcOpcion extends IswcElement {
  static override tag = 'iswc-opcion';
  /** Es una declaración: no necesita shadow (el panel la pinta). */
  static override shadowInit: ShadowRootInit | null = null;

  /** El valor de la opción; si no lo tiene, su etiqueta. */
  get value(): string {
    return this.getAttribute('value') ?? this.label;
  }
  set value(v: string | null | undefined) {
    if (v == null) this.removeAttribute('value');
    else this.setAttribute('value', String(v));
  }

  /** La etiqueta: el texto del elemento. */
  get label(): string {
    return (this.textContent ?? '').trim();
  }

  /** Icono Iconify (`mdi:pencil`). */
  get icon(): string {
    return this.getAttribute('icon') ?? '';
  }
  set icon(v: string) {
    if (!v) this.removeAttribute('icon');
    else this.setAttribute('icon', v);
  }

  /** Tono de la opción: neutro | marca | exito | aviso | peligro | info. */
  get tono(): string {
    return this.getAttribute('tono') ?? '';
  }
  set tono(v: string) {
    if (!v) this.removeAttribute('tono');
    else this.setAttribute('tono', v);
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(v: boolean) {
    this.toggleAttribute('disabled', !!v);
  }

  get selected(): boolean {
    return this.hasAttribute('selected');
  }
  set selected(v: boolean) {
    this.toggleAttribute('selected', !!v);
  }
}

/**
 * Confirmación adaptable: abre un `<iswc-opciones>` en modo `auto` y resuelve `true` si el
 * usuario acepta y `false` si cancela, cierra o descarta.
 *
 *   if (await confirmar({ titulo: '¿Borrar?', mensaje: 'No se puede deshacer.', tono: 'peligro' })) { … }
 */
export function confirmar(opciones: OpcionesConfirmar = {}): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (typeof document === 'undefined') {
      resolve(false);
      return;
    }
    const el = document.createElement('iswc-opciones') as IswcOpciones;
    el.modo = opciones.modo ?? 'auto';
    if (opciones.titulo) el.titulo = opciones.titulo;
    if (opciones.mensaje) el.mensaje = opciones.mensaje;
    if (opciones.aceptar) el.aceptar = opciones.aceptar;
    if (opciones.cancelar) el.cancelar = opciones.cancelar;
    if (opciones.tono) el.tono = opciones.tono;
    let resuelto = false;
    const terminar = (valor: boolean): void => {
      if (resuelto) return;
      resuelto = true;
      resolve(valor);
      // Se quita DESPUÉS de que el panel se cierre solo (si no, la capa modal se queda viva).
      queueMicrotask(() => el.remove());
    };
    el.addEventListener('iswc-elegir', (e) => {
      terminar((e as CustomEvent<{ value?: string }>).detail?.value === 'aceptar');
    });
    el.addEventListener('iswc-cerrar', () => terminar(false));
    document.body.append(el);
    el.open = true;
  });
}

define(IswcOpciones, 'IswcOpciones');
define(IswcOpcion, 'IswcOpcion');
