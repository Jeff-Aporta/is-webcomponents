#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * diagnostico.mjs — el estado del build del kit: staging de SCSS, DENO_DIR y builds a la vez.
 *
 * QUE HACE:
 *   1. Comprueba que el staging (`.tmp-scss/src/`) existe y tiene las hojas del core.
 *   2. Comprueba que el `DENO_DIR` se puede escribir (el `localStorage` de Deno es SQLite y
 *      vive ahi: si no, las pruebas que guardan estado salen en rojo).
 *   3. Mira si hay OTRO build corriendo en el mismo repo (el staging es compartido).
 *
 * USO:  node diagnostico.mjs [--repo=<ruta>] [--simular] [--ayuda]
 * SALIDA: JSON por stdout. Codigos: 0 ok · 1 error (algo que arreglar) · 2 datos invalidos.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const repo = resolve(arg('repo') ?? process.cwd());
const simular = argv.includes('--simular');

if (argv.includes('--ayuda')) {
  console.log(`diagnostico.mjs — el estado del build del kit (staging, DENO_DIR, builds a la vez)

  --repo=<ruta>   El repo del kit (por defecto, el directorio actual).
  --simular       No prepara nada: solo informa (no crea carpetas).
  --ayuda         Esta ayuda.

  Salida: JSON por stdout. Codigo 0 ok · 1 error · 2 datos invalidos.`);
  process.exit(0);
}

const out = {
  ok: false,
  codigo: 1,
  repo,
  staging: { existe: false, sheets_core: [], faltan: [] },
  deno_dir: { actual: null, escribible: false, usable: null },
  builds_corriendo: [],
  accion: '',
};

/** ¿Se puede escribir en esta carpeta? (prueba real: un fichero temporal). */
function escribible(dir) {
  if (!existsSync(dir)) return false;
  try {
    writeFileSync(join(dir, `.probe-${process.pid}`), 'x');
    return true;
  } catch {
    return false;
  }
}

// ── 1. El staging ──────────────────────────────────────────────────────────────
const staging = join(repo, '.tmp-scss', 'src');
out.staging.existe = existsSync(staging);
const SHEETS_CORE = ['core/scrollbars.css', 'core/host-base.css'];
for (const h of SHEETS_CORE) {
  const hay = existsSync(join(staging, h));
  out.staging.sheets_core.push(h);
  if (!hay) out.staging.faltan.push(h);
}

// ── 2. El DENO_DIR ─────────────────────────────────────────────────────────────
const denoDir = process.env.DENO_DIR?.trim() || join(homedir(), '.cache', 'deno');
out.deno_dir.actual = denoDir;
out.deno_dir.escribible = escribible(denoDir);
if (out.deno_dir.escribible) {
  out.deno_dir.usable = denoDir;
} else if (!simular) {
  // El runner (agents/tests/.audit/run.ts) deja uno escribible solo; aqui se dice cual seria.
  const destino = join(repo, '.tmp', 'deno-dir');
  try {
    mkdirSync(destino, { recursive: true });
    out.deno_dir.usable = escribible(destino) ? destino : null;
  } catch {
    out.deno_dir.usable = null;
  }
} else {
  out.deno_dir.usable = join(tmpdir(), 'deno-dir-iswc');
}

// ── 3. Otros builds ────────────────────────────────────────────────────────────
try {
  const salida = execFileSync('ps', ['-eo', 'pid,args'], { encoding: 'utf8' });
  for (const linea of salida.split('\n')) {
    if (!/build(-scss)?\.mjs/.test(linea)) continue;
    if (linea.includes('diagnostico.mjs')) continue;
    out.builds_corriendo.push(linea.trim().slice(0, 120));
  }
} catch {
  // Sin ps: no se puede mirar; no es motivo para fallar.
}

// ── Veredicto ─────────────────────────────────────────────────────────────────
if (!existsSync(repo) || !existsSync(join(repo, 'deno.json'))) {
  out.codigo = 2;
  out.accion = `«${repo}» no parece el repo del kit (falta deno.json)`;
  console.log(JSON.stringify(out, null, 2));
  process.exit(2);
}
const problemas = [];
if (out.staging.faltan.length) problemas.push(`el staging no tiene ${out.staging.faltan.join(', ')}`);
if (!out.deno_dir.usable) problemas.push('no hay DENO_DIR escribible (las pruebas con localStorage saldrán en rojo)');
if (out.builds_corriendo.length) problemas.push(`hay ${out.builds_corriendo.length} build(s) corriendo: el staging está en uso`);
out.ok = problemas.length === 0;
out.codigo = out.ok ? 0 : 1;
out.accion = out.ok
  ? 'todo en orden: se puede correr «deno task build» y «deno task test:all»'
  : problemas.join(' · ');
console.log(JSON.stringify(out, null, 2));
process.exit(out.codigo);
