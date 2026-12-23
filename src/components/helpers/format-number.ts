// @contexto INDICE.md · src/components/helpers/format-number.md
import { define } from '@jeff-aporta/iswc-base/core/base/iswc-element.js';
import { createFormatElement } from './format.js';
import css from 'iswc:css';

/**
 * <iswc-format-number> — alias de <iswc-format type="number">.
 *
 * La implementación vive UNA sola vez en `iswc-format` (el núcleo del kit);
 * este tag es el puente histórico: fija el tipo `number` y conserva su API.
 *
 * Atributos
 *   value                    number — el número a formatear
 *   type                     decimal | currency | percent | unit (default decimal)
 *   currency                 ISO 4217 (p.ej. USD, COP)
 *   locale                   BCP 47 (default: html lang → sistema → es)
 *   minimum-fraction-digits  number
 *   maximum-fraction-digits  number
 *   minimum-integer-digits   number — ceros a la izquierda vía Intl (1–21)
 *   pad-start                carácter de relleno (default "0" si hay pad-length)
 *   pad-length               longitud mínima del texto ya formateado (padStart)
 */

const OBSERVED = [
  'value', 'type', 'currency', 'locale',
  'minimum-fraction-digits', 'maximum-fraction-digits', 'minimum-integer-digits',
  'pad-start', 'pad-length',
];

class IswcFormatNumber extends createFormatElement('number') {
  static override tag = 'iswc-format-number';
  static override css = css;
  static override observed = [...OBSERVED];

  /** El número a formatear (null si no hay o no es número). */
  override get value(): number | null {
    const raw = this.getAttribute('value');
    if (raw == null || raw === '') return null;
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : null;
  }
  override set value(v: number | string | null | undefined) {
    if (v == null || v === '') this.removeAttribute('value');
    else this.setAttribute('value', String(v));
  }
}

define(IswcFormatNumber, 'IswcFormatNumber');
