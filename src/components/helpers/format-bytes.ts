// @contexto INDICE.md · src/components/helpers/format-bytes.md
import { define } from '@jeff-aporta/iswc-base/core/base/iswc-element.js';
import { createFormatElement } from './format.js';
import css from 'iswc:css';

/**
 * <iswc-format-bytes> — alias de <iswc-format type="bytes">.
 *
 * La implementación vive UNA sola vez en `iswc-format` (el núcleo del kit);
 * este tag es el puente histórico: fija el tipo `bytes` y conserva su API.
 *
 * Atributos
 *   value    number — bytes (o según unit de entrada)
 *   unit     byte | kilobyte | megabyte | … (default byte) — unidad del `value` de entrada
 *   display  short | long (default short)
 *   locale   override de locale (default: html lang → sistema → es)
 *   autofit  boolean — elige la unidad más alta cuyo valor sea ≥ 1
 *            (200 KB, no 0.2 MB; desde 1 MB sí MB). Sin autofit conserva el
 *            escalado clásico con más decimales.
 */

const OBSERVED = ['value', 'unit', 'display', 'locale', 'autofit'];

class IswcFormatBytes extends createFormatElement('bytes') {
  static override tag = 'iswc-format-bytes';
  static override css = css;
  static override observed = [...OBSERVED];

  /** Los bytes a formatear (null si no hay o no es número). */
  override get value(): number | null {
    const raw = this.getAttribute('value');
    if (raw == null || raw === '') return null;
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : null;
  }

  get autofit(): boolean { return this.hasAttribute('autofit'); }
  set autofit(v: boolean) { this.toggleAttribute('autofit', !!v); }
}

define(IswcFormatBytes, 'IswcFormatBytes');
