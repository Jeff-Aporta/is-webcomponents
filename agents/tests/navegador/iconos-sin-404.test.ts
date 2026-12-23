// @contexto INDICE.md · agents/tests/README.md
/**
 * iconos-sin-404.test.ts — e2e de los ÍCONOS sin 404 (fase 13 del plan de paletas declarativas).
 *
 * Página de prueba: `agents/tests/navegador/fixtures/iconos-plugin/index.html`. Carga un plugin de prueba que
 * NO publica carpeta de iconos (`plugin-sin-iconos/`, sin `src/assets/iconify/`) y pinta un `<iswc-icon>`.
 *
 *   W-ICO-01  un plugin sin carpeta de iconos NO genera ninguna petición a esa carpeta (ni `icons.json` ni un SVG)
 *   W-ICO-02  el ícono se sigue viendo: el SVG llega (de la base que lo publica) y se pinta inline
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
const SERVE_ROOT = process.env.SERVE_ROOT || dirname(REPO);
const APP_PATH = `/${basename(REPO)}`;
const PAGE = `${APP_PATH}/agents/tests/navegador/fixtures/iconos-plugin/index.html`;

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
  throw new Error(`agents/scripts/serve.mjs no arranco tras 4 intentos:\n${output.slice(-2000)}`);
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

test('W-ICO-01 un plugin sin carpeta de iconos no genera peticiones a esa carpeta', async () => {
  const p = await cleanPage();
  const requests: string[] = [];
  const fallos: string[] = [];
  p.on('response', (r) => {
    const url = r.url();
    if (url.includes('/plugin-sin-iconos/')) requests.push(`${r.status()} ${url}`);
    if (r.status() >= 400 && /iconify|icons\.json/.test(url)) fallos.push(`${r.status()} ${url}`);
  });
  await p.goto(`http://127.0.0.1:${server!.port}${PAGE}`, { waitUntil: 'load', timeout: 30000 });
  await p.waitForFunction(() => document.documentElement.dataset.appReady === '1', null, { timeout: 30000 });
  await sleep(1500);
  const toPlugin = requests.filter((u) => /iconify|icons\.json/.test(u));
  assert.deepEqual(toPlugin, [], 'el plugin sin carpeta de iconos no recibe ninguna peticion de iconos');
  assert.deepEqual(fallos, [], 'ninguna peticion de iconos fallo');
  await p.close();
});

test('W-ICO-02 el icono se sigue viendo: el SVG se pinta inline', async () => {
  const p = await cleanPage();
  await p.goto(`http://127.0.0.1:${server!.port}${PAGE}`, { waitUntil: 'load', timeout: 30000 });
  await p.waitForFunction(() => document.documentElement.dataset.appReady === '1', null, { timeout: 30000 });
  await p.waitForFunction(() => {
    const ico = document.getElementById('ico');
    return !!ico?.shadowRoot?.querySelector('svg');
  }, null, { timeout: 30000 });
  const pintado = await p.evaluate(() => {
    const ico = document.getElementById('ico');
    const svg = ico?.shadowRoot?.querySelector('svg') ?? null;
    return { haySvg: !!svg,Missing: ico?.hasAttribute('data-missing') ?? true };
  });
  assert.equal(pintado.haySvg, true, 'el icono se pinta (SVG inline en su shadow)');
  assert.equal(pintado.Missing, false, 'el icono no queda en data-missing');
  await p.close();
});

export default lista();
