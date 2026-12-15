// @contexto INDICE.md · src/components/helpers/format.md
import { formato, resolverLocale } from '@jeff-aporta/iswc-base/core/localize.js';
import type { ByteUnit, ExcelPreset, RelativeUnit, NumberFormatKind, RelativeStyle, RelativeNumeric, TextCase, FormatType, FormatBytesOpts } from './schemas.ts';
import { IswcElement, define } from '@jeff-aporta/iswc-base/core/iswc-element.js';
import css from 'iswc:css';

/**
 * <iswc-format type="…"> — Formateo con Intl + presets estilo Excel.
 *
 *   <iswc-format type="date"   value="2026-08-01" pattern="yyyy-mm-dd"></iswc-format>
 *   <iswc-format type="number" value="1234.5"     pattern="#,##0.00"></iswc-format>
 *   <iswc-format type="number" value="0.42"       format="percent"></iswc-format>
 *   <iswc-format type="text"   value="hola mundo" case="title"></iswc-format>
 *   <iswc-format type="bytes"  value="2048"       display="long"></iswc-format>
 *   <iswc-format type="relative" date="2026-08-01T00:00:00Z" sync></iswc-format>
 *
 * Atributos comunes
 *   type     date | number | bytes | relative | text
 *   value    dato a formatear (en relative también `date`)
 *   locale   BCP 47
 *   pattern  código Excel-like (ver EXCEL_PATTERNS) — tiene prioridad sobre
 *            format/atributos sueltos cuando coincide
 *
 * number: format = decimal|currency|percent|unit|scientific|compact|integer|accounting
 * text:   case = upper|lower|title|capitalize ; truncate ; pad-start/pad-end + pad-length
 *
 * Esta clase es la ÚNICA implementación de los formateadores del kit:
 * <iswc-format-date>, <iswc-format-number>, <iswc-format-bytes> e
 * <iswc-relative-time> son alias que delegan aquí con su `type` fijo.
 */

/**
 * Parseo laxo de fecha compartido por los formateadores.
 * Acepta timestamp numérico, `YYYY-MM-DD` (interpretado en hora local) o
 * cualquier cosa que `new Date()` entienda. Devuelve null si no es válida.
 * @param {string|number|null|undefined} raw
 * @returns {Date|null}
 */
export function parseLooseDate(raw: string|number|null|undefined) {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const d = new Date(Number(s));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const only = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (only) {
    const d = new Date(+only[1], +only[2] - 1, +only[3]);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Unidades y multiplicadores compartidos por los formateadores de bytes. */
export const BYTE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'] as const;
export const BYTE_MULT: Record<ByteUnit, number> = {
  byte: 1,
  kilobyte: 1024,
  megabyte: 1048576,
  gigabyte: 1073741824,
  terabyte: 1099511627776,
  petabyte: 1125899906842624,
};

/** Convierte `value` expresado en `unit` a bytes. */
export function toBytes(value: number, unit: string): number {
  return value * BYTE_MULT[BYTE_UNITS.includes(unit as ByteUnit) ? (unit as ByteUnit) : 'byte'];
}

/**
 * Escala bytes a unidad legible y la formatea con Intl.
 */
export function formatBytes(bytes: number, { locale, display = 'short', autofit = false }: FormatBytesOpts = {}) {
  let i = 0;
  let n = Math.abs(bytes);
  while (i < BYTE_UNITS.length - 1 && n / 1024 >= 1) {
    n /= 1024;
    i += 1;
  }
  const scaled = (bytes < 0 ? -1 : 1) * n;
  // Autofit: evita 0.2 MB; prioriza enteros cuando n ≥ 10 o es entero.
  const maxFrac = autofit
    ? ((i === 0 || Number.isInteger(n) || n >= 10) ? 0 : 1)
    : (n < 10 && i > 0 ? 1 : 2);

  try {
    return formato('number', resolverLocale(null, locale), {
      style: 'unit',
      unit: BYTE_UNITS[i],
      unitDisplay: display,
      maximumFractionDigits: maxFrac,
    }).format(scaled);
  } catch {
    const sizes = display === 'long'
      ? ['bytes', 'kilobytes', 'megabytes', 'gigabytes', 'terabytes', 'petabytes']
      : ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    return `${bytes < 0 ? '-' : ''}${n.toFixed(maxFrac)} ${sizes[i]}`;
  }
}

// ── Tipos de presets (discriminated union sobre `kind`) ──────────────────

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = /* html */ `<span part="value" class="value"></span>`;

const OBSERVED: readonly string[] = [
  'type', 'value', 'date', 'locale', 'format', 'pattern',
  // date
  'weekday', 'era', 'year', 'month', 'day',
  'hour', 'minute', 'second', 'time-zone', 'time-zone-name', 'hour-format',
  // number
  'currency', 'minimum-fraction-digits', 'maximum-fraction-digits',
  // bytes
  'unit', 'display', 'autofit',
  // relative
  'style', 'numeric', 'sync',
  // text
  'case', 'truncate', 'pad-start', 'pad-end', 'pad-length',
  // a11y
  'label', 'live',
];

const DATE_ATTR_TO_OPT: Record<string, keyof Intl.DateTimeFormatOptions> = {
  weekday: 'weekday',
  era: 'era',
  year: 'year',
  month: 'month',
  day: 'day',
  hour: 'hour',
  minute: 'minute',
  second: 'second',
  'time-zone': 'timeZone',
  'time-zone-name': 'timeZoneName',
};

const RELATIVE_UNITS: ReadonlyArray<readonly [RelativeUnit, number]> = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];
const NUMBER_VALID_FORMAT: readonly NumberFormatKind[] = [
  'decimal', 'currency', 'percent', 'unit', 'scientific', 'compact', 'integer', 'accounting',
];
const RELATIVE_VALID_STYLE: readonly RelativeStyle[] = ['long', 'short', 'narrow'];
const RELATIVE_VALID_NUMERIC: readonly RelativeNumeric[] = ['always', 'auto'];
const TEXT_CASES: readonly TextCase[] = ['upper', 'lower', 'title', 'capitalize'];
const TYPE_PARTS: Record<FormatType, string> = {
  date: 'date', number: 'number', bytes: 'bytes', relative: 'time', text: 'text',
};
/** Clase CSS del span interno por tipo: la hereda el alias de su tipo. */
const TYPE_CLASSES: Record<FormatType, string> = {
  date: 'date', number: 'number', bytes: 'bytes', relative: 'time', text: 'text',
};
/** Etiqueta del span interno: `<time>` para fechas, `<span>` para el resto. */
const TYPE_TAGS: Record<FormatType, string> = {
  date: 'time', number: 'span', bytes: 'span', relative: 'time', text: 'span',
};
const VALID_TYPES: readonly FormatType[] = ['date', 'number', 'bytes', 'relative', 'text'];

/** Presets inspirados en categorías de formato de Excel. Claves normalizadas en minúsculas. */
const EXCEL_PATTERNS: Record<string, ExcelPreset> = {
  // General / Number
  general: { kind: 'number', opts: {} },
  '0': { kind: 'number', opts: { maximumFractionDigits: 0, minimumFractionDigits: 0, useGrouping: false } },
  '0.00': { kind: 'number', opts: { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false } },
  '0.000': { kind: 'number', opts: { minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: false } },
  '#,##0': { kind: 'number', opts: { maximumFractionDigits: 0, useGrouping: true } },
  '#,##0.00': { kind: 'number', opts: { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true } },
  // Percent
  '0%': { kind: 'number', opts: { style: 'percent', maximumFractionDigits: 0 } },
  '0.00%': { kind: 'number', opts: { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 } },
  // Scientific
  '0.00e+00': { kind: 'number', opts: { notation: 'scientific', minimumFractionDigits: 2, maximumFractionDigits: 2 } },
  '##0.0e+0': { kind: 'number', opts: { notation: 'scientific', minimumFractionDigits: 1, maximumFractionDigits: 1 } },
  // Currency (símbolo vía locale / currency attr)
  '$#,##0': { kind: 'currency', digits: 0 },
  '$#,##0.00': { kind: 'currency', digits: 2 },
  '€#,##0.00': { kind: 'currency', digits: 2, currency: 'EUR' },
  // Accounting
  accounting: { kind: 'accounting', digits: 2 },
  // Fraction
  '# ?/?': { kind: 'fraction', maxDen: 9 },
  '# ??/??': { kind: 'fraction', maxDen: 99 },
  '@': { kind: 'text' },
  // Date / Time
  'yyyy-mm-dd': { kind: 'date', opts: { year: 'numeric', month: '2-digit', day: '2-digit' } },
  'dd/mm/yyyy': { kind: 'date', opts: { day: '2-digit', month: '2-digit', year: 'numeric' } },
  'mm/dd/yyyy': { kind: 'date', opts: { month: '2-digit', day: '2-digit', year: 'numeric' } },
  'd/m/yyyy': { kind: 'date', opts: { day: 'numeric', month: 'numeric', year: 'numeric' } },
  'd-mmm-yy': { kind: 'date', opts: { day: 'numeric', month: 'short', year: '2-digit' } },
  'd-mmm-yyyy': { kind: 'date', opts: { day: 'numeric', month: 'short', year: 'numeric' } },
  'mmm-yy': { kind: 'date', opts: { month: 'short', year: 'numeric' } },
  'mmmm yyyy': { kind: 'date', opts: { month: 'long', year: 'numeric' } },
  'dddd, mmmm d, yyyy': {
    kind: 'date',
    opts: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
  },
  'h:mm': { kind: 'date', opts: { hour: 'numeric', minute: '2-digit', hour12: false } },
  'hh:mm': { kind: 'date', opts: { hour: '2-digit', minute: '2-digit', hour12: false } },
  'h:mm am/pm': { kind: 'date', opts: { hour: 'numeric', minute: '2-digit', hour12: true } },
  'h:mm:ss': { kind: 'date', opts: { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false } },
  'h:mm:ss am/pm': {
    kind: 'date',
    opts: { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true },
  },
  'yyyy-mm-dd h:mm': {
    kind: 'date',
    opts: {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: 'numeric', minute: '2-digit', hour12: false,
    },
  },
  'yyyy-mm-dd hh:mm:ss': {
    kind: 'date',
    opts: {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false,
    },
  },
};

function normalizePattern(raw: string | null | undefined): string {
  return String(raw ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Aproxima un decimal a fracción a/b con denominador ≤ maxDen (estilo Excel). */
function toFraction(n: number, maxDen: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const whole = Math.floor(abs);
  const frac = abs - whole;
  if (frac < 1e-9) return `${sign}${whole}`;
  let bestN = 1;
  let bestD = 1;
  let bestErr = Math.abs(frac - 1);
  for (let d = 1; d <= maxDen; d += 1) {
    const num = Math.round(frac * d);
    const err = Math.abs(frac - num / d);
    if (err < bestErr - 1e-12 || (Math.abs(err - bestErr) < 1e-12 && d < bestD)) {
      bestErr = err;
      bestN = num;
      bestD = d;
    }
  }
  if (bestN === 0) return `${sign}${whole}`;
  if (bestN === bestD) return `${sign}${whole + 1}`;
  return whole > 0 ? `${sign}${whole} ${bestN}/${bestD}` : `${sign}${bestN}/${bestD}`;
}

function titleCase(s: string): string {
  return s.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

/**
 * <iswc-format> — la implementación única de los formateadores del kit.
 *
 * Los alias (<iswc-format-date>, <iswc-format-number>, <iswc-format-bytes> e
 * <iswc-relative-time>) heredan de aquí y fijan su `kind`.
 */
export class FormatElement extends IswcElement {
  static override tag = 'iswc-format';
  static override css = css;
  static override observed = [...OBSERVED];

  #el!: HTMLElement;
  #timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    super();
    const shadow = this.shadowRoot!;
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.#el = shadow.querySelector<HTMLElement>('.value')!;
  }

  override onConnected(): void {
    this.#syncPart();
    this.#render();
    this.#setupSync();
  }

  override onDisconnected(): void {
    this.#clearSync();
  }

  override onAttributeChanged(name: string): void {
    if (name === 'type') {
      this.#syncPart();
      this.#clearSync();
      this.#render();
      this.#setupSync();
    } else if (name === 'sync') {
      this.#clearSync();
      this.#setupSync();
      this.#render();
    } else {
      this.#render();
    }
  }

  /**
   * Tipo efectivo de la pieza: el atributo `type` si es válido; los alias
   * lo fijan en código (heredan y sobrescriben este getter).
   */
  protected get kind(): FormatType {
    const v = this.getAttribute('type');
    return (v && (VALID_TYPES as readonly string[]).includes(v)) ? (v as FormatType) : 'date';
  }

  get type(): FormatType { return this.kind; }
  set type(v: FormatType | '' | null) {
    if (v == null || v === '') this.removeAttribute('type');
    else this.setAttribute('type', v);
  }

  get value(): string | number | null {
    return this.getAttribute('value');
  }
  set value(v: string | number | null | undefined) {
    if (v == null || v === '') this.removeAttribute('value');
    else this.setAttribute('value', String(v));
  }

  get date(): string { return this.getAttribute('date') ?? ''; }
  set date(v: string | null | undefined) {
    if (v == null || v === '') this.removeAttribute('date');
    else this.setAttribute('date', String(v));
  }

  get locale(): string {
    return resolverLocale(this, this.getAttribute('locale'));
  }
  set locale(v: string | null | undefined) {
    if (v == null || v === '') this.removeAttribute('locale');
    else this.setAttribute('locale', String(v));
  }

  get pattern(): string { return this.getAttribute('pattern') ?? ''; }
  set pattern(v: string | null | undefined) {
    if (v == null || v === '') this.removeAttribute('pattern');
    else this.setAttribute('pattern', String(v));
  }

  /**
   * Etiqueta explícita (a11y): si está, se usa como `aria-label` del host;
   * si no, se construye un resumen automático con el texto visible, el
   * locale y el instante ISO.
   */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(v: string | null | undefined) {
    if (v == null || v === '') this.removeAttribute('label');
    else this.setAttribute('label', String(v));
  }

  /**
   * Modo live (a11y): con `live="polite"` el host lleva `aria-live="polite"`
   * y `aria-atomic="true"`. Valores: '' | 'off' | 'polite' | 'assertive'.
   */
  get live(): '' | 'off' | 'polite' | 'assertive' {
    const v = (this.getAttribute('live') || '').toLowerCase();
    return (['off', 'polite', 'assertive'] as readonly string[]).includes(v) ? (v as 'off' | 'polite' | 'assertive') : '';
  }
  set live(v: '' | 'off' | 'polite' | 'assertive') {
    if (!v) this.removeAttribute('live');
    else this.setAttribute('live', v);
  }

  #syncPart(): void {
    const kind = this.kind;
    const clase = `value ${TYPE_CLASSES[kind]}`;
    const etiqueta = TYPE_TAGS[kind];
    if (this.#el.tagName.toLowerCase() !== etiqueta || this.#el.className !== clase) {
      const nuevo = document.createElement(etiqueta);
      nuevo.className = clase;
      this.shadowRoot!.replaceChildren(nuevo);
      this.#el = nuevo;
    }
    this.#el.setAttribute('part', TYPE_PARTS[kind]);
    this.dataset.type = kind;
  }

  /**
   * `aria-live` del host: manda el atributo `live`; si no hay, el tipo
   * `relative` con `sync` avisa con `polite` (el texto cambia solo).
   */
  #syncLive(): void {
    const live = this.live;
    if (live) {
      this.setAttribute('aria-live', live);
      this.setAttribute('aria-atomic', 'true');
      return;
    }
    if (this.kind === 'relative' && this.hasAttribute('sync')) {
      this.setAttribute('aria-live', 'polite');
      this.setAttribute('aria-atomic', 'true');
      return;
    }
    this.removeAttribute('aria-live');
    this.removeAttribute('aria-atomic');
  }

  /**
   * `aria-label` del host: la etiqueta explícita gana; si no, el resumen
   * automático (texto visible + locale + instante ISO).
   */
  #syncAriaLabel(visible: string, d: Date | null): void {
    const explicita = this.label.trim();
    if (explicita) {
      this.setAttribute('aria-label', explicita);
      return;
    }
    if (!d) {
      this.removeAttribute('aria-label');
      return;
    }
    const iso = d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    this.setAttribute('aria-label', `${visible} (${this.locale}, ${iso})`);
  }

  #resolvePattern(): ExcelPreset | null {
    const key = normalizePattern(this.pattern);
    if (!key) return null;
    return EXCEL_PATTERNS[key] ?? null;
  }

  #formatWithIntlNumber(n: number, opts: Intl.NumberFormatOptions): string {
    try {
      return formato('number', this.locale, opts).format(n);
    } catch {
      return String(n);
    }
  }

  #applyExcelPattern(preset: ExcelPreset): boolean {
    const raw = this.getAttribute('value');
    if (preset.kind === 'text') {
      this.#renderText(raw ?? '');
      return true;
    }
    if (preset.kind === 'date') {
      const d = parseLooseDate(raw);
      if (!d) {
        this.#el.textContent = '';
        return true;
      }
      try {
        this.#el.textContent = formato('date', this.locale, preset.opts).format(d);
      } catch {
        this.#el.textContent = d.toLocaleString(this.locale);
      }
      // `dateTime` requiere HTMLTimeElement; el template usa `<span>` pero
      // permitimos el set via cast (silencioso si no existe el atributo).
      (this.#el as HTMLTimeElement).dateTime = d.toISOString();
      return true;
    }
    if (raw == null || raw === '') {
      this.#el.textContent = '';
      return true;
    }
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) {
      this.#el.textContent = '';
      return true;
    }

    if (preset.kind === 'fraction') {
      this.#el.textContent = toFraction(n, preset.maxDen);
      return true;
    }
    if (preset.kind === 'currency' || preset.kind === 'accounting') {
      const currency = preset.currency || this.getAttribute('currency') || 'USD';
      const opts: Intl.NumberFormatOptions = {
        style: 'currency',
        currency,
        minimumFractionDigits: preset.digits,
        maximumFractionDigits: preset.digits,
      };
      if (preset.kind === 'accounting') {
        (opts as Intl.NumberFormatOptions & { currencySign?: string }).currencySign = 'accounting';
      }
      this.#el.textContent = this.#formatWithIntlNumber(n, opts);
      return true;
    }
    if (preset.kind === 'number') {
      this.#el.textContent = this.#formatWithIntlNumber(n, { ...preset.opts });
      return true;
    }
    return false;
  }

  #renderDate(): void {
    const preset = this.#resolvePattern();
    if (preset?.kind === 'date' || preset?.kind === 'text') {
      this.#applyExcelPattern(preset);
      return;
    }
    const d = parseLooseDate(this.date || this.value);
    if (!d) {
      this.#el.textContent = '';
      this.#el.removeAttribute('datetime');
      this.#syncAriaLabel('', null);
      return;
    }
    const opts: Intl.DateTimeFormatOptions = {};
    for (const [attr, key] of Object.entries(DATE_ATTR_TO_OPT)) {
      const v = this.getAttribute(attr);
      if (v) (opts as Record<string, string>)[key] = v;
    }
    const hf = this.getAttribute('hour-format');
    if (hf === '12') opts.hour12 = true;
    else if (hf === '24') opts.hour12 = false;
    if (Object.keys(opts).length === 0) {
      opts.dateStyle = 'medium';
      opts.timeStyle = 'short';
    }
    let visible: string;
    try {
      visible = formato('date', this.locale, opts).format(d);
    } catch {
      visible = d.toLocaleString(this.locale);
    }
    this.#el.textContent = visible;
    (this.#el as HTMLTimeElement).dateTime = d.toISOString();
    this.#syncAriaLabel(visible, d);
  }

  /**
   * Estilo del número: el atributo `format`; si falta, el atributo `type`
   * (así lo llama el alias <iswc-format-number>).
   */
  #numberStyle(): NumberFormatKind {
    const porFormat = this.getAttribute('format');
    if (porFormat && (NUMBER_VALID_FORMAT as readonly string[]).includes(porFormat)) {
      return porFormat as NumberFormatKind;
    }
    const porType = this.getAttribute('type');
    if (porType && (NUMBER_VALID_FORMAT as readonly string[]).includes(porType)) {
      return porType as NumberFormatKind;
    }
    return 'decimal';
  }

  #renderNumber(): void {
    const preset = this.#resolvePattern();
    if (preset) {
      this.#applyExcelPattern(preset);
      return;
    }
    const raw = this.getAttribute('value');
    if (raw == null || raw === '') {
      this.#el.textContent = '';
      return;
    }
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) {
      this.#el.textContent = '';
      return;
    }
    const style = this.#numberStyle();
    const opts: Intl.NumberFormatOptions = {};
    switch (style) {
      case 'currency':
        opts.style = 'currency';
        opts.currency = this.getAttribute('currency') || 'USD';
        break;
      case 'accounting':
        opts.style = 'currency';
        opts.currency = this.getAttribute('currency') || 'USD';
        (opts as Intl.NumberFormatOptions & { currencySign?: string }).currencySign = 'accounting';
        break;
      case 'percent':
        opts.style = 'percent';
        break;
      case 'unit':
        opts.style = 'unit';
        opts.unit = this.getAttribute('unit') || 'kilobyte';
        break;
      case 'scientific':
        opts.notation = 'scientific';
        break;
      case 'compact':
        opts.notation = 'compact';
        opts.compactDisplay = 'short';
        break;
      case 'integer':
        opts.maximumFractionDigits = 0;
        opts.minimumFractionDigits = 0;
        break;
      case 'decimal':
      default:
        opts.style = 'decimal';
        break;
    }
    const min = this.getAttribute('minimum-fraction-digits');
    const max = this.getAttribute('maximum-fraction-digits');
    const minN = min != null && min !== '' ? parseInt(min, 10) : NaN;
    const maxN = max != null && max !== '' ? parseInt(max, 10) : NaN;
    if (Number.isFinite(minN)) opts.minimumFractionDigits = minN;
    if (Number.isFinite(maxN)) opts.maximumFractionDigits = maxN;
    const minInt = this.getAttribute('minimum-integer-digits');
    const minIntN = minInt != null && minInt !== '' ? parseInt(minInt, 10) : NaN;
    if (Number.isFinite(minIntN) && minIntN >= 1) opts.minimumIntegerDigits = Math.min(21, minIntN);
    let texto = this.#formatWithIntlNumber(n, opts);
    // Relleno a la izquierda: `pad-length` con `pad-start` (relleno "0").
    const padLen = this.getAttribute('pad-length');
    const padN = padLen != null && padLen !== '' ? parseInt(padLen, 10) : NaN;
    if (Number.isFinite(padN) && padN > 0) {
      texto = texto.padStart(padN, this.getAttribute('pad-start') || '0');
    }
    this.#el.textContent = texto;
  }

  #renderBytes(): void {
    const raw = this.getAttribute('value');
    if (raw == null || raw === '') {
      this.#el.textContent = '';
      return;
    }
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) {
      this.#el.textContent = '';
      return;
    }
    const opts: FormatBytesOpts = {
      locale: this.locale,
      display: this.getAttribute('display') === 'long' ? 'long' : 'short',
      autofit: this.hasAttribute('autofit'),
    };
    this.#el.textContent = formatBytes(toBytes(n, this.getAttribute('unit') || 'byte'), opts);
  }

  /**
   * Estilo relativo: el atributo `style`; si falta, el atributo `format`
   * (así lo llama el alias <iswc-relative-time>).
   */
  #relativeStyle(): RelativeStyle {
    const porStyle = this.getAttribute('style');
    if (porStyle && (RELATIVE_VALID_STYLE as readonly string[]).includes(porStyle)) {
      return porStyle as RelativeStyle;
    }
    const porFormat = this.getAttribute('format');
    if (porFormat && (RELATIVE_VALID_STYLE as readonly string[]).includes(porFormat)) {
      return porFormat as RelativeStyle;
    }
    return 'long';
  }

  #relativeNumeric(): RelativeNumeric {
    const numericAttr = this.getAttribute('numeric');
    if (numericAttr && (RELATIVE_VALID_NUMERIC as readonly string[]).includes(numericAttr)) {
      return numericAttr as RelativeNumeric;
    }
    return 'auto';
  }

  #renderRelative(): void {
    const d = parseLooseDate(this.date || this.value);
    if (!d) {
      this.#el.textContent = '';
      this.#el.removeAttribute('datetime');
      this.#syncAriaLabel('', null);
      return;
    }
    const style = this.#relativeStyle();
    const numeric = this.#relativeNumeric();
    const now = Date.now();
    const diffSec = Math.round((d.getTime() - now) / 1000);
    const abs = Math.abs(diffSec);
    const visible = this.#formatRelative(d, diffSec, abs, style, numeric);
    this.#el.textContent = visible;
    (this.#el as HTMLTimeElement).dateTime = d.toISOString();
    this.#syncAriaLabel(visible, d);
  }

  #formatRelative(d: Date, diffSec: number, abs: number, style: RelativeStyle, numeric: RelativeNumeric): string {
    const unit = this.#pickUnit(abs);
    try {
      const rtf = formato('relative', this.locale, { numeric, style });
      return rtf.format(Math.round(diffSec / unit.segundos), unit.nombre);
    } catch {
      // Locale raro o motor sin RelativeTimeFormat completo → reintento es/en.
      try {
        const fallback = this.locale.toLowerCase().startsWith('en') ? 'en' : 'es';
        const rtf = formato('relative', fallback, { numeric, style });
        return rtf.format(Math.round(diffSec / unit.segundos), unit.nombre);
      } catch {
        return d.toLocaleString(this.locale);
      }
    }
  }

  /** Unidad de la diferencia: la mayor que cabe (o segundos). */
  #pickUnit(abs: number): { nombre: RelativeUnit; segundos: number } {
    for (const [nombre, segundos] of RELATIVE_UNITS) {
      if (abs >= segundos || nombre === 'second') return { nombre, segundos };
    }
    return { nombre: 'second', segundos: 1 };
  }

  #renderText(override: string): void {
    let s = override != null ? String(override) : (this.getAttribute('value') ?? '');
    const c = this.getAttribute('case');
    if (c && (TEXT_CASES as readonly string[]).includes(c)) {
      const cc = c as TextCase;
      if (cc === 'upper') s = s.toUpperCase();
      else if (cc === 'lower') s = s.toLowerCase();
      else if (cc === 'title') s = titleCase(s);
      else if (cc === 'capitalize') s = s.charAt(0).toUpperCase() + s.slice(1);
    }
    const trunc = this.getAttribute('truncate');
    const truncN = trunc != null && trunc !== '' ? parseInt(trunc, 10) : NaN;
    if (Number.isFinite(truncN) && truncN >= 0 && s.length > truncN) {
      s = truncN <= 1 ? '…' : `${s.slice(0, truncN - 1)}…`;
    }
    const padLen = this.getAttribute('pad-length');
    const padN = padLen != null && padLen !== '' ? parseInt(padLen, 10) : NaN;
    if (Number.isFinite(padN) && padN > 0) {
      if (this.hasAttribute('pad-start')) {
        const fill = this.getAttribute('pad-start') || ' ';
        s = s.padStart(padN, fill);
      }
      if (this.hasAttribute('pad-end')) {
        const fill = this.getAttribute('pad-end') || ' ';
        s = s.padEnd(padN, fill);
      }
    }
    this.#el.textContent = s;
    this.#el.removeAttribute('datetime');
  }

  #render(): void {
    this.#renderKind();
    this.#syncLive();
  }

  #renderKind(): void {
    const preset = this.#resolvePattern();
    // pattern puede forzar rama (p.ej. type=number + pattern fecha).
    if (preset && (preset.kind === 'date' || preset.kind === 'text' || preset.kind === 'fraction'
      || preset.kind === 'currency' || preset.kind === 'accounting' || preset.kind === 'number')) {
      if (this.kind === 'text' && preset.kind === 'text') {
        this.#renderText(this.getAttribute('value') ?? '');
        return;
      }
      if (this.kind === 'date' && preset.kind === 'date') {
        this.#applyExcelPattern(preset);
        return;
      }
      if (this.kind === 'number' || this.kind === 'date' || this.kind === 'text') {
        // number+pattern Excel, o pattern que redefine el tipo efectivo
        if (this.#applyExcelPattern(preset)) return;
      }
    }

    switch (this.kind) {
      case 'number':
        this.#renderNumber();
      break;
      case 'bytes':
        this.#renderBytes();
      break;
      case 'relative':
        this.#renderRelative();
      break;
      case 'text':
        this.#renderText(this.getAttribute('value') ?? '');
      break;
      case 'date':
      default: this.#renderDate();
    }
  }

  #clearSync(): void {
    if (this.#timer != null) {
      clearInterval(this.#timer);
      this.#timer = null;
    }
  }

  #setupSync(): void {
    this.#clearSync();
    if (this.kind === 'relative' && this.hasAttribute('sync')) {
      this.#timer = setInterval(() => this.#render(), 30000);
    }
  }
}

define(FormatElement, 'IswcFormat');

/**
 * @param {'date'|'number'|'bytes'|'relative'|'text'} defaultType
 * @param {string} tag — tag con el que se registra el alias
 */
export function createFormatElement(defaultType: FormatType, tag = ''): typeof FormatElement {
  class PrefixedFormat extends FormatElement {
    static override tag = tag;
    protected override get kind(): FormatType { return defaultType; }
  }
  return PrefixedFormat;
}

export { EXCEL_PATTERNS, normalizePattern };
