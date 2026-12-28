// @contexto INDICE.md · src/core/README.md
/**
 * iswc-form-chrome.ts — Chrome comun de los controles de formulario (F8): etiqueta, ayuda y texto de error.
 *
 *   class IswcFoo extends IswcFormChrome { … }
 *
 * `IswcFormControl` (core/iswc-form-control.ts) trae la parte de formulario: validez, estados y valor. El chrome
 * (lo que rodea al campo) vive aqui, en su propio modulo, para que solo lo paguen los controles que lo usan.
 *
 * BORRADOR (apagado por defecto): con `draft="<clave>"` lo escrito se guarda en cada cambio del usuario y vuelve al
 * montar el control, asi un formulario que se cierra sin querer no pierde nada. `draft-area`: `session` (defecto, muere
 * con la pestana) o `local`. `draft-ttl`: minutos que vive (defecto, un dia). Al aplicar o enviar, el consumidor llama
 * `clearDraft()`; al reabrir un control que nunca se desmonto, `restoreDraft()`. Una contrasena no se guarda nunca.
 *
 * El chrome son tres propiedades (`label`, `hint`, `error-text`), la marca `error` (el consumidor la fuerza sin
 * texto) y `estadoChrome()`: lo que se ve ahora en cada hueco.
 */
import { IswcFormControl } from './iswc-form-control.js';
import { prop } from './iswc-reactive.js';
import { listIswcKeys, readIswc, removeIswc, writeIswc } from './iswc-storage.js';
import type { AreaIswc } from './schemas.ts';

const PREFIJO_BORRADOR = 'draft:';
const TTL_BORRADOR_MIN = 24 * 60;

/** Texto de un borrador vigente; `null` si no hay, caduco o no se entiende (y entonces se borra). */
function leerBorrador(nombre: string, area: AreaIswc): string | null {
  const crudo = readIswc(nombre, area);
  if (crudo === null) return null;
  try {
    const b = JSON.parse(crudo) as { v?: unknown; hasta?: unknown };
    if (typeof b.v === 'string' && typeof b.hasta === 'number' && b.hasta > Date.now()) return b.v;
  } catch { /* no es un borrador */ }
  removeIswc(nombre, area);
  return null;
}

/** Areas donde ya se barrieron los borradores caducos en esta pagina. */
const barridas = new Set<AreaIswc>();
function barrerCaducos(area: AreaIswc): void {
  if (barridas.has(area)) return;
  barridas.add(area);
  for (const k of listIswcKeys(area)) if (k.startsWith(`iswc:${PREFIJO_BORRADOR}`)) leerBorrador(k, area);
}

export class IswcFormChrome extends IswcFormControl {
  /** Etiqueta del campo (tambien por el slot `label`). */
  @prop() accessor label = '';
  /** Ayuda del campo (tambien por el slot `hint`). */
  @prop() accessor hint = '';
  /** Texto de error (sustituye a la ayuda cuando hay error). */
  @prop() accessor errorText = '';
  /** Marca de error forzada por el consumidor (sin texto). */
  @prop({ type: 'bool' }) accessor error = false;
  /** Clave del borrador. Vacia = sin borrador. */
  @prop() accessor draft = '';
  /** Donde vive el borrador. */
  @prop({ attr: 'draft-area', enum: ['session', 'local'] }) accessor draftArea: AreaIswc = 'session';
  /** Minutos que vive el borrador desde la ultima tecla. */
  @prop({ attr: 'draft-ttl', type: 'num' }) accessor draftTtl: number | null = null;

  constructor() {
    super();
    const guardar = (e: Event): void => { if (e.target === this) this.#guardarBorrador(); };
    this.addEventListener('iswc-input', guardar);
    this.addEventListener('iswc-change', guardar);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.draft) this.restoreDraft();
  }

  /** Nombre del borrador, o '' si no se guarda: sin clave, o una contrasena. */
  get #borrador(): string {
    return this.draft && this.getAttribute('type') !== 'password' ? PREFIJO_BORRADOR + this.draft : '';
  }

  #guardarBorrador(): void {
    const nombre = this.#borrador;
    const v = (this as unknown as { value?: unknown }).value;
    if (!nombre || typeof v !== 'string') return;
    const minutos = this.draftTtl && this.draftTtl > 0 ? this.draftTtl : TTL_BORRADOR_MIN;
    if (v) writeIswc(nombre, JSON.stringify({ v, hasta: Date.now() + minutos * 60_000 }), this.draftArea);
    else removeIswc(nombre, this.draftArea);
  }

  /** Pone en el control lo que quedo a medias. `true` si habia algo; avisa con `iswc-draft-restore`. */
  restoreDraft(): boolean {
    const nombre = this.#borrador;
    if (!nombre || !('value' in this)) return false;
    barrerCaducos(this.draftArea);
    const v = leerBorrador(nombre, this.draftArea);
    if (v === null) return false;
    (this as unknown as { value: string }).value = v;
    this.emit('iswc-draft-restore', { value: v });
    return true;
  }

  /** Olvida el borrador (se aplico o se envio). El valor del control no cambia. */
  clearDraft(): void {
    if (this.#borrador) removeIswc(this.#borrador, this.draftArea);
  }

  override formResetCallback(): void {
    this.clearDraft();
    super.formResetCallback();
  }

  /**
   * Lo que el chrome muestra ahora: el texto de cada hueco y si hay error.
   * El error sale de `error-text`; si no lo hay, del mensaje de la validacion nativa (solo tras interactuar).
   */
  estadoChrome(): { etiqueta: string; ayuda: string; error: string; invalido: boolean } {
    const failed = this.interactuado && this.internals?.validity?.valid === false;
    const invalido = this.error || failed;
    return {
      etiqueta: this.label.trim(),
      ayuda: this.hint.trim(),
      error: invalido ? (this.errorText || (failed ? this.validationMessage : '')) : '',
      invalido,
    };
  }
}
