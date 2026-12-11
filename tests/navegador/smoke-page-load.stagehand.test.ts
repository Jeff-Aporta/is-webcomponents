// @contexto INDICE.md · tests/navegador/README.md
// tests/navegador/smoke-page-load.stagehand.test.ts — Regresión: la página home debe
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
import { chromium, type Browser, type Request, type Response } from 'playwright';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import type { ServidorDev } from './schemas/entorno-navegador.schemas.js';

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });


// Modo Live Server: la raíz servida es la carpeta padre del repo y la app vive
// en /<carpeta-del-repo>/ (antes <repo>).
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SERVE_ROOT = process.env.SERVE_ROOT || dirname(REPO);
const APP_PATH = `/${basename(REPO)}`;

/** Puerto libre que asigna el SO (listen(0)). `serve.mjs` no acepta 0 (cae a
 *  8391), así que se reserva uno libre y se le pasa; si otro proceso lo gana
 *  entre medias, `startDevServer` reintenta con otro. */
async function puertoLibre(): Promise<number> {
  const { default: net } = await import('node:net');
  return new Promise<number>((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = addr && typeof addr !== 'string' ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

/** Arranca `scripts/serve.mjs` (el dev server real) en un puerto libre.
 *  `env` extra (p. ej. SERVE_ROOT). Devuelve { proc, port } o lanza con la
 *  salida del servidor para diagnosticar. */
async function startDevServer(env: Record<string, string> = {}): Promise<ServidorDev> {
  let salida = '';
  for (let intento = 0; intento < 4; intento++) {
    const port = await puertoLibre();
    const proc = spawn(
      Deno.execPath(),
      ['run', '-A', '--no-check', 'scripts/serve.mjs', String(port)],
      { cwd: REPO, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const ready = await new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), 30000);
      const leer = (chunk: Buffer) => {
        const s = chunk.toString();
        salida += s;
        if (s.includes('ISWC en http://')) { clearTimeout(t); resolve(true); }
      };
      proc.stdout.on('data', leer);
      proc.stderr.on('data', (c) => { salida += c.toString(); });
      proc.once('error', (e) => { salida += String(e); clearTimeout(t); resolve(false); });
      proc.once('exit', () => { clearTimeout(t); resolve(false); });
    });
    if (ready) return { proc, port };
    proc.kill();
  }
  throw new Error(`scripts/serve.mjs no arrancó tras 4 intentos:\n${salida.slice(-2000)}`);
}

/** Edge headless del sistema (regla del repo: nunca el Chrome del usuario). */
async function lanzar() {
  return chromium.launch({ headless: true, channel: 'msedge' });
}

// El dev server y el navegador se montan en `before()`: la affirmation se hace aqui, en el origen (S-TS4).
let server!: ServidorDev;
let browser!: Browser;

before(async () => {
  server = await startDevServer({ SERVE_ROOT });
  browser = await lanzar();
});

after(async () => {
  await browser?.close();
  server?.proc?.kill();
  await sleep(200);
});

test('smoke: la página home carga sin errores de red', async () => {
  const url = `http://127.0.0.1:${server.port}${APP_PATH}/index.html`;
  const page = await browser.newPage();
  const failed: { status: number; url: string; reason?: string }[] = [];
  const errors: string[] = [];
  page.on('response', (resp: Response) => {
    if (resp.status() >= 400) failed.push({ status: resp.status(), url: resp.url() });
  });
  page.on('requestfailed', (req: Request) => {
    failed.push({ status: 0, url: req.url(), reason: req.failure()?.errorText });
  });
  page.on('pageerror', (err: Error) => errors.push(err.message));

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  // Espera el atributo data-ready que el `<iswc-doc-demo>` setea en su
  // `T()` (private method equivalente a `markReady`).
  await page.waitForSelector('iswc-doc-demo[data-ready="1"]', { timeout: 15000 });

  const state = await page.evaluate(() => {
    const g = globalThis as Record<string, unknown>;
    return {
      iswcDocDemoDefined: Boolean(customElements.get('iswc-doc-demo')),
      docReady: document.querySelector<HTMLElement>('iswc-doc-demo')?.dataset.ready === '1',
      hasShellBar: Boolean(document.querySelector('.shell-bar')),
      hasNav: Boolean(document.querySelector('.shell-nav, [id="shellNav"]')),
      hasLoader: Boolean(g['iswcLoader']),
    };
  });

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

/**
 * QUÉ comprueba: que el módulo del preview del KIT se sirve y que su cierre (el índice de
 * deps) lo declara con sus chunks.
 *
 * El preview es `iswc-playground` (del kit): `iswc-doc-demo` dejó de serlo cuando el dominio
 * `layout/` salió a la LIB `iswc-ui` (protocolo 17) y el kit ya no publica su módulo.
 */
test('smoke: el módulo del preview del kit existe y es servible', async () => {
  const TAG = 'iswc-playground';
  const RUTA = 'preview/playground.min.mjs';
  const url = `http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/${RUTA}`;
  const resp = await fetch(url);
  assert.ok(resp.ok, `${RUTA} no responde: ${resp.status}`);
  const text = await resp.text();
  assert.ok(text.length > 1000, `${RUTA} demasiado pequeño: ${text.length} B`);
  // Build único con splitting (F3): el registro (`define` del molde → `customElements.define`) vive en un chunk
  // compartido del cierre del módulo. Se pide cada archivo del cierre (índice deps.json → deps/<cat>.json, F7) al
  // mismo servidor.
  const indice = await (await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/deps.json`)).json();
  const deps = await (await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/deps/${indice.categorias[TAG]}.json`)).json();
  const cierre: string[] = deps.tags[TAG] ?? [];
  assert.ok(cierre.includes(RUTA), `deps/<cat>.json: el cierre de ${TAG} incluye su módulo`);
  const todo = (await Promise.all(cierre.map(async (r) => {
    const res = await fetch(`http://127.0.0.1:${server.port}${APP_PATH}/dist/cdn/${r}`);
    assert.ok(res.ok, `${r} no responde: ${res.status}`);
    return res.text();
  }))).join('\n');
  assert.match(todo, new RegExp(`["']${TAG}["']`), `el cierre de ${RUTA} debe contener el string "${TAG}"`);
  assert.match(todo, /customElements\.define\s*\(/, `el cierre de ${RUTA} debe contener una llamada a customElements.define`);
});

export default lista();
