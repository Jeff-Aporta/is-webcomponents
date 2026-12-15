// @contexto INDICE.md · agents/tests/README.md
// agents/tests/navegador/smoke-page-load.stagehand.test.ts — Regresión: la página home debe
// cargar sin errores de red y registrar `<iswc-doc-demo>`.
//
// Por qué este test existe: en W54/W55/W56 hubo reportes de "carga eterna"
// en `http://127.0.0.1:5505/apps/iswc-base/index.html`. El network
// tab mostraba `doc-demo.min.mjs?h=...` fallando con `net::ERR_*` y el
// custom element nunca se registraba → la página quedaba en blanco.
//
// Este test:
//   1. Levanta el dev server (`serve.mjs`) con SERVE_ROOT = carpeta padre del
//      repo en un puerto libre (modo Live Server: la app vive en /<repo>/).
//   2. Navega con Playwright.
//   3. Verifica que NINGÚN request de red falló (filtra los críticos).
//   4. Verifica que `<iswc-doc-demo>` quedó definido (`customElements.get`
//      devuelve truthy) y su atributo `data-ready="1"`.
//
// Si esto falla en CI o en local, el build de dist/ está roto o el loader
// no logra registrar los módulos críticos.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });


// Modo Live Server: la raíz servida es la carpeta padre del repo y la app vive
// en /<carpeta-del-repo>/ (antes <repo>).
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const SERVE_ROOT = process.env.SERVE_ROOT || dirname(REPO);
const APP_PATH = `/${basename(REPO)}`;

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

/** Edge headless del sistema (regla del repo: nunca el Chrome del usuario). */
async function lanzar() {
  return await chromium.launch({ headless: true, channel: 'msedge' });
}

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

let browser;

before(async () => {
  server = await startDevServer({ SERVE_ROOT });
  browser = await lanzar();
});

after(async () => {
  await browser?.close();
  await matarServidor(server?.proc ?? server);
  await sleep(200);
});

test('smoke: la página home carga sin errores de red', async () => {
  const url = `http://127.0.0.1:${server.port}${APP_PATH}/index.html`;
  const page = await browser.newPage();
  const failed = [];
  const errors = [];
  page.on('response', (resp) => {
    if (resp.status() >= 400) failed.push({ status: resp.status(), url: resp.url() });
  });
  page.on('requestfailed', (req) => {
    failed.push({ status: 0, url: req.url(), reason: req.failure()?.errorText });
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  // Espera el atributo data-ready que el `<iswc-doc-demo>` setea en su
  // `T()` (private method equivalente a `markReady`).
  await page.waitForSelector('iswc-doc-demo[data-ready="1"]', { timeout: 15000 });

  const state = await page.evaluate(() => ({
    iswcDocDemoDefined: Boolean(customElements.get('iswc-doc-demo')),
    docReady: document.querySelector('iswc-doc-demo')?.dataset?.ready === '1',
    hasShellBar: Boolean(document.querySelector('.shell-bar')),
    hasNav: Boolean(document.querySelector('.shell-nav, [id="shellNav"]')),
    hasLoader: Boolean(globalThis.iswcLoader),
  }));

  await page.close();

  assert.equal(state.iswcDocDemoDefined, true, 'iswc-doc-demo debe estar definido');
  assert.equal(state.docReady, true, 'iswc-doc-demo debe tener data-ready="1"');
  assert.equal(state.hasShellBar, true, 'debe existir el chrome .shell-bar');
  assert.equal(state.hasNav, true, 'debe existir el nav del shell');
  assert.equal(state.hasLoader, true, 'iswcLoader debe estar en globalThis');

  // Filtra requests a `api.github.com` (red externa, fuera de scope).
  const localFailures = failed.filter((f) => !f.url.includes('api.github.com'));
  if (localFailures.length > 0) {
    assert.fail(`Requests fallidos:\n${localFailures.map((f) => `  ${f.status} ${f.url}`).join('\n')}`);
  }
  if (errors.length > 0) {
    assert.fail(`Errores de página:\n${errors.map((e) => `  ${e}`).join('\n')}`);
  }
});

test('smoke: el cierre de doc-demo existe y es servible', async () => {
  // El doc-demo se trocea en varios modulos (boot, host, galeria). El ELEMENTO (`<iswc-doc-demo>`)
  // vive desde el protocolo 17 en la LIB `iswc-ui-kit` (lo declara el manifest del kit con `plugin:`),
  // asi que el indice `deps.json` del nucleo ya no lo lista: lo que el kit publica y sirve es el HOST
  // que lo arranca. Lo que se vigila es el QUE: el cierre del kit se sirve y arranca el doc-demo.
  const indice = await (await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/deps.json`)).json();
  const categoria = indice.categorias?.['iswc-doc-demo'];
  const modulos: string[] = [];
  if (categoria) {
    const deps = await (await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/deps/${categoria}.json`)).json();
    modulos.push(...(deps.tags?.['iswc-doc-demo'] ?? []));
  }
  // El cierre del kit: el host (y el boot) que el `index.html` carga para levantar la demo.
  modulos.push('preview/doc-demo-host.min.mjs', 'preview/doc-demo-boot.min.mjs');
  assert.ok(modulos.length > 0, 'no hay cierre de doc-demo que comprobar');
  const todo = (await Promise.all(modulos.map(async (r) => {
    const res = await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/${r}`);
    assert.ok(res.ok, `${r} no responde: ${res.status}`);
    const cuerpo = await res.text();
    assert.ok(cuerpo.length > 100, `${r} demasiado pequeño: ${cuerpo.length} B`);
    return cuerpo;
  }))).join('\n');
  assert.match(todo, /["']iswc-doc-demo["']/, 'el cierre de doc-demo debe contener el string "iswc-doc-demo"');
  // El elemento lo define la LIB: el kit declara de que plugin sale (el registro de plugins lo dice).
  const registro = await (await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/plugins.json`)).json();
  const plugins: Array<{ tags?: string[] }> = registro.plugins ?? [];
  assert.ok(plugins.some((p) => (p.tags ?? []).includes('iswc-doc-demo')), 'el registro de plugins debe traer iswc-doc-demo (vive en la LIB iswc-ui-kit)');
});

export default lista();
