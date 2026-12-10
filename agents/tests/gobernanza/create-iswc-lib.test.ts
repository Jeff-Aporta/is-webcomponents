// @contexto INDICE.md · agents/tests/README.md
/**
 * create-iswc-lib.test.ts — la herramienta que crea LIBs (plugins) del kit deja el estándar `agents/`.
 *
 * El QUÉ que se exige (modo `--kit-local`, sin red):
 *   L1 crea una carpeta nueva con `deno.json` pineado a un SHA de 40 hex del kit, `src/`, `agents/tests/` y `AGENTS.md`;
 *   L2 la capa de agentes vive en `agents/` (specs, runbooks, scripts, skills) y NO queda `specs/` en la raíz;
 *   L3 ninguna referencia de ruta del esqueleto apunta a `specs/` sin `agents/` delante;
 *   L4 es determinista: dos ejecuciones con las mismas entradas dan el mismo árbol de ficheros;
 *   L6 vendoriza el módulo compartido deno-utils (sin él, `deno task test` de la LIB no arranca);
 *   L5 no pisa una carpeta con contenido (código de salida 2).
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, existsSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const HERRAMIENTA = join(RAIZ, 'agents', 'skills', 'iswc-foundation', 'tools', 'create-iswc-lib.ts');
const SHA = '0123456789abcdef0123456789abcdef01234567';

function crear(dir: string): number {
  const r = new Deno.Command(Deno.execPath(), {
    args: ['run', '-A', '--no-check', HERRAMIENTA, dir, '--prefijo=iswx', '--repo-lib=Jeff-Aporta/iswc-prueba', '--sha=' + SHA, '--kit-local=' + RAIZ],
    stdout: 'null',
    stderr: 'null',
  }).outputSync();
  return r.code;
}

function arbol(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.cache') continue;
    const ruta = join(dir, e.name);
    if (e.isDirectory()) out.push(...arbol(ruta, base));
    else out.push(ruta.slice(base.length));
  }
  return out.sort();
}

function textos(dir: string): [string, string][] {
  return arbol(dir)
    .filter((r) => /\.(md|ts|mjs|json|html)$/.test(r) && !r.includes('node_modules') && !r.includes(`${'/'}vendor${'/'}iswc-base`) && !r.includes('\vendor\iswc-base'))
    .map((r) => [r, readFileSync(join(dir, r), 'utf8')]);
}

/** Una LIB `mi-lib` en una carpeta temporal propia (mismo nombre = mismo contenido; un reintento no choca). */
function nueva(): { dir: string; codigo: number } {
  const dir = join(mkdtempSync(join(tmpdir(), 'create-lib-')), 'mi-lib');
  return { dir, codigo: crear(dir) };
}
const { dir: a, codigo: codigoA } = nueva();

test('gobernanza/create-iswc-lib: L1 crea la LIB con el pin del kit, src, tests y AGENTS.md', () => {
  assert.equal(codigoA, 0);
  // En --kit-local el import map usa file://; el pin del kit sigue en el HTML publicado (el que ve el navegador).
  const pin = textos(a).filter(([, t]) => t.includes(`@${SHA}/dist/cdn/`));
  assert.ok(pin.length > 0, 'la LIB pinea el kit a un SHA de 40 hex');
  assert.match(readFileSync(join(a, 'deno.json'), 'utf8'), /"@jeff-aporta\/iswc-base\/"/, 'deno.json trae el alias del kit');
  for (const f of ['src', 'agents/tests', 'AGENTS.md', 'index.html']) assert.ok(existsSync(join(a, f)), `existe ${f}`);
});

test('gobernanza/create-iswc-lib: L2 la capa de agentes vive en agents/ y no queda specs/ en la raiz', () => {
  for (const f of ['specs/README.md', 'specs/iswc', 'runbooks', 'scripts', 'skills']) assert.ok(existsSync(join(a, 'agents', f)), `existe agents/${f}`);
  assert.ok(!existsSync(join(a, 'specs')), 'no queda specs/ en la raiz');
  assert.ok(!existsSync(join(a, 'scripts')) && !existsSync(join(a, 'tests')), 'no quedan scripts/ ni tests/ en la raiz: van en agents/');
});

test('gobernanza/create-iswc-lib: L3 ninguna ruta del esqueleto apunta a specs/ sin agents/ delante', () => {
  const sueltas = textos(a)
    .filter(([r]) => !/(^|[\/])(vendor|kit)([\/])/.test(r))
    .filter(([, t]) => /(?<![\w./*-])specs\//.test(t))
    .map(([r]) => r);
  assert.deepEqual(sueltas, [], `rutas specs/ sin agents/: ${sueltas.join(', ')}`);
});

test('gobernanza/create-iswc-lib: L4 es determinista (mismo arbol y mismo contenido)', () => {
  const { dir: b, codigo } = nueva();
  assert.equal(codigo, 0);
  assert.deepEqual(arbol(b), arbol(a));
  for (const [r, t] of textos(a)) assert.equal(readFileSync(join(b, r), 'utf8'), t, `contenido distinto en ${r}`);
});

test('gobernanza/create-iswc-lib: L6 vendoriza el modulo compartido deno-utils que necesita el gate de la LIB', () => {
  for (const f of ['ficheros/atomico.mjs', 'reintentos/reintentar.mjs', 'vendor.json']) assert.ok(existsSync(join(a, 'vendor', 'deno-utils', f)), `existe vendor/deno-utils/${f}`);
});

test('gobernanza/create-iswc-lib: L5 no pisa una carpeta con contenido', () => {
  const c = join(mkdtempSync(join(tmpdir(), 'create-lib-')), 'ocupada');
  mkdirSync(c);
  writeFileSync(join(c, 'x.txt'), 'x');
  assert.equal(crear(c), 2);
  rmSync(join(c, '..'), { recursive: true, force: true });
});

export default lista();
