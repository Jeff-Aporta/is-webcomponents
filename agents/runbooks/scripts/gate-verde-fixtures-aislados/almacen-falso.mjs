#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * almacen-falso.mjs — comprueba (y arregla) el `localStorage` de mentira de las pruebas.
 *
 * QUE HACE:
 *   1. Detecta las pruebas que hacen `globalThis.localStorage = fakeStorage()` (asignación normal).
 *      En Deno ≥ 2.9 el `localStorage` es un **accesor con un setter que ignora la asignación**: la
 *      prueba sigue usando el `localStorage` REAL de la máquina (un SQLite en `DENO_DIR/location_data`).
 *      Consecuencias: la escritura falla con «attempt to write a readonly database» si la caché no es
 *      escribible, y aun escribiéndose, el estado se **comparte con otros procesos y con otras
 *      pruebas** → fallos intermitentes («900 !== 0», «Cannot read properties of null»).
 *   2. Propone el arreglo: `Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true })`,
 *      que sí sustituye el accesor.
 *   3. Verifica que la sustitución funciona (asigna un valor y lo lee).
 *
 * USO:  node almacen-falso.mjs [--repo=<ruta>] [--simular]
 * SALIDA: JSON por stdout. Codigos: 0 ok · 1 hay pruebas que no sustituyen de verdad · 2 datos invalidos.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const repo = arg('repo') ?? process.cwd();
const simular = argv.includes('--simular');

const out = {
  ok: false,
  codigo: 1,
  repo,
  asignaciones: [],
  ya_arregladas: [],
  definiciones: [],
  verificacion: null,
  aviso:
    'En Deno, `globalThis.localStorage = fake` NO sustituye el almacen: el setter lo ignora. ' +
    'Hay que usar Object.defineProperty (la propiedad es configurable).',
};

if (!existsSync(repo)) {
  out.codigo = 2;
  out.motivo = `no existe el repo ${repo}`;
  console.log(JSON.stringify(out, null, 2));
  process.exit(2);
}

function testsDe(dir, acc = []) {
  let entradas;
  try {
    entradas = readdirSync(dir, { withFileTypes: true });
  } catch { return acc; }
  for (const e of entradas) {
    if (e.name === 'node_modules' || e.name.startsWith('.') || e.name === 'WT') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      testsDe(p, acc);
      continue;
    }
    if (e.name.endsWith('.test.ts')) acc.push(p);
  }
  return acc;
}

for (const abs of testsDe(repo)) {
  const txt = readFileSync(abs, 'utf8');
  const rel = relative(repo, abs).replaceAll('\\', '/');
  const asigna = /globalThis\.localStorage\s*=/.test(txt);
  const define = /Object\.defineProperty\(\s*globalThis\s*,\s*['"]localStorage['"]/.test(txt);
  if (define) out.definiciones.push(rel);
  if (asigna && !define) out.asignaciones.push(rel);
  if (define && asigna) out.ya_arregladas.push(rel);
}

// Verificación real: ¿la sustitución por `defineProperty` aguanta una escritura?
try {
  const prueba = `
    const datos = new Map();
    Object.defineProperty(globalThis, 'localStorage', {
      value: { getItem: (k) => (datos.has(k) ? datos.get(k) : null), setItem: (k, v) => datos.set(k, String(v)), removeItem: (k) => datos.delete(k) },
      configurable: true, writable: true,
    });
    localStorage.setItem('__probe__', '1');
    console.log(localStorage.getItem('__probe__'));
  `;
  const salida = execFileSync('deno', ['eval', prueba], { encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  out.verificacion = { definePropertyEscribe: salida === '1', valor: salida };
} catch (e) {
  out.verificacion = { definePropertyEscribe: false, error: String(e.message ?? e).slice(0, 200) };
}

if (out.asignaciones.length) {
  out.motivo = `${out.asignaciones.length} prueba(s) asignan globalThis.localStorage sin sustituirlo de verdad`;
} else {
  out.ok = true;
  out.codigo = 0;
  out.motivo = 'todas las pruebas que falsean el almacen lo hacen de verdad';
}
console.log(JSON.stringify(out, null, 2));
process.exit(simular ? 0 : out.codigo);
