// @contexto INDICE.md · src/core/README.md
/**
 * url-corta.ts — los enlaces cortos (`#u-<código>`) se resuelven solos.
 *
 * El acortador del server de la app publica los enlaces como `sitio.com#u-<tipo>-<código>` (un
 * link de pago, un acceso de un solo uso…). Quien abre ese link llega a la app con el fragmento
 * puesto: la app tiene que preguntar a su server dónde está el destino y llevar allí. Si el
 * enlace ya no sirve (anulado porque se generó otro, consumido, caducado) la app avisa en vez de
 * redirigir a un destino que ya no vale.
 *
 *   import { initUrlCorta } from '@jeff-aporta/iswc-base/core/url-corta.js';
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
import { cargarIdioma, registrarTerminos, resolverLocale, termino } from './localize.js';
import type {
  EstadoUrlCorta,
  FragmentoUrlCorta,
  OpcionesUrlCorta,
  ResultadoUrlCorta,
  TextoUrlCorta,
  TextosUrlCorta,
} from './schemas/url-corta.schemas.js';

/** El tag del kit con el que se muestra el estado de un enlace que no se puede seguir. */
const TAG_ESTADO = 'iswc-empty-state';

/** El prefijo del fragmento de un enlace corto. */
const PREFIJO = 'u-';

/** Los estados que el server puede devolver (y los que el kit entiende). */
const ESTADOS: readonly EstadoUrlCorta[] = ['activo', 'anulado', 'usado', 'vencido', 'inexistente', 'error'];

/** Los códigos ya resueltos en esta página (un enlace no se pregunta dos veces). */
const RESUELTOS = new Set<string>();

registrarTerminos('es', {
  urlCortaAnuladoTitulo: 'Este enlace ya no está disponible',
  urlCortaAnuladoTexto: 'Se anuló cuando se generó otro enlace para lo mismo.',
  urlCortaUsadoTitulo: 'Este enlace ya se usó',
  urlCortaUsadoTexto: 'Los enlaces de un solo uso solo se abren una vez.',
  urlCortaVencidoTitulo: 'Este enlace ha caducado',
  urlCortaVencidoTexto: 'Pide un enlace nuevo para continuar.',
  urlCortaInexistenteTitulo: 'Este enlace no existe',
  urlCortaInexistenteTexto: 'Comprueba el enlace o pide uno nuevo.',
  urlCortaErrorTitulo: 'No se pudo comprobar el enlace',
  urlCortaErrorTexto: 'El servidor no respondió. Inténtalo de nuevo.',
});

/** El enlace corto del fragmento (`#u-<código>` o `#u-<tipo>-<código>`); `null` si no lo es. */
export function detectarUrlCorta(hash: string): FragmentoUrlCorta | null {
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
export function urlDeResolucion(server: string, codigo: string): string {
  const base = String(server ?? '').trim().replace(/\/+$/, '');
  return `${base}/url/${encodeURIComponent(codigo)}`;
}

/** La URL de consulta (la que pregunta el destino y el estado sin gastarlo). */
function urlDeConsulta(url: string): string {
  return `${url}${url.includes('?') ? '&' : '?'}json=1`;
}

/** El server de la app: la opción o el `data-url-server` del `<html>`. Lanza si no hay ninguno. */
function serverDe(opciones: OpcionesUrlCorta): string {
  const declarado = String(opciones.server ?? '').trim();
  if (declarado) return declarado.replace(/\/+$/, '');
  const delHtml = typeof document === 'undefined' ? '' : String(document.documentElement?.dataset?.urlServer ?? '').trim();
  if (delHtml) return delHtml.replace(/\/+$/, '');
  throw new TypeError('initUrlCorta: falta la URL del server (opción `server` o <html data-url-server="…">)');
}

/** El cuerpo de la respuesta, si es JSON; `null` si no se entiende. */
async function cuerpoDe(r: Response): Promise<Record<string, unknown> | null> {
  try {
    const datos: unknown = await r.json();
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return null;
    return datos as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Un estado del server que el kit entiende; `null` si no lo entiende. */
function estadoValido(valor: unknown): EstadoUrlCorta | null {
  return typeof valor === 'string' && (ESTADOS as readonly string[]).includes(valor) ? (valor as EstadoUrlCorta) : null;
}

/**
 * Pregunta al server el estado del enlace y su destino.
 *
 * `activo` (con destino), `anulado`, `usado`, `vencido`, `inexistente` (no existe) o `error`
 * (el server no respondió o su respuesta no se entiende).
 */
export async function resolverUrlCorta(codigo: string, opciones: OpcionesUrlCorta = {}): Promise<ResultadoUrlCorta> {
  const server = serverDe(opciones);
  const url = urlDeResolucion(server, codigo);
  const fallo: ResultadoUrlCorta = { estado: 'error', codigo, destino: null, url: null, unSoloUso: false };
  let r: Response;
  try {
    r = await fetch(urlDeConsulta(url), {
      headers: { accept: 'application/json', ...(opciones.headers ?? {}) },
      credentials: opciones.credentials ?? 'omit',
    });
  } catch {
    return fallo; // el server no respondió
  }
  if (r.status === 404) return { ...fallo, estado: 'inexistente' };
  if (r.status === 410) {
    const cuerpo = await cuerpoDe(r);
    const estado = estadoValido(cuerpo?.['estado']);
    return { ...fallo, estado: estado && estado !== 'activo' ? estado : 'anulado' };
  }
  if (!r.ok) return fallo;
  const cuerpo = await cuerpoDe(r);
  if (!cuerpo) return fallo;
  const estado = estadoValido(cuerpo['estado']) ?? 'activo';
  if (estado !== 'activo') return { ...fallo, estado };
  const destino = typeof cuerpo['destino'] === 'string' ? cuerpo['destino'] : '';
  if (!destino) return fallo;
  return { estado: 'activo', codigo, destino, url, unSoloUso: cuerpo['unSoloUso'] === true };
}

/** Los textos que la app pone para un estado (si no los pone, los del kit). */
function textoPropio(estado: EstadoUrlCorta, textos: TextosUrlCorta | undefined): TextoUrlCorta | null {
  const propio = textos?.[estado];
  return propio ? { titulo: propio.titulo, texto: propio.texto ?? '' } : null;
}

/** El texto del estado: los de la app si los hay; si no, los del kit en el idioma de la página. */
export function textoEstadoUrlCorta(estado: EstadoUrlCorta, opciones: OpcionesUrlCorta = {}): TextoUrlCorta {
  const propio = textoPropio(estado, opciones.textos);
  if (propio) return propio;
  const clave = estado.charAt(0).toUpperCase() + estado.slice(1);
  const locale = resolverLocale();
  return {
    titulo: termino(locale, `urlCorta${clave}Titulo`),
    texto: termino(locale, `urlCorta${clave}Texto`),
  };
}

/**
 * Pinta el estado del enlace con un componente del kit (`<iswc-empty-state>`) y lo devuelve.
 * El contenedor es el que pase la app; si no, el `<body>`.
 *
 * Si la app carga el kit por el loader, el componente se pide solo (si no, la app lo trae en su
 * HTML: sin él, el estado se ve como un elemento sin definir).
 */
export function pintarEstadoUrlCorta(resultado: ResultadoUrlCorta, opciones: OpcionesUrlCorta = {}): HTMLElement {
  const { titulo, texto } = textoEstadoUrlCorta(resultado.estado, opciones);
  const el = document.createElement(TAG_ESTADO);
  el.setAttribute('estado', 'error');
  el.setAttribute('variante', 'tarjeta');
  el.setAttribute('titulo', titulo);
  if (texto) el.setAttribute('texto', texto);
  const contenedor = opciones.contenedor ?? document.body;
  contenedor.appendChild(el);
  pedirComponente();
  return el;
}

/** Pide al loader el componente del estado (si la app carga el kit por el loader). */
function pedirComponente(): void {
  const loader = (globalThis as { iswcLoader?: { ensure?: (tag: string) => Promise<boolean> | undefined } }).iswcLoader;
  if (typeof loader?.ensure !== 'function') return;
  try {
    void loader.ensure(TAG_ESTADO)?.catch?.(() => false);
  } catch {
    // Sin loader (o sin red): el elemento queda sin definir; la app puede traerlo en su HTML.
  }
}

/** Quita el fragmento de la barra (el enlace ya se está resolviendo: recargar no repite). */
function limpiarFragmento(): void {
  try {
    const sinHash = `${location.pathname}${location.search}`;
    history.replaceState(null, '', sinHash);
  } catch {
    // Sin historial (o sin permiso): el fragmento se queda, pero el enlace ya se resolvió.
  }
}

/** Resuelve el enlace del fragmento actual: redirige si está activo; si no, muestra el estado. */
async function manejarFragmento(opciones: OpcionesUrlCorta): Promise<void> {
  const fragmento = detectarUrlCorta(location.hash);
  if (!fragmento) return; // no es un enlace corto: la app sigue su curso
  if (RESUELTOS.has(fragmento.codigo)) return; // un enlace se resuelve una sola vez
  RESUELTOS.add(fragmento.codigo);
  const resultado = await resolverUrlCorta(fragmento.codigo, opciones);
  if (resultado.estado === 'activo') {
    limpiarFragmento();
    location.assign(resultado.url ?? resultado.destino ?? '');
    return;
  }
  if (resultado.estado !== 'error') limpiarFragmento();
  await cargarIdioma(resolverLocale()); // los textos del estado, en el idioma de la página
  pintarEstadoUrlCorta(resultado, opciones);
}

/**
 * Arranca la resolución de los enlaces cortos de la app.
 *
 *   initUrlCorta({ server: 'https://api.miapp.com/api' });
 *
 * Se puede declarar el server en el `<html>` (`data-url-server="…"`). Sin server, avisa con un
 * error claro. Los textos del estado se cambian con `textos`.
 */
export function initUrlCorta(opciones: OpcionesUrlCorta = {}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return; // sin DOM no hay nada que hacer
  serverDe(opciones); // falla pronto (y claro) si la app no declaró su server
  const alCambiar = () => {
    void manejarFragmento(opciones);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alCambiar, { once: true });
  else alCambiar();
  window.addEventListener('hashchange', alCambiar);
}
