// @contexto INDICE.md · src/components/helpers/relative-time.md
import { define } from '@jeff-aporta/iswc-base/core/iswc-element.js';
import type { RelativeStyle, RelativeNumeric } from './schemas/format.schemas.js';
import { createFormatElement } from './format.js';
import css from 'iswc:css';

/**
 * <iswc-relative-time> — alias de <iswc-format type="relative">.
 *
 * La implementación vive UNA sola vez en `iswc-format` (el núcleo del kit);
 * este tag es el puente histórico: fija el tipo `relative` y conserva su API.
 *
 * Atributos
 *   date      string | number — ISO o timestamp
 *   format    long | short | narrow (default long)
 *   numeric   always | auto (default auto)
 *   locale    BCP 47 — default: lang del documento → sistema → es
 *   sync      boolean — actualiza periódicamente (~30s)
 *   label     string — etiqueta explícita (aria-label del host)
 */

const OBSERVED = ['date', 'value', 'format', 'numeric', 'locale', 'sync', 'label'];
const VALID_FORMAT = ['long', 'short', 'narrow'] as const;
const VALID_NUMERIC = ['always', 'auto'] as const;

class IswcRelativeTime extends createFormatElement('relative') {
  static override tag = 'iswc-relative-time';
  static override css = css;
  static override observed = [...OBSERVED];

  /** Estilo del texto relativo (long | short | narrow). */
  get format(): RelativeStyle {
    const v = this.getAttribute('format');
    return (VALID_FORMAT as readonly string[]).includes(v ?? '') ? (v as RelativeStyle) : 'long';
  }
  set format(v: string) {
    if (v == null || v === '') this.removeAttribute('format');
    else this.setAttribute('format', v);
  }

  /** Always (1 día) o auto (ayer). */
  get numeric(): RelativeNumeric {
    const v = this.getAttribute('numeric');
    return (VALID_NUMERIC as readonly string[]).includes(v ?? '') ? (v as RelativeNumeric) : 'auto';
  }
  set numeric(v: string) {
    if (v == null || v === '') this.removeAttribute('numeric');
    else this.setAttribute('numeric', v);
  }

  /** Refresco periódico (~30s) del texto relativo. */
  get sync(): boolean { return this.hasAttribute('sync'); }
  set sync(v: boolean) { this.toggleAttribute('sync', !!v); }
}

define(IswcRelativeTime, 'IswcRelativeTime');
