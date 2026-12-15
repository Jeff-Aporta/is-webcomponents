// @contexto INDICE.md · agents/tests/README.md
// agents/tests/navegador/stagehand-page-load.test.ts — Regresión Stagehand de la página home.
//
// Por qué este test existe:
//
//   W54/W55/W56 — el usuario reportó que al abrir
//   `http://127.0.0.1:5505/apps/iswc-base/index.html` la página se
//   quedaba en blanco. El network tab mostraba:
//
//     - loader.min.mjs                          304 (14 ms)
//     - doc-demo-boot.min.mjs?h=m7w5f1          304 (22.18 s)  <-- muy lento
//     - doc-demo.min.mjs?h=6u4hsa (fetch)      (failed) net::ERR_*
//     - doc-demo.min.mjs?h=6u4hsa (script)     (failed) net::ERR_*
//
//   El primer fetch de `doc-demo.min.mjs` se colgaba 3+ minutos y el
//   segundo intento (vía `<script type=module>`) fallaba rápido, así que
//   `<iswc-doc-demo>` nunca quedaba definido y la página quedaba en
//   loading eterno.
//
//   La causa raíz es **usar un servidor que no transpila TS ni mapea
//   specifiers `.js` → `.ts`** (p. ej. VS Code Live Server) sobre el
//   repositorio en modo `SERVE_ROOT=Personal`. Ver `AGENTS.md` §3.
//
//   Lo que este test verifica (con Stagehand + Chrome local, sin LLM):
//
//     1. Levanta `agents/scripts/serve.mjs` con SERVE_ROOT = carpeta padre del repo
//        en un puerto libre (la app vive en /<repo>/).
//     2. Navega a la página.
//     3. Espera a `<iswc-doc-demo data-ready="1">` con timeout corto.
//        Si la página se cuelga, esto falla (NO se queda esperando
//        3+ minutos como en el bug original).
//     4. Captura todas las respuestas vía PerformanceObserver + listeners
//        de `<script>` y de `fetch()`.
//     5. Falla si:
//          - `<iswc-doc-demo>` no quedó definido.
//          - Algún request devolvió status >= 400 o `net::ERR_*`.
//          - El chrome shell (.shell-bar) no se pintó.
//          - Algún asset crítico (`doc-demo.min.mjs`, `loader.min.mjs`)
//            no se descargó.
//
//   Si quieres reproducir el bug original, lanza VS Code Live Server
//   sobre `<workspace>/Personal` apuntando a
//   `apps/iswc-base/index.html` y corre este test — el request a
//   `dist/cdn/preview/doc-demo.min.mjs` quedará 404 (Live Server no
//   transpila TS) y el test fallará con un mensaje claro.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { mkdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localBrowser, Stagehand } from '@browserbasehq/stagehand';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { rutaEdge } from '../_shared/navegador.ts';

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });


const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, '..', '..', '..');
// Modo Live Server: la raíz servida es la carpeta padre del repo y la app vive
// en /<carpeta-del-repo>/ (antes <repo>).
const SERVE_ROOT = process.env.SERVE_ROOT || dirname(REPO);
const APP_PATH = `/${basename(REPO)}`;

let server;

/** Un proceso hijo que se puede terminar y del que se puede esperar el fin. */
type ServidorTest = { kill: (senal?: string) => void; once?: (evento: string, cb: () => void) => void; };

/** Mata el servidor del test y ESPERA a que se muera. Con solo `kill()` la señal
 *  puede quedarse sin efecto y el servidor se queda escuchando el puerto (un
 *  huérfano que además queda expuesto si el puerto es alto). */
async function matarServidor(proc: ServidorTest | undefined | null): Promise<void> {
  if (!proc) return;
  try { proc.kill('SIGTERM'); } catch { /* ya estaba muerto */ }
  const salio = await new Promise<boolean>((res) => {
    const t = setTimeout(() => res(false), 1500);
    try {
      proc.once?.('exit', () => { clearTimeout(t); res(true); });
    } catch {
      clearTimeout(t);
      res(true);
    }
  });
  if (!salio) { try { proc.kill('SIGKILL'); } catch { /* nada que hacer */ } }
}

let serverPort;
let stagehand;
let page;

/** Puerto libre que asigna el SO (listen(0)). `serve.mjs` no acepta 0 (cae a
 *  8391), así que se reserva uno libre y se le pasa; si otro proceso lo gana
 *  entre medias, `startDevServer` reintenta con otro. */
async function puertoLibre() {
  const { default: net } = await import('node:net');
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** Arranca `agents/scripts/serve.mjs` (el dev server real) en un puerto libre.
 *  `env` extra (p. ej. SERVE_ROOT). Devuelve { proc, port } o lanza con la
 *  salida del servidor para diagnosticar. */
async function startDevServer(env = {}) {
  let salida = '';
  for (let intento = 0; intento < 4; intento++) {
    const port = await puertoLibre();
    const proc = spawn(
      Deno.execPath(),
      ['run', '-A', '--no-check', 'agents/scripts/serve.mjs', String(port)],
      { cwd: REPO, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const ready = await new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), 30000);
      const leer = (chunk) => {
        const s = chunk.toString();
        salida += s;
        if (s.includes('ISWC en http://')) {
          clearTimeout(t);
          resolve(true);
        }
      };
      proc.stdout.on('data', leer);
      proc.stderr.on('data', (c) => { salida += c.toString(); });
      proc.once('error', (e) => { salida += String(e); clearTimeout(t); resolve(false); });
      proc.once('exit', () => { clearTimeout(t); resolve(false); });
    });
    if (ready) return { proc, port };
    proc.kill();
  }
  throw new Error(`agents/scripts/serve.mjs no arrancó tras 4 intentos:\n${salida.slice(-2000)}`);
}

before(async () => {
  // Sin Edge del sistema NO se puede arrancar: el repo exige Edge (nunca el Chromium de Playwright) y el
  // `localBrowser` de Stagehand no encuentra otro. Es del ENTORNO, no del código: la prueba se salta con su
  // motivo, como las demás de navegador (el runner marca `SIN_EDGE`; aquí el mensaje lo dice claro).
  if (!rutaEdge()) {
    throw new Error("Chromium distribution 'msedge' is not found: no hay Edge en esta maquina (haria falta `npx playwright install msedge`)");
  }
  const res = await startDevServer({ SERVE_ROOT });
  server = res.proc;
  serverPort = res.port;
  // Stagehand con localBrowser.headless=true y SIN modelo LLM. Solo usamos
  // los métodos CDP del Page (goto / waitForSelector / evaluate /
  // screenshot) — no `act()` / `observe()` / `extract()`.
  // Edge del sistema: sin ruta Stagehand buscaría el Chrome del usuario.
  const browser = await localBrowser.launch({
    executablePath: rutaEdge() ?? undefined,
    headless: true,
    chromiumSandbox: false,
  });
  stagehand = await Stagehand.create({ browser });
  const ctx = stagehand.browser.context;
  page = await ctx.newPage();
  // Init script: captura errores de red antes de que la página los trague.
  await page.addInitScript(`
    (() => {
      window.__networkLog = [];
      // Recursos (PerformanceObserver): incluye status HTTP y tamaño.
      try {
        const obs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__networkLog.push({
              kind: 'resource',
              name: e.name,
              status: e.responseStatus | 0,
              duration: Math.round(e.duration),
              size: e.transferSize | 0,
              type: e.initiatorType,
            });
          }
        });
        obs.observe({ type: 'resource', buffered: true });
      } catch (e) { /* noop */ }

      // fetch(): captura excepciones de red que el PerformanceObserver
      // a veces no reporta (p. ej. CORS aborts).
      const origFetch = window.fetch;
      window.fetch = function (...args) {
        const url = String(args[0]);
        return origFetch.apply(this, args).catch((err) => {
          window.__networkLog.push({
            kind: 'fetch-error',
            name: url,
            error: String(err && err.message || err),
          });
          throw err;
        });
      };

      // <script>: captura load errors. El loader hace import() para
      // modulos y appendChild(<script>) para classic; ambos disparan
      // error events en el elemento si la red falla.
      const origAppend = HTMLHeadElement.prototype.appendChild;
      HTMLHeadElement.prototype.appendChild = function (node) {
        if (node && node.tagName === 'SCRIPT') {
          node.addEventListener('error', () => {
            window.__networkLog.push({
              kind: 'script-error',
              name: node.src || node.getAttribute('src') || '<inline>',
              error: 'load-failed',
            });
          });
        }
        return origAppend.call(this, node);
      };

      // window.onerror: captura unhandled errors (p. ej. import fail).
      window.addEventListener('error', (ev) => {
        window.__networkLog.push({
          kind: 'pageerror',
          name: ev.filename || '',
          error: ev.message || String(ev),
        });
      });
      window.addEventListener('unhandledrejection', (ev) => {
        window.__networkLog.push({
          kind: 'unhandledrejection',
          error: String(ev.reason && ev.reason.message || ev.reason),
        });
      });
    })();
  `);
});

after(async () => {
  try { await stagehand?.close(); } catch {}
  await matarServidor(server);
  await sleep(200);
});

test('stagehand: la página home carga sin colgar y sin errores de red', async () => {
  // El bug original era la página *colgándose* 3+ minutos. `waitForSelector`
  // con timeout corto detecta el hang de inmediato en lugar de consumir
  // minutos del runner.
  const url = `http://127.0.0.1:${serverPort}${APP_PATH}/index.html`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  const ready = await page.waitForSelector(
    'iswc-doc-demo[data-ready="1"]',
    { timeout: 15000 },
  ).catch(() => null);
  assert.ok(ready, '<iswc-doc-demo> nunca llegó a data-ready="1" — la página está colgada');

  const state = await page.evaluate(() => ({
    iswcDocDemoDefined: Boolean(customElements.get('iswc-doc-demo')),
    docReady: document.querySelector('iswc-doc-demo')?.dataset?.ready === '1',
    hasShellBar: Boolean(document.querySelector('.shell-bar')),
    hasNav: Boolean(document.querySelector('.shell-nav, [id="shellNav"]')),
    hasLoader: Boolean(globalThis.iswcLoader),
    log: window.__networkLog || [],
  }));

  // Screenshot para debug (no se commitea — está bajo .shots/ y .gitignore).
  try {
    const out = join(REPO, '.shots', 'stagehand-page-load.png');
    await mkdir(dirname(out), { recursive: true });
    const png = await page.screenshot({ path: out, fullPage: false });
    assert.ok(png && png.length > 0, 'screenshot vacío');
  } catch (e) {
    // El screenshot no es crítico para el PASS.
    console.warn('[stagehand] screenshot no generado:', e.message);
  }

  // ===== Aserciones de contrato =====
  assert.equal(state.iswcDocDemoDefined, true,
    'customElements.get("iswc-doc-demo") debe devolver truthy');
  assert.equal(state.docReady, true,
    'iswc-doc-demo debe tener data-ready="1"');
  assert.equal(state.hasShellBar, true,
    'debe existir el chrome .shell-bar (pintado por el shell)');
  assert.equal(state.hasNav, true,
    'debe existir el nav del shell');
  assert.equal(state.hasLoader, true,
    'iswcLoader debe estar en globalThis');

  // ===== Aserciones de red (lo que el bug original rompía) =====
  // 1) Recursos con status >= 400. PerformanceObserver expone
  //    `responseStatus` para entradas buffered de tipo 'resource'.
  const httpFails = state.log.filter(
    (e) => e.kind === 'resource' && e.status >= 400,
  );
  // Filtra api.github.com (red externa, fuera de scope y lenta en CI).
  const localHttpFails = httpFails.filter((e) => !/api\.github\.com/.test(e.name));
  if (localHttpFails.length) {
    assert.fail(
      `Resources con status >= 400:\n${
        localHttpFails.map((e) => `  ${e.status} ${e.name}`).join('\n')
      }`,
    );
  }

  // 2) Errores capturados por los wrappers (fetch exceptions, script
  //    load errors, unhandledrejection). El bug original aparecía
  //    aquí con `net::ERR_*` para doc-demo.min.mjs.
  //
  //    Filtramos aborts intencionales: el iconify-loader usa
  //    AbortController para cancelar fetches obsoletos cuando un mismo
  //    icono se pide dos veces. Esos aborts no son fallos de red.
  const wrappedErrors = state.log.filter((e) => {
    if (e.kind !== 'fetch-error' && e.kind !== 'script-error') return false;
    if (/signal is aborted/i.test(e.error || '')) return false;
    if (/aborted without reason/i.test(e.error || '')) return false;
    if (/AbortError/i.test(e.error || '')) return false;
    return true;
  });
  if (wrappedErrors.length) {
    assert.fail(
      `Errores de red capturados en página:\n${
        wrappedErrors.map((e) => `  [${e.kind}] ${e.name}: ${e.error}`).join('\n')
      }`,
    );
  }

  // 3) Unhandled errors / rejections de la página. Si el import() del
  //    módulo falla, el loader loguea un warn pero también puede
  //    propagarse como rejection si el consumidor lo espera.
  const pageErrors = state.log.filter((e) =>
    e.kind === 'pageerror' || e.kind === 'unhandledrejection',
  );
  if (pageErrors.length) {
    assert.fail(
      `Errores de página:\n${
        pageErrors.map((e) => `  [${e.kind}] ${e.name}: ${e.error}`).join('\n')
      }`,
    );
  }

  // 4) Los assets críticos del bug deben estar en el log de recursos
  //    con status 200. Si falta alguno, la página tampoco está "lista
  //    de verdad" aunque el shell se haya pintado.
  const names = state.log
    .filter((e) => e.kind === 'resource')
    .map((e) => e.name);
  const criticals = [
    // F3: el loader ya no pone `?v=` (mapa fuera del loader; F4 lo lee en diferido): se acepta con o sin query.
    /\/dist\/cdn\/(?:core\/)?loader\.min\.mjs(\?|$)/,
    /\/dist\/cdn\/preview\/doc-demo-boot\.min\.mjs(\?|$)/,
    // El cierre del doc-demo se trocea en varios modulos (boot, host, galeria): el que arranca
    // la demo en el kit es el HOST (el elemento en si vive en la LIB `iswc-ui-kit`).
    /\/dist\/cdn\/preview\/doc-demo-host\.min\.mjs(\?|$)/,
  ];
  for (const pat of criticals) {
    const hit = names.find((n) => pat.test(n));
    assert.ok(hit, `recurso crítico no descargado: ${pat}`);
  }
});

export default lista();
