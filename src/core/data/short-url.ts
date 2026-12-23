// @contexto INDICE.md · src/core/README.md
/**
 * short-url.ts — los enlaces cortos (`#u-<código>`) se resuelven solos.
 *
 * El acortador del server de la app publica los enlaces como `sitio.com#u-<tipo>-<código>` (un
 * link de pago, un acceso de un solo uso…). Quien abre ese link llega a la app con el fragmento
 * puesto: la app tiene que preguntar a su server dónde está el destino y llevar allí. Si el
 * enlace ya no sirve (anulado porque se generó otro, consumido, caducado) la app avisa en vez de
 * redirigir a un destino que ya no vale.
 *
 *   import { initUrlCorta } from '@jeff-aporta/iswc-base/core/data/short-url.js';
 *   initUrlCorta({ server: 'https://api.miapp.com/api' });   // o <html data-url-server="…">
 *
 * Al cargar la app (y en cada cambio de fragmento):
 *   1. si el fragmento no es un enlace corto (`#u-…`), no toca nada: la app sigue su curso;
 *   2. pregunta al server el estado y el destino del enlace (`<server>/url/<código>?json=1`);
 *   3. si está activo, el navegador va al enlace por el server (que redirige, cuenta la visita y
 *      gasta el enlace si es de un solo uso);
 *   4. si no, se muestra el estado con `<iswc-empty-state>` (anulado, usado, caducado,
 *      inexistente o «no se pudo comprobar»).
 *
 * El server debe permitir la consulta desde el origen de la app (CORS) o estar en el mismo origen.
 */
import { loadIdioma, registerTerminos, resolveLocale, termino } from '../format/localize.js';
import type { UrlCortaState, FragmentoUrlCorta, UrlCortaOptions, UrlCortaResult, TextUrlCorta, TextsUrlCorta } from '../base/schemas.ts';

/** El tag del kit con el que se muestra el estado de un enlace que no se puede seguir. */
const TAG_STATE = 'iswc-empty-state';

/** El prefijo del fragmento de un enlace corto. */
const PREFIJO = 'u-';

/** Los estados que el server puede devolver (y los que el kit entiende). */
const States: readonly UrlCortaState[] = ['activo', 'anulado', 'usado', 'vencido', 'inexistente', 'error'];

/** Los códigos ya resueltos en esta página (un enlace no se pregunta dos veces). */
const RESUELTOS = new Set<string>();

registerTerminos('es', {
  urlCortaAnuladoTitulo: 'Este enlace ya no está disponible',
  urlCortaAnuladoText: 'Se anuló cuando se generó otro enlace para lo mismo.',
  urlCortaUsadoTitulo: 'Este enlace ya se usó',
  urlCortaUsadoText: 'Los enlaces de un solo uso solo se abren una vez.',
  urlCortaVencidoTitulo: 'Este enlace ha caducado',
  urlCortaVencidoText: 'Pide un enlace nuevo para continuar.',
  urlCortaInexistenteTitulo: 'Este enlace no existe',
  urlCortaInexistenteText: 'Comprueba el enlace o pide uno nuevo.',
  urlCortaErrorTitulo: 'No se pudo comprobar el enlace',
  urlCortaErrorText: 'El servidor no respondió. Inténtalo de nuevo.',
});

/** El enlace corto del fragmento (`#u-<código>` o `#u-<tipo>-<código>`); `null` si no lo es. */
export function detectUrlCorta(hash: string): FragmentoUrlCorta | null {
  const limpio = String(hash ?? '').trim().replace(/^#/, '');
  if (!limpio.startsWith(PREFIJO)) return null;
  const resto = limpio.slice(PREFIJO.length);
  if (!resto) return null;
  const corte = resto.lastIndexOf('-');
  const tipo = corte > 0 ? resto.slice(0, corte) : null;
  const codigo = corte > 0 ? resto.slice(corte + 1) : resto;
  if (!/^[0-9A-Za-z]+$/.test(codigo)) return null;
  if (tipo !== null && !/^[0-9A-Za-z._-]+$/.test(tipo)) return null;
  return { tipo, codigo };
}

/** La URL del server que resuelve el enlace (`<server>/url/<código>`). */
export function urlOfResolucion(server: string, codigo: string): string {
  const base = String(server ?? '').trim().replace(/\/+$/, '');
  return `${base}/url/${encodeURIComponent(codigo)}`;
}

/** La URL de consulta (la que pregunta el destino y el estado sin gastarlo). */
function urlOfConsulta(url: string): string {
  return `${url}${url.includes('?') ? '&' : '?'}json=1`;
}

/** El server de la app: la opción o el `data-url-server` del `<html>`. Lanza si no hay ninguno. */
function serverOf(options: UrlCortaOptions): string {
  const declarado = String(options.server ?? '').trim();
  if (declarado) return declarado.replace(/\/+$/, '');
  const delHtml = typeof document === 'undefined' ? '' : String(document.documentElement?.dataset?.urlServer ?? '').trim();
  if (delHtml) return delHtml.replace(/\/+$/, '');
  throw new TypeError('initUrlCorta: falta la URL del server (opción `server` o <html data-url-server="…">)');
}

/** El cuerpo de la respuesta, si es JSON; `null` si no se entiende. */
async function bodyOf(r: Response): Promise<Record<string, unknown> | null> {
  try {
    const datos: unknown = await r.json();
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return null;
    return datos as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Un estado del server que el kit entiende; `null` si no lo entiende. */
function validState(valor: unknown): UrlCortaState | null {
  return typeof valor === 'string' && (States as readonly string[]).includes(valor) ? (valor as UrlCortaState) : null;
}

/**
 * Pregunta al server el estado del enlace y su destino.
 *
 * `activo` (con destino), `anulado`, `usado`, `vencido`, `inexistente` (no existe) o `error`
 * (el server no respondió o su respuesta no se entiende).
 */
export async function resolveUrlCorta(codigo: string, options: UrlCortaOptions = {}): Promise<UrlCortaResult> {
  const server = serverOf(options);
  const url = urlOfResolucion(server, codigo);
  const fallo: UrlCortaResult = { estado: 'error', codigo, destino: null, url: null, unSoloUso: false };
  let r: Response;
  try {
    r = await fetch(urlOfConsulta(url), {
      headers: { accept: 'application/json', ...(options.headers ?? {}) },
      credentials: options.credentials ?? 'omit',
    });
  } catch {
    return fallo; // el server no respondió
  }
  if (r.status === 404) return { ...fallo, estado: 'inexistente' };
  if (r.status === 410) {
    const cuerpo = await bodyOf(r);
    const estado = validState(cuerpo?.['estado']);
    return { ...fallo, estado: estado && estado !== 'activo' ? estado : 'anulado' };
  }
  if (!r.ok) return fallo;
  const cuerpo = await bodyOf(r);
  if (!cuerpo) return fallo;
  const estado = validState(cuerpo['estado']) ?? 'activo';
  if (estado !== 'activo') return { ...fallo, estado };
  const destino = typeof cuerpo['destino'] === 'string' ? cuerpo['destino'] : '';
  if (!destino) return fallo;
  return { estado: 'activo', codigo, destino, url, unSoloUso: cuerpo['unSoloUso'] === true };
}

/** Los textos que la app pone para un estado (si no los pone, los del kit). */
function textPropio(estado: UrlCortaState, textos: TextsUrlCorta | undefined): TextUrlCorta | null {
  const propio = textos?.[estado];
  return propio ? { titulo: propio.titulo, text: propio.text ?? '' } : null;
}

/** El texto del estado: los de la app si los hay; si no, los del kit en el idioma de la página. */
export function textStateUrlCorta(estado: UrlCortaState, options: UrlCortaOptions = {}): TextUrlCorta {
  const propio = textPropio(estado, options.textos);
  if (propio) return propio;
  const clave = estado.charAt(0).toUpperCase() + estado.slice(1);
  const locale = resolveLocale();
  return {
    titulo: termino(locale, `urlCorta${clave}Titulo`),
    text: termino(locale, `urlCorta${clave}Texto`),
  };
}

/**
 * Pinta el estado del enlace con un componente del kit (`<iswc-empty-state>`) y lo devuelve.
 * El contenedor es el que pase la app; si no, el `<body>`.
 *
 * Si la app carga el kit por el loader, el componente se pide solo (si no, la app lo trae en su
 * HTML: sin él, el estado se ve como un elemento sin definir).
 */
export function pintarStateUrlCorta(resultado: UrlCortaResult, options: UrlCortaOptions = {}): HTMLElement {
  const { titulo, text } = textStateUrlCorta(resultado.estado, options);
  const el = document.createElement(TAG_STATE);
  el.setAttribute('estado', 'error');
  el.setAttribute('variante', 'tarjeta');
  el.setAttribute('titulo', titulo);
  if (text) el.setAttribute('texto', text);
  const contenedor = options.contenedor ?? document.body;
  contenedor.appendChild(el);
  requestComponent();
  return el;
}

/** Pide al loader el componente del estado (si la app carga el kit por el loader). */
function requestComponent(): void {
  const loader = (globalThis as { iswcLoader?: { ensure?: (tag: string) => Promise<boolean> | undefined } }).iswcLoader;
  if (typeof loader?.ensure !== 'function') return;
  try {
    void loader.ensure(TAG_STATE)?.catch?.(() => false);
  } catch {
    // Sin loader (o sin red): el elemento queda sin definir; la app puede traerlo en su HTML.
  }
}

/** Quita el fragmento de la barra (el enlace ya se está resolviendo: recargar no repite). */
function clearFragmento(): void {
  try {
    const sinHash = `${location.pathname}${location.search}`;
    history.replaceState(null, '', sinHash);
  } catch {
    // Sin historial (o sin permiso): el fragmento se queda, pero el enlace ya se resolvió.
  }
}

/** Resuelve el enlace del fragmento actual: redirige si está activo; si no, muestra el estado. */
async function manejarFragmento(options: UrlCortaOptions): Promise<void> {
  const fragmento = detectUrlCorta(location.hash);
  if (!fragmento) return; // no es un enlace corto: la app sigue su curso
  if (RESUELTOS.has(fragmento.codigo)) return; // un enlace se resuelve una sola vez
  RESUELTOS.add(fragmento.codigo);
  const resultado = await resolveUrlCorta(fragmento.codigo, options);
  if (resultado.estado === 'activo') {
    clearFragmento();
    location.assign(resultado.url ?? resultado.destino ?? '');
    return;
  }
  if (resultado.estado !== 'error') clearFragmento();
  await loadIdioma(resolveLocale()); // los textos del estado, en el idioma de la página
  pintarStateUrlCorta(resultado, options);
}

/**
 * Arranca la resolución de los enlaces cortos de la app.
 *
 *   initUrlCorta({ server: 'https://api.miapp.com/api' });
 *
 * Se puede declarar el server en el `<html>` (`data-url-server="…"`). Sin server, avisa con un
 * error claro. Los textos del estado se cambian con `textos`.
 */
export function initUrlCorta(options: UrlCortaOptions = {}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return; // sin DOM no hay nada que hacer
  serverOf(options); // falla pronto (y claro) si la app no declaró su server
  const alCambiar = () => {
    void manejarFragmento(options);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alCambiar, { once: true });
  else alCambiar();
  window.addEventListener('hashchange', alCambiar);
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `detectUrlCorta` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const detectarUrlCorta = detectUrlCorta;

/**
 * @deprecated Renombrado a `urlOfResolucion` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const urlDeResolucion = urlOfResolucion;

/**
 * @deprecated Renombrado a `resolveUrlCorta` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const resolverUrlCorta = resolveUrlCorta;

/**
 * @deprecated Renombrado a `textStateUrlCorta` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const textoEstadoUrlCorta = textStateUrlCorta;

/**
 * @deprecated Renombrado a `pintarStateUrlCorta` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const pintarEstadoUrlCorta = pintarStateUrlCorta;
