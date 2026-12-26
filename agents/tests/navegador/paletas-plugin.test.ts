// @contexto INDICE.md · agents/tests/README.md
/**
 * paletas-plugin.test.ts — e2e de la CONFIGURACIÓN ÚNICA de paletas (fase 12 del plan de paletas declarativas).
 *
 * Página de prueba: `agents/tests/navegador/fixtures/paletas-plugin/index.html`. Declara el plugin de prueba
 * `demo-paletas` (publica su `plugin.json` y su `palettes.json` en `plugin-demo/`) y lo carga por la API del loader.
 * Con `?tardio=1` el plugin registra TARDE (1,2 s): sirve para ver que la elección guardada no se borra ni se pisa
 * con la paleta por defecto mientras el plugin no llega.
 *
 *   W-CFG-07  el catálogo de la página tiene las paletas del kit y las del plugin (una sola fuente de verdad)
 *   W-CFG-08  elegir una paleta de plugin la guarda; tras recargar sigue elegida
 *   W-CFG-09  si el plugin registra tarde, la elección guardada no se borra y se aplica en cuanto registra
 *   W-CFG-10  borrar la config (`iswc-prefs-clear`) devuelve la página a la paleta por defecto
 *
 * Sin IA: Playwright con el Edge del sistema (regla del repo).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from 'playwright';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
// Modo Live Server: la raíz servida es la carpeta padre del repo y el kit vive en /<carpeta-del-repo>/.
const SERVE_ROOT = process.env.SERVE_ROOT || dirname(REPO);
const APP_PATH = `/${basename(REPO)}`;
const PAGE = `${APP_PATH}/agents/tests/navegador/fixtures/paletas-plugin/index.html`;
/** El módulo único de configuración de paletas, publicado por el kit. */
const MODULE = `${APP_PATH}/dist/cdn/styles/palette-registry.min.mjs`;
/** `core/app-init` publicado: la config de la app (`iswc:app-cfg`). */
const APP_INIT = `${APP_PATH}/dist/cdn/core/app-init.min.mjs`;

/** Puerto libre que asigna el SO (listen(0)); `serve.mjs` no acepta 0. */
async function freePort(): Promise<number> {
  const { default: net } = await import('node:net');
  return await new Promise<number>((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** Arranca `agents/scripts/serve.mjs` (el dev server real) en un puerto libre. */
async function startDevServer(env: Record<string, string> = {}): Promise<{ proc: ReturnType<typeof spawn>; port: number }> {
  let output = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    const port = await freePort();
    const proc = spawn(Deno.execPath(), ['run', '-A', '--no-check', 'agents/scripts/serve.mjs', String(port)], {
      cwd: REPO,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const ready = await new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(false), 30000);
      const readChunk = (chunk: Buffer) => {
        const s = chunk.toString();
        output += s;
        if (s.includes('ISWC en http://')) { clearTimeout(t); resolve(true); }
      };
      proc.stdout.on('data', readChunk);
      proc.stderr.on('data', (chunk: Buffer) => { output += chunk.toString(); });
      proc.once('error', (e: Error) => { output += String(e); clearTimeout(t); resolve(false); });
      proc.once('exit', () => { clearTimeout(t); resolve(false); });
    });
    if (ready) return { proc, port };
    proc.kill();
  }
  throw new Error(`agents/scripts/serve.mjs no arrancó tras 4 intentos:\n${output.slice(-2000)}`);
}

/** Mata el servidor del test y espera a que se muera (si no, queda escuchando). */
async function killServer(proc: { kill: (senal?: string) => void; once?: (evento: string, cb: () => void) => void } | undefined | null): Promise<void> {
  if (!proc) return;
  try { proc.kill('SIGTERM'); } catch { /* ya estaba muerto */ }
  const exited = await new Promise<boolean>((res) => {
    const t = setTimeout(() => res(false), 1500);
    try {
      proc.once?.('exit', () => { clearTimeout(t); res(true); });
    } catch {
      clearTimeout(t);
      res(true);
    }
  });
  if (!exited) { try { proc.kill('SIGKILL'); } catch { /* nada que hacer */ } }
}

let server: { proc: ReturnType<typeof spawn>; port: number } | null = null;
let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;

before(async () => {
  server = await startDevServer({ SERVE_ROOT });
  browser = await chromium.launch({ headless: true, channel: 'msedge' });
});

after(async () => {
  await browser?.close();
  await killServer(server?.proc);
  await sleep(200);
});

/** Una página nueva con su propio almacenamiento (cada prueba arranca limpio). */
async function cleanPage(): Promise<Page> {
  const ctx = await browser!.newContext();
  return await ctx.newPage();
}

/** Espera a que la página terminó de cargar el plugin. */
async function waitReady(p: Page): Promise<void> {
  await p.waitForFunction(() => document.documentElement.dataset.appReady === '1', null, { timeout: 30000 });
}

test('W-CFG-07 el catálogo de la página tiene las paletas del kit y las del plugin', async () => {
  const p = await cleanPage();
  await p.goto(`http://127.0.0.1:${server!.port}${PAGE}`, { waitUntil: 'load', timeout: 30000 });
  await waitReady(p);
  const catalog = await p.evaluate(async (moduleUrl: string) => {
    const m = await import(moduleUrl);
    return m.listarPaletas();
  }, `http://127.0.0.1:${server!.port}${MODULE}`);
  assert.ok(catalog.includes('delfin'), 'el catálogo tiene las paletas del kit');
  assert.ok(catalog.includes('demo-peligro'), 'el catálogo tiene las paletas del plugin');
  assert.ok(catalog.includes('demo-brisa'), 'el catálogo tiene las paletas del plugin');
  await p.close();
});

test('W-CFG-08 elegir una paleta de plugin la guarda y tras recargar sigue elegida', async () => {
  const p = await cleanPage();
  const url = `http://127.0.0.1:${server!.port}${PAGE}`;
  await p.goto(url, { waitUntil: 'load', timeout: 30000 });
  await waitReady(p);
  const moduleUrl = `http://127.0.0.1:${server!.port}${MODULE}`;
  const chosen = await p.evaluate(async (mod: string) => {
    const m = await import(mod);
    m.cambiarPaleta('demo-peligro', { guardar: true });
    return { attr: document.documentElement.dataset.palette, cfg: localStorage.getItem('iswc:app-cfg') };
  }, moduleUrl);
  assert.equal(chosen.attr, 'demo-peligro', 'la paleta elegida se aplica al <html>');
  assert.match(chosen.cfg ?? '', /demo-peligro/, 'la elección queda guardada en `iswc:app-cfg`');
  await p.reload({ waitUntil: 'load' });
  await waitReady(p);
  const afterReload = await p.evaluate(() => document.documentElement.dataset.palette);
  assert.equal(afterReload, 'demo-peligro', 'tras recargar sigue la paleta elegida');
  await p.close();
});

test('W-CFG-09 si el plugin registra tarde, la elección guardada no se borra y se aplica al registrar', async () => {
  const p = await cleanPage();
  const url = `http://127.0.0.1:${server!.port}${PAGE}?tardio=1`;
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  // Antes de que el plugin registre: la elección guardada sigue ahí (no la pisa el defecto).
  await p.evaluate(() => localStorage.setItem('iswc:app-cfg', JSON.stringify({ palette: 'demo-peligro' })));
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  const pending = await p.evaluate(() => ({
    cfg: localStorage.getItem('iswc:app-cfg'),
    attr: document.documentElement.dataset.palette,
  }));
  assert.match(pending.cfg ?? '', /demo-peligro/, 'la elección guardada no se borra mientras el plugin no registra');
  await waitReady(p);
  const applied = await p.evaluate(() => document.documentElement.dataset.palette);
  assert.equal(applied, 'demo-peligro', 'al registrar el plugin se aplica la elección guardada');
  await p.close();
});

test('W-CFG-10 borrar la config (iswc-prefs-clear) devuelve la página a la paleta por defecto', async () => {
  const p = await cleanPage();
  const url = `http://127.0.0.1:${server!.port}${PAGE}`;
  await p.goto(url, { waitUntil: 'load', timeout: 30000 });
  await waitReady(p);
  const moduleUrl = `http://127.0.0.1:${server!.port}${MODULE}`;
  const appInit = `http://127.0.0.1:${server!.port}${APP_INIT}`;
  await p.evaluate(async (mod: string) => {
    const m = await import(mod);
    m.cambiarPaleta('demo-peligro', { guardar: true });
  }, moduleUrl);
  await p.evaluate(async (mod: string) => {
    const m = await import(mod);
    m.borrarAppCfg();
  }, appInit);
  const cfg = await p.evaluate(() => localStorage.getItem('iswc:app-cfg'));
  assert.equal(cfg, null, 'la config queda vacía');
  await p.reload({ waitUntil: 'load' });
  await waitReady(p);
  const afterClear = await p.evaluate(() => document.documentElement.dataset.palette);
  assert.equal(afterClear, 'delfin', 'sin elección guardada vuelve la paleta por defecto');
  await p.close();
});

/** La demo del plugin por dirección de API. */
const API_DEMO = `${APP_PATH}/demos/helpers/plugin-api/plugin-api.html`;

test('W-CFG-11 una página que declara la dirección de un API pinta la paleta que ese API publica', async () => {
  const p = await cleanPage();
  await p.goto(`http://127.0.0.1:${server!.port}${API_DEMO}`, { waitUntil: 'load', timeout: 30000 });
  await waitReady(p);
  assert.match(await p.locator('#estado').textContent() ?? '', /taller-cobre/);
  assert.equal(await p.evaluate(() => document.documentElement.dataset.palette), 'taller-cobre', 'la paleta del API queda aplicada');
  await p.close();
});

test('W-CFG-12 con el API caído la página sigue con la paleta del kit y lo dice', async () => {
  const p = await cleanPage();
  await p.route('**/plugin-api/api/cdn/**', (r) => r.abort());
  await p.goto(`http://127.0.0.1:${server!.port}${API_DEMO}`, { waitUntil: 'load', timeout: 30000 });
  await waitReady(p);
  assert.match(await p.locator('#estado').textContent() ?? '', /sigue con las paletas del kit/);
  assert.equal(await p.evaluate(() => document.documentElement.dataset.palette), 'delfin');
  await p.close();
});

export default lista();
