// @contexto INDICE.md · src/components/helpers/format-date.md
import { define } from '@jeff-aporta/iswc-base/core/base/iswc-element.js';
import { createFormatElement } from './format.js';
import css from 'iswc:css';

/**
 * <iswc-format-date> — alias de <iswc-format type="date">.
 *
 * La implementación vive UNA sola vez en `iswc-format` (el núcleo del kit);
 * este tag es el puente histórico: fija el tipo `date` y conserva su API.
 *
 * Atributos
 *   date      string | number — ISO, `YYYY-MM-DD` o timestamp (también `value`)
 *   weekday, era, year, month, day, hour, minute, second — opciones de Intl.DateTimeFormat
 *   time-zone, time-zone-name, hour-format — zona y ciclo horario
 *   locale    BCP 47 (default: html lang → sistema → es)
 *   label     string — etiqueta explícita (aria-label del host)
 *   live      off | polite | assertive — región viva para el lector de pantalla
 */

const OBSERVED = [
  'date', 'value', 'locale',
  'weekday', 'era', 'year', 'month', 'day',
  'hour', 'minute', 'second', 'time-zone', 'time-zone-name', 'hour-format',
  'label', 'live',
];

class IswcFormatDate extends createFormatElement('date') {
  static override tag = 'iswc-format-date';
  static override css = css;
  static override observed = [...OBSERVED];
}

define(IswcFormatDate, 'IswcFormatDate');
