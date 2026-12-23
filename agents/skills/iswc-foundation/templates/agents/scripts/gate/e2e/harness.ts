// @vendor 2026-12-13T00:00:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/scripts/gate/e2e/harness.ts
// @contexto INDICE.md · agents/skills/README.md
/**
 * harness.ts — Stagehand estándar de las apps iswc (UI como caja negra, DETERMINISTA).
 *
 * El gate no usa `act()`/`extract()` (LLM): opera la página con utilidades que atraviesan shadow
 * roots, porque el locator de Stagehand no los atraviesa. Lo que no es UI (API, datos) se verifica
 * con los controladores de cliente de la app, nunca con `fetch` a mano.
 *
 * Uso en `agents/tests/e2e/<NN>.<tema>.test.ts`:
 *
 *   import { definirPruebas } from '../../../../src/vendor/iswc-base/tools/tests.ts';
 *   import { abrir, enSombra } from '../../scripts/gate/e2e/harness.ts';
 *   let s: Awaited<ReturnType<typeof abrir>>;
 *   export default definirPruebas([
 *     { nombre: 'bienvenida W-CAT-02 título', categoria: 'what', async correr({ expect }) {
 *       expect('título', (await enSombra(s.page, ['__PREFIJO__-app', '__PREFIJO__-hola', '#titulo', 'h1'], 'text')) === 'Hola mundo');
 *       expect('sin errores de consola', s.errores().length === 0, s.errores().join(' | '));
 *     } },
 *   ], { antes: async () => { s = await abrir('index.html'); }, despues: async () => { await s?.cerrar(); } });
 *
 * Reglas: cada prueba afirma algo o se salta con motivo (nunca un verde vacío); se limpia lo que se
 * crea; credenciales fuera del repo (falta = salto con motivo).
 */
import { localBrowser, Stagehand } from '@browserbasehq/stagehand';
import { type CredencialesMiniMax, createGeneradorMiniMax } from './minimax.ts';

/** Edge del sistema: Stagehand buscaría el Chrome del usuario si no se le da ruta (regla: siempre Edge). */
const ROUTES_EDGE = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/microsoft-edge',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
];
const routeEdge = (): string | undefined => ROUTES_EDGE.find((r) => { try { return Deno.statSync(r).isFile; } catch { return false; } });

type Pagina = { goto(url: string, o?: { waitUntil?: string }): Promise<unknown>; evaluate<T, A>(fn: (a: A) => T, arg: A): Promise<T>; on(evento: string, fn: (m: { type(): string; text(): string }) => void): void; };

/**
 * Un navegador que muere (el OOM killer de una máquina cargada) suelta el CDP: el rechazo sin capturar tumba
 * el proceso del archivo de pruebas y el runner se queda sin reporte. Esos rechazos se ignoran (el fallo de
 * verdad lo ve la prueba que estaba corriendo).
 */
globalThis.addEventListener('unhandledrejection', (event) => {
  const motivo = (event as PromiseRejectionEvent).reason;
  const text = String(motivo instanceof Error ? motivo.message : motivo ?? '');
  if (/CDP connection closed|Unexpected EOF|Target closed|WebSocket/i.test(text)) {
    event.preventDefault();
    console.log(`[harness] el navegador se cerró (${text.slice(0, 140)})`);
  }
});

/**
 * ¿El CDN del kit lo sirve un ESPEJO LOCAL (resuelve a 127.0.0.1)? Entonces el navegador necesita la
 * excepción de su certificado: Chromium no usa el almacén del sistema y, sin la excepción, la página
 * de prueba se queda en blanco (`ERR_CERT_AUTHORITY_INVALID`). Con el CDN de verdad, nada cambia.
 */
const esEspejoLocal = async (): Promise<boolean> => {
  const url = Deno.env.get('E2E_ESPEJO_CDN') ?? 'https://cdn.jsdelivr.net/';
  const host = url.replace(/^https?:\/\//, '').split('/')[0] ?? '';
  if (!host) return false;
  try {
    const direcciones = await Deno.resolveDns(host, 'A');
    return direcciones.some((a) => a === '127.0.0.1' || a === '::1');
  } catch {
    return false;
  }
};

/**
 * Abre la ruta (relativa a la raíz de la app) y espera a que el arranque marque `data-app-ready`.
 * `llm`: credenciales de `credencialesMiniMax()` para usar `stagehand.act()`/`extract()` (fuera del gate).
 */
export async function open(route = 'index.html', options: { llm?: CredencialesMiniMax } = {}) {
  const base = Deno.env.get('E2E_BASE_URL') ?? 'http://127.0.0.1:8851/';
  const args = (await esEspejoLocal()) ? ['--ignore-certificate-errors'] : [];
  let lastError: unknown = null;
  // Reintentos: en una máquina cargada el navegador puede morir al arrancar (el OOM killer lo mata o el
  // arranque se agota). Es una carrera del entorno, no del código: se reintenta y, si sigue, se lo dice.
  for (let attempt = 1; attempt <= ATTEMPTS_ARRANQUE; attempt++) {
    try {
      return await openUna(route, base, args, options);
    } catch (e) {
      lastError = e;
      console.log(`[harness] el navegador no arrancó (intento ${attempt} de ${ATTEMPTS_ARRANQUE}): ${String(e instanceof Error ? e.message : e).slice(0, 160)}`);
      if (attempt < ATTEMPTS_ARRANQUE) await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** Cuántos intentos de arranque del navegador (la máquina puede estar cargada: el navegador muere al arrancar). */
const ATTEMPTS_ARRANQUE = 3;

async function openUna(route: string, base: string, args: string[], options: { llm?: CredencialesMiniMax }): Promise<{ page: Pagina; stagehand: unknown; errores: () => string[]; cerrar: () => Promise<void> }> {
  let abierto: Awaited<ReturnType<typeof localBrowser.launch>> | null = null;
  try {
    const browser = await localBrowser.launch({ headless: Deno.env.get('E2E_HEADLESS') !== 'false', executablePath: routeEdge(), args });
    abierto = browser;
    // Stagehand 4.1 exige adjuntar el navegador antes de usar su contexto. Sin modelo por defecto: el gate
    // no usa act()/extract(); con `llm`, el modelo es MiniMax con la clave de dev-token.json.
    const stagehand = await Stagehand.create({
      browser,
      ...(options.llm ? { model: { generate: createGeneradorMiniMax(options.llm) }, domSettleTimeoutMs: 600 } : {}),
    } as Parameters<typeof Stagehand.create>[0]);
    const [page] = (await browser.context.pages()) as unknown as Pagina[];
    if (!page) throw new Error('harness: el navegador no abrió página');
    const errores: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    await page.goto(new URL(route, base).href, { waitUntil: 'load' });
    // La app marca `data-app-ready` al terminar el arranque (o a los 6 s por su watchdog).
    await wait(page, () => document.documentElement.hasAttribute('data-app-ready'), 15_000);
    return {
      page,
      stagehand,
      errores: () => [...errores],
      cerrar: async () => {
        await stagehand.close?.().catch(() => {});
        await browser.close().catch(() => {});
      },
    };
  } catch (e) {
    // El fallo más común en una máquina con proxy: el proxy se traga el CDP de 127.0.0.1 y el arranque
    // se agota. El mensaje lo dice, porque el de Stagehand no lo dice.
    await abierto?.close().catch(() => {});
    const text = String(e instanceof Error ? e.message : e).slice(0, 160);
    throw new Error(`harness: no se pudo abrir el navegador (${text}). Si la máquina tiene proxy, el CDP de 127.0.0.1 lo traga: los e2e se arrancan sin proxy (env -u http_proxy -u https_proxy) o con NO_PROXY=127.0.0.1,localhost`);
  }
}

/** Sondea `cond` en la página hasta que sea verdadera (timeout en ms). */
export async function wait(page: Pagina, cond: () => boolean, timeoutMs = 10_000): Promise<void> {
  const fin = Date.now() + timeoutMs;
  while (Date.now() < fin) {
    if (await page.evaluate((c: string) => Boolean(new Function(`return (${c})()`)()), cond.toString())) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`harness: no se cumplió en ${timeoutMs} ms: ${cond.toString().slice(0, 120)}`);
}

/**
 * Atraviesa shadow roots: `ruta` = selectores encadenados (cada uno dentro del shadow del anterior).
 * `que`: 'text' (textContent recortado) | 'existe' | 'click' (dispara click en el elemento).
 */
export function inSombra(page: Pagina, route: string[], que: 'text' | 'existe' | 'click' = 'existe'): Promise<string | boolean | null> {
  return page.evaluate(({ route, que }) => {
    let nodo: Element | null = null;
    let raiz: ParentNode = document;
    for (const sel of route) {
      nodo = raiz.querySelector(sel);
      if (!nodo) return que === 'existe' ? false : null;
      raiz = (nodo as Element & { shadowRoot: ShadowRoot | null }).shadowRoot ?? nodo;
    }
    if (que === 'click') {
      (nodo as HTMLElement).click();
      return true;
    }
    return que === 'text' ? (nodo?.textContent ?? '').trim() : true;
  }, { route, que });
}
