// @contexto INDICE.md · demos/README.md
// demos/_testing/run.mjs — runner ÚNICO de las suites de los demos.
//
// Qué: levanta el servidor de demos (agents/scripts/serve-demos.mjs) en un puerto
// libre, descubre las suites de todos los demos (`demos/**/_testing/*.test.mjs`)
// y las corre con Playwright determinista (sin IA, sin llaves). Cero IA: cada
// suite es un `.mjs` que se abre en Chromium/Edge y comprueba lo que se ve.
//
// Filtros (se pueden combinar):
//   --visual      solo las suites `*.visual.test.mjs` (las comprobaciones visuales)
//   --diagramas   solo las de `demos/diagramas/`
//   --only=<txt>  solo las cuyo path contiene `<txt>`
//   --no-servidor no levanta el servidor (usa DEMOS_BASE_URL)
//
// Uso:
//   deno run -A --no-check demos/_testing/run.mjs
//   deno run -A --no-check demos/_testing/run.mjs --visual --diagramas
//   DEMOS_PORT=8501 deno run -A --no-check demos/_testing/run.mjs
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { usarMemoria } from '../../agents/plugins/iswc-salud/memoria.ts';
import { formatMs, fileFingerprint, testId } from '../../src/vendor-distributions/shared/testing/test-cooldown.ts';
import { runQueue } from '../../src/vendor-distributions/shared/testing/test-cooldown.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = join(here, '..', '..');
const demosRoot = join(repoRoot, 'demos');

const arg = (nombre) => {
  const prefijo = `--${nombre}=`;
  const encontrado = process.argv.find((a) => a.startsWith(prefijo));
  return encontrado ? encontrado.slice(prefijo.length) : null;
};
const only = arg('only');
const soloVisual = process.argv.includes('--visual');
const soloDiagramas = process.argv.includes('--diagramas');
const PORT = Number(process.env.DEMOS_PORT) || 8491;
const HOST = process.env.DEMOS_HOST || '127.0.0.1';

/** Detectar Playwright en node_modules (devDep ya declarada). */
async function hasPlaywright() {
  try {
    await import('playwright');
    return true;
  } catch {
    return false;
  }
}

const hasPW = await hasPlaywright();
if (!hasPW) {
  console.error('[demos-test] Falta playwright. Corre `pnpm i` primero.');
  process.exit(1);
}

console.log(`[demos-test] puerto=${PORT} host=${HOST} only=${only ?? '(todos)'}${soloVisual ? ' visual' : ''}${soloDiagramas ? ' diagramas' : ''}`);

/** Suites de un demo: los `*.test.mjs` de su carpeta `_testing`. */
function suitesDeDemo(carpetaTesting) {
  const out = [];
  for (const e of readdirSync(carpetaTesting, { withFileTypes: true })) {
    if (!e.isFile()) continue;
    if (!e.name.endsWith('.test.mjs')) continue;
    out.push(join(carpetaTesting, e.name));
  }
  return out;
}

/** Descubre las suites de los demos (recorre `demos/` y busca las carpetas `_testing`). */
function descubrirSuites() {
  const out = [];
  const recorrer = (carpeta) => {
    for (const e of readdirSync(carpeta, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === '.artifacts') continue;
      const p = join(carpeta, e.name);
      if (e.name === '_testing') out.push(...suitesDeDemo(p));
      else recorrer(p);
    }
  };
  recorrer(demosRoot);
  return out;
}

/** Aplica los filtros de la línea de comandos. */
function filtrar(lista) {
  let out = lista;
  if (soloDiagramas) out = out.filter((f) => f.includes(join('demos', 'diagramas')));
  if (soloVisual) out = out.filter((f) => f.endsWith('.visual.test.mjs'));
  if (only) out = out.filter((f) => f.includes(only));
  return [...new Set(out)].sort();
}

const todas = filtrar(descubrirSuites());
console.log(`[demos-test] ${todas.length} suite(s) a correr:`);
todas.forEach((f) => console.log('   -', f.replace(repoRoot, '')));
if (!todas.length) {
  console.log('[demos-test] nada que correr');
  process.exit(0);
}

// Subir el servidor de demos en background solo si no hay uno ya corriendo.
// Si E2E_AUTOSERVE=0 o DEMOS_BASE_URL está seteado, no subimos nada: el caller
// es responsable de tener el servidor arriba.
const useExternal = process.env.DEMOS_AUTOSERVE === '0' || !!process.env.DEMOS_BASE_URL;
let serverProc = null;
if (!useExternal) {
  serverProc = spawn(
    process.execPath,
    ['agents/scripts/serve-demos.mjs', String(PORT)],
    { cwd: repoRoot, stdio: ['ignore', 'inherit', 'pipe'] },
  );
  serverProc.once('error', (err) => {
    if (err?.code === 'EADDRINUSE') {
      console.warn(`[demos-test] puerto ${PORT} ya estaba ocupado; reusando el servidor existente.`);
    } else {
      console.error('[demos-test] error arrancando server:', err?.message);
    }
  });
}

async function killServer() {
  if (!serverProc || serverProc.killed) return;
  serverProc.kill();
  return new Promise((r) => {
    if (!serverProc) return r();
    serverProc.once('exit', () => r());
    setTimeout(() => r(), 1500); // no bloquear forever si no muere
  });
}
process.on('SIGINT', () => { killServer().finally(() => { process.exit(130); }); });
process.on('SIGTERM', () => { killServer().finally(() => { process.exit(143); }); });

/** Espera a que el servidor esté listo haciendo health check. */
async function waitForServer(maxMs = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    try {
      const res = await fetch(`http://${HOST}:${PORT}/demos/diagramas/ER/index.html`);
      if (res.ok) return true;
    } catch { /* el servidor todavía no está */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

const listo = await waitForServer(8000);
if (!listo) {
  console.error('[demos-test] servidor no respondió en 8000 ms');
  await killServer().catch(() => {});
  process.exit(1);
}

// Runner estándar is-*: cola de 3 suites a la vez + cooldown (src/vendor-distributions/shared/testing/).
// Rojo a la primera: se reintenta de a uno (TEST_REINTENTOS, 1 por defecto), como deno-test.ts y pruebas.ts:
// dos Chromium lanzados a la vez desde Deno en Windows pueden caer con "os error 6" sin que el demo esté mal.
process.env.DEMOS_BASE_URL = `http://${HOST}:${PORT}`;
const cooldown = usarMemoria('iswc-base');
const reintentos = Math.max(0, Number(process.env.TEST_REINTENTOS ?? 1) || 0);
const relDe = (f) => relative(repoRoot, f).replace(/\\/g, '/');
async function correrSuite(f) {
  const proc = spawn(process.execPath, ['run', '-A', '--no-check', f], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: { ...process.env, DEMOS_BASE_URL: process.env.DEMOS_BASE_URL },
  });
  const code = await new Promise((r) => proc.once('exit', r));
  if (code !== 0) throw new Error(`exit ${code}`);
}
let rojos = [];
await runQueue(todas, async (f) => {
  try {
    const r = await cooldown.run(testId(relDe(f), '*'), async () => {
      console.log(`\n[demos-test] corriendo ${relDe(f)} ...`);
      await correrSuite(f);
    }, fileFingerprint(f));
    if (r.skipped) console.log(`[cooldown] ~ ${relDe(f)} (faltan ${formatMs(r.remainingMs)})`);
  } catch {
    rojos.push(f);
  }
});
for (let k = 0; k < reintentos && rojos.length; k++) {
  const pendientes = rojos;
  rojos = [];
  for (const f of pendientes) {
    try {
      await cooldown.run(testId(relDe(f), '*'), async () => {
        console.log(`\n[demos-test] ↻ ${relDe(f)}: rojo a la primera, se reintenta de a uno`);
        await correrSuite(f);
      }, fileFingerprint(f));
    } catch {
      rojos.push(f);
    }
  }
}
const failures = rojos.length;

console.log(`\n[demos-test] ${failures === 0 ? 'OK' : `${failures} suite(s) fallaron`}`);
await killServer().catch(() => {});
process.exit(failures === 0 ? 0 : 1);
