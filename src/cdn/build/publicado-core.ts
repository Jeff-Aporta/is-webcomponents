// @contexto INDICE.md · src/cdn/build/README.md
/**
 * publicado-core.ts — la ruta PUBLICADA de cada fuente del core.
 *
 * El core se organization por dominios (`base/`, `dom/`, `format/`, `data/`, `app/`) y sus
 * ficheros se renombran a ingles, pero **la ruta publicada en `dist/cdn/core/` NO cambia**:
 * es la que consumen 24 repos por CDN y por pin. Este modulo es el mapa que el build usa
 * para publicar cada fuente en su ruta de siempre.
 *
 *   publicadoCore('base/iswc-element.ts')   -> 'iswc-element.ts'
 *   publicadoCore('base/template.ts')       -> 'plantilla.ts'   (renombrado en el fuente)
 *   publicadoCore('dom/position/arrow.ts')  -> 'position/flecha.ts'
 *
 * La regla por defecto: se quita el dominio (la primera carpeta) y se deja el resto igual.
 * `RENOMBRE_PUBLICO` solo lista los ficheros cuyo nombre de fuente cambio: su nombre
 * publicado sigue siendo el viejo hasta la ola que publica los nombres nuevos.
 */

/** Dominios del core (una carpeta por dominio, maximo cinco). */
export const DOMINIOS_CORE = ['base', 'dom', 'format', 'data', 'app'];

/** Ficheros renombrados en el fuente: el nombre publicado sigue siendo el viejo. */
export const RENOMBRE_PUBLICO: Record<string, string> = {
  'template': 'plantilla',
  'iswc-css-empty': 'iswc-css-vacio',
  'slots': 'ranuras',
  're-emit': 'reemitir',
  'position/registry': 'position/registro',
  'position/registry.schemas': 'position/registro.schemas',
  'position/arrow': 'position/flecha',
  'short-url': 'url-corta',
  'animate': 'animar',
  'announce': 'anunciar',
  'notify': 'notificar',
  'load-controllers': 'cargar-controllers',
  'request-tag': 'pedir-tag',
  'doc-demo-state': 'doc-demo-estado',
  // El diccionario de ingles se publica en `core/i18n/en.ts` (la ruta de siempre).
  'en': 'i18n/en',
};

/**
 * La ruta publicada (relativa a `dist/cdn/core`) de una fuente del core.
 * `rel` es la ruta de la fuente relativa a `src/core/` (`base/iswc-element.ts`).
 */
export function publicadoCore(rel: string): string {
  const i = rel.indexOf('/');
  const sinDominio = i < 0 ? rel : rel.slice(i + 1);
  const punto = sinDominio.lastIndexOf('.');
  const ext = punto < 0 ? '' : sinDominio.slice(punto);
  const base = ext ? sinDominio.slice(0, -ext.length) : sinDominio;
  return (RENOMBRE_PUBLICO[base] ?? base) + ext;
}

/**
 * La ruta del ALIAS del kit (`@jeff-aporta/iswc-base/core/...`) a la ruta publicada.
 * El alias apunta a la FUENTE (`src/core/...`); el dist publica la ruta de siempre.
 */
export function publicadoAlias(alias: string): string {
  if (!alias.startsWith('core/')) return alias;
  return 'core/' + publicadoCore(alias.slice('core/'.length));
}
